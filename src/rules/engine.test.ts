import { describe, expect, it } from 'vitest';
import cases from '../../data/behavior_cases.json';
import { candidateFeatureIds, catalog, content } from '../content';
import {
  activePriorities,
  bestVariantPerRole,
  currentSignals,
  effectiveSignal,
  evaluateCandidate,
  evaluateStory,
  explainStory,
  jaccardDistance,
  rankStories,
  selectBatch,
  summarizeInsights,
  swapBatchStory,
  type SignalLike,
} from './engine';

const sig = (id: string, featureId: string, answer: SignalLike['answer'], extra: Partial<SignalLike> = {}): SignalLike => ({ id, featureId, answer, scope: 'global', reason: null, revision: 1, ...extra });
const story = (id: string) => catalog.story(id)!;

describe('behavior cases B01-B15 (data/behavior_cases.json)', () => {
  it('covers all fifteen cases', () => {
    expect(cases.cases.map((c) => c.id)).toEqual(Array.from({ length: 15 }, (_, i) => `B${String(i + 1).padStart(2, '0')}`));
  });

  it.each(cases.cases.map((c) => [c.id, c.description, c] as const))('%s: %s', (_id, _description, c) => {
    const result = evaluateCandidate(c.candidate, c.signals as SignalLike[], c.priorities);
    expect(result.compatibility).toBe(c.expected.compatibility);
    expect(result.usableFeatureCount).toBe(c.expected.usableFeatureCount);
    expect(result.positiveFeatureIds).toEqual(c.expected.positiveFeatureIds);
    expect(result.negativeFeatureIds).toEqual(c.expected.negativeFeatureIds);
    if ('effectiveSignalIds' in c.expected) expect(result.effectiveSignalIds).toEqual(c.expected.effectiveSignalIds);
    if ('catalogStoryId' in c) {
      // The fixture's feature list must be what the app derives from the real story.
      expect(candidateFeatureIds(story(c.catalogStoryId!))).toEqual(c.candidate.featureIds);
      expect(evaluateStory(story(c.catalogStoryId!), { signals: c.signals as SignalLike[], priorities: c.priorities })).toMatchObject({
        compatibility: c.expected.compatibility,
        positiveFeatureIds: c.expected.positiveFeatureIds,
      });
    }
  });
});

describe('effective signals', () => {
  it('picks the newest revision, then the newest timestamp, then the smaller id', () => {
    const picked = (signals: SignalLike[]) => currentSignals(signals).map((s) => s.id);
    expect(picked([sig('a', 'investigate', 'yes', { revision: 2 }), sig('b', 'investigate', 'no', { revision: 3 })])).toEqual(['b']);
    expect(picked([sig('a', 'investigate', 'yes', { updatedAt: '2026-01-02T00:00:00Z' }), sig('b', 'investigate', 'no', { updatedAt: '2026-01-01T00:00:00Z' })])).toEqual(['a']);
    expect(picked([sig('b', 'investigate', 'yes'), sig('a', 'investigate', 'no')])).toEqual(['a']);
  });

  it('counts one answer per key however many old records exist', () => {
    const signals = Array.from({ length: 5 }, (_, i) => sig(`s${i}`, 'investigate', 'yes', { revision: i }));
    expect(evaluateCandidate({ id: 'x', featureIds: ['investigate'] }, signals, [])).toMatchObject({ compatibility: 1, usableFeatureCount: 1, effectiveSignalIds: ['s4'] });
  });

  it('uses a story-specific answer only in that story, and the general answer returns when it is removed', () => {
    const general = sig('g', 'investigate', 'yes');
    const own = sig('o', 'investigate', 'not_sure', { scope: 'quality_engineer_a' });
    expect(effectiveSignal([general, own], 'investigate', 'quality_engineer_a')?.id).toBe('o');
    expect(effectiveSignal([general, own], 'investigate', 'quality_engineer_b')?.id).toBe('g');
    expect(effectiveSignal([general], 'investigate', 'quality_engineer_a')?.id).toBe('g');
  });
});

