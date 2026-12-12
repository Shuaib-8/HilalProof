"""Reads a photo's capture time and place from its metadata, entirely in memory."""

import warnings
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta, timezone, tzinfo
from io import BytesIO
from typing import Any, Literal

from PIL import ExifTags, Image, ImageOps, UnidentifiedImageError
from pillow_heif import register_heif_opener

from hilalproof.astronomy.ephemeris import Place
from hilalproof.places import time_zone, time_zone_name

register_heif_opener()

# A file of a few kilobytes can declare an image that needs gigabytes once decoded, so the
# declared size is checked before any pixel is read.
MAX_PIXELS = 50_000_000
PREVIEW_MAX_SIDE = 1600
# Pillow tries every format it knows unless told otherwise, and some of those hand the
# file to an outside program through a temporary file on disk.
ACCEPTED_FORMATS = ("JPEG", "PNG", "HEIF")
# About a metre. The self-reported check compares coordinates at this same precision.
COORDINATE_DECIMALS = 5

TimeSource = Literal["photo_utc_offset", "zone_of_coordinates", "gps_time_stamp"]

_DATE_TIME_ORIGINAL = 0x9003
_OFFSET_TIME_ORIGINAL = 0x9011
_GPS_LATITUDE_REF = 1
_GPS_LATITUDE = 2
_GPS_LONGITUDE_REF = 3
_GPS_LONGITUDE = 4
_GPS_TIME_STAMP = 7
_GPS_DATE_STAMP = 29
_EXIF_TIME_FORMAT = "%Y:%m:%d %H:%M:%S"


class UnreadablePhoto(Exception):
    """The upload is not an image this service can open."""


class PhotoTooLarge(Exception):
    """The image declares more pixels than the service will decode."""


@dataclass(frozen=True)
class PhotoMetadata:
    """What a photo says about when and where it was taken.

    `captured_at_utc` is None when the time is absent or its zone cannot be worked out;
    in the second case `local_time` still carries the wall-clock time the camera wrote.
    """

    captured_at_utc: datetime | None
    time_source: TimeSource | None
    local_time: datetime | None
    place: Place | None
    time_zone: str | None
    preview_jpeg: bytes


def _text(value: Any) -> str | None:
    if isinstance(value, bytes):
        value = value.decode("ascii", errors="ignore")
    if not isinstance(value, str):
        return None
    cleaned = value.strip().strip("\x00")
    return cleaned or None


def _local_time(details: dict[int, Any]) -> datetime | None:
    raw = _text(details.get(_DATE_TIME_ORIGINAL))
    if raw is None:
        return None
    try:
        return datetime.strptime(raw, _EXIF_TIME_FORMAT)
    except ValueError:
        return None


def _utc_offset(details: dict[int, Any]) -> timezone | None:
    raw = _text(details.get(_OFFSET_TIME_ORIGINAL))
    if raw is None or len(raw) != 6 or raw[0] not in "+-" or raw[3] != ":":
        return None
    try:
        offset = timedelta(hours=int(raw[1:3]), minutes=int(raw[4:6]))
        return timezone(-offset if raw[0] == "-" else offset)
    except ValueError:
        return None


def _coordinate(values: Any, reference: Any, negative_reference: str) -> float | None:
    try:
        degrees, minutes, seconds = (float(part) for part in values)
    except (TypeError, ValueError, ZeroDivisionError):
        return None
    magnitude = degrees + minutes / 60 + seconds / 3600
    return -magnitude if _text(reference) == negative_reference else magnitude


def _place(gps: dict[int, Any]) -> Place | None:
    latitude = _coordinate(gps.get(_GPS_LATITUDE), gps.get(_GPS_LATITUDE_REF), "S")
    longitude = _coordinate(gps.get(_GPS_LONGITUDE), gps.get(_GPS_LONGITUDE_REF), "W")
    if latitude is None or longitude is None:
        return None
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return None
    return Place(
        latitude=round(latitude, COORDINATE_DECIMALS),
        longitude=round(longitude, COORDINATE_DECIMALS),
    )


