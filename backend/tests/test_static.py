from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from hilalproof.main import create_app


@pytest.fixture
def site(tmp_path: Path) -> TestClient:
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<!doctype html><title>Hilal Proof</title>")
    (tmp_path / "assets" / "app.js").write_text("console.log('app')")
    (tmp_path.parent / "secret.txt").write_text("not for serving")
    return TestClient(create_app(static_dir=tmp_path))


def test_the_root_serves_the_index_page(site: TestClient) -> None:
    response = site.get("/")

    assert response.status_code == 200
    assert "Hilal Proof" in response.text


def test_a_built_asset_is_served(site: TestClient) -> None:
    assert site.get("/assets/app.js").text == "console.log('app')"


def test_an_unknown_page_falls_back_to_the_index(site: TestClient) -> None:
    response = site.get("/some/page")

    assert response.status_code == 200
    assert "Hilal Proof" in response.text


def test_an_unknown_api_path_is_not_found_rather_than_the_index(site: TestClient) -> None:
    response = site.get("/api/nothing-here")

    assert response.status_code == 404
    assert "Hilal Proof" not in response.text


def test_a_path_outside_the_site_is_not_served(site: TestClient) -> None:
    response = site.get("/..%2Fsecret.txt")

    assert "not for serving" not in response.text


def test_the_api_still_answers_alongside_the_site(site: TestClient) -> None:
    assert site.get("/api/health").json() == {"status": "ok"}


def test_without_a_built_site_only_the_api_is_served() -> None:
    client = TestClient(create_app(static_dir=None))

    assert client.get("/api/health").status_code == 200
    assert client.get("/").status_code == 404


def test_a_null_byte_in_the_address_does_not_fail(site: TestClient) -> None:
    assert site.get("/%00").status_code == 200
