import { test, expect } from '@playwright/test';
import { userIdByEmail } from './helpers';
import { STUDENTS, storageState } from './users';

test.use({ storageState: storageState('teacher') });

test.describe('Profesorado: solo su alumnado', () => {
    test('«Mis alumnos» lista a su alumnado y no al de otros grupos', async ({ page }) => {
        await page.goto('/teacher/students');
        await expect(page).toHaveTitle(/Mis alumnos/);

        await expect(page.getByText(STUDENTS.ofTeacher.email)).toBeVisible();
        await expect(page.getByText(STUDENTS.notOfTeacher.email)).toHaveCount(0);
    });

    test('el buscador de «Mis alumnos» filtra la lista', async ({ page }) => {
        await page.goto('/teacher/students');
        const search = page.getByPlaceholder('Buscar alumno...');
        await search.fill('Àlex');
        await search.press('Enter');

        await expect(page).toHaveURL(/\/teacher\/students\?.*search=/);
        await expect(page.getByText(STUDENTS.ofTeacher.email)).toBeVisible();
        await expect(page.getByText('student4@enso.local')).toHaveCount(0);
    });

    test('abre el informe de un alumno suyo desde la lista', async ({ page }) => {
        await page.goto('/teacher/students');
        const row = page.getByRole('row').filter({ hasText: STUDENTS.ofTeacher.email });
        await row.getByRole('button', { name: 'Ver informe' }).click();

        await expect(page).toHaveURL(/\/teacher\/students\/\d+\/report$/);
        await expect(page.getByText(STUDENTS.ofTeacher.name).first()).toBeVisible();
        await expect(page.getByRole('button', { name: 'Seguimientos' })).toBeVisible();
    });

    test('no puede abrir el informe ni la ficha de alumnado ajeno', async ({ page, browser }) => {
        const otherId = await userIdByEmail(browser, STUDENTS.notOfTeacher.email);

        const report = await page.goto(`/teacher/students/${otherId}/report`);
        expect(report?.status()).toBe(403);

        const api = await page.request.get(`/api/students/${otherId}`, { headers: { Accept: 'application/json' } });
        expect(api.status()).toBe(403);
    });
});
