import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { validateEnv } from '../src/validate.js';

describe('validateEnv', () => {
  it('validates a complete valid env', () => {
    const result = validateEnv(
      {
        DATABASE_URL: z.string().url(),
        PORT: z.number().default(3000),
        DEBUG: z.boolean().default(false),
        NODE_ENV: z.enum(['development', 'staging', 'production']),
      },
      {
        DATABASE_URL: 'https://db.example.com',
        PORT: '8080',
        DEBUG: 'true',
        NODE_ENV: 'production',
      },
    );

    expect(result.success).toBe(true);
    expect(result.values).toEqual({
      DATABASE_URL: 'https://db.example.com',
      PORT: 8080,
      DEBUG: true,
      NODE_ENV: 'production',
    });
  });

  it('uses defaults when env vars are missing', () => {
    const result = validateEnv(
      {
        PORT: z.number().default(3000),
        DEBUG: z.boolean().default(false),
      },
      {},
    );

    expect(result.success).toBe(true);
    expect(result.values).toEqual({ PORT: 3000, DEBUG: false });
    expect(result.results[0].isDefault).toBe(true);
    expect(result.results[1].isDefault).toBe(true);
  });

  it('handles optional values', () => {
    const result = validateEnv(
      { RETRY_DELAY: z.number().optional() },
      {},
    );

    expect(result.success).toBe(true);
    expect(result.values.RETRY_DELAY).toBeUndefined();
  });

  it('fails on missing required values', () => {
    const result = validateEnv(
      { API_KEY: z.string().min(1) },
      {},
    );

    expect(result.success).toBe(false);
    expect(result.results[0].success).toBe(false);
    expect(result.results[0].error).toBe('Required');
  });

  it('fails on invalid values', () => {
    const result = validateEnv(
      { DATABASE_URL: z.string().url() },
      { DATABASE_URL: 'not-a-url' },
    );

    expect(result.success).toBe(false);
    expect(result.results[0].success).toBe(false);
    expect(result.results[0].received).toBe('not-a-url');
  });

  it('correctly coerces "false" to false, not true', () => {
    const result = validateEnv(
      { DEBUG: z.boolean().default(false) },
      { DEBUG: 'false' },
    );

    expect(result.success).toBe(true);
    expect(result.values.DEBUG).toBe(false);
  });

  it('treats empty string as unset', () => {
    const result = validateEnv(
      { PORT: z.number().default(3000) },
      { PORT: '' },
    );

    expect(result.success).toBe(true);
    expect(result.values.PORT).toBe(3000);
    expect(result.results[0].isDefault).toBe(true);
  });
});
