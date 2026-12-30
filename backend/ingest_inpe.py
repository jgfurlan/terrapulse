from __future__ import annotations

import argparse
import hashlib
import json
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any, Literal

import httpx
from psycopg2.extensions import connection as PgConnection
from pydantic import BaseModel, Field

from config import get_settings
from db import db_connection, ensure_schema

INPE_WFS_LAYERS: dict[str, dict[str, str]] = {
    "deter_amz": {
        "url": "https://terrabrasilis.dpi.inpe.br/geoserver/deter-amz/wfs",
        "type_name": "deter-amz:deter_amz",
        "source": "DETER",
        "biome": "Amazon",
        "date_field": "view_date",
    },
    "prodes_amz": {
        "url": "https://terrabrasilis.dpi.inpe.br/geoserver/prodes-legal-amz/wfs",
        "type_name": "prodes-legal-amz:yearly_deforestation",
        "source": "PRODES",
        "biome": "Amazon",
        "date_field": "image_date",
    },
    "deter_cerrado": {
        "url": "https://terrabrasilis.dpi.inpe.br/geoserver/deter-cerrado-nb/wfs",
        "type_name": "deter-cerrado-nb:deter_cerrado",
        "source": "DETER",
        "biome": "Cerrado",
        "date_field": "view_date",
    },
}


class InpeAlertRecord(BaseModel):
    source: Literal["DETER", "PRODES"]
    dedup_key: str = Field(min_length=1, max_length=128)
    external_id: str = Field(min_length=1, max_length=128)
    biome: str = Field(min_length=1, max_length=32)
    state: str = Field(min_length=2, max_length=4)
    municipality: str | None = Field(default=None, max_length=128)
    classname: str = Field(min_length=1, max_length=64)
    severity: Literal["Low", "Medium", "High", "Critical"]
    area_km2: float = Field(ge=0.0)
    view_date: date
    satellite: str | None = Field(default=None, max_length=64)
    sensor: str | None = Field(default=None, max_length=64)
    geometry: dict[str, Any]
    raw_properties: dict[str, Any] = Field(default_factory=dict)


@dataclass(frozen=True)
class IngestStats:
    inserted: int
    updated: int
    skipped: int
    total_processed: int


def classify_severity(classname: str, area_km2: float) -> Literal["Low", "Medium", "High", "Critical"]:
    """TerraPulse area/class severity scale (derived locally, not an official INPE field)."""
    upper = classname.upper()
    if area_km2 >= 1.0 or "MINERACAO" in upper:
        return "Critical"
    if area_km2 >= 0.25:
        return "High"
    if area_km2 >= 0.10 or "DEGRADACAO" in upper or "CICATRIZ" in upper:
        return "Medium"
    return "Low"


def compute_dedup_key(
    source: Literal["DETER", "PRODES"],
    external_id: str,
    view_date: date,
    geometry: dict[str, Any],
) -> str:
    """Compute a stable deduplication key.

    INPE DETER renames gid suffixes when archiving alerts from *_curr to *_hist,
    so DETER deduplicates on view_date + SHA-256 of canonical geometry while keeping
    the latest gid in external_id for display. PRODES UUIDs are stable.
    """
    if source == "PRODES":
        return external_id[:128]
    canonical_geom = json.dumps(geometry, sort_keys=True, separators=(",", ":")).encode("utf-8")
    geom_hash = hashlib.sha256(canonical_geom).hexdigest()[:32]
    return f"{view_date.isoformat()}:{geom_hash}"


def _parse_date(raw: Any) -> date:
    text = str(raw or "").strip()
    if len(text) >= 10:
        return date.fromisoformat(text[:10])
    raise ValueError(f"Invalid INPE alert date: {raw!r}")


