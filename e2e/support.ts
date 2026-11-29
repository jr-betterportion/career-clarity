// Shared fixtures for the browser tests. Every test page is watched: a console error or warning, an uncaught
// exception, a failed request, an HTTP error or a request that leaves localhost fails the test that caused it.
import { readFileSync } from 'node:fs';
import { expect, test as base, type BrowserContext, type Locator, type Page } from '@playwright/test';

export { expect };

export const KEY = 'careerClarity:state:v1';
export const RECOVERY_KEY = 'careerClarity:recovery:v1';

const readJson = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
export const seed = readJson('seed_content.json');
export const rev4 = readJson('rev4_content.json');
export const onet = readJson('onet_task_mix.json');
export const outlook = readJson('bls_outlook.json');
// The app shows the seed with revision 4's wording corrections over it, so the expected values carry them too.
for (const list of ['roles', 'stories', 'experiments']) {
  seed[list] = seed[list].map((entry: { id: string }) =>
    rev4.seedOverrides
      .filter((o: { id: string }) => o.id === entry.id)
      .reduce((fixed: unknown, o: { from: string; to: string }) => JSON.parse(JSON.stringify(fixed).split(JSON.stringify(o.from).slice(1, -1)).join(JSON.stringify(o.to).slice(1, -1))), entry),
  );
}
export const roles: { id: string; title: string; occupationCode: string; mappingKind: string }[] = [...seed.roles, ...rev4.roles];
export const stories: { id: string; roleId: string; setting: string; discoveryActivityFeatureIds: string[]; activities: { featureId: string; label: string }[] }[] = [...seed.stories, ...rev4.stories];
export const NEW_ROLE_IDS: string[] = rev4.roles.map((role: { id: string }) => role.id);
/** The six roles added with the job outlook. */
export const OUTLOOK_ROLE_IDS = ['plumber', 'industrial_machinery_mechanic', 'dental_hygienist', 'paramedic', 'firefighter', 'physician_assistant'];

/** The projection sentence for a role, worked out from data/bls_outlook.json as docs/BUILD_PLAN.md words it. */
export function outlookSentence(roleId: string): string {
  const occupation = outlook.occupations[outlook.roleToSoc[roleId]];
  const title = occupation.proseTitle ?? occupation.title.charAt(0).toLowerCase() + occupation.title.slice(1);
  const change: number = occupation.changePercent;
  const direction = change > 0 ? `grow ${change.toFixed(1)}%` : change < 0 ? `fall ${Math.abs(change).toFixed(1)}%` : 'stay about the same';
  const [start, end] = outlook.source.period.split('-');
  return `The U.S. Bureau of Labor Statistics (BLS) projects employment of ${title} to ${direction} from ${start} to ${start.slice(0, 2)}${end}, compared with ${outlook.allOccupationsChangePercent.toFixed(1)}% growth for all jobs.`;
}

/** The published share for one dislike and one role, worked out from the data files exactly as documented in docs/BUILD_PLAN.md. */
export function publishedShare(dislikeId: string, roleId: string): { share: number; respondents: string; fact: string } {
  const dislike = rev4.dislikes.find((d: { id: string }) => d.id === dislikeId);
  const role = roles.find((r) => r.id === roleId)!;
  const occupation = onet.occupations[role.occupationCode];
  const entry = occupation.workContext[dislike.onet.elementId];
  if (entry.suppress) throw new Error(`${dislikeId} is suppressed for ${roleId}`);
  const share = Math.round(entry.shares.slice(-dislike.onet.topCategories).reduce((a: number, b: number) => a + b, 0));
  const respondents = occupation.domainSource === 'Occupational Expert' ? 'occupational experts surveyed' : 'workers surveyed';
  return { share, respondents, fact: dislike.onet.factPhrase.replace('{share}', String(share)).replace('{respondents}', respondents) };
}

/** Any text that would read as a number about the person. Published job figures are removed first. */
export function expectNoFigureAboutThePerson(text: string) {
  const withoutJobFacts = text
    .replace(/\d+% of (workers|occupational experts) surveyed reported/g, '')
    // BLS projections are published figures about an occupation, worded so they cannot be about the reader.
    .replace(/The U\.S\. Bureau of Labor Statistics \(BLS\) projects employment of [^.]+? to (grow|fall) \d+\.\d% from \d{4} to \d{4}, compared with \d+\.\d% growth for all jobs\./g, '');
  expect(withoutJobFacts).not.toMatch(/\d\s?%|percent/i);
  expect(text).not.toMatch(/\b(fit|match|compatibility) (score|rating|percentage)\b|\bscore of\b|\b\d+\s?\/\s?(10|100)\b|out of (10|100)\b/i);
}

