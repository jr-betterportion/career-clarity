import { describe, expect, it } from 'vitest';
import cases from '../../data/assessment_cases.json';
import { catalog, content } from '../content';
import * as a from '../state/actions';
import type { AppState } from '../state/schema';
import { assessmentSteps, build, fresh, HARD_MOMENT, reactionSteps, richState, step } from '../testing/helpers';
import { assessmentConfig } from './assessments';
import { evaluateStory, rankStories, selectBatch } from './engine';
import { ADVICE_SECTIONS, composeReflection, type AdviceItem, type Reflection } from './reflection';
import { worthALook } from './taskmix';
import { interviewQuestions } from './workplace';

const texts = (r: Reflection) => r.items.map((i) => `${i.text} ${i.basis ?? ''}`).join('\n');
const inSection = (r: Reflection, section: AdviceItem['section']) => r.items.filter((i) => i.section === section);
const fromAssessments = (r: Reflection) => r.items.filter((i) => i.sourceIds.some((s) => s.startsWith('assessment:')));
const frameworkReflections = (r: Reflection) => r.items.filter((i) => /^framework:.+:(differs|connects|question)$/.test(i.id));
const engineView = (state: AppState) => ({ ranked: rankStories(state), batch: selectBatch(state), worth: worthALook(state), evaluations: content.stories.map((s) => evaluateStory(s, state)) });
const caseIds = cases.cases.map((c) => c.id);

/** Every provenance id must point at something that is really in the state or the content. */
function expectRealSources(state: AppState, reflection: Reflection) {
  const signalIds = new Set(state.signals.map((s) => s.id));
  for (const item of reflection.items) {
    for (const source of item.sourceIds) {
      const [kind, ...rest] = source.split(':');
      const id = rest.join(':');
      const real: Record<string, () => boolean> = {
        signal: () => signalIds.has(id),
        dislike: () => !!state.dislikes?.ticked.includes(id),
        own_dislike: () => !!state.dislikes?.own.some((o) => o.id === id),
        workplace: () => !!state.workplaceReactions?.[id],
        assessment: () => !!state.assessmentContext?.[rest[0] as 'workingGenius']?.useInAdvice,
        role: () => !!catalog.role(id),
        story: () => !!catalog.story(id),
        source: () => !!catalog.source(id),
        experiment: () => state.experiments.some((e) => e.id === id) || !!catalog.experiment(id),
        onet: () => !!content.onet.occupations[rest[0]!]?.workContext[rest[1]!],
        note: () => true,
      };
      expect(real[kind!]?.(), `${item.id} cites ${source}`).toBe(true);
    }
  }
}

