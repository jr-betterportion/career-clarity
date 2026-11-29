import type { Page } from '@playwright/test';
import { choose, download, expect, expectNoFigureAboutThePerson, go, longDate, mainText, NEW_ROLE_IDS, onet, OUTLOOK_ROLE_IDS, publishedShare, rev4, roles, readOnFromFirstStory, saved, seed, startFirstSet, stories, test, worthALookTitles } from './support';

interface Dislike {
  id: string;
  label: string;
  group: string;
  themeId?: string;
  onet?: { elementId: string; topCategories: number; highShare: number; lowShare: number; direction?: 'high' | 'low' };
}
const dislikes: Dislike[] = rev4.dislikes;
const experiments: { id: string; kind: string; title: string; roleIds: string[] }[] = [...seed.experiments, ...rev4.experiments];
const theme = (id: string): string => rev4.workplaceThemes.find((t: { id: string }) => t.id === id).interviewQuestion;

/** What the data files say a role should show for a set of ticked dislikes (docs/BUILD_PLAN.md, "Task-mix matching"). */
function expectedNotes(roleId: string, ticked: string[]) {
  const role = roles.find((r) => r.id === roleId)!;
  const notes = { headsUps: [] as string[], eases: [] as string[] };
  if (rev4.noTaskMixMatching.includes(roleId)) return notes;
  for (const dislike of dislikes.filter((d) => ticked.includes(d.id) && d.onet)) {
    const entry = onet.occupations[role.occupationCode].workContext[dislike.onet!.elementId];
    if (!entry || entry.suppress) continue;
    const { share, fact } = publishedShare(dislike.id, roleId);
    const side = share >= dislike.onet!.highShare ? 'high' : share <= dislike.onet!.lowShare ? 'low' : null;
    if (!side) continue;
    (side === (dislike.onet!.direction ?? 'high') ? notes.headsUps : notes.eases).push(`You ticked "${dislike.label}" as something that drained you.${fact}.`);
  }
  return notes;
}
const notesOnScreen = async (page: Page, lead: string) => (await page.locator('.note', { has: page.locator('.note__lead', { hasText: lead }) }).locator('.note__body').allInnerTexts()).map((text) => text.replace(lead, '').replace(/\n+/g, '').trim());

