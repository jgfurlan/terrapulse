# Technical Spec: Spatial UI (full-screen map console)

**See `product.md` for the product spec.**

## 1. Context
The frontend is one client page (`frontend/src/app/page.tsx`) that either talks to FastAPI (`/api/alerts`, `/api/alerts/summary`, `/api/areas`, `/api/chat`) or, when `NEXT_PUBLIC_STATIC_MODE=true`, reads the bundled dataset and cassettes through `frontend/src/lib/staticEngine.ts`. Before this change the page was a scrolling column: header, `Dashboard.tsx` (four KPI cards fed by the unfiltered summary plus four NDVI cards), a filter bar, then a 620 px grid with `Map.tsx`, `AlertConsole.tsx` and `AIChat.tsx`. `globals.css` set `font-family: Arial` on `body`, which overrode the Geist variables loaded in `layout.tsx`.

The backend is not touched. Every filter the interface offers already exists in `/api/alerts` and in `filterAlerts` of the static engine.

## 2. Proposed Changes
- **Architecture/Data Flow:**
  - `page.tsx` keeps the single source of truth: `filters`, the alert list for those filters (static: `filterAlerts`; live: `GET /api/alerts?limit=200`), `selectedAlertId`, `dockOpen` and the phone tab. Everything on screen derives from that list.
  - Telemetry is computed in the browser from the listed alerts (`computeTelemetry`) in both modes, so the KPIs always describe what the map shows. The unfiltered summary (static: computed once from the bundle; live: `GET /api/alerts/summary`) only supplies the total for `X of N`, the state options and the dataset's first and last dates.
  - Layout is CSS only: `.tp-app` is a `100dvh` column (`.tp-work` + footer). On wide screens the map is `position: absolute; inset: 0` and the command bar and dock float over it. `--tp-dock-space` (dock width plus gap, `0px` when the dock is hidden) is the one variable that moves the bar's right edge and the map controls. At `max-width: 768px` the same DOM becomes a column: map (48dvh), tabs, one pane.
  - Floating chrome that covers the map marks itself with `data-map-inset="top|right|bottom"`. `Map.tsx` measures those elements before every fit and passes them to Leaflet as padding, so an overview or a selected polygon is centred in the map area a person can actually see, on any window size, without the map knowing the layout.
- **Modules Touched:**
  - `src/app/globals.css` — design tokens (`--tp-*`), Geist activated through `@theme inline`, component classes, phone and short-window rules, `prefers-reduced-transparency` / `prefers-reduced-motion` / no-`backdrop-filter` fallbacks. Rules that restyle Leaflet's own elements stay outside `@layer components`, because Leaflet's stylesheet is unlayered and would otherwise win.
  - `src/app/layout.tsx` — font variables on `<html>`.
  - `src/app/page.tsx` — stage, state, mode pill text, dock and tabs, footer.
  - `src/components/CommandBar.tsx` — replaces `Dashboard.tsx` (renamed): brand, mode pill, filters, KPIs, NDVI popover, dock toggle.
  - `src/components/Map.tsx` — still loaded with `dynamic(..., { ssr: false })`; basemap pill, zoom pill with scale, legend, attribution strip, pinned label, inset-aware fitting.
  - `src/components/TechnicalInspector.tsx` — new.
  - `src/components/AlertConsole.tsx`, `src/components/AIChat.tsx` — restyled; same data contracts.
  - `src/lib/spatialUiCore.mjs` + `src/lib/spatialUi.ts` — pure, typed helpers (same core/wrapper split as `staticEngine`).
  - `src/lib/basemaps.ts`, `src/lib/severity.ts` — basemap catalogue and severity palette, importable without Leaflet.
  - `e2e/`, `playwright.config.ts`, `tests/spatial-ui.test.mjs` — tests.
  - `README.md`, `docs/guidelines/architecture.md`, `docs/assets/terrapulse-demo.gif` — documentation.
