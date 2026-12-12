"""Turns a claimed sighting into a verdict with plain-language reasons.

"Impossible" is reserved for hard geometry: the claim falls just before a new moon, the
moon was below the horizon, or it was too close to the sun to show a crescent. A sighting
that is merely unlikely by a visibility criterion is "inconclusive", because cameras
record crescents the criteria rate as invisible.
"""

from datetime import datetime
from zoneinfo import ZoneInfo

from hilalproof.astronomy.ephemeris import (
    Place,
    bright_limb_bearing_deg,
    evening_events,
    hours_between,
    moon_illuminated_fraction,
    moon_position,
    next_new_moon,
    previous_new_moon,
    sun_moon_separation_deg,
    sun_position,
)
from hilalproof.astronomy.visibility import MINIMUM_SEPARATION_DEG, yallop_visibility
from hilalproof.models import Facts, Reason, Sky, SkyPoint, VerdictKind, VerdictResponse
from hilalproof.places import time_zone_name

# A claim in the days just before a new moon cannot be the new crescent: any moon in the
# sky then is the old month's waning crescent. Three days mirrors the first-visibility
# window that follows a new moon.
FIRST_VISIBILITY_WINDOW_HOURS = 72.0
# The moon's centre must be clearly below the horizon before a claim is ruled out, to
# allow for the moon's own half-degree width, unusual refraction and a raised viewpoint.
BELOW_HORIZON_MARGIN_DEG = -1.0
# The visibility grade describes dusk, so it says nothing about a claim made in daylight.
# One degree keeps the minutes around sunset, when a claim's clock may be slightly out.
DAYLIGHT_SUN_ALTITUDE_DEG = 1.0

_PLAUSIBLE_GRADES = {"A", "B", "C"}
_GRADE_MEANINGS = {
    "A": "easily visible to the naked eye",
    "B": "visible to the naked eye in clear conditions",
    "C": "visible once found with binoculars",
    "D": "visible only with binoculars or a telescope",
    "E": "not visible even with a telescope",
    "F": "not visible",
}


def _zone_name(local: datetime) -> str:
    """The zone's abbreviation. Zones without one report a bare offset such as +06."""
    name = f"{local:%Z}"
    return f"GMT{name}" if name[:1] in "+-" else name


def _local(moment: datetime, zone: ZoneInfo) -> str:
    local = moment.astimezone(zone)
    return f"{local.day} {local:%B %Y at %H:%M} {_zone_name(local)}"


def _clock(moment: datetime, zone: ZoneInfo) -> str:
    local = moment.astimezone(zone)
    return f"{local:%H:%M} {_zone_name(local)}"


def _age(hours: float) -> str:
    if hours < 72:
        return f"{hours:.0f} hours"
    return f"{hours / 24:.1f} days"


def gather_facts(when: datetime, place: Place) -> Facts:
    last_new_moon = previous_new_moon(when)
    upcoming_new_moon = next_new_moon(when)
    events = evening_events(when, place)
    visibility = yallop_visibility(when, place, events)
    sun = sun_position(when, place)
    moon = moon_position(when, place)
    return Facts(
        checked_at_utc=when,
        latitude=place.latitude,
        longitude=place.longitude,
        time_zone=time_zone_name(place),
        previous_new_moon_utc=last_new_moon,
        next_new_moon_utc=upcoming_new_moon,
        moon_age_hours=hours_between(last_new_moon, when),
        hours_until_next_new_moon=hours_between(when, upcoming_new_moon),
        sunset_utc=events.sunset,
        moonset_utc=events.moonset,
        moon_sets_after_sun=events.moon_sets_after_sun,
        separation_deg=sun_moon_separation_deg(when),
        yallop_q=None if visibility is None else visibility.q,
        yallop_grade=None if visibility is None else visibility.grade,
        sky=Sky(
            sun=SkyPoint(altitude_deg=sun.altitude_deg, azimuth_deg=sun.azimuth_deg),
            moon=SkyPoint(altitude_deg=moon.altitude_deg, azimuth_deg=moon.azimuth_deg),
            bright_limb_bearing_deg=bright_limb_bearing_deg(moon, sun),
            illuminated_fraction=moon_illuminated_fraction(when),
        ),
    )


