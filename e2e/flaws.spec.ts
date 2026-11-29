// Regressions for the small flaws fixed before research testing (2026-11-29).
import { buildRichProfile, choose, expect, go, saved, stories, test } from './support';

test('Compare keeps a single choice in the picker it was made in, across a reload', async ({ page }) => {
  await go(page, '/story/quality_engineer_a');
  await go(page, '/story/bookkeeping_a');
  await go(page, '/compare');
  await page.getByLabel('Second example').selectOption('bookkeeping_a');
  await page.reload();
  await expect(page.getByLabel('Second example')).toHaveValue('bookkeeping_a');
  await expect(page.getByLabel('First example')).toHaveValue('');
  await page.getByLabel('First example').selectOption('quality_engineer_a');
  await page.reload();
  await expect(page.getByLabel('First example')).toHaveValue('quality_engineer_a');
  await expect(page.getByLabel('Second example')).toHaveValue('bookkeeping_a');
  expect((await saved(page)).comparisonSecondOnly).toBeUndefined();
});

test('Compare shows every chosen name in full on a desktop screen, including two settings of one role', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // Every example met, so every name and both settings of every role are offered.
  await go(page, '/');
  await page.evaluate((ids) => localStorage.setItem('careerClarity:state:v1', JSON.stringify({ app: 'career-clarity', schemaVersion: 1, contentVersion: 'x', revision: 1, updatedAt: '2026-11-29T00:00:00.000Z', seenStoryIds: ids })), stories.map((story) => story.id));
  await go(page, '/compare');
  for (const label of ['First example', 'Second example']) {
    const tooWide = await page.getByLabel(label).evaluate((select: HTMLSelectElement) => {
      const style = getComputedStyle(select);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      // 24px is the room the native arrow takes.
      const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 24;
      return [...select.options].map((option) => option.text).filter((text) => pen.measureText(text).width > room);
    });
    expect(tooWide, label).toEqual([]);
  }
});

test('the reflection prints its sources small and whole, never on a page of their own', async ({ page }) => {
  await buildRichProfile(page);
  await go(page, '/reflection');
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 658, height: 986 }); // the printable area of A4 at 18mm margins
  const sources = await page.locator('.print-sources').evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    before: getComputedStyle(el).breakBefore,
    inside: getComputedStyle(el).breakInside,
  }));
  expect(sources.height).toBeLessThan(986 / 4);
  expect(sources).toMatchObject({ before: 'avoid', inside: 'avoid' });
});

test('words typed with their own quotation marks are not quoted twice on screen', async ({ page }) => {
  const typed = '"Quick" meetings';
  await go(page, '/questions?step=dislikes');
  await page.getByLabel(/Something else, in your own words/).fill(typed);
  await page.getByRole('button', { name: 'Add' }).click();
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  for (const path of ['/clues', '/reflection']) {
    await go(page, path);
    const text = await page.locator('main').textContent();
    expect(text, path).toContain(`"'Quick' meetings"`);
    expect(text, path).not.toContain('""');
  }
});
