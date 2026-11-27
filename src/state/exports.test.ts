import { describe, expect, it } from 'vitest';
import { catalog, content } from '../content';
import { compareStories, comparisonCandidates, nextStepOptions } from '../rules/compare';
import { explainStory } from '../rules/engine';
import { build, fresh, richState, step } from '../testing/helpers';
import * as a from './actions';
import { materialsToMarkdown, planMarkdown, readableExportMarkdown, reflectionMarkdown } from './exports';

const NOW = '2026-11-27T12:00:00.000Z';
const worked = () => {
  const state = richState();
  const taster = state.experiments.find((e) => e.experimentId === 'taster_quality_engineer')!.id;
  const talk = state.experiments.find((e) => e.experimentId === 'worker_conversation')!.id;
  return build(
    [
      step(a.updateExperiment, { id: taster, responses: { '0': 'Loose caps on line B' }, takeaway: 'I liked hunting for the pattern.' }),
      step(a.revealExample, { id: taster }),
      step(a.setExperimentStatus, { id: taster, status: 'tried' }),
      step(a.updateExperiment, { id: talk, conversation: { learned: 'Half his week is meetings.' } }),
      step(a.setExperimentStatus, { id: talk, status: 'completed' }),
      step(a.saveExperiment, { description: 'Visit the plant open day', roleId: 'quality_engineer' }),
    ],
    state,
  );
};

