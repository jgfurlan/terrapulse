# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is TerraPulse

Geospatial satellite monitoring system for Brazilian biomes. Tracks NDVI (vegetation index) across regions, surfaces deforestation alerts, and provides an AI chat interface. FIAP academic project.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Leaflet/react-leaflet |
| Backend | FastAPI (Python 3.11), psycopg2, uvicorn |
| Database | PostgreSQL 15 + PostGIS extension |
| Infra | Docker Compose |

## Running the project

Everything runs via Docker Compose:

```bash
# First-time setup
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env

# Start all services
docker-compose up --build

# Start without rebuilding
docker-compose up

# Rebuild single service
docker-compose up --build backend
```

Ports: frontend `3000`, backend `8000`, db `5432`.

Backend API docs: http://localhost:8000/docs

## Frontend development (outside Docker)

```bash
cd frontend
npm install
npm run dev        # dev server with Turbopack
npm run build      # production build
npm run lint       # ESLint
```

## Architecture

### Data flow

```
PostGIS DB → FastAPI backend → Next.js frontend (single-page, no routing)
```

The frontend is a **single page** (`src/app/page.tsx`) that composes four components side-by-side: `Dashboard`, `Map`, `AlertConsole`, `AIChat`. No React Router or Next.js page routing involved.

### Backend (`backend/main.py`)

Single-file FastAPI app. No ORM — raw psycopg2 with `RealDictCursor`. Three endpoints:

- `GET /api/areas` — returns `GeospatialAreas` rows (id, region_code, name, ndvi_value)
- `GET /api/alerts` — returns `AlertLogs` joined with `GeospatialAreas`, ordered by `created_at DESC`
- `POST /api/chat` — keyword-matching mock AI (no real LLM)

DB connection created per-request (no connection pool). `DATABASE_URL` env var controls the connection string.

### Database (`database/schema.sql`)

PostGIS-enabled schema. Key tables:

- `GeospatialAreas` — regions with NDVI values and PostGIS `GEOMETRY(Polygon, 4326)` column
- `AlertLogs` — severity levels: `Low / Medium / High / Critical`
- `SatelliteTelemetry` — links sensors to areas, stores `JSONB` payload
- `AIChatSessions` + `ChatMessages` — chat persistence schema (not yet wired to API)

Schema auto-runs on first `docker-compose up` via the `./database:/docker-entrypoint-initdb.d` volume mount. Seed data is included in the schema file.

### Frontend components

- `Map.tsx` — Leaflet map, loaded with `dynamic(..., { ssr: false })` to avoid SSR issues with Leaflet's `window` dependency
- `Dashboard.tsx` — NDVI metric cards fetched from `/api/areas`
- `AlertConsole.tsx` — alert list from `/api/alerts`
- `AIChat.tsx` — chat UI posting to `/api/chat`

Frontend reads `NEXT_PUBLIC_API_URL` env var for the backend base URL (defaults to `http://localhost:8000` in Docker).

## Key constraints

- **Leaflet must stay SSR-disabled.** `Map` component uses `dynamic()` with `ssr: false` — removing this breaks the build.
- **No connection pooling.** Each API request opens/closes a psycopg2 connection. Fine for demo load; needs pgBouncer or SQLAlchemy pool for production.
- **AI chat is mocked.** `/api/chat` does keyword matching, not a real LLM call.
- **PostGIS required.** DB image is `postgis/postgis:15-3.3`, not plain postgres. Schema runs `CREATE EXTENSION IF NOT EXISTS postgis`.
