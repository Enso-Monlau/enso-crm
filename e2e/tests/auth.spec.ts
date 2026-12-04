import { test, expect } from '@playwright/test';
import { login } from './helpers';
import { USERS, type Role } from './users';

test.describe('Login', () => {
    test('rechaza credenciales incorrectas', async ({ page }) => {
        await login(page, 'sop@enso.local', 'no-es-la-buena');
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByText('Credenciales incorrectas o usuario no registrado.')).toBeVisible();
    });

    test('un invitado que abre una página interna va al login', async ({ page }) => {
        await page.goto('/sop/dashboard');
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { name: 'Bienvenid@ a ENSO' })).toBeVisible();
    });
});

test.describe('Cada rol llega a su panel', () => {
    const titles: Record<Role, RegExp> = {
        admin:   /Panel de Administración/,
        sop:     /Panel de Orientación/,
        teacher: /Panel del Profesor/,
        student: /Dashboard/,
        family:  /Dashboard Familia/,
    };

    for (const role of Object.keys(USERS) as Role[]) {
        test(role, async ({ browser }) => {
            const context = await browser.newContext({ storageState: `e2e/.auth/${role}.json` });
            const page = await context.newPage();

            await page.goto('/');
            await expect(page).toHaveURL(new RegExp(`${USERS[role].dashboard}$`));
            await expect(page).toHaveTitle(titles[role]);

            await context.close();
        });
    }
});

test.describe('Permisos entre roles', () => {
    test.use({ storageState: 'e2e/.auth/student.json' });

    test('el alumnado no entra en paneles de otros roles', async ({ page }) => {
        for (const path of ['/sop/dashboard', '/teacher/dashboard', '/admin/dashboard']) {
            const res = await page.goto(path);
            expect(res?.status(), path).toBe(403);
        }
    });

    test('el alumnado no puede buscar usuarios en la API', async ({ page }) => {
        const res = await page.request.get('/api/users/search?q=a', { headers: { Accept: 'application/json' } });
        expect(res.status()).toBe(403);
    });
});
