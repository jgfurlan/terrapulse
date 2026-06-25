CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE Users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE GeospatialAreas (
    id SERIAL PRIMARY KEY,
    region_code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    ndvi_value FLOAT NOT NULL,
    geom GEOMETRY(Polygon, 4326),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE SatelliteSensors (
    id SERIAL PRIMARY KEY,
    sensor_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

CREATE TABLE SatelliteTelemetry (
    id SERIAL PRIMARY KEY,
    sensor_id INT REFERENCES SatelliteSensors(id),
    area_id INT REFERENCES GeospatialAreas(id),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data_payload JSONB
);

CREATE TABLE AlertLogs (
    id SERIAL PRIMARY KEY,
    area_id INT REFERENCES GeospatialAreas(id),
    severity VARCHAR(20) CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE AIChatSessions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(id),
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ChatMessages (
    id SERIAL PRIMARY KEY,
    session_id INT REFERENCES AIChatSessions(id),
    sender VARCHAR(10) CHECK (sender IN ('user', 'ai')),
    content TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed Data
INSERT INTO GeospatialAreas (region_code, name, ndvi_value) VALUES
('AM-04', 'Amazonas Sector 4', 0.74),
('PA-09', 'Pará Sector 9', 0.47),
('MT-03', 'Mato Grosso Sector 3', 0.29),
('RO-07', 'Rondônia Sector 7', 0.62);

INSERT INTO AlertLogs (area_id, severity, message) VALUES
(3, 'High', 'Significant NDVI drop detected. Possible deforestation.'),
(2, 'Medium', 'Minor anomalies in vegetation index.'),
(1, 'Low', 'Nominal conditions.'),
(4, 'Critical', 'Rapid forest cover loss. Immediate attention required.');
