import type { Page } from 'playwright';
import type { FakeApi } from './fake-api.ts';
import { totp } from './totp.ts';

/** Fixed `[ÖRNEK]` base32 secret for accounts that already have 2FA (test data only). */
export const TEST_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';

/** Logs in an account that already has 2FA, waiting for a fresh 30 s step if the current one was used. */
export async function login(page: Page, panelUrl: string, api: FakeApi): Promise<void> {
  await page.goto(`${panelUrl}/login`);
  await page.getByLabel('E-posta').fill(api.staff.email);
  await page.getByLabel('Parola', { exact: true }).fill(api.staff.password);
  await page.getByRole('button', { name: 'Devam et' }).click();
  await page.getByRole('heading', { name: 'Doğrulama kodu' }).waitFor();
  const step = `${Math.floor(Date.now() / 30000)}`;
  if (api.staff.usedSteps.has(step)) await page.waitForTimeout(30_500 - (Date.now() % 30_000));
  await page.getByLabel('Doğrulama kodu').fill(totp(api.staff.totpSecret!));
  await page.getByRole('button', { name: 'Giriş yap' }).click();
  await page.waitForURL(`${panelUrl}/`);
}
