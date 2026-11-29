import { describe, expect, it } from 'vitest';
import { catalog, content } from '../content';
import { evaluateStory, explainStory, rankStories } from '../rules/engine';
import { worthALook } from '../rules/taskmix';
import { composeReflection } from '../rules/reflection';
import { build, fresh, makeCtx, reactionSteps, richState, step } from '../testing/helpers';
import * as a from './actions';
import { LIMITS, stateSchema, type AppState } from './schema';
import { exportJson, parseStateDocument } from './serialize';

const run = <P, R>(state: AppState, action: a.Action<P, R>, payload: P) => action(state, payload, makeCtx());
const qeA = catalog.story('quality_engineer_a')!;
const qeB = catalog.story('quality_engineer_b')!;

describe('reactions', () => {
  it('saves the answer first; the optional why is added later or never (P03)', () => {
    const answered = build([step(a.answerReaction, { featureId: 'reconcile', scope: 'global', answer: 'no' })]);
    expect(answered.signals).toMatchObject([{ featureId: 'reconcile', answer: 'no', reason: null, revision: 1 }]);
    expect(evaluateStory(qeA, answered).negativeFeatureIds).toEqual(['reconcile']);
    const explained = build([step(a.setReactionReason, { featureId: 'reconcile', scope: 'global', reason: 'unfamiliar' })], answered);
    expect(explained.signals).toMatchObject([{ id: answered.signals[0]!.id, answer: 'no', reason: 'unfamiliar', revision: 2 }]);
    expect(evaluateStory(qeA, explained).negativeFeatureIds).toEqual([]); // unfamiliar is not a dislike (P05)
    expect(run(fresh(), a.setReactionReason, { featureId: 'reconcile', scope: 'global', reason: 'unfamiliar' }).ok).toBe(false);
  });

  it('an edit replaces the answer for its key instead of adding a vote', () => {
    const state = build(Array.from({ length: 4 }, () => step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' as const })));
    expect(state.signals).toHaveLength(1);
    expect(state.signals[0]!.revision).toBe(4);
    expect(evaluateStory(qeA, state).usableFeatureCount).toBe(1);
  });

  it('Yes to Not sure removes the reason and the priority at once (P06)', () => {
    const liked = build([step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' }), step(a.answerReaction, { featureId: 'reconcile', scope: 'global', answer: 'no' }), step(a.addPriority, { featureId: 'investigate' }), step(a.addPriority, { featureId: 'reconcile' })]);
    expect(explainStory(qeA, liked).positives).toHaveLength(1);
    const unsure = build([step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'not_sure' })], liked);
    expect(unsure.priorities).toEqual(['reconcile']);
    expect(explainStory(qeA, unsure).positives).toEqual([]);
    expect(evaluateStory(qeA, unsure).compatibility).toBe(-1);
    expect(unsure.signals.filter((s) => s.featureId === 'investigate')).toHaveLength(1);
  });

  it('a story answer overrides only there; Not sure keeps a contextual unknown; Clear lets the general answer back (P07)', () => {
    const general = build([step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' })]);
    const overridden = build([step(a.answerReaction, { featureId: 'investigate', scope: qeA.id, answer: 'no' })], general);
    expect(evaluateStory(qeA, overridden).compatibility).toBe(-1);
    expect(evaluateStory(qeB, overridden).compatibility).toBe(1);
    const unsure = build([step(a.answerReaction, { featureId: 'investigate', scope: qeA.id, answer: 'not_sure' })], overridden);
    expect(evaluateStory(qeA, unsure).compatibility).toBeNull();
    const cleared = run(unsure, a.clearReaction, { featureId: 'investigate', scope: qeA.id });
    expect(evaluateStory(qeA, cleared.state).compatibility).toBe(1);
    expect(cleared.removed).toMatchObject({ scope: qeA.id, answer: 'not_sure' });
    // Undo hands the removed answer back
    expect(run(cleared.state, a.restoreReaction, { signal: cleared.removed! }).state.signals).toEqual(unsure.signals);
  });

  it('Skip is stored as an answer and counts as unknown; Clear removes the record', () => {
    const skipped = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'skipped' })]);
    expect(skipped.signals[0]!.answer).toBe('skipped');
    expect(rankStories(skipped).some((r) => r.supported)).toBe(false);
    expect(run(skipped, a.clearReaction, { featureId: 'create', scope: 'global' }).state.signals).toEqual([]);
  });

  it('"This applies generally" makes the story answer the general one', () => {
    const state = build([step(a.answerReaction, { featureId: 'create', scope: 'graphic_designer_a', answer: 'yes' }), step(a.applyGenerally, { featureId: 'create', storyId: 'graphic_designer_a' })]);
    expect(state.signals).toMatchObject([{ featureId: 'create', scope: 'global', answer: 'yes' }]);
    expect(evaluateStory(catalog.story('k12_teacher_b')!, state).positiveFeatureIds).toEqual(['create']);
  });

  it('refuses unknown features and stories without changing anything', () => {
    const state = fresh();
    for (const payload of [{ featureId: 'nope', scope: 'global' }, { featureId: 'create', scope: 'nope' }]) {
      const result = run(state, a.answerReaction, { ...payload, answer: 'yes' });
      expect(result.ok).toBe(false);
      expect(result.state).toBe(state);
    }
  });
});

