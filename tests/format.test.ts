import { describe, it, expect } from 'vitest';
import { formatResults, isSecretKey, maskValue } from '../src/format.js';
import type { EnvValidationResult } from '../src/types.js';

describe('formatResults', () => {
  it('formats error results with box drawing', () => {
    const results: EnvValidationResult[] = [
      { key: 'API_KEY', success: false, isDefault: false, isOptional: false, error: 'Required' },
      { key: 'DATABASE_URL', success: false, isDefault: false, isOptional: false, error: 'Invalid url', received: 'not-a-url' },
      { key: 'PORT', success: true, value: 3000, isDefault: true, isOptional: true },
      { key: 'DEBUG', success: true, value: false, isDefault: true, isOptional: true },
      { key: 'NODE_ENV', success: true, value: 'production', isDefault: false, isOptional: false },
      { key: 'RETRY_DELAY', success: true, value: undefined, isDefault: false, isOptional: true },
    ];

    const output = formatResults(results);

    expect(output).toContain('╔');
    expect(output).toContain('╚');
    expect(output).toContain('❌ Environment validation failed (2 errors)');
    expect(output).toContain('API_KEY');
    expect(output).toContain('✗ Required');
    expect(output).toContain('Variable is not set');
    expect(output).toContain('DATABASE_URL');
    expect(output).toContain('✗ Invalid url');
    expect(output).toContain('Received: "not-a-url"');
    expect(output).toContain('PORT');
    expect(output).toContain('✓ 3000 (default)');
    expect(output).toContain('✓ false (default)');
    expect(output).toContain('✓ "production"');
    expect(output).toContain('✓ (not set, optional)');
    expect(output).toContain('💡 Missing variables for .env:');
    expect(output).toContain('API_KEY=');
    expect(output).toContain('DATABASE_URL=');
  });

  it('formats single error', () => {
    const results: EnvValidationResult[] = [
      { key: 'FOO', success: false, isDefault: false, isOptional: false, error: 'Required' },
    ];

    const output = formatResults(results);
    expect(output).toContain('1 error');
    expect(output).not.toContain('errors');
  });

  it('masks successful secret-looking values by default', () => {
    const results: EnvValidationResult[] = [
      { key: 'API_KEY', success: false, isDefault: false, isOptional: false, error: 'Required' },
      { key: 'SLACK_TOKEN', success: true, value: 'xoxb-super-secret-token', isDefault: false, isOptional: false },
      { key: 'SLACK_SIGNING_SECRET', success: true, value: 'abcdef123456', isDefault: false, isOptional: false },
      { key: 'NODE_ENV', success: true, value: 'production', isDefault: false, isOptional: false },
    ];

    const output = formatResults(results);

    // Secrets are never echoed verbatim...
    expect(output).not.toContain('xoxb-super-secret-token');
    expect(output).not.toContain('abcdef123456');
    // ...but the report still shows they're set (length revealed for debugging).
    expect(output).toContain('SLACK_TOKEN');
    expect(output).toContain('(masked, 23 chars)');
    expect(output).toContain('(masked, 12 chars)');
    // Non-secret values are still shown in full.
    expect(output).toContain('✓ "production"');
  });

  it('masks the Received value of a failed secret-looking key', () => {
    const results: EnvValidationResult[] = [
      { key: 'JWT_SECRET', success: false, isDefault: false, isOptional: false, error: 'Too small', received: 'short-but-still-secret' },
      { key: 'DATABASE_URL', success: false, isDefault: false, isOptional: false, error: 'Invalid url', received: 'not-a-url' },
    ];

    const output = formatResults(results);

    expect(output).not.toContain('short-but-still-secret');
    expect(output).toContain('Received: ******** (masked, 22 chars)');
    // Non-secret received values are shown so the misconfig is visible.
    expect(output).toContain('Received: "not-a-url"');
  });

  it('does not mask when maskSecrets is false', () => {
    const results: EnvValidationResult[] = [
      { key: 'API_KEY', success: true, value: 'plaintext-key', isDefault: false, isOptional: false },
    ];

    const output = formatResults(results, { maskSecrets: false });
    expect(output).toContain('✓ "plaintext-key"');
  });

  it('honors a custom maskSecrets predicate', () => {
    const results: EnvValidationResult[] = [
      { key: 'NORMAL_KEY', success: true, value: 'visible', isDefault: false, isOptional: false },
      { key: 'CUSTOM_FIELD', success: true, value: 'hide-me', isDefault: false, isOptional: false },
    ];

    const output = formatResults(results, { maskSecrets: (key) => key === 'CUSTOM_FIELD' });
    expect(output).not.toContain('hide-me');
    expect(output).toContain('CUSTOM_FIELD');
    // NORMAL_KEY ends in _KEY but the custom predicate overrides the heuristic.
    expect(output).toContain('✓ "visible"');
  });

  it('masks secret defaults', () => {
    const results: EnvValidationResult[] = [
      { key: 'SIGNING_KEY', success: true, value: 'dev-default-secret', isDefault: true, isOptional: true },
    ];

    const output = formatResults(results);
    expect(output).not.toContain('dev-default-secret');
    expect(output).toContain('(masked, 18 chars) (default)');
  });
});

describe('isSecretKey', () => {
  it('matches common secret key patterns', () => {
    for (const key of [
      'API_KEY', 'SECRET_KEY', 'SLACK_TOKEN', 'SLACK_SIGNING_SECRET',
      'JWT_SECRET', 'DB_PASSWORD', 'PASSWORD', 'TOKEN', 'KEY',
      'PRIVATE_KEY', 'AWS_ACCESS_KEY_ID', 'AUTH', 'SESSION_PASSPHRASE',
      'SENTRY_DSN', 'HMAC_SALT', 'GITHUB_CREDENTIALS',
    ]) {
      expect(isSecretKey(key), key).toBe(true);
    }
  });

  it('does not match ordinary config keys', () => {
    for (const key of [
      'NODE_ENV', 'PORT', 'DATABASE_URL', 'LOG_LEVEL', 'HOST',
      'RETRY_DELAY', 'MONKEY', 'KEYBOARD_LAYOUT', 'AUTHOR',
    ]) {
      expect(isSecretKey(key), key).toBe(false);
    }
  });
});

describe('maskValue', () => {
  it('reveals length but never content, capping the star count', () => {
    expect(maskValue('a')).toBe('* (masked, 1 char)');
    expect(maskValue('abc')).toBe('*** (masked, 3 chars)');
    expect(maskValue('x'.repeat(40))).toBe('******** (masked, 40 chars)');
    expect(maskValue('')).toBe(' (masked, 0 chars)');
  });
});
