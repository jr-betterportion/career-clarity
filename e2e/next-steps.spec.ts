import type { Page } from '@playwright/test';
import { download, expect, expectNoOverflow, go, mainText, rev4, saved, seed, stories, test, worthALookTitles } from './support';

interface Experiment {
  id: string;
  kind: string;
  title: string;
  roleIds: string[];
  questions: string[];
  exampleApproach: string;
  materials?: Record<string, unknown>;
}
const experiments: Experiment[] = [...seed.experiments, ...rev4.experiments];
const experiment = (id: string) => experiments.find((e) => e.id === id)!;
const record = async (page: Page, experimentId: string) => (await saved(page)).experiments.find((r: { experimentId: string }) => r.experimentId === experimentId);
const plan = (page: Page) => download(page, page.getByRole('button', { name: 'Download as a text file' }));

test('P11 D01: comparison uses identical headings for two chosen examples and offers a continuation, never a made-up pair, for none or one', async ({ page }) => {
  // None.
  await go(page, '/compare');
  await expect(page.getByRole('heading', { name: 'There are not two examples to compare yet' })).toBeVisible();
  for (const name of ['Read more examples', 'Plan around one direction', 'Finish for now']) await expect(page.getByRole('link', { name })).toBeVisible();
  await expect(page.locator('main select')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('the app will not make up a pair for you');

  // One.
  await go(page, '/story/quality_engineer_a');
  await go(page, '/compare');
  await expect(page.locator('main')).toContainText('You have met one example so far: Quality engineer: Manufacturing team.');
  await expect(page.locator('main select')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Plan around one direction' })).toHaveAttribute('href', '/next');

  // Two or more: the pair is the person's choice, nothing is prefilled.
  await go(page, '/story/bookkeeping_a');
  await go(page, '/story/quality_engineer_b');
  await go(page, '/questions?step=dislikes');
  await page.getByLabel('Sitting at a desk all day', { exact: true }).check();
  await go(page, '/compare');
  await expect(page.getByLabel('First example')).toHaveValue('');
  await expect(page.getByLabel('Second example')).toHaveValue('');
  await expect(page.locator('.compare-name')).toHaveCount(0);
  expect((await saved(page)).comparison).toEqual([]);
  await page.getByLabel('First example').selectOption('quality_engineer_a');
  await expect(page.locator('.compare-name')).toHaveCount(0); // one chosen is still not a pair
  await page.getByLabel('Second example').selectOption('bookkeeping_a');
  expect((await saved(page)).comparison).toEqual(['quality_engineer_a', 'bookkeeping_a']);

  const comparison = page.getByRole('region', { name: 'Comparison' });
  const headings = ['Activities', 'Setting', 'Possible attraction', 'Possible tension', 'Important unknown', 'Entry question', 'Next experiment', 'About the job', 'Set against what drained you'];
  expect(await comparison.getByRole('heading', { level: 3 }).allInnerTexts()).toEqual(headings);
  for (const heading of headings) {
    const row = comparison.locator('section', { has: page.getByRole('heading', { name: heading, exact: true, level: 3 }) });
    expect(await row.locator('.compare-name').allInnerTexts(), heading).toEqual(['Quality engineer', 'Bookkeeping and accounting clerk']);
    for (const cell of await row.locator('.compare-pair > div').all()) expect((await cell.innerText()).trim().split('\n').length, `${heading} has content in both columns`).toBeGreaterThan(1);
  }
  await expect(comparison).toContainText('Pay is not supplied in this app.');
  await expect(comparison.getByRole('link', { name: experiment('taster_quality_engineer').title })).toHaveAttribute('href', '/taster/taster_quality_engineer/quality_engineer');
  await expect(comparison.getByRole('link', { name: experiment('taster_bookkeeping').title })).toHaveAttribute('href', '/taster/taster_bookkeeping/bookkeeping');
  await expectNoOverflow(page, 'comparison');

  // D01: the chosen pair survives a reload. Two settings of one role are told apart by their setting.
  await page.reload();
  await expect(page.getByLabel('First example')).toHaveValue('quality_engineer_a');
  await expect(page.getByLabel('Second example')).toHaveValue('bookkeeping_a');
  await expect(comparison.getByRole('heading', { level: 3 })).toHaveCount(headings.length);
  await page.getByLabel('Second example').selectOption('quality_engineer_b');
  expect(await comparison.locator('section', { has: page.getByRole('heading', { name: 'Activities', exact: true }) }).locator('.compare-name').allInnerTexts()).toEqual(['quality_engineer_a', 'quality_engineer_b'].map((id) => stories.find((story) => story.id === id)!.setting));
});

test('P14: the defect-log and dependency tasters take real input, reveal an example, save what was noticed and keep a plan apart from an attempt', async ({ page }) => {
  // --- Defect log
  const log = experiment('taster_quality_engineer');
  const rows = log.materials!.rows as { line: string; issue: string; count: number }[];
  await go(page, '/taster/taster_quality_engineer/quality_engineer');
  await expect(page.getByRole('region', { name: 'Defect log' }).locator('tbody tr')).toHaveCount(rows.length);
  expect(await saved(page)).toBeNull(); // opening it saves nothing

  // A plan is not an attempt.
  await page.getByRole('button', { name: 'Save this as my next step for later' }).click();
  await expect(page.getByText('Next step saved. It is listed under Next step as planned, not started.')).toBeVisible();
  expect(await record(page, log.id)).toMatchObject({ status: 'planned', mode: 'in_app', responses: {}, revealed: false });
  await expect(page.locator('.step-status')).toHaveText('Status: Planned, not started');

  // Real input: add up the counts, pick the pattern, write a question.
  await page.getByLabel('Add up the counts by').selectOption('line');
  for (const line of new Set(rows.map((row) => row.line))) {
    const total = rows.filter((row) => row.line === line).reduce((sum, row) => sum + row.count, 0);
    await expect(page.getByRole('list', { name: 'Counts by line' })).toContainText(`Line ${line}: ${total} reported`);
  }
  await page.getByLabel('Line', { exact: true }).selectOption('B');
  await page.getByLabel('Issue', { exact: true }).selectOption('Loose cap');
  await page.getByLabel(log.questions[1]!).fill('How are the caps tightened on line B?');
  expect(await record(page, log.id)).toMatchObject({ status: 'in_progress', responses: { pattern_line: 'B', pattern_issue: 'Loose cap', '1': 'How are the caps tightened on line B?' }, revealed: false });
  await expect(page.locator('.step-status')).toHaveText('Status: Started, not finished');

  // Looking at the example is not completing the task.
  await page.getByRole('button', { name: 'Show an example approach' }).click();
  await expect(page.getByText(log.exampleApproach)).toBeVisible();
  expect(await record(page, log.id)).toMatchObject({ status: 'in_progress', revealed: true });

  await page.getByLabel(/What would you want more of, or less of/).fill('I liked hunting for the pattern.');
  await page.getByLabel('Where are you with this?').selectOption('tried');
  await page.getByRole('button', { name: 'Save what you noticed' }).click();
  await expect(page.getByText('Saved. Status: tried (self-reported).')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Line', { exact: true })).toHaveValue('B');
  await expect(page.getByLabel(log.questions[1]!)).toHaveValue('How are the caps tightened on line B?');
  await expect(page.getByLabel(/What would you want more of, or less of/)).toHaveValue('I liked hunting for the pattern.');
  await expect(page.getByText(log.exampleApproach)).toBeVisible();
  await expect(page.locator('.step-status')).toHaveText('Status: Tried (self-reported)');

  // --- Dependency plan
  const dependency = experiment('taster_project_coordinator');
  const tasks = dependency.materials!.tasks as { id: string; label: string }[];
  await go(page, '/taster/taster_project_coordinator/project_coordinator');
  const list = page.getByRole('list', { name: 'Tasks in your order' });
  await expect(list.locator('li')).toHaveCount(tasks.length);
  await expect(page.getByText('A dependency to look at.')).toBeVisible(); // the starting order breaks a dependency
  expect(await record(page, dependency.id)).toBeUndefined();
  for (let target = 0; target < tasks.length; target++) {
    const up = page.getByRole('button', { name: `Move ${tasks[target]!.label} up` });
    for (;;) {
      const index = await list.locator('li').evaluateAll((items, label) => items.findIndex((item) => item.querySelector(`[aria-label="Move ${label} up"]`)), tasks[target]!.label);
      if (index <= target) break;
      await up.focus();
      await page.keyboard.press('Enter'); // ordering works from the keyboard
      await expect(list.locator('li').nth(index - 1)).toContainText(tasks[target]!.label);
    }
  }
  await expect(page.getByText('Every task now comes after what it depends on.')).toBeVisible();
  expect(await record(page, dependency.id)).toMatchObject({ status: 'in_progress', responses: { order: 'A,B,C,D,E' } });
  await page.getByLabel(dependency.questions[1]!).fill('Building the page slips a day, so the review does too.');
  await page.getByRole('button', { name: 'Show an example approach' }).click();
  await expect(page.getByText(dependency.exampleApproach)).toBeVisible();
  await page.getByLabel(/What would you want more of, or less of/).fill('Sorting the order was satisfying.');
  await page.getByLabel('Where are you with this?').selectOption('completed');
  await page.getByRole('button', { name: 'Save what you noticed' }).click();
  await expect(page.getByText('Saved. Status: completed (self-reported).')).toBeVisible();
  await page.reload();
  expect(await list.locator('li').allInnerTexts()).toEqual(tasks.map((task) => expect.stringContaining(task.label)));
  await expect(page.getByLabel(dependency.questions[1]!)).toHaveValue('Building the page slips a day, so the review does too.');
  expect(await record(page, dependency.id)).toMatchObject({ status: 'completed', revealed: true, takeaway: 'Sorting the order was satisfying.' });

  // Next step lists the two with their different, self-reported statuses.
  await go(page, '/next');
  const card = (title: string) => page.locator('li.card', { hasText: title });
  await expect(card(log.title).locator('.step-status')).toHaveText('Tried (self-reported)');
  await expect(card(dependency.title).locator('.step-status')).toHaveText('Completed (self-reported)');
});

test('P15: every guided taster renders its supplied materials and questions safely; answers, the opened example and the takeaway survive navigation and reload', async ({ page }) => {
  const guided = experiments.filter((e) => e.kind === 'guided_taster');
  expect(guided).toHaveLength(22);
  for (const taster of guided) {
    await go(page, `/taster/${taster.id}/${taster.roleIds[0]}`);
    await expect(page.locator('h1')).toHaveText(taster.title);
    const text = await mainText(page);
    expect(text, taster.id).not.toMatch(/\[object Object\]|undefined|NaN/);
    // Every string and number in the supplied materials is on the page.
    const leaves: string[] = [];
    const walk = (value: unknown) => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
      else if (typeof value === 'string' || typeof value === 'number') leaves.push(String(value));
    };
    walk(taster.materials ?? {});
    expect(leaves.length, taster.id).toBeGreaterThan(0);
    for (const leaf of leaves) expect(text, `${taster.id}: ${leaf}`).toContain(leaf);
    for (const question of taster.questions) await expect(page.getByLabel(question, { exact: true })).toBeVisible();
    await expectNoOverflow(page, taster.id);
  }
  expect(await saved(page)).toBeNull();

  const taster = experiment('taster_bookkeeping');
  await go(page, '/taster/taster_bookkeeping/bookkeeping');
  await expect(page.getByRole('region', { name: 'Invoices' })).toBeVisible();
  await page.getByLabel(taster.questions[0]!).fill('Record B, the payment is lower. <i>odd</i>');
  await page.getByLabel(taster.questions[1]!).fill('Was 58 a typing slip for 85?');
  expect(await record(page, taster.id)).toMatchObject({ status: 'in_progress', responses: { '0': 'Record B, the payment is lower. <i>odd</i>', '1': 'Was 58 a typing slip for 85?' } });
  await page.getByRole('button', { name: 'Show an example approach' }).click();
  await expect(page.getByText(taster.exampleApproach)).toBeVisible();
  await page.getByLabel(/What would you want more of, or less of/).fill('I liked finding the mismatch.');
  await page.getByLabel('Where are you with this?').selectOption('tried');
  await page.getByRole('button', { name: 'Save what you noticed' }).click();
  await expect(page.getByText('Saved. Status: tried (self-reported).')).toBeVisible();

  const expectKept = async () => {
    await expect(page.getByLabel(taster.questions[0]!)).toHaveValue('Record B, the payment is lower. <i>odd</i>');
    await expect(page.getByLabel(taster.questions[1]!)).toHaveValue('Was 58 a typing slip for 85?');
    await expect(page.getByLabel(/What would you want more of, or less of/)).toHaveValue('I liked finding the mismatch.');
    await expect(page.getByText(taster.exampleApproach)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show an example approach' })).toHaveCount(0);
    await expect(page.locator('.step-status')).toHaveText('Status: Tried (self-reported)');
  };
  await page.reload();
  await expectKept();
  await page.getByRole('link', { name: 'Go to Next step' }).click();
  await expect(page.locator('li.card', { hasText: taster.title })).toContainText('You wrote: "I liked finding the mismatch."');
  await expect(page.locator('main i')).toHaveCount(0);
  await page.goBack();
  await expectKept();

  // "Completed" needs something written in the activity; stopping part way still keeps the reaction.
  const teacher = experiment('taster_k12_teacher');
  await go(page, '/taster/taster_k12_teacher/k12_teacher');
  await page.getByRole('button', { name: 'Show an example approach' }).click();
  await page.getByLabel('Where are you with this?').selectOption('completed');
  await page.getByRole('button', { name: 'Save what you noticed' }).click();
  await expect(page.getByText(/Write something in the activity first/)).toBeVisible();
  expect(await record(page, teacher.id)).toMatchObject({ status: 'in_progress', revealed: true });
  await page.getByLabel(/What would you want more of, or less of/).fill('Less of the noise.');
  await page.getByRole('button', { name: 'Stop here' }).click();
  expect(await record(page, teacher.id)).toMatchObject({ status: 'stopped', takeaway: 'Less of the noise.' });
});

test('P16 P17 D01: a conversation plan, a try and a self-reported completion differ on screen and in the export; practical notes are things to check, nothing more', async ({ page }) => {
  await go(page, '/taster/worker_conversation/quality_engineer');
  await expect(page.locator('main')).toContainText('it does not send a message, book a time or check that a conversation happened');
  await page.getByLabel(/Who could you ask/).fill("Sam's aunt, who works in a plant");
  await page.getByLabel('Question 1').fill('What did you do yesterday afternoon?');
  let conversation = await record(page, 'worker_conversation');
  expect(conversation).toMatchObject({ mode: 'conversation', status: 'planned', roleId: 'quality_engineer', conversation: { contact: "Sam's aunt, who works in a plant" } });
  expect(conversation.conversation.questions).toHaveLength(3);
  expect(conversation.conversation.questions[0]).toBe('What did you do yesterday afternoon?');

  const card = page.locator('li.card', { hasText: 'Plan a conversation with someone doing the work' });
  const checkIn = async (status: string, learned?: string, date?: string) => {
    await go(page, '/next');
    await card.getByText('Check in on this step').click();
    if (learned) await card.getByLabel('What did you learn from the conversation?').fill(learned);
    if (date) await card.getByLabel('Date').fill(date);
    await card.getByLabel('Where are you with this?').selectOption(status);
    await card.getByRole('button', { name: 'Save check-in' }).click();
  };
  const exported = async () => {
    await go(page, '/settings');
    return (await plan(page)).text;
  };

  // Planned.
  await go(page, '/next');
  await expect(card.locator('.step-status')).toHaveText('Planned, not started');
  await expect(card).toContainText('This app did not book or send anything, and what you record is self-reported.');
  let text = await exported();
  expect(text).toMatch(/^Plan a conversation with someone doing the work \(Quality engineer\)$/m);
  expect(text).toContain('- Kind: Conversation (self-reported; this app did not book or send anything)');
  expect(text).toContain('- Status: Planned, not started');
  expect(text).toContain("- Who you plan to contact: Sam's aunt, who works in a plant");
  expect(text).toContain('- What did you do yesterday afternoon?');
  expect(text).not.toContain('What you learned (self-reported)');

  // Tried.
  await checkIn('tried');
  await expect(card.getByText('Saved. Status: tried (self-reported).')).toBeVisible();
  await expect(card.locator('.step-status')).toHaveText('Tried (self-reported)');
  text = await exported();
  expect(text).toContain('- Status: Tried (self-reported)');
  expect(text).not.toContain('- Status: Planned, not started');

  // Completed, by the person's own report, with a date that stays the day they typed.
  await checkIn('completed', 'Most of the day is meetings and follow-up.', '2026-12-05');
  await expect(card.locator('.step-status')).toHaveText('Completed (self-reported), dated December 5, 2026');
  conversation = await record(page, 'worker_conversation');
  expect(conversation).toMatchObject({ status: 'completed', date: '2026-12-05', conversation: { learned: 'Most of the day is meetings and follow-up.' } });
  text = await exported();
  expect(text).toContain('- Status: Completed (self-reported)');
  expect(text).toContain('- Date you set: December 5, 2026');
  expect(text).toContain('What you learned (self-reported): Most of the day is meetings and follow-up.');
  expect(text).not.toMatch(/verified|confirmed|booked for you|appointment/i);

  // D01: the plan and its check-in survive a reload.
  await go(page, '/next');
  await page.reload();
  await expect(card.locator('.step-status')).toHaveText('Completed (self-reported), dated December 5, 2026');
  await expect(card).toContainText('You wrote: "Most of the day is meetings and follow-up."');
  expect(await mainText(page)).not.toMatch(/verified|we booked|has been booked|interview confirmed/i);

  // P17: practical needs are the person's notes. They filter nothing and are never treated as satisfied.
  await go(page, '/questions?step=activities&n=1');
  await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  await go(page, '/clues');
  const worthBefore = await worthALookTitles(page);
  expect(worthBefore.length).toBeGreaterThan(0);
  const things = page.locator('section[aria-labelledby=check]');
  await expect(things.getByRole('heading', { name: 'Things to check' })).toBeVisible();
  await expect(things).toContainText('They do not filter or change anything: this app has no local job or pay data, so it cannot check them for you.');
  await things.getByText('Add things to check').click();
  await things.getByLabel(/What you need to earn/).fill('At least 45,000 a year');
  await things.getByLabel(/Where you need or want to live/).fill('Within an hour of Lincoln');
  await things.getByLabel(/Training you could take on/).fill('One year at most');
  expect(await worthALookTitles(page)).toEqual(worthBefore);
  await go(page, '/library');
  await expect(page.locator('article')).toHaveCount(stories.length);
  await go(page, '/reflection');
  await expect(page.locator('main')).toContainText('About pay, you wrote: "At least 45,000 a year". This app has not checked it, so check it yourself.');
  await expect(page.locator('main')).toContainText('About location, you wrote: "Within an hour of Lincoln". This app has not checked it, so check it yourself.');
  expect(await mainText(page)).not.toMatch(/meets your|fits your (budget|salary|pay)|within your budget|pays (about|around|\$)/i);
  text = await exported();
  expect(text).toMatch(/^THINGS TO CHECK$/m);
  expect(text).toContain('These are your own notes. This app has no local job or pay data and did not check them.');
  expect(text).toContain('- Pay: At least 45,000 a year');
  expect(text).toContain('- Location: Within an hour of Lincoln');
  expect(text).toContain('- Pay: not supplied in this app. Check it yourself.');
  await go(page, '/clues');
  await page.reload();
  await expect(page.locator('section[aria-labelledby=check]').getByLabel(/What you need to earn/)).toHaveValue('At least 45,000 a year');
});
