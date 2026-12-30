# TerraPulse

Geospatial deforestation monitoring platform and grounded AI agent for Brazilian biomes, backed by real public **INPE TerraBrasilis (DETER & PRODES)** satellite alerts in **PostGIS**.

![TerraPulse live demo showing INPE DETER/PRODES polygons, area/date filtering, and grounded AI citations](docs/assets/terrapulse-demo.gif)

## Architecture

```mermaid
flowchart LR
    INPE["INPE TerraBrasilis WFS<br/>(DETER Amazônia, PRODES, DETER Cerrado)"]
    Loader["Idempotent Loader<br/>backend/ingest_inpe.py<br/>ON CONFLICT (source, external_id)"]
    PostGIS[("PostgreSQL 15 + PostGIS<br/>inpe_alerts (MultiPolygon, 4326)<br/>agent_traces, GeospatialAreas")]
    API["FastAPI Backend<br/>/api/alerts, /api/alerts/geojson<br/>/api/alerts/summary, /api/chat, /api/traces"]
    Agent["Grounded AI Agent<br/>Allowlisted PostGIS Tools Only<br/>Citation Verifier + Injection Guard"]
    LLM["LLM Provider<br/>Anthropic API / Ollama / Replay"]
    UI["Next.js 15 + React Leaflet<br/>Real GeoJSON Polygons<br/>Area/Date Filters + Cited Chat"]

    INPE --> Loader --> PostGIS
    PostGIS --> API
    API --> Agent
    Agent --> PostGIS
    Agent <--> LLM
    API <--> UI
```

## Key Features

- **Real INPE DETER & PRODES Polygons in PostGIS**: Idempotent ingestion (`ON CONFLICT (source, external_id) DO UPDATE`) of official public WFS polygons (`deter-amz:deter_amz`, `prodes-legal-amz:yearly_deforestation`, `deter-cerrado-nb:deter_cerrado`), validated with `ST_MakeValid` and stored in `EPSG:4326` with a `GIST` spatial index.
- **Spatial & Temporal Query API**: FastAPI endpoints filter alerts by Brazilian state (`UF`), biome (`Amazon` / `Cerrado`), source (`DETER` / `PRODES`), severity, date range (`start_date`, `end_date`), and PostGIS bounding box (`bbox`), returning GeoJSON `MultiPolygon` geometries.
- **Interactive Polygon Map**: Leaflet map (SSR-disabled via `next/dynamic`) renders real PostGIS polygons with severity styling, popups, area/date filter controls, and click-to-focus from both the Alert Console and AI citations.
- **Grounded AI Agent with Citations & Traces**:
  - Uses only a **fixed allowlist of 4 parameterized PostGIS query tools** (`search_alerts`, `get_alert_by_id`, `summarize_alerts_by_area`, `get_biome_areas`) — never generates or executes raw SQL.
  - Verifies every cited alert ID (`[#<id>]`) against actual tool results returned during the run and strips ungrounded IDs.
  - Persists every run to `agent_traces` in PostgreSQL (`GET /api/traces`).
  - Supports **Anthropic API** (`LLM_PROVIDER=anthropic`), **Ollama** (`LLM_PROVIDER=ollama`), and **deterministic recorded cassettes** (`LLM_PROVIDER=replay`) for CI evaluation.
- **Security & Quality Gates**:
  - Strict CORS allowlist (`CORS_ORIGINS`) rejecting wildcard `*` when `allow_credentials=True`.
  - Automated CI running `ruff`, `mypy`, `pytest` against live PostGIS (ingestion idempotency, API filters, recorded benchmark evals, SQL injection and prompt injection tests), `eslint`, and `next build`.

## Quick Start (Docker Compose)

1. Copy both environment templates:
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```
2. Configure your LLM provider in `backend/.env`:
   - **Anthropic API (default):** set `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=<your-key>`
   - **Local Ollama:** set `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://host.docker.internal:11434`, and `OLLAMA_MODEL=llama3.1:8b`
   - **Offline deterministic demo / CI:** set `LLM_PROVIDER=replay`
3. Start all services:
   ```bash
   docker compose up --build
   ```
4. Open the application:
   - Frontend: `http://localhost:3000`
   - Backend API Docs: `http://localhost:8000/docs`
   - PostGIS: `localhost:5432` (`postgres` / `postgrespassword` / `terrapulse`)

## Ingesting Live INPE Data

On first startup (`AUTO_SEED_INPE=true`), TerraPulse idempotently loads the bundled 45-polygon real INPE TerraBrasilis snapshot (`database/inpe_sample_alerts.geojson`).

To pull fresh alerts directly from INPE TerraBrasilis WFS:

```bash
cd backend
python ingest_inpe.py --live --count 25 --since 2024-01-01
```

Running the loader multiple times is safe and idempotent (`UNIQUE (source, external_id)`).

## Running Tests Locally

### Backend (`ruff`, `mypy`, `pytest` with PostGIS)

```bash
cd backend
pip install -r requirements-dev.txt
ruff check .
mypy .
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/terrapulse LLM_PROVIDER=replay pytest -v
```

### Frontend (`eslint`, `next build`)

```bash
cd frontend
cp .env.example .env
npm ci
npm run lint
npm run build
```

## Data License & Attribution

Public deforestation and land-cover alerts are sourced from **INPE / TerraBrasilis** (`https://terrabrasilis.dpi.inpe.br`) under **CC BY-SA 4.0 / CC BY 4.0**. Per INPE's terms, DETER and PRODES polygons quantify vegetation cover changes and do not assess legal status. See [DATA_LICENSE.md](DATA_LICENSE.md) for full details.
