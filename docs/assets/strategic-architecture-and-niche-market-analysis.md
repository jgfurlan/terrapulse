# Strategic Architecture and Niche Market Analysis for Space-to-Earth Web Platform Development

## Global Space Economy Market Analysis and Niche Context
The global space economy is undergoing a structural transition from an era characterized by speculative, capital-intensive orbital deployments to a mature phase where success is defined by operational reliability, environmental sustainability, and commercial viability. Valued at $431.09 billion in 2025, the market is projected to reach $468.48 billion in 2026, exhibiting a compound annual growth rate (CAGR) of 8.7%. Commercial space activities have expanded rapidly, accounting for approximately 78% of total global revenues. Long-term economic projections indicate that this trajectory will propel the global space economy past the $1 trillion threshold by 2035. This expansion is supported by capital dynamics, where private investments stabilized at $7.5 billion in 2024, with venture capital firms contributing 77% of this total.

This growth is driven by structural cost reductions across the aerospace value chain. Over the past decade, orbital launch costs have fallen by approximately 95%. Concurrently, mass-production techniques have driven satellite manufacturing costs down to approximately $1,000 per kilogram for Low Earth Orbit (LEO) constellations, down from historical manufacturing costs of $100,000 per kilogram. SpaceX remains a dominant force, completing 134 launches in 2024 to capture over 50% of the commercial launch market, establishing a pricing baseline for the industry. This high launch cadence has enabled Starlink to reach 9 million subscribers, proving that LEO broadband constellations can scale profitably.

```text
Upstream Infrastructure (Consolidated Primes)

                    │
                    ▼  (95% Lower Launch Costs / $1k/kg satellites)
Orbital Telemetry & Data Streams

                    │
                    ▼  (High Latency / Raw Spatial Raster Data)
Downstream Software & Analytics Layer (Fragmented - 150+ Companies)

                    │
                    ▼  (Actionable Ground Insights / High Risk-Adjusted Returns)
Terrestrial End-Users
```

As a consequence of these cost reductions, a structural divergence has emerged between upstream hardware manufacturing and downstream software analytics. Upstream segments remain highly capital-intensive and are increasingly consolidated around dominant national actors and aerospace primes, which are subject to supply chain pressures and tariff fluctuations. Conversely, the downstream software and analytics layer, which translates raw satellite telemetry into actionable terrestrial solutions, is highly fragmented with over 150 companies competing globally. This downstream segment offers superior risk-adjusted returns. By building advanced web platforms on top of existing satellite networks, companies can leverage multi-spectral, high-frequency spatial telemetry to solve industrial, environmental, and agricultural challenges without exposure to the capital risks of hardware manufacturing or launch operations.

| Market Indicator | Historical Baseline | 2026 Value | 2035 Projection | Primary Strategic Drivers |
| :--- | :--- | :--- | :--- | :--- |
| Global Market Size | $431.09 Billion (2025) | $468.48 Billion | $1.00 Trillion | LEO Constellations, Broadband, Sovereign Space Defense |
| Commercial Revenue Share | 50% | 78% | 85% | Declining Launch Costs, Mass Satellite Production |
| Launch Cost Reduction | Reference Base | -95% | -98% | Reusable Architectures, Multi-User Commercial Launch Vehicles |
| Private Investment Volume | $5.00 Billion | $7.50 Billion | $12.00 Billion | Shift of Venture Capital to Long-Duration Infrastructure Assets |
| Satellite Production Cost | $100,000 / kg | $1,000 / kg | $500 / kg | Vertical Integration, Standardized Bus Manufacturing |

## Strategic Trends and Orbital Infrastructure Drivers in 2026
The technological landscape of 2026 is shaped by three key developments: the dominance of sovereign space demand, the commercialization of Direct-to-Device (D2D) telecommunications, and the integration of edge computing into multi-sensor Earth Observation (EO) networks. National security and strategic autonomy have become the primary drivers of space industry demand. Government space spending reached $135 billion, with defense programs accounting for 54% of that budget. In the United States, defense spending is focused on proliferated architectures such as the Space Development Agency's Proliferated Warfighter Space Segment (PWSA) and missile defense systems. These programs drive demand for resilient satellite systems, rapid launch refresh cycles, secure Positioning, Navigation, and Timing (PNT), and advanced Space Situational Awareness (SSA).