describe('priorities', () => {
  const base = build((['investigate:yes', 'create:yes', 'reconcile:no', 'explain:no'] as const).map((pair) => step(a.answerReaction, { featureId: pair.split(':')[0]!, scope: 'global', answer: pair.split(':')[1] as 'yes' | 'no' })));

  it('ranks up to three wanted or avoided features and refuses a fourth, an unknown and a Not sure', () => {
    const three = build([step(a.addPriority, { featureId: 'investigate' }), step(a.addPriority, { featureId: 'create' }), step(a.addPriority, { featureId: 'reconcile' })], base);
    expect(three.priorities).toEqual(['investigate', 'create', 'reconcile']);
    expect(run(three, a.addPriority, { featureId: 'explain' }).error?.code).toBe('max_priorities');
    const unsure = build([step(a.answerReaction, { featureId: 'support', scope: 'global', answer: 'not_sure' })], base);
    expect(run(unsure, a.addPriority, { featureId: 'support' }).error?.code).toBe('not_eligible');
  });

  it('moves up and down with buttons, refuses a move past the end, and changes weighting only', () => {
    const two = build([step(a.addPriority, { featureId: 'investigate' }), step(a.addPriority, { featureId: 'reconcile' })], base);
    const moved = run(two, a.movePriority, { featureId: 'reconcile', direction: 'up' });
    expect(moved.state.priorities).toEqual(['reconcile', 'investigate']);
    expect(moved.state.signals).toEqual(two.signals);
    expect(evaluateStory(qeA, two).compatibility!).toBeGreaterThan(evaluateStory(qeA, moved.state).compatibility!);
    expect(run(moved.state, a.movePriority, { featureId: 'reconcile', direction: 'up' })).toMatchObject({ ok: false, error: { code: 'at_end', message: 'That is already first.' } });
    expect(run(moved.state, a.movePriority, { featureId: 'investigate', direction: 'down' }).error?.code).toBe('at_end');
    const removed = run(moved.state, a.removePriority, { featureId: 'reconcile' });
    expect(removed.removed).toEqual({ featureId: 'reconcile', position: 0 });
    expect(run(removed.state, a.addPriority, removed.removed!).state.priorities).toEqual(moved.state.priorities);
  });
});

