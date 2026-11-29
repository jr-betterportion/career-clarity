import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, expectNoOverflow, go, mainText, outlook, OUTLOOK_ROLE_IDS, outlookSentence, roles, saved, stories, test } from './support';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const LIMIT = 'These are projections, not promises: no one can say for certain how any job will change.';
const BANNED = /AI[- ]proof|future[- ]proof|guaranteed/i;
const storiesOf = (roleId: string) => stories.filter((story) => story.roleId === roleId);

async function expectAccessible(page: Page, what: string) {
  // Same cast as e2e/quality.spec.ts: @axe-core/playwright brings its own copy of the Playwright types.
  const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(WCAG).analyze();
  expect(violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.html.slice(0, 160)}`), `axe: ${what}`).toEqual([]);
}

test('V01: each new role shows its BLS outlook, computed here from data/bls_outlook.json, with the limit and the source', async ({ page }) => {
  expect(Object.keys(outlook.roleToSoc).sort()).toEqual(roles.map((role) => role.id).sort());
  for (const roleId of OUTLOOK_ROLE_IDS) {
    const occupation = outlook.occupations[outlook.roleToSoc[roleId]];
    for (const story of storiesOf(roleId)) {
      await go(page, `/story/${story.id}`);
      const block = page.getByRole('group', { name: 'Job outlook' });
      await expect(block).toContainText(outlookSentence(roleId));
      await expect(block).toContainText(`in its "${occupation.aiExposure!.toLowerCase()}" group for exposure to AI, compared with other occupations`);
      if (occupation.combinedNote) await expect(block).toContainText(occupation.combinedNote);
      await expect(block.getByText(LIMIT)).toHaveCount(1);
      await expect(block).toContainText('Source: BLS Employment Projections 2025-35, released August 27, 2026.');
      await expect(block.getByRole('link', { name: 'BLS page about these figures' })).toHaveAttribute('href', outlook.source.url);
      // Sentences only: no badge, chip or bar inside the outlook, and it sits inside "About this job".
      await expect(block.locator('.chip, .bar, .badge')).toHaveCount(0);
      await expect(page.locator('section.facts').getByRole('group', { name: 'Job outlook' })).toHaveCount(1);
      expect(await mainText(page), story.id).not.toMatch(BANNED);
      await expectNoOverflow(page, story.id);
      await expectAccessible(page, story.id);
    }
  }
  expect((await saved(page))?.signals ?? []).toEqual([]);
});

test('V02: a shrinking occupation shows its decline as plainly as growth, and every role has an outlook', async ({ page }) => {
  const falling = roles.filter((role) => outlook.occupations[outlook.roleToSoc[role.id]].changePercent < 0);
  expect(falling.map((role) => role.id)).toContain('bookkeeping');
  for (const role of roles) {
    await go(page, `/story/${storiesOf(role.id)[0]!.id}`);
    const block = page.getByRole('group', { name: 'Job outlook' });
    await expect(block, role.id).toContainText(outlookSentence(role.id));
    if (falling.includes(role)) await expect(block).toContainText(/ to fall \d+\.\d% from 2025 to 2035/);
    expect(await mainText(page), role.id).not.toMatch(BANNED);
  }
  // Same plain sentence styling whichever way the figure points: no colour for good or bad.
  const styleOf = async (storyId: string) => {
    await go(page, `/story/${storyId}`);
    return page.getByRole('group', { name: 'Job outlook' }).evaluate((el) => [...el.querySelectorAll('p')].map((p) => [p.className, getComputedStyle(p).color, getComputedStyle(p).fontWeight, getComputedStyle(p).fontSize].join('|')).slice(0, 1).join());
  };
  expect(await styleOf('bookkeeping_a')).toBe(await styleOf('physician_assistant_a'));
});

test('V03: Compare lists the outlook under the job facts, About names the BLS source, and no page promises anything', async ({ page }) => {
  await go(page, '/story/plumber_a');
  await go(page, '/story/bookkeeping_a');
  await go(page, '/compare');
  await page.getByLabel('First example').selectOption('plumber_a');
  await page.getByLabel('Second example').selectOption('bookkeeping_a');
  const comparison = page.getByRole('region', { name: 'Comparison' });
  await expect(comparison).toContainText(outlookSentence('plumber'));
  await expect(comparison).toContainText(outlookSentence('bookkeeping'));
  await expect(comparison.getByText(LIMIT)).toHaveCount(1);
  await expectNoOverflow(page, 'compare');
  await expectAccessible(page, 'compare with outlook');
  expect(await mainText(page)).not.toMatch(BANNED);

  await go(page, '/about');
  const about = page.locator('section[aria-labelledby=outlook]');
  await expect(about).toContainText('for 2025 to 2035, released August 27, 2026');
  await expect(about).toContainText(LIMIT);
  await expect(about).toContainText('never used to suggest, sort or hide a role');
  await expect(about.getByRole('link', { name: /AI exposure categories/ })).toHaveAttribute('href', outlook.source.url);
  await expectAccessible(page, 'about');

  // The library is not sorted, filtered or labelled by outlook.
  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  expect(await mainText(page)).not.toMatch(/BLS|outlook|projected|exposure/i);
  for (const path of ['/', '/library', '/about', '/clues', '/reflection', '/next', '/scenarios', '/questions', '/settings', ...OUTLOOK_ROLE_IDS.map((id) => `/taster/taster_${id}/${id}`)]) {
    await go(page, path);
    expect(await page.locator('body').innerText(), path).not.toMatch(BANNED);
  }
});