export interface Watch {
  problems: string[];
  /** Start watching another page (a second tab, or a page in another context). */
  page: (page: Page, tag?: string) => void;
}

export const test = base.extend<{ watch: Watch; freshContext: (options?: Parameters<import('@playwright/test').Browser['newContext']>[0]) => Promise<BrowserContext> }>({
  watch: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      const local = (url: string) => url.startsWith(baseURL!) || url.startsWith('data:') || url.startsWith('blob:');
      const watchPage = (target: Page, tag = 'page') => {
        target.on('console', (message) => {
          if (message.type() === 'error' || message.type() === 'warning') problems.push(`[${tag}] console ${message.type()}: ${message.text()}`);
        });
        target.on('pageerror', (error) => problems.push(`[${tag}] uncaught: ${error.message}`));
        target.on('requestfailed', (request) => problems.push(`[${tag}] request failed: ${request.url()} ${request.failure()?.errorText}`));
        target.on('request', (request) => {
          if (!local(request.url())) problems.push(`[${tag}] request left localhost: ${request.url()}`);
        });
        target.on('response', (response) => {
          if (response.status() >= 400) problems.push(`[${tag}] HTTP ${response.status()}: ${response.url()}`);
        });
      };
      watchPage(page);
      await use({ problems, page: watchPage });
      expect(problems, 'console errors, failed requests or requests leaving localhost').toEqual([]);
    },
    { auto: true },
  ],
  // A second browser context with the same viewport as the project (for blocked storage and planted values).
  freshContext: async ({ browser, viewport, hasTouch }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (options = {}) => {
      const context = await browser.newContext({ viewport, hasTouch, reducedMotion: 'reduce', acceptDownloads: true, ...options });
      contexts.push(context);
      return context;
    });
    for (const context of contexts) await context.close();
  },
});

export async function go(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1')).toBeVisible();
}

export const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), KEY);
export const rawSaved = (page: Page) => page.evaluate((key) => localStorage.getItem(key), KEY);
/**
 * The text a person can read in `main`. The folding sections of My clues and the reflection are closed on a phone
 * and open from 768px, so they are opened first: the text is then the same at both sizes.
 */
export const mainText = async (page: Page) => {
  await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details.fold').forEach((fold) => (fold.open = true)));
  return page.locator('main').innerText();
};

