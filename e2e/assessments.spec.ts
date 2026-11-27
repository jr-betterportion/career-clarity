import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { choose, download, expect, expectNoFigureAboutThePerson, go, mainText, panel, rawSaved, readOnFromFirstStory, saved, startFirstSet, test, worthALookTitles } from './support';

const SAVE = 'Save and use in my reflection';
const FORBIDDEN = /As an INFJ|you are an? (INFJ|introvert|learner)|your true type|perfect (career|job|fit)|aptitude|you would be good at|you are suited|not suited|weakness|% match|fit score|scientifically/i;

async function openPanel(page: Page, label: string) {
  const p = panel(page, label);
  await p.locator('summary').click();
  return p;
}
const addChoice = async (p: ReturnType<typeof panel>, field: string, label: string) => {
  await p.getByLabel(field).selectOption({ label });
  await p.getByRole('button', { name: 'Add', exact: true }).click();
};

/** Three plain Yes answers and one story reaction, entered through the app. */
async function answerSomeQuestions(page: Page) {
  await startFirstSet(page);
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  const batch = await readOnFromFirstStory(page); // the set is chosen and frozen from here on
  for (const n of [1, 2, 5]) {
    await go(page, `/questions?step=activities&n=${n}`);
    await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  }
  return batch;
}

