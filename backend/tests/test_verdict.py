from datetime import UTC, datetime, timedelta

from hilalproof.astronomy.ephemeris import Place
from hilalproof.models import Facts, Sky, SkyPoint, YallopGrade
from hilalproof.verdict import decide, judge
from tests.astronomy.fixtures import LONDON, NEW_MOON_FEBRUARY_2027

CLAIMED = datetime(2027, 2, 7, 17, 30, tzinfo=UTC)


def facts(
    *,
    moon_altitude: float = 6.0,
    sun_altitude: float = -4.0,
    moon_age_hours: float = 25.0,
    hours_until_next_new_moon: float = 680.0,
    separation: float = 12.0,
    grade: YallopGrade | None = "B",
    moon_sets_after_sun: bool = True,
) -> Facts:
    """Facts for a plausible young crescent, with one value at a time overridden per test."""
    return Facts(
        checked_at_utc=CLAIMED,
        latitude=LONDON.latitude,
        longitude=LONDON.longitude,
        time_zone="Europe/London",
        previous_new_moon_utc=CLAIMED - timedelta(hours=moon_age_hours),
        next_new_moon_utc=CLAIMED + timedelta(hours=hours_until_next_new_moon),
        moon_age_hours=moon_age_hours,
        hours_until_next_new_moon=hours_until_next_new_moon,
        sunset_utc=datetime(2027, 2, 7, 17, 0, tzinfo=UTC),
        moonset_utc=datetime(2027, 2, 7, 18, 6, tzinfo=UTC),
        moon_sets_after_sun=moon_sets_after_sun,
        separation_deg=separation,
        yallop_q=None if grade is None else 0.0,
        yallop_grade=grade,
        sky=Sky(
            sun=SkyPoint(altitude_deg=sun_altitude, azimuth_deg=250.0),
            moon=SkyPoint(altitude_deg=moon_altitude, azimuth_deg=240.0),
            bright_limb_bearing_deg=135.0,
            illuminated_fraction=0.01,
        ),
    )


def test_a_plausible_grade_is_consistent() -> None:
    verdict, reasons = decide(facts(grade="B"))

    assert verdict == "consistent"
    assert reasons[0].code == "visibility_plausible"


def test_a_marginal_grade_is_inconclusive() -> None:
    verdict, reasons = decide(facts(grade="D"))

    assert verdict == "inconclusive"
    assert reasons[0].code == "visibility_marginal"


def test_grade_f_with_a_wide_separation_is_inconclusive_not_impossible() -> None:
    verdict, reasons = decide(facts(grade="F", separation=12.0))

    assert verdict == "inconclusive"
    assert reasons[0].code == "visibility_marginal"


def test_a_separation_under_seven_degrees_is_impossible() -> None:
    verdict, reasons = decide(facts(separation=5.0))

    assert verdict == "impossible"
    assert reasons[0].code == "too_close_to_sun"
    assert "5.0 degrees" in reasons[0].text


def test_a_moon_below_the_horizon_is_impossible() -> None:
    verdict, reasons = decide(facts(moon_altitude=-8.0))

    assert verdict == "impossible"
    assert reasons[0].code == "moon_below_horizon"
    assert "8.0 degrees below the horizon" in reasons[0].text


def test_a_moon_just_under_the_horizon_is_not_ruled_out() -> None:
    verdict, _ = decide(facts(moon_altitude=-0.5))

    assert verdict == "consistent"


def test_the_three_days_before_a_new_moon_are_impossible() -> None:
    verdict, reasons = decide(facts(hours_until_next_new_moon=24.0, moon_age_hours=685.0))

    assert verdict == "impossible"
    assert reasons[0].code == "before_new_moon"
    assert "8 February 2027 at 17:30" in reasons[0].text


def test_before_new_moon_outranks_a_moon_that_is_above_the_horizon() -> None:
    verdict, reasons = decide(
        facts(hours_until_next_new_moon=12.0, moon_age_hours=697.0, moon_altitude=30.0)
    )

    assert verdict == "impossible"
    assert reasons[0].code == "before_new_moon"


def test_an_older_moon_is_consistent_without_a_visibility_reason() -> None:
    verdict, reasons = decide(facts(moon_age_hours=120.0, grade=None))

    assert verdict == "consistent"
    assert reasons[0].code == "well_past_new_moon"
    assert all(reason.code != "visibility_plausible" for reason in reasons)