describe('personal reflection (A06)', () => {
  const state = richState();
  const reflection = composeReflection(state);

  it('builds every section from real evidence, each item with a provenance kind and real sources', () => {
    expect(reflection.sections.map((s) => s.id)).toEqual([...ADVICE_SECTIONS]);
    expect(reflection.stillUnknown).toEqual([]);
    expectRealSources(state, reflection);
    for (const item of reflection.items) expect(assessmentConfig.adviceContract.provenanceKinds).toContain(item.kind);
    expect(new Set(reflection.items.map((i) => i.id)).size).toBe(reflection.items.length);
    expect(reflection.inputRevision).toBe(state.revision);
  });

  it('words priority order without a numeral about the person', () => {
    const yes = (featureId: string) => step(a.answerReaction, { featureId, scope: 'global', answer: 'yes' as const });
    const state = build([yes('investigate'), yes('organize'), yes('explain'), ...['organize', 'explain', 'investigate'].map((featureId) => step(a.addPriority, { featureId }))]);
    const reactions = inSection(composeReflection(state), 'your_actual_reactions').map((i) => i.text);
    expect(reactions.map((t) => t.match(/You put it (\w+) among what matters to you\.$/)?.[1])).toEqual(['first', 'second', 'third']);
    expect(reactions.join(' ')).not.toMatch(/\d/);
  });

  it('names the actual reactions, drains and conditions', () => {
    const reactions = inSection(reflection, 'your_actual_reactions').map((i) => i.text);
    expect(reactions[0]).toBe('You said Yes to "Investigating problems" in general. You put it first among what matters to you.');
    expect(reactions).toContain('You said Yes to "Checking details" in the Quality engineer example (Manufacturing team).');
    expect(reactions).toContain('You said No to "Persuading and negotiating" in general, because it is unfamiliar. That is a question to test, not a dislike of the work.');
    expect(reactions).toContain('Still unclear: "Supporting people".');
    const drained = inSection(reflection, 'what_drained_you').map((i) => i.text);
    expect(drained).toContain('You ticked these as things that drained you in past work: "Cold calling or lots of phone time", "Sitting at a desk all day", "Being micromanaged" and "Paperwork and data entry".');
    expect(drained).toContain('In your own words: "being left out of decisions"');
    expect(drained.join(' ')).toContain('You said No to "Explaining ideas".');
    const conditions = inSection(reflection, 'work_conditions_to_test').map((i) => i.text).join('\n');
    expect(conditions).toContain('You said No to "Mostly desk-based work".');
    expect(conditions).toContain('You ticked "Paperwork and data entry". There is no published figure for this here');
    expect(conditions).toContain('"I need to cover rent by June."');
  });

  it('turns people reactions and people dislikes into interview questions with their source (R06)', () => {
    const questions = inSection(reflection, 'interview_questions');
    expect(questions.map((q) => q.text)).toEqual(interviewQuestions(state).map((q) => q.question));
    expect(questions.find((q) => q.id === 'interview:micromanagement')).toMatchObject({ sourceIds: ['dislike:micromanaged'], basis: 'You ticked "Being micromanaged" as something that drained you.' });
    const without = composeReflection(build([step(a.clearWorkplaceReaction, { id: HARD_MOMENT }), step(a.toggleDislike, { dislikeId: 'micromanaged' })], state));
    expect(inSection(without, 'interview_questions').map((q) => q.id)).toEqual(['interview:supportive_mentor']);
  });

  it('shows the directions the person chose, with job information kept as its own kind, and one next step', () => {
    const directions = inSection(reflection, 'directions_to_explore');
    expect(directions.find((i) => i.id === 'direction:quality_engineer')!.text).toMatch(/^You chose Quality engineer as a direction to explore\. You said Yes to /);
    expect(directions.find((i) => i.id === 'direction:quality_engineer:tasks')).toMatchObject({ kind: 'occupational_information', sourceIds: ['story:quality_engineer_a', 'source:onet_17_2112_00'] });
    const headsUp = directions.find((i) => i.id.startsWith('direction:customer_support:heads_up'))!;
    expect(headsUp.kind).toBe('occupational_information');
    expect(headsUp.text).toBe('Heads-up for Customer support representative. You ticked "Cold calling or lots of phone time" as something that drained you. 100% of workers surveyed reported telephone conversations every day.');
    expect(directions.some((i) => i.id === 'direction:comparison')).toBe(true);
    expect(directions.filter((i) => i.id.startsWith('worth_a_look:')).every((i) => !state.directions!.includes(i.roleId!))).toBe(true);
    const next = inSection(reflection, 'one_next_step');
    expect(next).toHaveLength(1);
    expect(next[0]!.text).toContain('Your saved next step: "Plan a conversation with someone doing the work" for Quality engineer. Status: planned, not started.');
  });

  it('offers the faith prompt once, as optional, and quotes the note as the person\'s words', () => {
    const faith = inSection(reflection, 'faith_prompt');
    expect(faith.map((i) => [i.id, i.optional])).toEqual([['faith:prompt', true], ['faith:note', true]]);
    expect(faith[0]!.text).toBe(content.faithPrompt);
    expect(faith[1]!.text).toBe('You wrote: "Work that helps families."');
    expect(reflection.overview).not.toContain(content.faithPrompt);
  });

  it('keeps the overview between about 180 and 300 words when there is this much evidence', () => {
    const [min, max] = assessmentConfig.adviceContract.defaultOverviewWords;
    expect(reflection.overviewWordCount).toBeGreaterThanOrEqual(min);
    expect(reflection.overviewWordCount).toBeLessThanOrEqual(max);
    expect(reflection.sparse).toBe(false);
  });

  it('hiding an item removes it from the overview and export text but keeps the source', () => {
    const target = inSection(reflection, 'your_actual_reactions')[0]!;
    const hidden = build([step(a.hideAdvice, { id: target.id })], state);
    const after = composeReflection(hidden);
    expect(after.items.find((i) => i.id === target.id)!.hidden).toBe(true);
    expect(after.overview).not.toContain(target.text);
    expect(hidden.signals).toEqual(state.signals);
    expect(composeReflection(build([step(a.unhideAdvice, { id: target.id })], hidden)).items.find((i) => i.id === target.id)!.hidden).toBe(false);
  });
});

