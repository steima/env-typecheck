import { z } from 'zod';

export type EnvSchema = Record<string, z.ZodType>;

export type InferEnv<T extends EnvSchema> = {
  readonly [K in keyof T]: z.output<T[K]>;
};

export type OnErrorHandler = (errors: EnvValidationError[]) => void;

/**
 * Controls masking of secret-looking values in the failure report.
 * - `true` (default): mask values whose key looks like a secret
 *   (e.g. matches `*_SECRET`, `*_TOKEN`, `*_KEY`, `*_PASSWORD`, …).
 * - `false`: never mask (echo all values in full — not recommended for
 *   services with retained logs).
 * - `(key) => boolean`: custom predicate deciding which keys to mask.
 */
export type MaskSecrets = boolean | ((key: string) => boolean);

export interface DefineEnvOptions {
  source?: Record<string, string | undefined>;
  onError?: 'throw' | 'exit' | OnErrorHandler;
  maskSecrets?: MaskSecrets;
}

export interface EnvValidationError {
  key: string;
  message: string;
  received?: string;
}

export interface EnvValidationResult {
  key: string;
  success: boolean;
  value?: unknown;
  isDefault: boolean;
  isOptional: boolean;
  error?: string;
  received?: string;
}