describe('batches', () => {
  const reparsed = (state: AppState) => stateSchema.parse(JSON.parse(JSON.stringify(state)));
  const startFromStory = step(a.startBatch, { entryStoryId: 'quality_engineer_a' });
  const moveOn = step(a.markStoryCompleted, { storyId: 'quality_engineer_a' });

  it('a set started from a story holds that story, with the other two not chosen yet (PRODUCT_RULES section 6)', () => {
    const started = build([startFromStory]);
    const batch = started.batches[0]!;
    expect(batch).toMatchObject({ storyIds: ['quality_engineer_a'], slots: ['entry'], pending: 2, sparseEvidence: false, contentVersion: content.contentVersion });
    expect(started.currentBatchId).toBe(batch.id);
    // answers, dislikes and opening other stories do not choose anything yet
    const busy = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.toggleDislike, { dislikeId: 'sitting' }), step(a.markStoryViewed, { storyId: 'quality_engineer_a' }), step(a.markStoryViewed, { storyId: 'bookkeeping_a' })], started);
    expect(busy.batches[0]).toMatchObject({ storyIds: ['quality_engineer_a'], pending: 2 });
    expect(reparsed(busy)).toEqual(busy); // a refresh restores the set exactly as it is, still waiting
    expect(build([step(a.endBatch, undefined), step(a.fillBatch, undefined)], busy).batches[0]!.storyIds).toEqual(['quality_engineer_a']); // "Stop here" leaves it unfilled
  });

  it('the other two are chosen once, from the answers as they stand when the person moves on, and are frozen from then on (P02, P09)', () => {
    // nothing said yet: an honest varied fallback
    const unsaid = build([startFromStory, moveOn]);
    expect(unsaid.batches[0]).toMatchObject({ storyIds: ['quality_engineer_a', 'campus_minister_a', 'marketing_coordinator_a'], slots: ['entry', 'fallback', 'broadening'], sparseEvidence: true, completedStoryIds: ['quality_engineer_a'] });
    expect('pending' in unsaid.batches[0]!).toBe(false);

    // a general answer given after the set started (the optional questions) decides the supported slot
    const answered = build([startFromStory, step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), moveOn]);
    const batch = answered.batches[0]!;
    expect(batch).toMatchObject({ storyIds: ['quality_engineer_a', 'graphic_designer_a', 'campus_minister_b'], slots: ['entry', 'supported', 'broadening'], sparseEvidence: false });
    expect('pending' in batch).toBe(false);
    expect(reparsed(answered)).toEqual(answered); // a refresh restores the filled set

    // frozen: later edits, moving on again and asking again change nothing in the set
    const edited = build(
      [
        step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'no' }),
        step(a.answerReaction, { featureId: 'build_repair', scope: 'global', answer: 'yes' }),
        step(a.toggleDislike, { dislikeId: 'sitting' }),
        step(a.addPriority, { featureId: 'build_repair' }),
        moveOn,
        step(a.fillBatch, undefined),
      ],
      answered,
    );
    expect(edited.batches).toEqual(answered.batches);
    expect(explainStory(catalog.story('graphic_designer_a')!, edited).positives).toEqual([]); // insights did update
  });

  it('an answer given on the first story reaches the other two when the person makes it general; a story-only answer stays with that story', () => {
    const yesHere = step(a.answerReaction, { featureId: 'investigate', scope: 'quality_engineer_a', answer: 'yes', origin: { kind: 'activity', id: 'quality_engineer_a_task_1' } });
    const general = build([startFromStory, yesHere, step(a.applyGenerally, { featureId: 'investigate', storyId: 'quality_engineer_a' }), moveOn]).batches[0]!;
    expect(general).toMatchObject({ slots: ['entry', 'supported', 'broadening'], sparseEvidence: false });
    expect(general.storyIds[1]).toBe('electrical_apprentice_b');
    expect(catalog.story(general.storyIds[1]!)!.discoveryActivityFeatureIds).toContain('investigate');
    // A reaction inside a story is about that story (PRODUCT_RULES section 2): it supports no other example, and the set says so.
    const storyOnly = build([startFromStory, yesHere, moveOn]).batches[0]!;
    expect(storyOnly).toMatchObject({ storyIds: ['quality_engineer_a', 'campus_minister_a', 'marketing_coordinator_a'], slots: ['entry', 'fallback', 'broadening'], sparseEvidence: true });
    expect(new Set(general.storyIds.map((id) => catalog.story(id)!.roleId)).size).toBe(3);
  });

  it('"What is next?" chooses the rest without finishing the first story, and moving on afterwards picks nothing again', () => {
    const asked = build([startFromStory, step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.fillBatch, undefined)]);
    expect(asked.batches[0]).toMatchObject({ storyIds: ['quality_engineer_a', 'graphic_designer_a', 'campus_minister_b'], completedStoryIds: [] });
    const moved = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'no' }), moveOn], asked);
    expect(moved.batches[0]!.storyIds).toEqual(asked.batches[0]!.storyIds);
    expect(moved.batches[0]!.completedStoryIds).toEqual(['quality_engineer_a']);
  });

  it('swap and Undo work while the set is waiting and after it is filled; a swapped-out role is not chosen later', () => {
    const waiting = build([startFromStory]);
    const swapped = run(waiting, a.swapBatchStoryAction, { storyId: 'quality_engineer_a' });
    expect(swapped.state.batches[0]).toMatchObject({ pending: 2, dismissedRoleIds: ['quality_engineer'] });
    expect(swapped.state.batches[0]!.storyIds).toHaveLength(1);
    const first = swapped.state.batches[0]!.storyIds[0]!;
    const filled = run(run(swapped.state, a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' }).state, a.markStoryCompleted, { storyId: first }).state.batches[0]!;
    expect(filled.storyIds).toHaveLength(3);
    expect(filled.storyIds[0]).toBe(first);
    expect(filled.storyIds.map((id) => catalog.story(id)!.roleId)).not.toContain('quality_engineer'); // although its stories are the best match for the Yes
    expect(run(swapped.state, a.restoreBatchStory, swapped.removed!).state.batches).toEqual(waiting.batches);

    const full = build([startFromStory, moveOn]);
    const second = full.batches[0]!.storyIds[1]!;
    const after = run(full, a.swapBatchStoryAction, { storyId: second });
    expect(after.state.batches[0]!.storyIds[1]).not.toBe(second);
    expect(after.state.batches[0]!.storyIds[2]).toBe(full.batches[0]!.storyIds[2]);
    expect(run(after.state, a.restoreBatchStory, after.removed!).state.batches).toEqual(full.batches);
  });

  it('a saved three-story set from before this change stays valid and is never re-picked', () => {
    const legacy = stateSchema.parse({
      ...JSON.parse(JSON.stringify(fresh())),
      batches: [{ id: 'b1', storyIds: ['quality_engineer_a', 'graphic_designer_a', 'bookkeeping_a'], slots: ['entry', 'broadening', 'broadening'], sparseEvidence: false, contentVersion: content.contentVersion, createdAt: fresh().updatedAt }],
      currentBatchId: 'b1',
    });
    const after = build([step(a.answerReaction, { featureId: 'support', scope: 'global', answer: 'yes' }), step(a.fillBatch, undefined), step(a.markStoryCompleted, { storyId: 'quality_engineer_a' })], legacy);
    expect(after.batches[0]!.storyIds).toEqual(['quality_engineer_a', 'graphic_designer_a', 'bookkeeping_a']);
    expect(after.batches[0]!.slots).toEqual(['entry', 'broadening', 'broadening']);
    expect(stateSchema.safeParse({ ...legacy, batches: [{ ...legacy.batches[0]!, pending: 0 }] }).success).toBe(false); // a filled set carries no pending count
  });

  it('a set started without a story is chosen and frozen at once, as before', () => {
    const started = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.startBatch, {})]);
    expect(started.batches[0]).toMatchObject({ storyIds: ['graphic_designer_a', 'marketing_coordinator_a', 'quality_engineer_a'], slots: ['supported', 'supported', 'broadening'], sparseEvidence: false });
    expect('pending' in started.batches[0]!).toBe(false);
    expect(build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'no' }), step(a.fillBatch, undefined)], started).batches).toEqual(started.batches);
  });

  it('tracks viewed and completed positions, and exposure is not a reaction', () => {
    const state = build([step(a.startBatch, { entryStoryId: 'quality_engineer_a' }), step(a.markStoryViewed, { storyId: 'quality_engineer_a' }), step(a.markStoryCompleted, { storyId: 'quality_engineer_a' }), step(a.markStoryViewed, { storyId: 'bookkeeping_a' })]);
    expect(state.batches[0]).toMatchObject({ viewedStoryIds: ['quality_engineer_a'], completedStoryIds: ['quality_engineer_a'] });
    expect(state.seenStoryIds).toEqual(['quality_engineer_a', 'bookkeeping_a']);
    expect(state.signals).toEqual([]);
    expect(rankStories(state).some((r) => r.supported)).toBe(false);
  });

  it('a new batch keeps the profile and earlier batches and prefers unseen stories', () => {
    const first = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.startBatch, {}), step(a.markStoryViewed, { storyId: 'graphic_designer_a' }), step(a.markStoryViewed, { storyId: 'marketing_coordinator_a' })]);
    const second = build([step(a.startBatch, {})], first);
    expect(second.batches).toHaveLength(2);
    expect(second.batches[0]!.endedAt).toBeDefined();
    expect(second.batches[1]!.storyIds.slice(0, 2)).toEqual(['graphic_designer_b', 'k12_teacher_b']);
    expect(second.signals).toEqual(first.signals);
    const ended = build([step(a.endBatch, undefined)], second);
    expect(ended.currentBatchId).toBeNull();
    expect(ended.batches).toHaveLength(2);
  });

  it('"Not for this batch" changes only the current batch and records no dislike', () => {
    const started = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.startBatch, {})]);
    const swapped = run(started, a.swapBatchStoryAction, { storyId: 'graphic_designer_a' });
    expect(swapped.ok).toBe(true);
    expect(swapped.state.batches[0]!.storyIds).toEqual(['k12_teacher_b', ...started.batches[0]!.storyIds.slice(1)]);
    expect(swapped.state.batches[0]!.dismissedRoleIds).toEqual(['graphic_designer']);
    expect(swapped.state.signals).toEqual(started.signals);
    expect(swapped.state.dislikes).toBeUndefined();
    expect(rankStories(swapped.state)).toEqual(rankStories(started));
    expect(run(started, a.swapBatchStoryAction, { storyId: 'bookkeeping_a' }).error?.code).toBe('not_in_batch');
  });

  it('Undo of "Not for this batch" puts the previous story back exactly, and is refused once the position changed again', () => {
    const started = build([step(a.answerReaction, { featureId: 'create', scope: 'global', answer: 'yes' }), step(a.startBatch, {}), step(a.markStoryViewed, { storyId: 'graphic_designer_a' })]);
    const swapped = run(started, a.swapBatchStoryAction, { storyId: 'graphic_designer_a' });
    expect(swapped.removed).toMatchObject({ storyId: 'graphic_designer_a', replacementId: 'k12_teacher_b', position: 0, viewed: true });
    // The replacement was opened before Undo was pressed.
    const opened = run(swapped.state, a.markStoryViewed, { storyId: 'k12_teacher_b' }).state;
    const undone = run(opened, a.restoreBatchStory, swapped.removed!);
    expect(undone.ok).toBe(true);
    expect(undone.state.batches).toEqual(started.batches);
    expect(stateSchema.safeParse(undone.state).success).toBe(true);
    expect(undone.state.signals).toEqual(started.signals);
    // Swapped a second time: the first Undo no longer applies and changes nothing.
    const again = run(swapped.state, a.swapBatchStoryAction, { storyId: 'k12_teacher_b' });
    const stale = run(again.state, a.restoreBatchStory, swapped.removed!);
    expect(stale.error?.code).toBe('not_in_batch');
    expect(stale.state).toBe(again.state);
    // The second Undo then the first restore the batch step by step.
    const back = run(run(again.state, a.restoreBatchStory, again.removed!).state, a.restoreBatchStory, swapped.removed!);
    expect(back.state.batches).toEqual(started.batches);
    // After the set has ended there is nothing to undo into.
    expect(run(run(swapped.state, a.endBatch, undefined).state, a.restoreBatchStory, swapped.removed!).ok).toBe(false);
  });
});

