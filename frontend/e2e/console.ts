import { expect, type Locator, type Page } from '@playwright/test';

/** Basemap providers the console may ask for tiles; nothing else may leave the machine. */
export const TILE_HOSTS = ['server.arcgisonline.com', 'tile.openstreetmap.org'];

export interface Traffic {
  /** Every URL the page asked for outside 127.0.0.1 (all of them are blocked). */
  outside: string[];
  /** Every request to an /api/ path, wherever it went. */
  api: string[];
}

/**
 * Opens the console with the network closed to the outside: journeys must pass on the
 * machine alone, and the lists show what the page tried to reach.
 */
export async function openConsole(page: Page): Promise<Traffic> {
  const traffic: Traffic = { outside: [], api: [] };
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/api/')) traffic.api.push(request.url());
  });
  await page.route(
    (url) => url.hostname !== '127.0.0.1',
    (route) => {
      traffic.outside.push(route.request().url());
      return route.abort();
    }
  );
  await page.goto('./');
  await expect(page.getByTestId('inpe-polygon-map')).toBeVisible();
  return traffic;
}

/** The real INPE polygons on the map (their centroid dots carry `tp-halo`). */
export function polygons(page: Page): Locator {
  return page.locator('.leaflet-overlay-pane path.leaflet-interactive:not(.tp-halo)');
}

export interface TelemetryReading {
  pill: string;
  alerts: string;
  area: string;
  sources: string;
  states: string;
  highCritical: string;
  rows: number;
}

/** One reading of everything a filter must move together: pill, KPIs, list and map. */
export async function expectTelemetry(page: Page, reading: TelemetryReading): Promise<void> {
  await expect(page.getByTestId('mode-status-badge')).toHaveText(reading.pill);
  await expect(page.getByTestId('kpi-alerts')).toHaveText(reading.alerts);
  await expect(page.getByTestId('kpi-area')).toHaveText(reading.area);
  await expect(page.getByTestId('kpi-sources')).toHaveText(reading.sources);
  await expect(page.getByTestId('kpi-states')).toHaveText(reading.states);
  await expect(page.getByTestId('high-critical-count')).toHaveText(reading.highCritical);
  await expect(page.getByTestId('alert-list').locator('.tp-row')).toHaveCount(reading.rows);
  await expect(polygons(page)).toHaveCount(reading.rows);
}

/** Alpha of an element's own background colour: 1 is solid, lower lets the map through. */
export function backgroundAlpha(locator: Locator): Promise<number> {
  return locator.evaluate((el) => {
    const parts = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? [];
    return parts.length >= 4 ? Number(parts[3]) : 1;
  });
}

export function backdropFilter(locator: Locator): Promise<string> {
  return locator.evaluate((el) => getComputedStyle(el).backdropFilter);
}
