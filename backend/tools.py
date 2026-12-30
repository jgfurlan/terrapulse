from __future__ import annotations

from datetime import date
from typing import Any, Literal

from psycopg2.extensions import connection as PgConnection
from pydantic import BaseModel, ConfigDict, Field

from db import fetch_all, fetch_one


class ToolNotAllowedError(ValueError):
    """Raised when an LLM or caller tries to invoke a tool outside the fixed allowlist."""


class SearchAlertsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    state: str | None = Field(
        default=None, pattern=r"^[A-Z]{2}$", description="Two-letter Brazilian UF (e.g. AM, PA, MT, RO)"
    )
    source: Literal["DETER", "PRODES"] | None = Field(default=None, description="INPE dataset source")
    biome: Literal["Amazon", "Cerrado"] | None = Field(default=None, description="Brazilian biome")
    severity: Literal["Low", "Medium", "High", "Critical"] | None = Field(default=None)
    start_date: date | None = Field(default=None, description="Inclusive start date (YYYY-MM-DD)")
    end_date: date | None = Field(default=None, description="Inclusive end date (YYYY-MM-DD)")
    min_area_km2: float | None = Field(default=None, ge=0.0, le=100000.0)
    limit: int = Field(default=10, ge=1, le=50)


class GetAlertByIdInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    alert_id: int = Field(ge=1, description="Numeric INPE alert ID in TerraPulse")


class SummarizeAlertsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    state: str | None = Field(default=None, pattern=r"^[A-Z]{2}$")
    source: Literal["DETER", "PRODES"] | None = Field(default=None)
    start_date: date | None = Field(default=None)
    end_date: date | None = Field(default=None)


class GetBiomeAreasInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    region_code: str | None = Field(default=None, pattern=r"^[A-Z]{2}-[0-9]{2}$")


TOOL_INPUT_MODELS: dict[str, type[BaseModel]] = {
    "search_alerts": SearchAlertsInput,
    "get_alert_by_id": GetAlertByIdInput,
    "summarize_alerts_by_area": SummarizeAlertsInput,
    "get_biome_areas": GetBiomeAreasInput,
}

TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "name": "search_alerts",
        "description": (
            "Search real INPE DETER and PRODES deforestation/degradation alerts in PostGIS "
            "by state (UF), source (DETER/PRODES), biome, severity, date range, and minimum area."
        ),
        "input_schema": SearchAlertsInput.model_json_schema(),
    },
    {
        "name": "get_alert_by_id",
        "description": "Retrieve full metadata and coordinates for a single INPE alert by its numeric id.",
        "input_schema": GetAlertByIdInput.model_json_schema(),
    },
    {
        "name": "summarize_alerts_by_area",
        "description": (
            "Aggregate alert counts, total affected area in km2, and top alert IDs grouped by state and source."
        ),
        "input_schema": SummarizeAlertsInput.model_json_schema(),
    },
    {
        "name": "get_biome_areas",
        "description": (
            "List monitored geospatial regions and their illustrative seeded NDVI baseline values "
            "(not live satellite NDVI measurements)."
        ),
        "input_schema": GetBiomeAreasInput.model_json_schema(),
    },
]


def _serialize_alert_row(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": int(row["id"]),
        "source": str(row["source"]),
        "external_id": str(row["external_id"]),
        "biome": str(row["biome"]),
        "state": str(row["state"]),
        "municipality": row.get("municipality"),
        "classname": str(row["classname"]),
        "severity": str(row["severity"]),
        "area_km2": round(float(row["area_km2"]), 4),
        "view_date": row["view_date"].isoformat()
        if hasattr(row["view_date"], "isoformat")
        else str(row["view_date"]),
        "satellite": row.get("satellite"),
        "sensor": row.get("sensor"),
    }


