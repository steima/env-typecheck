import * as fs from 'node:fs';
import * as path from 'node:path';

interface SchemaEntry {
  key: string;
  required: boolean;
  type: string;
  defaultValue?: string;
  description?: string;
}

export function generate(inputPath: string, outputPath: string): void {
  const absoluteInput = path.resolve(inputPath);
  if (!fs.existsSync(absoluteInput)) {
    console.error(`Error: File not found: ${absoluteInput}`);
    process.exit(1);
  }

  const source = fs.readFileSync(absoluteInput, 'utf-8');
  const entries = parseSchema(source);

  if (entries.length === 0) {
    console.error('Error: No schema entries found in the input file.');
    console.error('Make sure the file contains a defineEnv({ ... }) call.');
    process.exit(1);
  }

  const lines = entries.map((entry) => {
    const parts: string[] = [];
    parts.push(entry.required ? 'Required' : 'Optional');
    parts.push(entry.type);
    if (entry.defaultValue !== undefined) {
      parts.push(`(default: ${entry.defaultValue})`);
    }
    if (entry.description) {
      parts.push(entry.description);
    }

    const value = entry.defaultValue ?? '';
    const comment = parts.join(', ');
    return `${entry.key}=${value}${comment ? `        # ${comment}` : ''}`;
  });

  const output = lines.join('\n') + '\n';
  const absoluteOutput = path.resolve(outputPath);
  fs.writeFileSync(absoluteOutput, output, 'utf-8');
  console.log(`Generated ${absoluteOutput}`);
}

function parseSchema(source: string): SchemaEntry[] {
  const entries: SchemaEntry[] = [];

  // Match defineEnv({ ... }) block
  const defineEnvMatch = source.match(/defineEnv\s*\(\s*\{([\s\S]*?)\}\s*[,)]/);
  if (!defineEnvMatch) return entries;

  const block = defineEnvMatch[1];

  // Match each key: z.xxx() line
  const linePattern = /(\w+)\s*:\s*z\.(\w+)\(([^)]*)\)([\s\S]*?)(?:,\s*$|,?\s*(?=\w+\s*:|$))/gm;
  let match: RegExpExecArray | null;

  while ((match = linePattern.exec(block)) !== null) {
    const key = match[1];
    const baseType = match[2];
    const chain = match[4] || '';
    const fullChain = `z.${baseType}(${match[3]})${chain}`;

    const entry: SchemaEntry = {
      key,
      required: true,
      type: baseType,
    };

    // Check for .optional()
    if (fullChain.includes('.optional()')) {
      entry.required = false;
    }

    // Check for .default(...)
    const defaultMatch = fullChain.match(/\.default\(([^)]+)\)/);
    if (defaultMatch) {
      entry.required = false;
      entry.defaultValue = defaultMatch[1].trim();
    }

    // Extract enum values
    if (baseType === 'enum') {
      const enumMatch = match[3].match(/\[([^\]]+)\]/);
      if (enumMatch) {
        entry.description = `enum: ${enumMatch[1].replace(/'/g, '').replace(/"/g, '').replace(/,\s*/g, ' | ')}`;
      }
    }

    // Extract min constraint
    const minMatch = fullChain.match(/\.min\((\d+)\)/);
    if (minMatch) {
      entry.description = `min: ${minMatch[1]}`;
    }

    // Extract url constraint
    if (fullChain.includes('.url()')) {
      entry.type = 'url';
    }

    entries.push(entry);
  }

  return entries;
}
