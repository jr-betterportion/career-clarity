import { choose, expect, go, mainText, roles, saved, seed, stories, test, worthALookTitles } from './support';

const saidSoFar = (page: import('@playwright/test').Page) => page.locator('div[role=status]', { has: page.getByRole('heading', { name: 'What you have said so far' }) });
const bucket = (page: import('@playwright/test').Page, title: string) => page.locator('section', { has: page.getByRole('heading', { name: title, exact: true, level: 3 }) }).last();
const answerPrompt = async (page: import('@playwright/test').Page, featureId: string, option: string) => {
  const n = seed.activityFeatures.findIndex((feature: { id: string }) => feature.id === featureId) + 1;
  await go(page, `/questions?step=activities&n=${n}`);
  await page.getByRole('radio', { name: option, exact: true }).check();
};

test('P05 P06 P07: a No, an unfamiliar No, an edited Yes and a story-specific answer each say the right thing on screen', async ({ page }) => {
  // P05: a plain No is kept as a concern about interest, needs no why, and hides nothing.
  await answerPrompt(page, 'reconcile', 'No');
  expect((await saved(page)).signals).toMatchObject([{ featureId: 'reconcile', scope: 'global', answer: 'no', reason: null }]);
  await go(page, '/clues');
  await expect(bucket(page, 'Said no to')).toContainText('Checking details');
  await expect(bucket(page, 'Said no to')).toContainText('You said No in general.');
  await go(page, '/story/quality_engineer_a');
  await expect(saidSoFar(page)).toContainText('You said No to "Checking details" in general. Here that is: "Check measurements against a specification".');
  expect(await mainText(page)).not.toMatch(/not able|unable|cannot do|not good at|lack the|not suited|ruled out/i);
  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length); // no career silently excluded

  // P05: the same No explained as unfamiliarity stops counting against the example and becomes a question.
  await go(page, '/questions?step=activities&n=7');
  await page.getByText('Say why (optional)').click();
  await page.getByRole('radio', { name: 'I have not tried it, so I cannot tell' }).check();
  await expect(page.getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  await go(page, '/story/quality_engineer_a');
  await expect(saidSoFar(page)).toContainText('You said No to "Checking details" in general, because it is unfamiliar. Here that is: "Check measurements against a specification".');
  await expect(saidSoFar(page)).not.toContainText('You said No to "Checking details" in general. Here'); // the plain No is no longer what the page says
  await go(page, '/clues');
  await expect(bucket(page, 'Said no to')).not.toContainText('Checking details');
  await expect(bucket(page, 'Questions to test')).toContainText('Checking details');
  await expect(bucket(page, 'Questions to test')).toContainText(/unfamiliar/);

  // The same for "I have not learned how to do it yet": a skill gap is not a dislike or an inability.
  await go(page, '/questions?step=activities&n=7');
  await page.locator('summary', { hasText: 'Why:' }).click();
  await page.getByRole('radio', { name: 'I have not learned how to do it yet' }).check();
  await go(page, '/clues');
  await expect(bucket(page, 'Said no to')).not.toContainText('Checking details');
  await expect(bucket(page, 'Questions to test')).toContainText('Checking details');
  expect(await mainText(page)).not.toMatch(/not able|unable|cannot do|not good at|weakness/i);

  // P06: Yes, ranked first, then changed to Not sure: the reason and the priority both go.
  await answerPrompt(page, 'investigate', 'Yes');
  await go(page, '/clues');
  await page.getByLabel('Add a priority').selectOption('investigate');
  await page.getByRole('region', { name: 'What matters most' }).getByRole('button', { name: 'Add' }).click();
  expect((await saved(page)).priorities).toEqual(['investigate']);
  await expect(page.getByRole('list', { name: 'Your priorities' })).toContainText('Investigating problems');
  expect(await worthALookTitles(page)).toContain('Quality engineer');
  await go(page, '/story/quality_engineer_a');
  await expect(saidSoFar(page)).toContainText('You said Yes to "Investigating problems" in general. Here that is: "Look for a pattern in a recurring defect".');

  // P07: a story-specific answer changes that story only; the general answer still shows in the other setting.
  const pattern = page.getByRole('group', { name: 'Look for a pattern in a recurring defect' });
  await expect(pattern.getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  await expect(pattern).toContainText('This is your general answer. Choosing here changes it for this example only.');
  await choose(page, 'Look for a pattern in a recurring defect', 'No');
  await choose(page, 'Look for a pattern in a recurring defect', 'No'); // answering twice is one answer, not two votes
  await expect(saidSoFar(page)).toContainText('You said No to "Look for a pattern in a recurring defect".'); // quoted as the story words it
  await expect(saidSoFar(page)).not.toContainText('You said Yes to "Investigating problems"');
  let investigate = (await saved(page)).signals.filter((s: { featureId: string }) => s.featureId === 'investigate');
  expect(investigate.map((s: { scope: string; answer: string }) => [s.scope, s.answer]).sort()).toEqual([['global', 'yes'], ['quality_engineer_a', 'no']]);
  await go(page, '/story/quality_engineer_b');
  const missing = page.getByRole('group', { name: 'Identify what evidence is still missing' });
  await expect(missing.getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  await expect(saidSoFar(page)).toContainText('You said Yes to "Investigating problems" in general. Here that is: "Identify what evidence is still missing".');
  await go(page, '/clues');
  await expect(bucket(page, 'Yes in one place, no in another')).toContainText('Investigating problems');

  // P06: the edit. Clear the story answer first so only the general one is in play.
  await go(page, '/story/quality_engineer_a');
  await page.getByRole('button', { name: 'Clear answer: Look for a pattern in a recurring defect' }).click();
  await answerPrompt(page, 'investigate', 'Not sure');
  const state = await saved(page);
  expect(state.priorities).toEqual([]);
  investigate = state.signals.filter((s: { featureId: string }) => s.featureId === 'investigate');
  expect(investigate.map((s: { scope: string; answer: string }) => [s.scope, s.answer])).toEqual([['global', 'not_sure']]);
  await go(page, '/story/quality_engineer_a');
  await expect(page.getByText('You said Yes to "Investigating problems"')).toHaveCount(0);
  await go(page, '/clues');
  await expect(bucket(page, 'Said yes to')).not.toContainText('Investigating problems');
  await expect(bucket(page, 'Not sure or skipped')).toContainText('Investigating problems');
  await expect(page.getByRole('region', { name: 'What matters most' })).toContainText('Nothing to rank yet.');
  expect(await worthALookTitles(page)).toEqual([]);
  await expect(page.getByText('There is not enough to go on yet.')).toBeVisible();
});

test('P08 D01: a liked supporting task suggests nothing; priority order changes a mixed example as documented and survives a reload', async ({ page }) => {
  // "Discuss findings with the production team" is a supporting task in this story, not one of its distinctive ones.
  const qe = stories.find((story) => story.id === 'quality_engineer_a') as (typeof stories)[number] & { discoveryActivityFeatureIds: string[] };
  expect(qe.discoveryActivityFeatureIds).toEqual(['investigate', 'reconcile']);
  await go(page, '/story/quality_engineer_a');
  await choose(page, 'Discuss findings with the production team', 'Yes');
  await expect(saidSoFar(page)).toContainText('You said Yes to "Discuss findings with the production team".');
  await expect(saidSoFar(page).locator('li')).toHaveCount(1); // only what was answered is listed; nothing is claimed about the other two
  await go(page, '/clues');
  await expect(bucket(page, 'Said yes to')).toContainText('Explaining ideas'); // the reaction is kept and shown
  expect(await worthALookTitles(page)).toEqual([]);
  await expect(page.getByText('There is not enough to go on yet.')).toBeVisible();

  // A mixed example: Yes to one distinctive activity, No to the other. Unranked they cancel out (weights 1 and 1).
  // The graphic designer example is used because, with 24 roles, more than five roles have investigating without
  // checking details, so the quality engineer example can turn positive and still sit below the five that are listed.
  const designer = stories.find((story) => story.id === 'graphic_designer_a')!;
  expect(designer.discoveryActivityFeatureIds).toEqual(['create', 'explain']);
  await answerPrompt(page, 'create', 'Yes');
  await answerPrompt(page, 'explain', 'No');
  await go(page, '/clues');
  const unranked = await worthALookTitles(page);
  expect(unranked.length).toBeGreaterThan(0);
  expect(unranked).not.toContain('Graphic designer');

  // Ranked Yes first (weights 4 and 3): the mixed example turns positive and is suggested.
  const priorities = page.getByRole('region', { name: 'What matters most' });
  for (const featureId of ['create', 'explain']) {
    await page.getByLabel('Add a priority').selectOption(featureId);
    await priorities.getByRole('button', { name: 'Add' }).click();
  }
  expect((await saved(page)).priorities).toEqual(['create', 'explain']);
  expect(await worthALookTitles(page)).toContain('Graphic designer');
  const signalsBefore = (await saved(page)).signals;

  // Ranked No first (weights 3 and 4 the other way): the same example turns negative and drops out.
  await page.getByRole('button', { name: 'Move Explaining ideas up' }).click();
  await expect(page.getByText('Explaining ideas is now priority 1 of 2.')).toBeVisible();
  expect((await saved(page)).priorities).toEqual(['explain', 'create']);
  expect(await worthALookTitles(page)).toEqual(unranked);
  expect((await saved(page)).signals).toEqual(signalsBefore); // reordering changes weighting, never an answer

  // D01: the order survives a reload, and putting it back restores the suggestion.
  await page.reload();
  await expect(page.getByRole('list', { name: 'Your priorities' }).locator('li').first()).toContainText('Explaining ideas');
  await page.getByRole('button', { name: 'Move Creating and revising up' }).click();
  expect(await worthALookTitles(page)).toContain('Graphic designer');
  expect(await mainText(page)).not.toMatch(/\d\s?%/);
});

test('P10: library search, filters, reset, empty result, both settings of a role and honest occupation mapping', async ({ page }) => {
  const haystack = (story: (typeof stories)[number] & { hook?: string }) => [roles.find((r) => r.id === story.roleId)!.title, story.setting, story.hook, ...story.activities.map((a) => a.label)].join('\n').toLowerCase();
  const matching = (word: string) => stories.filter((story) => haystack(story).includes(word)).length;
  const withFeature = (featureId: string) => stories.filter((story) => story.activities.some((a) => a.featureId === featureId)).length;

  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  await expect(page.getByText(`Showing all ${stories.length} examples`)).toBeVisible();
  await expect(page.locator('article').filter({ hasText: 'Illustrative example' })).toHaveCount(stories.length);

  const search = page.getByLabel('Search roles, opening lines and tasks');
  await search.fill('clinic');
  expect(matching('clinic')).toBeGreaterThan(0);
  await expect(page.locator('article')).toHaveCount(matching('clinic'));
  await expect(page.getByText(`${matching('clinic')} of ${stories.length} examples match`)).toBeVisible();
  expect(page.url()).not.toContain('clinic');

  await search.fill('');
  // On a phone the filters are behind a disclosure; from 768px it stands open.
  const filters = page.locator('details', { has: page.locator('summary', { hasText: 'Filter by kind of task' }) });
  if (!(await filters.evaluate((el: HTMLDetailsElement) => el.open))) await filters.locator('summary').click();
  const filter = page.getByRole('button', { name: 'Practical building and repair' });
  await filter.click();
  await expect(filters.locator('summary')).toContainText('Filter by kind of task (1 on)');
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('article')).toHaveCount(withFeature('build_repair'));
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(filter).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('article')).toHaveCount(stories.length);

  await search.fill('zzzz');
  await expect(page.getByRole('heading', { name: 'No examples match "zzzz".' })).toBeVisible();
  await expect(page.locator('article')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(page.locator('article')).toHaveCount(stories.length);
  await expect(search).toHaveValue('');

  // Both settings of one role are listed, and each links to the other.
  await search.fill('K-12 teacher');
  const cards = page.locator('article');
  await expect(cards).toHaveCount(2);
  const [a, b] = stories.filter((story) => story.roleId === 'k12_teacher');
  expect(a!.setting).not.toBe(b!.setting);
  await expect(cards.nth(0)).toContainText(a!.setting);
  await expect(cards.nth(1)).toContainText(b!.setting);
  await cards.nth(0).getByRole('link').click();
  await page.waitForURL(`**/story/${a!.id}`);
  await page.getByRole('link', { name: /Read the same role in another setting/ }).click();
  await page.waitForURL(`**/story/${b!.id}`);
  await expect(page.locator('main')).toContainText(b!.setting);

  // The role is mapped to a broader occupation, and the page says so instead of implying an exact match.
  await expect(page.locator('section.facts')).toContainText(/Figures are for Secondary School Teachers[^.]*, the closest O\*NET occupation; this role can differ\./);
  await page.getByText('Sources for this example').click();
  await expect(page.getByText(/That is a broader occupation than this role, so details can differ\./)).toBeVisible();

  // Back returns to the same filtered list.
  await page.goBack();
  await page.goBack();
  await expect(page.locator('article')).toHaveCount(2);
});
