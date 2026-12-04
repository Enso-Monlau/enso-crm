import { expect, type Browser, type Page } from '@playwright/test';
import { PASSWORD, storageState } from './users';

/** Rellena y envía el formulario de login. */
export async function login(page: Page, email: string, password = PASSWORD) {
    await page.goto('/login');
    await page.getByPlaceholder('nombre@ejemplo.com').fill(email);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}

/**
 * Id de un usuario a partir de su email, buscándolo con la sesión del SOP
 * (GET /api/users/search). Los ids dependen del sembrado, así que no se fijan.
 */
export async function userIdByEmail(browser: Browser, email: string): Promise<string> {
    const context = await browser.newContext({ storageState: storageState('sop') });
    try {
        const res = await context.request.get(`/api/users/search?q=${encodeURIComponent(email)}`, {
            headers: { Accept: 'application/json' },
        });
        expect(res.ok(), `búsqueda de ${email}: HTTP ${res.status()}`).toBeTruthy();
        const list: { value: string; meta: { email: string } }[] = await res.json();
        const id = list.find((u) => u.meta.email === email)?.value;
        expect(id, `usuario ${email} encontrado`).toBeTruthy();
        return id!;
    } finally {
        await context.close();
    }
}