describe('dislikes from past work (R01)', () => {
  it('ticks, unticks, adds own words, edits and deletes, all apart from signals', () => {
    let state = build([step(a.toggleDislike, { dislikeId: 'phone_time' }), step(a.toggleDislike, { dislikeId: 'micromanaged' }), step(a.addOwnDislike, { text: '  being ignored in meetings  ' })]);
    expect(state.dislikes).toEqual({ ticked: ['phone_time', 'micromanaged'], own: [{ id: 'id1', text: 'being ignored in meetings' }] });
    state = build([step(a.toggleDislike, { dislikeId: 'phone_time' }), step(a.editOwnDislike, { id: 'id1', text: 'being talked over' })], state);
    expect(state.dislikes).toEqual({ ticked: ['micromanaged'], own: [{ id: 'id1', text: 'being talked over' }] });
    const removed = run(state, a.removeOwnDislike, { id: 'id1' });
    expect(removed.state.dislikes!.own).toEqual([]);
    expect(removed.removed).toEqual({ id: 'id1', text: 'being talked over', position: 0 });
    expect(run(removed.state, a.addOwnDislike, removed.removed!).state.dislikes).toEqual(state.dislikes); // undo
    expect(state.signals).toEqual([]);
    expect(state.priorities).toEqual([]);
  });

  it('bounds own words and refuses unknown list items; the text is stored exactly as typed', () => {
    const state = fresh();
    expect(run(state, a.addOwnDislike, { text: '   ' }).error?.code).toBe('empty');
    expect(run(state, a.addOwnDislike, { text: 'x'.repeat(LIMITS.shortText + 1) })).toMatchObject({ ok: false, state, error: { code: 'too_long' } });
    expect(run(state, a.toggleDislike, { dislikeId: 'nope' }).ok).toBe(false);
    const script = '<img src=x onerror=alert(1)> I hate numbers';
    const saved = run(state, a.addOwnDislike, { text: script }).state;
    expect(saved.dislikes!.own[0]!.text).toBe(script);
    expect(saved.signals).toEqual([]);
  });

  it('never creates a signal, changes compatibility, changes a frozen batch or hides a role (R02)', () => {
    const before = build([step(a.answerReaction, { featureId: 'support', scope: 'global', answer: 'yes' }), step(a.startBatch, { entryStoryId: 'quality_engineer_a' })]);
    const after = build(content.dislikes.map((d) => step(a.toggleDislike, { dislikeId: d.id })), before);
    expect(after.signals).toEqual(before.signals);
    expect(after.batches).toEqual(before.batches);
    expect(rankStories(after)).toEqual(rankStories(before));
    expect(rankStories(after)).toHaveLength(content.stories.length);
    expect(worthALook(after).items.some((i) => i.headsUps.length > 0)).toBe(true);
  });
});