describe('assessment cases in the reflection', () => {
  it('lists the case ids this suite and its neighbours cover', () => {
    expect(caseIds).toEqual(['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10', 'F11', 'F12']);
  });

  it('F01: with every framework skipped the advice still works and invents no result (A01)', () => {
    const state = build(reactionSteps);
    const reflection = composeReflection(state);
    expect(state.assessmentContext).toBeNull();
    expect(fromAssessments(reflection)).toEqual([]);
    expect(reflection.sections.map((s) => s.id)).toEqual(['your_actual_reactions', 'what_drained_you', 'work_conditions_to_test', 'directions_to_explore', 'one_next_step', 'faith_prompt']);
    expect(reflection.stillUnknown).toEqual(['Where the picture is clear or mixed', 'Questions to ask in an interview']); // no missing-test penalty
    expect(inSection(reflection, 'one_next_step')[0]!.text).toContain('One small step: try "Find a pattern in a fictional defect log"');
    expect(texts(reflection)).not.toMatch(/Working Genius|MBTI|CliftonStrengths|interest area|purchase|take a test/i);
  });

  it('F02: a partial Working Genius entry gives attributed reflections and nothing about unentered types', () => {
    const state = build([...reactionSteps, step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], competencies: [], frustrations: [], useInAdvice: true } })]);
    const reflection = composeReflection(state);
    const listing = reflection.items.find((i) => i.id === 'framework:workingGenius:entered')!;
    expect(listing).toMatchObject({ kind: 'user_reported_framework', text: 'You entered Wonder and Invention as Working Genius geniuses.' });
    const wonder = reflection.items.find((i) => i.id === 'framework:workingGenius:geniuses:wonder:connects')!;
    expect(wonder.kind).toBe('editorial_reflection_prompt');
    expect(wonder.text).toBe('You entered Wonder among your Working Genius geniuses, and you said Yes to "Investigating problems". That may be a useful way to name what you enjoyed: a possibility to test, not confirmation. What questions or unmet needs would you enjoy having time to explore?');
    expect(wonder.sourceIds).toEqual(['assessment:workingGenius:geniuses:wonder', `signal:${state.signals.find((s) => s.featureId === 'investigate')!.id}`]);
    expect(texts(reflection)).not.toMatch(/Discernment|Galvanizing|Enablement|Tenacity|competenc|frustration/);
  });

  it('F04: an MBTI-style type with an unconfirmed source is described that way and moves no role', () => {
    const base = build(reactionSteps);
    const state = build([step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: ' infj-t ', sourceChoice: 'not_sure', useInAdvice: true } })], base);
    const reflection = composeReflection(state);
    expect(reflection.items.find((i) => i.id === 'framework:myersBriggs:entered')!.text).toBe('You entered INFJ as an MBTI-style type (source not confirmed). You also typed the suffix "T", which is kept as you entered it and not interpreted.');
    const prompts = frameworkReflections(reflection);
    expect(prompts).toHaveLength(1);
    expect(prompts[0]!.text).toMatch(/^You entered INFJ as an MBTI-style type\. Separately, you said .+ Your own reaction is the firmer clue; the type is a prompt\. A question to test: /);
    expect(texts(reflection)).not.toMatch(/official|As an INFJ|you are an? /i);
    expect(engineView(state)).toEqual(engineView(base));
  });

  it('F05: five CliftonStrengths themes keep their order and at most two are highlighted', () => {
    const state = build([...reactionSteps, step(a.saveAssessment, { framework: 'cliftonStrengths', input: { themes: ['Learner', 'Ideation', 'Analytical', 'Relator', 'Responsibility'], orderKnown: true, useInAdvice: true } })]);
    const reflection = composeReflection(state);
    expect(reflection.items.find((i) => i.id === 'framework:cliftonStrengths:entered')!.text).toBe('You entered Learner, Ideation, Analytical, Relator and Responsibility as CliftonStrengths themes, in that order.');
    expect(frameworkReflections(reflection).map((i) => i.id)).toEqual(['framework:cliftonStrengths:learner:connects', 'framework:cliftonStrengths:ideation:connects']);
    expect(texts(reflection)).not.toMatch(/weakness|Achiever|Woo|lower-ranked|missing theme/i);
    expect(inSection(reflection, 'directions_to_explore').every((i) => !i.sourceIds.some((s) => s.startsWith('assessment:')))).toBe(true);
  });

  it('F06: a reported frustration and an enjoyed task both stand, as a possibility to test (A07)', () => {
    const base = build([step(a.answerReaction, { featureId: 'reconcile', scope: 'bookkeeping_a', answer: 'yes' })]);
    const state = build([step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], frustrations: ['tenacity'], resonance: 'partly', useInAdvice: true } })], base);
    const reflection = composeReflection(state);
    const tension = reflection.items.find((i) => i.id === 'framework:workingGenius:frustrations:tenacity:differs')!;
    expect(tension.section).toBe('agreements_and_tensions');
    expect(tension.text).toBe(
      'You said Yes to "Checking details", even though you entered Tenacity among your reported Working Genius frustrations. Both can stand. The kind of task, the level of ownership or the working conditions may matter more to you than the label suggests. A question to test: What kind of follow-through makes completing a result feel worthwhile to you?',
    );
    expect(tension.sourceIds).toEqual(['assessment:workingGenius:frustrations:tenacity', `signal:${state.signals[0]!.id}`]);
    expect(reflection.items.find((i) => i.id === 'framework:workingGenius:entered')!.text).toContain('Tenacity as Working Genius frustrations');
    expect(frameworkReflections(reflection)[0]!.id).toBe(tension.id); // the difference is kept first, not dropped
    expect(texts(reflection)).not.toMatch(/you lack|lack of|follow-through problem|inconsistent|you cannot|you are unable|unable to/i);
    // the explicit reaction is untouched
    expect(evaluateStory(catalog.story('bookkeeping_a')!, state)).toEqual(evaluateStory(catalog.story('bookkeeping_a')!, base));
    expect(evaluateStory(catalog.story('bookkeeping_a')!, state).positiveFeatureIds).toEqual(['reconcile']);
  });

  it('F07: results with no reactions give questions and varied exploration, never observed strengths (A07)', () => {
    const state = build([
      ...catalog.features.slice(0, 6).map((f, i) => step(a.answerReaction, { featureId: f.id, scope: 'global', answer: i % 2 ? ('not_sure' as const) : ('skipped' as const) })),
      step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], useInAdvice: true } }),
    ]);
    const reflection = composeReflection(state);
    const prompts = frameworkReflections(reflection);
    expect(prompts.map((i) => i.id)).toEqual(['framework:workingGenius:geniuses:wonder:question', 'framework:workingGenius:geniuses:invention:question']);
    expect(prompts[0]!.text).toBe('You entered Wonder among your Working Genius geniuses. A question to consider: What questions or unmet needs would you enjoy having time to explore?');
    expect(prompts.every((i) => i.sourceIds.every((s) => s.startsWith('assessment:')))).toBe(true);
    expect(reflection.items.filter((i) => i.kind === 'direct_reaction').map((i) => i.id)).toEqual(['reaction:unclear']);
    expect(inSection(reflection, 'agreements_and_tensions')).toEqual([]);
    expect(inSection(reflection, 'directions_to_explore').map((i) => i.id)).toEqual(['direction:none']);
    expect(inSection(reflection, 'one_next_step').map((i) => i.id)).toEqual(['next:uncertain']);
    expect(worthALook(state)).toEqual({ items: [], notEnoughYet: true });
    expect(texts(reflection)).not.toMatch(/your strength|a strength|you enjoyed|you liked|you are good|talent|suited|well matched/i);
    expect(reflection.overviewWordCount).toBeLessThan(assessmentConfig.adviceContract.defaultOverviewWords[0]);
  });

  it('F08: switching a result off, then deleting it, removes every derived item and leaves ranking alone (A09)', () => {
    const on = richState();
    expect(fromAssessments(composeReflection(on)).some((i) => i.sourceIds.some((s) => s.startsWith('assessment:workingGenius')))).toBe(true);
    const off = build([step(a.setAssessmentUse, { framework: 'workingGenius', useInAdvice: false })], on);
    const deleted = build([step(a.deleteAssessment, { framework: 'workingGenius' })], off);
    for (const state of [off, deleted]) {
      const reflection = composeReflection(state);
      expect(reflection.items.filter((i) => i.sourceIds.some((s) => s.startsWith('assessment:workingGenius')))).toEqual([]);
      expect(texts(reflection)).not.toMatch(/Working Genius|Wonder|Invention|Tenacity/);
      expect(engineView(state)).toEqual(engineView(on));
      expect(state.batches).toEqual(on.batches);
    }
    expect(off.assessmentContext!.workingGenius).not.toBeNull(); // excluded, still saved
    expect(deleted.assessmentContext!.workingGenius).toBeNull();
  });

  it('F10: reported interests and Working Genius stay in separate, named namespaces', () => {
    const state = build([
      ...reactionSteps,
      step(a.saveAssessment, { framework: 'onetInterests', input: { areas: ['I', 'A'], orderKnown: true, useInAdvice: true } }),
      step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['enablement'], useInAdvice: true } }),
    ]);
    const reflection = composeReflection(state);
    const all = texts(reflection);
    expect(all).toContain('You entered Investigative and Artistic as O*NET interest areas from an interest profiler, in that order. These are your reported interests, not facts about any occupation.');
    expect(all).toContain('You entered Enablement as Working Genius geniuses.');
    expect(all).not.toMatch(/Enterprising|Extraver|score/i);
    for (const item of fromAssessments(reflection)) {
      expect(item.kind).not.toBe('occupational_information');
      if (/Enablement/.test(item.text)) expect(item.sourceIds.filter((s) => s.startsWith('assessment:')).every((s) => s.startsWith('assessment:workingGenius'))).toBe(true);
    }
  });

  it('F11: changing only the assessment context changes the reflection and nothing the engine produces (A08)', () => {
    const none = build([...reactionSteps, step(a.startBatch, { entryStoryId: 'quality_engineer_a' })]);
    const wonder = build([step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder', 'invention'], useInAdvice: true } })], none);
    const tenacity = build([step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['discernment', 'tenacity'], useInAdvice: true } })], none);
    const all = build(assessmentSteps, none);
    for (const state of [wonder, tenacity, all]) {
      expect(engineView(state)).toEqual(engineView(none));
      expect(state.signals).toEqual(none.signals);
      expect(state.priorities).toEqual(none.priorities);
      expect(state.batches).toEqual(none.batches);
    }
    expect(texts(composeReflection(wonder))).not.toBe(texts(composeReflection(tenacity)));
    expect(texts(composeReflection(wonder))).not.toBe(texts(composeReflection(none)));
    // a preference changes only through a separate explicit answer
    const answered = build([step(a.answerReaction, { featureId: 'organize', scope: 'global', answer: 'yes' })], tenacity);
    expect(engineView(answered).ranked).not.toEqual(engineView(tenacity).ranked);
  });

  it('caps framework reflections at three overall and two CliftonStrengths themes', () => {
    const reflection = composeReflection(build([...reactionSteps, ...assessmentSteps]));
    const prompts = frameworkReflections(reflection);
    expect(prompts).toHaveLength(assessmentConfig.adviceContract.maximumFrameworkReflections); // four results entered, three reflections
    expect(frameworkReflections(composeReflection(richState())).length).toBeLessThanOrEqual(3);
    expect(prompts.filter((i) => i.id.startsWith('framework:cliftonStrengths')).length).toBeLessThanOrEqual(2);
    expect(reflection.items.filter((i) => /:entered$/.test(i.id))).toHaveLength(4); // every enabled result is listed once
  });

  it('respects "does not resonate": the result is listed and not interpreted', () => {
    const state = build([...reactionSteps, step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], resonance: 'does_not_resonate', note: 'Not me at all.', useInAdvice: true } })]);
    const reflection = composeReflection(state);
    expect(frameworkReflections(reflection)).toEqual([]);
    expect(reflection.items.find((i) => i.id === 'framework:workingGenius:entered')!.text).toContain('does not resonate with you, so it is not used any further here');
    expect(reflection.items.find((i) => i.id === 'framework:workingGenius:note')).toMatchObject({ kind: 'user_reported_framework', text: 'Your note: "Not me at all."' });
  });

  it('labels an endorsed note as the person\'s own interpretation', () => {
    const note = composeReflection(richState()).items.find((i) => i.id === 'framework:workingGenius:note')!;
    expect(note).toMatchObject({ kind: 'user_endorsed_interpretation', text: 'You said this result partly resonates. In your words: "The wonder part sounds like me on a good day."' });
  });
});

