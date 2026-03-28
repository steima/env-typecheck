import { generate } from './generate.js';

function main(): void {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h') {
    printUsage();
    process.exit(0);
  }

  if (command === 'generate') {
    const input = getFlag(args, '--input') || getFlag(args, '-i');
    const output = getFlag(args, '--output') || getFlag(args, '-o') || '.env.example';

    if (!input) {
      console.error('Error: --input is required');
      console.error('Usage: env-typecheck generate --input ./src/env.ts [--output .env.example]');
      process.exit(1);
    }

    generate(input, output);
  } else {
    console.error(`Unknown command: ${command}`);
    printUsage();
    process.exit(1);
  }
}

function getFlag(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1 || index + 1 >= args.length) return undefined;
  return args[index + 1];
}

function printUsage(): void {
  console.log(`
env-typecheck - Type-safe environment variable validation with Zod

Usage:
  env-typecheck generate --input <file> [--output <file>]

Commands:
  generate    Generate a .env.example file from your schema

Options:
  --input, -i     Path to your env schema file (required)
  --output, -o    Output path (default: .env.example)
  --help, -h      Show this help message
`.trim());
}

main();
