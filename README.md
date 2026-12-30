# TerraPulse

Geospatial deforestation monitoring platform and grounded AI agent for Brazilian biomes, backed by real public **INPE TerraBrasilis (DETER & PRODES)** satellite alerts in **PostGIS**.

> **Live Static Demo (GitHub Pages):** https://jgfurlan.github.io/terrapulse/
> Opens directly in the browser with **no backend and no API key** — renders all 45 bundled real INPE polygons (`database/inpe_sample_alerts.geojson`), runs area (state/biome), date, source, and severity filters in the browser, and replays only the 5 pre-recorded benchmark queries from `backend/evals/recorded_responses.json` (never a live LLM call).

![TerraPulse live demo showing INPE DETER/PRODES polygons, area/date filtering, and grounded AI citations in deterministic replay mode](docs/assets/terrapulse-demo.gif)

*Demo recorded locally against live PostGIS and FastAPI using `LLM_PROVIDER=replay` (deterministic scripted benchmark tool plans, no external LLM call).*

## Architecture

```mermaid
flowchart LR
    INPE["INPE TerraBrasilis WFS<br/>(DETER Amazônia, PRODES, DETER Cerrado)"]
    Loader["Idempotent Loader<br/>backend/ingest_inpe.py<br/>ON CONFLICT (source, dedup_key)"]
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

- **Real INPE DETER & PRODES Polygons in PostGIS**: Idempotent ingestion (`ON CONFLICT (source, dedup_key) DO UPDATE`) of official public WFS polygons (`deter-amz:deter_amz`, `prodes-legal-amz:yearly_deforestation`, `deter-cerrado-nb:deter_cerrado`), validated with `ST_CollectionExtract(ST_MakeValid(...), 3)` and stored in `EPSG:4326` with a `GIST` spatial index. Because INPE DETER renames `gid` suffixes when archiving alerts from `*_curr` to `*_hist`, DETER deduplicates on `view_date + SHA-256(geometry)` while keeping the latest `gid` in `external_id` for display.
- **Spatial & Temporal Query API**: FastAPI endpoints filter alerts by Brazilian state (`UF`), biome (`Amazon` / `Cerrado`), source (`DETER` / `PRODES`), TerraPulse severity scale, date range (`start_date`, `end_date`), and PostGIS bounding box (`bbox`), returning GeoJSON `MultiPolygon` geometries.
- **Full-Screen Spatial Console**: The Leaflet map (SSR-disabled via `next/dynamic`) fills the window and renders real PostGIS polygons with TerraPulse's area/class severity scale (`>= 1.0`, `>= 0.25`, `>= 0.10` km² and mining — not an official INPE field).
  - A frosted-glass command bar floats over the map with the state, biome, source, severity and date filters, KPIs that follow the filtered subset, and the four illustrative NDVI baselines folded into a popover.
  - A retractable dock holds the Alert Console and the AI agent; on a phone the map stays at the top of the first screen and the dock becomes two tabs.
  - Selecting a polygon, an alert row or an AI citation zooms to the polygon and opens a Technical Inspector (INPE class, municipality, area in km² and ha, satellite/sensor, INPE WFS ID, centroid).
  - Keyless basemaps are switchable on the map (Esri Dark Gray Canvas, Esri World Imagery, OpenStreetMap); map labels are React text nodes (no `innerHTML`), and the interface honours `prefers-reduced-motion` and `prefers-reduced-transparency`.
  - Design spec: [`docs/specs/LAF-163-spatial-ui/`](docs/specs/LAF-163-spatial-ui/product.md).
- **Grounded AI Agent with Citations & Traces**:
  - Uses only a **fixed allowlist of 4 parameterized PostGIS query tools** (`search_alerts`, `get_alert_by_id`, `summarize_alerts_by_area`, `get_biome_areas`) — never generates or executes raw SQL. Note: `GeospatialAreas` NDVI numbers are illustrative seeded regional baselines, not live satellite NDVI measurements.
  - Verifies every cited alert ID (`[#<id>]`) against actual tool results returned during the run and strips ungrounded IDs.
  - Persists every run (including provider errors as `llm_error` and blocked injections as `blocked_injection`) to `agent_traces` in PostgreSQL (`GET /api/traces`).
  - Supports **Anthropic API** (`LLM_PROVIDER=anthropic`, default model `claude-sonnet-5-5`), **Ollama** (`LLM_PROVIDER=ollama`), and **deterministic scripted-cassette replay** (`LLM_PROVIDER=replay`) for offline CI benchmark evaluation. In `replay` mode, tool-call plans are hand-authored for the 5 benchmark questions and responses are template-formatted from live PostGIS outputs; free-form questions require `anthropic` or `ollama`.
- **Security & Quality Gates**:
  - Strict CORS allowlist (`CORS_ORIGINS`) rejecting wildcard `*` when `allow_credentials=True`.
  - Automated CI running `ruff`, `mypy`, `pytest` against a dedicated `terrapulse_test` PostGIS database (ingestion idempotency including DETER `_curr` → `_hist` archival, API filters, scripted benchmark evals, SQL injection and prompt injection tests), `prepare:static` sync verification, `eslint`, `npm test`, `next build`, and `build:static` (plus automated GitHub Pages deployment via `.github/workflows/pages.yml`).

## Quick Start (Docker Compose)

1. Copy both environment templates:
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```
2. Configure your LLM provider in `backend/.env`:
   - **Anthropic API (default):** set `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=<your-key>`
   - **Local Ollama:** set `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://host.docker.internal:11434`, and `OLLAMA_MODEL=llama3.1:8b`
   - **Offline scripted benchmark demo / CI:** set `LLM_PROVIDER=replay`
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

Running the loader multiple times is idempotent (`UNIQUE (source, dedup_key)`), including across DETER `_curr` → `_hist` archival renames (unless INPE revises a polygon's geometry itself).

## Running Tests Locally

### Backend (`ruff`, `mypy`, `pytest` with PostGIS)

Tests automatically create and use a dedicated `terrapulse_test` database (leaving your `terrapulse` dev database untouched):

```bash
cd backend
pip install -r requirements-dev.txt
ruff check .
mypy .
TEST_DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/terrapulse_test LLM_PROVIDER=replay pytest -v
```

### Frontend (`eslint`, `test`, `next build`, static export)

```bash
cd frontend
cp .env.example .env
npm ci
npm run lint
npm test
npm run build
```

### End-to-End Journeys (Playwright, Local Only)

The journeys drive the console in Chromium as a user would, at 1440x900 and 375x812. They serve the static export on `127.0.0.1` and block every request to another host, so no map tile or API is contacted. They are not part of CI.

```bash
cd frontend
npx playwright install chromium
NEXT_PUBLIC_BASE_PATH=/terrapulse npm run build:static
npm run test:e2e
```

To run the live-stack journeys instead, start PostGIS, FastAPI (`LLM_PROVIDER=replay`) and the frontend, then point the runner at the app:

```bash
E2E_LIVE_URL=http://localhost:3000/ npm run test:e2e
```

### Static Export Preview (No Backend Required)

```bash
cd frontend
npm run build:static
python3 -m http.server -d out 3000
```

Open `http://localhost:3000` to verify the static GitHub Pages bundle locally without PostGIS, FastAPI, or any API key.

## Data License & Attribution

Public deforestation and land-cover alerts are sourced from **INPE / TerraBrasilis** (`https://terrabrasilis.dpi.inpe.br/?p=1216`) under **CC BY-SA 4.0** (Assis et al., 2019). Per INPE's terms, DETER and PRODES polygons quantify vegetation cover changes and do not assess legal status. See [DATA_LICENSE.md](DATA_LICENSE.md) for full attribution and bundled sample notes.
