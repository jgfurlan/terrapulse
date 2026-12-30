# Data Attribution and License

TerraPulse ingests official public deforestation and land-cover change alerts from Brazil's **National Institute for Space Research (INPE)** via the **TerraBrasilis** platform.

## Datasets Used

| Dataset | Workspace / Layer (WFS) | Coverage | Purpose |
|---|---|---|---|
| **DETER Amazônia** | `deter-amz:deter_amz` | Legal Amazon | Near-real-time deforestation, degradation, and mining alerts |
| **PRODES Amazônia** | `prodes-legal-amz:yearly_deforestation` | Legal Amazon | Annual consolidated deforestation polygons |
| **DETER Cerrado** | `deter-cerrado-nb:deter_cerrado` | Cerrado | Near-real-time Cerrado suppression alerts |

- **Public WFS Endpoint:** `https://terrabrasilis.dpi.inpe.br/geoserver/ows`
- **Portal & License Page:** `https://terrabrasilis.dpi.inpe.br/?p=1216`

## License Terms

Public geospatial datasets published on TerraBrasilis by INPE are licensed under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** (`https://creativecommons.org/licenses/by-sa/4.0/`). Redistribution and adaptation are permitted under the same license with attribution:

> **Attribution:** Data source: INPE / TerraBrasilis — DETER and PRODES monitoring programs (`https://terrabrasilis.dpi.inpe.br`).
>
> **Requested Citation:** Assis, L. F. F. G.; Ferreira, K. R.; Vinhas, L.; Maurano, L.; Almeida, C.; Carvalho, A.; Rodrigues, J.; Maciel, A.; Camargo, C. *TerraBrasilis: A Spatial Data Analytics Infrastructure for Large-Scale Thematic Mapping.* ISPRS International Journal of Geo-Information, 8(11), 513, 2019.

## Bundled Sample Notes & Disclaimer

- The bundled file `database/inpe_sample_alerts.geojson` contains 45 public GeoJSON features fetched from the TerraBrasilis WFS service so local development and CI tests run deterministically offline. Two internal helper properties (`_source` and `_biome`) were added to each feature to identify its originating WFS layer; all geometries and INPE properties are preserved from the WFS output.
- Per INPE's TerraBrasilis terms, DETER and PRODES polygons quantify and spatialize detected vegetation cover changes to support public policy, monitoring, and research. INPE does not evaluate the legal status (authorized vs. illegal) of mapped clearings or alerts.
- Severity levels (`Low`, `Medium`, `High`, `Critical`) shown in TerraPulse are computed locally from polygon area thresholds (`>= 1.0`, `>= 0.25`, `>= 0.10` km²) and mining class; severity is a TerraPulse display scale, not an official INPE attribute.
