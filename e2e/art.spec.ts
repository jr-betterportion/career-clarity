import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { choose, expect, expectNoOverflow, go, roles, startFirstSet, test } from './support';

// The hybrid artwork (docs/DESIGN_GUIDE.md "Artwork"): decoration only, never in the way, still once settled.
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page, what: string) {
  // Same cast as e2e/quality.spec.ts: @axe-core/playwright brings its own copy of the Playwright types.
  const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(WCAG).analyze();
  expect(violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.html.slice(0, 160)}`), `axe: ${what}`).toEqual([]);
}

/** Every piece of art on the page: hidden from assistive technology, holding no text and nothing focusable. */
async function expectDecorative(page: Page, selector: string, what: string) {
  const art = page.locator(selector);
  expect(await art.count(), `art on ${what}`).toBeGreaterThan(0);
  const facts = await art.evaluateAll((nodes) => nodes.map((el) => ({ hidden: el.getAttribute('aria-hidden'), text: el.textContent?.trim(), focusable: el.querySelectorAll('a, button, input, [tabindex]').length, drawn: el.getBoundingClientRect().height })));
  for (const fact of facts) expect(fact, what).toEqual({ hidden: 'true', text: '', focusable: 0, drawn: expect.any(Number) });
  expect(facts.every((fact) => fact.drawn > 0), `art has height on ${what}`).toBe(true);
}

/** Art animations still running or filling (the context reduces motion unless a test says otherwise). */
const artAnimations = (page: Page) => page.evaluate(() => document.getAnimations().filter((animation) => ((animation.effect as KeyframeEffect | null)?.target as Element | null)?.closest('.art, .answer-pen')).length);

test('A01: art sits in its own band on Explore, library cards and a story, hidden from screen readers, and passes axe', async ({ page }) => {
  await go(page, '/');
  await expectDecorative(page, '.art-hero', 'Explore first visit');
  await expectAccessible(page, 'Explore first visit with art');

  await go(page, '/library');
  await expectDecorative(page, '.card-art', 'library cards');
  // One tile per card, for every card shown.
  expect(await page.locator('.story-card .card-art').count()).toBe(await page.locator('.story-card').count());
  await expectAccessible(page, 'library with art');

  await go(page, '/story/plumber_a');
  await expectDecorative(page, '.art-story', 'a story page');
  await expectAccessible(page, 'story with art');

  // The band never sits behind the text: the role heading starts below it.
  const band = (await page.locator('.art-story').boundingBox())!;
  const heading = (await page.locator('main h1').boundingBox())!;
  expect(heading.y).toBeGreaterThanOrEqual(band.y + band.height);
});

test('A02: no sideways scroll at 360px on the pages with art', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/', '/library', '/story/quality_engineer_a', '/story/firefighter_b', '/reflection', '/clues', '/compare']) {
    await go(page, path);
    await expectNoOverflow(page, `${path} at 360px`);
  }
});

test('A03: with reduced motion the art is in its final state at once, and nothing animates', async ({ page }) => {
  await go(page, '/');
  expect(await artAnimations(page)).toBe(0);
  const tiles = await page.locator('.art-hero .tl').evaluateAll((nodes) => nodes.map((el) => [getComputedStyle(el).opacity, getComputedStyle(el).transform]));
  expect(tiles.every(([opacity, transform]) => opacity === '1' && transform === 'none')).toBe(true);
  expect(await page.locator('.art-hero .ln').first().evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset))).toBe(0);

  await startFirstSet(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.locator('.art-story .ln').evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset))).toBe(0);
  expect(await page.locator('.art-story .dot').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  const pen = page.getByRole('group', { name: 'Look for a pattern in a recurring defect' }).locator('.option:has(:checked) .answer-pen');
  expect(await pen.evaluate((el) => [getComputedStyle(el).opacity, parseFloat(getComputedStyle(el.querySelector('path')!).strokeDashoffset)])).toEqual(['1', 0]);
  // Moving on draws no leaving line at all.
  await page.getByRole('button', { name: 'Read the next story' }).click();
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  expect(await page.locator('.art-story .leave').evaluateAll((nodes) => nodes.filter((el) => getComputedStyle(el).display !== 'none').length)).toBe(0);
  expect(await artAnimations(page)).toBe(0);
});

test('A04: with motion on, answering and moving on never wait for the art', async ({ freshContext, watch }) => {
  const context = await freshContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  watch.page(page, 'motion');
  await startFirstSet(page);
  const group = page.getByRole('group', { name: 'Look for a pattern in a recurring defect' });
  const next = page.getByRole('button', { name: 'Read the next story' });

  // The same pen underlines whichever answer is chosen: nothing about it depends on the answer.
  const pens: string[] = [];
  for (const answer of ['No', 'Not sure', 'Yes']) {
    await group.getByRole('radio', { name: answer, exact: true }).check();
    // The underline is still drawing, and the way on is already usable.
    expect(await artAnimations(page)).toBeGreaterThan(0);
    await expect(next).toBeEnabled({ timeout: 50 });
    pens.push(await group.locator('.option:has(:checked) .answer-pen').evaluate((el) => el.outerHTML));
  }
  expect(new Set(pens).size).toBe(1);

  await next.click();
  // The next story is there straight away, while the thread is still pulling through.
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible({ timeout: 1000 });
  await expect(page.locator('.art-story .leave')).toHaveCount(1);
  expect(await artAnimations(page)).toBeGreaterThan(0);
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Read the next story' })).toBeEnabled({ timeout: 50 });

  // And it settles: once drawn, nothing is left running.
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length), { timeout: 6000 }).toBe(0);
});

test('A05: every role has its own art on its story page', async ({ page }) => {
  const shapes = new Set<string>();
  for (const role of roles) {
    await go(page, `/story/${role.id}_a`);
    shapes.add(await page.locator('.art-story path.ln').last().getAttribute('d') ?? '');
  }
  expect(shapes.size).toBe(roles.length);
});