describe('people reactions, comparison and directions', () => {
  it('saves, changes and clears a people reaction with its note (R04, R05)', () => {
    const saved = build([step(a.setWorkplaceReaction, { id: 'sc_make_it_better', answer: 'draining', note: 'my last supervisor' }), step(a.setWorkplaceReaction, { id: 'sc_make_it_better', answer: 'fine' })]);
    expect(saved.workplaceReactions!.sc_make_it_better).toMatchObject({ answer: 'fine', note: 'my last supervisor' });
    const cleared = run(saved, a.clearWorkplaceReaction, { id: 'sc_make_it_better' });
    expect(cleared.state.workplaceReactions).toEqual({});
    expect(run(cleared.state, a.setWorkplaceReaction, cleared.removed!).state.workplaceReactions!.sc_make_it_better).toMatchObject({ answer: 'fine', note: 'my last supervisor' });
    expect(run(fresh(), a.setWorkplaceReaction, { id: 'nope', answer: 'fine' }).ok).toBe(false);
  });

  it('compares at most two real stories and never fills the pair itself (P11)', () => {
    const state = fresh();
    expect(state.comparison).toEqual([]);
    expect(run(state, a.setComparison, { storyIds: ['quality_engineer_a'] }).state.comparison).toEqual(['quality_engineer_a']);
    expect(run(state, a.setComparison, { storyIds: ['quality_engineer_a', 'bookkeeping_a', 'it_support_a'] }).error?.code).toBe('max_comparison');
    expect(run(state, a.setComparison, { storyIds: ['quality_engineer_a', 'nope'] }).ok).toBe(false);
  });

  it('remembers that a single choice sits in the second picker, and only then', () => {
    const second = run(fresh(), a.setComparison, { storyIds: ['bookkeeping_a'], secondOnly: true }).state;
    expect(second).toMatchObject({ comparison: ['bookkeeping_a'], comparisonSecondOnly: true });
    expect(parseStateDocument(JSON.stringify(second))).toMatchObject({ ok: true, state: { comparisonSecondOnly: true } });
    for (const storyIds of [['quality_engineer_a', 'bookkeeping_a'], ['bookkeeping_a'], []]) {
      expect(run(second, a.setComparison, { storyIds }).state.comparisonSecondOnly).toBeUndefined();
    }
  });

  it('holds up to three chosen directions and refuses a fourth with the message to show (R09)', () => {
    expect(fresh().directions).toBeUndefined(); // never auto-filled
    expect(richState().directions).toEqual(['quality_engineer', 'customer_support']);
    const three = build(['k12_teacher', 'fundraiser', 'registered_nurse'].map((roleId) => step(a.addDirection, { roleId })));
    const fourth = run(three, a.addDirection, { roleId: 'bookkeeping' });
    expect(fourth).toMatchObject({ ok: false, error: { code: 'max_directions', message: 'You can choose up to three directions.' } });
    expect(fourth.state).toBe(three);
    const removed = run(three, a.removeDirection, { roleId: 'fundraiser' });
    expect(removed.state.directions).toEqual(['k12_teacher', 'registered_nurse']);
    expect(run(removed.state, a.addDirection, removed.removed!).state.directions).toEqual(three.directions);
    expect(run(removed.state, a.addDirection, { roleId: 'bookkeeping' }).ok).toBe(true);
    expect(run(three, a.addDirection, { roleId: 'wizard' }).error?.code).toBe('unknown_role');
  });
});

