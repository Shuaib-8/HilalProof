from datetime import UTC, datetime
from io import BytesIO

import pytest
from PIL import ExifTags, Image

from hilalproof.intake.metadata import PhotoTooLarge, UnreadablePhoto, read_photo
from tests.intake.images import photo, photo_with_blank_gps_time, png_header_declaring

LONDON = (51.5072, -0.1276)
JAKARTA = (-6.2088, 106.8456)


def test_offset_time_and_gps_give_an_exact_utc_time_and_place() -> None:
    result = read_photo(
        photo(
            local_time="2027:02:07 18:30:00",
            utc_offset="+01:00",
            latitude=LONDON[0],
            longitude=LONDON[1],
        )
    )

    assert result.captured_at_utc == datetime(2027, 2, 7, 17, 30, tzinfo=UTC)
    assert result.time_source == "photo_utc_offset"
    assert result.place is not None
    assert result.place.latitude == pytest.approx(LONDON[0], abs=1e-4)
    assert result.place.longitude == pytest.approx(LONDON[1], abs=1e-4)


def test_local_time_with_gps_but_no_offset_uses_the_zone_of_the_coordinates() -> None:
    result = read_photo(
        photo(local_time="2027:02:07 18:30:00", latitude=JAKARTA[0], longitude=JAKARTA[1])
    )

    # Jakarta is seven hours ahead of UTC.
    assert result.captured_at_utc == datetime(2027, 2, 7, 11, 30, tzinfo=UTC)
    assert result.time_source == "zone_of_coordinates"
    assert result.time_zone == "Asia/Jakarta"


def test_the_coordinate_zone_outranks_a_stale_gps_time_stamp() -> None:
    result = read_photo(
        photo(
            local_time="2027:02:07 17:30:00",
            latitude=LONDON[0],
            longitude=LONDON[1],
            gps_utc=("2027:02:07", (17.0, 20.0, 0.0)),
        )
    )

    assert result.captured_at_utc == datetime(2027, 2, 7, 17, 30, tzinfo=UTC)
    assert result.time_source == "zone_of_coordinates"


def test_a_gps_time_stamp_is_used_when_nothing_better_exists() -> None:
    result = read_photo(photo(gps_utc=("2027:02:07", (17.0, 20.0, 0.0))))

    assert result.captured_at_utc == datetime(2027, 2, 7, 17, 20, tzinfo=UTC)
    assert result.time_source == "gps_time_stamp"


def test_local_time_without_gps_is_reported_as_unresolved() -> None:
    result = read_photo(photo(local_time="2027:02:07 17:30:00"))

    assert result.captured_at_utc is None
    assert result.local_time == datetime(2027, 2, 7, 17, 30)
    assert result.place is None


def test_a_png_without_metadata_reports_both_as_missing() -> None:
    result = read_photo(photo(image_format="PNG"))

    assert result.captured_at_utc is None
    assert result.local_time is None
    assert result.place is None


def test_southern_and_western_coordinates_keep_their_signs() -> None:
    result = read_photo(photo(latitude=-33.8688, longitude=-70.6693))

    assert result.place is not None
    assert result.place.latitude == pytest.approx(-33.8688, abs=1e-4)
    assert result.place.longitude == pytest.approx(-70.6693, abs=1e-4)


def test_a_heic_photo_reads_the_same_as_its_jpeg_twin() -> None:
    details = {
        "local_time": "2027:02:07 18:30:00",
        "utc_offset": "+01:00",
        "latitude": LONDON[0],
        "longitude": LONDON[1],
    }

    heic = read_photo(photo(image_format="HEIF", **details))
    jpeg = read_photo(photo(image_format="JPEG", **details))

    assert heic.captured_at_utc == jpeg.captured_at_utc
    assert heic.place == jpeg.place


def test_the_preview_is_a_jpeg_with_no_metadata() -> None:
    result = read_photo(
        photo(local_time="2027:02:07 18:30:00", latitude=LONDON[0], longitude=LONDON[1])
    )

    preview = Image.open(BytesIO(result.preview_jpeg))
    assert preview.format == "JPEG"
    assert len(preview.getexif()) == 0


def test_a_small_file_declaring_a_huge_image_is_refused_before_decoding() -> None:
    with pytest.raises(PhotoTooLarge):
        read_photo(png_header_declaring(10_000, 10_000))


def test_a_file_that_is_not_an_image_is_unreadable() -> None:
    with pytest.raises(UnreadablePhoto):
        read_photo(b"this is a text file, not a photo")


@pytest.mark.parametrize(
    "malformed",
    [
        photo_with_blank_gps_time(),
        photo(local_time="2027:02:07 17:30:00", utc_offset="+99:00"),
        photo(local_time="0001:01:01 00:00:00", utc_offset="+05:00"),
        photo(local_time="0001:01:01 00:00:00", latitude=35.68, longitude=139.69),
    ],
    ids=["blank GPS time", "impossible offset", "year 1 with offset", "year 1 with place"],
)
def test_a_malformed_time_is_treated_as_missing(malformed: bytes) -> None:
    assert read_photo(malformed).captured_at_utc is None


@pytest.mark.parametrize("image_format", ["GIF", "TIFF", "BMP"])
def test_formats_other_than_jpeg_png_and_heic_are_unreadable(image_format: str) -> None:
    buffer = BytesIO()
    Image.new("RGB", (64, 48)).save(buffer, format=image_format)

    with pytest.raises(UnreadablePhoto):
        read_photo(buffer.getvalue())


def test_a_postscript_file_is_refused_without_being_handed_to_ghostscript() -> None:
    postscript = b"%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 100 100\n%%EndComments\nshowpage\n"

    with pytest.raises(UnreadablePhoto):
        read_photo(postscript)


def test_the_preview_of_a_sideways_photo_is_upright() -> None:
    exif = Image.Exif()
    exif[ExifTags.Base.Orientation] = 6
    buffer = BytesIO()
    Image.new("RGB", (3200, 2400)).save(buffer, format="JPEG", exif=exif)

    preview = Image.open(BytesIO(read_photo(buffer.getvalue()).preview_jpeg))

    assert preview.size == (1200, 1600)


def test_the_preview_of_a_large_sideways_see_through_photo_is_upright() -> None:
    exif = Image.Exif()
    exif[ExifTags.Base.Orientation] = 6
    buffer = BytesIO()
    Image.new("RGBA", (4000, 3000)).save(buffer, format="PNG", exif=exif)

    preview = Image.open(BytesIO(read_photo(buffer.getvalue()).preview_jpeg))

    assert preview.size == (1200, 1600)
