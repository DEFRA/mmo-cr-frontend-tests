import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type TestAccount = {
  id: string;
  email: string;
  password: string;
};

const maxIndexedAccounts = 20;

const isNonEmptyAccount = (account: Partial<TestAccount>): account is Omit<TestAccount, 'id'> & { id?: string } =>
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
    .map(({ id, email, password }, index) => ({
      id: id?.trim() || `user${index + 1}`,
      email: email.trim(),
      password
    }));
};

const readIndexedEnvAccount = (index: number): TestAccount | undefined => {
  const userPrefix = `CATCH_RECORDING_USER${index}`;
  const email =
    process.env[`${userPrefix}_EMAIL`]?.trim() ||
    process.env[`CATCH_RECORDING_EMAIL_${index}`]?.trim() ||
    (index === 1 ? process.env.CATCH_RECORDING_EMAIL?.trim() : undefined);
  const password =
    process.env[`${userPrefix}_PASSWORD`] ||
    process.env[`CATCH_RECORDING_PASSWORD_${index}`] ||
    (index === 1 ? process.env.CATCH_RECORDING_PASSWORD : undefined);

  if (!email || !password) return undefined;
  return { id: `user${index}`, email, password };
};

let cachedAccountsKey: string | undefined;
let cachedAccounts: TestAccount[] | undefined;

const accountEnvCacheKey = (): string => {
  const parts: string[] = [
    process.env.CATCH_RECORDING_ACCOUNTS ?? '',
    process.env.CATCH_RECORDING_EMAIL ?? '',
    process.env.CATCH_RECORDING_PASSWORD ?? ''
  ];
  for (let index = 1; index <= maxIndexedAccounts; index++) {
    parts.push(
      process.env[`CATCH_RECORDING_USER${index}_EMAIL`] ?? '',
      process.env[`CATCH_RECORDING_USER${index}_PASSWORD`] ?? '',
      process.env[`CATCH_RECORDING_EMAIL_${index}`] ?? '',
      process.env[`CATCH_RECORDING_PASSWORD_${index}`] ?? ''
    );
  }
  return parts.join('\0');
};

/**
 * Return configured test accounts from `CATCH_RECORDING_ACCOUNTS`,
 * `CATCH_RECORDING_USER<N>_EMAIL`/`_PASSWORD`, or `CATCH_RECORDING_EMAIL`/`_PASSWORD` (and `_1`..`_20`).
 */
export const getConfiguredTestAccounts = (): TestAccount[] => {
  const cacheKey = accountEnvCacheKey();
  if (cachedAccounts !== undefined && cachedAccountsKey === cacheKey) {
    return cachedAccounts;
  }

  const candidates: TestAccount[] = [...parseAccountsJson(process.env.CATCH_RECORDING_ACCOUNTS)];

  for (let index = 1; index <= maxIndexedAccounts; index++) {
    const account = readIndexedEnvAccount(index);
    if (account) {
      candidates.push(account);
    }
  }

  const uniqueById = new Map<string, TestAccount>();
  for (const account of candidates) {
    if (!uniqueById.has(account.id)) {
      uniqueById.set(account.id, account);
    }
  }
  cachedAccountsKey = cacheKey;
  cachedAccounts = [...uniqueById.values()];
  return cachedAccounts;
};

/**
 * Return a specific named test account (e.g. `'user1'`, `'user2'`) from environment variables.
 */
export const getNamedTestAccount = (userId: string): TestAccount | undefined => {
  const normalized = userId.trim().toLowerCase();
  const configured = getConfiguredTestAccounts().find((account) => account.id.toLowerCase() === normalized);
  if (configured) return configured;

  const envKey = normalized.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const email = process.env[`CATCH_RECORDING_${envKey}_EMAIL`]?.trim();
  const password = process.env[`CATCH_RECORDING_${envKey}_PASSWORD`];
  if (email && password) {
    return { id: normalized, email, password };
  }
  return undefined;
};

/**
 * Return the test account assigned to the given Playwright worker `parallelIndex`.
 */
export const getTestAccount = (parallelIndex = 0): TestAccount | undefined => {
  const accounts = getConfiguredTestAccounts();
  if (accounts.length === 0) return undefined;
  return accounts[parallelIndex % accounts.length];
};

export const getEnvironmentName = (): string => process.env.CATCH_RECORDING_ENV ?? process.env.ENVIRONMENT ?? 'test';

export const getEnvironmentName = (): string =>
  process.env.CATCH_RECORDING_ENV ?? process.env.ENVIRONMENT ?? 'test';

/**
 * Return the storageState file path for an environment and account identifier (e.g. `'user1'`).
 */
export const getAuthFilePath = (environmentName: string, accountId = 'user1'): string => {
  const safeId = accountId.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
  return resolve(__dirname, '..', 'playwright', '.auth', `user-${environmentName}-${safeId}.json`);
};

/**
 * Ensure a storageState JSON file exists even if a targeted `--grep` skips the setup project.
 */
export const ensureAuthStorageFile = (filePath: string): void => {
  if (!existsSync(filePath)) {
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify({ cookies: [], origins: [] }));
  }
};
