# DESIGN.md — TerraPulse Spatial Engineering Architecture

This document formalizes the comprehensive UI/UX design tokens, immersive layout specifications, spatial interaction models, and grading rubric alignments for the **TerraPulse Geospatial Intelligence Platform** (FIAP Global Solution - 1TDS Program).

---

## 1. Executive Vision & The "Anti-Template" Thesis
Traditional enterprise administration dashboards rely on rigid, grid-locked multi-column templates (such as generic Tailwind SaaS blocks) that isolate data into static components. For an advanced Earth Observation (EO) and telemetry processing ecosystem, this layout paradigm fails to convey the dynamic, real-time nature of spatial telemetry.

**TerraPulse explicitly rejects the boilerplate grid layout.** Instead, the user interface treats the **Geospatial Map Canvas as the root coordinate plane of the entire application viewport ($100\mathrm{vh} \times 100\mathrm{vw}$)**. All administrative, analytics, and automation modules exist as high-fidelity, interactive, translucent glassmorphic console overlays contextually anchored above the spatial layers.

---

## 2. Global Design System & Token Dictionary
To align with the high-cadence orbital nature of the platform, the visual language utilizes a premium, dark-mode cosmic palette paired with crisp, high-contrast typography optimized for technical spatial auditing.

### A. Color Palette Tokens
| Token Name | Hex Code | System Application | Psychological Mapping |
| :--- | :--- | :--- | :--- |
| **`COLOR_BG_SPACE`** | `#0B0F19` | Application backdrop / Base canvas depth | Profound orbital background |
| **`COLOR_SURFACE_GLASS`** | `rgba(15, 23, 42, 0.65)` | Console containers / Sidebars / Float cards | Tech-forward transparency |
| **`COLOR_ACCENT_VITALITY`**| `#10B981` | Positive NDVI data / Stable ecosystem metric| Healthy vegetation state |
| **`COLOR_ALERT_WARN`** | `#F59E0B` | Medium deviation alert / Thermal warning | Anomalous pixel variance |
| **`COLOR_ALERT_CRITICAL`**| `#EF4444` | High deviation alert / Deforestation event | Active land degradation |
| **`COLOR_TEXT_PRIMARY`** | `#F8FAFC` | Headings, primary tracking telemetry | High-contrast readability |
| **`COLOR_TEXT_MUTED`** | `#94A3B8` | System logs, descriptive metadata, schemas | Subdued secondary layer |

### B. Typography & Micro-Layout System
* **Primary Sans Stack:** `Inter, -apple-system, BlinkMacSystemFont, sans-serif`
  * Applied to interactive parameters, controls, labels, and administrative text to maintain absolute interface legibility under high cognitive load.
* **Technical Monospace Stack:** `JetBrains Mono, Fira Code, SFMono-Regular, monospace`
  * Applied to all raw metrics, coordinate vectors, timestamp logs, orbital tracking indices (e.g., $\Delta \text{NDVI} = -0.421$), and generated PostGIS SQL snippets.
* **Layout Rule:** Tracking (letter-spacing) is tightened by `-0.02em` on all headers for a dense, premium editorial appearance, while monospace identifiers utilize a `+0.05em` tracking boost to maximize character isolation during quick visual indexing.

---

## 3. Viewport Architecture & Component Layout
The layout architecture is compiled into a single unified workspace to guarantee that the platform feels like an active orbital tracking station.

```
+-----------------------------------------------------------------------------+
| [TP] TerraPulse Pro   (Active) Amazonia-1 Satellite Tracker | [10:30 DESC]  |
+-----------------------------------------------------------------------------+
| +-------------------------+ +---------------------------------------------+ |
| |                         | |  [Search Coordinates / Polygons...]         | |
| |  MODULE 1: EDGE COMPUTE | +---------------------------------------------+ |
| |  ALERT CONSOLE          | |                                             | |
| |                         | |                                             | |
| |  [!] Anomaly Detected   | |        MAP VIEWPORT CANVAS (100% W / H)     | |
| |  Sec. 3 - Deforestation | |                                             | |
| |  Id: AMZ1-DEFOR-9021    | |        - Renders Cloud-Optimized GeoTIFFs  | |
| |  ▲ NDVI: -0.42 (CRIT)   | |        - Overlays MapBiomas WMS Vectors    | |
| |  Time: 19:01:22 UTC     | |        - Displays PostGIS Geo-Polygons     | |
| |                         | |                                             | |
| | +---------------------+ | |                                             | |
| | | MODULE 2: RESOURCE  | | |                                             | |
| | | PLANNER DIAGRAM     | | |                                             | |
| | +---------------------+ | |                                             | |
| +-------------------------+ +---------------------------------------------+ |
|                             | MODULE 3: AI CONVERSATIONAL SIDEBAR           | |
|                             | >_ Are there any active alerts in Sector 3?   | |
|                             | +-------------------------------------------+ | |
|                             | | [TERMINAL VIEW: GENERATED PostGIS SQL]    | | |
|                             | | SELECT * FROM AlertLogs WHERE status=...  | | |
|                             | +-------------------------------------------+ | |
|                             | AI: Deforestation alert triggered in Sec. 3.  | |
+-----------------------------+-----------------------------------------------+
```

