// npm run validate:content
// Checks the four data files with the same code the app and the unit tests use (src/content/checks.ts).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkContent } from '../src/content/checks';

const read = (name: string): unknown => {
  const path = fileURLToPath(new URL(`../data/${name}`, import.meta.url));
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    console.error(`Cannot read data/${name}: ${(error as Error).message}`);
    process.exit(1);
  }
};

const { errors, counts } = checkContent(read('seed_content.json'), read('rev4_content.json'), read('onet_task_mix.json'), read('bls_outlook.json'));

if (Object.keys(counts).length) {
  console.log('Counts from the data files:');
  for (const [name, value] of Object.entries(counts)) console.log(`  ${name}: ${value}`);
}
if (errors.length) {
  console.error(`\nContent validation FAILED with ${errors.length} problem(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log('\nContent validation passed. A valid URL format is not proof that a source is available or accurate.');
