import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { buildRichProfile, download, expect, expectNoOverflow, go, panel, saved, seed, test } from './support';

// Every route, opened by address (so each one is also a direct-route refresh on the built output).
const ROUTES = [
  '/',
  '/story/quality_engineer_a',
  '/story/customer_support_a',
  '/story/campus_minister_b',
  '/library',
  '/questions',
  '/questions?step=conditions',
  '/questions?step=dislikes',
  '/scenarios',
  '/scenarios?s=all',
  '/clues',
  '/clues?open=results',
  '/compare',
  '/reflection',
  '/next',
  '/taster/taster_quality_engineer/quality_engineer',
  '/taster/taster_project_coordinator/project_coordinator',
  '/taster/taster_bookkeeping/bookkeeping',
  '/taster/taster_campus_minister/campus_minister',
  '/taster/worker_conversation/quality_engineer',
  '/settings',
  '/about',
  '/story/not_a_story',
  '/taster/nope/nope',
  '/nowhere/at/all',
];
const EMPTY_ROUTES = ['/', '/clues', '/compare', '/reflection', '/next', '/settings', '/scenarios?s=all', '/taster/taster_social_worker/social_worker'];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectSoundPage(page: Page, what: string) {
  await expect(page.locator('h1'), `${what}: one h1`).toHaveCount(1);
  expect(await page.title(), `${what}: title`).toMatch(/.+ - Career Clarity$/);
  await expectNoOverflow(page, what);
  const layout = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const visible = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const controls = [...document.querySelectorAll('button, a, input, select, textarea, summary')].filter(visible);
    return {
      // A control that sticks out of the page sideways is clipped, even when the page itself does not scroll.
      clipped: controls
        .filter((el) => !el.closest('.table-wrap') && !el.matches('.skip-link'))
        .map((el) => ({ rect: el.getBoundingClientRect(), name: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40) }))
        .filter(({ rect }) => rect.left < -0.5 || rect.right > width + 0.5)
        .map(({ name }) => name),
      bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
      smallText: [...document.querySelectorAll('main *, header *, footer *')].filter((el) => visible(el) && [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < 14).length,
      smallTargets: [...document.querySelectorAll('button, .btn, summary, .option, .checklist__row, .primary-nav a, .header-link, .site-footer a, .link-list a, .field input, .field select, .field textarea')]
        .filter(visible)
        .map((el) => ({ rect: el.getBoundingClientRect(), name: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40) }))
        .filter(({ rect }) => rect.height < 43.5 || rect.width < 43.5)
        .map(({ name, rect }) => `${name} ${Math.round(rect.width)}x${Math.round(rect.height)}`),
      brokenImages: [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).length,
    };
  });
  expect(layout.clipped, `${what}: controls clipped at the side`).toEqual([]);
  expect(layout.bodyFont, `${what}: body text size`).toBeGreaterThanOrEqual(16);
  expect(layout.smallText, `${what}: text under 14px`).toBe(0);
  expect(layout.smallTargets, `${what}: targets under 44px`).toEqual([]);
  expect(layout.brokenImages, `${what}: broken images`).toBe(0);
}

