# Terrapulse: Architecture & Tech Stack

## System Architecture
TerraPulse uses a modern, containerized three-tier architecture orchestrated via Docker Compose.

### 1. Frontend (`/frontend`)
- **Framework**: Next.js 15
- **Role**: Serves the user interface as one full-screen spatial console: the Map, a command bar with filters and KPIs, the Alert Console with its Technical Inspector, and the AI Chat.
- **Communication**: Fetches data from the backend via REST API (`NEXT_PUBLIC_API_URL=http://localhost:8000`).
- **Container**: `terrapulse_frontend` running on port `3000`.

### 2. Backend (`/backend`)
- **Framework**: FastAPI (Python)
- **Role**: Provides high-performance REST APIs and geospatial data processing logic.
- **Container**: `terrapulse_backend` running on port `8000` (API Docs available at `/docs`).

### 3. Database (`db`)
- **Engine**: PostgreSQL with PostGIS (`postgis/postgis:15-3.3`)
- **Role**: Relational database equipped for advanced geospatial querying and spatial data storage.
- **Container**: `terrapulse_db` running on port `5432`.

## Infrastructure & DevOps
- **Local Dev**: Run `docker-compose up --build` to start all services with hot-reloading (volumes mounted into containers).
- **Environment Management**: `.env` files are used in both frontend and backend for configuration.
