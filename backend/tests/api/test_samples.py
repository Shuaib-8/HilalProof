from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

SAMPLE_IDS = ["kazakhstan-2020", "finland-2009", "adana-2016"]


def test_there_is_one_sample_for_each_verdict(client: TestClient) -> None:
    samples = client.get("/api/samples").json()

    assert [sample["id"] for sample in samples] == SAMPLE_IDS
    assert {sample["expected_verdict"] for sample in samples} == {
        "consistent",
        "impossible",
        "inconclusive",
    }


def test_every_sample_states_its_time_place_source_and_licence(client: TestClient) -> None:
    for sample in client.get("/api/samples").json():
        assert sample["claim"]["local_time"]
        provenance = sample["provenance"]
        assert all(
            provenance[field] for field in ("taken", "author", "licence", "licence_url", "changes")
        )
        assert provenance["source_url"].startswith("https://commons.wikimedia.org/wiki/File:")


@pytest.mark.parametrize("sample_id", SAMPLE_IDS)
def test_a_sample_gets_the_verdict_its_entry_declares(client: TestClient, sample_id: str) -> None:
    declared = {
        sample["id"]: sample["expected_verdict"] for sample in client.get("/api/samples").json()
    }

    body = client.post(f"/api/samples/{sample_id}/verdict").json()

    assert body["verdict"] == declared[sample_id]
    assert body["self_reported"] is False


def test_the_early_claim_fails_because_the_new_moon_had_not_happened(client: TestClient) -> None:
    body = client.post("/api/samples/finland-2009/verdict").json()

    assert body["reasons"][0]["code"] == "before_new_moon"


def test_a_zone_without_an_abbreviation_is_named_by_its_offset(client: TestClient) -> None:
    body = client.post("/api/samples/kazakhstan-2020/verdict").json()

    assert any("15:28 GMT+06" in reason["text"] for reason in body["reasons"])


@pytest.mark.parametrize("sample_id", SAMPLE_IDS)
def test_a_sample_photo_is_served_as_an_image(client: TestClient, sample_id: str) -> None:
    response = client.get(f"/api/samples/{sample_id}/photo")

    assert response.headers["content-type"] == "image/jpeg"
    assert Image.open(BytesIO(response.content)).width >= 800


def test_an_unknown_sample_is_not_found(client: TestClient) -> None:
    assert client.get("/api/samples/nowhere/photo").status_code == 404
    assert client.post("/api/samples/nowhere/verdict").status_code == 404
