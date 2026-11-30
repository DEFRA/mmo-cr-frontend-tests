/**
 * Authenticate once before UI projects and save browser storageState.
 *
 * @author Randhir Patel
 * @since 2026-11-30
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test as setup } from '../fixtures/commonfixture';

const environmentName = process.env.CATCH_RECORDING_ENV ?? 'test';
const authFile = resolve(__dirname, `../playwright/.auth/user-${environmentName}.json`);

setup(
  'Authenticate test user and save storageState',
  { tag: ['@smoke', '@regression', '@e2e'] },
  async ({ page, navigationFlow, signInPage, recordsPage }) => {
    const email = process.env.CATCH_RECORDING_EMAIL ?? '';
    const password = process.env.CATCH_RECORDING_PASSWORD ?? '';

    mkdirSync(dirname(authFile), { recursive: true });

    if (!email || !password) {
      writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }

    await navigationFlow.openSignIn();
    await signInPage.login(email, password);
    await recordsPage.expectOnPage();
    await page.context().storageState({ path: authFile });
  }
);
