"""Sun and moon positions and events for a UTC time and a place.

This is the only module that imports Astronomy Engine. Everything it returns is a plain
value, so the rest of the service has no dependency on the library's types.
"""

import math
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import astronomy

# A lunar month is about 29.53 days, so 32 days always contains the neighbouring new moon.
_NEW_MOON_SEARCH_DAYS = 32.0
_EARTH_EQUATORIAL_RADIUS_KM = 6378.14


@dataclass(frozen=True)
class Place:
    latitude: float
    longitude: float


@dataclass(frozen=True)
class SkyPosition:
    """Where a body appears from the ground: degrees above the horizon and clockwise from north."""

    altitude_deg: float
    azimuth_deg: float


@dataclass(frozen=True)
class EveningEvents:
    """The sunset nearest a time, and the moonset nearest that sunset.

    `sunset` is None where the sun does not set that day. `moon_sets_after_sun` is False
    when the moon is already below the horizon at sunset, which rules out an evening crescent.
    """

    sunset: datetime | None
    moonset: datetime | None
    moon_sets_after_sun: bool


def _to_engine_time(when: datetime) -> astronomy.Time:
    utc = when.astimezone(UTC)
    return astronomy.Time.Make(
        utc.year, utc.month, utc.day, utc.hour, utc.minute, utc.second + utc.microsecond / 1e6
    )


def _from_engine_time(time: astronomy.Time) -> datetime:
    return time.Utc().replace(tzinfo=UTC)


def _observer(place: Place) -> astronomy.Observer:
    return astronomy.Observer(place.latitude, place.longitude, 0.0)


def _apparent_position(body: astronomy.Body, when: datetime, place: Place) -> SkyPosition:
    time = _to_engine_time(when)
    observer = _observer(place)
    equatorial = astronomy.Equator(body, time, observer, True, True)
    horizontal = astronomy.Horizon(
        time, observer, equatorial.ra, equatorial.dec, astronomy.Refraction.Normal
    )
    return SkyPosition(altitude_deg=horizontal.altitude, azimuth_deg=horizontal.azimuth)


def sun_position(when: datetime, place: Place) -> SkyPosition:
    """The sun as seen from the place, corrected for parallax and refraction."""
    return _apparent_position(astronomy.Body.Sun, when, place)


def moon_position(when: datetime, place: Place) -> SkyPosition:
    """The moon as seen from the place, corrected for parallax and refraction."""
    return _apparent_position(astronomy.Body.Moon, when, place)


def geocentric_altitude_deg(body_is_moon: bool, when: datetime, place: Place) -> float:
    """Altitude measured from the Earth's centre, with no parallax or refraction.

    Yallop's criterion is defined on geocentric altitudes, which differ from what an
    observer sees by up to a degree for the moon.
    """
    body = astronomy.Body.Moon if body_is_moon else astronomy.Body.Sun
    time = _to_engine_time(when)
    vector_of_date = astronomy.RotateVector(
        astronomy.Rotation_EQJ_EQD(time), astronomy.GeoVector(body, time, True)
    )
    equatorial = astronomy.EquatorFromVector(vector_of_date)
    horizontal = astronomy.Horizon(
        time, _observer(place), equatorial.ra, equatorial.dec, astronomy.Refraction.Airless
    )
    return horizontal.altitude


def previous_new_moon(when: datetime) -> datetime:
    found = astronomy.SearchMoonPhase(0.0, _to_engine_time(when), -_NEW_MOON_SEARCH_DAYS)
    if found is None:  # pragma: no cover - a new moon always falls inside the window
        raise RuntimeError("no new moon found before the given time")
    return _from_engine_time(found)


def next_new_moon(when: datetime) -> datetime:
    found = astronomy.SearchMoonPhase(0.0, _to_engine_time(when), _NEW_MOON_SEARCH_DAYS)
    if found is None:  # pragma: no cover - a new moon always falls inside the window
        raise RuntimeError("no new moon found after the given time")
    return _from_engine_time(found)


def sun_moon_separation_deg(when: datetime) -> float:
    """Angle between the sun and the moon as seen from the Earth's centre."""
    return astronomy.AngleFromSun(astronomy.Body.Moon, _to_engine_time(when))


def moon_illuminated_fraction(when: datetime) -> float:
    return astronomy.Illumination(astronomy.Body.Moon, _to_engine_time(when)).phase_fraction


def moon_horizontal_parallax_rad(when: datetime) -> float:
    distance_km = (
        astronomy.GeoVector(astronomy.Body.Moon, _to_engine_time(when), True).Length()
        * astronomy.KM_PER_AU
    )
    return math.asin(_EARTH_EQUATORIAL_RADIUS_KM / distance_km)


def bright_limb_bearing_deg(when: datetime, place: Place) -> float:
    """Direction from the moon towards the sun on the sky, clockwise from straight up.

    The lit edge of a crescent faces the sun, so this is the tilt a drawing needs:
    90 means the lit edge points right (towards increasing azimuth), 180 straight down.
    """
    moon = moon_position(when, place)
    sun = sun_position(when, place)
    moon_alt = math.radians(moon.altitude_deg)
    sun_alt = math.radians(sun.altitude_deg)
    delta_azimuth = math.radians(sun.azimuth_deg - moon.azimuth_deg)
    # Great-circle initial bearing, with altitude as latitude and azimuth as longitude.
    east = math.sin(delta_azimuth) * math.cos(sun_alt)
    up = math.cos(moon_alt) * math.sin(sun_alt) - math.sin(moon_alt) * math.cos(sun_alt) * math.cos(
        delta_azimuth
    )
    return math.degrees(math.atan2(east, up)) % 360.0


def _nearest_set(body: astronomy.Body, when: datetime, place: Place) -> datetime | None:
    time = _to_engine_time(when)
    observer = _observer(place)
    before = astronomy.SearchRiseSet(body, observer, astronomy.Direction.Set, time, -1.0)
    after = astronomy.SearchRiseSet(body, observer, astronomy.Direction.Set, time, 1.0)
    candidates = [_from_engine_time(found) for found in (before, after) if found is not None]
    if not candidates:
        return None
    return min(candidates, key=lambda candidate: abs(candidate - when))


def evening_events(when: datetime, place: Place) -> EveningEvents:
    sunset = _nearest_set(astronomy.Body.Sun, when, place)
    if sunset is None:
        return EveningEvents(sunset=None, moonset=None, moon_sets_after_sun=False)

    moon_is_up_at_sunset = moon_position(sunset, place).altitude_deg > 0
    observer = _observer(place)
    # Look forward for the moonset when the moon outlasts the sun, backward when it has
    # already gone, so the moonset reported is the one belonging to this evening.
    found = astronomy.SearchRiseSet(
        astronomy.Body.Moon,
        observer,
        astronomy.Direction.Set,
        _to_engine_time(sunset),
        1.0 if moon_is_up_at_sunset else -1.0,
    )
    moonset = _from_engine_time(found) if found is not None else None
    return EveningEvents(
        sunset=sunset,
        moonset=moonset,
        moon_sets_after_sun=moon_is_up_at_sunset and moonset is not None,
    )


def hours_between(earlier: datetime, later: datetime) -> float:
    return (later - earlier) / timedelta(hours=1)
