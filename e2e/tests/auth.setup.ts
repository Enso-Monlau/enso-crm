import { test as setup, expect } from '@playwright/test';
import { login } from './helpers';
import { USERS, storageState, type Role } from './users';

// Inicia sesión una vez por rol y guarda la sesión para el resto de tests.
for (const role of Object.keys(USERS) as Role[]) {
    setup(`sesión de ${role}`, async ({ page }) => {
        await login(page, USERS[role].email);
        await expect(page).toHaveURL(new RegExp(`${USERS[role].dashboard}$`));
        await page.context().storageState({ path: storageState(role) });
    });
}
