from __future__ import annotations

from pathlib import Path

from psycopg2.extensions import connection as PgConnection

from db import fetch_all, fetch_one
from ingest_inpe import ingest_geojson_file

SAMPLE_GEOJSON = Path(__file__).resolve().parents[2] / "database" / "inpe_sample_alerts.geojson"


def test_inpe_ingestion_loads_real_deter_and_prodes_polygons_idempotently(pg_conn: PgConnection) -> None:
    """LAF-73 terrapulse-agente (1): idempotent PostGIS ingestion of real INPE DETER/PRODES polygons."""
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