Europe is pursuing strategic autonomy through its €22.1 billion funding package, institutionalizing sovereign secure satellite communications through the IRIS² program, expanding the Copernicus constellation, and developing the Earth Observation Government Service (EOGS). Meanwhile, Japan is integrating commercial partners into regional SSA architectures. India is scaling its domestic EO fleets and independent NavIC system, and South Korea is advancing dual-use LEO constellations to support defense modernization.

```text
  ──► ──►
             │                                                          │
             ▼                                                          ▼

   (100 MB - Slow Downlink)                                     (10 KB - Near-Zero Latency)
             │                                                          │
             └───────────────► [ Integrated Alert Engine ] ◄────────────┘
```

This focus on sovereign resilience is accompanied by the commercialization of Direct-to-Device (D2D) cellular networks. Mobile Network Operators (MNOs) are moving beyond technical trials to extract commercial returns from D2D integrations. These services generate early revenue through premium coverage add-ons, enterprise safety extensions, and reduced subscriber churn, while helping MNOs avoid costly terrestrial infrastructure spending in remote regions. This market is supported by the deployment of next-generation LEO fleets. SpaceX's Starlink v3 features high-capacity payloads, while Amazon’s Project Kuiper is accelerating its deployment to meet its mid-2026 FCC deployment deadlines. Kuiper has already secured in-flight connectivity agreements with JetBlue and plans to enter five national markets, adding a second major hyperscaler to the LEO broadband sector.

| Trend Area | Core Enabling Technology | Downstream Earth Application | Strategic Niche Opportunity |
| :--- | :--- | :--- | :--- |
| Sovereignty & Autonomy | Multi-sensor EO, Secure PNT, Space Situational Awareness. | Border security, disaster response, critical national asset monitoring. | Transitioning state defense architectures to commercial dual-use telemetry platforms. |
| Direct-to-Device | LEO-to-cellular transceivers, terrestrial MNO integration. | Continuous tracking for field workers and rural IoT sensors. | Eliminating traditional terrestrial dead zones in agriculture and mining logistics. |
| Orbital Edge Computing | High-performance space-qualified FPGAs, Tensor Processing Units. | Near-instant alert generation for wildfires, floods, and gas leaks. | Replacing slow, raw telemetry downlinks with lightweight, processed alert vectors. |
| High-Cadence EO | Small-satellite fleets, Cloud-Optimized GeoTIFFs. | High-frequency crop monitoring, urban sprawl tracking, and carbon auditing. | Building real-time analytics platforms on top of low-cost spatial databases. |

These infrastructure expansions have created a data bottleneck, as traditional downlinks cannot handle the volume of raw multi-spectral spatial telemetry. This challenge has accelerated the adoption of orbital edge computing. Rather than downlinking massive, raw data files to terrestrial ground stations for analysis, modern satellites pre-process telemetry in orbit. This allows them to filter cloud cover, run localized object-detection algorithms, and transmit only lightweight alert vectors. This shift from raw data transport to in-orbit intelligence reduces downlink latency from hours to seconds. It provides a key entry point for downstream software developers to build real-time alert engines and responsive web applications.

## Academic Framework and Compliance Engineering
To bridge downstream software capabilities with real-world applications, this platform is designed to meet the technical and compliance requirements of the Global Solution (FIAP 1TDS A/B/C/D/E Program, First Semester). This academic challenge requires teams to develop an innovative web platform that connects the space ecosystem with terrestrial needs.

Compliance with the project's development rules is critical. To prevent plagiarism and protect intellectual property, teams are strictly prohibited from publishing code, design assets, or technical schemas in public communication channels, WhatsApp groups, Discord servers, Microsoft Teams channels, or open GitHub repositories. Any violation of this rule will result in a grade of zero for all involved teams.

The operational structure of the development team is also tightly regulated. Teams are limited to a maximum of five students, all of whom must belong to the same academic class. The final submission must be uploaded as a single PDF document by a single designated team member, who must configure the team structure on the virtual learning platform during the submission process. The academic calendar does not permit late submissions, and no three-day grace period is provided. Once grades are published, teams have a strict ten-day window to request a formal academic review.

