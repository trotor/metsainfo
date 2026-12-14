// Savutestit (Playwright): sovellus kuvaustilassa kehityspalvelimelta, jolloin
// kartalla on vain kuvitteellinen Esimerkkimetsä eikä ulkoisia hakuja tehdä
// (js/demo/kuvaustila.js). Ajo: npm run test:e2e. CI ajaa ne ennen julkaisua.
import { defineConfig, devices } from '@playwright/test';

const PORT = 5181;

export default defineConfig({
    testDir: 'e2e',
    testMatch: '**/*.e2e.js',
    timeout: 30_000,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['list'], ['github']] : 'list',
    use: {
        baseURL: `http://localhost:${PORT}/`,
        trace: 'retain-on-failure'
    },
    projects: [
        { name: 'työpöytä', use: { ...devices['Desktop Chrome'] } },
        { name: 'puhelin', use: { ...devices['Pixel 7'] } },
        // iPadin tablettiasettelu (kosketus, leveä näyttö) Chromiumilla: CI asentaa vain sen
        { name: 'tabletti', use: { ...devices['iPad Pro 11'], browserName: 'chromium' } }
    ],
    webServer: {
        command: `npx vite --port ${PORT} --strictPort`,
        env: { VITE_KUVAUSTILA: '1' },
        url: `http://localhost:${PORT}/`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000
    }
});
