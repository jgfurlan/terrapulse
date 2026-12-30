# Product Spec: Spatial UI (full-screen map console)

**Issue:** LAF-163
**Figma/Design:** Approved interactive preview of the spatial console (design reference for this spec).

## Summary
TerraPulse opens as a single-screen spatial console: the INPE polygon map fills the window, a compact frosted-glass command bar floats over its top edge with filters and telemetry, and a solid dock on the right holds the alert console and the AI agent. Selecting a polygon, an alert row or a chat citation zooms the map to that polygon and opens a Technical Inspector with every field TerraPulse knows about it.

The same interface serves both builds: the live stack (FastAPI + PostGIS) and the serverless static export published to GitHub Pages (`NEXT_PUBLIC_STATIC_MODE=true`).

## Problem
The previous page stacked a header, four fixed KPI cards, four illustrative NDVI cards, a six-field filter bar and a 620 px grid. At 1440×900 about 470 px of chrome sat above the map, so the map was cut on the first screen; on a 375 px phone the map started about 1470 px down the page. The KPIs never reacted to filters, satellite names were truncated in the alert list, the Geist typeface was loaded but overridden by Arial, and `backdrop-filter` was applied over a flat background where there was nothing to blur.

## Goals & Non-Goals
- **Goals:**
  - Map-first, single-screen layout with no vertical page scroll on a laptop window.
  - Glass only where it helps (peripheral bars over the map); dense, colour-coded content stays on solid surfaces.
  - KPIs that describe the alerts currently on the map.
  - A complete Technical Inspector for the selected polygon.
  - Keyless basemap choice: dark canvas, satellite imagery, dark OpenStreetMap.
  - Identical behaviour in live and static mode, keeping every replay and licence invariant.
- **Non-Goals:**
  - No backend, schema, ingestion or agent changes.
  - No new data sources; NDVI values stay illustrative seeded baselines.
  - No runtime theme switcher: the approved design settings below are fixed tokens.

## Approved design settings
| Setting | Options | Applied |
|---|---|---|
| Glass (`vidro`) | `cirurgico`, `intenso`, `solido` | `cirurgico` — glass on the command bar and map pills only |
| Layout (`layout`) | `canvas`, `bento` | `canvas` — map behind everything, dock floats over it |
| Initial basemap (`mapaBase`) | `carto-dark`, `satelite`, `osm-escuro` | `carto-dark` — applied as the `Dark` basemap, see the note below |
| Accent (`acento`) | `esmeralda`, `ciano` | `esmeralda` (`#10b981`) |

**Dark basemap provider.** The approved design named CARTO Dark Matter as the keyless dark basemap. Since CARTO's Basemaps terms of 29 September 2026 every tile request needs a registered API key; without one the service answers with tiles stamped "API key required". Because the requirement is a keyless selector, the `Dark` option is served by Esri Dark Gray Canvas (base and reference layers), which needs no key, toned towards the interface's blue-black. CARTO Dark Matter can replace it later if a key is registered for the project.

