import { defineConfig, devices } from '@playwright/test';

/**
 * Tests E2E de ensō contra el entorno aislado de docker-compose.e2e.yml.
 * Ver e2e/README.md para ejecutarlos en local.
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:8010';

export default defineConfig({
    testDir: './e2e/tests',
    outputDir: './e2e/test-results',
    timeout: 60_000,
    expect: { timeout: 15_000 },
    fullyParallel: false,
    workers: 2,
    retries: process.env.CI ? 1 : 0,
    forbidOnly: !!process.env.CI,
    reporter: process.env.CI
        ? [['list'], ['html', { outputFolder: 'e2e/playwright-report', open: 'never' }], ['github']]
        : [['list'], ['html', { outputFolder: 'e2e/playwright-report', open: 'never' }]],
    use: {
        baseURL,
        locale: 'es-ES',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    projects: [
        { name: 'setup', testMatch: /auth\.setup\.ts/ },
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
            dependencies: ['setup'],
        },
    ],
});
