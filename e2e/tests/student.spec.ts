import { test, expect } from '@playwright/test';
import { userIdByEmail } from './helpers';
import { STUDENTS, storageState } from './users';

test.describe('Alumnado', () => {
    test.use({ storageState: storageState('student') });

    test('registra su estado de ánimo del día', async ({ page }) => {
        await page.goto('/student/dashboard');
        await expect(page.getByText('¿Cómo te sientes hoy?')).toBeVisible();

        const saved = page.waitForResponse((r) => r.url().endsWith('/student/mood') && r.request().method() === 'POST');
        await page.getByRole('button', { name: 'Bien' }).click();
        expect((await saved).status()).toBeLessThan(400);
    });

    test('abre un juego pendiente y lo cierra', async ({ page }) => {
        await page.goto('/student/dashboard');
        const play = page.getByRole('button', { name: 'Empezar a Jugar' }).first();
        await expect(play).toBeVisible();
        await play.click();

        const close = page.getByRole('button', { name: 'Cerrar juego' });
        await expect(close).toBeVisible();
        await close.click();
        await expect(close).toHaveCount(0);
    });
});

test('una partida terminada sale de pendientes, el SOP la ve y al invalidarla vuelve', async ({ browser }) => {
    // ── Alumno: termina un juego ────────────────────────────────────────────
    const student = await browser.newContext({ storageState: storageState('student') });
    const page = await student.newPage();
    await page.goto('/student/dashboard');

    const playButtons = page.getByRole('button', { name: 'Empezar a Jugar' });
    await expect(playButtons.first()).toBeVisible();
    const pendingBefore = await playButtons.count();

    // Las props de Inertia dan el collection_game_id y el nombre del primer juego pendiente
    const game: { id: string; name: string } = await page.evaluate(() => {
        const data = JSON.parse(document.getElementById('app')!.dataset.page!);
        return data.props.pendingGames[0];
    });

    // Mismo envío que hace el Dashboard al terminar un juego (router.post → back())
    const xsrf = (await student.cookies()).find((c) => c.name === 'XSRF-TOKEN')!.value;
    const res = await page.request.post(`/student/game/${game.id}/result`, {
        headers: { 'X-XSRF-TOKEN': decodeURIComponent(xsrf), Accept: 'text/html' },
        data: { numErrors: 7, duration: 42_000, detail: [] },
        maxRedirects: 0,
    });
    expect(res.status(), await res.text()).toBeLessThan(400);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Empezar a Jugar' })).toHaveCount(pendingBefore - 1);

    // ── SOP: la sesión aparece en el informe ────────────────────────────────
    const sop = await browser.newContext({ storageState: storageState('sop') });
    const sopPage = await sop.newPage();
    const studentId = await userIdByEmail(browser, STUDENTS.ofTeacher.email);
    await sopPage.goto(`/sop/students/${studentId}/report`);
    await sopPage.getByRole('button', { name: 'Sesiones' }).click();

    const latest = sopPage.locator('tbody tr').first();
    await expect(latest).toContainText(game.name);
    await expect(latest.locator('td').nth(3)).toHaveText('7');

    // ── SOP: la invalida → el juego vuelve a pendientes del alumno ──────────
    // (deja los datos como estaban, así el test se puede repetir)
    const validity = latest.locator('input[type="checkbox"]');
    await expect(validity).toBeChecked();
    const patched = sopPage.waitForResponse((r) => /\/api\/game-sessions\/\d+\/is-valid$/.test(r.url()));
    await validity.click();
    expect((await patched).status()).toBeLessThan(400);
    await expect(latest.locator('input[type="checkbox"]')).not.toBeChecked();
    await sop.close();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Empezar a Jugar' })).toHaveCount(pendingBefore);
    await student.close();
});