describe('experiments (P13-P16)', () => {
  const planned = build([step(a.saveExperiment, { experimentId: 'taster_bookkeeping', roleId: 'bookkeeping' })]);
  const id = planned.experiments[0]!.id;

  it('a saved plan, opening the example, trying and completing are different states', () => {
    expect(planned.experiments[0]).toMatchObject({ status: 'planned', mode: 'in_app', revealed: false, responses: {} });
    const revealed = build([step(a.revealExample, { id })], planned);
    expect(revealed.experiments[0]).toMatchObject({ status: 'planned', revealed: true });
    expect(run(revealed, a.setExperimentStatus, { id, status: 'completed' })).toMatchObject({ ok: false, error: { code: 'nothing_written' } });
    const worked = build([step(a.saveExperiment, { experimentId: 'taster_bookkeeping', roleId: 'bookkeeping', status: 'in_progress' }), step(a.updateExperiment, { id, responses: { '0': 'Record B' } }), step(a.setExperimentStatus, { id, status: 'tried' })], revealed);
    expect(worked.experiments).toHaveLength(1);
    expect(worked.experiments[0]).toMatchObject({ status: 'tried', revealed: true, responses: { '0': 'Record B' } });
    const done = build([step(a.updateExperiment, { id, takeaway: 'I liked finding the mismatch.', date: '2026-12-01' }), step(a.setExperimentStatus, { id, status: 'completed' })], worked);
    expect(done.experiments[0]).toMatchObject({ status: 'completed', takeaway: 'I liked finding the mismatch.', date: '2026-12-01' });
  });

  it('stopping still keeps a reaction, and re-opening a finished activity does not reset it', () => {
    const stopped = build([step(a.updateExperiment, { id, takeaway: 'Too fiddly for me.' }), step(a.setExperimentStatus, { id, status: 'stopped' })], planned);
    expect(stopped.experiments[0]).toMatchObject({ status: 'stopped', takeaway: 'Too fiddly for me.' });
    const reopened = build([step(a.saveExperiment, { experimentId: 'taster_bookkeeping', roleId: 'bookkeeping', status: 'in_progress' })], stopped);
    expect(reopened.experiments[0]!.status).toBe('stopped');
  });

  it('only offers a role its own taster or the shared conversation planner', () => {
    expect(run(fresh(), a.saveExperiment, { experimentId: 'taster_quality_engineer', roleId: 'bookkeeping' }).error?.code).toBe('not_relevant');
    for (const role of content.roles) {
      expect(run(fresh(), a.saveExperiment, { experimentId: 'worker_conversation', roleId: role.id }).state.experiments[0]).toMatchObject({ mode: 'conversation', status: 'planned' });
      expect(run(fresh(), a.saveExperiment, { experimentId: catalog.tasterForRole(role.id)!.id, roleId: role.id }).ok).toBe(true);
    }
  });

  it('keeps a conversation plan, a date-only date and a self-described step; rejects a bad date', () => {
    const state = build([
      step(a.saveExperiment, { experimentId: 'worker_conversation', roleId: 'k12_teacher', date: '2026-12-31', conversation: { contact: 'Mrs. Alvarez', questions: ['What changed since your first year?'] } }),
      step(a.saveExperiment, { description: 'Shadow my cousin at the clinic for a morning', roleId: 'registered_nurse' }),
    ]);
    expect(state.experiments[0]).toMatchObject({ date: '2026-12-31', conversation: { contact: 'Mrs. Alvarez' } });
    expect(state.experiments[1]).toMatchObject({ experimentId: 'independent', mode: 'independent', status: 'planned' });
    const conversationId = state.experiments[0]!.id;
    expect(run(state, a.updateExperiment, { id: conversationId, date: '2026-12-31T05:00:00Z' }).error?.code).toBe('invalid_date');
    expect(run(state, a.updateExperiment, { id: conversationId, date: '31/12/2026' }).error?.code).toBe('invalid_date');
    const learned = build([step(a.updateExperiment, { id: conversationId, conversation: { learned: 'Grading takes her evenings.' } }), step(a.setExperimentStatus, { id: conversationId, status: 'completed' })], state);
    expect(learned.experiments.find((e) => e.id === conversationId)).toMatchObject({ status: 'completed', conversation: { contact: 'Mrs. Alvarez', learned: 'Grading takes her evenings.' } });
    const removed = run(learned, a.removeExperiment, { id: conversationId });
    expect(removed.state.experiments).toHaveLength(1);
    expect(run(removed.state, a.restoreExperiment, { record: removed.removed! }).state.experiments).toHaveLength(2);
  });
});