def test_a_young_moon_that_sets_before_the_sun_is_inconclusive() -> None:
    verdict, reasons = decide(facts(grade=None, moon_sets_after_sun=False))

    assert verdict == "inconclusive"
    assert reasons[0].code == "moon_set_before_sun"


def test_every_verdict_carries_the_supporting_facts_as_reasons() -> None:
    _, reasons = decide(facts())

    assert [reason.code for reason in reasons[1:]] == ["moon_position", "moon_age", "evening_times"]


def test_a_missing_place_is_inconclusive_and_computes_nothing() -> None:
    response = judge(when=CLAIMED, place=None, self_reported=False)

    assert response.verdict == "inconclusive"
    assert response.reasons[0].code == "missing_place"
    assert response.facts is None


def test_a_missing_time_is_inconclusive() -> None:
    response = judge(when=None, place=LONDON, self_reported=True)

    assert response.verdict == "inconclusive"
    assert response.reasons[0].code == "missing_time"


def test_an_evening_before_the_new_moon_names_the_new_moon_time() -> None:
    evening_before = datetime(2027, 2, 5, 17, 30, tzinfo=UTC)

    response = judge(when=evening_before, place=LONDON, self_reported=False)

    assert response.verdict == "impossible"
    assert response.reasons[0].code == "before_new_moon"
    assert "6 February 2027 at 15:56" in response.reasons[0].text


def test_a_daylight_claim_twelve_hours_before_new_moon_is_impossible() -> None:
    midday_in_jakarta = NEW_MOON_FEBRUARY_2027 - timedelta(hours=12)

    response = judge(
        when=midday_in_jakarta,
        place=Place(latitude=-6.2088, longitude=106.8456),
        self_reported=False,
    )

    assert response.facts is not None
    assert response.facts.sky.moon.altitude_deg > 0
    assert response.verdict == "impossible"
    assert response.reasons[0].code == "before_new_moon"


def test_a_time_after_moonset_gives_the_moonset_time() -> None:
    after_moonset = datetime(2027, 2, 7, 20, 0, tzinfo=UTC)

    response = judge(when=after_moonset, place=LONDON, self_reported=False)

    assert response.verdict == "impossible"
    assert response.reasons[0].code == "moon_below_horizon"
    assert "18:06" in response.reasons[0].text


def test_london_on_7_february_2027_is_consistent() -> None:
    response = judge(when=CLAIMED, place=LONDON, self_reported=False)

    assert response.verdict == "consistent"
    assert response.facts is not None
    assert response.facts.yallop_grade == "B"


def test_the_self_reported_flag_passes_through_unchanged() -> None:
    assert judge(when=CLAIMED, place=LONDON, self_reported=True).self_reported is True
    assert judge(when=CLAIMED, place=LONDON, self_reported=False).self_reported is False
    assert judge(when=None, place=None, self_reported=True).self_reported is True


def test_an_older_moon_just_under_the_horizon_is_not_described_as_above_it() -> None:
    verdict, reasons = decide(facts(moon_age_hours=120.0, moon_altitude=-0.5))

    assert verdict == "consistent"
    assert "at the horizon" in reasons[0].text


def test_each_gate_at_its_exact_threshold() -> None:
    assert decide(facts(hours_until_next_new_moon=72.0))[0] == "impossible"
    assert decide(facts(moon_altitude=-1.0))[0] == "consistent"
    assert decide(facts(separation=7.0))[0] == "consistent"
    # At exactly three days the visibility grade still decides.
    assert decide(facts(moon_age_hours=72.0, grade="D"))[0] == "inconclusive"


def test_a_young_moon_claimed_in_daylight_is_inconclusive_whatever_the_evening_grade() -> None:
    verdict, reasons = decide(facts(grade="A", sun_altitude=7.6))

    assert verdict == "inconclusive"
    assert reasons[0].code == "claimed_in_daylight"


def test_a_young_moon_claimed_around_sunset_is_still_graded() -> None:
    assert decide(facts(grade="A", sun_altitude=1.0))[0] == "consistent"


def test_an_older_moon_may_be_claimed_in_daylight() -> None:
    assert decide(facts(moon_age_hours=120.0, sun_altitude=30.0))[0] == "consistent"


def test_a_london_morning_claim_is_not_judged_by_that_evenings_grade() -> None:
    claimed = datetime(2027, 1, 9, 9, 17, tzinfo=UTC)

    response = judge(when=claimed, place=LONDON, self_reported=False)

    assert response.facts is not None
    assert response.facts.yallop_grade == "A"
    assert response.verdict == "inconclusive"
