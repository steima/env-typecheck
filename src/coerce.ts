import { z } from 'zod';

const TRUE_VALUES = new Set(['true', '1']);
const FALSE_VALUES = new Set(['false', '0']);

export function unwrapSchema(schema: z.ZodType): z.ZodType {
  if (schema instanceof z.ZodDefault) return unwrapSchema(schema._def.innerType);
  if (schema instanceof z.ZodOptional) return unwrapSchema(schema._def.innerType);
  if (schema instanceof z.ZodNullable) return unwrapSchema(schema._def.innerType);
  return schema;
}

export function coerceValue(
  value: string | undefined,
  schema: z.ZodType,
): unknown {
  if (value === undefined || value === '') return undefined;

  const inner = unwrapSchema(schema);

  if (inner instanceof z.ZodBoolean) {
    const lower = value.toLowerCase();
    if (TRUE_VALUES.has(lower)) return true;
    if (FALSE_VALUES.has(lower)) return false;
    return value; // let Zod reject it
  }

  if (inner instanceof z.ZodNumber) {
    const num = Number(value);
    if (!Number.isNaN(num)) return num;
    return value; // let Zod reject it
  }

  return value;
}

export function hasDefault(schema: z.ZodType): boolean {
  if (schema instanceof z.ZodDefault) return true;
  if (schema instanceof z.ZodOptional) return hasDefault(schema._def.innerType);
  if (schema instanceof z.ZodNullable) return hasDefault(schema._def.innerType);
  return false;
}

export function isOptional(schema: z.ZodType): boolean {
  if (schema instanceof z.ZodOptional) return true;
  if (schema instanceof z.ZodDefault) return true;
  if (schema instanceof z.ZodNullable) return isOptional(schema._def.innerType);
  return false;
}

export function getDefault(schema: z.ZodType): unknown {
  if (schema instanceof z.ZodDefault) return schema._def.defaultValue();
  if (schema instanceof z.ZodOptional) return getDefault(schema._def.innerType);
  if (schema instanceof z.ZodNullable) return getDefault(schema._def.innerType);
  return undefined;
}