### Module Breakdown (Floating Glass Consoles)
1. **Module 1: Edge-Compute Alert Console (Left-Aligned Float)**
   * **Visual Pattern:** Translucent glass layer (`backdrop-filter: blur(12px)`) with a strict solid 1px border accent (`border: 1px solid rgba(255,255,255,0.08)`).
   * **Content Paradigm:** Renders a high-density vertical chronological log of incoming anomaly vectors. Individual alert cards drop the traditional generic text descriptions in favor of mathematical telemetry strings:
     $$\text{Alert ID}: \texttt{AMZ1-DEFOR-9021} \quad | \quad \Delta \text{NDVI}: \color{#EF4444}{-0.418}$$
2. **Module 2: Operational Resource Planner (Nested Left-Bottom Lower Frame)**
   * **Visual Pattern:** Compact modular breakdown table.
   * **Content Paradigm:** Displays resource allocation recommendations based on real-time data calculations (e.g., directing environmental enforcement teams based on the polygon centroid coordinates).
3. **Module 3: Intelligent AI Chat Assistant (Right-Aligned Fixed Panel)**
   * **Visual Pattern:** Dark sidebar block integrated natively into the viewport border.
   * **Content Paradigm:** A high-fidelity conversational console featuring an integrated markdown terminal wrapper. When an operator feeds a natural language prompt, the panel expands a collapsible tab labeled `[Terminal View: Generated SQL]`, revealing the real-time query abstraction layer before outputting the standard descriptive summary.

---

## 4. Micro-Interactions, Intentional Friction & Spatial Delight
To separate TerraPulse from standard web forms, the platform implements high-fidelity interaction design tokens.

### A. Dynamic Map Transitions & Opacity Interpolation
* When an analyst clicks an alert vector card within the *Edge-Compute Alert Console*, the viewport smoothly animates its bounding coordinates using a custom bezier flight animation (`ease-in-out` interpolation over 850ms), centering the target land polygon.
* The Map Layer controller includes an active alpha opacity range slider. This allows the inspector to smoothly fade the MapBiomas annual vector classifications on top of the raw multi-spectral Amazonia-1 band array, visually highlighting terrain differences.

### B. Intentional Friction Trust Mechanism
* For critical administrative actions—such as dispatching local environmental enforcement officers or logging a permanent legal infraction into state database logs—the interface avoids generic instant click confirmation boxes.
* **The Speedbump:** The interface implements a beautifully constrained **"Slide to Authenticate System Routing"** interaction mechanism. The user must actively slide a high-visibility terminal handle across a tracks-bar. During execution, the UI displays a 1200ms dynamic processing vector that loops to visually reinforce the importance, safety, and operational seriousness of the transaction.

---

## 5. Google Stitch to Frontend Integration Workflow
Google Stitch serves as the bridge connecting conceptual wireframes, design systems, and functional frontend delivery.

```
+-------------------------+      Export UI Layout      +------------------------+
|      Google Stitch      | ─────────────────────────> |     Figma Workspace    |
| (Vibe & Concept Canvas) |                            | (Presentation Assets)  |
+-------------------------+                            +------------------------+
             │
             │ Directly Generates Clean
             ▼ Front-End Templates
+-------------------------+
|   Leaflet/Mapbox Client | (Compiled into local workspace, decoupled from
|  (HTML5 / TS Frontend)  |  public communication channels to prevent plagiarism)
+-------------------------+
```

1. **Vibe Architecture Prompting:** Utilize Stitch's multimodal canvas engine to prompt the initial structural framework using high-density parameters matching our color tokens (`#0B0F19`, `rgba(15,23,42,0.65)`).
2. **Component Separation:** Export the generated UI layout shells directly into Figma to build out crisp, un-plagiarized slide diagrams for **Slide 6 (Visual UI Prototypes)**.
3. **Frontend Handoff:** Translate Stitch's exported layout code directly into the local repository framework to structuralize the Leaflet canvas bounds and floating workspace overlays.

---

## 6. Academic Compliance & Grading Rubric Mapping
This layout architecture is carefully mapped to meet all criteria of the FIAP Global Solution evaluation grid:

* **Visual Presentation Design (10%):** Enforced by the dark-mode cosmic theme token dictionary, strict typographic stack rules, and the complete elimination of unstyled text blocks.
* **Usability & UX Prototyping (20%):** Achieved through the immersive map-first background setup, progressive module layers, real-time telemetry card visualizations, and intentional friction design.
* **Artificial Intelligence Framework (Graded in Pitch Video):** Demonstrated in the interface by mapping the conversational sidebar query directly to real-time generated PostGIS SQL strings inside the viewable mini-terminal console block.
* **Strict Anti-Plagiarism Compliance:** The design system configuration, local Stitch workflows, and frontend styling engines remain self-contained within secure team environments. No code assets, layout definitions, or system structures are pushed to public code repositories, open groups, or shared servers, ensuring full compliance with the program rules.
