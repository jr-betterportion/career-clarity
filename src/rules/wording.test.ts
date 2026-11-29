// Regressions for wording that is assembled in code.
import { describe, expect, it } from 'vitest';
import { content, CONVERSATION_EXPERIMENT_ID } from '../content';
import * as actions from '../state/actions';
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
