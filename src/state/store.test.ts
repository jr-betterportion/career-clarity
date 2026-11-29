import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { composeReflection } from '../rules/reflection';
import { rankStories } from '../rules/engine';
import { build, FakeStorage, fresh, richState, step, T0 } from '../testing/helpers';
import * as a from './actions';
import { LIMITS, RECOVERY_KEY, STATE_KEY, stateSchema, type AppState } from './schema';
import { exportJson, findUnavailableReferences, parseStateDocument, summarizeState } from './serialize';
import { createStore } from './store';

function open(storage: FakeStorage | null = new FakeStorage()) {
  let n = 0;
  let tick = 0;
  const store = createStore({ storage, now: () => new Date(Date.parse(T0) + 1000 * tick++).toISOString(), newId: () => `s${++n}` });
  return { store, storage: storage!, state: () => store.getSnapshot().state, status: () => store.getSnapshot().status };
}
const stored = (storage: FakeStorage): AppState => JSON.parse(storage.data.get(STATE_KEY)!);
const answer = (featureId: string, value: 'yes' | 'no' = 'yes') => ({ featureId, scope: 'global', answer: value });
/** A store already holding a full profile. */
function seeded() {
  const storage = new FakeStorage();
  storage.data.set(STATE_KEY, exportJson(richState()));
  storage.data.set('someOtherApp:settings', 'keep me');
  return open(storage);
}
const withoutClock = ({ revision: _r, updatedAt: _u, ...rest }: AppState) => rest;

describe('saving and loading (D01)', () => {
  it('writes nothing until the person does something, then saves every change under the owned key', () => {
    const { store, storage, state } = open();
    expect(storage.data.size).toBe(0);
    expect(store.dispatch(a.answerReaction, answer('investigate')).ok).toBe(true);
    expect([...storage.data.keys()]).toEqual([STATE_KEY]);
    expect(stored(storage)).toEqual(state());
    expect(state()).toMatchObject({ app: 'career-clarity', schemaVersion: 1, contentVersion: content.contentVersion, revision: 1 });
    expect(storage.data.get(STATE_KEY)).not.toContain('narrative'); // the catalog is not copied into participant state
  });

  it('a refused action changes nothing and does not bump the revision', () => {
    const { store, storage, state } = open();
    store.dispatch(a.answerReaction, answer('investigate'));
    const before = storage.data.get(STATE_KEY);
    expect(store.dispatch(a.addDirection, { roleId: 'wizard' })).toMatchObject({ ok: false, error: { code: 'unknown_role' } });
    expect(storage.data.get(STATE_KEY)).toBe(before);
    expect(state().revision).toBe(1);
  });

  it('a reload restores reactions, priorities, the frozen batch, comparison and plans exactly', () => {
    const first = seeded();
    first.store.dispatch(a.answerReaction, answer('organize'));
    const second = open(first.storage);
    expect(second.state()).toEqual(first.state());
    expect(second.state().batches).toEqual(richState().batches);
    expect(second.status()).toMatchObject({ mode: 'persistent', recovery: null, external: null });
  });

  it('notifies subscribers with a new snapshot object', () => {
    const { store } = open();
    const seen: number[] = [];
    const before = store.getSnapshot();
    const unsubscribe = store.subscribe(() => seen.push(store.getSnapshot().state.revision));
    store.dispatch(a.answerReaction, answer('investigate'));
    unsubscribe();
    store.dispatch(a.answerReaction, answer('create'));
    expect(seen).toEqual([1]);
    expect(store.getSnapshot()).not.toBe(before);
  });
});

