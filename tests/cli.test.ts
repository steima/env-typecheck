import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { execSync } from 'node:child_process';

describe('CLI generate', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-typecheck-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true });
  });

  it('generates .env.example from a schema file', () => {
    const inputFile = path.join(tmpDir, 'env.ts');
    fs.writeFileSync(
      inputFile,
      `
import { defineEnv } from 'env-typecheck';
import { z } from 'zod';

export const env = defineEnv({
  DATABASE_URL: z.string().url(),
  PORT: z.number().default(3000),
  DEBUG: z.boolean().default(false),
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  API_KEY: z.string().min(1),
  RETRY_DELAY: z.number().optional(),
});
`,
    );

    const outputFile = path.join(tmpDir, '.env.example');
    const cliPath = path.resolve('src/cli/index.ts');

    execSync(`npx tsx ${cliPath} generate --input ${inputFile} --output ${outputFile}`, {
      cwd: path.resolve('.'),
    });

    const output = fs.readFileSync(outputFile, 'utf-8');
    expect(output).toContain('DATABASE_URL=');
    expect(output).toContain('PORT=3000');
    expect(output).toContain('DEBUG=false');
    expect(output).toContain('NODE_ENV=');
    expect(output).toContain('API_KEY=');
    expect(output).toContain('RETRY_DELAY=');
    expect(output).toContain('Required');
    expect(output).toContain('Optional');
  });
});
