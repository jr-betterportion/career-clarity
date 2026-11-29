import { describe, expect, it } from 'vitest';
import { catalog, content } from '../content';
import * as a from '../state/actions';
import { build, fresh, step } from '../testing/helpers';
import { explainStory } from './engine';
import { storyRecap } from './recap';

const qe = catalog.story('quality_engineer_a')!;
const here = (n: 1 | 2 | 3, answer: 'yes' | 'no' | 'not_sure' | 'skipped', reason?: 'unfamiliar') =>
  step(a.answerReaction, { featureId: qe.activities[n - 1]!.featureId, scope: qe.id, answer, reason, origin: { kind: 'activity' as const, id: qe.activities[n - 1]!.id } });

describe('story recap: "What you have said so far"', () => {
  it('says nothing before the person has said anything', () => {
    expect(storyRecap(qe, fresh())).toEqual([]);
  });

  it('keeps a Yes beside a No, in story order, in the words on the page, each with its answer id', () => {
    const state = build([here(2, 'no'), here(1, 'yes')]);
    const recap = storyRecap(qe, state);
    expect(recap.map((e) => e.text)).toEqual(['You said Yes to "Look for a pattern in a recurring defect".', 'You said No to "Check measurements against a specification".']);
    expect(recap).toMatchObject([
      { kind: 'activity', activityId: 'quality_engineer_a_task_1', featureId: 'investigate', label: 'Look for a pattern in a recurring defect', answer: 'yes', general: false },
      { kind: 'activity', activityId: 'quality_engineer_a_task_2', featureId: 'reconcile', answer: 'no', reason: null, general: false },
    ]);
    expect(recap.map((e) => e.kind === 'activity' && e.signalId).sort()).toEqual(state.signals.map((s) => s.id).sort());
    // the ranking explanation, which the screen used before, shows one of the two at most as a reason and one as a tension
    const explanation = explainStory(qe, state);
    expect(explanation.standing).toBe('contrast');
    expect([...(explanation.standing === 'supported' ? explanation.positives : []), explanation.tension].filter(Boolean)).toHaveLength(1);
  });

  it('includes Not sure, Skip, a clarified No and the people moment, and marks a general answer as general', () => {
    const state = build([
      step(a.answerReaction, { featureId: 'investigate', scope: 'global', answer: 'yes' }),
      step(a.answerReaction, { featureId: 'explain', scope: 'global', answer: 'skipped' }),
      here(2, 'no', 'unfamiliar'),
      step(a.setWorkplaceReaction, { id: 'pm_quality_engineer_a', answer: 'not_sure', note: 'Depends on the lead.' }),
      step(a.setWorkplaceReaction, { id: 'sc_one_priority', answer: 'draining' }), // a scenario: not part of any story
      step(a.answerReaction, { featureId: 'support', scope: 'global', answer: 'yes' }), // not in this story
      step(a.answerReaction, { featureId: 'reconcile', scope: 'bookkeeping_a', answer: 'yes' }), // another story's answer
    ]);
    const recap = storyRecap(qe, state);
    expect(recap.map((e) => e.text)).toEqual([
      'You said Yes to "Investigating problems" in general. Here that is: "Look for a pattern in a recurring defect".',
      'You said No to "Check measurements against a specification", because it is unfamiliar.',
      'You skipped "Explaining ideas" in general. Here that is: "Discuss findings with the production team".',
      'You said you were not sure about the moment with people here.',
    ]);
    expect(recap.map((e) => (e.kind === 'activity' ? e.general : null))).toEqual([true, false, true, null]);
    expect(recap.at(-1)).toEqual({ kind: 'people_moment', momentId: 'pm_quality_engineer_a', answer: 'not_sure', note: 'Depends on the lead.', sourceId: 'workplace:pm_quality_engineer_a', text: 'You said you were not sure about the moment with people here.' });
    // an answer in this story replaces the general one here, even when it is Not sure
    const overridden = storyRecap(qe, build([here(1, 'not_sure'), here(3, 'skipped')], state));
    expect(overridden.slice(0, 3).map((e) => e.text)).toEqual(['You said Not sure to "Look for a pattern in a recurring defect".', 'You said No to "Check measurements against a specification", because it is unfamiliar.', 'You skipped "Discuss findings with the production team".']);
    // clearing it lets the general answer show again
    expect(storyRecap(qe, build([here(1, 'not_sure'), step(a.clearReaction, { featureId: 'investigate', scope: qe.id })], state))[0]!.text).toContain('in general');
  });

  it('covers every activity and people-moment answer of every story, and nothing else', () => {
    for (const story of content.stories) {
      const moment = catalog.peopleMomentForStory(story.id)!;
      const state = build([
        ...story.activities.map((activity, i) => step(a.answerReaction, { featureId: activity.featureId, scope: story.id, answer: (['yes', 'no', 'not_sure', 'skipped'] as const)[i % 4]!, origin: { kind: 'activity' as const, id: activity.id } })),
        step(a.setWorkplaceReaction, { id: moment.id, answer: 'energizing' }),
      ]);
      const recap = storyRecap(story, state);
      expect(recap.map((e) => (e.kind === 'activity' ? e.label : e.momentId))).toEqual([...story.activities.map((activity) => activity.label), moment.id]);
      for (const entry of recap) expect(entry.text).not.toMatch(/\d|undefined/);
      for (const feature of catalog.features) expect(recap.map((e) => e.text).join(' '), story.id).not.toContain(`"${feature.label}"`);
    }
  });
});
