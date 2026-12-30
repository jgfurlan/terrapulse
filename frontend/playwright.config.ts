import { defineConfig } from '@playwright/test';

// The live journey needs PostGIS, FastAPI and the app already running; giving its URL
// runs that journey instead of the static-export journeys.
const liveUrl = process.env.E2E_LIVE_URL;
const staticPort = Number(process.env.E2E_STATIC_PORT ?? 4173);
const staticUrl = `http://127.0.0.1:${staticPort}/terrapulse/`;

export default defineConfig({
  testDir: './e2e',
  testMatch: liveUrl ? 'live-postgis.spec.ts' : 'spatial-ui.spec.ts',
  workers: 2,
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: liveUrl ?? staticUrl,
    browserName: 'chromium',
    launchOptions: { args: ['--disable-gpu'] },
  },
  webServer: liveUrl
    ? undefined
    : {
        command: 'node e2e/serve-static.mjs',
        url: staticUrl,
        env: { E2E_STATIC_PORT: String(staticPort) },
        reuseExistingServer: false,
      },
});
