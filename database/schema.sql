CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS Users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS GeospatialAreas (
    id SERIAL PRIMARY KEY,
    region_code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    ndvi_value FLOAT NOT NULL,
    geom GEOMETRY(Polygon, 4326),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS SatelliteSensors (
    id SERIAL PRIMARY KEY,
    sensor_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

CREATE TABLE IF NOT EXISTS SatelliteTelemetry (
    id SERIAL PRIMARY KEY,
    sensor_id INT REFERENCES SatelliteSensors(id),
    area_id INT REFERENCES GeospatialAreas(id),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data_payload JSONB
);

CREATE TABLE IF NOT EXISTS AlertLogs (
    id SERIAL PRIMARY KEY,
    area_id INT REFERENCES GeospatialAreas(id),
    severity VARCHAR(20) CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS AIChatSessions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(id),
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ChatMessages (
    id SERIAL PRIMARY KEY,
    session_id INT REFERENCES AIChatSessions(id),
    sender VARCHAR(10) CHECK (sender IN ('user', 'ai')),
    content TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real INPE TerraBrasilis DETER/PRODES alerts with PostGIS polygons
CREATE TABLE IF NOT EXISTS inpe_alerts (
    id SERIAL PRIMARY KEY,
    source VARCHAR(16) NOT NULL CHECK (source IN ('DETER', 'PRODES')),
    dedup_key VARCHAR(128) NOT NULL,
    external_id VARCHAR(128) NOT NULL,
    biome VARCHAR(32) NOT NULL,
    state VARCHAR(4) NOT NULL,
    municipality VARCHAR(128),
    classname VARCHAR(64) NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    area_km2 DOUBLE PRECISION NOT NULL CHECK (area_km2 >= 0),
    view_date DATE NOT NULL,
    satellite VARCHAR(64),
    sensor VARCHAR(64),
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    raw_properties JSONB NOT NULL DEFAULT '{}'::jsonb,
    ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source, dedup_key)
);

CREATE INDEX IF NOT EXISTS idx_inpe_alerts_geom ON inpe_alerts USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_inpe_alerts_state_date ON inpe_alerts (state, view_date DESC);
CREATE INDEX IF NOT EXISTS idx_inpe_alerts_source_date ON inpe_alerts (source, view_date DESC);
CREATE INDEX IF NOT EXISTS idx_inpe_alerts_view_date ON inpe_alerts (view_date DESC);

-- Persisted LLM agent execution traces for auditability and citation grounding
CREATE TABLE IF NOT EXISTS agent_traces (
    id SERIAL PRIMARY KEY,
    trace_id UUID UNIQUE NOT NULL,
    question TEXT NOT NULL,
    provider VARCHAR(32) NOT NULL,
    model VARCHAR(128) NOT NULL,
    tool_calls JSONB NOT NULL DEFAULT '[]'::jsonb,
    cited_alert_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    reply TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ok',
    latency_ms INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_traces_created_at ON agent_traces (created_at DESC);

-- Idempotent seed data for regional NDVI overview
INSERT INTO GeospatialAreas (region_code, name, ndvi_value) VALUES
('AM-04', 'Amazonas Sector 4', 0.74),
('PA-09', 'Pará Sector 9', 0.47),
('MT-03', 'Mato Grosso Sector 3', 0.29),
('RO-07', 'Rondônia Sector 7', 0.62)
ON CONFLICT (region_code) DO NOTHING;