test('R01 R02 R03: dislikes from past work are noted, matched to real job figures, and never hide a role or show a score', async ({ page }) => {
  await startFirstSet(page);
  await choose(page, 'Look for a pattern in a recurring defect', 'Yes');
  const batch = await readOnFromFirstStory(page); // the set is chosen and frozen from here on
  const signalsBefore = (await saved(page)).signals;
  await go(page, '/clues');
  const worthBefore = await worthALookTitles(page);

  // R01: the step is optional and can be skipped whole.
  await go(page, '/questions?step=dislikes');
  await expect(page.getByRole('link', { name: 'Skip this step' })).toHaveAttribute('href', '/');
  for (const group of ['task', 'condition', 'people']) expect(dislikes.some((d) => d.group === group)).toBe(true);
  for (const dislike of dislikes) await expect(page.getByLabel(dislike.label, { exact: true })).not.toBeChecked();

  // Tick one of each kind.
  for (const label of ['Cold calling or lots of phone time', 'Sitting at a desk all day', 'Being micromanaged']) await page.getByLabel(label, { exact: true }).check();
  expect((await saved(page)).dislikes.ticked).toEqual(['phone_time', 'sitting', 'micromanaged']);

  // Own words: validated, added, edited, removed with Undo, and shown back as plain text.
  const own = page.getByLabel(/Something else, in your own words/);
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('Type a few words first.')).toBeVisible();
  await own.fill('Meetings that <b>never</b> end');
  await own.press('Enter');
  const ownList = page.getByRole('list', { name: 'Added in your own words' });
  await expect(ownList).toContainText('Meetings that <b>never</b> end');
  await expect(page.locator('main b')).toHaveCount(0);
  await page.getByRole('button', { name: /^Edit:/ }).click();
  await page.getByLabel('Edit your words').fill('Cold calling');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(ownList).toContainText('Cold calling');
  await expect(ownList).not.toContainText('never');
  await page.getByRole('button', { name: 'Remove: Cold calling' }).click();
  await expect(ownList).toHaveCount(0);
  expect((await saved(page)).dislikes.own).toEqual([]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(ownList).toContainText('Cold calling');

  // A ticked dislike can be removed again and put back; all of it survives a refresh.
  await page.getByLabel('Sitting at a desk all day', { exact: true }).uncheck();
  expect((await saved(page)).dislikes.ticked).toEqual(['phone_time', 'micromanaged']);
  await page.getByLabel('Sitting at a desk all day', { exact: true }).check();
  await page.reload();
  for (const label of ['Cold calling or lots of phone time', 'Sitting at a desk all day', 'Being micromanaged']) await expect(page.getByLabel(label, { exact: true })).toBeChecked();
  await expect(page.getByRole('list', { name: 'Added in your own words' })).toContainText('Cold calling');

  // R01 R02: a dislike is never an answer, never moves the current set, and own words are never interpreted.
  let state = await saved(page);
  expect(state.signals).toEqual(signalsBefore);
  expect(state.batches.at(-1).storyIds).toEqual(batch);
  expect(state.dislikes.own.map((o: { text: string }) => o.text)).toEqual(['Cold calling']);

  // R02: a heads-up cites the published figure, as two separate sentences.
  const phone = publishedShare('phone_time', 'customer_support');
  expect(phone.share).toBeGreaterThanOrEqual(dislikes.find((d) => d.id === 'phone_time')!.onet!.highShare);
  await go(page, '/story/customer_support_a');
  const headsUp = page.locator('.note', { hasText: 'Heads-up.' }).first();
  await expect(headsUp.locator('p').nth(1)).toHaveText('You ticked "Cold calling or lots of phone time" as something that drained you.');
  await expect(headsUp.locator('p').nth(2)).toHaveText(`${phone.fact}.`);
  await expect(headsUp.locator('p').nth(2)).toHaveText(new RegExp(`^${phone.share}% of workers surveyed reported having telephone conversations every day\\.$`));

  // ...and an "eases" reason does the same at the low end.
  const sitting = publishedShare('sitting', 'k12_teacher');
  expect(sitting.share).toBeLessThanOrEqual(dislikes.find((d) => d.id === 'sitting')!.onet!.lowShare);
  await go(page, '/story/k12_teacher_a');
  await expect(page.locator('.note', { hasText: 'Eases this.' }).filter({ hasText: 'Sitting at a desk all day' }).locator('p').nth(2)).toHaveText(`${sitting.fact}.`);

  // R02: no role is hidden. Every example is still listed, the heads-up shown on the card.
  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  await expect(page.locator('article', { hasText: 'Customer service representative' }).first()).toContainText('Heads-up: daily phone calls');

  // R03: suggestions carry plain reasons, the list is not numbered, and no figure is about the person.
  await go(page, '/clues');
  const worth = page.locator('section[aria-labelledby=worth]');
  const titles = await worthALookTitles(page);
  expect(titles.length).toBeGreaterThan(0);
  expect(titles.length).toBeLessThanOrEqual(5);
  for (const title of titles) expect(roles.map((role) => role.title)).toContain(title); // the bare role title: no rank, score or number beside it
  await expect(worth).toContainText("These come from what you said, set against each job's published task mix.");
  for (const item of await worth.locator('ul > li').all()) expect((await item.locator('p:not(.meta), .chip').count()) > 0, await item.innerText()).toBe(true);
  expect(titles.filter((title) => worthBefore.includes(title)).length).toBe(worthBefore.length); // what was suggested from reactions is still there
  expectNoFigureAboutThePerson(await mainText(page));
  expect(await mainText(page)).not.toMatch(/\d\s?%/); // this page shows no figures at all
  for (const path of ['/', '/reflection', '/next', '/compare', '/story/customer_support_a']) {
    await go(page, path);
    expectNoFigureAboutThePerson(await mainText(page));
  }

  // R02, exhaustively: tick every dislike, then compare each role's notes with what the data files say.
  await go(page, '/questions?step=dislikes');
  for (const dislike of dislikes) await page.getByLabel(dislike.label, { exact: true }).check();
  const all = dislikes.map((d) => d.id);
  state = await saved(page);
  expect([...state.dislikes.ticked].sort()).toEqual([...all].sort());
  expect(state.signals).toEqual(signalsBefore);
  expect(state.batches.at(-1).storyIds).toEqual(batch);
  let notesChecked = 0;
  for (const role of roles) {
    const expected = expectedNotes(role.id, all);
    for (const story of stories.filter((s) => s.roleId === role.id)) {
      await go(page, `/story/${story.id}`);
      expect((await notesOnScreen(page, 'Heads-up.')).sort(), `${story.id} heads-ups`).toEqual([...expected.headsUps].sort());
      expect((await notesOnScreen(page, 'Eases this.')).sort(), `${story.id} eases`).toEqual([...expected.eases].sort());
    }
    notesChecked += expected.headsUps.length + expected.eases.length;
  }
  expect(notesChecked).toBeGreaterThan(60);
  // The campus minister profile is too far from its stories to match against: it never gets either kind of note.
  // The firefighter profile reports little constant contact, against two stories about living with a crew: same treatment.
  expect(rev4.noTaskMixMatching).toEqual(['campus_minister', 'firefighter']);
  for (const roleId of rev4.noTaskMixMatching) expect(expectedNotes(roleId, all)).toEqual({ headsUps: [], eases: [] });
  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  await expect(page.locator('article', { hasText: 'Youth or campus minister' })).toHaveCount(2);
  await expect(page.locator('article', { hasText: 'Youth or campus minister' }).locator('.chip')).toHaveCount(0);

  // R03: a role the person said No to throughout, in both of its examples, is not suggested.
  await go(page, '/clues');
  const suggested = await worthALookTitles(page);
  expect(suggested.length).toBeGreaterThan(0);
  const refused = roles.find((role) => role.title === suggested[0])!;
  for (const story of stories.filter((s) => s.roleId === refused.id)) {
    await go(page, `/story/${story.id}`);
    const activities = page.locator('section[aria-labelledby=want] > fieldset.reaction');
    await expect(activities).toHaveCount(3);
    for (const activity of await activities.all()) await activity.getByRole('radio', { name: 'No', exact: true }).check();
  }
  await go(page, '/clues');
  expect(await worthALookTitles(page)).not.toContain(refused.title);
});