describe('results the person already has (A02-A05, A09)', () => {
  it('F03: an invalid entry leaves the last valid record and every reaction untouched', () => {
    const saved = build([step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' }), step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], useInAdvice: true } })]);
    const result = run(saved, a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], competencies: [], frustrations: ['wonder'] } });
    expect(result.ok).toBe(false);
    expect(result.error).toMatchObject({ code: 'invalid_assessment', fields: [{ field: 'frustrations', code: 'overlap' }] });
    expect(result.state).toBe(saved);
    const badType = run(saved, a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'INFX' } });
    expect(badType.error?.message).toBe('That is not a four-letter type. Use letters like INFJ.');
    expect(badType.state).toBe(saved);
  });

  it('saves, edits, excludes and deletes each framework on its own', () => {
    const all = richState();
    expect(all.assessmentContext).toMatchObject({ version: 1, myersBriggs: { typeCode: 'INFJ', suffix: 'T', originalEntry: 'infj-t' }, cliftonStrengths: { themes: ['learner', 'ideation', 'analytical', 'relator', 'responsibility'] } });
    const edited = build([step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'entp', sourceChoice: 'official_mbti', useInAdvice: true } })], all);
    expect(edited.assessmentContext!.myersBriggs).toEqual({ typeCode: 'ENTP', originalEntry: 'entp', sourceChoice: 'official_mbti', useInAdvice: true });
    expect(edited.assessmentContext!.workingGenius).toEqual(all.assessmentContext!.workingGenius);
    const excluded = build([step(a.setAssessmentUse, { framework: 'onetInterests', useInAdvice: false })], edited);
    expect(excluded.assessmentContext!.onetInterests).toMatchObject({ areas: ['I', 'A'], useInAdvice: false });
    const deleted = run(excluded, a.deleteAssessment, { framework: 'cliftonStrengths' });
    expect(deleted.state.assessmentContext!.cliftonStrengths).toBeNull();
    expect(run(deleted.state, a.restoreAssessment, deleted.removed!).state.assessmentContext!.cliftonStrengths).toEqual(excluded.assessmentContext!.cliftonStrengths);
    const none = build((['workingGenius', 'myersBriggs', 'cliftonStrengths', 'onetInterests'] as const).map((framework) => step(a.deleteAssessment, { framework })), all);
    expect(none.assessmentContext).toBeNull();
    expect(none.signals).toEqual(all.signals);
  });

  it('deleting a result also removes the hide choices that named it, and Undo puts both back', () => {
    const saved = build([
      ...reactionSteps,
      step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], frustrations: ['tenacity'], resonance: 'partly', note: 'Sounds like me.', useInAdvice: true } }),
      step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'INFJ', note: 'From a free quiz.', useInAdvice: true } }),
    ]);
    const ofFrameworks = composeReflection(saved).items.filter((i) => i.sourceIds.some((s) => s.startsWith('assessment:')));
    // every id shape: the listing, the note, and the "connects" and "differs" reflections
    expect(ofFrameworks.map((i) => i.id).sort()).toEqual(
      ['framework:myersBriggs:SN:connects', 'framework:myersBriggs:entered', 'framework:myersBriggs:note', 'framework:workingGenius:entered', 'framework:workingGenius:frustrations:tenacity:differs', 'framework:workingGenius:geniuses:wonder:connects', 'framework:workingGenius:note'].sort(),
    );
    const hidden = build([...ofFrameworks.map((i) => step(a.hideAdvice, { id: i.id })), step(a.hideAdvice, { id: 'reaction:yes:investigate' })], saved);
    expect(hidden.hiddenAdviceIds).toHaveLength(8);

    const first = run(hidden, a.deleteAssessment, { framework: 'workingGenius' });
    expect(first.removed!.hiddenAdviceIds).toHaveLength(4);
    expect(first.state.hiddenAdviceIds.filter((id) => id.includes('workingGenius'))).toEqual([]);
    const second = run(first.state, a.deleteAssessment, { framework: 'myersBriggs' });
    expect(second.state.hiddenAdviceIds).toEqual(['reaction:yes:investigate']); // an unrelated hide choice is kept
    const backup = exportJson(second.state);
    expect(backup).not.toMatch(/workingGenius|myersBriggs|wonder|tenacity|INFJ|free quiz|Sounds like me/i);
    expect(parseStateDocument(backup)).toMatchObject({ ok: true });

    // Undo restores exactly what the delete removed
    const undone = run(run(second.state, a.restoreAssessment, second.removed!).state, a.restoreAssessment, first.removed!).state;
    expect(undone.assessmentContext).toMatchObject({ workingGenius: hidden.assessmentContext!.workingGenius, myersBriggs: hidden.assessmentContext!.myersBriggs });
    expect([...undone.hiddenAdviceIds].sort()).toEqual([...hidden.hiddenAdviceIds].sort());
    expect(composeReflection(undone).items.filter((i) => i.hidden).map((i) => i.id).sort()).toEqual([...hidden.hiddenAdviceIds].sort());
    // an Undo payload cannot smuggle in ids that belong to something else
    expect(run(second.state, a.restoreAssessment, { ...second.removed!, hiddenAdviceIds: ['drained:no:x', 'framework:workingGenius:entered', 'framework:myersBriggs:entered'] }).state.hiddenAdviceIds).toEqual(['reaction:yes:investigate', 'framework:myersBriggs:entered']);
  });

  it('an edited result shows again what was hidden about the old one; switching it off or saving it unchanged does not', () => {
    const entry = { originalEntry: 'INFJ', note: 'From a free quiz.', useInAdvice: true };
    const hidden = build([step(a.saveAssessment, { framework: 'myersBriggs', input: entry }), step(a.hideAdvice, { id: 'framework:myersBriggs:entered' }), step(a.hideAdvice, { id: 'reaction:none:x' })]);
    expect(run(hidden, a.setAssessmentUse, { framework: 'myersBriggs', useInAdvice: false }).state.hiddenAdviceIds).toEqual(hidden.hiddenAdviceIds);
    expect(run(hidden, a.saveAssessment, { framework: 'myersBriggs', input: { ...entry, useInAdvice: false } }).state.hiddenAdviceIds).toEqual(hidden.hiddenAdviceIds);
    const edited = run(hidden, a.saveAssessment, { framework: 'myersBriggs', input: { ...entry, originalEntry: 'ENTP' } }).state;
    expect(edited.hiddenAdviceIds).toEqual(['reaction:none:x']);
    expect(composeReflection(edited).items.find((i) => i.id === 'framework:myersBriggs:entered')).toMatchObject({ hidden: false, text: 'You entered ENTP as an MBTI-style type (source not confirmed).' });
  });
});

describe('notes', () => {
  it('saves, bounds and removes notes, practical notes and the faith note without touching signals (P17)', () => {
    const state = richState();
    expect(state.notes).toEqual({ quality_engineer_a: 'I liked the detective part.' });
    expect(state.practicalNotes.pay).toBe('I need to cover rent by June.');
    expect(rankStories(build([step(a.setPracticalNote, { field: 'location', text: 'Must stay near St. Paul' }), step(a.toggleStoryFlag, { storyId: 'it_support_a' })], state))).toEqual(rankStories(state));
    const removed = run(state, a.setNote, { key: 'quality_engineer_a', text: ' ' });
    expect(removed.state.notes).toEqual({});
    expect(removed.removed).toEqual({ key: 'quality_engineer_a', text: 'I liked the detective part.' });
    expect(run(state, a.setFaithNote, { text: '' }).state.faithNote).toBeUndefined();
    expect(run(state, a.setNote, { key: 'general', text: 'x'.repeat(LIMITS.noteText + 1) }).error?.code).toBe('too_long');
  });
});

describe('every state the actions produce is a valid document', () => {
  it('re-parses unchanged', () => {
    for (const state of [fresh(), richState()]) expect(stateSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});
