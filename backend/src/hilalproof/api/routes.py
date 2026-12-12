"""HTTP routes. Every route lives under /api so the same app can serve the front end at /."""

import base64
from datetime import MAXYEAR, MINYEAR, UTC, datetime
from typing import Annotated
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import anyio
from fastapi import APIRouter, Form, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from hilalproof.astronomy.ephemeris import Place
from hilalproof.intake.metadata import (
    MAX_PIXELS,
    PhotoMetadata,
    PhotoTooLarge,
    UnreadablePhoto,
    read_photo,
)
from hilalproof.models import Health, InspectResponse, Sample, VerdictResponse
from hilalproof.samples.catalog import CatalogueEntry, sample_catalogue
from hilalproof.sighting import is_self_reported
from hilalproof.verdict import judge

router = APIRouter(prefix="/api", tags=["hilalproof"])

Latitude = Annotated[float | None, Form(ge=-90, le=90)]
Longitude = Annotated[float | None, Form(ge=-180, le=180)]


# A small file can decode to hundreds of megabytes, and the smallest hosts have 512 MB in
# all. One photo is decoded at a time and the rest wait their turn.
_photo_decoding = anyio.CapacityLimiter(1)


async def _read_upload(photo: UploadFile) -> PhotoMetadata:
    data = await photo.read()
    try:
        return await anyio.to_thread.run_sync(read_photo, data, limiter=_photo_decoding)
    except UnreadablePhoto as error:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "This file could not be read as an image. Please upload a JPEG, PNG or HEIC photo.",
        ) from error
    except PhotoTooLarge as error:
        raise HTTPException(
            status.HTTP_413_CONTENT_TOO_LARGE,
            f"This image has more than {MAX_PIXELS // 1_000_000} megapixels. "
            "Please upload a smaller copy.",
        ) from error


def _to_utc(local_time: datetime | None, time_zone: str | None) -> datetime | None:
    if local_time is None:
        return None
    # Time zones and the search for nearby new moons both need dates either side of this one.
    if local_time.year in (MINYEAR, MAXYEAR):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"The year {local_time.year} is outside the range that can be checked.",
        )
    if local_time.tzinfo is not None:
        return local_time.astimezone(UTC)
    if time_zone is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "A local time needs a time zone to be checked.",
        )
    try:
        zone = ZoneInfo(time_zone)
    except (ZoneInfoNotFoundError, ValueError) as error:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"Unknown time zone: {time_zone}"
        ) from error
    return local_time.replace(tzinfo=zone).astimezone(UTC)


def _to_place(latitude: float | None, longitude: float | None) -> Place | None:
    if latitude is None or longitude is None:
        return None
    return Place(latitude=latitude, longitude=longitude)


def _find_sample(sample_id: str) -> CatalogueEntry:
    entry = sample_catalogue().get(sample_id)
    if entry is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no sample with that name.")
    return entry


@router.get("/health")
async def health() -> Health:
    return Health(status="ok")


@router.post("/inspect")
async def inspect(photo: UploadFile) -> InspectResponse:
    """Report what a photo's metadata says. The photo is read in memory and not kept."""
    metadata = await _read_upload(photo)
    place = metadata.place
    preview = base64.b64encode(metadata.preview_jpeg).decode("ascii")
    return InspectResponse(
        captured_at_utc=metadata.captured_at_utc,
        time_source=metadata.time_source,
        camera_local_time=metadata.local_time,
        latitude=None if place is None else place.latitude,
        longitude=None if place is None else place.longitude,
        time_zone=metadata.time_zone,
        preview_data_url=f"data:image/jpeg;base64,{preview}",
    )


@router.get("/samples")
async def samples() -> list[Sample]:
    """The built-in sightings, each with the source and licence of its photo."""
    return [
        Sample(**entry.model_dump(exclude={"photo"}), image_url=f"/api/samples/{entry.id}/photo")
        for entry in sample_catalogue().values()
    ]


@router.get("/samples/{sample_id}/photo", response_class=FileResponse)
async def sample_photo(sample_id: str) -> FileResponse:
    return FileResponse(_find_sample(sample_id).photo_path)


@router.post("/samples/{sample_id}/verdict")
async def sample_verdict(sample_id: str) -> VerdictResponse:
    """Check a built-in sample's claim by the same rules as an uploaded sighting."""
    claim = _find_sample(sample_id).claim
    return await run_in_threadpool(
        judge,
        when=_to_utc(claim.local_time, claim.time_zone),
        place=_to_place(claim.latitude, claim.longitude),
        self_reported=False,
    )


@router.post("/verdict")
async def verdict(
    photo: UploadFile | None = None,
    local_time: Annotated[datetime | None, Form()] = None,
    time_zone: Annotated[str | None, Form()] = None,
    latitude: Latitude = None,
    longitude: Longitude = None,
) -> VerdictResponse:
    """Check a confirmed sighting.

    The photo is read again here so the service, not the browser, decides whether the
    confirmed time and place still match what the photo says.
    """
    when = _to_utc(local_time, time_zone)
    place = _to_place(latitude, longitude)
    metadata = None if photo is None else await _read_upload(photo)
    return await run_in_threadpool(
        judge, when=when, place=place, self_reported=is_self_reported(metadata, when, place)
    )
