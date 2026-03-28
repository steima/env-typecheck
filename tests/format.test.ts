import { describe, it, expect } from 'vitest';
import { formatResults } from '../src/format.js';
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
});