test('R05 R06: scenarios can be reacted to, skipped and revisited; reactions become traceable interview questions and never rank roles', async ({ page }) => {
  const scenarios: { id: string; title: string; themeId: string; tone: string }[] = rev4.scenarios;
  expect(scenarios[0]).toMatchObject({ id: 'sc_every_message_rewritten', themeId: 'micromanagement', tone: 'hard' });
  const micromanagement = theme('micromanagement');
  const mentor = theme('supportive_mentor');
  const feedback = theme('no_feedback');

  await go(page, '/scenarios');
  await expect(page.getByText(`Scenario 1 of ${scenarios.length}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: scenarios[0]!.title })).toBeVisible();
  await choose(page, 'How would this sit with you?', 'Draining');
  await page.getByRole('link', { name: 'Next scenario' }).click();
  await expect(page.getByText(`Scenario 2 of ${scenarios.length}`)).toBeVisible();
  await page.getByRole('link', { name: 'Next scenario' }).click(); // moving on without choosing skips it
  await expect(page.getByText(`Scenario 3 of ${scenarios.length}`)).toBeVisible();
  await choose(page, 'How would this sit with you?', 'Fine'); // a hard scenario that sits fine adds no question
  expect(scenarios[2]).toMatchObject({ themeId: 'no_feedback', tone: 'hard' });
  await go(page, '/scenarios?s=sc_someone_makes_time');
  await choose(page, 'How would this sit with you?', 'Energizing');

  // Revisit: the list shows what was said, skipped ones stay open, and an answer can be changed.
  await go(page, '/scenarios?s=all');
  const row = (title: string) => page.locator('main li', { hasText: title });
  await expect(row(scenarios[0]!.title)).toContainText('You said: Draining');
  await expect(row(scenarios[1]!.title)).toContainText('No reaction yet');
  await expect(page.getByText('No reaction yet')).toHaveCount(scenarios.length - 3);
  await row(scenarios[0]!.title).getByRole('link').click();
  await expect(page.getByRole('radio', { name: 'Draining' })).toBeChecked();
  await choose(page, 'How would this sit with you?', 'Not sure');
  await go(page, '/scenarios?s=all');
  await expect(row(scenarios[0]!.title)).toContainText('You said: Not sure');
  await go(page, `/scenarios?s=${scenarios[0]!.id}`);
  await choose(page, 'How would this sit with you?', 'Draining');

  // R05: these describe workplaces, so they suggest no role and create no answer about activities.
  let state = await saved(page);
  expect(state.signals).toEqual([]);
  expect(Object.keys(state.workplaceReactions).sort()).toEqual(['sc_every_message_rewritten', 'sc_six_months_no_word', 'sc_someone_makes_time']);
  await go(page, '/clues');
  expect(await worthALookTitles(page)).toEqual([]);
  await expect(page.getByText('There is not enough to go on yet.')).toBeVisible();

  // R06: one question per theme, each with what the person said behind it.
  await go(page, '/questions?step=dislikes');
  await page.getByLabel('Being micromanaged', { exact: true }).check(); // the same theme as the first scenario
  await go(page, '/reflection');
  const questions = page.locator('section[aria-labelledby=interview_questions]');
  await expect(questions.getByRole('heading', { name: 'Questions to ask in an interview' })).toBeVisible();
  const item = (question: string) => questions.locator('li.advice', { hasText: question });
  await expect(item(micromanagement)).toHaveCount(1);
  await expect(item(micromanagement)).toContainText('You said the scenario "Everything gets rewritten" would be draining.');
  await expect(item(micromanagement)).toContainText('You ticked "Being micromanaged" as something that drained you.');
  await expect(item(mentor)).toContainText('You said the scenario "Someone who makes time" would be energizing.');
  await expect(item(feedback)).toHaveCount(0);
  await expect(questions.locator('li.advice')).toHaveCount(2);

  // A draining people moment inside a story does the same.
  await go(page, '/story/registered_nurse_b');
  await choose(page, 'How would this sit with you?', 'Draining');
  await go(page, '/reflection');
  await expect(item(theme('overload'))).toContainText('You said the moment with people in the registered nurse example');

  // The readable export carries the same questions and reasons.
  let plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.name).toMatch(/^career-clarity-plan-\d{4}-\d\d-\d\d\.txt$/);
  expect(plan.text).toContain(micromanagement);
  expect(plan.text).toContain('You said the scenario "Everything gets rewritten" would be draining.');
  expect(plan.text).toContain(mentor);
  expect(plan.text).toContain(theme('overload'));
  expect(plan.text).not.toContain(feedback);
  // one question for its two sources: once in the short overview at the top and once in its own section, never twice in either
  expect(plan.text.split(micromanagement).length - 1).toBe(2);
  expect(plan.text.split('QUESTIONS TO ASK IN AN INTERVIEW')[1]!.split(micromanagement).length - 1).toBe(1);

  // Removing one of two sources keeps the question with the remaining reason; removing both removes it.
  await go(page, `/scenarios?s=${scenarios[0]!.id}`);
  await page.getByRole('button', { name: 'Clear answer: How would this sit with you?' }).click();
  await go(page, '/reflection');
  await expect(item(micromanagement)).toHaveCount(1);
  await expect(item(micromanagement)).not.toContainText('Everything gets rewritten');
  await go(page, '/questions?step=dislikes');
  await page.getByLabel('Being micromanaged', { exact: true }).uncheck();
  await go(page, '/story/registered_nurse_b');
  await choose(page, 'How would this sit with you?', 'Fine');
  await go(page, '/reflection');
  await expect(item(micromanagement)).toHaveCount(0);
  await expect(item(theme('overload'))).toHaveCount(0);
  await expect(questions.locator('li.advice')).toHaveCount(1);
  plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.text).not.toContain(micromanagement);
  expect(plan.text).not.toContain(theme('overload'));
  expect(plan.text).toContain(mentor);
  state = await saved(page);
  expect(state.signals).toEqual([]);
});

test('R08 P13: all 24 roles open in two distinct settings with their own taster, the conversation option, sources and pending review', async ({ page }) => {
  expect(roles).toHaveLength(24);
  expect(NEW_ROLE_IDS).toEqual(['k12_teacher', 'fundraiser', 'campus_minister', 'registered_nurse', 'social_worker', 'marketing_coordinator', ...OUTLOOK_ROLE_IDS]);
  const usedTasters = new Set<string>();
  for (const role of roles) {
    const [a, b] = stories.filter((story) => story.roleId === role.id);
    expect(stories.filter((story) => story.roleId === role.id)).toHaveLength(2);
    expect(a!.setting).not.toBe(b!.setting);
    const own = experiments.filter((e) => e.kind !== 'conversation_plan' && e.roleIds.includes(role.id));
    expect(own, role.id).toHaveLength(1);
    usedTasters.add(own[0]!.id);

    for (const story of [a!, b!]) {
      await go(page, `/story/${story.id}`);
      await expect(page.locator('h1')).toHaveText(role.title);
      await expect(page.locator('main')).toContainText(story.setting);
      await expect(page.getByRole('link', { name: /Try a small task from this work/ })).toHaveAttribute('href', `/taster/${own[0]!.id}/${role.id}`);
      await expect(page.getByRole('link', { name: /Try a small task from this work/ })).toContainText(own[0]!.title);
      await expect(page.getByRole('link', { name: /Plan a conversation with someone who does this/ })).toHaveAttribute('href', `/taster/worker_conversation/${role.id}`);
    }
    if (NEW_ROLE_IDS.includes(role.id)) {
      await page.getByText('Sources for this example').click();
      await expect(page.getByText('Review status: pending. No one who does this work has reviewed this example yet.')).toBeVisible();
      const source = rev4.sources.find((s: { url: string }) => s.url.endsWith(role.occupationCode));
      await expect(page.getByRole('link', { name: source.title, exact: true })).toHaveAttribute('href', source.url);
      await expect(page.locator('main')).toContainText(`Checked ${longDate(source.checkedAt)}.`);
    }

    // The taster link opens that role's own activity, and the conversation plan opens for the role.
    await page.getByRole('link', { name: /Try a small task from this work/ }).click();
    await page.waitForURL(`**/taster/${own[0]!.id}/${role.id}`);
    await expect(page.locator('h1')).toHaveText(own[0]!.title);
    await expect(page.locator('main')).toContainText(new RegExp(role.title.replace(/ \(.*/, ''), 'i'));
    await expect(page.getByText('not a simulation of the job')).toBeVisible();
    await go(page, `/taster/worker_conversation/${role.id}`);
    await expect(page.locator('h1')).toHaveText('Plan a conversation with someone doing the work');
    await expect(page.getByRole('heading', { name: 'Your plan' })).toBeVisible();
    await expect(page.locator('main')).toContainText(new RegExp(role.title.replace(/ \(.*/, ''), 'i'));
  }
  expect(usedTasters.size).toBe(24); // no role borrows another role's exercise
  expect((await saved(page))?.experiments ?? []).toEqual([]); // opening a taster saves nothing

  // A taster asked for under the wrong role is refused, not substituted.
  await go(page, '/taster/taster_quality_engineer/bookkeeping');
  await expect(page.getByRole('heading', { name: 'That activity is not available' })).toBeVisible();
  await go(page, '/taster/nope/nope');
  await expect(page.getByRole('link', { name: 'Go to Explore' })).toBeVisible();
});

test('R09: up to three chosen directions (never filled in, a fourth refused), shown in the reflection and export, with a clean print layout', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { printCalls: number }).printCalls = 0;
    window.print = () => void (window as unknown as { printCalls: number }).printCalls++;
  });
  // Enough answers for the app to have suggestions of its own.
  for (const n of [1, 5]) {
    await go(page, `/questions?step=activities&n=${n}`);
    await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  }
  await go(page, '/story/registered_nurse_b');
  await choose(page, 'How would this sit with you?', 'Draining');
  await go(page, '/clues');
  expect((await worthALookTitles(page)).length).toBeGreaterThan(0);
  await go(page, '/reflection');
  const region = page.getByRole('region', { name: 'Directions you chose' });
  await expect(region).toContainText('No direction chosen yet.');
  expect((await saved(page)).directions ?? []).toEqual([]);

  const add = async (roleId: string) => {
    await page.getByLabel('Add a direction').selectOption(roleId);
    await region.getByRole('button', { name: 'Add' }).click();
  };
  for (const roleId of ['quality_engineer', 'bookkeeping', 'k12_teacher']) await add(roleId);
  expect((await saved(page)).directions).toEqual(['quality_engineer', 'bookkeeping', 'k12_teacher']);
  await add('registered_nurse');
  await expect(region.getByText('You can choose up to three directions.')).toBeVisible();
  expect((await saved(page)).directions).toEqual(['quality_engineer', 'bookkeeping', 'k12_teacher']);
  await expect(page.locator('main')).toContainText('You chose quality engineer as a direction to explore.');

  // Remove with Undo.
  await region.getByRole('button', { name: /Remove Bookkeeping and accounting clerk/ }).click();
  expect((await saved(page)).directions).toEqual(['quality_engineer', 'k12_teacher']);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await saved(page)).directions).toEqual(['quality_engineer', 'bookkeeping', 'k12_teacher']);
  await page.reload();
  await expect(page.getByRole('list', { name: 'Directions you chose' }).locator('li')).toHaveCount(3);

  const plan = await download(page, page.getByRole('button', { name: 'Download as a text file' }).first());
  expect(plan.text).toContain('Directions you chose: Quality engineer, Bookkeeping and accounting clerk, K-12 teacher.');

  // Print: the button asks the browser to print, and the print layout drops the chrome and keeps the content.
  await page.getByRole('button', { name: 'Print or save as PDF' }).first().click();
  expect(await page.evaluate(() => (window as unknown as { printCalls: number }).printCalls)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.primary-nav')).toBeHidden();
  await expect(page.locator('main button:visible, main .btn:visible, main select:visible, main textarea:visible')).toHaveCount(0);
  await expect(page.getByText(/^Printed /)).toBeVisible();
  await expect(page.locator('footer')).toContainText('Career Clarity by Better Portion');
  await expect(page.getByText(onet.source.attribution)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Directions you chose' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Directions you chose' })).toContainText('K-12 teacher');
  await expect(page.getByRole('heading', { name: 'Questions to ask in an interview' })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  // Sections flow down the page: none is forced onto a page of its own, a heading stays with what follows it,
  // and a single item is never split.
  const breaks = await page.evaluate(() => ({
    sections: [...document.querySelectorAll('main section')].map((el) => [getComputedStyle(el).breakInside, getComputedStyle(el).breakBefore, getComputedStyle(el).breakAfter].join()),
    headings: [...document.querySelectorAll('main h2')].map((el) => getComputedStyle(el).breakAfter),
    items: [...document.querySelectorAll('main li.advice')].map((el) => getComputedStyle(el).breakInside),
  }));
  expect(new Set(breaks.sections)).toEqual(new Set(['auto,auto,auto']));
  expect(new Set(breaks.headings)).toEqual(new Set(['avoid']));
  expect(new Set(breaks.items)).toEqual(new Set(['avoid']));
  // The real paginated output: a reflection of this size fits on a few A4 pages (it took one page per section before).
  const pdf = await page.pdf({ format: 'A4' });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length ?? 0;
  expect(pages).toBeGreaterThanOrEqual(1);
  expect(pages).toBeLessThanOrEqual(4);
});

test('P02: "Swap this example" swaps one story without recording a dislike, and Undo puts the previous story back', async ({ page }) => {
  await startFirstSet(page);
  const batch = await readOnFromFirstStory(page);
  await page.getByRole('button', { name: 'Swap this example' }).click();
  await expect(page.getByText('Swapped for another example. Nothing was recorded as a dislike.')).toBeVisible();
  let state = await saved(page);
  const swapped: string[] = state.batches.at(-1).storyIds;
  expect(swapped[0]).toBe(batch[0]);
  expect(swapped[2]).toBe(batch[2]);
  expect(swapped[1]).not.toBe(batch[1]);
  await page.waitForURL(`**/story/${swapped[1]}`);
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  expect(state.signals).toEqual([]);
  expect(state.dislikes).toBeUndefined();

  await page.getByRole('button', { name: 'Undo' }).click();
  await page.waitForURL(`**/story/${batch[1]}`);
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  state = await saved(page);
  expect(state.batches.at(-1).storyIds).toEqual(batch);
  expect(state.batches.at(-1).dismissedRoleIds).toEqual([]);
  expect(state.batches.at(-1).viewedStoryIds).toEqual([batch[0], batch[1]]);
  await page.reload();
  await expect(page.getByText('Story 2 of 3').first()).toBeVisible();
  await page.goBack(); // the swapped-in story was replaced in history, so Back leads to story 1, not to it
  await page.waitForURL(`**/story/${batch[0]}`);
});