describe('storage unavailable or full (D05)', () => {
  it('no storage at all: works in memory and says so', () => {
    const { store, state, status } = open(null);
    expect(status()).toMatchObject({ mode: 'memory_only', memoryOnlyReason: 'unavailable' });
    store.dispatch(a.answerReaction, answer('investigate'));
    expect(state().signals).toHaveLength(1);
    expect(parseStateDocument(store.exportJson())).toMatchObject({ ok: true });
  });

  it('storage that throws on read: memory only, nothing lost in this tab', () => {
    const storage = new FakeStorage();
    storage.failRead = true;
    const { store, state, status } = open(storage);
    expect(status().memoryOnlyReason).toBe('unavailable');
    store.dispatch(a.answerReaction, answer('investigate'));
    expect(state().signals).toHaveLength(1);
  });

  it('quota exceeded: keeps working in memory, flags it, export still works, and recovers when space returns', () => {
    const { store, storage, state, status } = open();
    store.dispatch(a.answerReaction, answer('investigate'));
    storage.failWrite = true;
    expect(store.dispatch(a.answerReaction, answer('create')).ok).toBe(true);
    expect(status()).toMatchObject({ mode: 'memory_only', memoryOnlyReason: 'quota' });
    expect(state().signals).toHaveLength(2);
    expect(stored(storage).signals).toHaveLength(1); // the last good save is still there
    const exported = parseStateDocument(store.exportJson());
    expect(exported.ok && exported.state.signals).toHaveLength(2);
    storage.failWrite = false;
    store.dispatch(a.answerReaction, answer('organize'));
    expect(status()).toMatchObject({ mode: 'persistent', memoryOnlyReason: null });
    expect(stored(storage).signals).toHaveLength(3);
  });
});

describe('corrupt or unsupported stored data (D06)', () => {
  const cases: [string, string, 'corrupt' | 'unsupported_version'][] = [
    ['not JSON', '{"app":"career-clarity", oops', 'corrupt'],
    ['the wrong shape', JSON.stringify({ app: 'career-clarity', schemaVersion: 1, signals: 'many' }), 'corrupt'],
    ['a newer schema version', JSON.stringify({ ...richState(), schemaVersion: 2 }), 'unsupported_version'],
  ];
  it.each(cases)('%s: enters recovery, preserves the raw value and refuses to write over it', (_name, raw, reason) => {
    const storage = new FakeStorage();
    storage.data.set(STATE_KEY, raw);
    const { store, status, state } = open(storage);
    expect(status().mode).toBe('recovery');
    expect(status().recovery).toMatchObject({ reason, raw });
    expect(store.exportRecoveryRaw()).toBe(raw);
    expect(storage.data.get(STATE_KEY)).toBe(raw);
    expect(storage.data.get(RECOVERY_KEY)).toBe(raw);
    expect(store.dispatch(a.answerReaction, answer('investigate'))).toMatchObject({ ok: false, error: { code: 'recovery' } });
    expect(state().signals).toEqual([]);
    expect(storage.data.get(STATE_KEY)).toBe(raw);
    expect(store.applyImport(store.previewImport(exportJson(richState())) as never).ok).toBe(false);
    expect(storage.data.get(STATE_KEY)).toBe(raw);
    // a reload is still in recovery with the same raw value
    expect(open(storage).status().recovery?.raw).toBe(raw);
  });

  it('the confirmed reset removes both owned keys and starts clean', () => {
    const storage = new FakeStorage();
    storage.data.set(STATE_KEY, 'garbage');
    storage.data.set('unrelated', '1');
    const { store, status } = open(storage);
    store.deleteEverything();
    expect([...storage.data.keys()]).toEqual(['unrelated']);
    expect(status()).toMatchObject({ mode: 'persistent', recovery: null });
    expect(store.dispatch(a.answerReaction, answer('investigate')).ok).toBe(true);
    expect(stored(storage).signals).toHaveLength(1);
  });
});

describe('delete everything (D07)', () => {
  it('removes only this app\'s keys, survives a reload, and leaves other keys alone', () => {
    const { store, storage, state } = seeded();
    storage.data.set(RECOVERY_KEY, 'old raw value');
    store.deleteEverything();
    expect([...storage.data.keys()]).toEqual(['someOtherApp:settings']);
    expect(state()).toMatchObject({ signals: [], experiments: [], assessmentContext: null, revision: 0 });
    expect(state().dislikes).toBeUndefined();
    const reloaded = open(storage);
    expect(reloaded.state().signals).toEqual([]);
    expect([...storage.data.keys()]).toEqual(['someOtherApp:settings']); // reloading wrote nothing back
    expect(composeReflection(reloaded.state()).sparse).toBe(true);
  });
});

