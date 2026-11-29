import { describe, expect, it } from 'vitest';
import { catalog, content } from '../content';
import { compareStories, comparisonCandidates, nextStepOptions } from '../rules/compare';
import { explainStory } from '../rules/engine';
import { build, fresh, richState, step } from '../testing/helpers';
import * as a from './actions';
import { OUTLOOK_LIMIT, roleOutlook } from '../rules/outlook';
import { composeReflection } from '../rules/reflection';
import { materialsToMarkdown, planMarkdown, readableExportMarkdown, readableExportText, reflectionMarkdown } from './exports';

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
    expect(plan).toContain('Directions you chose: Quality engineer, Customer service representative.');
    expect(plan).toContain('- Possible tension: You said No to "Explaining ideas". This example includes it.');
    expect(plan).toContain('- Still unknown: "Moving around during work" and "Working with clear procedures"');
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
    expect(plan).toContain('- Kind: In-app exercise\n- Status: Tried (self-reported)\n- Date you set: December 5, 2026');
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
    expect(plan).toContain('- Heads-up. You ticked "Cold calling or lots of phone time" as something that drained you. 100% of workers surveyed reported having telephone conversations every day.');
    expect(plan).toContain(content.onet.source.attribution);
    expect(plan).toContain('https://creativecommons.org/licenses/by/4.0/');
    expect(plan).toContain('## Things to check');
    expect(plan).toContain('- Pay: I need to cover rent by June.');
  });

  it('lists the BLS job outlook per role as a published projection, with its source and limit once', () => {
    const outlook = roleOutlook('customer_support')!;
    expect(outlook.sentences[0]).toContain('to fall');
    expect(plan).toContain(`- Job outlook: ${outlook.sentences.join(' ')}`);
    expect(plan).toContain(`Job outlook. ${outlook.sourceLine} ${OUTLOOK_LIMIT} ${content.outlook.source.url}`);
    expect(plan.split(OUTLOOK_LIMIT)).toHaveLength(2);
  });

  it('has no placeholders or leaked internals', () => {
    const everything = readableExportMarkdown(state, NOW);
    expect(everything).not.toMatch(/\bundefined\b|\bnull\b|\[object|\bNaN\b|TODO|lorem ipsum|\{share\}|\{respondents\}|compatib|signal:|schemaVersion/);
    expect(everything).toContain('# Your personal reflection');
    expect(everything).toContain('# Your Career Clarity plan');
    expect(everything.match(/## Sources/g)).toHaveLength(1);
    expect(everything).toContain(`Content version ${content.contentVersion}; data format version 1.`);
  });

  it('an empty profile exports honestly', () => {
    const empty = readableExportMarkdown(fresh(), NOW);
    expect(empty).toContain('There is not enough to go on yet.');
    expect(empty).toContain('You have not chosen a direction.');
    expect(empty).toContain('No next step is saved yet.');
    expect(empty).not.toMatch(/undefined|\[object/);
  });
});

describe('readable reflection export (A09, R06, R09)', () => {
  it('includes interview questions with what they came from, chosen directions and provenance labels', () => {
    const text = reflectionMarkdown(richState(), NOW);
    expect(text).toContain('## Questions to ask in an interview');
    expect(text).toContain('- How much say would I have over how I do my work day to day? (You ticked "Being micromanaged" as something that drained you.) [A question to consider]');
    expect(text).toContain('- You chose quality engineer as a direction to explore.');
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
    expect(text).toContain('You entered Investigative and Artistic as O\\*NET interest areas'); // Markdown: the asterisk is escaped so it stays an asterisk
    expect(readableExportText(excluded, NOW)).toContain('You entered Investigative and Artistic as O*NET interest areas');
    const none = build((['cliftonStrengths', 'onetInterests'] as const).map((framework) => step(a.deleteAssessment, { framework })), excluded);
    expect(readableExportMarkdown(none, NOW)).not.toMatch(/Results you entered|CliftonStrengths|interest areas/);
  });

  it('leaves hidden advice out and keeps user text as text', () => {
    const ticked = composeReflection(richState()).items.find((i) => i.id.startsWith('drained:ticked:'))!;
    const state = build([step(a.hideAdvice, { id: ticked.id }), step(a.setNote, { key: 'general', text: '# not a heading\n<script>alert(1)</script> *bold*' })], richState());
    const text = reflectionMarkdown(state, NOW);
    expect(text).not.toContain('You ticked these as things that drained you');
    expect(text).toContain('- General: \\# not a heading \\<script\\>alert(1)\\</script\\> \\*bold\\*');
  });

  it('text typed into a result, a dislike, a thing to check or the faith note cannot start a line, a heading or a section', () => {
    const hostile = 'First line\n# heading\n## Sources\n- [x] *item* <b>';
    const state = build(
      [
        step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], resonance: 'partly', note: hostile, useInAdvice: true } }),
        step(a.saveAssessment, { framework: 'myersBriggs', input: { originalEntry: 'INFJ', note: hostile, useInAdvice: true } }),
        step(a.addOwnDislike, { text: '## Sources' }),
        step(a.setPracticalNote, { field: 'location', text: hostile }),
        step(a.setFaithNote, { text: hostile }),
        step(a.setNote, { key: 'general', text: hostile }),
        step(a.saveExperiment, { description: hostile, roleId: 'bookkeeping' }),
      ],
      richState(),
    );
    expect(composeReflection(state).items.filter((i) => i.text.includes('## Sources')).length).toBeGreaterThanOrEqual(5);
    const escaped = 'First line \\# heading \\#\\# Sources - \\[x\\] \\*item\\* \\<b\\>';
    for (const text of [reflectionMarkdown(state, NOW), readableExportMarkdown(state, NOW)]) {
      expect(text).toContain(`- You said this result partly resonates. In your words: "${escaped}" [In your words]`);
      expect(text).toContain(`- Your note: "${escaped}" [From a result you entered]`);
      expect(text).toContain('- In your own words: "\\#\\# Sources" [From what you said]');
      expect(text).toContain(`- About location, you wrote: "${escaped}". This app has not checked it, so check it yourself. [From what you said]`);
      expect(text).toContain(`- You wrote: "${escaped}" [From what you said]`);
      expect(text).toContain(`- General: ${escaped}`);
      // the only headings are the app's own, and the user's words never begin a line
      const headings = text.split('\n').filter((line) => /^#{1,6} /.test(line));
      expect(headings.filter((line) => line === '## Sources')).toHaveLength(1);
      expect(headings.some((line) => /heading/.test(line))).toBe(false);
      expect(text.split('\n').some((line) => /^(# heading|- \[x\])/.test(line))).toBe(false);
    }
    // the combined document keeps both halves whole
    const everything = readableExportMarkdown(state, NOW);
    for (const part of ['## Your notes', '# Your Career Clarity plan', '## Next steps', `- Your plan, in your words: ${escaped}`, '## Things to check']) expect(everything, part).toContain(part);
    expect(everything.indexOf('## Your notes')).toBeLessThan(everything.indexOf('# Your Career Clarity plan'));
    expect(everything.indexOf('# Your Career Clarity plan')).toBeLessThan(everything.lastIndexOf('## Sources'));
    expect(everything.endsWith(planMarkdown(state, NOW).slice(planMarkdown(state, NOW).indexOf('## Sources')))).toBe(true);

    // plain text: one line each, nothing escaped, and the two section titles appear once
    const plainText = readableExportText(state, NOW);
    const flat = 'First line # heading ## Sources - [x] *item* <b>';
    expect(plainText).toContain(`- Your note: "${flat}"`);
    expect(plainText).toContain(`- General: ${flat}`);
    expect(plainText.split('\n').filter((line) => line === 'SOURCES')).toHaveLength(1);
    expect(plainText.split('\n').some((line) => /^(# heading|## Sources|- \[x\])/.test(line))).toBe(false);
  });
});

describe('the overview and the plain-text file (OPTIONAL_ASSESSMENTS section 5, D04)', () => {
  const state = worked();
  const reflection = composeReflection(state);

  it('puts the overview first in both renderings, before the itemised sections', () => {
    const paragraphs = reflection.overview.split('\n\n');
    expect(paragraphs.length).toBeGreaterThan(1);
    const text = readableExportText(state, NOW);
    expect(text.indexOf('IN SHORT')).toBeGreaterThan(0);
    expect(text.indexOf('IN SHORT')).toBeLessThan(text.indexOf('WHAT YOU ACTUALLY REACTED TO'));
    for (const paragraph of paragraphs) expect(text).toContain(`\n${paragraph}\n`);
    const markdown = reflectionMarkdown(state, NOW);
    expect(markdown.indexOf('## In short')).toBeLessThan(markdown.indexOf('## What you actually reacted to'));
    expect(markdown).toContain(`## In short\n\n${paragraphs[0]!.replace(/\*/g, '\\*')}`);
    // hidden items leave the overview in the file as they do on the page
    const first = reflection.items[0]!;
    expect(readableExportText(build([step(a.hideAdvice, { id: first.id })], state), NOW)).not.toContain(first.text);
  });

  it('the text file has no Markdown syntax: plain headings, hyphen lists, and where each section comes from said once', () => {
    const text = readableExportText(state, NOW);
    const lines = text.split('\n');
    expect(lines[0]).toBe('YOUR PERSONAL REFLECTION');
    expect(lines.filter((line) => /^#|^\s*[*+] |^---+$|^===+$|^>|^```/.test(line))).toEqual([]);
    expect(text).not.toMatch(/\*\*|__|\]\(|\\[#*_<>[\]]/);
    expect(text).not.toMatch(/\[(From what you said|From a result you entered|In your words|About the job|A question to consider|A note from Career Clarity)\]/);
    for (const heading of ['WHAT DRAINED YOU', 'QUESTIONS TO ASK IN AN INTERVIEW', 'DIRECTIONS TO EXPLORE', 'ONE NEXT STEP', 'YOUR CAREER CLARITY PLAN', 'DIRECTIONS AND EXAMPLES', 'NEXT STEPS', 'THINGS TO CHECK', 'SOURCES']) {
      expect(lines.filter((line) => line === heading), heading).toHaveLength(1);
    }
    expect(text).toContain('DIRECTIONS TO EXPLORE\n\nWhere these come from: what you said; about the job.\n\n- You chose quality engineer as a direction to explore.');
    expect(text).toContain('QUESTIONS TO ASK IN AN INTERVIEW\n\nEach question comes from something you said.\n\nWhere these come from: a question to consider.\n\n- How much say would I have over how I do my work day to day? (You ticked "Being micromanaged" as something that drained you.)\n');
    expect(text.match(/Where these come from: /g)).toHaveLength(reflection.sections.length);
    // the same facts as the Markdown file
    const markdown = readableExportMarkdown(state, NOW);
    for (const fact of ['Quality engineer (Manufacturing team): I liked the detective part.', 'Your answer: Loose caps on line B', '- Kind: In-app exercise', '100% of workers surveyed reported having telephone conversations every day.', content.onet.source.attribution, `Content version ${content.contentVersion}; data format version 1.`]) {
      expect(text, fact).toContain(fact);
      expect(markdown, fact).toContain(fact);
    }
    expect(text).not.toMatch(/\bundefined\b|\bnull\b|\[object|\bNaN\b|\{share\}|\{respondents\}|compatib|signal:|schemaVersion/);
  });

  it('one chosen direction is worded in the singular', () => {
    const one = build([step(a.addDirection, { roleId: 'bookkeeping' })]);
    expect(planMarkdown(one, NOW)).toContain('Direction you chose: Bookkeeping and accounting clerk.');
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

describe('dates and examples in the readable export', () => {
  it('dates the export by the local calendar, says the header once and keeps the compared example', () => {
    const zone = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    try {
      // 8 pm on November 28 in Chicago is already the 29th in UTC.
      const second = content.stories.filter((s) => s.roleId === 'quality_engineer')[1]!;
      const state = { ...fresh(), comparison: [second.id, 'graphic_designer_a'] };
      const text = readableExportText(state, '2026-11-29T02:00:00.000Z');
      expect(text).toContain('Exported November 28, 2026 from Career Clarity');
      expect(text.match(/Exported /g)).toHaveLength(1);
      expect(text).toContain(`Example: ${second.setting}.`);
    } finally {
      process.env.TZ = zone;
    }
  });
});
