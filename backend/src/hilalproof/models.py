"""The API contract. The front end's types are generated from these models."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, computed_field

from hilalproof.astronomy.compass import compass_point
from hilalproof.astronomy.visibility import MINIMUM_SEPARATION_DEG, YallopGrade
from hilalproof.intake.metadata import TimeSource

VerdictKind = Literal["consistent", "impossible", "inconclusive"]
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
    "claimed_in_daylight",
    "moon_position",
    "moon_age",
    "evening_times",
]


class Health(BaseModel):
    status: str


class InspectResponse(BaseModel):
    """What the photo's metadata says, for the visitor to confirm or correct."""

    captured_at_utc: datetime | None = Field(
        description="Capture time, when the photo carries enough to place it in UTC."
    )
    time_source: TimeSource | None = Field(
        description="Which part of the metadata the UTC time was worked out from."
    )
    camera_local_time: datetime | None = Field(
        description="The wall-clock time the camera wrote, with no zone attached."
    )
    latitude: float | None
    longitude: float | None
    time_zone: str | None = Field(description="IANA zone of the coordinates, when present.")
    preview_data_url: str = Field(
        description="A small JPEG of the photo with its metadata removed, as a data URL."
    )


class Reason(BaseModel):
    """One plain-language sentence. The first reason of a verdict is the one that decided it."""

    code: ReasonCode
    text: str


class SkyPoint(BaseModel):
    altitude_deg: float = Field(description="Degrees above the horizon; negative is below.")
    azimuth_deg: float = Field(description="Degrees clockwise from north.")

    @computed_field(description="The azimuth in words, such as west-southwest.")
    @property
    def direction(self) -> str:
        return compass_point(self.azimuth_deg)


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

    @computed_field(description="False when the moon is too close to the sun to show a crescent.")
    @property
    def crescent_forms(self) -> bool:
        return self.separation_deg >= MINIMUM_SEPARATION_DEG


class VerdictResponse(BaseModel):
    verdict: VerdictKind
    self_reported: bool = Field(
        description="True when the time or place was entered by hand, not read from the photo."
    )
    reasons: list[Reason]
    facts: Facts | None = Field(description="Absent when the time or place is missing.")


class SampleClaim(BaseModel):
    """The time and place a sample is checked for."""

    local_time: datetime
    time_zone: str
    place_name: str | None
    latitude: float | None
    longitude: float | None


class SampleProvenance(BaseModel):
    """Where a sample's photo came from."""

    taken: str = Field(description="When and where the photo was really taken.")
    author: str
    source_url: str
    licence: str
    licence_url: str
    changes: str = Field(description="How the photo shown differs from the original.")


class SampleDetails(BaseModel):
    id: str
    title: str
    summary: str
    expected_verdict: VerdictKind
    claim: SampleClaim
    claim_is_constructed: bool = Field(
        description="True when the claim was made up to demonstrate a verdict."
    )
    claim_note: str
    provenance: SampleProvenance


class Sample(SampleDetails):
    """A built-in sighting a visitor can check without a photo of their own."""

    image_url: str
