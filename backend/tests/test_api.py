from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from config import parse_cors_origins


def test_alerts_filter_by_state_source_and_date(api_client: TestClient) -> None:
    """FastAPI queries real INPE alerts by state, source, and date range."""
    res = api_client.get(
        "/api/alerts",
        params={"state": "PA", "source": "DETER", "start_date": "2026-05-01", "end_date": "2026-06-30"},
    )
    assert res.status_code == 200
    rows = res.json()
    assert len(rows) == 10
    for row in rows:
        assert row["state"] == "PA"
        assert row["source"] == "DETER"
        assert "2026-05-01" <= row["view_date"] <= "2026-06-30"
        assert row["geometry"]["type"] == "MultiPolygon"
        assert len(row["centroid"]) == 2

    empty_res = api_client.get(
        "/api/alerts",
        params={"state": "PA", "source": "DETER", "start_date": "2010-01-01", "end_date": "2010-12-31"},
    )
    assert empty_res.status_code == 200
    assert empty_res.json() == []


def test_alerts_spatial_bbox_and_geojson_endpoint(api_client: TestClient) -> None:
    """Spatial PostGIS bbox filtering returns valid GeoJSON FeatureCollection polygons."""
    all_res = api_client.get("/api/alerts", params={"limit": 5})
    assert all_res.status_code == 200
    first = all_res.json()[0]
    lat, lon = first["centroid"]
    bbox = f"{lon - 0.5},{lat - 0.5},{lon + 0.5},{lat + 0.5}"

    geo_res = api_client.get("/api/alerts/geojson", params={"bbox": bbox})
    assert geo_res.status_code == 200
    fc = geo_res.json()
    assert fc["type"] == "FeatureCollection"
    returned_ids = {f["id"] for f in fc["features"]}
    assert first["id"] in returned_ids


def test_alerts_summary_and_areas_endpoints(api_client: TestClient) -> None:
    """Dashboard summary and regional areas endpoints reflect live PostGIS rows."""
    summary_res = api_client.get("/api/alerts/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["total_alerts"] == 45
    assert summary["total_area_km2"] > 0
    assert "PA" in summary["states"]
    assert "MT" in summary["states"]

    areas_res = api_client.get("/api/areas")
    assert areas_res.status_code == 200
    assert len(areas_res.json()) == 4


def test_cors_rejects_wildcard_with_credentials_and_allows_explicit_origin(api_client: TestClient) -> None:
    """CORS must reject wildcard '*' with allow_credentials=True and allow only explicit origins."""
    with pytest.raises(ValueError, match="Wildcard"):
        parse_cors_origins("*")

    with pytest.raises(ValueError, match="Wildcard"):
        parse_cors_origins("http://localhost:3000, *")

    allowed = api_client.options(
        "/api/alerts",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert allowed.headers.get("access-control-allow-credentials") == "true"

    disallowed = api_client.options(
        "/api/alerts",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert disallowed.headers.get("access-control-allow-origin") is None
