from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

import psycopg2
from psycopg2.extensions import connection as PgConnection
from psycopg2.extras import RealDictCursor

from config import get_settings


def connect_db(database_url: str | None = None) -> PgConnection:
    url = database_url or get_settings().database_url
    return psycopg2.connect(url)


@contextmanager
def db_connection(database_url: str | None = None) -> Iterator[PgConnection]:
    conn = connect_db(database_url)
    try:
        yield conn
    finally:
        conn.close()


def ensure_schema(conn: PgConnection, schema_path: Path | None = None) -> None:
    path = schema_path or get_settings().schema_path
    sql = path.read_text(encoding="utf-8")
    with conn.cursor() as cur:
        cur.execute(sql)
    conn.commit()


def fetch_all(
    conn: PgConnection,
    query: str,
    params: tuple[Any, ...] | list[Any] = (),
) -> list[dict[str, Any]]:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(query, params)
        rows = cur.fetchall()
    return [dict(row) for row in rows]


def fetch_one(
    conn: PgConnection,
    query: str,
    params: tuple[Any, ...] | list[Any] = (),
) -> dict[str, Any] | None:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(query, params)
        row = cur.fetchone()
    return dict(row) if row is not None else None
