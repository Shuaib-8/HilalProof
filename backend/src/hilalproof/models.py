"""The API contract. The front end's types are generated from these models."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

VerdictKind = Literal["consistent", "impossible", "inconclusive"]
YallopGrade = Literal["A", "B", "C", "D", "E", "F"]
ReasonCode = Literal[
    "missing_time",
    "missing_place",
    "before_new_moon",
    "moon_below_horizon",
    "too_close_to_sun",
    "well_past_new_moon",
    "visibility_plausible",
    "visibility_marginal",
    "moon_set_before_sun",
    "moon_position",
    "moon_age",
    "evening_times",
]


class Health(BaseModel):
    status: str


class Reason(BaseModel):
    """One plain-language sentence. The first reason of a verdict is the one that decided it."""

    code: ReasonCode
    text: str


class SkyPoint(BaseModel):
    altitude_deg: float = Field(description="Degrees above the horizon; negative is below.")
    azimuth_deg: float = Field(description="Degrees clockwise from north.")


class Sky(BaseModel):
    """Everything the sky diagram draws. The front end computes no astronomy of its own."""

    sun: SkyPoint
    moon: SkyPoint
    bright_limb_bearing_deg: float = Field(
        description="Direction of the crescent's lit edge, clockwise from straight up."
    )
    illuminated_fraction: float = Field(ge=0, le=1)


class Facts(BaseModel):
    """The computed values a verdict rests on."""

    checked_at_utc: datetime
    latitude: float
    longitude: float
    time_zone: str = Field(description="IANA zone of the place, used to phrase local times.")
    previous_new_moon_utc: datetime
    next_new_moon_utc: datetime
    moon_age_hours: float
    hours_until_next_new_moon: float
    sunset_utc: datetime | None
    moonset_utc: datetime | None
    moon_sets_after_sun: bool
    separation_deg: float
    yallop_q: float | None
    yallop_grade: YallopGrade | None
    sky: Sky


class VerdictResponse(BaseModel):
    verdict: VerdictKind
    self_reported: bool = Field(
        description="True when the time or place was entered by hand, not read from the photo."
    )
    reasons: list[Reason]
    facts: Facts | None = Field(description="Absent when the time or place is missing.")
