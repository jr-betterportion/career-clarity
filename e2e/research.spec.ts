// Research mode (docs/FOUNDER_DECISIONS_REV4.md, 2026-11-29): off by default; consented, local, saved as one file.
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { choose, download, expect, expectNoOverflow, go, KEY, saved, test } from './support';

const RESEARCH_KEY = 'careerClarity:research:v1';
const session = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), RESEARCH_KEY);
const keys = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort());

async function expectSound(page: Page, what: string) {
  await expect(page.locator('h1'), what).toHaveCount(1);
  await expectNoOverflow(page, what);
  const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.html.slice(0, 160)}`), `axe: ${what}`).toEqual([]);
}

async function agree(page: Page, type: string) {
  await go(page, '/?research=1');
  await page.getByRole('radio', { name: type }).check();
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page.getByText('Research session on.')).toBeVisible();
}

const feedbackLink = (page: Page) => page.getByRole('link', { name: 'Give feedback and finish' }).first();

test('research mode off: nothing new is recorded or shown', async ({ page }) => {
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  for (const path of ['/', '/library', '/clues', '/reflection', '/settings', '/about']) {
    await go(page, path);
    await expect(page.locator('body')).not.toContainText(/research session|give feedback|your feedback/i);
  }
  await go(page, '/feedback');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('That page is not here');
  expect(await keys(page)).toEqual([KEY]);
});

test('declining the consent screen leaves the app usable with nothing recorded', async ({ page }) => {
  await go(page, '/?research=1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help us test Career Clarity');
  expect(await keys(page)).toEqual([]);
  await expectSound(page, 'consent');
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page.getByRole('alert')).toContainText('Choose which best describes you.');
  await page.getByRole('button', { name: 'No thanks, use the app without recording' }).click();
  await expect(page.getByRole('button', { name: 'Start a short set of three' })).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  await page.reload();
  await expect(page.getByText('Research session on.')).toHaveCount(0);
  expect(await keys(page)).toEqual([KEY]);
});

test("someone who said no leaves answers behind: the next session starts only once they are erased or claimed", async ({ page }) => {
  await go(page, '/?research=1');
  await page.getByRole('button', { name: 'No thanks, use the app without recording' }).click();
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');

  await go(page, '/?research=1');
  await expect(page.getByText('This browser already holds answers from earlier.')).toBeVisible();
  await expectSound(page, 'consent with earlier answers');
  await page.getByRole('radio', { name: 'Other' }).check();
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page.getByRole('alert')).toContainText('Erase the earlier answers first, or tick that they are yours.');
  expect(await session(page)).toBeNull();

  await page.getByRole('checkbox', { name: 'These answers are mine. Include them.' }).check();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page.getByText('Research session on.')).toBeVisible();
  expect(await session(page)).toMatchObject({ startedWithEarlierAnswers: true });
});

test('a session records screens and answers, saves one file with the opt-outs applied, and clears only after saving', async ({ page }) => {
  await go(page, '/story/bookkeeping_a');
  await go(page, '/?research=1');
  await expect(page.getByText('This browser already holds answers from earlier.')).toBeVisible();
  await page.getByRole('button', { name: 'Erase earlier answers' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('This browser already holds answers from earlier.')).toHaveCount(0);

  await agree(page, 'I do one of these jobs, or know one well');
  expect(await session(page)).toMatchObject({ participantType: 'job_holder', startedWithEarlierAnswers: false });
  expect((await session(page)).events.map((event: { item: string }) => event.item)).toEqual(['/']);

  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  await choose(page, 'Look for a pattern in a recurring defect', 'No');
  await page.waitForTimeout(1100); // time on screen is the thing being measured
  await go(page, '/next');
  await page.getByLabel('What will you do?').fill('Ask a quality engineer about their week');
  await page.getByRole('button', { name: 'Save next step' }).click();
  await go(page, '/reflection');
  // The session survives a reload, and the way to finish is on every screen.
  await page.reload();
  await expect(feedbackLink(page)).toBeVisible();
  await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());

  await feedbackLink(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your feedback');
  await expect(page.getByRole('button', { name: 'Clear and start the next person' })).toHaveCount(0);
  await page.getByLabel(/Which story felt most real/).selectOption('quality_engineer_a');
  await page.getByLabel(/What is missing/).fill('=1+1 more trades');
  await choose(page, /Would you use this again/, 'Maybe');
  await page.getByLabel(/Which job do you do or know/).selectOption('quality_engineer');
  await page.getByLabel(/What did its story get wrong/).fill('Too few meetings');
  await expect(page.getByLabel(/How would you use this with someone/)).toHaveCount(0);
  await page.getByLabel(/faith reflection prompt/).check();
  await expectSound(page, 'feedback');

  const file = await download(page, page.getByRole('button', { name: 'Save the session file' }));
  expect(file.name).toMatch(/^career-clarity-research-R-[A-Z2-9]{6}-\d{4}-\d{2}-\d{2}-save1\.json$/);
  const data = JSON.parse(file.text);
  expect(data).toMatchObject({ participantType: 'job_holder', consent: { leftOut: { assessments: false, faith: true } }, feedback: { realStory: 'quality_engineer_a', again: 'maybe', missing: '=1+1 more trades', jobRole: 'quality_engineer', jobStory: 'Too few meetings' } });
  // "What will you do?" is what the research looks for, so it is always in the file.
  expect(data.answers.experiments.map((step: { description?: string }) => step.description)).toContain('Ask a quality engineer about their week');
  const story = data.events.find((event: { type: string; storyId?: string }) => event.type === 'screen' && event.storyId === 'quality_engineer_a');
  expect(story.seconds).toBeGreaterThanOrEqual(1);
  expect(data.events.filter((event: { type: string }) => event.type === 'reaction').map((event: { value: string; previous?: string }) => [event.previous, event.value])).toEqual([[undefined, 'yes'], ['yes', 'no']]);
  expect(data.events.map((event: { item?: string }) => event.item)).toEqual(expect.arrayContaining(['/reflection', '/next']));
  expect(data.events.filter((event: { type: string }) => event.type === 'export')).toHaveLength(1);
  expect(data.answers.signals.length).toBeGreaterThan(0);
  await expect(page.getByText(`Download started: ${file.name}.`)).toBeVisible();
  // A download being started is not a file on disk: clearing waits for the person to say they see it.
  await expect(page.getByRole('button', { name: 'Clear and start the next person' })).toHaveCount(0);
  await page.getByLabel(`I can see ${file.name} in the Downloads folder`).check();
  await expect(page.getByRole('button', { name: 'Clear and start the next person' })).toBeVisible();

  // A change after saving takes the clear button away until the file is saved again.
  await page.getByLabel(/What is missing/).fill('Something else');
  await expect(page.getByRole('button', { name: 'Clear and start the next person' })).toHaveCount(0);
  await expect(page.getByText('Save it again before clearing.')).toBeVisible();
  const again = await download(page, page.getByRole('button', { name: 'Save the session file' }));
  expect(again.name).toContain('-save2.json');
  await expect(page.getByRole('button', { name: 'Clear and start the next person' })).toHaveCount(0); // the new file is not confirmed yet
  await expect(page.getByText(`Delete them yourself: ${file.name}.`)).toBeVisible();
  await page.getByLabel(`I can see ${again.name} in the Downloads folder`).check();
  await page.getByRole('button', { name: 'Clear and start the next person' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(again.name);
  await expect(dialog).toContainText(`Delete them yourself: ${file.name}.`);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  expect(await session(page)).not.toBeNull();
  await page.getByRole('button', { name: 'Clear and start the next person' }).click();
  await dialog.getByRole('button', { name: 'Clear and start the next person' }).click();

  await page.waitForURL('**/?research=1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help us test Career Clarity');
  await expect(page.getByText('This browser already holds answers from earlier.')).toHaveCount(0);
  expect(await keys(page)).toEqual([]);
});

test('a counselor gets the counselor question, and stopping or deleting everything erases the record', async ({ page }) => {
  await agree(page, 'Career counselor');
  await go(page, '/story/quality_engineer_a');
  await feedbackLink(page).click();
  await expect(page.getByLabel(/How would you use this with someone/)).toBeVisible();
  await expect(page.getByLabel(/Which job do you do or know/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Stop and erase without saving' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase it all' }).click();
  await expect(page.getByRole('button', { name: 'Start a short set of three' })).toBeVisible();
  expect(await keys(page)).toEqual([]);
  await expect(page.getByText('Research session on.')).toHaveCount(0);

  await agree(page, 'Other');
  await go(page, '/story/quality_engineer_a');
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('dialog')).toContainText('It also ends the research session');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('Research session on.')).toHaveCount(0);
  expect(await keys(page)).toEqual([]);
  expect(await saved(page)).toBeNull();
});

test('an open session is asked about, and records nothing until answered', async ({ page }) => {
  await agree(page, 'Other');
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');

  await go(page, '/?research=1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A research session is still open');
  const before = await session(page); // after the page left behind has written its last seconds
  await expect(page.getByText(before.code)).toBeVisible();
  await expectSound(page, 'open session');
  await page.waitForTimeout(300);
  expect((await session(page)).events).toEqual(before.events);
  await page.getByRole('button', { name: 'Continue as the same person' }).click();
  await expect(page.getByText('Research session on.')).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  expect((await session(page)).code).toBe(before.code);

  await go(page, '/?research=1');
  await page.getByRole('button', { name: 'Save it first, then start fresh' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your feedback');

  await go(page, '/?research=1');
  await page.getByRole('button', { name: 'Erase it and start fresh' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase and start fresh' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help us test Career Clarity');
  expect(await keys(page)).toEqual([]);
});

test('after a long pause the app asks again, on the next tap and on reload', async ({ page }) => {
  await page.clock.install();
  await agree(page, 'Other');
  await go(page, '/library');
  await page.clock.fastForward('31:00');
  const before = await session(page);
  await page.locator('h1').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A research session is still open');
  expect((await session(page)).events.length).toBe(before.events.length);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A research session is still open');
});

test('loading what another tab saved does not record those answers a second time', async ({ page, context, watch }) => {
  await agree(page, 'Other');
  const other = await context.newPage();
  watch.page(other, 'second tab');
  await go(other, '/reflection');

  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  const reactions = async () => (await session(page)).events.filter((event: { type: string }) => event.type === 'reaction');
  expect(await reactions()).toHaveLength(1);

  await other.getByRole('button', { name: 'Load the newer version' }).click();
  await expect(other.getByRole('button', { name: 'Load the newer version' })).toHaveCount(0);
  expect(await reactions()).toHaveLength(1);

  // The second tab still records what is done in it.
  await go(other, '/story/quality_engineer_a');
  await choose(other, 'Look for a pattern in a recurring defect', 'No');
  expect(await reactions()).toHaveLength(2);
});

test('erasing in one tab makes every other tab drop its copy, with no way to write it back', async ({ page, context, watch }) => {
  await agree(page, 'Other');
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  const other = await context.newPage();
  watch.page(other, 'second tab');
  await go(other, '/reflection');

  await go(page, '/feedback');
  await page.getByRole('button', { name: 'Stop and erase without saving' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase it all' }).click();
  await expect(page.getByRole('button', { name: 'Start a short set of three' })).toBeVisible();

  await expect(other.getByRole('button', { name: 'Start a short set of three' })).toBeVisible();
  await expect(other.getByRole('button', { name: "Keep this tab's copy" })).toHaveCount(0);
  await expect(other.getByText('Research session on.')).toHaveCount(0);
  expect(await keys(page)).toEqual([]);

  // A page brought back from the browser's memory loads again rather than showing what it held.
  await Promise.all([other.waitForEvent('load'), other.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))]);
  expect(await keys(page)).toEqual([]);
});
