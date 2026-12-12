"""Time zones for places on the Earth."""

from zoneinfo import ZoneInfo

from tzfpy import get_tz

from hilalproof.astronomy.ephemeris import Place


def time_zone_name(place: Place) -> str:
    """IANA zone containing the place, or UTC for open ocean with no assigned zone."""
    return get_tz(place.longitude, place.latitude) or "UTC"


def time_zone(place: Place) -> ZoneInfo:
    return ZoneInfo(time_zone_name(place))
