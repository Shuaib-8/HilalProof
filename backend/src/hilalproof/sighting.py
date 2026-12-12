"""Compares what a visitor confirmed with what their photo's metadata says."""

from datetime import datetime

from hilalproof.astronomy.ephemeris import Place
from hilalproof.intake.metadata import PhotoMetadata

# Coordinates are compared at the precision the metadata is reported at: about a metre.
_COORDINATE_DECIMALS = 5


def _same_moment(confirmed: datetime, from_photo: datetime | None) -> bool:
    return from_photo is not None and confirmed.replace(microsecond=0) == from_photo.replace(
        microsecond=0
    )


def _same_place(confirmed: Place, from_photo: Place | None) -> bool:
    return (
        from_photo is not None
        and round(confirmed.latitude, _COORDINATE_DECIMALS)
        == round(from_photo.latitude, _COORDINATE_DECIMALS)
        and round(confirmed.longitude, _COORDINATE_DECIMALS)
        == round(from_photo.longitude, _COORDINATE_DECIMALS)
    )


def is_self_reported(
    metadata: PhotoMetadata | None, when: datetime | None, place: Place | None
) -> bool:
    """True when any confirmed value did not come, unchanged, from the photo itself.

    The comparison is exact. A visitor who nudges the time by thirty seconds has entered
    a time by hand, and the verdict must say so.
    """
    photo_time = None if metadata is None else metadata.captured_at_utc
    photo_place = None if metadata is None else metadata.place
    time_was_entered = when is not None and not _same_moment(when, photo_time)
    place_was_entered = place is not None and not _same_place(place, photo_place)
    return time_was_entered or place_was_entered