describe('honest with little evidence (P04, P12)', () => {
  it('an empty profile gets a short, candid reflection and no padding', () => {
    const reflection = composeReflection(fresh());
    expect(reflection.sparse).toBe(true);
    expect(reflection.items.map((i) => i.id)).toEqual(['reaction:none', 'direction:none', 'next:uncertain', 'faith:prompt']);
    expect(reflection.items[0]!.text).toContain('There is not enough to go on yet.');
    expect(reflection.overviewWordCount).toBeLessThan(90);
    expect(reflection.stillUnknown).toEqual(['What drained you', 'Where the picture is clear or mixed', 'Conditions worth testing', 'Questions to ask in an interview']);
  });

  it('someone who said No to everything finishes with an unknown and a step, not a failure', () => {
    const state = build(content.activityFeatures.map((f) => step(a.answerReaction, { featureId: f.id, scope: 'global', answer: 'no' as const })));
    const reflection = composeReflection(state);
    expect(reflection.items.find((i) => i.id === 'reaction:none')!.text).toBe('You have not said Yes to anything yet. That is a real result, not a failure: it tells you what to keep looking past.');
    expect(inSection(reflection, 'directions_to_explore').map((i) => i.id)).toEqual(['direction:none']);
    expect(inSection(reflection, 'one_next_step')).toHaveLength(1);
  });

  it('notes are quoted as the person\'s words and never become a preference (B11)', () => {
    const base = build(reactionSteps);
    const noted = build([step(a.setNote, { key: 'general', text: 'I hate numbers.' }), step(a.addOwnDislike, { text: 'I hate numbers.' })], base);
    expect(noted.signals).toEqual(base.signals);
    expect(engineView(noted)).toEqual(engineView(base));
    const mentions = composeReflection(noted).items.filter((i) => i.text.includes('I hate numbers.'));
    expect(mentions.map((i) => i.text)).toEqual(['In your own words: "I hate numbers."']);
  });
});