describe('another tab (D08)', () => {
  it('a newer revision from another tab is offered, not overwritten; loading it adopts it', () => {
    const storage = new FakeStorage();
    const tabA = open(storage);
    tabA.store.dispatch(a.answerReaction, answer('investigate'));
    const tabB = open(storage);
    tabB.store.dispatch(a.answerReaction, answer('create'));
    tabB.store.dispatch(a.answerReaction, answer('organize'));
    const fromB = storage.data.get(STATE_KEY)!;
    tabA.store.handleStorageEvent({ key: STATE_KEY, newValue: fromB });
    expect(tabA.status()).toMatchObject({ mode: 'paused', external: { kind: 'newer_revision', revision: 3 } });
    // tab A keeps working in memory but does not write over tab B
    tabA.store.dispatch(a.answerReaction, answer('persuade'));
    expect(storage.data.get(STATE_KEY)).toBe(fromB);
    expect(parseStateDocument(tabA.store.exportJson())).toMatchObject({ ok: true }); // "export the current draft"
    tabA.store.resolveExternal('load');
    expect(tabA.state()).toEqual(tabB.state());
    expect(tabA.status()).toMatchObject({ mode: 'persistent', external: null });
  });

  it('even without the event, a stale tab notices on its next save and does not overwrite', () => {
    const storage = new FakeStorage();
    const tabA = open(storage);
    tabA.store.dispatch(a.answerReaction, answer('investigate'));
    const tabB = open(storage);
    tabB.store.dispatch(a.answerReaction, answer('create'));
    const fromB = storage.data.get(STATE_KEY)!;
    tabA.store.dispatch(a.answerReaction, answer('persuade')); // no storage event was delivered
    expect(storage.data.get(STATE_KEY)).toBe(fromB);
    expect(tabA.status().external).toMatchObject({ kind: 'newer_revision' });
    tabA.store.resolveExternal('keep'); // the person chose this tab's version
    expect(stored(storage).signals.map((s) => s.featureId)).toEqual(['investigate', 'persuade']);
    expect(stored(storage).revision).toBeGreaterThan(JSON.parse(fromB).revision);
    expect(tabA.status()).toMatchObject({ mode: 'persistent', external: null });
  });

  it('an older or identical value from another tab is ignored', () => {
    const { store, storage, status } = open();
    store.dispatch(a.answerReaction, answer('investigate'));
    const old = storage.data.get(STATE_KEY)!;
    store.dispatch(a.answerReaction, answer('create'));
    store.handleStorageEvent({ key: STATE_KEY, newValue: old });
    store.handleStorageEvent({ key: STATE_KEY, newValue: storage.data.get(STATE_KEY)! });
    store.handleStorageEvent({ key: 'someOtherApp:settings', newValue: null });
    expect(status()).toMatchObject({ mode: 'persistent', external: null });
  });

  it('deletion in another tab is detected and the old tab does not write the data back', () => {
    const storage = new FakeStorage();
    const tabA = seeded();
    const tabB = open(tabA.storage);
    void storage;
    tabB.store.deleteEverything();
    tabA.store.handleStorageEvent({ key: STATE_KEY, newValue: null });
    expect(tabA.status()).toMatchObject({ mode: 'paused', external: { kind: 'deleted' } });
    tabA.store.dispatch(a.answerReaction, answer('organize'));
    tabA.store.dispatch(a.setNote, { key: 'general', text: 'still here' });
    expect(tabA.storage.data.has(STATE_KEY)).toBe(false);
    tabA.store.resolveExternal('load'); // accept the deletion
    expect(tabA.state().signals).toEqual([]);
    expect(tabA.state().assessmentContext).toBeNull();
    expect(tabA.storage.data.has(STATE_KEY)).toBe(false);
  });

  it('a deletion with no event delivered (or localStorage.clear) is still caught on the next save', () => {
    const tabA = seeded();
    tabA.storage.data.delete(STATE_KEY);
    tabA.store.dispatch(a.answerReaction, answer('organize'));
    expect(tabA.storage.data.has(STATE_KEY)).toBe(false);
    expect(tabA.status().external).toEqual({ kind: 'deleted' });
    const tabC = seeded();
    tabC.storage.data.clear();
    tabC.store.handleStorageEvent({ key: null, newValue: null });
    expect(tabC.status().external).toEqual({ kind: 'deleted' });
  });
});

