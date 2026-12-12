from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.intake.images import photo

LONDON_PHOTO = {
    "local_time": "2027:02:07 17:30:00",
    "utc_offset": "+00:00",
    "latitude": 51.5072,
    "longitude": -0.1276,
}
CONFIRMED_AS_READ = {
    "local_time": "2027-02-07T17:30:00",
    "time_zone": "Europe/London",
    "latitude": "51.5072",
    "longitude": "-0.1276",
}


def post_verdict(
    client: TestClient, *, upload: bytes | None, fields: dict[str, str]
) -> dict[str, Any]:
    files = None if upload is None else {"photo": ("moon.jpg", upload, "image/jpeg")}
    response = client.post("/api/verdict", data=fields, files=files)
    assert response.status_code == 200, response.text
    return response.json()


def test_unchanged_values_from_the_photo_are_not_self_reported(client: TestClient) -> None:
    body = post_verdict(client, upload=photo(**LONDON_PHOTO), fields=CONFIRMED_AS_READ)

    assert body["verdict"] == "consistent"
    assert body["self_reported"] is False


def test_typed_values_for_a_photo_without_metadata_are_self_reported(client: TestClient) -> None:
    body = post_verdict(client, upload=photo(), fields=CONFIRMED_AS_READ)

    assert body["verdict"] == "consistent"
    assert body["self_reported"] is True


def test_a_time_thirty_seconds_off_the_metadata_is_self_reported(client: TestClient) -> None:
    edited = {**CONFIRMED_AS_READ, "local_time": "2027-02-07T17:30:30"}

    body = post_verdict(client, upload=photo(**LONDON_PHOTO), fields=edited)

    assert body["self_reported"] is True


def test_a_moved_place_is_self_reported(client: TestClient) -> None:
    moved = {**CONFIRMED_AS_READ, "latitude": "51.6"}

    body = post_verdict(client, upload=photo(**LONDON_PHOTO), fields=moved)

    assert body["self_reported"] is True


def test_typed_values_with_no_photo_are_self_reported(client: TestClient) -> None:
    body = post_verdict(client, upload=None, fields=CONFIRMED_AS_READ)

    assert body["verdict"] == "consistent"
    assert body["self_reported"] is True


def test_a_declined_place_is_inconclusive_and_names_what_is_missing(client: TestClient) -> None:
    time_only = {"local_time": "2027-02-07T17:30:00", "time_zone": "Europe/London"}

    body = post_verdict(client, upload=photo(), fields=time_only)

    assert body["verdict"] == "inconclusive"
    assert body["reasons"][0]["code"] == "missing_place"
    assert body["facts"] is None


def test_the_response_carries_the_sky_block_the_diagram_draws(client: TestClient) -> None:
    body = post_verdict(client, upload=None, fields=CONFIRMED_AS_READ)

    sky = body["facts"]["sky"]
    assert sky["sun"]["altitude_deg"] < 0
    assert sky["moon"]["altitude_deg"] > 0
    assert 0 <= sky["bright_limb_bearing_deg"] < 360


def test_a_latitude_out_of_range_is_rejected(client: TestClient) -> None:
    response = client.post("/api/verdict", data={**CONFIRMED_AS_READ, "latitude": "95"})

    assert response.status_code == 422


def test_a_local_time_without_a_zone_is_rejected(client: TestClient) -> None:
    response = client.post("/api/verdict", data={"local_time": "2027-02-07T17:30:00"})

    assert response.status_code == 422
    assert "time zone" in response.json()["detail"]


def test_an_unknown_zone_is_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/verdict", data={"local_time": "2027-02-07T17:30:00", "time_zone": "Mars/Olympus"}
    )

    assert response.status_code == 422


def test_the_contract_document_lists_both_calls_and_the_sky_block(client: TestClient) -> None:
    document = client.get("/openapi.json").json()

    assert "/api/inspect" in document["paths"]
    assert "/api/verdict" in document["paths"]
    assert "sky" in document["components"]["schemas"]["Facts"]["properties"]


@pytest.mark.parametrize("year", ["0001", "9999"])
def test_a_year_at_the_edge_of_the_calendar_is_rejected(client: TestClient, year: str) -> None:
    response = client.post(
        "/api/verdict",
        data={
            "local_time": f"{year}-01-01T00:00:00",
            "time_zone": "Asia/Tokyo",
            "latitude": "51.5",
            "longitude": "-0.1",
        },
    )

    assert response.status_code == 422
    assert "outside the range" in response.json()["detail"]


def test_a_moon_beside_the_sun_is_reported_as_showing_no_crescent(client: TestClient) -> None:
    facts = client.post(
        "/api/verdict",
        data={
            "local_time": "2026-02-17T13:40:30",
            "time_zone": "UTC",
            "latitude": "51.5072",
            "longitude": "-0.1276",
        },
    ).json()["facts"]

    assert facts["separation_deg"] < 7
    assert facts["crescent_forms"] is False


def test_the_diagram_and_the_reasons_name_the_same_direction(client: TestClient) -> None:
    body = client.post("/api/samples/finland-2009/verdict").json()

    direction = body["facts"]["sky"]["moon"]["direction"]
    assert any(f"in the {direction}." in reason["text"] for reason in body["reasons"])
