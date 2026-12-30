from __future__ import annotations

import json
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from agent import AgentResult, LLMProviderError, run_agent
from config import get_settings
from db import db_connection, ensure_schema, fetch_all, fetch_one
from ingest_inpe import ensure_sample_seeded
from llm_clients import build_llm_client

logger = logging.getLogger(__name__)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    try:
        with db_connection(settings.database_url) as conn:
            ensure_schema(conn, settings.schema_path)
            if settings.auto_seed_inpe:
                ensure_sample_seeded(conn, settings.inpe_sample_path)
    except Exception:
        logger.exception("Startup database bootstrap failed; endpoints will retry on request.")
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title="TerraPulse API",
        description="Geospatial INPE DETER/PRODES monitoring API and grounded AI agent.",
        version="2.0.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    def _build_alert_filters(
        state: str | None,
        biome: str | None,
        source: str | None,
        severity: str | None,
        start_date: date | None,
        end_date: date | None,
        bbox: str | None,
    ) -> tuple[str, list[Any]]:
        clauses: list[str] = []
        values: list[Any] = []

        if state:
            clauses.append("state = %s")
            values.append(state.upper())
        if biome:
            clauses.append("biome = %s")
            values.append(biome)
        if source:
            clauses.append("source = %s")
            values.append(source.upper())
        if severity:
            clauses.append("severity = %s")
            values.append(severity)
        if start_date:
            clauses.append("view_date >= %s")
            values.append(start_date)
        if end_date:
            clauses.append("view_date <= %s")
            values.append(end_date)
        if bbox:
            parts = bbox.split(",")
            if len(parts) != 4:
                raise HTTPException(
                    status_code=422,
                    detail="bbox must be four comma-separated numbers: minLon,minLat,maxLon,maxLat",
                )
            try:
                min_lon, min_lat, max_lon, max_lat = (float(p.strip()) for p in parts)
            except ValueError as exc:
                raise HTTPException(status_code=422, detail="bbox coordinates must be numeric") from exc
            if min_lon >= max_lon or min_lat >= max_lat:
                raise HTTPException(status_code=422, detail="bbox min values must be less than max values")
            clauses.append("ST_Intersects(geom, ST_MakeEnvelope(%s, %s, %s, %s, 4326))")
            values.extend([min_lon, min_lat, max_lon, max_lat])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        return where_sql, values

    @application.get("/")
    def read_root() -> dict[str, str]:
        return {"message": "Welcome to TerraPulse API", "data_source": "INPE TerraBrasilis DETER/PRODES"}

    @application.get("/health")
    def health() -> dict[str, str]:
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            row = fetch_one(conn, "SELECT PostGIS_Version() AS postgis_version;")
        return {
            "status": "ok",
            "postgis": str(row["postgis_version"]) if row else "unknown",
            "llm_provider": current_settings.llm_provider,
        }

    @application.get("/api/areas")
    def get_areas() -> list[dict[str, Any]]:
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            return fetch_all(
                conn,
                "SELECT id, region_code, name, ndvi_value FROM GeospatialAreas ORDER BY id ASC;",
            )

    @application.get("/api/alerts")
    def get_alerts(
        state: str | None = Query(default=None, pattern=r"^[A-Za-z]{2}$"),
        biome: Literal["Amazon", "Cerrado"] | None = Query(default=None),
        source: Literal["DETER", "PRODES"] | None = Query(default=None),
        severity: Literal["Low", "Medium", "High", "Critical"] | None = Query(default=None),
        start_date: date | None = Query(default=None),
        end_date: date | None = Query(default=None),
        bbox: str | None = Query(default=None, description="minLon,minLat,maxLon,maxLat"),
        limit: int = Query(default=100, ge=1, le=500),
    ) -> list[dict[str, Any]]:
        where_sql, values = _build_alert_filters(
            state=state,
            biome=biome,
            source=source,
            severity=severity,
            start_date=start_date,
            end_date=end_date,
            bbox=bbox,
        )
        values.append(limit)
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            rows = fetch_all(
                conn,
                f"""
                SELECT id, source, external_id, biome, state, municipality,
                       classname, severity, area_km2, view_date, satellite, sensor,
                       ST_AsGeoJSON(geom) AS geometry_json,
                       ST_Y(ST_Centroid(geom)) AS centroid_lat,
                       ST_X(ST_Centroid(geom)) AS centroid_lon
                FROM inpe_alerts
                {where_sql}
                ORDER BY view_date DESC, area_km2 DESC, id ASC
                LIMIT %s;
                """,
                values,
            )

        return [
            {
                "id": int(r["id"]),
                "source": str(r["source"]),
                "external_id": str(r["external_id"]),
                "biome": str(r["biome"]),
                "state": str(r["state"]),
                "municipality": r.get("municipality"),
                "classname": str(r["classname"]),
                "severity": str(r["severity"]),
                "area_km2": round(float(r["area_km2"]), 4),
                "view_date": r["view_date"].isoformat(),
                "satellite": r.get("satellite"),
                "sensor": r.get("sensor"),
                "centroid": [round(float(r["centroid_lat"]), 5), round(float(r["centroid_lon"]), 5)],
                "geometry": json.loads(r["geometry_json"]),
            }
            for r in rows
        ]

    @application.get("/api/alerts/geojson")
    def get_alerts_geojson(
        state: str | None = Query(default=None, pattern=r"^[A-Za-z]{2}$"),
        biome: Literal["Amazon", "Cerrado"] | None = Query(default=None),
        source: Literal["DETER", "PRODES"] | None = Query(default=None),
        severity: Literal["Low", "Medium", "High", "Critical"] | None = Query(default=None),
        start_date: date | None = Query(default=None),
        end_date: date | None = Query(default=None),
        bbox: str | None = Query(default=None),
        limit: int = Query(default=100, ge=1, le=500),
    ) -> dict[str, Any]:
        alerts = get_alerts(
            state=state,
            biome=biome,
            source=source,
            severity=severity,
            start_date=start_date,
            end_date=end_date,
            bbox=bbox,
            limit=limit,
        )
        return {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "id": a["id"],
                    "geometry": a["geometry"],
                    "properties": {k: v for k, v in a.items() if k != "geometry"},
                }
                for a in alerts
            ],
        }

    @application.get("/api/alerts/summary")
    def get_alerts_summary() -> dict[str, Any]:
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            totals = fetch_one(
                conn,
                """
                SELECT COUNT(*) AS total_alerts,
                       COALESCE(ROUND(SUM(area_km2)::numeric, 3), 0) AS total_area_km2,
                       COUNT(DISTINCT state) AS states_count,
                       MIN(view_date) AS min_date,
                       MAX(view_date) AS max_date
                FROM inpe_alerts;
                """,
            )
            by_source = fetch_all(
                conn,
                """
                SELECT source, COUNT(*) AS count, ROUND(SUM(area_km2)::numeric, 3) AS area_km2
                FROM inpe_alerts
                GROUP BY source
                ORDER BY source;
                """,
            )
            states = fetch_all(
                conn,
                "SELECT DISTINCT state FROM inpe_alerts ORDER BY state ASC;",
            )
        return {
            "total_alerts": int(totals["total_alerts"]) if totals else 0,
            "total_area_km2": float(totals["total_area_km2"]) if totals else 0.0,
            "states_count": int(totals["states_count"]) if totals else 0,
            "min_date": totals["min_date"].isoformat() if totals and totals["min_date"] else None,
            "max_date": totals["max_date"].isoformat() if totals and totals["max_date"] else None,
            "by_source": [
                {"source": str(r["source"]), "count": int(r["count"]), "area_km2": float(r["area_km2"])}
                for r in by_source
            ],
            "states": [str(r["state"]) for r in states],
        }

    @application.post("/api/chat", response_model=AgentResult)
    def chat(request: ChatRequest) -> AgentResult:
        current_settings = get_settings()
        try:
            client = build_llm_client(current_settings)
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        try:
            with db_connection(current_settings.database_url) as conn:
                return run_agent(conn, client, request.message)
        except LLMProviderError as exc:
            raise HTTPException(
                status_code=502,
                detail=f"{exc} (trace_id={exc.trace_id})",
            ) from exc

    @application.get("/api/traces")
    def list_traces(limit: int = Query(default=20, ge=1, le=100)) -> list[dict[str, Any]]:
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            rows = fetch_all(
                conn,
                """
                SELECT trace_id::text AS trace_id, question, provider, model,
                       tool_calls, cited_alert_ids, reply, status, latency_ms, created_at
                FROM agent_traces
                ORDER BY created_at DESC
                LIMIT %s;
                """,
                (limit,),
            )
        for row in rows:
            if hasattr(row.get("created_at"), "isoformat"):
                row["created_at"] = row["created_at"].isoformat()
        return rows

    @application.get("/api/traces/{trace_id}")
    def get_trace(trace_id: str) -> dict[str, Any]:
        current_settings = get_settings()
        with db_connection(current_settings.database_url) as conn:
            row = fetch_one(
                conn,
                """
                SELECT trace_id::text AS trace_id, question, provider, model,
                       tool_calls, cited_alert_ids, reply, status, latency_ms, created_at
                FROM agent_traces
                WHERE trace_id::text = %s;
                """,
                (trace_id,),
            )
        if row is None:
            raise HTTPException(status_code=404, detail="Trace not found")
        if hasattr(row.get("created_at"), "isoformat"):
            row["created_at"] = row["created_at"].isoformat()
        return row

    return application


app = create_app()
