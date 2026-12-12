import base64
import os
import tempfile
from collections.abc import Iterator
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from hilalproof.uploads import MAX_UPLOAD_BYTES
from tests.intake.images import photo


def test_a_photo_with_metadata_reports_time_place_and_a_preview(client: TestClient) -> None:
    upload = photo(
        local_time="2027:02:07 17:30:00", utc_offset="+00:00", latitude=51.5072, longitude=-0.1276
    )

    response = client.post("/api/inspect", files={"photo": ("moon.jpg", upload, "image/jpeg")})

    assert response.status_code == 200
    body = response.json()
    assert body["captured_at_utc"] == "2027-02-07T17:30:00Z"
    assert body["time_source"] == "photo_utc_offset"
    assert body["latitude"] == pytest.approx(51.5072, abs=1e-4)
    assert body["longitude"] == pytest.approx(-0.1276, abs=1e-4)
    assert body["time_zone"] == "Europe/London"
    prefix = "data:image/jpeg;base64,"
    assert body["preview_data_url"].startswith(prefix)
    preview = Image.open(BytesIO(base64.b64decode(body["preview_data_url"][len(prefix) :])))
    assert preview.format == "JPEG"


def test_a_photo_without_metadata_reports_nothing_found(client: TestClient) -> None:
    response = client.post(
        "/api/inspect", files={"photo": ("moon.png", photo(image_format="PNG"), "image/png")}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["captured_at_utc"] is None
    assert body["latitude"] is None
    assert body["longitude"] is None


def test_a_file_that_is_not_an_image_is_rejected(client: TestClient) -> None:
    response = client.post("/api/inspect", files={"photo": ("notes.txt", b"hello", "text/plain")})

    assert response.status_code == 422
    assert "could not be read as an image" in response.json()["detail"]


def test_an_oversize_upload_is_rejected_before_the_form_is_parsed(client: TestClient) -> None:
    oversize = b"\x00" * (MAX_UPLOAD_BYTES + 1024 * 1024)

    response = client.post("/api/inspect", files={"photo": ("big.jpg", oversize, "image/jpeg")})

    assert response.status_code == 413


def test_a_five_megabyte_upload_never_touches_the_disk(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    rolled_to_disk: list[bool] = []
    original_rollover = tempfile.SpooledTemporaryFile.rollover

    def record_rollover(spooled: tempfile.SpooledTemporaryFile[bytes]) -> None:
        rolled_to_disk.append(True)
        original_rollover(spooled)

    monkeypatch.setattr(tempfile.SpooledTemporaryFile, "rollover", record_rollover)
    # Random pixels do not compress, so this PNG is about five megabytes.
    noise = Image.frombytes("RGB", (1400, 1200), os.urandom(1400 * 1200 * 3))
    buffer = BytesIO()
    noise.save(buffer, format="PNG")
    assert len(buffer.getvalue()) > 5_000_000

    response = client.post(
        "/api/inspect", files={"photo": ("noise.png", buffer.getvalue(), "image/png")}
    )

    assert response.status_code == 200
    assert rolled_to_disk == []


def test_an_oversize_upload_without_a_declared_length_is_rejected(client: TestClient) -> None:
    def body() -> Iterator[bytes]:
        yield b'--edge\r\nContent-Disposition: form-data; name="photo"; filename="big.jpg"\r\n\r\n'
        for _ in range(27):
            yield b"\x00" * (1024 * 1024)
        yield b"\r\n--edge--\r\n"

    response = client.post(
        "/api/inspect",
        content=body(),
        headers={"content-type": "multipart/form-data; boundary=edge"},
    )

    assert response.status_code == 413
