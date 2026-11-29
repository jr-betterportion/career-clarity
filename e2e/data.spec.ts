import { readFileSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { buildRichProfile, choose, download, expect, go, KEY, mainText, rawSaved, RECOVERY_KEY, rev4, saved, test } from './support';

const ownedKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('careerClarity')));
/** Everything in a saved document except the two fields every write advances. */
const content = ({ revision: _revision, updatedAt: _updatedAt, ...rest }: Record<string, unknown>) => rest;

test('D02 D04 D07: a real backup file restores every field after a delete; the readable export is real; delete removes only this app\'s keys', async ({ page }) => {
  await buildRichProfile(page);
  await page.evaluate(() => localStorage.setItem('someOtherApp:key', 'keep me'));
  await go(page, '/settings');
  const before = await saved(page);

  // D02: the downloaded file is the saved document, field for field.
  const backupFile = await download(page, page.getByRole('button', { name: 'Download a backup' }));
  expect(backupFile.name).toMatch(/^career-clarity-backup-\d{4}-\d\d-\d\d\.json$/);
  const backup = JSON.parse(backupFile.text);
  expect(backup).toEqual(before);
  expect(backup).toMatchObject({ app: 'career-clarity', schemaVersion: 1, contentVersion: rev4.contentVersion });
  // Every part of the profile is really in it.
  expect(backup.signals.length).toBeGreaterThanOrEqual(8);
  expect(backup.priorities).toEqual(['investigate', 'create']);
  expect(backup.batches).toHaveLength(1);
  expect(backup.comparison).toEqual(['quality_engineer_a', 'bookkeeping_a']);
  expect(backup.dislikes).toMatchObject({ ticked: ['phone_time', 'sitting', 'micromanaged'], own: [{ text: 'Meetings with no agenda' }] });
  expect(backup.workplaceReactions.pm_quality_engineer_a).toMatchObject({ answer: 'draining', note: 'Reminds me of my second mission year.' });
  expect(backup.workplaceReactions.sc_someone_makes_time.answer).toBe('energizing');
  expect(backup.assessmentContext.workingGenius).toMatchObject({ geniuses: ['wonder'], frustrations: ['tenacity'], useInAdvice: true });
  expect(backup.assessmentContext.myersBriggs).toMatchObject({ typeCode: 'INFJ', useInAdvice: false });
  expect(backup.directions).toEqual(['quality_engineer', 'k12_teacher']);
  expect(backup.experiments.map((r: { experimentId: string; status: string }) => [r.experimentId, r.status])).toEqual([['taster_bookkeeping', 'tried'], ['worker_conversation', 'planned']]);
  expect(backup.notes.general).toBe('Talk to Dana about her first year.');
  expect(backup.practicalNotes.pay).toBe('At least 45,000 a year');
  expect(backup.faithNote).toBe('Work that leaves room for people.');
  expect(JSON.stringify(backup)).not.toMatch(/narrative|hook|"stories"/); // the catalog is not copied into the person's data

  // D04: the readable export says what was actually said, what is unknown, the real task materials and true statuses.
  const planFile = await download(page, page.getByRole('button', { name: 'Download as a text file' }));
  expect(planFile.name).toMatch(/^career-clarity-plan-\d{4}-\d\d-\d\d\.txt$/);
  const plan = planFile.text;
  // Plain text: headings are plain lines, and there is no Markdown syntax for a text editor to show as clutter.
  expect(plan).toMatch(/^YOUR PERSONAL REFLECTION$/m);
  expect(plan).toMatch(/^YOUR CAREER CLARITY PLAN$/m);
  expect(plan).toMatch(/^IN SHORT$/m); // the overview comes first
  expect(plan).not.toMatch(/^#|\*\*|^---$/m);
  expect(plan).toContain('You said Yes to "Investigating problems" in general. You put it first among what matters to you.');
  expect(plan).toContain('You ticked these as things that drained you in past work: "Cold calling or lots of phone time", "Sitting at a desk all day" and "Being micromanaged".');
  expect(plan).toContain('In your own words: "Meetings with no agenda"');
  expect(plan).toMatch(/Still (unknown|unclear)/);
  expect(plan).toContain('Directions you chose: Quality engineer, K-12 teacher.');
  expect(plan).toMatch(/^Find a mismatch in fictional records \(Bookkeeping and accounting clerk\)$/m);
  expect(plan).toContain('- Status: Tried (self-reported)');
  expect(plan).toMatch(/1\. Which record needs checking\?\n\s+Your answer: Record B, the payment is lower\./);
  expect(plan).toMatch(/2\. Write a precise question about the difference\.\n\s+Your answer: not written yet/);
  for (const figure of ['120', '85', '58', '45']) expect(plan).toContain(figure); // the invoices the task supplied
  expect(plan).toContain('Example approach (you opened this; looking is not the same as completing): Record B differs by 27.');
  expect(plan).toContain('Your takeaway: I liked finding the mismatch.');
  expect(plan).toMatch(/^Plan a conversation with someone doing the work \(Quality engineer\)$/m);
  expect(plan).toContain('- Status: Planned, not started');
  expect(plan).toContain("- Who you plan to contact: Sam's aunt, who works in a plant");
  expect(plan).toContain('- Pay: At least 45,000 a year');
  expect(plan).toContain('Working Genius');
  expect(plan).not.toContain('INFJ'); // saved but left out of the reflection
  expect(plan).toContain('O*NET 31.0 Database');
  expect(plan).not.toMatch(/\bTODO\b|lorem ipsum|placeholder|\bundefined\b|\[object Object\]|\{\{|\bNaN\b/);

  // D07: Cancel is a no-op; Delete removes this app's keys and nothing else, and it stays gone after a reload.
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  expect(await saved(page)).toEqual(before);
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('Everything was deleted from this browser.')).toBeVisible();
  expect(await ownedKeys(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('someOtherApp:key'))).toBe('keep me');
  await expect(page.getByText('There is nothing to delete.')).toBeVisible();
  await page.reload();
  expect(await ownedKeys(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('someOtherApp:key'))).toBe('keep me');
  await go(page, '/reflection');
  const empty = await mainText(page);
  expect(empty).toContain('There is not enough to go on yet.');
  expect(empty).not.toMatch(/You said Yes|Working Genius|quality engineer as a direction|Meetings with no agenda|45,000/);
  await go(page, '/');
  await expect(page.getByRole('button', { name: 'Start a short set of three' })).toBeVisible(); // a first visit again
  await go(page, '/clues');
  await expect(page.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible();

  // D02 D03: importing asks first; Cancel changes nothing; Replace restores the file, field for field.
  await go(page, '/settings');
  const file = page.getByLabel('Backup file');
  await file.setInputFiles(backupFile.path);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Replace what is on this browser?' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expect(dialog).toContainText('Nothing saved.'); // what is here now
  await expect(dialog).toContainText('2 results you entered'); // what the file holds
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  expect(await ownedKeys(page)).toEqual([]);
  await file.setInputFiles(backupFile.path);
  await dialog.getByRole('button', { name: 'Replace with this file' }).click();
  await expect(page.getByText('Import complete')).toBeVisible();
  const restored = await saved(page);
  expect(Object.keys(restored).sort()).toEqual(Object.keys(backup).sort());
  for (const key of Object.keys(content(backup))) expect(restored[key], key).toEqual(backup[key]);
  expect(content(restored)).toEqual(content(backup));
  expect(restored.revision).toBeGreaterThan(backup.revision);

  // ...and the restored state is what the screens show after a reload.
  await page.reload();
  await go(page, '/');
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toBeVisible();
  await go(page, '/taster/taster_bookkeeping/bookkeeping');
  await expect(page.getByLabel('Which record needs checking?')).toHaveValue('Record B, the payment is lower.');
  await go(page, '/reflection');
  await expect(page.locator('main')).toContainText('You chose quality engineer as a direction to explore.');
  await expect(page.getByLabel('A private note')).toHaveValue('Work that leaves room for people.');
  const again = (await download(page, page.getByRole('button', { name: 'Download as a text file' }).first())).text;
  const stamp = (text: string) => text.replace(/^.*(Written|Exported|As of|Downloaded|Generated).*$/gim, '');
  expect(stamp(again)).toBe(stamp(plan)); // the same plan comes out of the restored data
  expect(await page.evaluate(() => localStorage.getItem('someOtherApp:key'))).toBe('keep me');
});

test('D03: invalid JSON, a wrong shape, an unsupported version, an oversized file and a canceled replacement all leave the saved data untouched', async ({ page }, testInfo) => {
  await go(page, '/questions?step=activities&n=1');
  await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  await go(page, '/questions?step=dislikes');
  await page.getByLabel('Being micromanaged', { exact: true }).check();
  await go(page, '/settings');
  const good = await rawSaved(page);
  const document = JSON.parse(good!);
  const other = { ...document, signals: [], dislikes: { ticked: ['sitting'], own: [] }, revision: 99 };

  const bad: Record<string, [string, string]> = {
    'invalid.json': ['{not json', 'That file is not a Career Clarity backup.'],
    'not-ours.json': [JSON.stringify({ hello: 'world' }), 'That file is not a Career Clarity backup.'],
    'wrong-shape.json': [JSON.stringify({ ...document, signals: 'nope' }), 'Part of that backup cannot be read by this version of Career Clarity.'],
    'bad-answer.json': [JSON.stringify({ ...document, signals: [{ ...document.signals[0], answer: 'definitely' }] }), 'Part of that backup cannot be read'],
    'version.json': [JSON.stringify({ ...document, schemaVersion: 2 }), 'That backup uses format version 2'],
    'big.json': [JSON.stringify({ ...document, pad: 'a'.repeat(2_100_000) }), 'That file is too large to be a Career Clarity backup'],
    'empty.json': ['', 'That file is not a Career Clarity backup.'],
  };
  const file = page.getByLabel('Backup file');
  for (const [name, [text, message]] of Object.entries(bad)) {
    const path = testInfo.outputPath(name);
    writeFileSync(path, text);
    await file.setInputFiles(path);
    await expect(page.getByText(message), name).toBeVisible();
    await expect(page.getByText('Your current answers are unchanged.'), name).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(file).toHaveAttribute('aria-invalid', 'true');
    expect(await rawSaved(page), name).toBe(good);
  }

  // A valid file, then Cancel (and Escape): nothing is replaced.
  const path = testInfo.outputPath('other.json');
  writeFileSync(path, JSON.stringify(other));
  await file.setInputFiles(path);
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Replace what is on this browser?' })).toBeVisible();
  await expect(page.getByText('That file is too large')).toHaveCount(0); // the earlier error is cleared
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  expect(await rawSaved(page)).toBe(good);
  await file.setInputFiles(path);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await rawSaved(page)).toBe(good);
  await page.reload();
  expect(await rawSaved(page)).toBe(good);
  await go(page, '/questions?step=dislikes');
  await expect(page.getByLabel('Being micromanaged', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Sitting at a desk all day', { exact: true })).not.toBeChecked();
});

test('D05: with storage blocked or full the app works in memory, says plainly that nothing is being saved, and the backup still downloads', async ({ freshContext, watch }) => {
  // Blocked: reading localStorage throws, as in some private windows.
  const blocked = await freshContext();
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  const page = await blocked.newPage();
  watch.page(page, 'blocked');
  await go(page, '/');
  await expect(page.getByText('Your answers are not being saved on this browser.')).toBeVisible();
  await expect(page.getByText('This browser is blocking storage for this site, which is common in private windows.')).toBeVisible();
  await expect(page.locator('.save-line')).toHaveText('Not being saved');
  await page.getByRole('button', { name: 'Start a short set of three' }).click();
  await expect(page.getByText('Story 1 of 3').first()).toBeVisible();
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  await expect(page.getByRole('heading', { name: 'What you have said so far' })).toBeVisible();
  await page.getByRole('button', { name: 'Read the next story' }).click();
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  await expect(page.getByText('Your answers are not being saved on this browser.')).toBeVisible(); // the notice stays on every page
  await page.getByRole('link', { name: 'Settings', exact: true }).click(); // in-app navigation keeps the in-memory state
  await expect(page.getByText('Right now your answers are not being saved on this browser. A backup file is the way to keep them.')).toBeVisible();
  const backup = JSON.parse((await download(page, page.locator('.status-notes').getByRole('button', { name: 'Download a backup' }))).text);
  expect(backup.signals).toMatchObject([{ featureId: 'investigate', scope: 'quality_engineer_a', answer: 'yes' }]);
  expect(backup.batches[0].storyIds).toHaveLength(3);
  const plan = (await download(page, page.getByRole('button', { name: 'Download as a text file' }))).text;
  expect(plan).toContain('You said Yes to "Look for a pattern in a recurring defect"'); // quoted as the story worded it

  // Full: reads work, writes fail.
  const full = await freshContext();
  await full.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  const second = await full.newPage();
  watch.page(second, 'quota');
  await go(second, '/questions?step=activities&n=1');
  await second.getByRole('radio', { name: 'Yes', exact: true }).check();
  await expect(second.getByText('Your answers are not being saved on this browser.')).toBeVisible();
  await expect(second.getByText('This browser has run out of storage space for this site.')).toBeVisible();
  await expect(second.getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  expect(await second.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull();
  const kept = JSON.parse((await download(second, second.locator('.status-notes').getByRole('button', { name: 'Download a backup' }))).text);
  expect(kept.signals).toMatchObject([{ featureId: 'investigate', scope: 'global', answer: 'yes' }]);
});

test('D06 D07: an unreadable saved value brings up recovery, is kept byte for byte and downloadable, and is only removed by a confirmed reset', async ({ page }) => {
  const corrupt = '{"app":"career-clarity","signals":[{"featureId":"investigate"}], broken';
  await go(page, '/');
  await page.evaluate(([key, value]) => {
    localStorage.setItem(key!, value!);
    localStorage.setItem('unrelated', 'keep me');
  }, [KEY, corrupt]);

  await go(page, '/library');
  await expect(page.getByRole('heading', { name: 'Your saved data could not be read' })).toBeVisible();
  await expect(page.getByText('The data saved on this browser could not be read. It has not been changed or deleted.')).toBeVisible();
  await expect(page.locator('article')).toHaveCount(0); // the route is not rendered over unreadable data
  await expect(page.locator('.save-line')).toHaveText('Saved data could not be read');
  expect(await rawSaved(page)).toBe(corrupt);
  expect(await page.evaluate((key) => localStorage.getItem(key), RECOVERY_KEY)).toBe(corrupt);

  const raw = await download(page, page.getByRole('button', { name: 'Download the raw data' }));
  expect(raw.name).toMatch(/^career-clarity-unreadable-data-\d{4}-\d\d-\d\d\.txt$/);
  expect(raw.text).toBe(corrupt);

  // Moving around and reloading never writes over it.
  for (const path of ['/', '/story/quality_engineer_a', '/settings', '/clues']) {
    await go(page, path);
    await expect(page.getByRole('heading', { name: 'Your saved data could not be read' })).toBeVisible();
    await expect(page.locator('main input, main select, main textarea')).toHaveCount(0);
  }
  await page.reload();
  expect(await rawSaved(page)).toBe(corrupt);

  // Reset needs a confirmation; Escape backs out and returns focus.
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Start again' })).toBeFocused();
  expect(await rawSaved(page)).toBe(corrupt);
  await page.getByRole('button', { name: 'Start again' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('heading', { name: 'Your saved data could not be read' })).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['unrelated']);
  await page.reload();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['unrelated']);

  // A well-formed document from a newer format is treated the same way: kept, not reinterpreted.
  const future = JSON.stringify({ app: 'career-clarity', schemaVersion: 2, contentVersion: 'x', revision: 1, updatedAt: '2027-01-01T00:00:00.000Z', answers: { investigate: 'yes' } });
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, future]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your saved data could not be read' })).toBeVisible();
  await expect(page.getByText('was written by a different version of Career Clarity')).toBeVisible();
  expect(await rawSaved(page)).toBe(future);
});

test('D08: with two tabs open, a newer version is never silently overwritten and a deletion is never undone by the other tab', async ({ page, context, watch }) => {
  const answer = async (target: Page, n: number, option: string) => {
    await go(target, `/questions?step=activities&n=${n}`);
    await target.getByRole('radio', { name: option, exact: true }).check();
  };
  await answer(page, 1, 'Yes');
  const other = await context.newPage();
  watch.page(other, 'second tab');
  await go(other, '/questions?step=activities&n=2');

  // The first tab moves ahead. The second tab notices and stops saving until the person decides.
  await answer(page, 3, 'No');
  const newer = await rawSaved(page);
  await expect(other.getByText('A newer version is open in another tab.')).toBeVisible();
  await expect(other.locator('.save-line')).toHaveText('Saving is paused');
  await other.getByRole('radio', { name: 'Yes', exact: true }).check(); // a change made in the stale tab
  await expect(other.getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  expect(await rawSaved(other)).toBe(newer); // ...is held in that tab, not written over the newer version
  const draft = JSON.parse((await download(other, other.getByRole('button', { name: 'Download this one' }))).text);
  expect(draft.signals.map((s: { featureId: string }) => s.featureId).sort()).toEqual(['investigate', 'organize']);

  // Loading the newer version shows the first tab's answers.
  await other.getByRole('button', { name: 'Load the newer version' }).click();
  await expect(other.getByText('A newer version is open in another tab.')).toHaveCount(0);
  await expect(other.locator('.save-line')).toHaveText('Saved on this browser');
  expect(await rawSaved(other)).toBe(newer);
  await go(other, '/questions?step=activities&n=3');
  await expect(other.getByRole('radio', { name: 'No', exact: true })).toBeChecked();

  // "Keep this tab's version" is an explicit choice, and only then does the stale tab write.
  await answer(page, 4, 'Yes');
  await expect(other.getByText('A newer version is open in another tab.')).toBeVisible();
  await other.getByRole('radio', { name: 'Not sure', exact: true }).check();
  const beforeKeep = await rawSaved(page);
  expect(JSON.parse(beforeKeep!).signals.find((s: { featureId: string }) => s.featureId === 'explain').answer).toBe('no');
  await other.getByRole('button', { name: "Keep this tab's version" }).click();
  const kept = await saved(other);
  expect(kept.signals.find((s: { featureId: string }) => s.featureId === 'explain').answer).toBe('not_sure');
  expect(kept.revision).toBeGreaterThan(JSON.parse(beforeKeep!).revision);
  await expect(page.getByText('A newer version is open in another tab.')).toBeVisible(); // and the first tab is told in turn
  await page.getByRole('button', { name: 'Load the newer version' }).click();

  // Deletion in one tab: the other does not put the data back, whatever is done in it.
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  expect(await rawSaved(page)).toBeNull();
  await expect(other.getByText('Your data was deleted in another tab.')).toBeVisible();
  await expect(other.getByText('This tab still holds a copy. Nothing here is saved until you choose.')).toBeVisible();
  await other.getByRole('radio', { name: 'Yes', exact: true }).check();
  await other.getByRole('navigation', { name: 'Steps' }).getByRole('link', { name: 'What drained you' }).click(); // in-app navigation, same tab state
  await other.getByLabel('Being micromanaged', { exact: true }).check();
  await expect(other.getByText('Your data was deleted in another tab.')).toBeVisible();
  expect(await rawSaved(other)).toBeNull();
  expect(await rawSaved(page)).toBeNull();

  // A stale tab opened before the deletion and reloaded afterwards starts empty.
  await other.reload();
  await expect(other.getByText('Your data was deleted in another tab.')).toHaveCount(0);
  expect(await rawSaved(other)).toBeNull();
  await go(other, '/clues');
  await expect(other.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible();

  // Accepting the deletion in a tab that still holds a copy empties it too.
  await answer(page, 1, 'Yes');
  const third = await context.newPage();
  watch.page(third, 'third tab');
  await go(third, '/clues');
  await expect(third.locator('main')).toContainText('Investigating problems');
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(third.getByText('Your data was deleted in another tab.')).toBeVisible();
  await third.getByRole('button', { name: 'Accept the deletion' }).click();
  await expect(third.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible();
  expect(await rawSaved(third)).toBeNull();
});

test('D09: imported text containing HTML is shown as text; nothing private reaches a URL, the console, a cookie or the network', async ({ page, context }, testInfo) => {
  const consoleLines: string[] = [];
  const addresses: string[] = [];
  const requests: string[] = [];
  page.on('console', (message) => consoleLines.push(message.text()));
  page.on('framenavigated', (frame) => frame === page.mainFrame() && addresses.push(frame.url()));
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()} ${request.postData() ?? ''}`));

  const payload = '<img src=x onerror="window.__injected=1"><script>window.__injected=1</script><b>bold</b> SECRET-NOTE-7731';
  const now = '2026-11-27T10:00:00.000Z';
  const hostile = {
    app: 'career-clarity',
    schemaVersion: 1,
    contentVersion: '2026-11-27.1',
    revision: 3,
    updatedAt: now,
    signals: [{ id: 's1', featureId: 'investigate', scope: 'global', answer: 'yes', reason: null, revision: 1, updatedAt: now }],
    notes: { general: payload, quality_engineer_a: payload },
    practicalNotes: { pay: payload },
    dislikes: { ticked: ['micromanaged'], own: [{ id: 'o1', text: payload }] },
    workplaceReactions: { pm_quality_engineer_a: { answer: 'draining', note: payload, updatedAt: now } },
    experiments: [
      { id: 'e1', experimentId: 'taster_bookkeeping', roleId: 'bookkeeping', mode: 'in_app', status: 'tried', responses: { '0': payload }, revealed: false, takeaway: payload, createdAt: now, updatedAt: now },
      { id: 'e2', experimentId: 'independent', roleId: null, mode: 'independent', status: 'planned', responses: {}, revealed: false, description: payload, createdAt: now, updatedAt: now },
    ],
    faithNote: payload,
    assessmentContext: { version: 1, updatedAt: now, workingGenius: { geniuses: ['wonder'], competencies: [], frustrations: [], note: payload, sourceDescription: payload, useInAdvice: true } },
    // Not part of the format: must be dropped, never rendered or used as a key.
    reflection: { overview: '<h1>You are perfectly suited to sales</h1>' },
    __proto__: { polluted: true },
  };
  const path = testInfo.outputPath('hostile.json');
  writeFileSync(path, JSON.stringify(hostile));
  expect(readFileSync(path, 'utf8')).toContain('onerror');

  await go(page, '/settings');
  await page.getByLabel('Backup file').setInputFiles(path);
  await page.getByRole('dialog').getByRole('button', { name: 'Replace with this file' }).click();
  await expect(page.getByText('Import complete')).toBeVisible();
  const stored = await rawSaved(page);
  expect(stored).not.toContain('perfectly suited');
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([KEY]);

  let shown = 0;
  for (const route of ['/clues', '/reflection', '/next', '/story/quality_engineer_a', '/taster/taster_bookkeeping/bookkeeping', '/questions?step=dislikes', '/compare', '/settings', '/']) {
    await go(page, route);
    // Open every closed disclosure. (The results panels open one at a time; the Working Genius one is opened below.)
    const closed = page.locator('main details:not(.disclosure--panel):not([open]) > summary');
    while (await closed.count()) await closed.first().click();
    // No element was created from the text, and no handler ran.
    await expect(page.locator('main img, main script, main b, main iframe')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __injected?: number }).__injected)).toBeUndefined();
    expect(await page.locator('h1').count()).toBe(1);
    const text = await mainText(page);
    expect(text).not.toContain('perfectly suited');
    const values = await page.locator('main textarea, main input[type=text]').evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));
    if (text.includes('<b>bold</b> SECRET-NOTE-7731') || values.some((value) => value.includes('<b>bold</b> SECRET-NOTE-7731'))) shown++;
  }
  expect(shown).toBeGreaterThanOrEqual(5); // the text really is displayed, literally, on most of these pages
  await go(page, '/clues?open=results');
  await expect(page.locator('main')).toContainText('<b>bold</b> SECRET-NOTE-7731');
  await page.locator('details.disclosure--panel', { hasText: 'Working Genius' }).locator('summary').click();
  await expect(page.locator('details.disclosure--panel', { hasText: 'Working Genius' })).toContainText('<b>bold</b> SECRET-NOTE-7731');
  await expect(page.locator('main img, main script, main b, main iframe')).toHaveCount(0);
  await go(page, '/reflection');
  await expect(page.locator('main')).toContainText('<img src=x onerror="window.__injected=1">');
  expect(await page.evaluate(() => ({}) as Record<string, unknown>).then((object) => object.polluted)).toBeUndefined();

  // The readable export carries the text as plain text too.
  const plan = (await download(page, page.getByRole('button', { name: 'Download as a text file' }).first())).text;
  expect(plan).toContain('SECRET-NOTE-7731');

  // Privacy: the note never appears in an address, a console line, a request, a cookie or session storage.
  expect(addresses.length).toBeGreaterThan(8);
  for (const line of [...addresses, ...consoleLines, ...requests]) expect(line).not.toMatch(/SECRET-NOTE-7731|onerror|micromanaged|draining/);
  expect(requests.every((line) => line.startsWith('GET http://localhost:4173/'))).toBe(true); // nothing is ever sent, only this app's own files are fetched
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect(await page.evaluate(() => indexedDB.databases().then((list) => list.length))).toBe(0);
  expect(consoleLines).toEqual([]);
});
