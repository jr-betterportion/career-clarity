// Captures the review screenshots in docs/screenshots/ from the BUILT app (run `npm run build` first).
// Usage: node scripts/screenshots.mjs
// It serves dist/ itself on port 4173, drives the real screens (no planted answers except the two error
// states that need a blocked or unreadable browser store), and stops the server when done.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;
const KEY = 'careerClarity:state:v1';
// Every screen at phone size; the widest layouts again at desktop size.
const VIEWPORTS = [
  { name: 'mobile', viewport: { width: 360, height: 740 }, hasTouch: true },
  {
    name: 'desktop',
    viewport: { width: 1280, height: 800 },
    only: new Set(['explore-first-visit', 'story-top', 'library', 'clues', 'compare', 'reflection-with-results', 'next-step', 'settings', 'taster-defect-log', 'story-new-role-outlook', 'story-outlook-decline', 'compare-job-facts']),
  },
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const server = await preview({ preview: { port: 4173, strictPort: true } });
const browser = await chromium.launch();

try {
  for (const { name: size, only, ...options } of VIEWPORTS) {
    const newContext = () => browser.newContext({ ...options, baseURL: 'http://localhost:4173', reducedMotion: 'reduce' });
    const go = async (page, path) => {
      await page.goto(path);
      await page.locator('h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
    };
    /** Saves one PNG. `at` scrolls that element to the middle first; `full` captures the whole page. */
    const shot = async (page, name, { at, full = false } = {}) => {
      if (only && !only.has(name)) return;
      if (at) await at.first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.screenshot({ path: `${OUT}${size}-${name}.png`, fullPage: full });
    };
    // After an in-app navigation the new screen moves focus to its heading; wait for that, not just the address.
    const arrived = (page) => page.waitForFunction(() => document.activeElement?.tagName === 'H1');
    const yes = (page) => page.getByRole('radio', { name: 'Yes', exact: true }).first().check();
    const panel = (page, label) => page.locator('details.disclosure--panel').filter({ has: page.locator('summary', { hasText: label }) });

    // The main journey, entered through the screens.
    const context = await newContext();
    const page = await context.newPage();
    await go(page, '/');
    await shot(page, 'explore-first-visit');
    await go(page, '/questions?step=activities&n=1');
    await yes(page);
    await shot(page, 'questions-activity');
    await go(page, '/questions?step=activities&n=5');
    await yes(page);
    await go(page, '/questions?step=dislikes');
    for (const label of ['Cold calling or lots of phone time', 'Sitting at a desk all day', 'Being micromanaged']) await page.getByLabel(label, { exact: true }).check();
    await shot(page, 'questions-dislikes');

    await go(page, '/');
    await page.getByRole('button', { name: 'Start a short set of three' }).click();
    // The story was just read on Explore, so its page opens at the questions with focus on their heading.
    await page.waitForFunction(() => document.activeElement?.id === 'want');
    await shot(page, 'story-arrives-at-questions');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, 'story-top');
    const moment = page.getByRole('group', { name: 'How would this sit with you?' });
    await moment.getByRole('radio', { name: 'Draining' }).check();
    await shot(page, 'story-people-moment', { at: moment });
    await yes(page);
    await shot(page, 'story-recap-and-next', { at: page.locator('nav.set-nav') });
    for (const next of ['Read the next story', 'Read the next story', 'See what you noticed']) {
      await yes(page);
      await page.getByRole('button', { name: next }).click();
      await arrived(page);
    }
    await shot(page, 'end-of-set-worth-a-look', { at: page.locator('section[aria-labelledby=worth]') });
    await go(page, '/story/customer_support_a');
    await shot(page, 'story-job-facts-heads-up', { at: page.locator('section.facts') });
    // The BLS job outlook at the foot of the job facts: a new role that is projected to grow, then one projected to shrink.
    await go(page, '/story/plumber_a');
    await shot(page, 'story-new-role', { full: true });
    await shot(page, 'story-new-role-outlook', { at: page.getByRole('group', { name: 'Job outlook' }) });
    await go(page, '/story/bookkeeping_a');
    await shot(page, 'story-outlook-decline', { at: page.getByRole('group', { name: 'Job outlook' }) });

    await go(page, '/scenarios');
    await shot(page, 'scenarios');
    await go(page, '/scenarios?s=sc_someone_makes_time');
    await page.getByRole('group', { name: 'How would this sit with you?' }).getByRole('radio', { name: 'Energizing' }).check();
    await go(page, '/library');
    await shot(page, 'library');
    const filters = page.locator('details', { has: page.locator('summary', { hasText: 'Filter by kind of task' }) });
    if (!(await filters.evaluate((el) => el.open))) await filters.locator('summary').click();
    await page.getByRole('button', { name: 'Practical building and repair' }).click();
    await shot(page, 'library-filters-open');
    await page.getByRole('button', { name: 'Practical building and repair' }).click();
    await page.getByLabel('Search roles, opening lines and tasks').fill('zzzz');
    await page.getByRole('button', { name: 'Clear search and filters' }).first().waitFor();
    await shot(page, 'library-empty-result');

    await go(page, '/clues');
    for (const featureId of ['investigate', 'create']) {
      await page.getByLabel('Add a priority').selectOption(featureId);
      await page.getByRole('region', { name: 'What matters most' }).getByRole('button', { name: 'Add' }).click();
    }
    await shot(page, 'clues', { full: true });
    const saidYes = page.locator('details.fold', { has: page.locator('summary', { hasText: 'Said yes to' }) });
    if (!(await saidYes.evaluate((el) => el.open))) await saidYes.locator('summary').click();
    await shot(page, 'clues-section-open', { at: saidYes.locator('summary') });
    await go(page, '/reflection');
    await shot(page, 'reflection-without-results', { full: true });
    await go(page, '/clues?open=results');
    const genius = panel(page, 'Working Genius');
    await genius.locator('summary').click();
    await genius.getByRole('group', { name: 'Geniuses' }).getByRole('button', { name: 'Wonder' }).click();
    await genius.getByRole('group', { name: 'Frustrations' }).getByRole('button', { name: 'Tenacity' }).click();
    await shot(page, 'assessment-intake-panel', { at: genius });
    await genius.getByRole('button', { name: 'Save and use in my reflection' }).click();
    await go(page, '/reflection');
    for (const roleId of ['quality_engineer', 'customer_support']) {
      await page.getByLabel('Add a direction').selectOption(roleId);
      await page.getByRole('region', { name: 'Directions you chose' }).getByRole('button', { name: 'Add' }).click();
    }
    await shot(page, 'reflection-with-results', { full: true });
    const reacted = page.locator('section[aria-labelledby=your_actual_reactions]');
    if (!(await reacted.locator('details').evaluate((el) => el.open))) await reacted.locator('summary').click();
    await reacted.getByRole('button', { name: 'Edit this section' }).click();
    await shot(page, 'reflection-section-being-edited', { at: reacted.locator('summary') });
    await reacted.getByRole('button', { name: 'Done editing' }).click();
    await page.emulateMedia({ media: 'print' });
    await shot(page, 'reflection-print-layout', { full: true });
    await page.emulateMedia({ media: 'screen' });

    await go(page, '/compare');
    await page.getByLabel('First example').selectOption('quality_engineer_a');
    await page.getByLabel('Second example').selectOption('customer_support_a');
    await shot(page, 'compare', { full: true });
    await shot(page, 'compare-job-facts', { at: page.getByRole('heading', { name: 'About the job' }) });

    await go(page, '/taster/taster_bookkeeping/bookkeeping');
    await page.getByLabel('Which record needs checking?').fill('Record B, the payment is lower.');
    await shot(page, 'taster-guided');
    await go(page, '/taster/taster_quality_engineer/quality_engineer');
    await page.getByLabel('Add up the counts by').selectOption('line');
    await shot(page, 'taster-defect-log', { at: page.getByLabel('Add up the counts by') });
    await go(page, '/taster/taster_project_coordinator/project_coordinator');
    await shot(page, 'taster-dependency', { at: page.getByRole('button', { name: /^Move .+ up$/ }) });
    await go(page, '/taster/worker_conversation/quality_engineer');
    await page.getByLabel(/Who could you ask/).fill('A family friend who works in a plant');
    await shot(page, 'conversation-plan');
    await go(page, '/next');
    await shot(page, 'next-step', { full: true });

    await go(page, '/settings');
    await shot(page, 'settings');
    await page.getByRole('button', { name: 'Delete everything' }).click();
    await page.getByRole('dialog').waitFor();
    await shot(page, 'settings-delete-dialog');
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download a backup' }).click()]);
    await page.getByLabel('Backup file').setInputFiles(await backup.path());
    await page.getByRole('dialog').waitFor();
    await shot(page, 'settings-import-replace-dialog');
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await go(page, '/about');
    await shot(page, 'about-sources');
    await go(page, '/story/not_a_story');
    await shot(page, 'state-unknown-story');

    // Another tab moves ahead: the first tab is told and stops saving.
    await go(page, '/clues');
    const other = await context.newPage();
    await go(other, '/questions?step=activities&n=2');
    await yes(other);
    await page.getByText('A newer version is open in another tab.').waitFor();
    await shot(page, 'state-another-tab-notice');
    await context.close();

    // Almost nothing said: the uncertain reflection.
    const sparse = await newContext();
    const sparsePage = await sparse.newPage();
    await go(sparsePage, '/questions?step=activities&n=1');
    await sparsePage.getByRole('radio', { name: 'Not sure', exact: true }).first().check();
    await go(sparsePage, '/reflection');
    await shot(sparsePage, 'reflection-uncertain', { full: true });
    await sparse.close();

    // Storage blocked, as in some private windows.
    const blocked = await newContext();
    await blocked.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    const blockedPage = await blocked.newPage();
    await go(blockedPage, '/');
    await shot(blockedPage, 'state-memory-only-notice');
    await blocked.close();

    // A saved value that cannot be read.
    const broken = await newContext();
    await broken.addInitScript((key) => localStorage.setItem(key, '{"app":"career-clarity", broken'), KEY);
    const brokenPage = await broken.newPage();
    await go(brokenPage, '/');
    await shot(brokenPage, 'state-recovery-screen');
    await broken.close();
  }
  console.log(`${readdirSync(OUT).length} screenshots written to docs/screenshots/`);
} finally {
  await browser.close();
  await server.close();
}
