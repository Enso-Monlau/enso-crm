import { test, expect, type Browser, type Page } from '@playwright/test';
import { userIdByEmail } from './helpers';
import { STUDENTS, storageState } from './users';

/** PDF mínimo válido (Laravel valida mimes:pdf por contenido). */
const PDF = Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\n' +
    'trailer<</Root 1 0 R>>\n%%EOF\n',
);

async function asRole(browser: Browser, role: 'sop' | 'teacher') {
    const context = await browser.newContext({ storageState: storageState(role) });
    return { context, page: await context.newPage() };
}

/** Abre el formulario desde el informe (navegación Inertia, con la página ya hidratada). */
async function openNewTracking(page: Page, studentId: string) {
    await page.goto(`/sop/students/${studentId}/report`);
    await page.getByRole('button', { name: 'Nuevo seguimiento' }).click();
    await expect(page).toHaveURL(/\/trackings\/create$/);
}

/** Guarda el formulario y espera a volver al informe con la entrada visible. */
async function saveTracking(page: Page, studentId: string, note: string) {
    await page.getByRole('button', { name: 'Guardar seguimiento' }).click();
    await expect(page).toHaveURL(new RegExp(`/sop/students/${studentId}/report$`));
    const entry = page.getByText(note).first();
    await expect(entry).toBeVisible();
    return entry;
}

test.describe('Seguimientos de orientación', () => {
    test('el SOP crea un seguimiento público con PDF, lo descarga y el docente lo ve', async ({ browser }) => {
        const note = `Seguimiento E2E público ${Date.now()}`;
        const fileName = `informe-${Date.now()}.pdf`;

        // ── SOP: crear ───────────────────────────────────────────────────────
        const sop = await asRole(browser, 'sop');
        const studentId = await userIdByEmail(browser, STUDENTS.ofTeacher.email);
        await openNewTracking(sop.page, studentId);

        await sop.page.getByPlaceholder('Escribe las observaciones del seguimiento...').fill(note);
        await sop.page.getByRole('button', { name: 'Privado' }).click(); // pasa a público
        await expect(sop.page.getByText('Todo el equipo con acceso a este alumno podrá verlo.')).toBeVisible();
        await sop.page.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: 'application/pdf', buffer: PDF });
        const entry = await saveTracking(sop.page, studentId, note);

        // ── SOP: descargar el adjunto ────────────────────────────────────────
        await entry.click();
        const fileRow = sop.page.locator('div.flex.items-center.justify-between').filter({ hasText: fileName });
        await expect(fileRow).toBeVisible();
        // El botón abre el archivo en otra pestaña (en headless se descarga): capturamos la petición
        const [fileRequest] = await Promise.all([
            sop.context.waitForEvent('request', (r) => /\/files\/tracking\/\d+$/.test(r.url())),
            fileRow.getByRole('button').click(),
        ]);
        const fileUrl = fileRequest.url();
        const download = await sop.page.request.get(fileUrl);
        expect(download.status()).toBe(200);
        expect(download.headers()['content-type']).toContain('application/pdf');
        expect((await download.body()).subarray(0, 5).toString()).toBe('%PDF-');
        await sop.context.close();

        // ── Docente del grupo: lo ve y puede descargarlo ─────────────────────
        const teacher = await asRole(browser, 'teacher');
        await teacher.page.goto(`/teacher/students/${studentId}/report`);
        await expect(teacher.page.getByText(note).first()).toBeVisible();
        const teacherDownload = await teacher.page.request.get(fileUrl);
        expect(teacherDownload.status()).toBe(200);
        await teacher.context.close();
    });

    test('el docente no descarga adjuntos de alumnado ajeno, aunque el seguimiento sea público', async ({ browser }) => {
        const note = `Seguimiento E2E ajeno ${Date.now()}`;
        const fileName = `ajeno-${Date.now()}.pdf`;

        const sop = await asRole(browser, 'sop');
        const studentId = await userIdByEmail(browser, STUDENTS.notOfTeacher.email);
        await openNewTracking(sop.page, studentId);
        await sop.page.getByPlaceholder('Escribe las observaciones del seguimiento...').fill(note);
        await sop.page.getByRole('button', { name: 'Privado' }).click(); // público
        await expect(sop.page.getByText('Todo el equipo con acceso a este alumno podrá verlo.')).toBeVisible();
        await sop.page.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: 'application/pdf', buffer: PDF });
        const entry = await saveTracking(sop.page, studentId, note);
        await entry.click();
        const fileRow = sop.page.locator('div.flex.items-center.justify-between').filter({ hasText: fileName });
        const [fileRequest] = await Promise.all([
            sop.context.waitForEvent('request', (r) => /\/files\/tracking\/\d+$/.test(r.url())),
            fileRow.getByRole('button').click(),
        ]);
        const fileUrl = fileRequest.url();
        await sop.context.close();

        const teacher = await asRole(browser, 'teacher');
        expect((await teacher.page.request.get(fileUrl)).status()).toBe(403);
        await teacher.context.close();

        // Sin sesión: al login
        const guest = await browser.newContext();
        const res = await guest.request.get(fileUrl, { maxRedirects: 0 });
        expect(res.status()).toBe(302);
        expect(res.headers()['location']).toMatch(/\/login$/);
        await guest.close();
    });

    test('un seguimiento privado del SOP no lo ve el docente', async ({ browser }) => {
        const note = `Seguimiento E2E privado ${Date.now()}`;

        const sop = await asRole(browser, 'sop');
        const studentId = await userIdByEmail(browser, STUDENTS.ofTeacher.email);
        await openNewTracking(sop.page, studentId);
        await sop.page.getByPlaceholder('Escribe las observaciones del seguimiento...').fill(note);
        await expect(sop.page.getByRole('button', { name: 'Privado' })).toBeVisible(); // privado por defecto
        await saveTracking(sop.page, studentId, note);
        await sop.context.close();

        const teacher = await asRole(browser, 'teacher');
        await teacher.page.goto(`/teacher/students/${studentId}/report`);
        await expect(teacher.page.getByRole('button', { name: 'Seguimientos' })).toBeVisible();
        await expect(teacher.page.getByText(note)).toHaveCount(0);
        await teacher.context.close();
    });
});