describe('priorities', () => {
  const signals = [sig('1', 'investigate', 'yes'), sig('2', 'reconcile', 'no'), sig('3', 'reactive_pace', 'no'), sig('4', 'active_setting', 'yes'), sig('5', 'clear_procedures', 'yes')];
  const candidate = { id: 'quality_engineer_a', featureIds: candidateFeatureIds(story('quality_engineer_a')) };

  it('weights positions 4, 3, 2 and everything else 1', () => {
    // +4 investigate, -3 reconcile, -2 reactive_pace, +1 active_setting, +1 clear_procedures = 1 / 11
    expect(evaluateCandidate(candidate, signals, ['investigate', 'reconcile', 'reactive_pace']).compatibility).toBeCloseTo(1 / 11, 12);
    expect(evaluateCandidate(candidate, signals, []).compatibility).toBeCloseTo(1 / 5, 12);
  });

  it('reordering changes the weighting, not the answers', () => {
    const a = evaluateCandidate(candidate, signals, ['investigate', 'reconcile']);
    const b = evaluateCandidate(candidate, signals, ['reconcile', 'investigate']);
    expect(a.compatibility!).toBeGreaterThan(b.compatibility!);
    expect(a.positiveFeatureIds).toEqual(b.positiveFeatureIds);
    expect(a.negativeFeatureIds).toEqual(b.negativeFeatureIds);
  });

  it('a priority whose answer became unknown keeps no slot and no influence', () => {
    const edited = [sig('1', 'investigate', 'not_sure', { revision: 2 }), ...signals.slice(1)];
    expect(activePriorities(edited, ['investigate', 'reconcile'])).toEqual(['reconcile']);
    // reconcile now holds weight 4: (-4 -1 +1 +1) / 7
    expect(evaluateCandidate(candidate, edited, ['investigate', 'reconcile']).compatibility).toBeCloseTo(-3 / 7, 12);
  });

  it('unfamiliarity and skill gap are not eligible to rank', () => {
    expect(activePriorities([sig('1', 'persuade', 'no', { reason: 'unfamiliar' }), sig('2', 'create', 'no', { reason: 'skill_gap' })], ['persuade', 'create'])).toEqual([]);
  });
});

describe('ranking', () => {
  it('orders supported stories by compatibility, usable count, role order, story id', () => {
    const ranked = rankStories({ signals: [sig('1', 'investigate', 'yes')], priorities: [] });
    expect(ranked.filter((r) => r.supported).map((r) => r.story.id)).toEqual([
      'quality_engineer_a',
      'quality_engineer_b',
      'electrical_apprentice_b',
      'marketing_coordinator_b',
      'chemical_technician_a',
      'chemical_technician_b',
      'social_worker_b',
      'it_support_a',
      'it_support_b',
      'plumber_a',
      'industrial_machinery_mechanic_a',
      'physician_assistant_a',
    ]);
    expect(ranked).toHaveLength(content.stories.length); // nothing is removed
  });

  it('breaks an all-positive tie by evidence count', () => {
    const ranked = rankStories({ signals: [sig('1', 'investigate', 'yes'), sig('2', 'reconcile', 'yes')], priorities: [] }).filter((r) => r.supported);
    expect(ranked.slice(0, 4).map((r) => r.story.id)).toEqual(['quality_engineer_a', 'quality_engineer_b', 'chemical_technician_a', 'chemical_technician_b']);
    expect(ranked.every((r) => r.evaluation.compatibility === 1)).toBe(true);
    const counts = ranked.map((r) => r.evaluation.usableFeatureCount);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });

  it('holds the documented order for varied profiles', () => {
    const features = catalog.features.map((f) => f.id);
    for (let seed = 1; seed <= 25; seed++) {
      const signals = features.flatMap((featureId, i) => {
        const roll = (seed * 7 + i * 13) % 5;
        return roll === 0 ? [] : [sig(`s${i}`, featureId, (['yes', 'no', 'not_sure', 'yes'] as const)[roll - 1]!)];
      });
      const priorities = features.filter((_, i) => (seed + i) % 6 === 0).slice(0, 3);
      const ranked = rankStories({ signals, priorities });
      const supported = ranked.filter((r) => r.supported);
      expect(ranked.slice(0, supported.length)).toEqual(supported);
      for (let i = 1; i < supported.length; i++) {
        const [a, b] = [supported[i - 1]!, supported[i]!];
        const key = (r: typeof a) => [-r.evaluation.compatibility!, -r.evaluation.usableFeatureCount, catalog.roleRank(r.story.roleId)] as const;
        const [ka, kb] = [key(a), key(b)];
        const firstDifference = ka.findIndex((v, j) => v !== kb[j]);
        if (firstDifference >= 0) expect(ka[firstDifference]!).toBeLessThan(kb[firstDifference]!);
        else expect(a.story.id < b.story.id).toBe(true);
      }
      for (const r of ranked) {
        expect(r.supported).toBe((r.evaluation.compatibility ?? 0) > 0);
        if (r.evaluation.compatibility !== null) expect(Math.abs(r.evaluation.compatibility)).toBeLessThanOrEqual(1);
      }
      expect(new Set(bestVariantPerRole(ranked).map((r) => r.story.roleId)).size).toBe(content.roles.length);
    }
  });

  it('one negative reaction lowers a story without removing its role', () => {
    const ranked = rankStories({ signals: [sig('1', 'investigate', 'yes'), sig('2', 'explain', 'no')], priorities: [] });
    const it_a = ranked.find((r) => r.story.id === 'it_support_a')!;
    expect(it_a.evaluation.compatibility).toBe(0);
    expect(it_a.supported).toBe(false);
  });

  it('context features count, generic supporting activities do not (P08)', () => {
    expect(rankStories({ signals: [sig('1', 'desk_setting', 'yes')], priorities: [] }).filter((r) => r.supported).every((r) => r.story.contextFeatureIds.includes('desk_setting'))).toBe(true);
    // "organize" is a supporting activity in customer_support_a but not one of its discovery activities
    expect(story('customer_support_a').activities.some((a) => a.featureId === 'organize')).toBe(true);
    expect(evaluateStory(story('customer_support_a'), { signals: [sig('1', 'organize', 'yes')], priorities: [] }).compatibility).toBeNull();
  });
});

