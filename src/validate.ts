import { z } from 'zod';
import type { EnvSchema, EnvValidationResult } from './types.js';
import { coerceValue, hasDefault, isOptional, getDefault } from './coerce.js';

export interface ValidationOutput {
  success: boolean;
  values: Record<string, unknown>;
  results: EnvValidationResult[];
}

export function validateEnv(
  schema: EnvSchema,
  source: Record<string, string | undefined> = process.env,
): ValidationOutput {
  const values: Record<string, unknown> = {};
  const results: EnvValidationResult[] = [];
  let allSuccess = true;

  for (const [key, zodSchema] of Object.entries(schema)) {
    const raw = source[key];
    const coerced = coerceValue(raw, zodSchema);

    const parseResult = coerced === undefined
      ? zodSchema.safeParse(undefined)
      : zodSchema.safeParse(coerced);

    if (parseResult.success) {
      const value = parseResult.data;
      const usedDefault = coerced === undefined && hasDefault(zodSchema);
      const notSet = coerced === undefined && isOptional(zodSchema) && !hasDefault(zodSchema);

      values[key] = value;
      results.push({
        key,
        success: true,
        value,
        isDefault: usedDefault,
        isOptional: isOptional(zodSchema),
      });
    } else {
      allSuccess = false;
      const issue = parseResult.error.issues[0];
      const isNotSet = raw === undefined || raw === '';

      results.push({
        key,
        success: false,
        isDefault: false,
        isOptional: false,
        error: isNotSet ? 'Required' : issue.message,
        received: isNotSet ? undefined : raw,
      });
    }
  }

  return { success: allSuccess, values, results };
}
