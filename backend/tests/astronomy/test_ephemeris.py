from datetime import UTC, datetime, timedelta

from hilalproof.astronomy.ephemeris import (
    evening_events,
    moon_position,
    next_new_moon,
    previous_new_moon,
    sun_moon_separation_deg,
    sun_position,
)
from tests.astronomy.fixtures import (
    LONDON,
    LONDON_MOONSET_7_FEB_2027,
    LONDON_SUNSET_7_FEB_2027,
    NEW_MOON_DECEMBER_2026,
    NEW_MOON_FEBRUARY_2027,
    TROMSO,
)

ONE_MINUTE = timedelta(minutes=1)
TWO_MINUTES = timedelta(minutes=2)


def test_new_moon_times_match_the_naval_observatory() -> None:
    december = previous_new_moon(datetime(2026, 12, 12, tzinfo=UTC))
    february = previous_new_moon(datetime(2027, 2, 8, tzinfo=UTC))

    # The published times are truncated to the minute, so allow the full following minute.
    assert timedelta(0) <= december - NEW_MOON_DECEMBER_2026 < ONE_MINUTE
    assert timedelta(0) <= february - NEW_MOON_FEBRUARY_2027 < ONE_MINUTE


def test_a_time_before_a_new_moon_sees_it_as_the_next_one() -> None:
    twelve_hours_before = NEW_MOON_FEBRUARY_2027 - timedelta(hours=12)

    upcoming = next_new_moon(twelve_hours_before)
    last = previous_new_moon(twelve_hours_before)

    assert abs(upcoming - NEW_MOON_FEBRUARY_2027) < ONE_MINUTE
    assert timedelta(days=29) < upcoming - last < timedelta(days=30)


def test_london_sunset_and_moonset_match_the_naval_observatory() -> None:
    events = evening_events(datetime(2027, 2, 7, 17, 30, tzinfo=UTC), LONDON)

    assert events.sunset is not None
    assert events.moonset is not None
    assert abs(events.sunset - LONDON_SUNSET_7_FEB_2027) <= TWO_MINUTES
    assert abs(events.moonset - LONDON_MOONSET_7_FEB_2027) <= TWO_MINUTES


def test_evening_is_the_sunset_nearest_the_claimed_time() -> None:
    before_sunset = evening_events(datetime(2027, 2, 7, 16, 0, tzinfo=UTC), LONDON)
    after_sunset = evening_events(datetime(2027, 2, 7, 19, 0, tzinfo=UTC), LONDON)

    assert before_sunset.sunset is not None
    assert after_sunset.sunset is not None
    # The two searches converge on the same sunset to within the search tolerance.
    assert abs(before_sunset.sunset - after_sunset.sunset) < timedelta(seconds=1)


def test_the_sun_is_below_the_horizon_after_sunset_and_the_moon_above() -> None:
    half_an_hour_after_sunset = datetime(2027, 2, 7, 17, 30, tzinfo=UTC)

    sun = sun_position(half_an_hour_after_sunset, LONDON)
    moon = moon_position(half_an_hour_after_sunset, LONDON)

    assert sun.altitude_deg < 0
    assert moon.altitude_deg > 0
    assert 180 < moon.azimuth_deg < 300


def test_separation_is_near_zero_at_an_eclipse_new_moon() -> None:
    # The new moon of 6 February 2027 is an annular solar eclipse.
    assert sun_moon_separation_deg(NEW_MOON_FEBRUARY_2027) < 1.5


def test_a_polar_night_reports_no_sunset() -> None:
    events = evening_events(datetime(2026, 12, 21, 12, 0, tzinfo=UTC), TROMSO)

    assert events.sunset is None