describe('reasons', () => {
  const signals = [sig('1', 'investigate', 'yes'), sig('2', 'reconcile', 'yes'), sig('3', 'active_setting', 'yes'), sig('4', 'reactive_pace', 'no'), sig('5', 'clear_procedures', 'no', { reason: 'unfamiliar' }), sig('6', 'explain', 'yes')];

  it('gives at most two positives and one tension, each with a real effective signal id', () => {
    const explanation = explainStory(story('quality_engineer_a'), { signals, priorities: ['active_setting'] });
    expect(explanation.positives).toHaveLength(2);
    expect(explanation.positives[0]).toMatchObject({ featureId: 'active_setting', signalId: '3', storyId: 'quality_engineer_a' });
    expect(explanation.tension).toMatchObject({ featureId: 'reactive_pace', signalId: '4', evidence: 'negative' });
    const ids = new Set(signals.map((s) => s.id));
    for (const id of explanation.signalIds) expect(ids.has(id)).toBe(true);
    expect(explanation.standing).toBe('supported');
  });

  it('shows a liked supporting activity without making it a reason (B14, B15)', () => {
    const explanation = explainStory(story('quality_engineer_a'), { signals: [sig('6', 'explain', 'yes')], priorities: [] });
    expect(explanation.positives).toEqual([]);
    expect(explanation.standing).toBe('unscored');
    // "Explaining ideas" is the general prompt the person answered; the unanswered ones are named as this story words them.
    expect(explanation.supportingLikes[0]!.text).toBe('You liked "Explaining ideas" in this example. "Look for a pattern in a recurring defect" and "Check measurements against a specification" are still unclear.');
  });

  it('lists every unanswered candidate feature as a visible unknown and invents nothing', () => {
    const explanation = explainStory(story('quality_engineer_a'), { signals: [sig('1', 'investigate', 'not_sure')], priorities: [] });
    expect(explanation.positives).toEqual([]);
    expect(explanation.tension).toBeNull();
    expect(explanation.unknowns.map((u) => [u.featureId, u.state, u.signalId])).toEqual([
      ['investigate', 'not_sure', '1'],
      ['reconcile', 'no_answer', null],
      ['reactive_pace', 'no_answer', null],
      ['active_setting', 'no_answer', null],
      ['clear_procedures', 'no_answer', null],
    ]);
  });

  it('drops the positive reason at once when Yes becomes Not sure (P06)', () => {
    const before = explainStory(story('quality_engineer_a'), { signals: [sig('1', 'investigate', 'yes')], priorities: ['investigate'] });
    const after = explainStory(story('quality_engineer_a'), { signals: [sig('1', 'investigate', 'yes'), sig('1b', 'investigate', 'not_sure', { revision: 2 })], priorities: ['investigate'] });
    expect(before.positives.map((r) => r.featureId)).toEqual(['investigate']);
    expect(after.positives).toEqual([]);
    expect(after.standing).toBe('unscored');
  });

  it('a clarified No is a question, and a story-specific difference is noted', () => {
    const explanation = explainStory(story('quality_engineer_a'), { signals: [sig('g', 'investigate', 'yes'), sig('o', 'investigate', 'no', { scope: 'quality_engineer_a', reason: 'different_setting' })], priorities: [] });
    expect(explanation.tension).toMatchObject({ evidence: 'question', signalId: 'o' });
    expect(explanation.tension!.text).toContain('a question to test');
    expect(explanation.tension!.text).toBe('You said No to "Look for a pattern in a recurring defect" because you might like it in a different setting. That is a question to test, not a dislike of the work.');
    expect(explanation.contextNotes.map((n) => n.text)).toEqual(['Your answer to "Look for a pattern in a recurring defect" here differs from your general answer to "Investigating problems".']);
    expect(explainStory(story('quality_engineer_b'), { signals: [sig('g', 'investigate', 'yes'), sig('o', 'investigate', 'no', { scope: 'quality_engineer_a' })], priorities: [] }).positives[0]!.signalId).toBe('g');
  });
});