describe('JSON backup and import (D02, D03, A09, F09, F12)', () => {
  it('export, delete, import reproduces the state, including every saved result and choice (F12)', () => {
    const { store, storage, state } = seeded();
    store.dispatch(a.setAssessmentUse, { framework: 'onetInterests', useInAdvice: false });
    const before = state();
    const backup = store.exportJson();
    expect(JSON.parse(backup)).toMatchObject({ app: 'career-clarity', schemaVersion: 1, contentVersion: content.contentVersion });
    const parsed = parseStateDocument(backup);
    expect(parsed.ok && parsed.state).toEqual(before); // the downloaded text is the state
    store.deleteEverything();
    expect(state().assessmentContext).toBeNull();
    const preview = store.previewImport(backup);
    if (!preview.ok) throw new Error(preview.message);
    expect(preview.current.isEmpty).toBe(true);
    expect(preview.incoming).toMatchObject({ reactions: 8, dislikes: 5, peopleReactions: 2, savedResults: 4, nextSteps: 2, directions: 2, isEmpty: false });
    expect(state().signals).toEqual([]); // preview alone changes nothing; cancel is a no-op
    expect(store.applyImport(preview).ok).toBe(true);
    expect(withoutClock(state())).toEqual(withoutClock(before));
    expect(state().assessmentContext!.onetInterests!.useInAdvice).toBe(false);
    expect(state().assessmentContext!.myersBriggs).toMatchObject({ originalEntry: 'infj-t', suffix: 'T', sourceChoice: 'not_sure' });
    expect(withoutClock(stored(storage))).toEqual(withoutClock(before));
    expect(withoutClock(open(storage).state())).toEqual(withoutClock(before));
    expect(rankStories(state())).toEqual(rankStories(before));
  });

  it('an edited type regenerates advice and provenance; a deleted result is gone from the next backup (F12)', () => {
    const { store, state } = seeded();
    const beforeText = composeReflection(state()).items.find((i) => i.id === 'framework:myersBriggs:entered')!.text;
    store.dispatch(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'ENTP', sourceChoice: 'official_mbti', useInAdvice: true } });
    const after = composeReflection(state());
    expect(beforeText).toContain('INFJ');
    expect(after.items.find((i) => i.id === 'framework:myersBriggs:entered')!.text).toContain('You entered ENTP as a Myers-Briggs type you reported from an official MBTI assessment.');
    expect(after.items.map((i) => i.text).join(' ')).not.toContain('INFJ');
    expect(after.inputRevision).toBe(state().revision);
    store.dispatch(a.deleteAssessment, { framework: 'workingGenius' });
    expect(store.exportJson()).not.toMatch(/wonder|invention|tenacity/);
    expect(JSON.parse(store.exportJson()).assessmentContext.workingGenius).toBeNull();
  });

  const bad: [string, string, string][] = [
    ['invalid JSON', '{not json', 'invalid_json'],
    ['a JSON array', '[1,2,3]', 'not_a_backup'],
    ['another app\'s file', JSON.stringify({ app: 'something-else', schemaVersion: 1 }), 'not_a_backup'],
    ['an unsupported version', JSON.stringify({ ...richState(), schemaVersion: 2 }), 'unsupported_version'],
    ['the wrong shape', JSON.stringify({ ...richState(), signals: [{ id: 'x', featureId: 'investigate', scope: 'global', answer: 'maybe', revision: 1, updatedAt: T0 }] }), 'wrong_shape'],
    ['a fourth direction', JSON.stringify({ ...richState(), directions: ['a', 'b', 'c', 'd'] }), 'wrong_shape'],
    ['a note past the text bound', JSON.stringify({ ...richState(), faithNote: 'x'.repeat(LIMITS.noteText + 1) }), 'wrong_shape'],
    ['an invalid assessment type', JSON.stringify({ ...richState(), assessmentContext: { ...richState().assessmentContext, myersBriggs: { typeCode: 'XXXX', originalEntry: 'xxxx', sourceChoice: 'not_sure', useInAdvice: true } } }), 'wrong_shape'],
    ['an oversized file', `{"app":"career-clarity","pad":"${'x'.repeat(LIMITS.importMaxChars)}"}`, 'too_large'],
  ];
  it.each(bad)('%s leaves valid data unchanged', (_name, text, code) => {
    const { store, storage, state } = seeded();
    const before = state();
    const raw = storage.data.get(STATE_KEY);
    const preview = store.previewImport(text);
    expect(preview).toMatchObject({ ok: false, code });
    expect((preview as { message: string }).message).toContain('Your current answers are unchanged.');
    expect(state()).toBe(before);
    expect(storage.data.get(STATE_KEY)).toBe(raw);
  });

  it('F09: a version-1 backup from before the optional fields existed imports intact', () => {
    const full = richState();
    const legacy = {
      app: full.app,
      schemaVersion: 1,
      contentVersion: '2026-11-12.2',
      revision: 7,
      updatedAt: T0,
      signals: full.signals.map(({ exposure: _e, origin: _o, ...signal }) => signal),
      priorities: full.priorities,
      batches: full.batches,
      currentBatchId: full.currentBatchId,
      comparison: full.comparison,
      experiments: full.experiments,
      notes: full.notes,
    };
    const { store, state } = open();
    const preview = store.previewImport(JSON.stringify(legacy));
    if (!preview.ok) throw new Error(preview.message);
    expect(preview.incomingContentVersion).toBe('2026-11-12.2');
    store.applyImport(preview);
    expect(state().signals.map(({ id, featureId, answer }) => ({ id, featureId, answer }))).toEqual(full.signals.map(({ id, featureId, answer }) => ({ id, featureId, answer })));
    expect(state()).toMatchObject({ priorities: full.priorities, batches: full.batches, experiments: full.experiments, notes: full.notes, comparison: full.comparison });
    expect(state().assessmentContext).toBeNull();
    expect(state().dislikes).toBeUndefined();
    expect(state().workplaceReactions).toBeUndefined();
    expect(state().directions).toBeUndefined();
    const order = (input: Pick<AppState, 'signals' | 'priorities'>) => rankStories(input).map((r) => [r.story.id, r.evaluation.compatibility, r.evaluation.effectiveSignalIds]);
    expect(order(state())).toEqual(order(full));
    expect(composeReflection(state()).items.some((i) => i.sourceIds.some((s) => s.startsWith('assessment:')))).toBe(false);
    // and the same document loads from storage on its own
    const storage = new FakeStorage();
    storage.data.set(STATE_KEY, JSON.stringify(legacy));
    expect(open(storage).status().mode).toBe('persistent');
    expect(open(storage).state().signals).toHaveLength(full.signals.length);
  });

  it('never trusts derived data or unknown keys in an import', () => {
    const tampered = { ...richState(), recommendations: [{ roleId: 'bookkeeping', score: 0.99 }], reflection: { overview: 'You are perfectly suited to sales.' }, __proto__: { polluted: true }, extraKey: '<script>alert(1)</script>' };
    const parsed = parseStateDocument(JSON.stringify(tampered));
    if (!parsed.ok) throw new Error(parsed.message);
    expect(parsed.state).toEqual(richState());
    expect(JSON.stringify(parsed.state)).not.toMatch(/recommendations|perfectly suited|script/);
    expect(rankStories(parsed.state)).toEqual(rankStories(richState()));
  });

  it('keeps ids the current content no longer has as historical records, unscored (C06)', () => {
    const old: AppState = stateSchema.parse({
      ...richState(),
      signals: [...richState().signals, { id: 'old1', featureId: 'retired_feature', scope: 'global', answer: 'yes', revision: 1, updatedAt: T0 }, { id: 'old2', featureId: 'create', scope: 'retired_story', answer: 'no', revision: 1, updatedAt: T0 }],
      batches: [{ ...richState().batches[0]!, storyIds: ['retired_story', 'quality_engineer_a', 'bookkeeping_a'] }],
      directions: ['retired_role'],
      dislikes: { ticked: ['retired_dislike', 'sitting'], own: [] },
      workplaceReactions: { retired_moment: { answer: 'draining', updatedAt: T0 } },
    });
    const { store, state } = open();
    const preview = store.previewImport(exportJson(old));
    if (!preview.ok) throw new Error(preview.message);
    expect(preview.unavailable).toMatchObject({ storyIds: ['retired_story'], featureIds: ['retired_feature'], roleIds: ['retired_role'], dislikeIds: ['retired_dislike'], workplaceIds: ['retired_moment'], count: 5 });
    store.applyImport(preview);
    expect(state().signals.map((s) => s.id)).toEqual(expect.arrayContaining(['old1', 'old2'])); // preserved
    expect(findUnavailableReferences(state()).count).toBe(5);
    expect(() => composeReflection(state())).not.toThrow();
    expect(rankStories(state())).toEqual(rankStories(richState())); // unavailable ids score nothing and attach to nothing
    // a later edit elsewhere keeps the historical records
    store.dispatch(a.answerReaction, answer('organize'));
    expect(state().signals.some((s) => s.id === 'old1')).toBe(true);
  });

  it('importing over existing progress replaces it and wins over an older tab', () => {
    const { store, storage, state } = seeded();
    const small = open();
    small.store.dispatch(a.answerReaction, answer('persuade'));
    const preview = store.previewImport(small.store.exportJson());
    if (!preview.ok) throw new Error(preview.message);
    expect(preview.current.reactions).toBe(8);
    expect(preview.incoming.reactions).toBe(1);
    store.applyImport(preview);
    expect(state().signals.map((s) => s.featureId)).toEqual(['persuade']);
    expect(state().revision).toBeGreaterThan(richState().revision);
    expect(stored(storage).signals).toHaveLength(1);
  });
});

