import { expect, test } from '@playwright/test';
import {
  backdropFilter,
  backgroundAlpha,
  expectTelemetry,
  openConsole,
  polygons,
  TILE_HOSTS,
} from './console';

// Journeys of the spatial console on the static export (docs/specs/LAF-163-spatial-ui).
// Expected numbers are typed from the bundled INPE sample: 45 polygons, 19 of them in PA.

const ALL = {
  pill: 'Static Demo · 45 Polygons',
  alerts: '45',
  area: '6.47 km²',
  sources: '30 / 15',
  states: '8',
  highCritical: '7 High / Critical',
  rows: 45,
};
const PA_QUESTION = 'List recent DETER deforestation alerts in PA';

test.describe('laptop 1440x900', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // Intent (spec P1, P2, P16): one screen with no vertical scroll, Geist active, licence
  // footer kept, and the static build never asking for an API.
  test('the map fills one screen in Geist with the INPE licence footer and no API request', async ({
    page,
  }) => {
    const traffic = await openConsole(page);
    await expectTelemetry(page, ALL);

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(900);
    const stage = await page.getByTestId('inpe-polygon-map').boundingBox();
    expect(stage).toMatchObject({ x: 0, y: 0, width: 1440 });

    expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('13px Geist')))).toBe(true);
    const fontOf = (testId: string) =>
      page.getByTestId(testId).evaluate((el) => {
        const style = getComputedStyle(el);
        return { family: style.fontFamily.split(',')[0].trim(), numeric: style.fontVariantNumeric };
      });
    expect(await page.locator('body').evaluate((el) => getComputedStyle(el).fontFamily.split(',')[0].trim())).toBe('Geist');
    expect(await fontOf('kpi-area')).toEqual({ family: '"Geist Mono"', numeric: 'tabular-nums' });

    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'INPE / TerraBrasilis' })).toHaveAttribute(
      'href',
      'https://terrabrasilis.dpi.inpe.br/?p=1216'
    );
    await expect(footer.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/4.0/'
    );
    await expect(footer).toContainText('Assis et al., 2019, ISPRS Int. J. Geo-Inf. 8(11), 513');
    await expect(footer).toContainText('do not assess legal status');

    expect(traffic.api).toEqual([]);
    expect(traffic.outside.filter((url) => !TILE_HOSTS.includes(new URL(url).hostname))).toEqual([]);
  });

  // Intent (spec goal "glass only where it helps", P8, E2, E3): blur on the command bar,
  // legend and dock at least 94 % opaque, and both accessibility fallbacks.
  test('glass is limited to the command bar; legend and dock are solid; reduced transparency and motion apply', async ({
    page,
  }) => {
    await openConsole(page);
    const bar = page.getByRole('banner');
    const legend = page.getByTestId('severity-legend');
    const dock = page.getByRole('complementary', { name: 'Alerts and AI agent' });
    const firstRow = page.getByTestId('alert-list').locator('.tp-row').first();
    const transitionSeconds = () =>
      firstRow.evaluate((el) => Number.parseFloat(getComputedStyle(el).transitionDuration));

    expect(await backgroundAlpha(bar)).toBe(0.7);
    expect(await backdropFilter(bar)).toContain('blur(14px)');
    expect(await backgroundAlpha(legend)).toBeGreaterThanOrEqual(0.94);
    expect(await backdropFilter(legend)).toBe('none');
    expect(await backgroundAlpha(dock)).toBeGreaterThanOrEqual(0.94);
    expect(await backdropFilter(dock)).toBe('none');

    expect(await transitionSeconds()).toBe(0.12);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await transitionSeconds()).toBeLessThan(0.001);

    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    // Polled: under reduced motion every change still runs a 0.01 ms transition.
    await expect.poll(() => backgroundAlpha(bar)).toBe(1);
    await expect.poll(() => backdropFilter(bar)).toBe('none');
  });

  // Intent (spec P3, P4, P5, E4): every filter moves the pill, the four KPIs, the list and
  // the map together; Reset exists only while a filter is active.
  test('each filter recomputes pill, KPIs, list and map, and Reset restores all 45', async ({ page }) => {
    await openConsole(page);
    const reset = page.getByRole('button', { name: 'Reset' });
    await expectTelemetry(page, ALL);
    await expect(reset).toHaveCount(0);

    await page.getByLabel('Filter by state').selectOption('PA');
    await expectTelemetry(page, {
      pill: 'Static Demo · 19 of 45 Polygons',
      alerts: '19 / 45',
      area: '1.56 km²',
      sources: '10 / 9',
      states: '1',
      highCritical: '2 High / Critical',
      rows: 19,
    });

    await page.getByLabel('Filter by severity').selectOption('Critical');
    await expectTelemetry(page, {
      pill: 'Static Demo · 2 of 45 Polygons',
      alerts: '2 / 45',
      area: '0.19 km²',
      sources: '2 / 0',
      states: '1',
      highCritical: '2 High / Critical',
      rows: 2,
    });

    await page.getByLabel('Filter by state').selectOption('');
    await expectTelemetry(page, {
      pill: 'Static Demo · 3 of 45 Polygons',
      alerts: '3 / 45',
      area: '1.29 km²',
      sources: '3 / 0',
      states: '2',
      highCritical: '3 High / Critical',
      rows: 3,
    });

    await reset.click();
    await expectTelemetry(page, ALL);
    await expect(reset).toHaveCount(0);

    await page.getByLabel('Filter by biome').selectOption('Cerrado');
    await expectTelemetry(page, {
      pill: 'Static Demo · 10 of 45 Polygons',
      alerts: '10 / 45',
      area: '1.59 km²',
      sources: '10 / 0',
      states: '5',
      highCritical: '1 High / Critical',
      rows: 10,
    });
    await reset.click();

    await page.getByLabel('Filter by source').selectOption('PRODES');
    await expectTelemetry(page, {
      pill: 'Static Demo · 15 of 45 Polygons',
      alerts: '15 / 45',
      area: '0.76 km²',
      sources: '0 / 15',
      states: '4',
      highCritical: '0 High / Critical',
      rows: 15,
    });
    await reset.click();

    const dates = page.getByLabel('Filter by date');
    await expect(dates.locator('option')).toHaveText(['All dates', '2026', '2024–2025', '2023', 'Custom range…']);
    await dates.selectOption({ label: '2026' });
    await expectTelemetry(page, {
      pill: 'Static Demo · 20 of 45 Polygons',
      alerts: '20 / 45',
      area: '4.11 km²',
      sources: '20 / 0',
      states: '4',
      highCritical: '6 High / Critical',
      rows: 20,
    });

    await dates.selectOption({ label: 'Custom range…' });
    await page.getByLabel('Start date').fill('2026-06-01');
    await page.getByLabel('End date').fill('2026-06-30');
    await expectTelemetry(page, {
      pill: 'Static Demo · 4 of 45 Polygons',
      alerts: '4 / 45',
      area: '0.75 km²',
      sources: '4 / 0',
      states: '2',
      highCritical: '2 High / Critical',
      rows: 4,
    });
    await reset.click();
    await expect(page.getByLabel('Start date')).toHaveCount(0);

    await page.getByLabel('Filter by state').selectOption('AM');
    await page.getByLabel('Filter by severity').selectOption('Critical');
    await expect(page.getByTestId('mode-status-badge')).toHaveText('Static Demo · 0 of 45 Polygons');
    await expect(page.getByTestId('kpi-alerts')).toHaveText('0 / 45');
    await expect(page.getByTestId('kpi-area')).toHaveText('0.00 km²');
    await expect(page.getByTestId('kpi-sources')).toHaveText('0 / 0');
    await expect(page.getByTestId('kpi-states')).toHaveText('0');
    await expect(page.getByTestId('alert-list')).toHaveText('No INPE alerts match the current filters.');
    await expect(polygons(page)).toHaveCount(0);
  });

  // Intent (spec P6, P7, P15): three keyless basemaps with their credits, zoom controls with a
  // live scale, the NDVI references folded into a popover, and a dock that gets out of the way.
  test('basemaps switch between keyless providers, NDVI folds into a popover and the dock hides', async ({
    page,
  }) => {
    const traffic = await openConsole(page);
    const map = page.getByTestId('inpe-polygon-map');
    const credits = page.getByTestId('map-attribution');
    const basemaps = page.getByRole('group', { name: 'Basemap' });
    const asked = (fragment: string) => traffic.outside.some((url) => url.includes(fragment));

    await expect(map).toHaveAttribute('data-basemap', 'dark');
    await expect(basemaps.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
    // Esri's attribution rules: "Powered by Esri" plus the service's own data attribution.
    const poweredByEsri = credits.getByRole('link', { name: 'Powered by Esri' });
    await expect(credits).toContainText(
      'Basemap: Esri Dark Gray · Powered by Esri · Esri, HERE, Garmin, (c) OpenStreetMap contributors, and the GIS user community'
    );
    await expect(poweredByEsri).toHaveAttribute('href', 'https://www.esri.com/');
    // OpenStreetMap Foundation attribution guidelines: a credit to OpenStreetMap leads to its licence.
    const osmLicence = credits.getByRole('link', { name: /OpenStreetMap contributors$/ });
    await expect(osmLicence).toHaveText('(c) OpenStreetMap contributors');
    await expect(osmLicence).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    await expect(credits).toContainText('INPE TerraBrasilis (CC BY-SA 4.0)');
    await expect.poll(() => asked('/Canvas/World_Dark_Gray_Base/MapServer/tile/')).toBe(true);

    await basemaps.getByRole('button', { name: 'Satellite' }).click();
    await expect(map).toHaveAttribute('data-basemap', 'satellite');
    await expect(basemaps.getByRole('button', { name: 'Satellite' })).toHaveAttribute('aria-pressed', 'true');
    await expect(basemaps.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'false');
    await expect(credits).toContainText(
      'Basemap: Esri World Imagery · Powered by Esri · Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community'
    );
    await expect.poll(() => asked('/World_Imagery/MapServer/tile/')).toBe(true);

    await basemaps.getByRole('button', { name: 'OSM' }).click();
    await expect(map).toHaveAttribute('data-basemap', 'osm');
    await expect(credits).toContainText('Basemap: OpenStreetMap (dark) · © OpenStreetMap contributors');
    await expect(poweredByEsri).toHaveCount(0);
    await expect(osmLicence).toHaveText('© OpenStreetMap contributors');
    await expect(osmLicence).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    await expect.poll(() => asked('https://tile.openstreetmap.org/')).toBe(true);

    // Keyless: only the two tile hosts were asked, and no request carried a query string.
    const tileRequests = traffic.outside.map((url) => new URL(url));
    expect(tileRequests.filter((url) => !TILE_HOSTS.includes(url.hostname) || url.search !== '')).toEqual([]);

    const scale = page.getByTestId('map-scale');
    const overviewScale = (await scale.textContent()) ?? '';
    expect(overviewScale).toMatch(/^\d+ km$/);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(scale).not.toHaveText(overviewScale);
    await page.getByRole('button', { name: 'Fit' }).click();
    await expect(scale).toHaveText(overviewScale);

    const ndviButton = page.getByRole('button', { name: 'NDVI baselines (4)' });
    const ndvi = page.getByRole('region', { name: 'Illustrative NDVI baselines' });
    await expect(ndvi).toHaveCount(0);
    await ndviButton.click();
    await expect(ndvi).toContainText('Seeded regional reference values (not live satellite readings)');
    await expect(ndvi.getByRole('listitem')).toHaveText([/AM-04.*0\.74/, /PA-09.*0\.47/, /MT-03.*0\.29/, /RO-07.*0\.62/]);
    await page.keyboard.press('Escape');
    await expect(ndvi).toHaveCount(0);

    const bar = page.getByRole('banner');
    const dock = page.getByRole('complementary', { name: 'Alerts and AI agent' });
    const rightEdge = async () => {
      const box = await bar.boundingBox();
      return box ? box.x + box.width : 0;
    };
    // 372 px dock with 10 px gaps on a 1440 px window; hidden, the bar runs to the last gap.
    expect(await rightEdge()).toBe(1048);
    await page.getByRole('button', { name: 'Hide panel' }).click();
    await expect(dock).toBeHidden();
    expect(await rightEdge()).toBe(1430);
    await page.getByRole('button', { name: 'Show panel' }).click();
    await expect(dock).toBeVisible();
    expect(await rightEdge()).toBe(1048);
  });

  // Intent (spec P9, P10, P11, P12): a recorded answer cites alerts; pressing a citation zooms
  // to the polygon and opens the complete inspector without moving the page.
  test('a recorded answer cites alerts and a citation opens the full Technical Inspector', async ({ page }) => {
    const traffic = await openConsole(page);
    const chat = page.getByRole('region', { name: 'TerraPulse AI agent' });
    const inspector = page.getByTestId('technical-inspector');

    await expect(page.getByTestId('replay-only-notice')).toHaveText(
      'Recorded replay only — never a live AI response'
    );
    await expect(chat.getByRole('group', { name: 'Suggested questions' }).getByRole('button')).toHaveText([
      PA_QUESTION,
      'Show PRODES alerts in MT since 2023-01-01',
      'Summarize total INPE alert area by state and source',
      'Which DETER alerts were detected in the Cerrado biome?',
      'What are the illustrative seeded NDVI baselines by monitored region?',
    ]);
    await expect(inspector).toHaveCount(0);

    await chat.getByRole('button', { name: PA_QUESTION }).click();
    const answer = page.getByTestId('chat-messages').locator('.tp-msg-ai').last();
    await expect(answer.locator('.tp-replay-tag')).toHaveText('Recorded replay');
    await expect(answer).toContainText('[#2] DETER (Mining (MINERACAO), Critical) in Cumaru do Norte, PA: 0.121 km² on 2026-06-16.');
    await expect(answer.locator('.tp-citation')).toHaveText([
      '#2 PA · DETER · 0.12km²',
      '#8 PA · DETER · 0.16km²',
      '#15 PA · DETER · 0.17km²',
      '#9 PA · DETER · 0.09km²',
      '#11 PA · DETER · 0.10km²',
    ]);
    await answer.locator('summary').click();
    await expect(answer.locator('.tp-trace-body')).toContainText('search_alerts(');

    await page.getByTitle('Focus alert #2 on map').click();
    await expect(inspector.getByRole('heading')).toHaveText('Alert #2 · DETER · Critical');
    await expect(inspector.locator('.tp-inspector-class')).toHaveText('Mining (MINERACAO)');
    await expect(inspector.locator('dt')).toHaveText([
      'Location',
      'Biome',
      'Polygon area',
      'Observed',
      'Satellite / sensor',
      'INPE WFS ID',
      'Centroid (lat, lon)',
    ]);
    await expect(inspector.locator('dd')).toHaveText([
      'Cumaru do Norte, PA',
      'Amazon',
      '0.121 km² · 12.15 ha',
      '2026-06-16',
      'AMAZONIA-1 / WFI',
      '18861_curr',
      '-7.86633°, -50.97734°',
    ]);
    await expect(page.locator('.tp-map-label')).toHaveText('#2 · Cumaru do Norte · 0.121 km²');

    const row = page.getByTestId('alert-list').locator('[data-alert-id="2"]');
    await expect(row).toHaveAttribute('aria-pressed', 'true');
    await expect(row).toBeInViewport();
    const sensor = row.getByText('AMAZONIA-1 · WFI');
    await expect(sensor).toBeVisible();
    expect(await sensor.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    expect(await page.evaluate(() => [window.scrollY, document.documentElement.scrollHeight])).toEqual([0, 900]);

    await inspector.getByRole('button', { name: 'Back to overview ×' }).click();
    await expect(inspector).toHaveCount(0);
    await expect(page.locator('.tp-map-label')).toHaveCount(0);
    await expect(row).toHaveAttribute('aria-pressed', 'false');
    expect(traffic.api).toEqual([]);
  });

  // Intent (spec P12, P14, E5): free text is declined without leaving the browser, new messages
  // scroll only the chat, and a citation hidden by the filters clears them first.
  test('free text is declined as static-replay-unmatched, only the chat scrolls, and a hidden citation clears the filters', async ({
    page,
  }) => {
    const traffic = await openConsole(page);
    const chat = page.getByRole('region', { name: 'TerraPulse AI agent' });
    const messages = page.getByTestId('chat-messages');
    const list = page.getByTestId('alert-list');
    const input = chat.getByRole('textbox', { name: 'Run a recorded benchmark query' });

    await list.evaluate((el) => {
      el.scrollTop = 240;
    });

    await input.fill('How many alerts were detected in Acre last week?');
    await chat.getByRole('button', { name: 'Send' }).click();
    const refusal = messages.locator('.tp-msg-ai').last();
    await expect(refusal).toContainText('never calls a live AI model or backend');
    await expect(refusal.locator('summary')).toHaveText('Trace static-replay-unmatched · 0 tool call(s)');
    await expect(refusal.locator('.tp-citation')).toHaveCount(0);
    await expect(input).toHaveValue('');

    await chat.getByRole('button', { name: 'Summarize total INPE alert area by state and source' }).click();
    await expect(messages.locator('.tp-msg-ai')).toHaveCount(3);
    await expect.poll(() => messages.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await list.evaluate((el) => el.scrollTop)).toBe(240);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.getByLabel('Filter by state').selectOption('MT');
    await expect(page.getByTestId('mode-status-badge')).toHaveText('Static Demo · 10 of 45 Polygons');
    await chat.getByRole('button', { name: PA_QUESTION }).click();
    await page.getByTitle('Focus alert #2 on map').click();
    await expect(page.getByTestId('mode-status-badge')).toHaveText('Static Demo · 45 Polygons');
    await expect(page.getByLabel('Filter by state')).toHaveValue('');
    await expect(page.getByTestId('technical-inspector').getByRole('heading')).toHaveText(
      'Alert #2 · DETER · Critical'
    );

    expect(traffic.api).toEqual([]);
    expect(traffic.outside.filter((url) => !TILE_HOSTS.includes(new URL(url).hostname))).toEqual([]);
  });
});