async function expectAccessible(page: Page, what: string) {
  // @axe-core/playwright brings its own copy of the Playwright types (1.65 against the pinned 1.64), so the
  // same runtime page object needs a cast to satisfy the compiler.
  const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(WCAG).analyze();
  expect(violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.html.slice(0, 160)}`), `axe: ${what}`).toEqual([]);
}

test('Q01 Q03 Q05: every route of the built app loads by address with one h1, no sideways overflow, no clipped control, no console error and no failed request', async ({ page, freshContext, watch, request, baseURL }) => {
  // Q05: the built index uses absolute asset paths, and each asset is really served with the right type.
  const index = await (await request.get('/')).text();
  const assets = [...index.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((match) => match[1]!);
  expect(assets.length).toBeGreaterThanOrEqual(2);
  for (const asset of assets) {
    expect(asset, 'asset paths are absolute, so deep links can load them').toMatch(/^\/assets\//);
    const response = await request.get(asset);
    expect(response.status(), asset).toBe(200);
    expect(response.headers()['content-type'], asset).toMatch(asset.endsWith('.js') ? /javascript/ : /css/);
  }
  expect(index).not.toMatch(/https?:\/\//); // nothing is loaded from another host
  // A deep link with no file behind it still gets the app (the single-page fallback).
  const deep = await request.get('/story/registered_nurse_b');
  expect(deep.status()).toBe(200);
  expect(await deep.text()).toBe(index);

  // With nothing saved.
  const context = await freshContext();
  const empty = await context.newPage();
  watch.page(empty, 'empty');
  for (const route of EMPTY_ROUTES) {
    await go(empty, route);
    await expectSoundPage(empty, `empty ${route}`);
  }

  // With a full profile.
  await buildRichProfile(page);
  const fontsBefore = await page.evaluate(() => performance.getEntriesByType('resource').filter((entry) => entry.name.endsWith('.woff2')).map((entry) => entry.name));
  expect(fontsBefore.length).toBeGreaterThan(0);
  for (const font of fontsBefore) expect(font.startsWith(`${baseURL}/assets/`), font).toBe(true); // self-hosted fonts
  const before = await saved(page);
  for (const route of ROUTES) {
    await go(page, route);
    await expectSoundPage(page, route);
    await page.reload(); // Q05: refresh on the route itself
    await expect(page.locator('h1')).toHaveCount(1);
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(route);
  }
  // Opened states that change the layout.
  await go(page, '/clues?open=results');
  for (const label of ['Working Genius', 'Myers-Briggs', 'CliftonStrengths', 'O*NET Interest Profiler']) {
    const p = panel(page, label);
    await p.locator('summary').click();
    const edit = p.getByRole('button', { name: 'Edit' });
    if (await edit.isVisible()) await edit.click();
    await expectSoundPage(page, `intake panel ${label}`);
  }
  await go(page, '/story/customer_support_a');
  await page.getByText('More job facts').click();
  await page.getByText('Sources for this example').click();
  await expectSoundPage(page, 'story with every disclosure open');
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectSoundPage(page, 'delete dialog');
  const box = (await page.getByRole('dialog').boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  // Opening pages by address changed nothing that was saved, apart from the record of stories opened.
  const after = await saved(page);
  expect({ ...after, seenStoryIds: [], revision: 0, updatedAt: '' }).toEqual({ ...before, seenStoryIds: [], revision: 0, updatedAt: '' });
});

test('Q02: automated accessibility scan (WCAG 2.0 to 2.2, A and AA) of every route, the open dialogs and the intake panels', async ({ page, freshContext, watch }) => {
  const context = await freshContext();
  const empty = await context.newPage();
  watch.page(empty, 'empty');
  for (const route of EMPTY_ROUTES) {
    await go(empty, route);
    await expectAccessible(empty, `empty ${route}`);
  }

  await buildRichProfile(page);
  for (const route of ROUTES) {
    await go(page, route);
    await expectAccessible(page, route);
  }

  // Intake panels: saved view and edit form, including a form showing an error.
  await go(page, '/clues?open=results');
  for (const label of ['Working Genius', 'Myers-Briggs', 'CliftonStrengths', 'O*NET Interest Profiler']) {
    const p = panel(page, label);
    await p.locator('summary').click();
    await expectAccessible(page, `intake panel ${label}`);
    const edit = p.getByRole('button', { name: 'Edit' });
    if (await edit.isVisible()) {
      await edit.click();
      await expectAccessible(page, `intake form ${label}`);
    }
  }
  const mb = panel(page, 'Myers-Briggs');
  await mb.locator('summary').click();
  if (!(await mb.getByLabel('Your four-letter type').isVisible())) await mb.getByRole('button', { name: 'Edit' }).click();
  await mb.getByLabel('Your four-letter type').fill('abcd');
  await mb.getByRole('button', { name: 'Save and use in my reflection' }).click();
  await expect(mb.getByText('That is not a four-letter type. Use letters like INFJ.')).toBeVisible();
  await expect(mb.getByLabel('Your four-letter type')).toHaveAttribute('aria-invalid', 'true');
  await expectAccessible(page, 'intake form with an error');

  // Disclosures, the why prompt, an Undo toast and the print layout.
  await go(page, '/clues');
  const closed = page.locator('main details:not(.disclosure--panel):not([open]) > summary');
  while (await closed.count()) await closed.first().click();
  await expectAccessible(page, 'My clues with everything open');
  await go(page, '/story/quality_engineer_a');
  await page.getByRole('group', { name: 'Check measurements against a specification' }).getByText('Say why (optional)').click();
  await page.getByText('More job facts').click();
  await page.getByText('Sources for this example').click();
  await expectAccessible(page, 'story with the why prompt and sources open');
  await go(page, '/next');
  await page.locator('main details > summary').first().click();
  await expectAccessible(page, 'Next step with a check-in open');
  await go(page, '/questions?step=dislikes');
  await page.getByRole('button', { name: /^Remove:/ }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  await expectAccessible(page, 'Undo toast');
  await page.getByRole('button', { name: 'Undo' }).click();

  // Dialogs.
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('dialog', { name: /Delete everything/ })).toBeVisible();
  await expectAccessible(page, 'delete dialog');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  const backup = await download(page, page.getByRole('button', { name: 'Download a backup' }));
  await page.getByLabel('Backup file').setInputFiles(backup.path);
  await expect(page.getByRole('dialog', { name: 'Replace what is on this browser?' })).toBeVisible();
  await expectAccessible(page, 'import dialog');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByLabel('Backup file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{nope') });
  await expect(page.getByText('That file is not a Career Clarity backup.')).toBeVisible();
  await expectAccessible(page, 'settings with an import error');
});

test('Q02 Q01: the core path works with the keyboard alone, focus is always visible and never sits under the tab bar', async ({ page }) => {
  const mobile = page.viewportSize()!.width < 768;
  /** The focused element, described the way a person would name it, with whether it can be seen. */
  const focused = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const rect = el.getBoundingClientRect();
      const nav = document.querySelector('.primary-nav')!;
      const navRect = nav.getBoundingClientRect();
      const navFixed = getComputedStyle(nav).position === 'fixed';
      const inNav = !!el.closest('.primary-nav');
      const label = el.getAttribute('aria-label') || (el as HTMLInputElement).labels?.[0]?.textContent || el.textContent || '';
      const style = getComputedStyle(el);
      // Radios and checkboxes are covered by their styled option, which carries the focus ring.
      const ringHost = el.matches('input[type=radio], input[type=checkbox]') ? (el.closest('label') ?? el) : el;
      const ring = getComputedStyle(ringHost);
      return {
        tag: el.tagName,
        type: el.getAttribute('type'),
        value: (el as HTMLInputElement).value,
        label: label.trim().replace(/\s+/g, ' '),
        inNav,
        underBar: navFixed && !inNav && rect.bottom > navRect.top + 1 && rect.top < navRect.bottom,
        offScreen: rect.bottom < 0 || rect.top > window.innerHeight || rect.width === 0,
        hasRing: (ring.outlineStyle !== 'none' && parseFloat(ring.outlineWidth) > 0) || ring.boxShadow !== 'none' || (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0),
      };
    });
  let steps = 0;
  /** Presses Tab until the focused control matches, checking every stop on the way. */
  const tabTo = async (match: (info: NonNullable<Awaited<ReturnType<typeof focused>>>) => boolean, what: string, max = 150) => {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press('Tab');
      const info = await focused();
      if (!info) continue;
      steps++;
      expect(info.underBar, `focus hidden under the tab bar: ${info.tag} "${info.label}"`).toBe(false);
      expect(info.offScreen, `focus off screen: ${info.tag} "${info.label}"`).toBe(false);
      expect(info.hasRing, `no visible focus on ${info.tag} "${info.label}"`).toBe(true);
      if (match(info)) return info;
    }
    throw new Error(`keyboard could not reach: ${what}`);
  };
  const named = (name: string) => (info: { label: string }) => info.label === name;

  // Skip link first, then the story, a reaction to the people moment and to an activity, and on to story 2.
  await go(page, '/');
  await page.keyboard.press('Tab');
  expect((await focused())!.label).toBe('Skip to content');
  await tabTo(named('Start a short set of three'), 'Start');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/story/quality_engineer_a');
  await expect(page.locator('h1')).toBeFocused();
  await tabTo((info) => info.type === 'radio' && ['draining', 'fine', 'energizing', 'not_sure'].includes(info.value), 'people-moment options');
  await page.keyboard.press('Space');
  await tabTo((info) => info.type === 'radio' && info.value === 'yes', 'first activity options');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight'); // arrow keys move between the options of one question
  expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value + ':' + (document.activeElement as HTMLInputElement).checked)).toBe('no:true');
  await page.keyboard.press('ArrowLeft');
  expect(page.url()).toContain('/story/quality_engineer_a'); // choosing never navigates
  await tabTo(named('Read the next story'), 'Read the next story');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Story 2 of 3')).toBeVisible();
  let state = await saved(page);
  expect(state.signals).toMatchObject([{ featureId: 'investigate', scope: 'quality_engineer_a', answer: 'yes' }]);
  expect(Object.keys(state.workplaceReactions)).toEqual(['pm_quality_engineer_a']);

  // A second answer so there are two things to rank, then My clues through the primary navigation.
  await tabTo((info) => info.type === 'radio' && info.value === 'draining', 'second story people moment');
  await tabTo((info) => info.type === 'radio' && info.value === 'yes', 'second story activity');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  state = await saved(page);
  expect(state.signals).toHaveLength(2);
  const [first, second] = state.signals.map((signal: { featureId: string }) => signal.featureId) as [string, string];
  expect(second, 'the second story starts with a different kind of activity').not.toBe(first);
  const label = (featureId: string): string => seed.activityFeatures.find((feature: { id: string }) => feature.id === featureId).label;
  await page.keyboard.press('Shift+Tab');
  await tabTo((info) => info.inNav && info.label === 'My clues', 'My clues in the navigation', 300);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/clues');
  await expect(page.locator('h1')).toBeFocused();

  // Priorities: add two with the select and reorder them, all from the keyboard.
  for (const featureId of [first, second]) {
    await tabTo(named('Add a priority'), 'Add a priority');
    await page.keyboard.type(label(featureId).slice(0, 8)); // type-ahead in a native select
    await expect(page.getByLabel('Add a priority')).toHaveValue(featureId);
    await page.keyboard.press('Tab');
    expect((await focused())!.label).toBe('Add');
    await page.keyboard.press('Enter');
  }
  expect((await saved(page)).priorities).toEqual([first, second]);
  const moveUp = await tabTo(named(`Move ${label(second)} up`), 'Move the second priority up', 300);
  await page.keyboard.press('Enter');
  expect((await saved(page)).priorities).toEqual([second, first]);
  expect((await focused())!.label).toBe(moveUp.label); // focus stays on the button that was pressed
  await expect(page.getByText(/is now priority 1 of 2\./)).toBeVisible(); // and the move is announced
  await page.keyboard.press('Enter'); // already first: nothing changes, focus is not lost
  expect((await saved(page)).priorities).toEqual([second, first]);
  expect((await focused())!.label).toBe(moveUp.label);

  // Settings: a download and the delete dialog from the keyboard. Focus goes into the dialog, stays there, and comes back.
  await tabTo((info) => info.label === 'Settings and your data' || info.label === 'Settings', 'a Settings link', 400);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/settings');
  await expect(page.locator('h1')).toBeFocused();
  await tabTo(named('Download a backup'), 'Download a backup');
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(file.suggestedFilename()).toMatch(/^career-clarity-backup-.*\.json$/);
  await tabTo(named('Delete everything'), 'Delete everything');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  // A native modal dialog makes the page behind it inert: Tab moves through the dialog's own controls and the
  // browser's own toolbar (seen here as no element focused), never to a control of the page underneath.
  const inDialog: string[] = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => (document.activeElement === document.body || !document.activeElement ? 'browser' : document.activeElement.closest('dialog') ? 'dialog' : 'page'));
    expect(where, 'focus never reaches the page behind the dialog').not.toBe('page');
    if (where === 'dialog') {
      const info = (await focused())!;
      expect(info.hasRing, `no visible focus on ${info.label}`).toBe(true);
      inDialog.push(info.label);
    }
  }
  expect(new Set(inDialog)).toEqual(new Set(['Cancel', 'Download a backup first', 'Delete everything']));
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Delete everything' })).toBeFocused();
  expect((await saved(page)).priorities).toEqual([second, first]); // nothing was deleted
  expect(steps).toBeGreaterThan(60);
  if (mobile) expect(await page.evaluate(() => getComputedStyle(document.querySelector('.primary-nav')!).position)).toBe('fixed');
});
