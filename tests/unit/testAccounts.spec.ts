/**
 * Fail early with a clear configuration error when test credentials are missing or incomplete.
 * Error messages name the environment variables to set and never contain their values.
 */
import { expect, test } from '@playwright/test';
import {
  assertNoIncompleteCredentials,
  getConfiguredTestAccounts,
  requireConfiguredTestAccounts,
  requireTestAccount
} from '../../utils/testAccounts';

const secretEmail = 'secret.user@example.com';
const secretPassword = 'secret-password-value';

const errorMessage = (action: () => unknown): string => {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Expected the action to throw');
};

test.describe('Test credential configuration', () => {
  let original: NodeJS.ProcessEnv;

  test.beforeEach(() => {
    original = { ...process.env };
    for (const name of Object.keys(process.env)) {
      if (name.startsWith('CATCH_RECORDING_')) delete process.env[name];
    }
  });

  test.afterEach(() => {
    process.env = original;
  });

  test('Fails naming the variables to set when no credentials are configured', () => {
    expect(errorMessage(() => requireConfiguredTestAccounts())).toContain(
      'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD'
    );
    expect(getConfiguredTestAccounts()).toEqual([]);
  });

  test('Fails naming the missing password when only an email is configured, without printing the email', () => {
    process.env.CATCH_RECORDING_EMAIL = secretEmail;

    const message = errorMessage(() => requireConfiguredTestAccounts());
    expect(message).toContain('CATCH_RECORDING_PASSWORD');
    expect(message).not.toContain(secretEmail);
  });

  test('Fails naming the missing email when only a password is configured, without printing the password', () => {
    process.env.CATCH_RECORDING_PASSWORD = secretPassword;

    const message = errorMessage(() => requireConfiguredTestAccounts());
    expect(message).toContain('CATCH_RECORDING_EMAIL');
    expect(message).not.toContain(secretPassword);
  });

  test('Fails naming the missing variable for a partially configured numbered account', () => {
    process.env.CATCH_RECORDING_EMAIL = secretEmail;
    process.env.CATCH_RECORDING_PASSWORD = secretPassword;
    process.env.CATCH_RECORDING_USER2_EMAIL = 'second.user@example.com';

    expect(errorMessage(() => assertNoIncompleteCredentials())).toContain('CATCH_RECORDING_USER2_PASSWORD');
  });

  test('Returns the single account when an email and password are configured', () => {
    process.env.CATCH_RECORDING_EMAIL = secretEmail;
    process.env.CATCH_RECORDING_PASSWORD = secretPassword;

    expect(requireConfiguredTestAccounts().map((account) => account.id)).toEqual(['user1']);
    expect(requireTestAccount(undefined, 0).email).toBe(secretEmail);
  });

  test('Returns each numbered account and assigns them to workers in turn', () => {
    process.env.CATCH_RECORDING_USER1_EMAIL = 'first.user@example.com';
    process.env.CATCH_RECORDING_USER1_PASSWORD = 'first-password';
    process.env.CATCH_RECORDING_EMAIL_2 = 'second.user@example.com';
    process.env.CATCH_RECORDING_PASSWORD_2 = 'second-password';

    expect(requireConfiguredTestAccounts().map((account) => account.id)).toEqual(['user1', 'user2']);
    expect(requireTestAccount(undefined, 1).id).toBe('user2');
    expect(requireTestAccount('user2').email).toBe('second.user@example.com');
  });

  test('Fails naming the variables for a named user that is not configured', () => {
    process.env.CATCH_RECORDING_EMAIL = secretEmail;
    process.env.CATCH_RECORDING_PASSWORD = secretPassword;

    expect(errorMessage(() => requireTestAccount('user3'))).toContain(
      'CATCH_RECORDING_USER3_EMAIL and CATCH_RECORDING_USER3_PASSWORD'
    );
  });

  test('Returns valid CATCH_RECORDING_ACCOUNTS entries with their ids', () => {
    process.env.CATCH_RECORDING_ACCOUNTS = JSON.stringify([
      { id: 'alpha', email: 'alpha@example.com', password: 'alpha-password' },
      { email: 'beta@example.com', password: 'beta-password' }
    ]);

    expect(requireConfiguredTestAccounts().map((account) => account.id)).toEqual(['alpha', 'user2']);
  });

  test('Identifies a CATCH_RECORDING_ACCOUNTS entry with a missing field without printing secrets', () => {
    process.env.CATCH_RECORDING_ACCOUNTS = JSON.stringify([
      { id: 'alpha', email: 'alpha@example.com', password: 'alpha-password' },
      { id: 'beta', email: 'beta@example.com' },
      { id: 'gamma', password: 'gamma-password' }
    ]);

    const message = errorMessage(() => requireConfiguredTestAccounts());
    expect(message).toContain('CATCH_RECORDING_ACCOUNTS entry 2 ("beta") is missing password');
    expect(message).toContain('CATCH_RECORDING_ACCOUNTS entry 3 ("gamma") is missing email');
    for (const secret of ['alpha@example.com', 'beta@example.com', 'alpha-password', 'gamma-password']) {
      expect(message).not.toContain(secret);
    }
  });

  test('Rejects malformed CATCH_RECORDING_ACCOUNTS JSON without echoing its content', () => {
    process.env.CATCH_RECORDING_ACCOUNTS = `{ "email": "${secretEmail}", oops`;

    const message = errorMessage(() => requireConfiguredTestAccounts());
    expect(message).toContain('CATCH_RECORDING_ACCOUNTS must be valid JSON');
    expect(message).not.toContain(secretEmail);
  });

  test('Loading the configured accounts never throws, so tests that do not sign in are unaffected', () => {
    process.env.CATCH_RECORDING_EMAIL = secretEmail;
    process.env.CATCH_RECORDING_USER2_PASSWORD = secretPassword;
    process.env.CATCH_RECORDING_ACCOUNTS = '{ not json';

    expect(() => getConfiguredTestAccounts()).not.toThrow();
  });
});