def normalize_feature(
    feature: dict[str, Any],
    default_source: Literal["DETER", "PRODES"] | None = None,
    default_biome: str | None = None,
) -> InpeAlertRecord | None:
    geometry = feature.get("geometry")
    if not isinstance(geometry, dict) or geometry.get("type") not in {"Polygon", "MultiPolygon"}:
        return None

    props = dict(feature.get("properties") or {})
    raw_source = str(props.get("_source") or default_source or "").upper()
    if raw_source not in {"DETER", "PRODES"}:
        if "uuid" in props or "main_class" in props:
            raw_source = "PRODES"
        else:
            raw_source = "DETER"
    source: Literal["DETER", "PRODES"] = "PRODES" if raw_source == "PRODES" else "DETER"

    biome = str(props.get("_biome") or default_biome or "Amazon")

    if source == "PRODES":
        external_id = str(props.get("uuid") or props.get("fid") or feature.get("id") or "").strip()
        state = str(props.get("state") or "").strip().upper()
        municipality = str(props.get("municipality") or "").strip() or None
        classname = str(props.get("main_class") or props.get("class_name") or "DESMATAMENTO").strip()
        area_km2 = float(props.get("area_km") or 0.0)
        view_date = _parse_date(props.get("image_date") or props.get("publish_year"))
    else:
        external_id = str(props.get("gid") or feature.get("id") or "").strip()
        state = str(props.get("uf") or "").strip().upper()
        municipality = str(props.get("municipality") or "").strip() or None
        classname = str(props.get("classname") or "DESMATAMENTO_CR").strip()
        area_val = props.get("areamunkm")
        if area_val is None:
            area_val = props.get("areatotalkm")
        area_km2 = float(area_val or 0.0)
        view_date = _parse_date(props.get("view_date") or props.get("publish_month"))

    if not external_id or len(state) < 2:
        return None

    clean_props = {k: v for k, v in props.items() if not k.startswith("_")}
    return InpeAlertRecord(
        source=source,
        dedup_key=compute_dedup_key(source, external_id, view_date, geometry),
        external_id=external_id,
        biome=biome,
        state=state[:4],
        municipality=municipality,
        classname=classname[:64],
        severity=classify_severity(classname, area_km2),
        area_km2=round(max(area_km2, 0.0), 6),
        view_date=view_date,
        satellite=str(props.get("satellite")).strip() if props.get("satellite") else None,
        sensor=str(props.get("sensor")).strip() if props.get("sensor") else None,
        geometry=geometry,
        raw_properties=clean_props,
    )


def upsert_alerts(conn: PgConnection, records: list[InpeAlertRecord]) -> IngestStats:
    inserted = 0
    updated = 0
    skipped_empty = 0
    polygon_sql = "ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)), 3))"
    sql = """
        INSERT INTO inpe_alerts (
            source, dedup_key, external_id, biome, state, municipality,
            classname, severity, area_km2, view_date,
            satellite, sensor, geom, raw_properties
        )
        VALUES (
            %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s,
            %s, %s,
            -- Extract only polygonal components (type 3) because ST_MakeValid can return
            -- a GeometryCollection when real INPE rings contain degenerate spikes.
            ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)), 3)),
            %s::jsonb
        )
        ON CONFLICT (source, dedup_key) DO UPDATE SET
            external_id = EXCLUDED.external_id,
            biome = EXCLUDED.biome,
            state = EXCLUDED.state,
            municipality = EXCLUDED.municipality,
            classname = EXCLUDED.classname,
            severity = EXCLUDED.severity,
            area_km2 = EXCLUDED.area_km2,
            view_date = EXCLUDED.view_date,
            satellite = EXCLUDED.satellite,
            sensor = EXCLUDED.sensor,
            geom = EXCLUDED.geom,
            raw_properties = EXCLUDED.raw_properties,
            ingested_at = NOW()
        RETURNING (xmax = 0) AS was_inserted;
    """
    with conn.cursor() as cur:
        for rec in records:
            # Degenerate INPE rings (zero area) collapse to an empty geometry after repair; storing
            # one would break centroid-based reads, so they are skipped instead.
            cur.execute(f"SELECT ST_IsEmpty({polygon_sql})", (json.dumps(rec.geometry),))
            empty_row = cur.fetchone()
            if empty_row and bool(empty_row[0]):
                skipped_empty += 1
                continue
            cur.execute(
                sql,
                (
                    rec.source,
                    rec.dedup_key,
                    rec.external_id,
                    rec.biome,
                    rec.state,
                    rec.municipality,
                    rec.classname,
                    rec.severity,
                    rec.area_km2,
                    rec.view_date,
                    rec.satellite,
                    rec.sensor,
                    json.dumps(rec.geometry),
                    json.dumps(rec.raw_properties, default=str),
                ),
            )
            row = cur.fetchone()
            if row and bool(row[0]):
                inserted += 1
            else:
                updated += 1
    conn.commit()
    return IngestStats(
        inserted=inserted,
        updated=updated,
        skipped=skipped_empty,
        total_processed=len(records) - skipped_empty,
    )