## User Experience & Invariants
1. **Happy Path:**
   - **P1 Stage.** The app is exactly one viewport tall (`100dvh`). At 1440×900 the document does not scroll vertically and the map covers the whole stage behind the bar and the dock.
   - **P2 Typography.** Interface text uses Geist. KPIs, alert IDs, dates, areas, coordinates, citation chips and traces use Geist Mono with tabular figures.
   - **P3 Command bar.** Row one: brand, mode pill, five inline selects (state, biome, source, severity, dates) and a Reset button that exists only while a filter is active. Row two: four KPIs (Alerts, Alert area, DETER / PRODES, States), the `NDVI baselines (4)` button and the `Hide panel` button.
   - **P4 Reactive telemetry.** Every filter change updates the map, the alert list, the four KPIs and the pill together. With a filter active the pill reads `Static Demo · X of 45 Polygons` (or `PostGIS Live · X of N Polygons`) and the Alerts KPI reads `X / N`.
   - **P5 Dates.** The date select offers ranges derived from the dataset's own first and last observation (for the bundled sample: `2026`, `2024–2025`, `2023`) plus `Custom range…`, which reveals start and end date inputs.
   - **P6 NDVI popover.** `NDVI baselines (4)` opens a popover listing the four seeded regions with their values and the notice that they are illustrative reference values, not live satellite readings. It closes on a second press, on Escape and on a press outside it.
   - **P7 Basemap and zoom.** A pill switches between `Dark` (Esri Dark Gray Canvas), `Satellite` (Esri World Imagery) and `OSM` (OpenStreetMap, darkened). None needs an API key. A second pill shows a live scale bar and offers `Fit`, `+` and `−`. `Fit` clears the selection and frames the listed alerts.
   - **P8 Legend and attribution.** The severity legend sits on a solid surface (≥ 94 % opaque) directly above an attribution strip that names the active basemap provider with its required credit (for the Esri basemaps: `Powered by Esri` and the service's own data attribution) and INPE TerraBrasilis (CC BY-SA 4.0). Wherever a credit names OpenStreetMap, those words link to its licence page.
   - **P9 Selection.** Pressing a polygon, its centroid marker, an alert row or a chat citation selects that alert: the map zooms to the polygon centred in the free map area, a label above it shows `#id · municipality · area km²`, the row is highlighted and the Technical Inspector opens.
   - **P10 Technical Inspector.** Shows alert ID, source, severity, INPE class label with its original code, municipality / state, biome, area in km² and hectares, observation date, satellite and sensor in full, INPE WFS ID and centroid coordinates. `Back to overview ×` closes it and frames the listed alerts again.
   - **P11 Alert console.** Header with the live `N High / Critical` count; rows separated by hairlines; nothing is truncated — long values wrap.
   - **P12 AI agent, static mode.** The header shows `Recorded replay only — never a live AI response`. The recorded benchmark questions are offered as chips. A replayed answer carries the `Recorded replay` badge, clickable citation chips and an expandable trace. Any other question is declined with trace `static-replay-unmatched` and no network request.
   - **P13 AI agent, live mode.** The header shows `Grounded PostGIS tools · Cited alert IDs`; questions go to `POST /api/chat`.
   - **P14 Chat scrolling.** A new message scrolls only the chat container; the page and the dock never move.
   - **P15 Hide panel.** `Hide panel` removes the dock so the map is fully free; the bar and the map controls extend to the right edge; `Show panel` restores it.
   - **P16 Footer.** One slim footer with links to INPE / TerraBrasilis and CC BY-SA 4.0, the Assis et al. (2019) citation, and the notes that polygons do not assess legal status and that severity is a TerraPulse display scale.
2. **Edge Cases:**
   - **E1 Phone (≤ 768 px).** The map is the first thing on the screen; the bar collapses the selects behind a `Filters` button; the dock becomes two tabs, `Alerts (N)` and `AI agent`; the recorded questions become one swipeable line; the legend takes two lines and ends above the attribution strip; the document never overflows horizontally. Pressing a citation switches to the Alerts tab.
   - **E2 Reduced transparency.** With `prefers-reduced-transparency: reduce` every glass surface becomes solid and no `backdrop-filter` is applied.
   - **E3 Reduced motion.** With `prefers-reduced-motion: reduce` the map jumps instead of flying and transitions are disabled.
   - **E4 Empty result.** Filters that match nothing show an empty message in the list and zeros in the KPIs.
   - **E5 Hidden citation.** A citation whose alert is hidden by the active filters clears the filters first.
   - **E6 API offline (live).** The pill reads `API Offline`, the list shows the connection message, the rest of the screen stays usable.
   - **E7 Tiles unreachable.** Polygons, controls and dock keep working on the plain dark background.
   - **E8 Short window.** Below 760 px of height on a laptop the recorded questions scroll inside three lines so the conversation keeps its room; before the first question the agent takes only the height of its intro and questions and the alert list gets the rest.
3. **Constraints:**
   - Leaflet stays client-only (`dynamic(..., { ssr: false })`).
   - The GeoJSON layer is keyed by the set of alert IDs only, so selecting never remounts it.
   - Map DOM is built from text nodes and React elements; no `innerHTML`.
   - Static mode never calls `/api/*` or any AI service.
   - Severity colours are unchanged: Critical `#f43f5e`, High `#f97316`, Medium `#f59e0b`, Low `#38bdf8`.

## Success Criteria
- At 1440×900: `document.documentElement.scrollHeight <= 900`, 45 polygons drawn, zero `/api/` requests in static mode.
- Filtering PA, Cerrado, PRODES and Critical yields 19, 10, 15 and 3 alerts with matching KPIs; Reset returns to 45.
- Replaying "List recent DETER deforestation alerts in PA" and pressing `#2` opens the inspector for Cumaru do Norte (0.121 km², AMAZONIA-1 / WFI) with `window.scrollY === 0`.
- At 375×812: map top within the first screen, `scrollWidth <= 375`, legend bottom ≤ attribution top, tabs switch panes.
- The live stack shows `PostGIS Live`, recomputes KPIs from `/api/alerts` and cites alert IDs from `/api/chat`.

## Manual test list
1. Open TerraPulse on a laptop: the map fills the screen without scrolling; switch between `Dark` and `Satellite` in the map corner.
2. Set State = `PA` and Severity = `Critical`: the KPIs at the top drop at once; press `Reset`.
3. Press `NDVI baselines (4)` to see the four folded reference values, then `Hide panel` to free the whole map.
4. In the chat press `List recent DETER deforestation alerts in PA`, then the `#2` chip: the map zooms to the polygon and the Technical Inspector opens with the satellite name in full.
5. Narrow the window to phone width (375 px): the map is on top, the legend takes two lines above the attribution, and the `Alerts` / `AI agent` tabs switch the panel.