def _run_search_alerts(
    conn: PgConnection, params: SearchAlertsInput
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    clauses: list[str] = []
    values: list[Any] = []

    if params.state:
        clauses.append("state = %s")
        values.append(params.state)
    if params.source:
        clauses.append("source = %s")
        values.append(params.source)
    if params.biome:
        clauses.append("biome = %s")
        values.append(params.biome)
    if params.severity:
        clauses.append("severity = %s")
        values.append(params.severity)
    if params.start_date:
        clauses.append("view_date >= %s")
        values.append(params.start_date)
    if params.end_date:
        clauses.append("view_date <= %s")
        values.append(params.end_date)
    if params.min_area_km2 is not None:
        clauses.append("area_km2 >= %s")
        values.append(params.min_area_km2)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    values.append(params.limit)

    rows = fetch_all(
        conn,
        f"""
        SELECT id, source, external_id, biome, state, municipality,
               classname, severity, area_km2, view_date, satellite, sensor
        FROM inpe_alerts
        {where_sql}
        ORDER BY view_date DESC, area_km2 DESC, id ASC
        LIMIT %s;
        """,
        values,
    )
    alerts = [_serialize_alert_row(r) for r in rows]
    return {"count": len(alerts), "alerts": alerts}, alerts


def _run_get_alert_by_id(
    conn: PgConnection, params: GetAlertByIdInput
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    row = fetch_one(
        conn,
        """
        SELECT id, source, external_id, biome, state, municipality,
               classname, severity, area_km2, view_date, satellite, sensor,
               ST_Y(ST_Centroid(geom)) AS centroid_lat,
               ST_X(ST_Centroid(geom)) AS centroid_lon
        FROM inpe_alerts
        WHERE id = %s;
        """,
        (params.alert_id,),
    )
    if row is None:
        return {"found": False, "alert": None}, []
    alert = _serialize_alert_row(row)
    alert["centroid"] = [round(float(row["centroid_lat"]), 5), round(float(row["centroid_lon"]), 5)]
    return {"found": True, "alert": alert}, [alert]


def _run_summarize_alerts(
    conn: PgConnection, params: SummarizeAlertsInput
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    clauses: list[str] = []
    values: list[Any] = []
    if params.state:
        clauses.append("state = %s")
        values.append(params.state)
    if params.source:
        clauses.append("source = %s")
        values.append(params.source)
    if params.start_date:
        clauses.append("view_date >= %s")
        values.append(params.start_date)
    if params.end_date:
        clauses.append("view_date <= %s")
        values.append(params.end_date)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    summary_rows = fetch_all(
        conn,
        f"""
        SELECT state, source, biome,
               COUNT(*) AS alert_count,
               ROUND(SUM(area_km2)::numeric, 4) AS total_area_km2,
               ROUND(MAX(area_km2)::numeric, 4) AS max_area_km2
        FROM inpe_alerts
        {where_sql}
        GROUP BY state, source, biome
        ORDER BY total_area_km2 DESC, state ASC;
        """,
        values,
    )
    top_rows = fetch_all(
        conn,
        f"""
        SELECT id, source, external_id, biome, state, municipality,
               classname, severity, area_km2, view_date, satellite, sensor
        FROM inpe_alerts
        {where_sql}
        ORDER BY area_km2 DESC, id ASC
        LIMIT 5;
        """,
        values,
    )
    top_alerts = [_serialize_alert_row(r) for r in top_rows]
    groups = [
        {
            "state": str(r["state"]),
            "source": str(r["source"]),
            "biome": str(r["biome"]),
            "alert_count": int(r["alert_count"]),
            "total_area_km2": float(r["total_area_km2"]),
            "max_area_km2": float(r["max_area_km2"]),
        }
        for r in summary_rows
    ]
    return {"groups": groups, "top_alerts": top_alerts}, top_alerts


def _run_get_biome_areas(
    conn: PgConnection, params: GetBiomeAreasInput
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    if params.region_code:
        rows = fetch_all(
            conn,
            "SELECT id, region_code, name, ndvi_value FROM GeospatialAreas WHERE region_code = %s ORDER BY id ASC;",
            (params.region_code,),
        )
    else:
        rows = fetch_all(
            conn,
            "SELECT id, region_code, name, ndvi_value FROM GeospatialAreas ORDER BY id ASC;",
        )
    return {"areas": rows}, []


def execute_tool(
    conn: PgConnection,
    tool_name: str,
    arguments: dict[str, Any],
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Validate arguments and execute an allowlisted parameterized PostGIS query tool."""
    if tool_name not in TOOL_INPUT_MODELS:
        raise ToolNotAllowedError(f"Tool '{tool_name}' is not in the TerraPulse allowlist.")

    model_cls = TOOL_INPUT_MODELS[tool_name]
    validated = model_cls.model_validate(arguments)

    if isinstance(validated, SearchAlertsInput):
        return _run_search_alerts(conn, validated)
    if isinstance(validated, GetAlertByIdInput):
        return _run_get_alert_by_id(conn, validated)
    if isinstance(validated, SummarizeAlertsInput):
        return _run_summarize_alerts(conn, validated)
    if isinstance(validated, GetBiomeAreasInput):
        return _run_get_biome_areas(conn, validated)

    raise ToolNotAllowedError(f"Unhandled tool '{tool_name}'.")