describe('insight summary (PRODUCT_RULES section 3)', () => {
  it('shows a mixed, context-dependent reaction instead of averaging it', () => {
    const summary = summarizeInsights({ signals: [sig('g', 'investigate', 'yes'), sig('o', 'investigate', 'no', { scope: 'quality_engineer_a' }), sig('r', 'reconcile', 'no'), sig('u', 'create', 'not_sure'), sig('q', 'persuade', 'no', { reason: 'skill_gap' })], priorities: [] });
    expect(summary.mixed.map((i) => i.featureId)).toEqual(['investigate']);
    expect(summary.mixed[0]!.entries.map((e) => e.text)).toEqual(['You said Yes in general.', 'You said No in the quality engineer example (manufacturing team).']);
    expect(summary.concerns.map((i) => i.featureId)).toEqual(['reconcile']);
    expect(summary.unknown.map((i) => i.featureId)).toEqual(['create']);
    expect(summary.questions.map((i) => i.featureId)).toEqual(['persuade']);
    expect(summary.wanted).toEqual([]);
  });

  it('keeps signals for features that no longer exist as unavailable, unscored records (C06)', () => {
    const summary = summarizeInsights({ signals: [sig('x', 'retired_feature', 'yes'), sig('y', 'create', 'yes', { scope: 'retired_story' })], priorities: [] });
    expect(summary.unavailable.map((s) => s.id)).toEqual(['x']);
    expect(summary.wanted[0]!.entries[0]!.text).toBe('You said Yes in an example that is no longer available.');
  });
});

