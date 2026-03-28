import type { EnvValidationResult } from './types.js';

export function formatResults(results: EnvValidationResult[]): string {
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
        lines.push(line(`${' '.repeat(maxKeyLen)}     Received: "${r.received}"`));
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
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ ${formatValue(r.value)} (default)`));
      } else if (r.isOptional && r.value === undefined) {
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ (not set, optional)`));
      } else {
        lines.push(line(`${pad(r.key, maxKeyLen)}   ✓ ${formatValue(r.value)}`));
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

function formatValue(value: unknown): string {
  if (typeof value === 'string') return `"${value}"`;
  return String(value);
}