/** "November 27, 2026" for a `2026-11-27` date, as the app shows dates. */
export const longDate = (ymd: string) => new Date(`${ymd}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'long' });

/** Chooses one option of a named question. The radio input covers its whole option, so it is checked, not clicked. */
export async function choose(scope: Page | Locator, question: string | RegExp, option: string) {
  await scope.getByRole('group', { name: question }).getByRole('radio', { name: option, exact: true }).check();
}

/** One of the four "results you already have" panels on My clues. */
export const panel = (page: Page, label: string) => page.locator('details.disclosure--panel').filter({ has: page.locator('summary', { hasText: label }) });

export async function expectNoOverflow(page: Page, what: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(scrollWidth, `horizontal overflow on ${what}`).toBeLessThanOrEqual(clientWidth);
}

/** Clicks something that starts a download and returns the file's name and text. */
export async function download(page: Page, trigger: Locator): Promise<{ name: string; path: string; text: string }> {
  const [file] = await Promise.all([page.waitForEvent('download'), trigger.click()]);
  const path = await file.path();
  return { name: file.suggestedFilename(), path, text: readFileSync(path, 'utf8') };
}

/** The role titles under "Worth a look", in the order shown. */
export const worthALookTitles = (page: Page) => page.locator('section[aria-labelledby=worth] h3').allInnerTexts();

/**
 * Starts the first guided set from the first-visit page. The set holds only the first story at this point:
 * the other two are chosen when the person moves on from it (docs/PRODUCT_RULES.md section 6).
 */
export async function startFirstSet(page: Page): Promise<string[]> {
  await go(page, '/');
  await page.getByRole('button', { name: 'Start a short set of three' }).click();
  await page.waitForURL('**/story/quality_engineer_a');
  await expect(page.getByText('Story 1 of 3').first()).toBeVisible();
  const batch = (await saved(page)).batches.at(-1);
  expect(batch).toMatchObject({ storyIds: ['quality_engineer_a'], slots: ['entry'], pending: 2 });
  return batch.storyIds;
}

/** "Read the next story" on the first story of a set: the rest of the set is chosen now. Returns the three frozen story ids. */
export async function readOnFromFirstStory(page: Page): Promise<string[]> {
  await page.getByRole('button', { name: 'Read the next story' }).click();
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  const batch = (await saved(page)).batches.at(-1);
  expect(batch.pending).toBeUndefined();
  expect(batch.storyIds).toHaveLength(3);
  await page.waitForURL(`**/story/${batch.storyIds[1]}`);
  return batch.storyIds;
}

/**
 * A full profile entered through the real screens: story and general answers, a people moment with a note,
 * dislikes, a scenario, priorities, two entered results (one used, one left out), directions, a comparison,
 * a tried taster, a conversation plan and notes. Used where a test needs every part of the saved document.
 */
export async function buildRichProfile(page: Page): Promise<void> {
  await startFirstSet(page);
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  await choose(page, 'Check measurements against a specification', 'No');
  const moment = page.getByRole('group', { name: 'How would this sit with you?' });
  await moment.getByRole('radio', { name: 'Draining' }).check();
  await moment.getByText('Add a note (optional)').click();
  await moment.getByLabel('A note for yourself').fill('Reminds me of my second mission year.');
  await moment.getByLabel('A note for yourself').blur(); // this one note saves when the field is left, as its hint says
  for (const [n, option] of [[1, 'Yes'], [2, 'Yes'], [4, 'Not sure'], [5, 'Yes'], [8, 'No']] as const) {
    await go(page, `/questions?step=activities&n=${n}`);
    await page.getByRole('radio', { name: option, exact: true }).check();
  }
  await go(page, '/questions?step=conditions&n=1');
  await page.locator('fieldset.reaction').first().getByRole('radio', { name: 'Yes', exact: true }).check();
  await go(page, '/questions?step=dislikes');
  for (const label of ['Cold calling or lots of phone time', 'Sitting at a desk all day', 'Being micromanaged']) await page.getByLabel(label, { exact: true }).check();
  await page.getByLabel(/Something else, in your own words/).fill('Meetings with no agenda');
  await page.getByRole('button', { name: 'Add' }).click();
  await go(page, '/scenarios?s=sc_someone_makes_time');
  await choose(page, 'How would this sit with you?', 'Energizing');

  await go(page, '/story/bookkeeping_a');
  await go(page, '/clues');
  for (const featureId of ['investigate', 'create']) {
    await page.getByLabel('Add a priority').selectOption(featureId);
    await page.getByRole('region', { name: 'What matters most' }).getByRole('button', { name: 'Add' }).click();
  }
  await page.locator('section[aria-labelledby=check]').getByText('Add things to check').click();
  await page.getByLabel(/What you need to earn/).fill('At least 45,000 a year');
  await page.getByLabel('A note for yourself').fill('Talk to Dana about her first year.');

  await go(page, '/clues?open=results');
  let p = panel(page, 'Working Genius');
  await p.locator('summary').click();
  await p.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
  await p.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click();
  await p.getByRole('button', { name: 'Save and use in my reflection' }).click();
  p = panel(page, 'Myers-Briggs');
  await p.locator('summary').click();
  await p.getByLabel('Your four-letter type').fill('INFJ');
  await p.getByRole('group', { name: 'Where did this type come from?' }).getByRole('radio', { name: 'Not sure', exact: true }).check();
  await p.getByRole('button', { name: 'Save without using it' }).click();

  await go(page, '/reflection');
  for (const roleId of ['quality_engineer', 'k12_teacher']) {
    await page.getByLabel('Add a direction').selectOption(roleId);
    await page.getByRole('region', { name: 'Directions you chose' }).getByRole('button', { name: 'Add' }).click();
  }
  await page.getByLabel('A private note').fill('Work that leaves room for people.');

  await go(page, '/compare');
  await page.getByLabel('First example').selectOption('quality_engineer_a');
  await page.getByLabel('Second example').selectOption('bookkeeping_a');

  await go(page, '/taster/taster_bookkeeping/bookkeeping');
  await page.getByLabel('Which record needs checking?').fill('Record B, the payment is lower.');
  await page.getByRole('button', { name: 'Show an example approach' }).click();
  await page.getByLabel(/What would you want more of, or less of/).fill('I liked finding the mismatch.');
  await page.getByLabel('Where are you with this?').selectOption('tried');
  await page.getByRole('button', { name: 'Save what you noticed' }).click();
  await expect(page.getByText('Saved. Status: tried (self-reported).')).toBeVisible();
  await go(page, '/taster/worker_conversation/quality_engineer');
  await page.getByLabel(/Who could you ask/).fill("Sam's aunt, who works in a plant");
}
