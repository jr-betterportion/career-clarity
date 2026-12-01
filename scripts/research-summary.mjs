// Reads saved research session files and writes two CSV files beside them.
// Usage: node scripts/research-summary.mjs [folder] [--force]   (default: ~/career-clarity-research/)
// It will not write inside a git working tree, where testers' words could be committed, unless --force is given.
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const args = process.argv.slice(2);
const folder = args.find((arg) => arg !== '--force') ?? join(homedir(), 'career-clarity-research');
const inGitTree = (dir) => existsSync(join(dir, '.git')) || (dirname(dir) !== dir && inGitTree(dirname(dir)));
const FEEDBACK = ['realStory', 'realStoryWhy', 'wrongStory', 'wrongStoryWhy', 'noticed', 'noticedWhat', 'confusing', 'again', 'againWhy', 'missing', 'jobRole', 'jobStory', 'counselor'];

/** Quoted, and a leading = + - @ tab or return is defused so a spreadsheet never runs a cell as a formula. */
const cell = (value) => {
  const text = String(value ?? '');
  return `"${(/^\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};
// The byte-order mark lets Excel read accented letters correctly.
const csv = (rows) => `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;

let names;
try {
  names = readdirSync(folder).filter((name) => name.endsWith('.json')).sort();
} catch {
  console.error(`No folder "${folder}". Make it and move the session files into it.`);
  process.exit(1);
}

if (!args.includes('--force') && inGitTree(realpathSync(folder))) {
  console.error(`"${folder}" is inside a git working tree. Move the session files outside it, or add --force.`);
  process.exit(1);
}

// One session per code: the highest save number wins. Older files may hold things the person later left out.
const saves = new Map();
for (const name of names) {
  try {
    const data = JSON.parse(readFileSync(join(folder, name), 'utf8'));
    const valid = data?.file === 'career-clarity-research' && typeof data.code === 'string' && Array.isArray(data.events) && data.events.every((event) => event && typeof event === 'object');
    if (!valid) throw new Error('not a complete session file');
    saves.set(data.code, [...(saves.get(data.code) ?? []), { name, data }]);
  } catch (error) {
    console.error(`Skipped ${name}: ${error.message}`);
  }
}
const newestFirst = (a, b) => (Number(b.data.saveNumber) || 0) - (Number(a.data.saveNumber) || 0) || String(b.data.savedAt).localeCompare(String(a.data.savedAt));
const all = [...saves.entries()].map(([code, files]) => {
  const [newest, ...older] = files.sort(newestFirst);
  if (older.length) console.error(`Warning: ${code} has older saved files. Using ${newest.name}. Delete: ${older.map((file) => file.name).join(', ')}`);
  return newest.data;
});
all.sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt)));

const feedback = [['code', 'participantType', 'savedAt', 'contentVersion', 'build', 'activeMinutes', 'storiesOpened', 'startedWithEarlierAnswers', 'namedNextStep', 'nextSteps', 'dislikesTicked', ...FEEDBACK]];
const stories = [['code', 'participantType', 'contentVersion', 'build', 'at', 'type', 'storyId', 'item', 'value', 'previous', 'reason', 'seconds']];
for (const s of all) {
  const seconds = s.events.reduce((sum, event) => sum + (Number(event.seconds) || 0), 0);
  const opened = new Set(s.events.filter((event) => event.type === 'screen' && event.storyId).map((event) => event.storyId));
  // "What will you do?" answers, in the person's words.
  const steps = (Array.isArray(s.answers?.experiments) ? s.answers.experiments : []).map((step) => String(step?.description ?? '').trim()).filter(Boolean);
  const ticked = Array.isArray(s.answers?.dislikes?.ticked) ? s.answers.dislikes.ticked : [];
  feedback.push([s.code, s.participantType, s.savedAt, s.app?.contentVersion, s.app?.build, (seconds / 60).toFixed(1), opened.size, s.consent?.startedWithEarlierAnswers, steps.length ? 'yes' : 'no', steps.join(' | '), ticked.join(' | '), ...FEEDBACK.map((key) => s.feedback?.[key])]);
  for (const event of s.events) {
    if (event.storyId) stories.push([s.code, s.participantType, s.app?.contentVersion, s.app?.build, event.at, event.type, event.storyId, event.item, event.value, event.previous, event.reason, event.seconds]);
  }
}

writeFileSync(join(folder, 'feedback.csv'), csv(feedback));
writeFileSync(join(folder, 'stories.csv'), csv(stories));
console.log(`${all.length} session(s): wrote ${join(folder, 'feedback.csv')} and ${join(folder, 'stories.csv')}`);
