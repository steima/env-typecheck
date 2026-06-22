import type { EnvSchema, InferEnv, DefineEnvOptions } from './types.js';
import { validateEnv } from './validate.js';
import { formatResults } from './format.js';

export type { EnvSchema, InferEnv, DefineEnvOptions, MaskSecrets } from './types.js';
export { isSecretKey } from './format.js';

export function defineEnv<T extends EnvSchema>(
  schema: T,
  options?: DefineEnvOptions,
): InferEnv<T> {
  const source = options?.source ?? process.env;
  const onError = options?.onError ?? 'throw';

  const { success, values, results } = validateEnv(schema, source);

  if (!success) {
    const message = formatResults(results, { maskSecrets: options?.maskSecrets });

    if (typeof onError === 'function') {
      const errors = results
        .filter((r) => !r.success)
        .map((r) => ({ key: r.key, message: r.error!, received: r.received }));
      onError(errors);
    } else if (onError === 'exit') {
      console.error(message);
      process.exit(1);
    } else {
      throw new Error(message);
    }
  }

  return Object.freeze(values) as InferEnv<T>;
}
