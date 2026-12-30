from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path
from urllib.parse import urlparse, urlunparse

import psycopg2
import pytest
from fastapi.testclient import TestClient
from psycopg2 import sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from psycopg2.extensions import connection as PgConnection

from db import db_connection, ensure_schema
from ingest_inpe import ingest_geojson_file

SAMPLE_GEOJSON = Path(__file__).resolve().parents[2] / "database" / "inpe_sample_alerts.geojson"
SCHEMA_SQL = Path(__file__).resolve().parents[2] / "database" / "schema.sql"
DEFAULT_TEST_DB_URL = "postgresql://postgres:postgrespassword@localhost:5432/terrapulse_test"


def _ensure_test_database(test_db_url: str) -> None:
    parsed = urlparse(test_db_url)
    db_name = parsed.path.lstrip("/")
    if not db_name or db_name == "terrapulse":
        raise RuntimeError(
            "Refusing to run destructive tests against the dev database 'terrapulse'. "
            "Set TEST_DATABASE_URL to a dedicated test database (e.g. terrapulse_test)."
        )
    admin_url = urlunparse(parsed._replace(path="/postgres"))
    conn = psycopg2.connect(admin_url)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s;", (db_name,))
            if cur.fetchone() is None:
                cur.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(db_name)))
    finally:
        conn.close()


@pytest.fixture(scope="session")
def database_url() -> str:
    url = os.getenv("TEST_DATABASE_URL", DEFAULT_TEST_DB_URL)
    _ensure_test_database(url)
    return url


@pytest.fixture()
def pg_conn(database_url: str) -> Iterator[PgConnection]:
    with db_connection(database_url) as conn:
        ensure_schema(conn, SCHEMA_SQL)
        with conn.cursor() as cur:
            cur.execute("TRUNCATE TABLE agent_traces, inpe_alerts RESTART IDENTITY CASCADE;")
        conn.commit()
        ingest_geojson_file(conn, SAMPLE_GEOJSON)
        yield conn


@pytest.fixture()
def api_client(
    pg_conn: PgConnection,
    database_url: str,
    monkeypatch: pytest.MonkeyPatch,
) -> TestClient:
    del pg_conn
    monkeypatch.setenv("DATABASE_URL", database_url)
    monkeypatch.setenv("LLM_PROVIDER", "replay")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    monkeypatch.setenv("AUTO_SEED_INPE", "false")

    from main import create_app

    return TestClient(create_app())