def _gps_time(gps: dict[int, Any]) -> datetime | None:
    date = _text(gps.get(_GPS_DATE_STAMP))
    try:
        hours, minutes, seconds = (float(part) for part in gps.get(_GPS_TIME_STAMP) or ())
        day = datetime.strptime(date or "", "%Y:%m:%d").replace(tzinfo=UTC)
        return day + timedelta(hours=hours, minutes=minutes, seconds=seconds)
    except (TypeError, ValueError, ZeroDivisionError, OverflowError):
        return None


def _in_utc(local_time: datetime, zone: tzinfo) -> datetime | None:
    """None when the conversion leaves the calendar, as a camera's blank year 1 date can."""
    try:
        return local_time.replace(tzinfo=zone).astimezone(UTC)
    except OverflowError:
        return None


def _resolve_time(
    local_time: datetime | None,
    offset: timezone | None,
    place: Place | None,
    gps_time: datetime | None,
) -> tuple[datetime | None, TimeSource | None]:
    """Work out the UTC capture time from the most trustworthy source available.

    The GPS time stamp ranks last because it records the last satellite fix, which can
    be minutes older than the moment the shutter fired.
    """
    if local_time is not None and offset is not None:
        captured_at = _in_utc(local_time, offset)
        if captured_at is not None:
            return captured_at, "photo_utc_offset"
    if local_time is not None and place is not None:
        captured_at = _in_utc(local_time, time_zone(place))
        if captured_at is not None:
            return captured_at, "zone_of_coordinates"
    if gps_time is not None:
        return gps_time, "gps_time_stamp"
    return None, None


def _thinned(image: Image.Image, longest_side: int) -> Image.Image:
    """A smaller copy made by skipping pixels, still carrying the original's orientation."""
    scale = longest_side / max(image.size)
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    orientation = image.getexif().get(ExifTags.Base.Orientation)
    thinned = image.resize(size, Image.Resampling.NEAREST)
    if orientation is not None:
        thinned.getexif()[ExifTags.Base.Orientation] = orientation
    return thinned


def _preview(image: Image.Image) -> bytes:
    # Shrunk before it is turned upright, so turning it does not copy the full-size image.
    if image.has_transparency_data and max(image.size) > 2 * PREVIEW_MAX_SIDE:
        # Pillow makes a second full-size copy to shrink a see-through image smoothly.
        # Skipping pixels first avoids that copy, which a small server has no memory for.
        image = _thinned(image, 2 * PREVIEW_MAX_SIDE)
    image.thumbnail((PREVIEW_MAX_SIDE, PREVIEW_MAX_SIDE))
    upright = ImageOps.exif_transpose(image)
    buffer = BytesIO()
    # Saving a fresh RGB copy drops the original metadata, so the preview carries none.
    upright.convert("RGB").save(buffer, format="JPEG", quality=82)
    return buffer.getvalue()


def read_photo(data: bytes) -> PhotoMetadata:
    try:
        with warnings.catch_warnings():
            # Pillow warns about large images; the explicit pixel check below decides.
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            image = Image.open(BytesIO(data), formats=ACCEPTED_FORMATS)
    except Image.DecompressionBombError as error:
        raise PhotoTooLarge from error
    except (UnidentifiedImageError, OSError, ValueError) as error:
        raise UnreadablePhoto from error

    if image.width * image.height > MAX_PIXELS:
        raise PhotoTooLarge

    try:
        exif = image.getexif()
        details = dict(exif.get_ifd(ExifTags.IFD.Exif))
        gps = dict(exif.get_ifd(ExifTags.IFD.GPSInfo))
        preview = _preview(image)
    except (OSError, ValueError, SyntaxError) as error:
        raise UnreadablePhoto from error

    local_time = _local_time(details)
    place = _place(gps)
    captured_at_utc, time_source = _resolve_time(
        local_time, _utc_offset(details), place, _gps_time(gps)
    )
    return PhotoMetadata(
        captured_at_utc=captured_at_utc,
        time_source=time_source,
        local_time=local_time,
        place=place,
        time_zone=None if place is None else time_zone_name(place),
        preview_jpeg=preview,
    )