test('A02 A03 A04 A05 A08 A09: all four frameworks accept partial entry, reject bad entry without losing saved data, and never change ranking or the frozen set', async ({ page }) => {
  const batch = await answerSomeQuestions(page);
  await go(page, '/clues?open=results');
  await expect(page.getByRole('heading', { name: 'Bring results you already have (optional)' })).toBeVisible();
  await expect(page.locator('main')).toContainText('The app does not run any test, check what you enter or treat it as a fact about you, and it never changes which examples you are shown.');
  const worthBefore = await worthALookTitles(page);
  const worthTextBefore = await page.locator('section[aria-labelledby=worth]').innerText();
  const signalsBefore = (await saved(page)).signals;
  expect(worthBefore.length).toBeGreaterThan(0);
  expect((await saved(page)).assessmentContext).toBeNull();

  // A02 Working Genius: two of three groups, nothing inferred for the third.
  let p = await openPanel(page, 'Working Genius');
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Invention' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click();
  await p.getByRole('radio', { name: 'Partly' }).check();
  await p.getByRole('button', { name: SAVE }).click();
  expect((await saved(page)).assessmentContext.workingGenius).toMatchObject({ geniuses: ['wonder', 'invention'], competencies: [], frustrations: ['tenacity'], resonance: 'partly', useInAdvice: true });
  await expect(p.getByText('You entered Wonder and Invention as Working Genius geniuses and Tenacity as a Working Genius frustration.')).toBeVisible();
  await expect(p).not.toContainText(/competenc/i);

  // A02: the same type in two groups is refused, and the last valid record stays exactly as it was.
  await p.getByRole('button', { name: 'Edit' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Wonder' }).click();
  let before = await rawSaved(page);
  await p.getByRole('button', { name: SAVE }).click();
  await expect(p.getByText('Wonder is in both geniuses and frustrations. Each type belongs in one group only.')).toBeVisible();
  expect(await rawSaved(page)).toBe(before);
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Wonder' }).click();
  await expect(p.getByText('Wonder is in both')).toHaveCount(0);
  await p.getByRole('button', { name: 'Cancel' }).click();
  expect(await rawSaved(page)).toBe(before);

  // A03 Myers-Briggs: an invalid code is refused; " infj-t " is normalized, the suffix and the unknown source kept.
  p = await openPanel(page, 'Myers-Briggs');
  await expect(panel(page, 'Working Genius').getByRole('button', { name: 'Edit' })).toBeHidden(); // one panel open at a time
  await p.getByLabel('Your four-letter type').fill('abcd');
  await p.getByLabel('Your four-letter type').blur();
  await expect(p.getByText('That is not a four-letter type. Use letters like INFJ.')).toBeVisible();
  await p.getByRole('button', { name: SAVE }).click();
  expect((await saved(page)).assessmentContext.myersBriggs).toBeNull();
  await p.getByLabel('Your four-letter type').fill(' infj-t ');
  await expect(p.getByText('That is not a four-letter type')).toHaveCount(0);
  await p.getByRole('group', { name: 'Where did this type come from?' }).getByRole('radio', { name: 'Not sure', exact: true }).check();
  await p.getByRole('button', { name: SAVE }).click();
  expect((await saved(page)).assessmentContext.myersBriggs).toMatchObject({ typeCode: 'INFJ', suffix: 'T', originalEntry: 'infj-t', sourceChoice: 'not_sure', useInAdvice: true });
  await expect(p.getByText(/You entered INFJ as an MBTI-style type \(source not confirmed\)/)).toBeVisible();
  // A03: a later invalid edit cannot erase this record or any other.
  await p.getByRole('button', { name: 'Edit' }).click();
  await p.getByLabel('Your four-letter type').fill('zzzz');
  before = await rawSaved(page);
  await p.getByRole('button', { name: SAVE }).click();
  await expect(p.getByText('That is not a four-letter type. Use letters like INFJ.')).toBeVisible();
  expect(await rawSaved(page)).toBe(before);
  await p.getByRole('button', { name: 'Cancel' }).click();
  await expect(p.getByText(/You entered INFJ as an MBTI-style type/)).toBeVisible();

  // A04 CliftonStrengths: three themes (a partial list), the person's order, a bad date refused, a duplicate impossible.
  p = await openPanel(page, 'CliftonStrengths');
  for (const themeName of ['Learner', 'Ideation', 'Analytical']) await addChoice(p, 'Add a theme', themeName);
  await expect(p.getByLabel('Add a theme').locator('option', { hasText: /^Learner$/ })).toHaveCount(0); // an added theme cannot be added twice
  await p.getByLabel(/I know the order/).check();
  await p.getByRole('button', { name: 'Move Analytical up' }).click();
  await p.getByLabel('When you took it').fill('20x4');
  await p.getByRole('button', { name: SAVE }).click();
  await expect(p.getByText(/Use a year \(2024\)/)).toBeVisible();
  expect((await saved(page)).assessmentContext.cliftonStrengths).toBeNull();
  await p.getByLabel('When you took it').fill('2024');
  await p.getByRole('button', { name: SAVE }).click();
  expect((await saved(page)).assessmentContext.cliftonStrengths).toMatchObject({ themes: ['learner', 'analytical', 'ideation'], orderKnown: true, resultDate: '2024', useInAdvice: true });
  await expect(p.getByText('You entered Learner, Analytical and Ideation as CliftonStrengths themes, in that order.')).toBeVisible();
  await expect(p).not.toContainText(/weakness|lesser|bottom/i);

  // A05 O*NET interests: two areas in order, saved but left out; kept apart from occupational facts.
  p = await openPanel(page, 'O*NET Interest Profiler');
  for (const area of ['Investigative', 'Artistic']) await addChoice(p, 'Add an interest area', area);
  await expect(p.getByRole('link', { name: 'onetinterestprofiler.org' })).toHaveAttribute('href', 'https://onetinterestprofiler.org/');
  await p.getByRole('button', { name: 'Save without using it' }).click();
  expect((await saved(page)).assessmentContext.onetInterests).toMatchObject({ areas: ['I', 'A'], useInAdvice: false });
  await expect(p.getByText('Saved, left out of your reflection')).toBeVisible();
  const onetRecord = (await saved(page)).assessmentContext.onetInterests;
  expect(Object.keys(onetRecord).filter((key) => /score|percent|scale/i.test(key))).toEqual([]); // no invented raw scores

  // A08: with every answer unchanged, the suggestions, their wording, the frozen set and the answers are identical.
  const state = await saved(page);
  expect(await worthALookTitles(page)).toEqual(worthBefore);
  expect(await page.locator('section[aria-labelledby=worth]').innerText()).toBe(worthTextBefore);
  expect(state.signals).toEqual(signalsBefore);
  expect(state.priorities).toEqual([]);
  expect(state.batches.at(-1).storyIds).toEqual(batch);
  await go(page, '/');
  expect(await page.locator('section[aria-labelledby=set] ol a').evaluateAll((links) => links.map((link) => link.getAttribute('href')))).toEqual(batch.map((id) => `/story/${id}`));

  // A09: the entries survive a refresh. Deleting all four changes nothing about suggestions or the set either.
  await go(page, '/clues?open=results');
  await page.reload();
  await expect(panel(page, 'CliftonStrengths')).toContainText('Saved and used in your reflection');
  for (const label of ['Working Genius', 'Myers-Briggs', 'CliftonStrengths', 'O*NET Interest Profiler']) {
    p = await openPanel(page, label);
    await p.getByRole('button', { name: /^Delete your/ }).click();
  }
  const cleared = await saved(page);
  expect(cleared.assessmentContext).toBeNull(); // nothing is left once the last result is deleted
  expect(await worthALookTitles(page)).toEqual(worthBefore);
  expect(await page.locator('section[aria-labelledby=worth]').innerText()).toBe(worthTextBefore);
  expect(cleared.signals).toEqual(signalsBefore);
  expect(cleared.batches.at(-1).storyIds).toEqual(batch);
});

test('A06 A07 A09 A10: entered results change the reflection with attributed, tested possibilities; a conflict keeps both sides; exclude and delete remove every trace', async ({ page }) => {
  await answerSomeQuestions(page);

  // Before any result: a complete reflection with no framework content (the all-skipped path).
  await go(page, '/reflection');
  const beforeText = await mainText(page);
  expect(beforeText).toContain('You said Yes to "Investigating problems" in general.');
  expect(beforeText).not.toMatch(/Working Genius|MBTI|CliftonStrengths|O\*NET interest|Results you entered/);
  await expect(page.getByRole('link', { name: 'Bring results you already have (optional)' })).toBeVisible();

  // Intake.
  await go(page, '/clues?open=results');
  let p = await openPanel(page, 'Working Genius');
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click();
  await p.getByRole('button', { name: SAVE }).click();
  p = await openPanel(page, 'Myers-Briggs');
  await p.getByLabel('Your four-letter type').fill('INFJ');
  await p.getByRole('group', { name: 'Where did this type come from?' }).getByRole('radio', { name: 'Not sure', exact: true }).check();
  await p.getByRole('button', { name: SAVE }).click();
  p = await openPanel(page, 'CliftonStrengths');
  for (const themeName of ['Learner', 'Analytical']) await addChoice(p, 'Add a theme', themeName);
  await p.getByLabel('What seems helpful or unhelpful about it').fill('The <u>learner</u> part rings true.');
  await p.getByRole('button', { name: SAVE }).click();
  p = await openPanel(page, 'O*NET Interest Profiler');
  await addChoice(p, 'Add an interest area', 'Investigative');
  await p.getByRole('button', { name: 'Save without using it' }).click();

  // A09: saved results survive a refresh.
  await page.reload();
  await expect(panel(page, 'Working Genius')).toContainText('Saved and used in your reflection');
  expect((await saved(page)).assessmentContext.cliftonStrengths.note).toBe('The <u>learner</u> part rings true.');

  // A06: the reflection now connects each used result to an actual answer, each labelled by where it came from.
  await go(page, '/reflection');
  const section = (id: string) => page.locator(`section[aria-labelledby=${id}]`);
  await expect(section('optional_framework_context').getByRole('heading', { name: 'Results you entered' })).toBeVisible();
  await expect(section('optional_framework_context')).toContainText('You entered Wonder as a Working Genius genius and Tenacity as a Working Genius frustration.');
  await expect(section('optional_framework_context')).toContainText('You entered INFJ as an MBTI-style type (source not confirmed).');
  await expect(section('optional_framework_context')).toContainText('You entered Learner and Analytical as CliftonStrengths themes');
  await expect(section('optional_framework_context')).toContainText('The <u>learner</u> part rings true.');
  await expect(page.locator('main u')).toHaveCount(0);
  // Where a section's statements come from is said once, above them, in the core's own labels.
  await expect(section('optional_framework_context').locator('[data-section] > .meta')).toHaveText('From a result you entered. They are prompts for reflection, not verified records or measurements.');
  await expect(section('your_actual_reactions').locator('[data-section] > .meta')).toHaveText('From what you said.');
  // A statement of a different kind from its section's is labelled on its own line.
  await expect(section('agreements_and_tensions').locator('[data-section] > .meta')).toContainText('Questions to consider.');
  expect(await mainText(page)).not.toContain('A question to consider\nYou said'); // a person's own answer is never labelled as the app's question
  const entered = section('optional_framework_context').locator('li.advice').first();
  await expect(entered.getByRole('link')).toHaveCount(0); // the way back to an answer is behind "Edit this section"
  await section('optional_framework_context').getByRole('button', { name: 'Edit this section' }).click();
  await expect(entered.getByRole('link', { name: 'Change this result' })).toHaveAttribute('href', '/clues?open=results');
  await section('optional_framework_context').getByRole('button', { name: 'Done editing' }).click();

  // A06: the overview is the first thing read, and it is built from the same statements.
  const overview = page.locator('section[aria-labelledby=in-short]');
  await expect(overview.getByRole('heading', { name: 'In short' })).toBeVisible();
  await expect(overview.locator('.prose p').first()).toBeVisible();
  await expect(overview).toContainText('You entered Wonder as a Working Genius genius and Tenacity as a Working Genius frustration.');
  expect(await page.evaluate(() => !!(document.querySelector('#in-short')!.compareDocumentPosition(document.querySelector('#detail')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);

  const mixed = section('agreements_and_tensions');
  await expect(mixed).toContainText('You entered Wonder among your Working Genius geniuses, and you said Yes to "Investigating problems". That may be a useful way to name what you enjoyed: a possibility to test, not confirmation.');
  // A07: the conflicting result and the reaction both stay, as something to test.
  await expect(mixed).toContainText('You said Yes to "Organizing work", even though you entered Tenacity among your reported Working Genius frustrations. Both can stand.');
  await expect(mixed).toContainText('A question to test:');
  await expect(section('your_actual_reactions')).toContainText('You said Yes to "Organizing work" in general.');
  // Selected directions and the next step are still tied to what the person said.
  await expect(section('directions_to_explore')).toContainText(/Worth a look: .+ You said Yes to/);
  await expect(section('one_next_step')).toContainText('One small step: try');

  let text = await mainText(page);
  expect(text).not.toBe(beforeText);
  expect(text).not.toContain('Investigative'); // saved but not opted in
  expect(text).not.toMatch(FORBIDDEN);
  expectNoFigureAboutThePerson(text);

  // A09: the readable export uses opted-in results only; the backup keeps everything.
  let plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.text).toContain('Working Genius');
  expect(plan.text).toContain('INFJ');
  expect(plan.text).not.toContain('Investigative');
  await go(page, '/settings');
  const backup = JSON.parse((await download(page, page.getByRole('button', { name: 'Download a backup' }))).text);
  expect(backup.assessmentContext.onetInterests).toMatchObject({ areas: ['I'], useInAdvice: false });
  expect(backup.assessmentContext.myersBriggs.typeCode).toBe('INFJ');

  // A09 A10: edit one, exclude one, delete one (with Undo). No stale claim is left anywhere.
  await go(page, '/clues?open=results');
  p = await openPanel(page, 'Working Genius');
  await p.getByRole('button', { name: 'Edit' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click(); // remove the frustration
  await p.getByRole('button', { name: SAVE }).click();
  p = await openPanel(page, 'Myers-Briggs');
  await p.getByRole('button', { name: 'Leave out of my reflection' }).click();
  p = await openPanel(page, 'CliftonStrengths');
  await p.getByRole('button', { name: /^Delete your/ }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await saved(page)).assessmentContext.cliftonStrengths.themes).toEqual(['learner', 'analytical']);
  await p.getByRole('button', { name: /^Delete your/ }).click();
  const context = (await saved(page)).assessmentContext;
  expect(context.cliftonStrengths).toBeNull();
  expect(context.myersBriggs).toMatchObject({ typeCode: 'INFJ', useInAdvice: false });
  expect(context.workingGenius.frustrations).toEqual([]);

  await go(page, '/reflection');
  text = await mainText(page);
  expect(text).toContain('You entered Wonder as a Working Genius genius.');
  expect(text).not.toMatch(/Tenacity|INFJ|MBTI|Learner|Analytical|CliftonStrengths|rings true/);
  expect(text).toContain('You said Yes to "Organizing work" in general.'); // the answer itself is untouched
  plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.text).toContain('Working Genius');
  expect(plan.text).not.toMatch(/Tenacity|INFJ|Learner|CliftonStrengths|rings true/);

  // Removing the last used result returns the reflection to exactly what it was before any intake.
  await go(page, '/clues?open=results');
  p = await openPanel(page, 'Working Genius');
  await p.getByRole('button', { name: /^Delete your/ }).click();
  await go(page, '/reflection');
  expect(await mainText(page)).toBe(beforeText);
});

test('A07 A10: results alone produce questions, not strengths or directions; a version-1 backup from before these fields imports intact', async ({ page }, testInfo) => {
  // A07: only a framework result, no reactions at all.
  await go(page, '/clues?open=results');
  const p = await openPanel(page, 'Working Genius');
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click();
  await p.getByRole('button', { name: SAVE }).click();
  expect(await worthALookTitles(page)).toEqual([]);
  await go(page, '/reflection');
  let text = await mainText(page);
  expect(text).toContain('There is not enough to go on yet.');
  expect(text).toContain('You entered Wonder among your Working Genius geniuses. A question to consider:');
  expect(text).toContain('You entered Tenacity among your reported Working Genius frustrations. A question to consider:');
  expect(text).toContain('No direction stands out yet, and finishing unsure is a real result.');
  expect(text).not.toMatch(/You said Yes|Worth a look:|you enjoyed|your strength|you are good at|cannot|unable|avoid (roles|work)/i);
  expect(text).not.toMatch(FORBIDDEN);

  // A10: a version-1 document with none of the later fields (no assessments, dislikes, reactions to people, directions).
  const legacy = {
    app: 'career-clarity',
    schemaVersion: 1,
    contentVersion: '2026-11-12.2',
    revision: 7,
    updatedAt: '2026-11-12T10:00:00.000Z',
    signals: [
      { id: 's1', featureId: 'investigate', scope: 'global', answer: 'yes', reason: null, revision: 1, updatedAt: '2026-11-12T09:00:00.000Z' },
      { id: 's2', featureId: 'reconcile', scope: 'quality_engineer_a', answer: 'no', reason: 'unfamiliar', revision: 2, updatedAt: '2026-11-12T09:01:00.000Z' },
      { id: 's3', featureId: 'persuade', scope: 'global', answer: 'not_sure', reason: null, revision: 1, updatedAt: '2026-11-12T09:02:00.000Z' },
    ],
    priorities: ['investigate'],
    batches: [{ id: 'b1', storyIds: ['quality_engineer_a', 'graphic_designer_a', 'bookkeeping_a'], slots: ['entry', 'broadening', 'broadening'], sparseEvidence: false, viewedStoryIds: ['quality_engineer_a'], completedStoryIds: [], contentVersion: '2026-11-12.2', createdAt: '2026-11-12T08:59:00.000Z' }],
    currentBatchId: 'b1',
    comparison: ['quality_engineer_a', 'bookkeeping_a'],
    experiments: [{ id: 'e1', experimentId: 'taster_quality_engineer', roleId: 'quality_engineer', mode: 'in_app', status: 'tried', responses: { '1': 'Ask about the capping step.' }, revealed: true, takeaway: 'Liked the hunt.', createdAt: '2026-11-12T09:05:00.000Z', updatedAt: '2026-11-12T09:06:00.000Z' }],
    notes: { general: 'Imported from my old laptop.' },
  };
  const file = testInfo.outputPath('legacy-v1.json');
  writeFileSync(file, JSON.stringify(legacy));
  await go(page, '/settings');
  await page.getByLabel('Backup file').setInputFiles(file);
  await expect(page.getByRole('heading', { name: 'Replace what is on this browser?' })).toBeVisible();
  await page.getByRole('button', { name: 'Replace with this file' }).click();
  await expect(page.getByText('Import complete')).toBeVisible();

  const state = await saved(page);
  expect(state.signals.map((s: { id: string; featureId: string; scope: string; answer: string; reason: string | null }) => [s.id, s.featureId, s.scope, s.answer, s.reason])).toEqual(legacy.signals.map((s) => [s.id, s.featureId, s.scope, s.answer, s.reason]));
  expect(state.priorities).toEqual(legacy.priorities);
  expect(state.batches[0].storyIds).toEqual(legacy.batches[0]!.storyIds);
  expect(state.currentBatchId).toBe('b1');
  expect(state.comparison).toEqual(legacy.comparison);
  expect(state.experiments[0]).toMatchObject({ id: 'e1', status: 'tried', revealed: true, takeaway: 'Liked the hunt.', responses: { '1': 'Ask about the capping step.' } });
  expect(state.notes).toEqual(legacy.notes);
  expect(state.assessmentContext).toBeNull(); // the Working Genius entry was replaced, nothing invented in its place
  for (const key of ['dislikes', 'workplaceReactions', 'directions', 'faithNote']) expect(state[key]).toBeUndefined();

  // ...and the imported progress is usable everywhere.
  await go(page, '/');
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toHaveAttribute('href', '/story/quality_engineer_a');
  await go(page, '/story/quality_engineer_a');
  await expect(page.getByRole('group', { name: 'Look for a pattern in a recurring defect' }).getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  await expect(page.getByRole('group', { name: 'Check measurements against a specification' }).getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  // The saved pair is kept in storage (asserted above). The compare screen lists only examples that are recorded
  // as opened or reacted to, which this old file does not record for the second one, so it is opened here first.
  await go(page, '/story/bookkeeping_a');
  await go(page, '/compare');
  await expect(page.getByLabel('First example')).toHaveValue('quality_engineer_a');
  await expect(page.getByLabel('Second example')).toHaveValue('bookkeeping_a');
  await go(page, '/next');
  await expect(page.locator('li.card', { hasText: 'Find a pattern in a fictional defect log' }).locator('.step-status')).toHaveText('Tried (self-reported)');
  await go(page, '/reflection');
  text = await mainText(page);
  expect(text).toContain('You said Yes to "Investigating problems" in general. You put it first among what matters to you.');
  expect(text).not.toMatch(/Working Genius|Wonder|Tenacity|Results you entered/);
  await go(page, '/clues');
  await expect(page.locator('main')).toContainText('Imported from my old laptop.');
});

test('A09: hiding a statement about an entered result and then deleting the result leaves no trace of either', async ({ page }) => {
  await go(page, '/questions?step=activities&n=1');
  await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  await go(page, '/clues?open=results');
  const p = await openPanel(page, 'Working Genius');
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
  await p.getByRole('button', { name: SAVE }).click();

  // Hide the statement about the result.
  await go(page, '/reflection');
  expect(await mainText(page)).toContain('You entered Wonder as a Working Genius genius.');
  const section = page.locator('section[aria-labelledby=optional_framework_context]');
  await section.getByRole('button', { name: 'Edit this section' }).click();
  await section.getByRole('button', { name: /^Hide this item: You entered Wonder/ }).click();
  const hiddenIds: string[] = (await saved(page)).hiddenAdviceIds;
  expect(hiddenIds.some((id) => id.startsWith('framework:workingGenius:'))).toBe(true);
  await expect(page.locator('#hidden-items')).toContainText('You entered Wonder as a Working Genius genius.');

  // Delete the result itself.
  await go(page, '/clues?open=results');
  await (await openPanel(page, 'Working Genius')).getByRole('button', { name: /^Delete your/ }).click();
  const state = await saved(page);
  expect(state.assessmentContext?.workingGenius ?? null).toBeNull(); // with no result left, the whole record is empty
  expect(state.hiddenAdviceIds.filter((id: string) => id.startsWith('framework:'))).toEqual([]);
  expect(JSON.stringify(state)).not.toMatch(/wonder|framework:workingGenius/i);

  // Nothing on screen, nothing in the hidden list, nothing in either download.
  await go(page, '/reflection');
  expect(await mainText(page)).not.toMatch(/Working Genius|Wonder/);
  await expect(page.locator('#hidden-items')).toHaveCount(0);
  const plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.text).not.toMatch(/Working Genius|Wonder/);
  await go(page, '/settings');
  const backup = (await download(page, page.getByRole('button', { name: 'Download a backup' }))).text;
  expect(backup).not.toMatch(/wonder|framework:workingGenius/i);
  expect(JSON.parse(backup).assessmentContext?.workingGenius ?? null).toBeNull();
});