```text
  ──► Comprehensive PDF Submission
                                            ├── Team Registration & Solution Name
                                            ├── Problem / Solution Articulation
                                            ├── Functional Specifications
                                            ├── Logical & Physical DB Models
                                            └── Public YouTube Pitch Video Link
                                                        │
                                                        ▼
  ──────► Evaluates Core Presentation
                                            ├── Problem & Solution Clarity (30%)
                                            ├── UI Prototype Walkthrough
                                            └── AI Integration Possibilities
```

The presentation must be structured as a slide deck and submitted as a single PDF document; text-only formats (such as Microsoft Word files) are not accepted. The deck must maintain a consistent visual identity, a unified color palette, and clear, structured slides. All technical documentation, including logical and physical data schemas, must be embedded directly within the PDF.

The presentation must also include a public YouTube link to a video pitch on its final slide. This pitch is limited to three minutes and must feature active presentation or narration by at least one team member. The video must explain the target problem, the proposed solution, the core features of the web platform, a walkthrough of the user interface prototype, and the planned integration of artificial intelligence. While database models are required in the PDF document, they are excluded from the pitch video to keep the presentation focused and accessible to non-technical stakeholders.

| Grading Criteria Dimension | Weight | Primary Evaluation Metrics | Mandatory Structural Evidence |
| :--- | :--- | :--- | :--- |
| Clarity & Structural Alignment | 20% | Quality of the space-to-earth concept and target problem definition. | Clear definition of the terrestrial problem and the corresponding orbital data pipeline. |
| Data Modeling Integrity | 20% | Relational correctness, database normalization, and constraint definitions. | Complete Logical and Physical DDL schemas embedded directly in the PDF. |
| Usability & UX Prototyping | 20% | Interface design quality, navigation clarity, and user workflow logic. | High-fidelity mockups of the core web platform interfaces and dashboards. |
| Video Pitch Impact | 30% | Presentation quality, time-limit compliance, and product positioning. | Public 3-minute YouTube video link covering the platform's features and AI features. |
| Visual Presentation Design | 10% | Graphic design quality, professional layout, and visual consistency. | Unified visual identity, clear slide hierarchy, and absence of plain text blocks. |

## TerraPulse Platform Architecture and Core Functionality
To meet these requirements, the proposed solution is TerraPulse, a web-based geospatial intelligence platform. TerraPulse is designed to ingest raw orbital data and convert it into high-frequency, actionable insights for agricultural managers, municipal civil defense units, and environmental protection agencies.

The platform relies on two main data sources: Brazil's INPE Amazonia-1 satellite and the MapBiomas environmental mapping engine. Amazonia-1 is an Earth observation satellite operated by the National Institute for Space Research (INPE) and the Brazilian Space Agency (AEB). It operates in a sun-synchronous orbit at an altitude of 752 kilometers, with a 99.9-minute orbital period, a 10:30 descending node Local Time of Equator Crossing (ECT), and a 26-day orbital revisit cycle. Equipped with a Wide Field Imager (WFI) camera, the satellite captures multi-spectral land imagery across red, near-infrared (NIR), green, and blue bands. This telemetry is published as Level-4-SR Cloud-Optimized GeoTIFFs (COGs) and is accessible via open-access platforms like FedEO OpenSearch and Sentinel Hub.