def ingest_geojson_file(conn: PgConnection, geojson_path: Path) -> IngestStats:
    payload = json.loads(geojson_path.read_text(encoding="utf-8"))
    features = payload.get("features", [])
    records: list[InpeAlertRecord] = []
    skipped = 0
    for feature in features:
        rec = normalize_feature(feature)
        if rec is None:
            skipped += 1
        else:
            records.append(rec)
    stats = upsert_alerts(conn, records)
    return IngestStats(
        inserted=stats.inserted,
        updated=stats.updated,
        skipped=skipped + stats.skipped,
        total_processed=stats.total_processed,
    )


def fetch_wfs_features(
    layer_key: str,
    count: int = 20,
    since_date: str | None = None,
    timeout: float = 30.0,
) -> list[InpeAlertRecord]:
    layer = INPE_WFS_LAYERS[layer_key]
    params: dict[str, str | int] = {
        "service": "WFS",
        "version": "2.0.0",
        "request": "GetFeature",
        "typeName": layer["type_name"],
        "outputFormat": "application/json",
        "srsName": "EPSG:4326",
        "count": count,
    }
    if since_date:
        if layer["source"] == "PRODES":
            year = int(since_date[:4])
            params["CQL_FILTER"] = f"year >= {year}"
        else:
            params["CQL_FILTER"] = f"{layer['date_field']} >= '{since_date}'"

    response = httpx.get(layer["url"], params=params, timeout=timeout)
    response.raise_for_status()
    data = response.json()
    source: Literal["DETER", "PRODES"] = "PRODES" if layer["source"] == "PRODES" else "DETER"
    records: list[InpeAlertRecord] = []
    for feature in data.get("features", []):
        rec = normalize_feature(feature, default_source=source, default_biome=layer["biome"])
        if rec is not None:
            records.append(rec)
    return records


def ensure_sample_seeded(conn: PgConnection, sample_path: Path | None = None) -> IngestStats | None:
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) FROM inpe_alerts;")
        row = cur.fetchone()
        existing = int(row[0]) if row else 0
    if existing > 0:
        return None
    path = sample_path or get_settings().inpe_sample_path
    if not path.exists():
        return None
    return ingest_geojson_file(conn, path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Idempotently ingest INPE DETER/PRODES alerts into PostGIS.")
    parser.add_argument("--file", type=Path, help="Local GeoJSON snapshot path")
    parser.add_argument(
        "--live", action="store_true", help="Fetch live public alerts from INPE TerraBrasilis WFS"
    )
    parser.add_argument("--count", type=int, default=20, help="Features per WFS layer when using --live")
    parser.add_argument(
        "--since", type=str, default="2024-01-01", help="Start date filter (YYYY-MM-DD) for --live"
    )
    args = parser.parse_args()

    settings = get_settings()
    with db_connection(settings.database_url) as conn:
        ensure_schema(conn, settings.schema_path)
        if args.live:
            all_records: list[InpeAlertRecord] = []
            for key in INPE_WFS_LAYERS:
                all_records.extend(fetch_wfs_features(key, count=args.count, since_date=args.since))
            stats = upsert_alerts(conn, all_records)
        else:
            target = args.file or settings.inpe_sample_path
            stats = ingest_geojson_file(conn, target)
    print(
        f"INPE ingestion complete: inserted={stats.inserted} updated={stats.updated} "
        f"skipped={stats.skipped} total={stats.total_processed}"
    )


if __name__ == "__main__":
    main()
