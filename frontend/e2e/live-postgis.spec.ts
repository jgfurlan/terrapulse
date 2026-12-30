import { expect, test, type Page, type Response } from '@playwright/test';
import { polygons } from './console';

// Journeys of the spatial console on the live build (FastAPI + PostGIS, LLM_PROVIDER=replay).
// Run with E2E_LIVE_URL pointing at the running app. Expected values are read from what the
// API itself answered, so the journeys hold for whatever the database has ingested.

interface ApiAlert {
  id: number;
  source: string;
  state: string;
  severity: string;
  area_km2: number;
}

const PA_QUESTION = 'List recent DETER deforestation alerts in PA';

/** Tiles are the only thing the live console asks outside the machine; they stay blocked. */
async function blockOutside(page: Page): Promise<void> {
  await page.route(
    (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
    (route) => route.abort()
  );
}

function apiResponse(page: Page, path: string, query = ''): Promise<Response> {
  return page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === path && url.search.includes(query) && response.ok();
  });
}

function reading(alerts: ApiAlert[]) {
  const area = alerts.reduce((sum, alert) => sum + alert.area_km2, 0);
  const count = (source: string) => alerts.filter((alert) => alert.source === source).length;
  return {
    area: `${area.toFixed(2)} km²`,
    sources: `${count('DETER')} / ${count('PRODES')}`,
    states: String(new Set(alerts.map((alert) => alert.state)).size),
    highCritical: `${alerts.filter((a) => a.severity === 'High' || a.severity === 'Critical').length} High / Critical`,
  };
}

test.use({ viewport: { width: 1440, height: 900 } });

// Intent (spec P4, P13): the same console serves the live stack — pill, KPIs, list and map
// follow what PostGIS returns for the active filters, and the agent answers with cited alerts.
test('the live console shows what PostGIS returns and the agent cites alert IDs', async ({ page }) => {
  await blockOutside(page);
  const firstAlerts = apiResponse(page, '/api/alerts');
  const firstSummary = apiResponse(page, '/api/alerts/summary');
  await page.goto('./');
  const loaded: ApiAlert[] = await (await firstAlerts).json();
  const summary: { total_alerts: number; states: string[] } = await (await firstSummary).json();
  expect(loaded.length).toBeGreaterThan(0);

  const pill = page.getByTestId('mode-status-badge');
  const rows = page.getByTestId('alert-list').locator('.tp-row');
  const all = reading(loaded);
  const capped = loaded.length < summary.total_alerts;
  await expect(pill).toHaveText(
    capped
      ? `PostGIS Live · ${loaded.length} of ${summary.total_alerts} Polygons`
      : `PostGIS Live · ${loaded.length} Polygons`
  );
  await expect(page.getByTestId('kpi-alerts')).toHaveText(
    capped ? `${loaded.length} / ${summary.total_alerts}` : String(loaded.length)
  );
  await expect(page.getByTestId('kpi-area')).toHaveText(all.area);
  await expect(page.getByTestId('kpi-sources')).toHaveText(all.sources);
  await expect(page.getByTestId('kpi-states')).toHaveText(all.states);
  await expect(page.getByTestId('high-critical-count')).toHaveText(all.highCritical);
  await expect(rows).toHaveCount(loaded.length);
  await expect(polygons(page)).toHaveCount(loaded.length);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(900);

  const state = summary.states[0];
  const filteredResponse = apiResponse(page, '/api/alerts', `state=${state}`);
  await page.getByLabel('Filter by state').selectOption(state);
  const filtered: ApiAlert[] = await (await filteredResponse).json();
  expect(filtered.every((alert) => alert.state === state)).toBe(true);
  const subset = reading(filtered);
  await expect(pill).toHaveText(`PostGIS Live · ${filtered.length} of ${summary.total_alerts} Polygons`);
  await expect(page.getByTestId('kpi-alerts')).toHaveText(`${filtered.length} / ${summary.total_alerts}`);
  await expect(page.getByTestId('kpi-area')).toHaveText(subset.area);
  await expect(page.getByTestId('kpi-sources')).toHaveText(subset.sources);
  await expect(page.getByTestId('kpi-states')).toHaveText('1');
  await expect(page.getByTestId('high-critical-count')).toHaveText(subset.highCritical);
  await expect(rows).toHaveCount(filtered.length);
  await expect(polygons(page)).toHaveCount(filtered.length);

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(rows).toHaveCount(loaded.length);

  const chat = page.getByRole('region', { name: 'TerraPulse AI agent' });
  await expect(chat).toContainText('Grounded PostGIS tools · Cited alert IDs');
  await expect(page.getByTestId('replay-only-notice')).toHaveCount(0);
  const chatResponse = apiResponse(page, '/api/chat');
  await chat.getByRole('button', { name: PA_QUESTION }).click();
  const answer: { citations: ApiAlert[]; trace_id: string } = await (await chatResponse).json();
  expect(answer.citations.length).toBeGreaterThan(0);

  const message = page.getByTestId('chat-messages').locator('.tp-msg-ai').last();
  await expect(message.locator('.tp-citation')).toHaveCount(answer.citations.length);
  await expect(message.locator('.tp-replay-tag')).toHaveCount(0);
  await expect(message.locator('summary')).toContainText(`Trace ${answer.trace_id.slice(0, 8)}`);

  const cited = answer.citations[0];
  await page.getByTitle(`Focus alert #${cited.id} on map`).click();
  await expect(page.getByTestId('technical-inspector').getByRole('heading')).toHaveText(
    `Alert #${cited.id} · ${cited.source} · ${cited.severity}`
  );
  await expect(page.locator('.tp-map-label')).toContainText(`#${cited.id} · `);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

// Intent (spec E6): with the API unreachable the pill says so and the rest of the screen works.
test('with the API unreachable the pill reads API Offline and the map stays usable', async ({ page }) => {
  await blockOutside(page);
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('./');

  const pill = page.getByTestId('mode-status-badge');
  await expect(pill).toHaveText('API Offline');
  await expect(pill).toHaveAttribute('data-status', 'offline');
  await expect(page.getByTestId('alert-list').getByRole('alert')).toHaveText(
    'Could not reach the TerraPulse API. Check that the backend and PostGIS are running.'
  );
  await expect(page.getByTestId('kpi-alerts')).toHaveText('0');

  const map = page.getByTestId('inpe-polygon-map');
  await page.getByRole('group', { name: 'Basemap' }).getByRole('button', { name: 'Satellite' }).click();
  await expect(map).toHaveAttribute('data-basemap', 'satellite');
  await page.getByRole('button', { name: 'Hide panel' }).click();
  await expect(page.getByRole('complementary', { name: 'Alerts and AI agent' })).toBeHidden();
});