describe('language (PRODUCT_RULES section 10)', () => {
  const banned = [
    'perfect career', 'your true type', 'scientifically matched', 'you lack the talent', 'guaranteed fit', 'everyone like you',
    ...assessmentConfig.adviceContract.forbiddenClaims,
    'proves you are', 'you cannot do', 'confirm your ideal', 'fit score', '% match', 'aptitude', 'personality', 'recommended for you', 'as an infj',
  ].map((phrase) => phrase.toLowerCase());

  function variedProfiles(): AppState[] {
    const features = catalog.features.map((f) => f.id);
    const answers = ['yes', 'no', 'not_sure', 'skipped'] as const;
    const reasons = [null, 'dislike_activity', 'unfamiliar', 'skill_gap', 'different_setting', 'practical_constraint'] as const;
    const themes = assessmentConfig.frameworks.cliftonStrengths.themes.map((t) => t.id);
    const wg = assessmentConfig.frameworks.workingGenius.types.map((t) => t.id);
    const types = assessmentConfig.frameworks.myersBriggs.validTypes;
    const resonance = [undefined, 'resonates', 'partly', 'does_not_resonate', 'not_sure'] as const;
    const targets = [...content.peopleMoments, ...content.scenarios];
    const profiles: AppState[] = [fresh(), richState()];
    for (let seed = 1; seed <= 40; seed++) {
      const pick = <T>(items: readonly T[], offset = 0) => items[(seed * 7 + offset * 11) % items.length]!;
      profiles.push(
        build([
          ...features.filter((_, i) => (seed + i) % 3 !== 0).map((featureId, i) => {
            const answer = pick(answers, i);
            return step(a.answerReaction, { featureId, scope: i % 4 === 0 ? pick(content.stories, i).id : 'global', answer, reason: answer === 'no' ? pick(reasons, i) : null });
          }),
          ...content.dislikes.filter((_, i) => (seed + i) % 4 === 0).map((d) => step(a.toggleDislike, { dislikeId: d.id })),
          ...targets.filter((_, i) => (seed + i) % 5 === 0).map((t, i) => step(a.setWorkplaceReaction, { id: t.id, answer: pick(['draining', 'fine', 'energizing', 'not_sure'] as const, i) })),
          step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: [pick(wg, 1)], frustrations: [pick(wg, 2) === pick(wg, 1) ? pick(wg, 3) : pick(wg, 2)].filter((t) => t !== pick(wg, 1)), resonance: pick(resonance, 1), useInAdvice: seed % 5 !== 0 } }),
          step(a.saveAssessment, { framework: 'cliftonStrengths', input: { themes: [...new Set([pick(themes, 1), pick(themes, 2), pick(themes, 3), pick(themes, 4)])], orderKnown: seed % 2 === 0, resonance: pick(resonance, 2), useInAdvice: seed % 3 !== 0 } }),
          step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: pick(types), sourceChoice: pick(['official_mbti', 'other_type_tool', 'not_sure'] as const), useInAdvice: seed % 4 !== 0 } }),
          step(a.saveAssessment, { framework: 'onetInterests', input: { areas: [...new Set([pick(['R', 'I', 'A', 'S', 'E', 'C'] as const, 1), pick(['R', 'I', 'A', 'S', 'E', 'C'] as const, 2)])], useInAdvice: seed % 2 === 1 } }),
          step(a.addDirection, { roleId: pick(content.roles).id }),
          ...(seed % 2 ? [step(a.saveExperiment, { experimentId: 'worker_conversation', roleId: pick(content.roles, 3).id })] : []),
        ]),
      );
    }
    return profiles;
  }

  it('never produces a banned phrase, a forbidden claim or a number about the person, across varied profiles', () => {
    const profiles = variedProfiles();
    expect(profiles.length).toBeGreaterThan(40);
    for (const state of profiles) {
      const reflection = composeReflection(state);
      expectRealSources(state, reflection);
      const all = `${texts(reflection)}\n${reflection.overview}\n${reflection.purposeNote}`.toLowerCase();
      for (const phrase of banned) expect(all, `"${phrase}"`).not.toContain(phrase);
      // the only percentages are published job figures inside occupational-information items
      for (const item of reflection.items) {
        const hasPercent = /\d+(\.\d+)?\s?%/.test(item.text);
        if (item.kind !== 'occupational_information' && !item.id.startsWith('worth_a_look:')) expect(hasPercent, item.text).toBe(false);
        if (hasPercent) expect(item.text).toMatch(/\d+% of (workers|occupational experts) surveyed reported/);
      }
      expect(frameworkReflections(reflection).length).toBeLessThanOrEqual(3);
      expect(frameworkReflections(reflection).filter((i) => i.id.startsWith('framework:cliftonStrengths')).length).toBeLessThanOrEqual(2);
      expect(reflection.overviewWordCount).toBeLessThanOrEqual(assessmentConfig.adviceContract.defaultOverviewWords[1]);
      const ownWords = /^(drained:own:|framework:\w+:note$|condition:practical:|next:takeaway:)/;
      const visibleWords = reflection.items.filter((i) => i.section !== 'faith_prompt' && i.section !== 'interview_questions' && !ownWords.test(i.id)).reduce((n, i) => n + i.text.split(/\s+/).length, 0);
      expect(visibleWords).toBeLessThanOrEqual(assessmentConfig.adviceContract.expandedAdviceMaximumWords);
    }
  });
});
