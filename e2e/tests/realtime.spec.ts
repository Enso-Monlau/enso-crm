import { test, expect } from '@playwright/test';
import { storageState } from './users';

test.use({ storageState: storageState('sop') });

test('el navegador conecta por WebSocket con Reverb', async ({ page }) => {
    const established = new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Sin conexión con Reverb en 20 s')), 20_000);
        page.on('websocket', (ws) => {
            ws.on('framereceived', ({ payload }) => {
                if (String(payload).includes('pusher:connection_established')) {
                    clearTimeout(timer);
                    resolve(ws.url());
                }
            });
        });
    });

    await page.goto('/sop/dashboard');
    expect(await established).toMatch(/\/app\/e2e-key/);
});
