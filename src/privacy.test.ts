import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('.', import.meta.url));
const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'testing' ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });

describe('no network, analytics or logging of private data in the core (D09, F12)', () => {
  it('uses no network or beacon API and never logs', () => {
    const files = sources(root);
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|console\.(log|info|warn|error|debug)|document\.cookie|sessionStorage/);
    }
  });

  it('touches only the two owned storage keys', () => {
    const literals = sources(root).flatMap((file) => readFileSync(file, 'utf8').match(/['"`]careerClarity:[^'"`]*['"`]/g) ?? []);
    expect([...new Set(literals.map((literal) => literal.slice(1, -1)))].sort()).toEqual(['careerClarity:recovery:v1', 'careerClarity:state:v1']);
  });
});
