import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { coerceValue, unwrapSchema, hasDefault, isOptional } from '../src/coerce.js';

describe('coerceValue', () => {
  describe('boolean coercion', () => {
    const schema = z.boolean();

    it.each([
      ['true', true],
      ['false', false],
      ['1', true],
      ['0', false],
      ['TRUE', true],
      ['FALSE', false],
    ])('coerces "%s" to %s', (input, expected) => {
      expect(coerceValue(input, schema)).toBe(expected);
    });

    it('returns undefined for empty string', () => {
      expect(coerceValue('', schema)).toBeUndefined();
    });

    it('returns undefined for undefined', () => {
      expect(coerceValue(undefined, schema)).toBeUndefined();
    });

    it('passes through invalid values for Zod to reject', () => {
      expect(coerceValue('maybe', schema)).toBe('maybe');
    });
  });

  describe('boolean coercion with wrappers', () => {
    it('works with z.boolean().default(false)', () => {
      const schema = z.boolean().default(false);
      expect(coerceValue('true', schema)).toBe(true);
      expect(coerceValue('false', schema)).toBe(false);
    });

    it('works with z.boolean().optional()', () => {
      const schema = z.boolean().optional();
      expect(coerceValue('true', schema)).toBe(true);
      expect(coerceValue('false', schema)).toBe(false);
    });
  });

  describe('number coercion', () => {
    const schema = z.number();

    it('coerces integer strings', () => {
      expect(coerceValue('3000', schema)).toBe(3000);
    });

    it('coerces float strings', () => {
      expect(coerceValue('3.14', schema)).toBe(3.14);
    });

    it('returns undefined for empty string', () => {
      expect(coerceValue('', schema)).toBeUndefined();
    });

    it('passes through non-numeric strings for Zod to reject', () => {
      expect(coerceValue('abc', schema)).toBe('abc');
    });

    it('works with z.number().default(3000)', () => {
      const schema = z.number().default(3000);
      expect(coerceValue('8080', schema)).toBe(8080);
    });
  });

  describe('string passthrough', () => {
    const schema = z.string();

    it('passes strings through unchanged', () => {
      expect(coerceValue('hello', schema)).toBe('hello');
    });

    it('returns undefined for empty string', () => {
      expect(coerceValue('', schema)).toBeUndefined();
    });

    it('returns undefined for undefined', () => {
      expect(coerceValue(undefined, schema)).toBeUndefined();
    });
  });

  describe('enum passthrough', () => {
    const schema = z.enum(['development', 'staging', 'production']);

    it('passes enum values through', () => {
      expect(coerceValue('production', schema)).toBe('production');
    });
  });
});

describe('unwrapSchema', () => {
  it('unwraps ZodDefault', () => {
    const inner = unwrapSchema(z.number().default(3000));
    expect(inner).toBeInstanceOf(z.ZodNumber);
  });

  it('unwraps ZodOptional', () => {
    const inner = unwrapSchema(z.string().optional());
    expect(inner).toBeInstanceOf(z.ZodString);
  });

  it('unwraps nested wrappers', () => {
    const inner = unwrapSchema(z.boolean().optional().default(false));
    expect(inner).toBeInstanceOf(z.ZodBoolean);
  });
});

describe('hasDefault', () => {
  it('returns true for schema with default', () => {
    expect(hasDefault(z.number().default(3000))).toBe(true);
  });

  it('returns false for schema without default', () => {
    expect(hasDefault(z.string())).toBe(false);
  });
});

describe('isOptional', () => {
  it('returns true for optional schema', () => {
    expect(isOptional(z.string().optional())).toBe(true);
  });

  it('returns true for schema with default', () => {
    expect(isOptional(z.number().default(3000))).toBe(true);
  });

  it('returns false for required schema', () => {
    expect(isOptional(z.string())).toBe(false);
  });
});
