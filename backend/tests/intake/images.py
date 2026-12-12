"""Builds tiny photos with known metadata, in memory, for the intake tests."""

import struct
import zlib
from io import BytesIO

from PIL import ExifTags, Image

DATE_TIME_ORIGINAL = 0x9003
OFFSET_TIME_ORIGINAL = 0x9011
GPS_LATITUDE_REF = 1
GPS_LATITUDE = 2
GPS_LONGITUDE_REF = 3
GPS_LONGITUDE = 4
GPS_TIME_STAMP = 7
GPS_DATE_STAMP = 29


def _degrees_minutes_seconds(value: float) -> tuple[float, float, float]:
    magnitude = abs(value)
    degrees = int(magnitude)
    minutes = int((magnitude - degrees) * 60)
    seconds = round((magnitude - degrees - minutes / 60) * 3600, 4)
    return float(degrees), float(minutes), seconds


def photo(
    *,
    image_format: str = "JPEG",
    local_time: str | None = None,
    utc_offset: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    gps_utc: tuple[str, tuple[float, float, float]] | None = None,
) -> bytes:
    """A 64x48 photo. `local_time` uses the EXIF form "2027:02:07 17:30:00"."""
    image = Image.new("RGB", (64, 48), color=(20, 24, 40))
    exif = Image.Exif()
    details = exif.get_ifd(ExifTags.IFD.Exif)
    if local_time is not None:
        details[DATE_TIME_ORIGINAL] = local_time
    if utc_offset is not None:
        details[OFFSET_TIME_ORIGINAL] = utc_offset
    gps = exif.get_ifd(ExifTags.IFD.GPSInfo)
    if latitude is not None and longitude is not None:
        gps[GPS_LATITUDE_REF] = "N" if latitude >= 0 else "S"
        gps[GPS_LATITUDE] = _degrees_minutes_seconds(latitude)
        gps[GPS_LONGITUDE_REF] = "E" if longitude >= 0 else "W"
        gps[GPS_LONGITUDE] = _degrees_minutes_seconds(longitude)
    if gps_utc is not None:
        gps[GPS_DATE_STAMP], gps[GPS_TIME_STAMP] = gps_utc
    buffer = BytesIO()
    image.save(buffer, format=image_format, exif=exif)
    return buffer.getvalue()


def png_header_declaring(width: int, height: int) -> bytes:
    """A few dozen bytes that claim to be a huge PNG, with no pixel data behind the claim."""

    def chunk(kind: bytes, body: bytes) -> bytes:
        checksum = zlib.crc32(kind + body)
        return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", checksum)

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IEND", b"")


def photo_with_blank_gps_time() -> bytes:
    """A photo whose GPS time is three 0/0 fractions, as some cameras write without a fix.

    Pillow will not write such a value, so a recognisable one is written and blanked.
    """
    written = photo(gps_utc=("2027:02:07", (11.0, 13.0, 17.0)))
    for order in "<>":
        value = struct.pack(f"{order}6L", 11, 1, 13, 1, 17, 1)
        if value in written:
            return written.replace(value, bytes(len(value)))
    raise AssertionError("the GPS time was not found in the photo")
