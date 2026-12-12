"""Yallop's criterion for first visibility of the new crescent moon.

B. D. Yallop, "A Method for Predicting the First Sighting of the New Crescent Moon",
HM Nautical Almanac Office Technical Note 69 (1997).
"""

import math
from dataclasses import dataclass
from datetime import datetime
from typing import Literal

from hilalproof.astronomy.ephemeris import (
    EveningEvents,
    Place,
    evening_events,
    geocentric_altitude_deg,
    moon_horizontal_parallax_rad,
    sun_moon_separation_deg,
)

# Below this separation the crescent does not form (the Danjon limit).
MINIMUM_SEPARATION_DEG = 7.0

YallopGrade = Literal["A", "B", "C", "D", "E", "F"]

# Lower bound of each grade's q range; anything below the last is grade F.
_GRADE_LOWER_BOUNDS: tuple[tuple[YallopGrade, float], ...] = (
    ("A", 0.216),
    ("B", -0.014),
    ("C", -0.160),
    ("D", -0.232),
    ("E", -0.293),
)

# Yallop evaluates the criterion four ninths of the way from sunset to moonset.
_BEST_TIME_FRACTION = 4 / 9
# Ratio of the moon's semi-diameter to its horizontal parallax.
_SEMI_DIAMETER_PER_PARALLAX = 0.27245


@dataclass(frozen=True)
class YallopVisibility:
    q: float
    grade: YallopGrade
    best_time: datetime
    sunset: datetime
    moonset: datetime


def grade_for_q(q: float) -> YallopGrade:
    for grade, lower_bound in _GRADE_LOWER_BOUNDS:
        if q > lower_bound:
            return grade
    return "F"


def _yallop_q(when: datetime, place: Place) -> float:
    moon_altitude = geocentric_altitude_deg(True, when, place)
    sun_altitude = geocentric_altitude_deg(False, when, place)
    arc_of_vision = moon_altitude - sun_altitude

    parallax = moon_horizontal_parallax_rad(when)
    semi_diameter_arcmin = _SEMI_DIAMETER_PER_PARALLAX * math.degrees(parallax) * 60
    topocentric_semi_diameter = semi_diameter_arcmin * (
        1 + math.sin(math.radians(moon_altitude)) * math.sin(parallax)
    )
    elongation = math.radians(sun_moon_separation_deg(when))
    width = topocentric_semi_diameter * (1 - math.cos(elongation))

    needed_arc_of_vision = 11.8371 - 6.3226 * width + 0.7319 * width**2 - 0.1018 * width**3
    return (arc_of_vision - needed_arc_of_vision) / 10


def yallop_visibility(
    when: datetime, place: Place, events: EveningEvents | None = None
) -> YallopVisibility | None:
    """Grade the evening nearest `when`. None when there is no evening crescent to grade:
    the sun does not set, or the moon sets before it.

    Pass `events` when the caller has already worked out that evening's sunset and moonset.
    """
    if events is None:
        events = evening_events(when, place)
    if events.sunset is None or events.moonset is None or not events.moon_sets_after_sun:
        return None

    best_time = events.sunset + (events.moonset - events.sunset) * _BEST_TIME_FRACTION
    q = _yallop_q(best_time, place)
    return YallopVisibility(
        q=q,
        grade=grade_for_q(q),
        best_time=best_time,
        sunset=events.sunset,
        moonset=events.moonset,
    )
