// Test helpers only. Not imported by the app.
import { content } from '../content';
import type { Action, ActionContext, ActionResult } from '../state/actions';
import { emptyState, type AppState } from '../state/schema';
import type { StorageLike } from '../state/store';

export const T0 = '2026-11-27T10:00:00.000Z';

export function makeCtx(): ActionContext {
  let n = 0;
  let tick = 0;
  return {
    get now() {
      return new Date(Date.parse(T0) + 1000 * tick++).toISOString();
    },
    newId: () => `id${++n}`,
  };
}

export const fresh = (): AppState => emptyState(content.contentVersion, T0);

/** Applies actions in order and fails loudly if one is refused. */
export function build(steps: ((state: AppState, ctx: ActionContext) => ActionResult<unknown>)[], start: AppState = fresh()): AppState {
  const ctx = makeCtx();
  return steps.reduce((state, step) => {
    const result = step(state, ctx);
    if (!result.ok) throw new Error(`step refused: ${result.error?.code} ${result.error?.message}`);
    return result.state;
  }, start);
}

export const step =
  <P, R>(action: Action<P, R>, payload: P) =>
  (state: AppState, ctx: ActionContext) =>
    action(state, payload, ctx);

export class FakeStorage implements StorageLike {
  data = new Map<string, string>();
  failRead = false;
  failWrite = false;
  writes = 0;
  getItem(key: string) {
    if (this.failRead) throw new Error('SecurityError');
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.failWrite) throw new Error('QuotaExceededError');
    this.writes++;
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

// ---------------------------------------------------------------------------------------------------------
// A full profile built only through the public actions.
import * as a from '../state/actions';

export const HARD_MOMENT = 'pm_quality_engineer_a';
export const SUPPORTIVE_SCENARIO = 'sc_someone_makes_time';

export const reactionSteps = [
  step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes', origin: { kind: 'prompt', id: 'investigate' } }),
  step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }),
  step(a.answerReaction, { featureId: 'reconcile', scope: 'quality_engineer_a', answer: 'yes', origin: { kind: 'activity', id: 'quality_engineer_a_task_2' } }),
  step(a.answerReaction, { featureId: 'explain', scope: 'global', answer: 'no' }),
  step(a.answerReaction, { featureId: 'desk_setting', scope: 'global', answer: 'no', reason: 'dislike_condition' }),
  step(a.answerReaction, { featureId: 'reactive_pace', scope: 'global', answer: 'yes' }),
  step(a.answerReaction, { featureId: 'persuade', scope: 'global', answer: 'no', reason: 'unfamiliar' }),
  step(a.answerReaction, { featureId: 'support', scope: 'global', answer: 'not_sure' }),
  step(a.addPriority, { featureId: 'investigate' }),
];

export const assessmentSteps = [
  step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], frustrations: ['tenacity'], resonance: 'partly', note: 'The wonder part sounds like me on a good day.', useInAdvice: true } }),
  step(a.saveAssessment, { framework: 'cliftonStrengths', input: { themes: ['Learner', 'Ideation', 'Analytical', 'Relator', 'Responsibility'], orderKnown: true, useInAdvice: true } }),
  step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: ' infj-t ', sourceChoice: 'not_sure', useInAdvice: true } }),
  step(a.saveAssessment, { framework: 'onetInterests', input: { areas: ['I', 'A'], orderKnown: true, useInAdvice: true } }),
];

export const richState = (): AppState =>
  build([
    ...reactionSteps,
    step(a.toggleDislike, { dislikeId: 'phone_time' }),
    step(a.toggleDislike, { dislikeId: 'sitting' }),
    step(a.toggleDislike, { dislikeId: 'micromanaged' }),
    step(a.toggleDislike, { dislikeId: 'paperwork' }),
    step(a.addOwnDislike, { text: 'being left out of decisions' }),
    step(a.setWorkplaceReaction, { id: HARD_MOMENT, answer: 'draining', note: 'This happened at my last job.' }),
    step(a.setWorkplaceReaction, { id: SUPPORTIVE_SCENARIO, answer: 'energizing' }),
    ...assessmentSteps,
    step(a.markStoryViewed, { storyId: 'quality_engineer_a' }),
    step(a.startBatch, { entryStoryId: 'quality_engineer_a' }),
    step(a.addDirection, { roleId: 'quality_engineer' }),
    step(a.addDirection, { roleId: 'customer_support' }),
    step(a.setComparison, { storyIds: ['quality_engineer_a', 'graphic_designer_a'] }),
    step(a.saveExperiment, { experimentId: 'taster_quality_engineer', roleId: 'quality_engineer', date: '2026-12-05' }),
    step(a.saveExperiment, { experimentId: 'worker_conversation', roleId: 'quality_engineer', conversation: { contact: 'My uncle Dan, who works at a plant', questions: ['What did you do yesterday?'] } }),
    step(a.setPracticalNote, { field: 'pay', text: 'I need to cover rent by June.' }),
    step(a.setNote, { key: 'quality_engineer_a', text: 'I liked the detective part.' }),
    step(a.setFaithNote, { text: 'Work that helps families.' }),
  ]);
