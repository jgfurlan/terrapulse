# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is TerraPulse

Geospatial satellite monitoring system for Brazilian biomes. Ingests public INPE TerraBrasilis DETER and PRODES deforestation polygons into PostGIS, exposes area/date spatial queries, renders real polygons on a Leaflet map, and provides a grounded AI agent with allowlisted PostGIS tools, alert ID citations, and persisted execution traces.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Leaflet/react-leaflet |
| Backend | FastAPI (Python 3.11+), psycopg2, Pydantic v2, Anthropic SDK / Ollama / Replay |
| Database | PostgreSQL 15 + PostGIS extension |
| Infra & CI | Docker Compose, GitHub Actions (ruff, mypy, pytest + PostGIS, eslint, node:test, next build, static export & GitHub Pages) |

## Running the project

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
docker compose up --build
```

Ports: frontend `3000`, backend `8000`, db `5432`.

Backend API docs: http://localhost:8000/docs

## Backend development

```bash
cd backend
pip install -r requirements-dev.txt
ruff check .
mypy .
TEST_DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/terrapulse_test LLM_PROVIDER=replay pytest -v
```

### Key Backend Modules

- `backend/config.py` — Settings & strict CORS parser (rejects wildcard `*` with `allow_credentials=True`)
- `backend/db.py` — psycopg2 connection helpers and schema bootstrap
- `backend/ingest_inpe.py` — Idempotent INPE TerraBrasilis DETER/PRODES WFS & GeoJSON loader (`ON CONFLICT (source, external_id)`)
- `backend/tools.py` — Fixed allowlist of 4 parameterized PostGIS query tools (`search_alerts`, `get_alert_by_id`, `summarize_alerts_by_area`, `get_biome_areas`)
- `backend/llm_clients.py` — `AnthropicLLMClient`, `OllamaLLMClient`, and deterministic `ReplayLLMClient`
- `backend/agent.py` — Grounded agent loop, prompt-injection guard, alert ID citation verifier, and `agent_traces` persistence
- `backend/main.py` — FastAPI app (`/api/areas`, `/api/alerts`, `/api/alerts/geojson`, `/api/alerts/summary`, `/api/chat`, `/api/traces`)

## Frontend development

```bash
cd frontend
cp .env.example .env
npm ci
npm run lint
npm test
npm run build
npm run build:static
```

## Key constraints

- **Leaflet must stay SSR-disabled.** `Map` component uses `dynamic()` with `ssr: false` — removing this breaks the build.
- **PostGIS required.** DB image is `postgis/postgis:15-3.3`, not plain postgres. Schema runs `CREATE EXTENSION IF NOT EXISTS postgis`.
- **Safe CORS only.** Never configure `allow_origins=["*"]` together with `allow_credentials=True`.
- **Allowlisted tools only.** The AI agent must never execute arbitrary LLM-generated SQL.
