from datetime import UTC, datetime

import pytest

from hilalproof.astronomy.visibility import grade_for_q, yallop_visibility
from tests.astronomy.fixtures import JAKARTA, LONDON, TROMSO, YALLOP_BOUNDARIES

EVENING_OF_6_FEB = datetime(2027, 2, 6, 18, 0, tzinfo=UTC)
EVENING_OF_7_FEB = datetime(2027, 2, 7, 18, 0, tzinfo=UTC)
JAKARTA_EVENING_OF_6_FEB = datetime(2027, 2, 6, 11, 30, tzinfo=UTC)
JAKARTA_EVENING_OF_7_FEB = datetime(2027, 2, 7, 11, 30, tzinfo=UTC)


@pytest.mark.parametrize(
    ("above", "below", "boundary"),
    [("A", "B", "A"), ("B", "C", "B"), ("C", "D", "C"), ("D", "E", "D"), ("E", "F", "E")],
)
def test_each_boundary_separates_two_grades(above: str, below: str, boundary: str) -> None:
    threshold = YALLOP_BOUNDARIES[boundary]

    assert grade_for_q(threshold + 0.001) == above
    assert grade_for_q(threshold - 0.001) == below


def test_london_is_plausible_and_jakarta_is_not_on_7_february_2027() -> None:
    london = yallop_visibility(EVENING_OF_7_FEB, LONDON)
    jakarta = yallop_visibility(JAKARTA_EVENING_OF_7_FEB, JAKARTA)

    assert london is not None
    assert jakarta is not None
    assert london.grade in {"A", "B", "C"}
    assert jakarta.grade in {"D", "E", "F"}


def test_nothing_is_visible_on_the_evening_of_the_new_moon() -> None:
    london = yallop_visibility(EVENING_OF_6_FEB, LONDON)
    jakarta = yallop_visibility(JAKARTA_EVENING_OF_6_FEB, JAKARTA)

    assert london is None or london.grade == "F"
    assert jakarta is None or jakarta.grade == "F"


def test_best_time_falls_between_sunset_and_moonset() -> None:
    london = yallop_visibility(EVENING_OF_7_FEB, LONDON)

    assert london is not None
    assert london.sunset < london.best_time < london.moonset


def test_no_grade_when_the_sun_does_not_set() -> None:
    assert yallop_visibility(datetime(2026, 12, 21, 12, 0, tzinfo=UTC), TROMSO) is None