- **New Types / APIs / State:**
  - `BasemapId`, `Basemap`, `Telemetry`, `DatePreset`, `AlertDescription` in `src/types/terrapulse.ts`.
  - `countActiveFilters`, `computeTelemetry`, `formatPolygonCount`, `buildDatePresets`, `matchDatePreset`, `formatMapLabel`, `describeAlert`.
  - No new HTTP endpoint, environment variable or runtime dependency. `@playwright/test` is a new dev dependency.
- **Tradeoffs:**
  - **Glass only at the periphery.** `backdrop-filter` is limited to the command bar and the two map pills. The dock, legend, popover and attribution sit on an opaque surface: translucent panels over imagery drop text contrast below WCAG AA and shift the severity colours, and even at 95 % the basemap's place names ghost through the list.
  - **Dark basemap provider.** CARTO Dark Matter now requires a registered key on every tile request (CARTO Basemaps terms, 29 September 2026) and answers keyless requests with a watermark tile. `Dark` therefore uses Esri Dark Gray Canvas (base + reference labels) with a CSS tone filter. Adding CARTO back is one entry in `basemaps.ts` once a key exists.
  - **Live KPIs describe the loaded page.** `/api/alerts` is read with `limit=200`. When a query matches more, the pill shows `X of N` against the summary total rather than claiming totals the map does not show. A filtered summary endpoint would be a backend change and is out of scope.
  - **No Leaflet popups or attribution control.** Both build their content from HTML strings. The pinned label is a React-rendered `Tooltip` and the credits are a React strip, so the map contains no `innerHTML` and provider credits stay visible. The Esri basemaps show `Powered by Esri` and each service's `copyrightText` word for word, as Esri's attribution rules ask; the strings are typed in `basemaps.ts` instead of fetched on every basemap switch. Inside the Dark Gray text only the words `(c) OpenStreetMap contributors` are a link, to `openstreetmap.org/copyright`, which is how the OpenStreetMap Foundation's attribution guidelines ask the licence to be made clear.
  - **Zoom snapping.** Whole levels on wide screens keep raster tiles sharp and seamless. On phones the free band of map is about 120 px tall, so fits may stop at half levels there.
  - **Date presets come from the data.** Ranges are derived from the dataset's first and last observation instead of fixed years, so they stay correct as INPE data moves; `Custom range…` keeps arbitrary start and end dates.
  - **`Alert area`, not "cleared area".** The total includes degradation and mining polygons, which are not clear-cut.

## 3. Implementation Checklist
- [x] Tokens, Geist and accessibility fallbacks in `globals.css`; font variables on `<html>`.
- [x] Pure helpers in `spatialUiCore.mjs` with typed wrapper.
- [x] `CommandBar` (from `Dashboard`), `TechnicalInspector`, restyled `AlertConsole` and `AIChat`.
- [x] `Map` with basemap catalogue, React legend / controls / attribution, inset-aware fitting, pinned label.
- [x] `page.tsx` stage, reactive telemetry in both modes, dock toggle, phone tabs.
- [x] Unit tests for the helpers; end-to-end journeys for the static export; a live journey gated on a running stack.
- [x] README, architecture guideline and demo recording.

## 4. Testing and Validation
- **Unit/Integration Tests:** `npm test` runs `tests/static-engine.test.mjs` and `tests/spatial-ui.test.mjs` (telemetry per filter, polygon count text, date presets, map label, inspector fields) against the bundled INPE sample with hand-typed expectations.
- **End-to-end (Playwright, Chromium, local only):** `npm run test:e2e` serves the static export under `/terrapulse` on `127.0.0.1` and blocks every request that leaves the machine.
  | Journey | Invariants |
  |---|---|
  | Desktop stage | P1, P2, P8, P16, E2, E3, no `/api/` request |
  | Filters and KPIs | P3, P4, P5, E4 |
  | Map controls | P6, P7, P15 |
  | Inspector and recorded replay | P9, P10, P11, P12, P14, E5 |
  | Phone 375×812 | E1 |
  | Live PostGIS (`E2E_LIVE_URL` set) | P4, P13, E6 on the real stack |
- **Manual Verification:** the five steps at the end of `product.md`, in both builds.
