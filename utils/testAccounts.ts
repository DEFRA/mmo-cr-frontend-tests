import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type TestAccount = {
  id: string;
  email: string;
  password: string;
};

const maxIndexedAccounts = 20;

type JsonAccounts = { accounts: TestAccount[]; problems: string[] };

// Problems identify the entry by position and id only; secrets and raw JSON errors are never included
const readAccountsJson = (raw: string | undefined): JsonAccounts => {
  if (!raw?.trim()) return { accounts: [], problems: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { accounts: [], problems: ['CATCH_RECORDING_ACCOUNTS must be valid JSON'] };
  }
  if (!Array.isArray(parsed)) {
    return { accounts: [], problems: ['CATCH_RECORDING_ACCOUNTS must be a JSON array of { email, password } objects'] };
  }

  const accounts: TestAccount[] = [];
  const problems: string[] = [];
  parsed.forEach((entry: unknown, position) => {
    const label = `CATCH_RECORDING_ACCOUNTS entry ${position + 1}`;
    if (typeof entry !== 'object' || entry === null) {
      problems.push(`${label} is not an object`);
      return;
    }
    const { id, email, password } = entry as Partial<TestAccount>;
    const missing = [!email?.trim() && 'email', !password && 'password'].filter(Boolean);
    if (missing.length > 0) {
      problems.push(`${label}${id?.trim() ? ` ("${id.trim()}")` : ''} is missing ${missing.join(' and ')}`);
      return;
    }
    accounts.push({
      id: id?.trim() || `user${accounts.length + 1}`,
      email: (email as string).trim(),
      password: password as string
    });
  });
  return { accounts, problems };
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

  const candidates: TestAccount[] = [...readAccountsJson(process.env.CATCH_RECORDING_ACCOUNTS).accounts];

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

type VariableNames = [string, ...string[]];

const credentialVariableNames = (index: number): { email: VariableNames; password: VariableNames } =>
  index === 1
    ? {
        email: ['CATCH_RECORDING_EMAIL', 'CATCH_RECORDING_USER1_EMAIL', 'CATCH_RECORDING_EMAIL_1'],
        password: ['CATCH_RECORDING_PASSWORD', 'CATCH_RECORDING_USER1_PASSWORD', 'CATCH_RECORDING_PASSWORD_1']
      }
    : {
        email: [`CATCH_RECORDING_USER${index}_EMAIL`, `CATCH_RECORDING_EMAIL_${index}`],
        password: [`CATCH_RECORDING_USER${index}_PASSWORD`, `CATCH_RECORDING_PASSWORD_${index}`]
      };

const isAnySet = (names: string[]): boolean => names.some((name) => Boolean(process.env[name]?.trim()));

/**
 * Return the variables still needed where an email or password is set without its pair (names only, never values).
 */
export const findIncompleteCredentialVariables = (): string[] => {
  const missing: string[] = [];
  for (let index = 1; index <= maxIndexedAccounts; index++) {
    const names = credentialVariableNames(index);
    const hasEmail = isAnySet(names.email);
    const hasPassword = isAnySet(names.password);
    if (hasEmail && !hasPassword) missing.push(names.password[0]);
    if (hasPassword && !hasEmail) missing.push(names.email[0]);
  }
  return missing;
};

/**
 * Throw a clear configuration error when an email or password is set without its pair, or a JSON account is invalid.
 * Only called where credentials are needed, so tests that never sign in are unaffected by unused partial credentials.
 */
export const assertNoIncompleteCredentials = (): void => {
  const problems = readAccountsJson(process.env.CATCH_RECORDING_ACCOUNTS).problems;
  const missing = findIncompleteCredentialVariables();
  if (missing.length > 0) {
    problems.push(`set ${missing.join(', ')} (an email or password is configured without its pair)`);
  }
  if (problems.length > 0) {
    throw new Error(`Incomplete test credentials: ${problems.join('; ')}.`);
  }
};

/**
 * Return the configured accounts, or throw a clear configuration error naming the variables to set.
 */
export const requireConfiguredTestAccounts = (): TestAccount[] => {
  assertNoIncompleteCredentials();
  const accounts = getConfiguredTestAccounts();
  if (accounts.length === 0) {
    throw new Error(
      'Test credentials are required but not configured. Set CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD ' +
        '(or CATCH_RECORDING_USER<N>_EMAIL and CATCH_RECORDING_USER<N>_PASSWORD, or CATCH_RECORDING_ACCOUNTS) ' +
        'in .env or the environment.'
    );
  }
  return accounts;
};

/**
 * Return the account a test signs in as, or throw a clear configuration error naming the variables to set.
 */
export const requireTestAccount = (testUser: string | undefined, parallelIndex = 0): TestAccount => {
  if (!testUser) {
    const accounts = requireConfiguredTestAccounts();
    return accounts[parallelIndex % accounts.length] as TestAccount;
  }
  assertNoIncompleteCredentials();
  const account = getNamedTestAccount(testUser);
  if (!account) {
    const envKey = testUser
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_');
    throw new Error(
      `Test credentials for "${testUser}" are required but not configured. ` +
        `Set CATCH_RECORDING_${envKey}_EMAIL and CATCH_RECORDING_${envKey}_PASSWORD (or list it in CATCH_RECORDING_ACCOUNTS).`
    );
  }
  return account;
};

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
