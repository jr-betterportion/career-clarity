// Regressions for wording that is assembled in code.
import { describe, expect, it } from 'vitest';
import { content, CONVERSATION_EXPERIMENT_ID } from '../content';
import * as actions from '../state/actions';
import { readableExportMarkdown, readableExportText } from '../state/exports';
import { parseStateDocument } from '../state/serialize';
import { createStore } from '../state/store';
import { build, FakeStorage, fresh, step } from '../testing/helpers';
import { outlookSentences } from './outlook';
import { composeReflection } from './reflection';
import { jobFacts } from './taskmix';
import { reactionTargetName } from './workplace';

const textOf = (state: ReturnType<typeof fresh>, id: RegExp) => composeReflection(state).items.filter((i) => id.test(i.id)).map((i) => i.text).join('\n');

describe('assembled wording', () => {
  it('every task has its own practice phrase, and the next step uses it rather than a story activity', () => {
    for (const taster of content.experiments) {
      if (taster.id === CONVERSATION_EXPERIMENT_ID) continue;
      expect(taster.practice, taster.id).toMatch(/^[a-z].+[^.]$/);
    }
    const state = build([step(actions.addDirection, { roleId: 'registered_nurse' })]);
    expect(textOf(state, /^next:taster/)).toContain('In it you would sort shift notes into a clear handoff, in a small way.');
  });

  it('reads the inverted BLS titles as prose', () => {
    for (const [soc, occupation] of Object.entries(content.outlook.occupations)) {
      expect(outlookSentences(occupation, content.outlook)[0], soc).not.toMatch(/of [a-z ]+, (religious|wholesale|except)/);
    }
  });

  it('does not double quotes or full stops around what is quoted', () => {
    for (const scenario of content.scenarios) expect(reactionTargetName(scenario)).not.toContain('""');
    const state = build([step(actions.addOwnDislike, { text: 'a boss who "jokes"' })]);
    expect(textOf(state, /^drained:own/)).toBe(`In your own words: "a boss who 'jokes'"`);
  });

  it('never doubles quotes around words the person typed that carry their own', () => {
    const typed = '"Quick" meetings, he called them "quick"';
    const state = build([
      step(actions.setFaithNote, { text: typed }),
      step(actions.setPracticalNote, { field: 'location', text: typed }),
      step(actions.saveExperiment, { roleId: 'bookkeeping', description: typed }),
      step(actions.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], note: typed, useInAdvice: true } }),
    ]);
    const said = composeReflection(state).items.filter((item) => item.text.includes('meetings, he called them'));
    expect(said.length).toBeGreaterThanOrEqual(4);
    for (const item of said) expect(item.text, item.id).not.toMatch(/""|"'"|''/);
    expect(textOf(state, /^faith:note$/)).toBe(`You wrote: "'Quick' meetings, he called them 'quick'"`);
  });

  it('keeps a hidden item hidden when quote marks inside a note are now shown as single quotes', () => {
    const typed = 'they "might" pay';
    const state = build([
      step(actions.setPracticalNote, { field: 'pay', text: typed }),
      step(actions.saveExperiment, { roleId: 'bookkeeping', description: typed, takeaway: typed, status: 'in_progress' }),
    ]);
    // The ids the previous release gave, worked out from its wording.
    const hash = (text: string) => [...text].reduce((h, c) => ((h * 33) ^ c.codePointAt(0)!) >>> 0, 5381).toString(36);
    const record = state.experiments[0]!;
    const ids = composeReflection(state).items.map((item) => item.id);
    expect(ids).toContain(`condition:practical:pay:${hash(`About pay, you wrote: "${typed}". This app has not checked it, so check it yourself.`)}`);
    expect(ids).toContain(`next:takeaway:${record.id}:${hash(`After "${typed}" you wrote: "${typed}"`)}`);
  });

  it('does not run the next sentence of the overview on from a dislike typed without a full stop', () => {
    const state = build([
      step(actions.addOwnDislike, { text: 'Being watched.' }),
      step(actions.addOwnDislike, { text: 'meetings with no agenda' }),
      step(actions.addOwnDislike, { text: 'Long commutes.' }),
      step(actions.setPracticalNote, { field: 'pay', text: 'enough to rent alone' }),
    ]);
    const { overview } = composeReflection(state);
    expect(overview).toContain('"meetings with no agenda"\u2028');
    expect(overview).not.toContain('"meetings with no agenda" ');
    expect(overview).toContain('"Being watched." ');
    expect(readableExportText(state, '2026-11-29T12:00:00.000Z')).not.toContain('"meetings with no agenda" In your own words');
  });

  it('names the example in a direction line even when the line listing its tasks is hidden or cut', () => {
    const state = build([
      step(actions.answerReaction, { featureId: 'explain', scope: 'global', answer: 'no' }),
      step(actions.addDirection, { roleId: 'paramedic' }),
    ]);
    expect(textOf(state, /^direction:paramedic$/)).toMatch(/The paramedic example \(.+\) includes it/);
  });

  it('shows O*NET dates as month names', () => {
    expect(jobFacts('registered_nurse')!.sampleNote).not.toMatch(/\d\d\/\d{4}/);
  });

  it('every role shows readable months, on screen and in both readable exports', () => {
    const month = /data from (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/;
    for (const role of content.roles) {
      const note = jobFacts(role.id)!.sampleNote;
      if (note) expect(note, role.id).toMatch(month);
      const state = build([step(actions.addDirection, { roleId: role.id })]);
      const now = '2026-11-29T12:00:00.000Z';
      for (const text of [readableExportText(state, now), readableExportMarkdown(state, now)]) expect(text, role.id).not.toMatch(/\b(0[1-9]|1[0-2])\/(19|20)\d\d\b/);
    }
  });

  it('an import with the wrong shape names no field', () => {
    const result = parseStateDocument(JSON.stringify({ ...fresh(), signals: 'nope' }));
    expect(result).toMatchObject({ ok: false, code: 'wrong_shape' });
    expect((result as { message: string }).message).not.toContain('signals');
  });

  it('blocked storage is not reported as a full one', () => {
    const storage = new FakeStorage();
    const store = createStore({ storage });
    storage.setItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    store.dispatch(actions.addDirection, { roleId: 'paramedic' });
    expect(store.getSnapshot().status.memoryOnlyReason).toBe('unavailable');
  });
});
