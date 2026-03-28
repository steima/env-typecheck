import { z } from 'zod';

export type EnvSchema = Record<string, z.ZodType>;

export type InferEnv<T extends EnvSchema> = {
  readonly [K in keyof T]: z.output<T[K]>;
};

export type OnErrorHandler = (errors: EnvValidationError[]) => void;

export interface DefineEnvOptions {
  source?: Record<string, string | undefined>;
  onError?: 'throw' | 'exit' | OnErrorHandler;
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