describe('batches', () => {
  const roles = (ids: string[]) => ids.map((id) => story(id).roleId);

  it('Jaccard distance on discovery activities', () => {
    expect(jaccardDistance([], [])).toBe(0);
    expect(jaccardDistance(['a', 'b'], ['a', 'b'])).toBe(0);
    expect(jaccardDistance(['a', 'b'], ['c'])).toBe(1);
    expect(jaccardDistance(['a', 'b'], ['b', 'c'])).toBeCloseTo(2 / 3, 12);
  });

  it('first visit with no evidence: the first story plus an honest varied fallback', () => {
    const batch = selectBatch({ signals: [], priorities: [] }, { entryStoryId: catalog.firstStory().id });
    expect(batch).toEqual({ storyIds: ['quality_engineer_a', 'campus_minister_a', 'marketing_coordinator_a'], slots: ['entry', 'fallback', 'broadening'], sparseEvidence: true });
  });

  it('all Not sure or Skip gives the same varied fallback and no supported slot (P04)', () => {
    const signals = catalog.features.map((f, i) => sig(`s${i}`, f.id, i % 2 ? 'not_sure' : 'skipped'));
    const batch = selectBatch({ signals, priorities: [] }, { entryStoryId: 'quality_engineer_a' });
    expect(batch.slots).not.toContain('supported');
    expect(batch.sparseEvidence).toBe(true);
  });

  it('first visit with evidence: entry, one supported, one broadening by greatest distance', () => {
    const batch = selectBatch({ signals: [sig('1', 'create', 'yes')], priorities: [] }, { entryStoryId: 'quality_engineer_a' });
    // campus_minister_b {organize, persuade} is disjoint from {investigate, reconcile, create, explain}; campus_minister_a is not
    expect(batch).toEqual({ storyIds: ['quality_engineer_a', 'graphic_designer_a', 'campus_minister_b'], slots: ['entry', 'supported', 'broadening'], sparseEvidence: false });
  });

  it('later batch: two supported from distinct roles and one broadening, preferring unseen stories', () => {
    const input = { signals: [sig('1', 'create', 'yes')], priorities: [] };
    expect(selectBatch(input).storyIds.slice(0, 2)).toEqual(['graphic_designer_a', 'marketing_coordinator_a']);
    const later = selectBatch({ ...input, seenStoryIds: ['graphic_designer_a', 'marketing_coordinator_a'] });
    expect(later.storyIds.slice(0, 2)).toEqual(['graphic_designer_b', 'k12_teacher_b']);
    expect(later.slots).toEqual(['supported', 'supported', 'broadening']);
    // after a full pass, revisiting is allowed
    const all = content.stories.map((s) => s.id);
    expect(selectBatch({ ...input, seenStoryIds: all }).storyIds).toEqual(selectBatch(input).storyIds);
  });

  it('one supported story: the other supported slot is an honest fallback', () => {
    // A Yes about one example only: several roles now share practical building and repair, so a general Yes supports more than one.
    const batch = selectBatch({ signals: [sig('1', 'build_repair', 'yes', { scope: 'electrical_apprentice_a' })], priorities: [] });
    expect(batch.slots).toEqual(['supported', 'fallback', 'broadening']);
    expect(batch.sparseEvidence).toBe(true);
    expect(roles(batch.storyIds)[0]).toBe('electrical_apprentice');
  });

  it('always three distinct roles, and the same input gives the same batch', () => {
    const features = catalog.features.map((f) => f.id);
    for (let seed = 0; seed < 30; seed++) {
      const signals = features.flatMap((featureId, i) => ((seed + i * 3) % 4 === 0 ? [] : [sig(`s${i}`, featureId, (['yes', 'no', 'not_sure'] as const)[(seed + i) % 3]!)]));
      const input = { signals, priorities: [], seenStoryIds: content.stories.filter((_, i) => (i + seed) % 3 === 0).map((s) => s.id) };
      const batch = selectBatch(input, seed % 2 ? { entryStoryId: 'quality_engineer_a' } : {});
      expect(batch.storyIds).toHaveLength(3);
      expect(new Set(roles(batch.storyIds)).size).toBe(3);
      expect(selectBatch(input, seed % 2 ? { entryStoryId: 'quality_engineer_a' } : {})).toEqual(batch);
      const supportedIds = new Set(rankStories(input).filter((r) => r.supported).map((r) => r.story.id));
      batch.slots.forEach((slot, i) => {
        if (slot === 'supported') expect(supportedIds.has(batch.storyIds[i]!)).toBe(true);
      });
      expect(batch.sparseEvidence).toBe(batch.slots.includes('fallback'));
    }
  });

  it('"Not for this batch" swaps one story for another role and never offers the dismissed role again', () => {
    const input = { signals: [sig('1', 'create', 'yes')], priorities: [] };
    const batch = selectBatch(input);
    const swapped = swapBatchStory(batch, 'graphic_designer_a', input)!;
    expect(swapped.storyIds[0]).toBe('k12_teacher_b'); // next supported role not already in the batch
    expect(swapped.storyIds.slice(1)).toEqual(batch.storyIds.slice(1));
    expect(swapped.dismissedRoleIds).toEqual(['graphic_designer']);
    const again = swapBatchStory(swapped, 'k12_teacher_b', input)!;
    expect(roles(again.storyIds)).not.toContain('graphic_designer');
    expect(again.dismissedRoleIds).toEqual(['graphic_designer', 'k12_teacher']);
    expect(new Set(roles(again.storyIds)).size).toBe(3);
    expect(swapBatchStory(batch, 'not_in_batch', input)).toBeNull();
  });
});