TerraPulse cross-references this high-frequency imagery with land cover classification datasets from the MapBiomas API. Developed in collaboration with Solved, the MapBiomas integration delivers annual land use and land cover maps as Web Map Service (WMS) layers. This pipeline allows the platform to analyze historical ecosystem changes, detect unauthorized land clearing, and track environmental transitions over time.

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                            TerraPulse Web Client                            │
├─────────────────────────────────────────────────────────────────────────────┤
│  1. Ingests Multi-Spectral Bands (NIR/Red) from Amazonia-1 WFI              │
│  2. Requests Land-Use WMS Map Layers from MapBiomas API                     │
│  3. Renders Geospatial Visualizations on Leaflet/Mapbox Maps                │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Simulated Edge Engine                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  Calculates Localized NDVI and Compares to Historical Baselines             │
│                                                                             │
│               NDVI = (NIR - Red) / (NIR + Red)                              │
│                                                                             │
│  If NDVI Deviation > Threshold ──► Trigger Lightweight Anomaly Event        │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                             Notification Layer                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  Sends Instant Alerts to Field Operators via Web Notifications & D2D        │
└─────────────────────────────────────────────────────────────────────────────┘
```

To optimize performance and reduce data overhead, TerraPulse uses a simulated edge computing architecture. Downloading and processing full-size, multi-spectral satellite scenes is slow and computationally intensive. To address this bottleneck, TerraPulse allows users to define custom "Geospatial Regions of Interest".

The platform's processing engine calculates localized Normalized Difference Vegetation Index (NDVI) values for these defined regions. If the NDVI values deviate significantly from historical baselines, the engine triggers an automated alert. This approach simulates the efficiency of in-orbit edge processing, allowing the platform to deliver lightweight alerts instead of transferring large raw files, which reduces latency and data processing costs.

### Key Web Client Modules
- **Geospatial Intelligence Map**: An interactive, map-based interface built with Leaflet and Mapbox. This interface streams Amazonia-1 WFI imagery alongside MapBiomas land cover layers, allowing users to monitor vegetation health, track land-use changes, and identify anomalies across defined regions of interest.
- **Edge-Compute Alert Console**: An administrative dashboard that displays alerts generated by the anomaly detection engine. Alerts are categorized by severity (Low, Medium, High, Critical) and are linked to automated notification workflows, including SMS and Direct-to-Device (D2D) messaging for field teams.
- **Operational Resource Planner**: An analytics panel that helps managers coordinate terrestrial resources. By analyzing current environmental risks, soil moisture trends, and vegetation health, the system provides recommendations to help users optimize water use, allocate fertilizers, and direct emergency response teams.
- **Intelligent AI Chat Assistant**: A sidebar interface that provides access to a natural language assistant. The assistant is integrated with the platform's database, allowing users to query environmental metrics, generate reports, and request automated system actions.

## System Data Architecture and Spatial Database Design
To support the TerraPulse platform and fulfill the project's data modeling requirements, the database is structured in Third Normal Form (3NF). The schema is designed to manage geospatial polygons, link incoming satellite telemetry with terrestrial administrative regions, track edge alerts, and support conversational AI interactions.

### Logical Database Schema
The database schema defines the core relationships and cardinalities required to manage users, geospatial areas, sensor metadata, telemetry records, alerts, and chat interactions:
- **Users** can monitor multiple GeospatialAreas (One-to-Many relationship).
- **GeospatialAreas** contains spatial polygon boundaries and is linked to SatelliteTelemetry and AlertLogs (One-to-Many relationships).
- **SatelliteSensors** defines sensor configurations and is linked to SatelliteTelemetry (One-to-Many relationship).
- **SatelliteTelemetry** tracks incoming physical parameters (NDVI, soil moisture, surface temperature).
- **AlertLogs** records events generated by the anomaly detection engine.
- **AIChatSessions** manages individual user sessions and is linked to ChatMessages (One-to-Many relationship).

```text
  ┌───────────────┐          ┌──────────────────┐          ┌──────────────────┐
  │     Users     │1        *│ GeospatialAreas  │1        *│ SatelliteTelemet │
  ├───────────────┤─────────►├──────────────────┤─────────►├──────────────────┤
  │ user_id (PK)  │          │ area_id (PK)     │          │ telemetry_id (PK)│
  │ email         │          │ user_id (FK)     │          │ area_id (FK)     │
  │ name          │          │ polygon_coords   │          │ sensor_id (FK)   │
  └───────────────┘          └──────────────────┘          │ ndvi_value       │
          │                            │                   └──────────────────┘
          │ 1                          │ 1                          ▲
          ▼ *                          ▼ *                          │ *
  ┌───────────────┐          ┌──────────────────┐                   │
  │ AIChatSession │1        *│    AlertLogs     │                  │
  ├───────────────┤─────────►├──────────────────┤                   │
  │ session_id(PK)│          │ alert_id (PK)    │                   │
  │ user_id (FK)  │          │ area_id (FK)     │                   │ 1
  └───────────────┘          │ severity_level   │          ┌──────────────────┐
          │                  └──────────────────┘          │ SatelliteSensors │
          │ 1                                              ├──────────────────┤
          ▼ *                                              │ sensor_id (PK)   │
  ┌───────────────┐                                        │ satellite_name   │
  │ ChatMessages  │                                        └──────────────────┘
  ├───────────────┤
  │ message_id(PK)│
  │ session_id(FK)│
  └───────────────┘