describe('"is there anything to delete?" (D05)', () => {
  const isEmpty = (state: AppState) => summarizeState(state).isEmpty;

  it('a fresh document is empty whatever its revision and timestamp', () => {
    expect(isEmpty(fresh())).toBe(true);
    expect(isEmpty({ ...fresh(), revision: 41, updatedAt: '2027-01-01T00:00:00.000Z' })).toBe(true);
  });

  it('one story opened plus a comparison is stored data, although every count is zero', () => {
    const state = build([step(a.markStoryViewed, { storyId: 'quality_engineer_a' }), step(a.setComparison, { storyIds: ['quality_engineer_a', 'bookkeeping_a'] })]);
    expect(summarizeState(state)).toMatchObject({ reactions: 0, dislikes: 0, peopleReactions: 0, savedResults: 0, nextSteps: 0, directions: 0, notes: 0, isEmpty: false });
  });

  it('every field that can hold something counts, one at a time', () => {
    const base = fresh();
    const withOne: Partial<AppState>[] = [
      { seenStoryIds: ['quality_engineer_a'] },
      { comparison: ['quality_engineer_a'] },
      { comparisonSecondOnly: true },
      { hiddenAdviceIds: ['faith:prompt'] },
      { priorities: ['investigate'] },
      { currentBatchId: 'b1' },
      { practicalNotes: { flaggedStoryIds: ['quality_engineer_a'] } },
      { practicalNotes: { pay: 'rent' } },
      { notes: { general: 'x' } },
      { directions: ['quality_engineer'] },
      { faithNote: 'x' },
      { dislikes: { ticked: [], own: [{ id: 'o1', text: 'x' }] } },
      { workplaceReactions: { sc_one_priority: { answer: 'fine', updatedAt: T0 } } },
      { signals: richState().signals.slice(0, 1) },
      { batches: richState().batches },
      { experiments: richState().experiments.slice(0, 1) },
      { assessmentContext: richState().assessmentContext },
    ];
    for (const part of withOne) expect(isEmpty({ ...base, ...part }), Object.keys(part)[0]).toBe(false);
    // every state field is either covered above or is one of the five document fields
    const covered = new Set([...withOne.flatMap((part) => Object.keys(part)), 'app', 'schemaVersion', 'contentVersion', 'revision', 'updatedAt']);
    expect(Object.keys(stateSchema.shape).filter((key) => !covered.has(key))).toEqual([]);
  });

  it('containers left behind after everything in them was removed are still nothing to delete', () => {
    const emptied = build([
      step(a.toggleDislike, { dislikeId: 'sitting' }),
      step(a.toggleDislike, { dislikeId: 'sitting' }),
      step(a.setWorkplaceReaction, { id: 'sc_one_priority', answer: 'fine' }),
      step(a.clearWorkplaceReaction, { id: 'sc_one_priority' }),
      step(a.toggleStoryFlag, { storyId: 'quality_engineer_a' }),
      step(a.toggleStoryFlag, { storyId: 'quality_engineer_a' }),
      step(a.addDirection, { roleId: 'quality_engineer' }),
      step(a.removeDirection, { roleId: 'quality_engineer' }),
      step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'INFJ' } }),
      step(a.deleteAssessment, { framework: 'myersBriggs' }),
    ]);
    expect(emptied.dislikes).toEqual({ ticked: [], own: [] });
    expect(isEmpty(emptied)).toBe(true);
    expect(isEmpty(richState())).toBe(false);
  });
});
