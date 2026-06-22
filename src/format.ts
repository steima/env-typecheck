import type { EnvValidationResult, MaskSecrets } from './types.js';

export interface FormatOptions {
  maskSecrets?: MaskSecrets;
}

// Underscore-delimited segments that strongly indicate a secret value.
// Matched case-insensitively against keys like API_KEY, SLACK_TOKEN,
// JWT_SECRET, DB_PASSWORD, SIGNING_KEY, etc.
const SECRET_SEGMENTS = [
  'SECRET',
  'SECRETS',
  'TOKEN',
  'TOKENS',
  'KEY',
  'KEYS',
  'PASSWORD',
  'PASSWD',
  'PWD',
  'PASSPHRASE',
  'CREDENTIAL',
  'CREDENTIALS',
  'PRIVATE',
  'AUTH',
  'SIGNATURE',
  'SIGNING',
  'SALT',
  'DSN',
];

const SECRET_KEY_REGEX = new RegExp(
  `(?:^|_)(?:${SECRET_SEGMENTS.join('|')})(?:$|_)`,
  'i',
);

/**
 * Heuristic: does this environment variable name look like it holds a secret?
 * Matches keys with a `SECRET`/`TOKEN`/`KEY`/`PASSWORD`/… segment.
 */
export function isSecretKey(key: string): boolean {
  return SECRET_KEY_REGEX.test(key);
}

/**
 * Mask a (string) secret value, revealing only its length so a misconfigured
 * (e.g. empty or truncated) secret is still debuggable without leaking content.
 */
export function maskValue(value: string): string {
  const len = value.length;
  const stars = '*'.repeat(Math.min(len, 8));
  return `${stars} (masked, ${len} char${len === 1 ? '' : 's'})`;
}

function resolveMask(option: MaskSecrets | undefined): (key: string) => boolean {
  if (option === false) return () => false;
  if (typeof option === 'function') return option;
  return isSecretKey;
}

export function formatResults(
  results: EnvValidationResult[],
  options: FormatOptions = {},
): string {
  const shouldMask = resolveMask(options.maskSecrets);
  const errors = results.filter((r) => !r.success);
  const lines: string[] = [];

  const pad = (s: string, len: number) => s + ' '.repeat(Math.max(0, len - s.length));
  const maxKeyLen = Math.max(...results.map((r) => r.key.length));
  const contentWidth = Math.max(
    50,
    maxKeyLen + 30,
  );

  const top    = `╔${'═'.repeat(contentWidth)}╗`;
  const bottom = `╚${'═'.repeat(contentWidth)}╝`;
  const sep    = `╠${'═'.repeat(contentWidth)}╣`;
  const blank  = `║${' '.repeat(contentWidth)}║`;
  const line   = (s: string) => `║  ${pad(s, contentWidth - 4)}  ║`;

  lines.push(top);
  lines.push(line(`❌ Environment validation failed (${errors.length} error${errors.length === 1 ? '' : 's'})`));
  lines.push(sep);
  lines.push(blank);

  // Show errors first
  for (const r of results) {
    if (!r.success) {
      lines.push(line(`${pad(r.key, maxKeyLen)}   ✗ ${r.error}`));
      if (r.received !== undefined) {
        const received = shouldMask(r.key) ? maskValue(r.received) : `"${r.received}"`;
        lines.push(line(`${' '.repeat(maxKeyLen)}     Received: ${received}`));
      } else {
        lines.push(line(`${' '.repeat(maxKeyLen)}     Variable is not set`));
      }
      lines.push(blank);
    }
  }

  // Show successes
  for (const r of results) {
    if (r.success) {
      if (r.isDefault) {
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ ${displayValue(r.value, r.key, shouldMask)} (default)`));
      } else if (r.isOptional && r.value === undefined) {
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ (not set, optional)`));
      } else {
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ ${displayValue(r.value, r.key, shouldMask)}`));
      }
    }
  }

  lines.push(blank);

  // Missing variables hint
  const missing = errors.map((r) => r.key);
  if (missing.length > 0) {
    lines.push(line(`💡 Missing variables for .env:`));
    for (const key of missing) {
      lines.push(line(`${key}=`));
    }
  }

  lines.push(bottom);

  return lines.join('\n');
}

function displayValue(
  value: unknown,
  key: string,
  shouldMask: (key: string) => boolean,
): string {
  if (typeof value === 'string' && shouldMask(key)) {
    return maskValue(value);
  }
  return formatValue(value);
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') return `"${value}"`;
  return String(value);
}