```

| Entity Name | Primary Key | Foreign Keys | Key Attributes | Cardinality Relationships |
| :--- | :--- | :--- | :--- | :--- |
| Users | user_id (INT) | None | name, email, role, created_at | 1 : N with GeospatialAreas (A user monitors multiple land sectors). |
| GeospatialAreas | area_id (INT) | user_id (INT) | area_name, polygon_coordinates (GEOMETRY), soil_type | N : 1 with Users; 1 : N with SatelliteTelemetry and AlertLogs. |
| SatelliteSensors | sensor_id (INT) | None | satellite_name, sensor_type, resolution_meters, agency | 1 : N with SatelliteTelemetry. |
| SatelliteTelemetry | telemetry_id (INT) | area_id (INT), sensor_id (INT) | ndvi_value, soil_moisture, surface_temp, timestamp | N : 1 with GeospatialAreas; N : 1 with SatelliteSensors. |
| AlertLogs | alert_id (INT) | area_id (INT) | anomaly_type, severity_level, status, triggered_at | N : 1 with GeospatialAreas. |
| AIChatSessions | session_id (INT) | user_id (INT) | session_token, started_at | N : 1 with Users; 1 : N with ChatMessages. |
| ChatMessages | message_id (INT) | session_id (INT) | sender (User/AI), message_text, sent_at | N : 1 with AIChatSessions. |

### Physical Database Schema (PostgreSQL with PostGIS)
The physical database implementation is written in standard SQL and optimized for PostgreSQL. It includes PostGIS spatial geometry extensions to support coordinates, polygons, and spatial indexing.

```sql
-- Spatial Database Initialization
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Users Table
CREATE TABLE Users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role VARCHAR(50) DEFAULT 'Operator',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Geospatial Areas Table (PostGIS Polygon Support)
CREATE TABLE GeospatialAreas (
    area_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    area_name VARCHAR(100) NOT NULL,
    polygon_coordinates GEOMETRY(Polygon, 4326) NOT NULL,
    soil_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user FOREIGN KEY (user_id)
        REFERENCES Users(user_id)
        ON DELETE CASCADE
);

-- 3. Satellite Sensors Table (Metadata Tracking)
CREATE TABLE SatelliteSensors (
    sensor_id SERIAL PRIMARY KEY,
    satellite_name VARCHAR(100) NOT NULL, -- e.g., 'Amazonia-1', 'Sentinel-2'
    sensor_type VARCHAR(100) NOT NULL,    -- e.g., 'WFI', 'MSI'
    resolution_meters DECIMAL(5,2) NOT NULL,
    agency_origin VARCHAR(100) NOT NULL   -- e.g., 'INPE', 'ESA'
);