describe('readable plan export (D04, P16)', () => {
  const state = worked();
  const plan = planMarkdown(state, NOW);

  it('contains the actual reasons, tensions and unknowns for the chosen directions', () => {
    const explanation = explainStory(catalog.story('quality_engineer_a')!, state);
    for (const reason of explanation.positives) expect(plan).toContain(reason.text);
    expect(plan).toContain('Directions you chose: Quality engineer, Customer support representative.');
    expect(plan).toContain('- Possible tension: You said No to "Explaining ideas". This example includes it.');
    expect(plan).toContain('- Still unknown: "Moving around during work", "Working with clear procedures"');
    expect(plan).toContain('- Pay: not supplied in this app. Check it yourself.');
  });

  it('includes the role-relevant taster materials, questions and the person\'s own answers', () => {
    const taster = catalog.experiment('taster_quality_engineer')!;
    expect(plan).toContain(`### ${taster.title} (Quality engineer)`);
    expect(plan).toContain(taster.brief);
    expect(plan).toContain('- line: B; batch: 1; issue: Loose cap; count: 8');
    for (const question of taster.questions) expect(plan).toContain(question);
    expect(plan).toContain('Your answer: Loose caps on line B');
    expect(plan).toContain('Your answer: not written yet');
    expect(plan).toContain('Your takeaway: I liked hunting for the pattern.');
    expect(plan).not.toContain(catalog.experiment('taster_bookkeeping')!.title); // no unrelated exercise
  });

  it('labels each kind of step and its self-reported status accurately', () => {
    expect(plan).toContain('- Kind: In-app exercise\n- Status: Tried (self-reported)\n- Date you set: 2026-12-05');
    expect(plan).toContain('looking is not the same as completing');
    expect(plan).toContain('- Kind: Conversation (self-reported; this app did not book or send anything)\n- Status: Completed (self-reported)');
    expect(plan).toContain('- Who you plan to contact: My uncle Dan, who works at a plant');
    expect(plan).toContain('What you learned (self-reported): Half his week is meetings.');
    expect(plan).toContain('### A step you described (Quality engineer)\n\n- Kind: Activity done on your own (self-reported)\n- Status: Planned, not started\n- Your plan, in your words: Visit the plant open day');
    expect(plan).not.toMatch(/booked|verified|confirmed interview/i);
  });

  it('cites job-fact sources, the O*NET code, the attribution and the heads-up as two sentences', () => {
    expect(plan).toContain('- Source: O*NET 31.0, 43-4051.00 Customer Service Representatives.');
    expect(plan).toContain('https://www.onetonline.org/link/summary/17-2112.00');
    expect(plan).toContain('- Heads-up. You ticked "Cold calling or lots of phone time" as something that drained you. 100% of workers surveyed reported telephone conversations every day.');
    expect(plan).toContain(content.onet.source.attribution);
    expect(plan).toContain('https://creativecommons.org/licenses/by/4.0/');
    expect(plan).toContain('## Things to check');
    expect(plan).toContain('- Pay: I need to cover rent by June.');
  });

  it('has no placeholders or leaked internals', () => {
    const everything = readableExportMarkdown(state, NOW);
    expect(everything).not.toMatch(/\bundefined\b|\bnull\b|\[object|\bNaN\b|TODO|lorem ipsum|\{share\}|\{respondents\}|compatib|signal:|schemaVersion/);
    expect(everything).toContain('# Your personal reflection');
    expect(everything).toContain('# Your Career Clarity plan');
    expect(everything.match(/## Sources/g)).toHaveLength(1);
    expect(everything).toContain('Content version 2026-11-27.1; data format version 1.');
  });

  it('an empty profile exports honestly', () => {
    const empty = readableExportMarkdown(fresh(), NOW);
    expect(empty).toContain('There is not enough to go on yet.');
    expect(empty).toContain('You have not chosen a direction. That is a fine place to stop.');
    expect(empty).toContain('No next step is saved yet.');
    expect(empty).not.toMatch(/undefined|\[object/);
  });
});

describe('readable reflection export (A09, R06, R09)', () => {
  it('includes interview questions with what they came from, chosen directions and provenance labels', () => {
    const text = reflectionMarkdown(richState(), NOW);
    expect(text).toContain('## Questions to ask in an interview');
    expect(text).toContain('- How much say would I have over how I do my work day to day? (You ticked "Being micromanaged" as something that drained you.) [A question to consider]');
    expect(text).toContain('- You chose Quality engineer as a direction to explore.');
    expect(text).toContain('[About the job]');
    expect(text).toContain('[From a result you entered]');
    expect(text).toContain('They are your reported results, not verified records or measurements.');
    expect(text).toContain('- Quality engineer (Manufacturing team): I liked the detective part.');
  });

  it('includes only the results the person chose to use, and none after deletion', () => {
    const excluded = build([step(a.setAssessmentUse, { framework: 'workingGenius', useInAdvice: false }), step(a.setAssessmentUse, { framework: 'myersBriggs', useInAdvice: false })], richState());
    const text = readableExportMarkdown(excluded, NOW);
    expect(text).not.toMatch(/Working Genius|Wonder|Tenacity|INFJ|MBTI/);
    expect(text).toContain('You entered Learner, Ideation, Analytical, Relator and Responsibility as CliftonStrengths themes');
    expect(text).toContain('You entered Investigative and Artistic as O*NET interest areas');
    const none = build((['cliftonStrengths', 'onetInterests'] as const).map((framework) => step(a.deleteAssessment, { framework })), excluded);
    expect(readableExportMarkdown(none, NOW)).not.toMatch(/Results you entered|CliftonStrengths|interest areas/);
  });

  it('leaves hidden advice out and keeps user text as text', () => {
    const state = build([step(a.hideAdvice, { id: 'drained:ticked' }), step(a.setNote, { key: 'general', text: '# not a heading\n<script>alert(1)</script> *bold*' })], richState());
    const text = reflectionMarkdown(state, NOW);
    expect(text).not.toContain('You ticked these as things that drained you');
    expect(text).toContain('- General: \\# not a heading \\<script\\>alert(1)\\</script\\> \\*bold\\*');
  });
});

describe('materials rendering (P15)', () => {
  it('renders every taster\'s supplied materials with no object leaks', () => {
    for (const experiment of content.experiments.filter((e) => e.materials)) {
      const lines = materialsToMarkdown(experiment.materials);
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.join('\n')).not.toMatch(/\[object|undefined/);
    }
    expect(materialsToMarkdown(catalog.experiment('taster_project_coordinator')!.materials)).toContain('- id: D; label: Build the draft page; depends on: B, C');
    const shipping = catalog.experiment('taster_shipping_inventory_clerk')!.materials as { expectedBoxes: number };
    expect(materialsToMarkdown(shipping)).toContain(`Expected boxes: ${shipping.expectedBoxes}`);
  });
});

describe('comparison and next-step options (P11, P13)', () => {
  it('compares two stories on identical headings from real evidence', () => {
    const state = richState();
    const [left, right] = compareStories(state.comparison, state);
    expect(Object.keys(left!)).toEqual(Object.keys(right!));
    expect(left).toMatchObject({ roleTitle: 'Quality engineer', setting: 'Manufacturing team', nextExperiment: { experimentId: 'taster_quality_engineer' }, possibleTension: null });
    expect(left!.possibleAttraction.map((r) => r.text)).toEqual(explainStory(catalog.story('quality_engineer_a')!, state).positives.map((r) => r.text));
    expect(right!.possibleTension!.text).toBe('You said No to "Explaining ideas". This example includes it.');
    expect(compareStories(['retired_story'], state)).toEqual([null]);
  });

  it('offers no made-up shortlist: candidates are only stories the person has met', () => {
    expect(comparisonCandidates(fresh())).toEqual([]);
    expect(comparisonCandidates(build([step(a.markStoryViewed, { storyId: 'it_support_a' })]))).toEqual(['it_support_a']);
    expect(comparisonCandidates(richState())).toEqual(['quality_engineer_a', 'quality_engineer_b', 'customer_support_a', 'customer_support_b']);
  });

  it('every role gets exactly its own taster and the conversation planner', () => {
    for (const role of content.roles) {
      const options = nextStepOptions(role.id);
      expect(options.map((e) => e.id)).toEqual([`taster_${role.id}`, 'worker_conversation']);
      expect(options[0]!.questions).toHaveLength(2);
    }
  });
});
