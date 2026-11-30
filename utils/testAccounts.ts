import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type TestAccount = {
  email: string;
  password: string;
};

const maxIndexedAccounts = 20;

const isNonEmptyAccount = (account: Partial<TestAccount>): account is TestAccount =>
  Boolean(account.email?.trim() && account.password);

const parseAccountsJson = (raw: string | undefined): TestAccount[] => {
  if (!raw?.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`CATCH_RECORDING_ACCOUNTS must be valid JSON: ${String(error)}`);
  }
  if (!Array.isArray(parsed)) {
    throw new Error('CATCH_RECORDING_ACCOUNTS must be a JSON array of { email, password } objects');
  }
  return parsed
    .filter((entry): entry is Partial<TestAccount> => typeof entry === 'object' && entry !== null)
    .filter(isNonEmptyAccount)
    .map(({ email, password }) => ({ email: email.trim(), password }));
};

/**
 * Return configured test accounts from `CATCH_RECORDING_ACCOUNTS` or
 * `CATCH_RECORDING_EMAIL`/`CATCH_RECORDING_PASSWORD` (and `_0`..`_20` indexed pairs).
 */
export const getConfiguredTestAccounts = (): TestAccount[] => {
  const fromJson = parseAccountsJson(process.env.CATCH_RECORDING_ACCOUNTS);
  const candidates: TestAccount[] = [...fromJson];

  const primaryEmail = process.env.CATCH_RECORDING_EMAIL?.trim();
  const primaryPassword = process.env.CATCH_RECORDING_PASSWORD;
  if (primaryEmail && primaryPassword) {
    candidates.push({ email: primaryEmail, password: primaryPassword });
  }

  for (let index = 0; index <= maxIndexedAccounts; index++) {
    const email = process.env[`CATCH_RECORDING_EMAIL_${index}`]?.trim();
    const password = process.env[`CATCH_RECORDING_PASSWORD_${index}`];
    if (email && password) {
      candidates.push({ email, password });
    }
  }

  const uniqueByEmail = new Map<string, TestAccount>();
  for (const account of candidates) {
    if (!uniqueByEmail.has(account.email)) {
      uniqueByEmail.set(account.email, account);
    }
  }
  return [...uniqueByEmail.values()];
};

/**
 * Return the test account assigned to the given Playwright worker `parallelIndex`.
 */
export const getTestAccount = (parallelIndex = 0): TestAccount | undefined => {
  const accounts = getConfiguredTestAccounts();
  if (accounts.length === 0) return undefined;
  return accounts[parallelIndex % accounts.length];
};

/**
 * Return the storageState file path for an environment and worker account index.
 */
export const getAuthFilePath = (environmentName: string, accountIndex = 0): string =>
  resolve(__dirname, '..', 'playwright', '.auth', `user-${environmentName}-worker-${accountIndex}.json`);

/**
 * Ensure a storageState JSON file exists even if a targeted `--grep` skips the setup project.
 */
export const ensureAuthStorageFile = (filePath: string): void => {
  if (!existsSync(filePath)) {
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify({ cookies: [], origins: [] }));
  }
};