-- 4. Satellite Telemetry Table (NDVI and Physical Parameters)
CREATE TABLE SatelliteTelemetry (
    telemetry_id SERIAL PRIMARY KEY,
    area_id INT NOT NULL,
    sensor_id INT NOT NULL,
    ndvi_value DECIMAL(4,3) CHECK (ndvi_value >= -1.000 AND ndvi_value <= 1.000),
    soil_moisture DECIMAL(5,2),
    surface_temp DECIMAL(5,2),
    timestamp TIMESTAMP NOT NULL,
    raw_image_url VARCHAR(255),
    CONSTRAINT fk_area_telemetry FOREIGN KEY (area_id)
        REFERENCES GeospatialAreas(area_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_sensor_telemetry FOREIGN KEY (sensor_id)
        REFERENCES SatelliteSensors(sensor_id)
        ON DELETE RESTRICT
);

-- 5. Alert Logs Table (Anomaly Detection Events)
CREATE TABLE AlertLogs (
    alert_id SERIAL PRIMARY KEY,
    area_id INT NOT NULL,
    anomaly_type VARCHAR(100) NOT NULL, -- e.g., 'Thermal Anomaly', 'Illegal Logging'
    severity_level VARCHAR(20) CHECK (severity_level IN ('Low', 'Medium', 'High', 'Critical')),
    status VARCHAR(20) DEFAULT 'Unresolved' CHECK (status IN ('Unresolved', 'Acknowledged', 'Resolved')),
    triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_area_alert FOREIGN KEY (area_id)
        REFERENCES GeospatialAreas(area_id)
        ON DELETE CASCADE
);

-- 6. AI Chat Sessions Table
CREATE TABLE AIChatSessions (
    session_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_chat FOREIGN KEY (user_id)
        REFERENCES Users(user_id)
        ON DELETE CASCADE
);

-- 7. Chat Messages Table
CREATE TABLE ChatMessages (
    message_id SERIAL PRIMARY KEY,
    session_id INT NOT NULL,
    sender VARCHAR(10) CHECK (sender IN ('User', 'AI')),
    message_text TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_session_msg FOREIGN KEY (session_id)
        REFERENCES AIChatSessions(session_id)
        ON DELETE CASCADE
);

-- Spatial and Relational Performance Optimization Indices
CREATE INDEX idx_geospatial_areas_geom ON GeospatialAreas USING GIST (polygon_coordinates);
CREATE INDEX idx_telemetry_timestamp ON SatelliteTelemetry(timestamp);
CREATE INDEX idx_alert_status ON AlertLogs(status);
```

## Artificial Intelligence Integration and Agent Orchestration
The integration of artificial intelligence within TerraPulse operates at two levels: localized geospatial image classification and natural-language system interactions. At the geospatial level, the platform processes incoming multi-spectral bands to evaluate vegetation indices. Calculating the Normalized Difference Vegetation Index (NDVI) requires analyzing the reflectance values of near-infrared (NIR) and red light:

$$ \text{NDVI} = \frac{\text{NIR} - \text{Red}}{\text{NIR} + \text{Red}} $$

This pixel-level calculation is performed across Sentinel-2 or Amazonia-1 WFI Level-4 Cloud-Optimized GeoTIFF arrays. To automate classification, the platform uses pre-trained U-Net deep learning models via the Google Earth Engine Python API. This pipeline identifies land cover changes and detects anomalies, such as sudden vegetation loss, flagging events before the data is saved to the database.

These spatial dynamics can be modeled alongside Keplerian orbital calculations. To calculate the orbital velocity ($v$) of Amazonia-1 in its circular sun-synchronous orbit, we use:

$$ v = \sqrt{\frac{G M_{\oplus}}{r}} $$

Given the Earth's gravitational parameter $G M_{\oplus} = 3.986004418 \times 10^{14} \text{ m}^3/\text{s}^2$, and the satellite's orbital radius $r = R_{\oplus} + h$, where the Earth's radius $R_{\oplus} = 6378.1 \text{ km}$ and the altitude $h = 752 \text{ km}$:

$$ r = 6378.1 \times 10^3\text{ m} + 752 \times 10^3\text{ m} = 7.1301 \times 10^6\text{ m} $$

$$ v = \sqrt{\frac{3.986004418 \times 10^{14}\text{ m}^3/\text{s}^2}{7.1301 \times 10^6\text{ m}}} \approx 7476.38\text{ m/s} \approx 26915\text{ km/h} $$

Using this velocity, the orbital period ($T$) is calculated as:

$$ T = \frac{2\pi r}{v} = \frac{2\pi (7.1301 \times 10^6\text{ m})}{7476.38\text{ m/s}} \approx 5993.4\text{ seconds} \approx 99.9\text{ minutes} $$

This matches Amazonia-1's published orbital characteristics, helping the system predict orbit passes and automate ingest schedules.

```text
                                           │
                                           ▼ (User Input: Natural Language Query)
                             [ AI Orchestration Middleware ]
                                           │
                                           ▼ (Schema Mapping & SQL Generation)
                     ┌──────────────────────────────────────────┐
                     │          Database Engine (SQL)           │
                     ├──────────────────────────────────────────┤
                     │  Executes: SELECT ndvi_value FROM...     │
                     └──────────────────────────────────────────┘
                                           │
                                           ▼ (JSON Telemetry Results)
                             [ AI Orchestration Middleware ]
                                           │
                                           ▼ (Natural Language Response Generation)
```

The second level of AI integration is the conversational assistant, TerraPulse Agent. This assistant uses Natural Language Processing (NLP) to convert unstructured user queries into structured SQL operations against the system's database. When an operator asks: "Are there any active alerts in the Amazonia-1 monitored sectors?", the engine parses the request, identifies the semantic target, and executes the appropriate query:

```sql
SELECT GA.area_name, AL.anomaly_type, AL.severity_level, AL.triggered_at
FROM AlertLogs AL
INNER JOIN GeospatialAreas GA ON AL.area_id = GA.area_id
WHERE AL.status = 'Unresolved'
ORDER BY AL.triggered_at DESC;
```

The conversational engine processes the database output, formats the results into natural language, and suggests next steps, such as dispatching field teams or generating incidents. The assistant also acts as an automation tool. Users can command the agent to: "Generate a high-priority alert report for the deforestation event in Sector 3." The system then compiles the telemetry data, drafts a standardized incident report, updates the status in the database, and routes the documentation to local environmental enforcement agencies.

## Execution Roadmap for the Visual Presentation and Pitch Video
To successfully build and launch TerraPulse, developers must align the project's technical architecture with the submission rules of the Global Solution. This requires a coordinated roadmap for both the slide-based PDF presentation and the 3-minute video pitch.

### Slide Presentation Design Strategy
The PDF presentation must maintain a professional visual style, using high-quality graphics and avoiding blocks of plain text. Utilizing design platforms like Canva or Google Slides, the presentation should be structured across exactly ten slides:
- **Slide 1:** Team & Project Metadata: Displays the project name (TerraPulse), the academic course code, and the full names and Academic Registers (RM) of the development team.
- **Slide 2:** Context & Market Dynamics: Outlines the 2026 space economy, showing how declining launch costs and downstream software models enable scalable environmental monitoring platforms.
- **Slide 3:** Problem Definition: Details the challenges facing local agencies in accessing raw satellite telemetry and highlights the need for real-time monitoring solutions.
- **Slide 4:** The TerraPulse Solution: Introduces the platform's core architecture, including its data sources (Amazonia-1 and MapBiomas) and simulated edge computing approach.
- **Slide 5:** Functional Specifications: Outlines the platform's key modules, including the map visualization tools, the alert console, the resource planner, and the conversational AI assistant.
- **Slide 6:** Visual UI Prototypes: Displays high-fidelity mockups of the web interface, demonstrating how geospatial data, alerts, and chat tools are presented to the user.
- **Slide 7:** Relational Logical Schema: Shows the logical entity-relationship diagram, detailing table structures, primary/foreign keys, and data relationships.
- **Slide 8:** Relational Physical Schema: Displays the optimized SQL DDL scripts, showing spatial indexes, table definitions, and constraint structures.
- **Slide 9:** Artificial Intelligence Framework: Visualizes the platform's AI pipeline, detailing the NDVI calculation models, the GEE integration, and the natural language query translation engine.
- **Slide 10:** Video Pitch Integration: Concludes with a visual player mockup and the public YouTube video link.

### Three-Minute Video Pitch Script
The pitch video represents 30% of the overall evaluation score and must follow a structured, time-managed script to cover all compliance items within the three-minute limit:

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                            0:00 - 0:30 (30 Seconds)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Problem Definition                                                          │
│ Introduce the team, define the target environmental monitoring challenges,  │
│ and explain why raw spatial telemetry remains underutilized.                │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            0:30 - 1:15 (45 Seconds)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Core Solution Concept                                                       │
│ Present TerraPulse, detailing how it integrates Amazonia-1 and MapBiomas    │
│ telemetry with a simulated edge computing alert engine.                     │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            1:15 - 2:15 (60 Seconds)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Functional Interface Walkthrough                                            │
│ Present screen recordings of the UI prototype, demonstrating map layers,    │
│ the alert console, and the resource coordination panels.                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            2:15 - 2:45 (30 Seconds)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Conversational AI Demo                                                      │
│ Show how the AI assistant interprets natural language, queries telemetry    │
│ data, and automates report generation.                                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            2:45 - 3:00 (15 Seconds)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Outro & Call to Action                                                      │
│ Conclude with a strong value statement, show the team contact slide,        │
│ and display the project link.                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

This execution roadmap ensures that both the visual slide deck and the video pitch are aligned with all technical and structural guidelines, providing a comprehensive, compliant solution that stands out in the 2026 space economy niche.
