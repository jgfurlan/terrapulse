# Data Attribution and License

TerraPulse ingests official public deforestation and land-cover change alerts from Brazil's **National Institute for Space Research (INPE)** via the **TerraBrasilis** platform.

## Datasets Used

| Dataset | Workspace / Layer (WFS) | Coverage | Purpose |
|---|---|---|---|
| **DETER Amazônia** | `deter-amz:deter_amz` | Legal Amazon | Near-real-time deforestation, degradation, and mining alerts |
| **PRODES Amazônia** | `prodes-legal-amz:yearly_deforestation` | Legal Amazon | Annual consolidated deforestation polygons |
| **DETER Cerrado** | `deter-cerrado-nb:deter_cerrado` | Cerrado | Near-real-time Cerrado suppression alerts |

- **Public WFS Endpoint:** `https://terrabrasilis.dpi.inpe.br/geoserver/ows`
- **Portal:** `https://terrabrasilis.dpi.inpe.br/`

## License Terms

Public geospatial datasets published on TerraBrasilis by INPE are released under open Creative Commons licensing (**Creative Commons Attribution-ShareAlike 4.0 International — CC BY-SA 4.0**, with portal components under **CC BY 4.0**), permitting sharing, redistribution, and adaptation with proper attribution:

> **Attribution:** Data source: INPE / TerraBrasilis — DETER and PRODES monitoring programs (`https://terrabrasilis.dpi.inpe.br`).

## Disclaimer

Per INPE's official TerraBrasilis terms, DETER and PRODES polygons quantify and spatialize detected vegetation cover changes to support public policy, monitoring, and research. INPE does not evaluate the legal status (authorized vs. illegal) of mapped clearings or alerts.

The bundled sample file `database/inpe_sample_alerts.geojson` contains 45 unmodified public GeoJSON features retrieved from the TerraBrasilis WFS service so local development and CI tests run deterministically offline while preserving authentic geometries and metadata.
