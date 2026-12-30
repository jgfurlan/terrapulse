from __future__ import annotations

import json
from pathlib import Path

from psycopg2.extensions import connection as PgConnection

from db import fetch_all, fetch_one
from ingest_inpe import ingest_geojson_file, normalize_feature, upsert_alerts

SAMPLE_GEOJSON = Path(__file__).resolve().parents[2] / "database" / "inpe_sample_alerts.geojson"


def test_inpe_ingestion_loads_real_deter_and_prodes_polygons_idempotently(pg_conn: PgConnection) -> None:
    """Idempotent PostGIS ingestion of real INPE DETER/PRODES polygons with valid WGS84 geometries."""
    with pg_conn.cursor() as cur:
        cur.execute("TRUNCATE TABLE inpe_alerts RESTART IDENTITY CASCADE;")
    pg_conn.commit()

    first_run = ingest_geojson_file(pg_conn, SAMPLE_GEOJSON)
    assert first_run.inserted == 45
    assert first_run.updated == 0
    assert first_run.skipped == 0

    second_run = ingest_geojson_file(pg_conn, SAMPLE_GEOJSON)
    assert second_run.inserted == 0
    assert second_run.updated == 45

    totals = fetch_one(
        pg_conn,
        """
        SELECT COUNT(*) AS total,
               bool_and(ST_IsValid(geom)) AS all_valid,
               bool_and(ST_SRID(geom) = 4326) AS all_wgs84,
               bool_and(GeometryType(geom) = 'MULTIPOLYGON') AS all_multipolygons
        FROM inpe_alerts;
        """,
    )
    assert totals is not None
    assert totals["total"] == 45
    assert totals["all_valid"] is True
    assert totals["all_wgs84"] is True
    assert totals["all_multipolygons"] is True

    by_source = {
        row["source"]: int(row["cnt"])
        for row in fetch_all(pg_conn, "SELECT source, COUNT(*) AS cnt FROM inpe_alerts GROUP BY source;")
    }
    assert by_source == {"DETER": 30, "PRODES": 15}

    severities = {
        row["severity"]: int(row["cnt"])
        for row in fetch_all(pg_conn, "SELECT severity, COUNT(*) AS cnt FROM inpe_alerts GROUP BY severity;")
    }
    assert set(severities.keys()) == {"Low", "Medium", "High", "Critical"}


def test_deter_gid_rename_from_curr_to_hist_does_not_duplicate(pg_conn: PgConnection) -> None:
    """Re-ingesting a DETER alert after INPE archives gid *_curr -> *_hist updates in place without duplicating."""
    payload = json.loads(SAMPLE_GEOJSON.read_text(encoding="utf-8"))
    deter_feature = next(f for f in payload["features"] if f["properties"].get("_source") == "DETER")

    archived_feature = json.loads(json.dumps(deter_feature))
    original_gid = str(archived_feature["properties"]["gid"])
    archived_gid = (
        original_gid.replace("_curr", "_hist") if "_curr" in original_gid else f"{original_gid}_hist"
    )
    archived_feature["properties"]["gid"] = archived_gid

    rec = normalize_feature(archived_feature)
    assert rec is not None

    stats = upsert_alerts(pg_conn, [rec])
    assert stats.inserted == 0
    assert stats.updated == 1

    count_row = fetch_one(pg_conn, "SELECT COUNT(*) AS cnt FROM inpe_alerts;")
    assert count_row is not None
    assert count_row["cnt"] == 45

    updated_row = fetch_one(
        pg_conn,
        "SELECT external_id FROM inpe_alerts WHERE source = 'DETER' AND dedup_key = %s;",
        (rec.dedup_key,),
    )
    assert updated_row is not None
    assert updated_row["external_id"] == archived_gid


def test_zero_area_polygon_from_live_feed_is_skipped_not_stored_empty(pg_conn: PgConnection) -> None:
    """Live proof found a PRODES polygon that repairs to an empty geometry and crashed /api/alerts centroids."""
    with pg_conn.cursor() as cur:
        cur.execute("TRUNCATE TABLE inpe_alerts RESTART IDENTITY CASCADE;")
    pg_conn.commit()

    payload = json.loads(SAMPLE_GEOJSON.read_text(encoding="utf-8"))
    good = payload["features"][0]
    flat = json.loads(json.dumps(good))
    flat["properties"]["gid"] = "zero-area-1"
    flat["properties"]["uuid"] = "zero-area-1"
    flat["geometry"] = {"type": "Polygon", "coordinates": [[[-55.0, -8.0], [-54.9, -8.0], [-54.8, -8.0], [-55.0, -8.0]]]}

    records = [r for r in (normalize_feature(good), normalize_feature(flat)) if r is not None]
    assert len(records) == 2
    stats = upsert_alerts(pg_conn, records)

    assert (stats.inserted, stats.skipped, stats.total_processed) == (1, 1, 1)
    row = fetch_one(pg_conn, "SELECT COUNT(*) AS n, bool_or(ST_IsEmpty(geom)) AS any_empty FROM inpe_alerts;")
    assert row is not None
    assert (row["n"], row["any_empty"]) == (1, False)