def _deciding_reason(facts: Facts, zone: ZoneInfo) -> tuple[VerdictKind, Reason]:
    moon = facts.sky.moon

    if facts.hours_until_next_new_moon <= FIRST_VISIBILITY_WINDOW_HOURS:
        return "impossible", Reason(
            code="before_new_moon",
            text=(
                f"The new moon was not until {_local(facts.next_new_moon_utc, zone)}, "
                f"{_age(facts.hours_until_next_new_moon)} after this claim. "
                "A new crescent cannot be seen before the new moon."
            ),
        )

    if moon.altitude_deg < BELOW_HORIZON_MARGIN_DEG:
        depth = f"{abs(moon.altitude_deg):.1f} degrees below the horizon"
        if facts.moonset_utc is not None and facts.moonset_utc <= facts.checked_at_utc:
            text = (
                f"The moon set at {_clock(facts.moonset_utc, zone)}, before the claimed time, "
                f"and was {depth}."
            )
        else:
            text = f"The moon was {depth} at the claimed time."
        return "impossible", Reason(code="moon_below_horizon", text=text)

    if not facts.crescent_forms:
        return "impossible", Reason(
            code="too_close_to_sun",
            text=(
                f"The moon was only {facts.separation_deg:.1f} degrees from the sun. "
                f"Below about {MINIMUM_SEPARATION_DEG:.0f} degrees no crescent forms."
            ),
        )

    if facts.moon_age_hours > FIRST_VISIBILITY_WINDOW_HOURS:
        height = "above" if moon.altitude_deg >= 0 else "at"
        return "consistent", Reason(
            code="well_past_new_moon",
            text=(
                f"The moon was {_age(facts.moon_age_hours)} old and {height} the horizon, "
                "well past the point where a crescent is hard to see."
            ),
        )

    if facts.yallop_grade is None:
        return "inconclusive", Reason(
            code="moon_set_before_sun",
            text=(
                "There was no evening crescent to look for at this place: the moon set "
                "before the sun, or the sun did not set. A daytime sighting of a moon "
                "this young cannot be confirmed from geometry alone."
            ),
        )

    if facts.sky.sun.altitude_deg > DAYLIGHT_SUN_ALTITUDE_DEG:
        return "inconclusive", Reason(
            code="claimed_in_daylight",
            text=(
                f"The sun was up, {facts.sky.sun.altitude_deg:.1f} degrees above the "
                f"horizon, and the moon was only {_age(facts.moon_age_hours)} old. A crescent "
                "this young is normally seen after sunset, so this daylight claim cannot be "
                "confirmed."
            ),
        )

    meaning = _GRADE_MEANINGS[facts.yallop_grade]
    if facts.yallop_grade in _PLAUSIBLE_GRADES:
        return "consistent", Reason(
            code="visibility_plausible",
            text=(
                f"That evening the crescent rated grade {facts.yallop_grade} on the Yallop "
                f"scale: {meaning}."
            ),
        )
    return "inconclusive", Reason(
        code="visibility_marginal",
        text=(
            f"That evening the crescent rated grade {facts.yallop_grade} on the Yallop scale: "
            f"{meaning}. A camera can still record what the eye cannot, so this is not "
            "ruled out."
        ),
    )


def _supporting_reasons(facts: Facts, zone: ZoneInfo) -> list[Reason]:
    moon = facts.sky.moon
    if moon.altitude_deg >= 0:
        position = (
            f"At the claimed time the moon was {moon.altitude_deg:.1f} degrees above the "
            f"horizon in the {moon.direction}."
        )
    else:
        position = (
            f"At the claimed time the moon was {abs(moon.altitude_deg):.1f} degrees below the "
            f"horizon in the {moon.direction}."
        )

    age = (
        f"The last new moon was {_local(facts.previous_new_moon_utc, zone)}, "
        f"{_age(facts.moon_age_hours)} earlier."
    )

    if facts.sunset_utc is None:
        evening = "The sun did not set at this place that day."
    elif facts.moonset_utc is None:
        evening = f"The sun set at {_clock(facts.sunset_utc, zone)}."
    else:
        evening = (
            f"The sun set at {_clock(facts.sunset_utc, zone)} and the moon at "
            f"{_clock(facts.moonset_utc, zone)}."
        )

    return [
        Reason(code="moon_position", text=position),
        Reason(code="moon_age", text=age),
        Reason(code="evening_times", text=evening),
    ]


def decide(facts: Facts) -> tuple[VerdictKind, list[Reason]]:
    """Apply the gates in order. The first reason returned is the one that decided."""
    zone = ZoneInfo(facts.time_zone)
    verdict, deciding = _deciding_reason(facts, zone)
    return verdict, [deciding, *_supporting_reasons(facts, zone)]


def judge(*, when: datetime | None, place: Place | None, self_reported: bool) -> VerdictResponse:
    missing: list[Reason] = []
    if when is None:
        missing.append(
            Reason(
                code="missing_time",
                text="No capture time was found in the photo and none was entered.",
            )
        )
    if place is None:
        missing.append(
            Reason(
                code="missing_place",
                text="No location was found in the photo and none was entered.",
            )
        )
    if when is None or place is None:
        return VerdictResponse(
            verdict="inconclusive", self_reported=self_reported, reasons=missing, facts=None
        )

    facts = gather_facts(when, place)
    verdict, reasons = decide(facts)
    return VerdictResponse(
        verdict=verdict, self_reported=self_reported, reasons=reasons, facts=facts
    )
