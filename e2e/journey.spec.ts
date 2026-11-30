import { choose, expect, expectNoFigureAboutThePerson, go, mainText, onet, publishedShare, readOnFromFirstStory, rev4, roles, saved, startFirstSet, stories, test, worthALookTitles } from './support';

const roleOf = (storyId: string) => stories.find((story) => story.id === storyId)!.roleId;

test('P01 P02 P03 P09 P18 D01 R10: first visit, guided set of three, stable session, resume and navigation', async ({ page }) => {
  const visited: string[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) visited.push(frame.url());
  });

  // P01: a whole story before any question, no sign-in, and both ways on work.
  await go(page, '/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByText('Seven-forty, and the overnight report is already waiting')).toBeVisible();
  await expect(page.getByText('On Thursday nothing failed inspection on that line')).toBeVisible(); // the last paragraph: the story is complete
  await expect(page.getByText('Illustrative example - not an employee interview')).toBeVisible();
  await expect(page.locator('main input, main select, main textarea')).toHaveCount(0);
  expect(await mainText(page)).not.toMatch(/sign in|log in|create an account|password/i);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);

  // R10: brand, self-hosted fonts, footer.
  await expect(page.locator('footer')).toContainText('Career Clarity by Better Portion');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 241, 231)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('h1')!).fontFamily)).toContain('Lora Variable');
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Work Sans Variable');
  expect(await page.evaluate(() => document.fonts.check('16px "Lora Variable"') && document.fonts.check('16px "Work Sans Variable"'))).toBe(true);

  await page.getByRole('link', { name: 'Browse all examples' }).first().click();
  await page.waitForURL('**/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  await page.goBack();
  await page.waitForURL(/\/$/);

  // P02: the set starts with the story just read; the other two are not chosen until the person moves on.
  expect(await startFirstSet(page)).toEqual(['quality_engineer_a']);

  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  await expect(page.getByRole('heading', { name: 'What you have said so far' })).toBeVisible();

  // P03: a No needs no why; opening and closing the why keeps the No; a reason can be added later; Skip works.
  const measure = page.getByRole('group', { name: 'Check measurements against a specification' });
  await choose(page, 'Check measurements against a specification', 'No');
  await measure.getByText('Say why (optional)').click();
  await expect(measure.getByRole('group', { name: 'What is behind the No?' })).toBeVisible();
  await measure.locator('summary').click(); // dismissed without choosing
  await expect(measure.getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  let signals = (await saved(page)).signals;
  expect(signals.find((s: { featureId: string }) => s.featureId === 'reconcile')).toMatchObject({ answer: 'no', reason: null, scope: 'quality_engineer_a' });
  await measure.locator('summary').click();
  await measure.getByRole('radio', { name: 'I have not tried it, so I cannot tell' }).check();
  await measure.locator('summary').click();
  await expect(measure.getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  const discuss = page.getByRole('group', { name: 'Discuss findings with the production team' });
  await discuss.getByRole('button', { name: /^Skip/ }).click();
  await expect(discuss.getByText('Skipped')).toBeVisible();
  signals = (await saved(page)).signals;
  expect(signals.map((s: { featureId: string; answer: string; reason: string | null }) => [s.featureId, s.answer, s.reason])).toEqual([
    ['investigate', 'yes', null],
    ['reconcile', 'no', 'unfamiliar'],
    ['explain', 'skipped', null],
  ]);

  await choose(page, 'How would this sit with you?', 'Draining');

  // D01 P09: refresh restores the set (still waiting for its other two), the position and every answer.
  await page.reload();
  await expect(page.getByText('Story 1 of 3').first()).toBeVisible();
  expect((await saved(page)).batches.at(-1)).toMatchObject({ storyIds: ['quality_engineer_a'], pending: 2 });
  await expect(page.getByRole('group', { name: 'Look for a pattern in a recurring defect' }).getByRole('radio', { name: 'Yes', exact: true })).toBeChecked();
  await expect(page.getByRole('group', { name: 'Check measurements against a specification' }).getByText('Why: I have not tried it, so I cannot tell')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Discuss findings with the production team' }).getByText('Skipped')).toBeVisible();
  await expect(page.getByRole('group', { name: 'How would this sit with you?' }).getByRole('radio', { name: 'Draining' })).toBeChecked();

  // PRODUCT_RULES section 6: the optional questions come before the rest of the set is chosen, and they decide it.
  const setLinks = () => page.locator('section[aria-labelledby=set] ol a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  await go(page, '/questions?step=activities&n=5');
  await page.getByRole('radio', { name: 'Yes', exact: true }).check(); // "Creating and revising"
  await go(page, '/');
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toHaveAttribute('href', '/story/quality_engineer_a');
  await expect(page.getByText('The other 2 examples are chosen when you finish the one you are reading, from what you have said by then.')).toBeVisible();
  expect(await setLinks()).toEqual(['/story/quality_engineer_a']);
  expect((await saved(page)).batches.at(-1)).toMatchObject({ storyIds: ['quality_engineer_a'], pending: 2 });

  // P02: moving on chooses three distinct roles, once. The Yes just given fills the supported slot.
  await page.getByRole('link', { name: 'Pick up where you left off' }).click();
  const batch = await readOnFromFirstStory(page);
  expect(batch[0]).toBe('quality_engineer_a');
  expect(new Set(batch.map(roleOf)).size).toBe(3);
  let chosen = (await saved(page)).batches.at(-1);
  expect(chosen.slots).toEqual(['entry', 'supported', 'broadening']);
  expect(chosen.sparseEvidence).toBe(false);
  expect(stories.find((story) => story.id === batch[1])!.discoveryActivityFeatureIds).toContain('create');

  // P09: answers given from here on update what the app says but never reorder or re-pick the cards of the set.
  for (const [n, option] of [[5, 'No'], [6, 'Yes'], [8, 'No']] as const) {
    await go(page, `/questions?step=activities&n=${n}`);
    await page.getByRole('radio', { name: option, exact: true }).check();
  }
  await go(page, '/questions?step=dislikes');
  await page.getByLabel('Sitting at a desk all day').check();
  chosen = (await saved(page)).batches.at(-1);
  expect(chosen.storyIds).toEqual(batch);
  expect(chosen.slots).toEqual(['entry', 'supported', 'broadening']);
  await go(page, '/');
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toHaveAttribute('href', `/story/${batch[1]}`);
  await expect(page.getByText('are chosen when you finish the one you are reading')).toHaveCount(0);
  expect(await setLinks()).toEqual(batch.map((id) => `/story/${id}`));

  // P02 P18: through the set with Back and Forward, to a clear ending.
  await page.getByRole('link', { name: 'Pick up where you left off' }).click();
  await page.waitForURL(`**/story/${batch[1]}`);
  await page.reload(); // D01: a refresh restores the filled set and the place in it
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  expect((await saved(page)).batches.at(-1).storyIds).toEqual(batch);
  await page.goBack();
  await page.goForward();
  await page.getByRole('link', { name: 'Back to the previous story' }).click();
  await page.waitForURL('**/story/quality_engineer_a');
  await page.getByRole('button', { name: 'Read the next story' }).click(); // moving on a second time picks nothing new
  await page.waitForURL(`**/story/${batch[1]}`);
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  expect((await saved(page)).batches.at(-1).storyIds).toEqual(batch);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('h1')).toBeFocused();
  await page.getByRole('button', { name: 'Read the next story' }).click();
  await page.waitForURL(`**/story/${batch[2]}`);
  await expect(page.getByText('Story 3 of 3').first()).toBeVisible();
  await page.goBack();
  await page.waitForURL(`**/story/${batch[1]}`);
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  await page.goForward();
  await page.waitForURL(`**/story/${batch[2]}`);
  await expect(page.getByText('Story 3 of 3').first()).toBeVisible();
  await page.getByRole('button', { name: 'See what you noticed' }).click();
  await expect(page.getByRole('heading', { name: 'You have finished that set' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Worth a look' })).toBeVisible();
  expect((await worthALookTitles(page)).length).toBeGreaterThan(0);
  expectNoFigureAboutThePerson(await mainText(page));
  await page.getByRole('button', { name: 'Finish for now' }).click();
  await expect(page.getByText('Your answers are saved.')).toBeVisible();
  let state = await saved(page);
  expect(state.currentBatchId).toBeNull();
  expect(state.batches.at(-1).completedStoryIds).toEqual(batch);

  // P18: a new session keeps the profile and can be resumed after a reload.
  await page.getByRole('button', { name: 'Start a new set of three' }).click();
  await page.waitForURL('**/story/**');
  await expect(page.getByText('Story 1 of 3').first()).toBeVisible();
  const before = state;
  state = await saved(page);
  expect(state.batches).toHaveLength(2);
  expect(state.signals).toEqual(before.signals);
  expect(new Set(state.batches[1].storyIds.map(roleOf)).size).toBe(3);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toHaveAttribute('href', `/story/${state.batches[1].storyIds[0]}`);

  // P18: direct link by public id, unknown id and unknown route all recover.
  await go(page, '/story/registered_nurse_b');
  await expect(page.locator('h1')).toHaveText('Registered nurse');
  await go(page, '/story/not_a_story');
  await expect(page.getByRole('heading', { name: 'That example is not available' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to Explore' }).click();
  await expect(page.getByRole('link', { name: 'Pick up where you left off' })).toBeVisible();
  await go(page, '/nowhere/at/all');
  await expect(page.getByRole('heading', { name: 'That page is not here' })).toBeVisible();
  expect((await saved(page)).signals).toEqual(before.signals); // nothing lost on the way

  // P18: only public ids and step names ever appear in an address.
  expect(visited.length).toBeGreaterThan(12);
  for (const address of visited) {
    const url = new URL(address);
    expect([...url.searchParams.keys()].filter((key) => !['step', 'n', 's', 'open'].includes(key)), address).toEqual([]);
    expect(address).not.toMatch(/yes|not_sure|draining|unfamiliar|sitting|signal|answer/i);
    expect(url.hash).toBe('');
  }
});

test('R04 R07 C03: every story has a people moment with a reaction, labelled provenance and O*NET facts that match the extract', async ({ page }) => {
  const elements = new Map<string, string>(); // one fact per O*NET element, as the app shows it
  for (const dislike of rev4.dislikes) if (dislike.onet && !elements.has(dislike.onet.elementId)) elements.set(dislike.onet.elementId, dislike.id);
  expect(stories).toHaveLength(48);
  let figuresChecked = 0;

  for (const story of stories) {
    const role = roles.find((r) => r.id === story.roleId)!;
    await go(page, `/story/${story.id}`);
    await expect(page.locator('h1')).toHaveText(role.title);
    await expect(page.getByText('Illustrative example - not an employee interview')).toBeVisible();
    const notice = rev4.storyNotices[story.id];
    if (notice) await expect(page.locator('.story-points')).toContainText(notice);

    // R04: exactly the story's own moment, with the four-way reaction.
    const moment = rev4.peopleMoments.find((m: { storyId: string }) => m.storyId === story.id);
    await expect(page.getByRole('heading', { name: 'A moment with people' })).toBeVisible();
    await expect(page.locator('.moment')).toHaveText(moment.text);
    await expect(page.getByRole('group', { name: 'How would this sit with you?' }).getByRole('radio')).toHaveCount(4);

    // R07: code, version and every unsuppressed figure, worded about the workers surveyed.
    const facts = page.locator('section.facts');
    await facts.getByText('More job facts').click();
    const text = await facts.innerText();
    expect(text).toContain(`Source: O*NET 31.0, ${role.occupationCode}`);
    expect(text).toContain('Not a measure of you.');
    if (role.mappingKind !== 'occupation') expect(text).toContain('the closest O*NET occupation; this role can differ');
    const occupation = onet.occupations[role.occupationCode];
    for (const [elementId, dislikeId] of elements) {
      const entry = occupation.workContext[elementId];
      if (!entry || entry.suppress) continue;
      expect(text, `${story.id} ${elementId}`).toContain(publishedShare(dislikeId, role.id).fact);
      figuresChecked++;
    }
    expect(text).not.toMatch(/\byou(r)? (would|will|sit|spend)\b/i);
  }
  // Every unsuppressed figure for every role was compared, on both of its stories.
  const publishable = roles.reduce((n, role) => n + [...elements.keys()].filter((id) => onet.occupations[role.occupationCode].workContext[id]?.suppress === false).length, 0);
  expect(figuresChecked).toBe(publishable * 2);
  expect(publishable).toBeGreaterThan(100);

  // R04: a reaction saves, can be changed, and survives a reload.
  await go(page, '/story/registered_nurse_b');
  await choose(page, 'How would this sit with you?', 'Draining');
  expect((await saved(page)).workplaceReactions.pm_registered_nurse_b.answer).toBe('draining');
  await choose(page, 'How would this sit with you?', 'Energizing');
  await page.reload();
  await expect(page.getByRole('group', { name: 'How would this sit with you?' }).getByRole('radio', { name: 'Energizing' })).toBeChecked();
  expect(Object.keys((await saved(page)).workplaceReactions)).toEqual(['pm_registered_nurse_b']);

  // C03 R07: source, review status, license and modification disclosure are reachable from the story.
  await page.getByText('Sources for this example').click();
  await expect(page.getByText('Review status: pending. No one who does this work has reviewed this example yet.')).toBeVisible();
  await expect(page.getByText('It is not an interview, and the setting, feelings and schedule are invented.')).toBeVisible();
  await page.locator('section.facts').getByRole('link', { name: 'About this data' }).click();
  await page.waitForURL('**/about');
  await expect(page.locator('h1')).toHaveText('About and sources');
  const about = await mainText(page);
  expect(about).toContain(onet.source.attribution);
  expect(about).toContain('CC BY 4.0');
  for (const role of roles) expect(about).toContain(role.occupationCode);
  await expect(page.getByRole('link', { name: 'Creative Commons Attribution 4.0 license' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');
});

test('P04 P12 A01: an all Not sure / Skip profile gets varied exploration, no invented likes and a useful uncertain ending', async ({ page }) => {
  let batch = await startFirstSet(page);
  for (let i = 0; i < 3; i++) {
    if (i === 1) {
      // Nothing but Not sure and Skip was said on the first story: the rest of the set is an honest varied mix.
      const chosen = (await saved(page)).batches.at(-1);
      expect(chosen).toMatchObject({ slots: ['entry', 'fallback', 'broadening'], sparseEvidence: true });
      batch = chosen.storyIds;
      expect(new Set(batch.map(roleOf)).size).toBe(3);
    }
    await page.waitForURL(`**/story/${batch[i]}`);
    const groups = page.locator('fieldset.reaction');
    await expect(groups).toHaveCount(4); // the people moment and three activities
    for (let g = 0; g < 4; g++) {
      const skip = groups.nth(g).getByRole('button', { name: /^Skip/ });
      if (g % 2 === 1 && (await skip.count())) await skip.click();
      else await groups.nth(g).getByRole('radio', { name: 'Not sure', exact: true }).check();
    }
    await page.getByRole('button', { name: i < 2 ? 'Read the next story' : 'See what you noticed' }).click();
  }
  await expect(page.getByRole('heading', { name: 'You have finished that set' })).toBeVisible();
  await expect(page.getByText('Finishing unsure is a real result.')).toBeVisible();
  for (const n of [1, 2, 3]) {
    await go(page, `/questions?step=activities&n=${n}`);
    await page.getByRole('radio', { name: 'Not sure', exact: true }).check();
  }
  await page.getByRole('button', { name: /^Clear answer/ }).click(); // then skip the same one
  await page.getByRole('button', { name: /^Skip/ }).click();

  const state = await saved(page);
  expect(state.signals.length).toBeGreaterThan(8);
  expect(state.signals.every((s: { answer: string }) => s.answer === 'not_sure' || s.answer === 'skipped')).toBe(true);
  expect(state.assessmentContext ?? null).toBeNull();

  // P04: the next set is a varied mix, said plainly, and nothing is forced.
  await go(page, '/');
  await page.getByRole('button', { name: 'Start a new set of three' }).click();
  await page.waitForURL('**/story/**');
  const second = (await saved(page)).batches.at(-1);
  expect(new Set(second.storyIds.map(roleOf)).size).toBe(3);
  expect(second.storyIds.some((id: string) => batch.includes(id))).toBe(false);
  expect(second.sparseEvidence).toBe(true);
  await go(page, '/');
  await expect(page.getByText('This set is a varied mix, not a suggestion: there is not enough in your answers yet to point toward one kind of work.')).toBeVisible();

  await go(page, '/clues');
  let text = await mainText(page);
  expect(text).toMatch(/Said Yes to\s+Nothing yet/);
  expect(text).toMatch(/Not sure or skipped[\s\S]*You said Not sure/);
  expect(text).toContain('There is not enough to go on yet.');
  expect(await worthALookTitles(page)).toEqual([]);

  // P12 A01: the reflection is candid, useful and carries no penalty or invented type.
  await go(page, '/reflection');
  text = await mainText(page);
  expect(text).toContain('You have not said Yes to anything yet');
  // Said once in the short overview (the detail below repeats the overview's statements by design), with no second closing line.
  expect((await page.locator('section[aria-labelledby=in-short]').innerText()).match(/finishing unsure is a real result/gi)).toHaveLength(1);
  await expect(page.getByText('Finishing unsure is a real result. You can come back and change anything.')).toHaveCount(0);
  expect(text).toContain('One next step');
  expect(text).toContain('Still unknown');
  expect(text).not.toMatch(/You said Yes|Worth a look:|You entered|Working Genius|Myers|Clifton|failed|incomplete|take (a|the) (test|assessment)|buy|purchase|unlock/i);
  expectNoFigureAboutThePerson(text);
  await expect(page.getByRole('link', { name: 'Choose a next step' })).toBeVisible();

  await go(page, '/next');
  await expect(page.getByRole('heading', { name: 'No direction stands out yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Fill in a suggestion' }).click();
  await page.getByRole('button', { name: 'Save next step' }).click();
  await expect(page.getByText('Next step saved.')).toBeVisible();
  const after = await saved(page);
  expect(after.experiments).toHaveLength(1);
  expect(after.experiments[0]).toMatchObject({ mode: 'independent', status: 'planned' });
  expect(after.directions ?? []).toEqual([]); // no career was chosen for them
});