test.describe('phone 375x812', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  // Intent (spec E1): on a phone the map is the first thing on the screen, nothing overflows
  // sideways, the legend takes two lines above the attribution, and tabs switch the panel.
  test('the map comes first, the legend takes two lines above the attribution and tabs switch the panel', async ({
    page,
  }) => {
    await openConsole(page);
    const sizes = () =>
      page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    const box = async (locator: ReturnType<typeof page.locator>) => {
      const found = await locator.boundingBox();
      if (!found) throw new Error('element has no box');
      return { top: found.y, bottom: found.y + found.height, left: found.x, right: found.x + found.width };
    };
    const bar = page.getByRole('banner');
    const legend = page.getByTestId('severity-legend');
    const list = page.getByTestId('alert-list');
    const messages = page.getByTestId('chat-messages');
    const alertsTab = page.getByRole('button', { name: 'Alerts (45)' });
    const agentTab = page.getByRole('button', { name: 'AI agent · Replay' });

    expect(await sizes()).toEqual([375, 812]);
    expect((await box(page.getByTestId('inpe-polygon-map'))).top).toBe(0);
    await expect(polygons(page)).toHaveCount(45);

    const title = await box(legend.locator('.tp-legend-title'));
    const levels = await Promise.all(
      ['Critical', 'High', 'Medium', 'Low'].map((level) => box(legend.getByText(level, { exact: true })))
    );
    expect(levels.every((level) => level.top >= title.bottom)).toBe(true);
    expect(new Set(levels.map((level) => level.top)).size).toBe(1);
    const legendBox = await box(legend);
    const credits = await box(page.getByTestId('map-attribution'));
    expect(legendBox.bottom).toBeLessThanOrEqual(credits.top);
    expect(legendBox.left).toBeGreaterThanOrEqual(0);
    expect(legendBox.right).toBeLessThanOrEqual(375);
    expect(await backgroundAlpha(legend)).toBeGreaterThanOrEqual(0.94);

    await expect(alertsTab).toHaveAttribute('aria-pressed', 'true');
    await expect(list).toBeVisible();
    await expect(messages).toBeHidden();
    await agentTab.click();
    await expect(agentTab).toHaveAttribute('aria-pressed', 'true');
    await expect(messages).toBeVisible();
    await expect(list).toBeHidden();

    await page.getByRole('button', { name: PA_QUESTION }).click();
    await page.getByTitle('Focus alert #2 on map').click();
    await expect(alertsTab).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('technical-inspector').getByRole('heading')).toHaveText(
      'Alert #2 · DETER · Critical'
    );
    const label = page.locator('.tp-map-label');
    await expect(label).toHaveText('#2 · Cumaru do Norte · 0.121 km²');
    // The pinned label must clear the command bar once the map has settled on the polygon.
    await expect
      .poll(async () => (await box(label)).top - (await box(bar)).bottom)
      .toBeGreaterThanOrEqual(0);

    const state = page.getByLabel('Filter by state');
    await expect(state).toBeHidden();
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await state.selectOption('PA');
    await expect(page.getByRole('button', { name: 'Filters (1)' })).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByTestId('mode-status-badge')).toHaveText('Static Demo · 19 of 45 Polygons');
    await expect(page.getByRole('button', { name: 'Alerts (19)' })).toBeVisible();

    expect(await sizes()).toEqual([375, 812]);
  });
});
