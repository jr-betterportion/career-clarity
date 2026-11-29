// "Your personal reflection": the template composition layer of docs/OPTIONAL_ASSESSMENTS.md sections 4-6 plus the
// revision 4 sections. Pure and inspectable: every item is built from something the person did or entered, and says so.
// No model API. Nothing here feeds back into the engine.
import { joinList, longDate, lowerFirst, quoted, roleInSentence } from './text';
import { catalog, type ContentIndex } from '../content';
import type { AppState, FrameworkId } from '../state/schema';
import { assessmentConfig, cliftonLabel, describeAssessment, interestLabel, WG_GROUPS, workingGeniusLabel } from './assessments';
import { activePriorities, bestVariantPerRole, explainStory, rankStories, summarizeInsights, type Evidence, type Insight, type InsightEntry } from './engine';
import { roleTaskMixNotes, worthALook } from './taskmix';
import { interviewQuestions, reactionTargetName } from './workplace';

export const ADVICE_SECTIONS = [
  'your_actual_reactions',
  'what_drained_you',
  'optional_framework_context',
  'agreements_and_tensions',
  'work_conditions_to_test',
  'interview_questions',
  'directions_to_explore',
  'one_next_step',
  'faith_prompt',
] as const;
export type AdviceSection = (typeof ADVICE_SECTIONS)[number];

export const SECTION_TITLES: Record<AdviceSection, string> = {
  your_actual_reactions: 'What you actually reacted to',
  what_drained_you: 'What drained you',
  optional_framework_context: 'Results you entered',
  agreements_and_tensions: 'Where the picture is clear or mixed',
  work_conditions_to_test: 'Conditions worth testing',
  interview_questions: 'Questions to ask in an interview',
  directions_to_explore: 'Directions to explore',
  one_next_step: 'One next step',
  faith_prompt: 'An optional reflection',
};

/**
 * The five provenance kinds of OPTIONAL_ASSESSMENTS section 6, plus `app_note` for the app's own plain statements
 * and suggestions (nothing to go on yet, the suggested next step): they are not questions and not the person's words.
 */
export type ProvenanceKind = 'direct_reaction' | 'user_reported_framework' | 'user_endorsed_interpretation' | 'occupational_information' | 'editorial_reflection_prompt' | 'app_note';

export const PROVENANCE_LABELS: Record<ProvenanceKind, string> = {
  direct_reaction: 'From what you said',
  user_reported_framework: 'From a result you entered',
  user_endorsed_interpretation: 'In your words',
  occupational_information: 'About the job',
  editorial_reflection_prompt: 'A question to consider',
  app_note: 'A note from Career Clarity',
};

export interface AdviceItem {
  /**
   * Stable across recomputation for the same underlying input, so it can be hidden. Items that gather several
   * answers or quote text the person can edit end in a short hash of their text: when the statement changes it
   * is a new item and shows again; with the same content the id is the same.
   */
  id: string;
  section: AdviceSection;
  kind: ProvenanceKind;
  /**
   * What the item rests on: `signal:<id>`, `dislike:<id>`, `own_dislike:<id>`, `workplace:<id>`,
   * `assessment:<framework>[:<value>]`, `role:<id>`, `story:<id>`, `source:<id>`, `experiment:<record id>`,
   * `onet:<code>:<element>`, `note:<key>`.
   */
  sourceIds: string[];
  text: string;
  /** Plain-language "because you said..." line, where the text itself is a question. */
  basis?: string;
  roleId?: string;
  storyId?: string;
  experimentId?: string;
  /** True for the faith prompt: offered once, never assumed. */
  optional?: boolean;
  /** The person hid this item. Hiding never deletes the answer or result behind it. */
  hidden: boolean;
}

export interface Reflection {
  items: AdviceItem[];
  /** Sections that have at least one item, in order. */
  sections: { id: AdviceSection; title: string; items: AdviceItem[] }[];
  /** Titles of the sections with nothing to say, to list once as "Still unknown". Never includes results the person did not bring. */
  stillUnknown: string[];
  /** A short read-through built only from visible items. Shorter when there is less evidence; never padded. */
  overview: string;
  overviewWordCount: number;
  /** True when there is no usable reaction, dislike or people reaction to build on. */
  sparse: boolean;
  /** One quiet line on what this page is. */
  purposeNote: string;
  inputRevision: number;
  configVersion: string;
  contentVersion: string;
}

export const EXPERIMENT_STATUS_LABELS = {
  planned: 'Planned, not started',
  in_progress: 'Started, not finished',
  tried: 'Tried (self-reported)',
  completed: 'Completed (self-reported)',
  stopped: 'Stopped (self-reported)',
} as const;

export const EXPERIMENT_MODE_LABELS = {
  in_app: 'In-app exercise',
  independent: 'Activity done on your own (self-reported)',
  conversation: 'Conversation (self-reported; this app did not book or send anything)',
} as const;

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const quoteEach = (labels: string[]) => labels.map(quoted);
/** At most `max` items, then "N more". */
const capped = (items: string[], max: number) => (items.length > max ? [...items.slice(0, max), `${items.length - max} more`] : items);
const sig = (ids: string[]) => ids.map((id) => `signal:${id}`);
/** Short and stable (djb2). Only tells one wording of an item from another; nothing reads it back. */
const hash = (text: string) => [...text].reduce((h, c) => ((h * 33) ^ c.codePointAt(0)!) >>> 0, 5381).toString(36);

const entryOf = (insight: Insight, ...evidence: Evidence[]) => insight.entries.find((e) => evidence.includes(e.evidence));
/** Quotes the words the person saw when they answered. With nothing left to quote, names the kind of work unquoted. */
const named = (insight: Insight, entry: InsightEntry | undefined) => (entry?.shown ? `"${entry.shown}"` : lowerFirst(insight.label));
/** "You said Yes to "<what they saw>" in the Registered nurse example (Hospital unit)." */
const spoken = (insight: Insight, entry: InsightEntry) => entry.text.replace(/^You said (Yes|No|Not sure|Skipped)/, (said) => `${said} to ${named(insight, entry)}`);

type Draft = Omit<AdviceItem, 'hidden'>;

interface FrameworkCandidate extends Draft {
  /** 0 = a reported label and a reaction differ, 1 = they connect, 2 = a question with no reaction behind it. */
  rank: 0 | 1 | 2;
  framework: FrameworkId;
  position: number;
}

export function composeReflection(state: AppState, index: ContentIndex = catalog): Reflection {
  const drafts: Draft[] = [];
  const push = (draft: Draft) => drafts.push(draft);
  // `idText` keeps an id, and so a hidden item, the same when only the item's punctuation changes.
  const pushKeyed = (slot: string, draft: Omit<Draft, 'id'>, idText = draft.text) => push({ id: `${slot}:${hash(idText)}`, ...draft });
  const insights = summarizeInsights(state, index);
  const priorities = activePriorities(state.signals, state.priorities);
  const ticked = (state.dislikes?.ticked ?? []).flatMap((id) => index.dislike(id) ?? []);
  const reactions = Object.entries(state.workplaceReactions ?? {}).flatMap(([id, reaction]) => {
    const target = index.reactionTarget(id);
    return target ? [{ id, reaction, name: reactionTargetName(target, index) }] : [];
  });
  // Stated literally, by what the person saw. A theme label would turn "energizing" on a hard moment into its opposite.
  const peopleSentence = (found: typeof reactions, answer: string, max: number) =>
    found.length === 1 ? `You said ${found[0]!.name} would be ${answer}.` : `You said these would be ${answer}: ${joinList(capped(found.map((r) => r.name), max))}.`;
  const byPriority = (a: Insight, b: Insight) => {
    const rank = (i: Insight) => (priorities.indexOf(i.featureId) + 1 || 99);
    return rank(a) - rank(b);
  };

  // 1. What you actually reacted to
  const wanted = [...insights.wanted].sort(byPriority);
  for (const insight of wanted.slice(0, 3)) {
    const position = priorities.indexOf(insight.featureId);
    const entry = entryOf(insight, 'positive')!;
    push({
      id: `reaction:yes:${insight.featureId}`,
      section: 'your_actual_reactions',
      kind: 'direct_reaction',
      sourceIds: sig(insight.signalIds),
      text: `${spoken(insight, entry)}${position >= 0 ? ` You put ${entry.storyId === null ? 'it' : lowerFirst(insight.label)} ${['first', 'second', 'third'][position]} among what matters to you.` : ''}`,
    });
  }
  if (wanted.length > 3) {
    const rest = wanted.slice(3);
    pushKeyed('reaction:yes:more', { section: 'your_actual_reactions', kind: 'direct_reaction', sourceIds: sig(rest.flatMap((i) => i.signalIds)), text: `You also said Yes to ${joinList(rest.map((i) => named(i, entryOf(i, 'positive'))))}.` });
  }
  const energizing = reactions.filter((r) => r.reaction.answer === 'energizing');
  if (energizing.length) {
    pushKeyed('reaction:energizing', { section: 'your_actual_reactions', kind: 'direct_reaction', sourceIds: energizing.map((r) => `workplace:${r.id}`), text: peopleSentence(energizing, 'energizing', 4) });
  }
  for (const insight of insights.questions.slice(0, 2)) {
    push({
      id: `reaction:question:${insight.featureId}`,
      section: 'your_actual_reactions',
      kind: 'direct_reaction',
      sourceIds: sig(insight.signalIds),
      text: `${spoken(insight, entryOf(insight, 'question')!)} That is a question to test, not a dislike of the work.`,
    });
  }
  if (insights.unknown.length) {
    pushKeyed('reaction:unclear', {
      section: 'your_actual_reactions',
      kind: 'direct_reaction',
      sourceIds: sig(insights.unknown.flatMap((i) => i.signalIds)),
      text: `Still unclear: ${joinList(capped(insights.unknown.map((i) => named(i, i.entries[0])), 4))}.`,
    });
  }
  const sparse = !insights.hasUsableEvidence && ticked.length === 0 && !(state.dislikes?.own.length) && reactions.length === 0;
  if (!insights.hasPositiveEvidence && energizing.length === 0) {
    pushKeyed('reaction:none', {
      section: 'your_actual_reactions',
      kind: 'app_note',
      sourceIds: [],
      text: sparse
        ? 'There is not enough to go on yet. Read one example and say what you think; one specific reaction is enough to start.'
        : 'You have not said Yes to anything yet.',
    });
  }

  // 2. What drained you
  if (ticked.length) {
    pushKeyed('drained:ticked', {
      section: 'what_drained_you',
      kind: 'direct_reaction',
      sourceIds: ticked.map((d) => `dislike:${d.id}`),
      text:
        ticked.length === 1
          ? `You ticked "${ticked[0]!.label}" as something that drained you in past work.`
          : `You ticked these as things that drained you in past work: ${joinList(capped(quoteEach(ticked.map((d) => d.label)), 8))}.`,
    });
  }
  for (const own of (state.dislikes?.own ?? []).slice(0, 5)) {
    pushKeyed(`drained:own:${own.id}`, { section: 'what_drained_you', kind: 'direct_reaction', sourceIds: [`own_dislike:${own.id}`], text: `In your own words: ${quoted(own.text)}` });
  }
  const draining = reactions.filter((r) => r.reaction.answer === 'draining');
  if (draining.length) {
    pushKeyed('drained:people', { section: 'what_drained_you', kind: 'direct_reaction', sourceIds: draining.map((r) => `workplace:${r.id}`), text: peopleSentence(draining, 'draining', 5) });
  }
  const activityConcerns = insights.concerns.filter((i) => i.type === 'activity').sort(byPriority);
  if (activityConcerns.length) {
    pushKeyed('drained:no', {
      section: 'what_drained_you',
      kind: 'direct_reaction',
      sourceIds: sig(activityConcerns.flatMap((i) => i.signalIds)),
      text: `You said No to ${joinList(capped(activityConcerns.map((i) => named(i, entryOf(i, 'negative'))), 4))}. That is about interest in ${activityConcerns.length > 1 ? 'those tasks' : 'that task'} as described, not about ability.`,
    });
  }

  // 3 and 4. Results the person entered, and where they meet their reactions
  const status = new Map([...insights.wanted, ...insights.mixed].map((i) => [i.featureId, { insight: i, positive: true }]));
  for (const insight of insights.concerns) status.set(insight.featureId, { insight, positive: false });
  const evidenceFor = (featureIds: string[]) => {
    const found = featureIds.flatMap((id) => status.get(id) ?? []);
    return { positive: found.find((f) => f.positive)?.insight, negative: found.find((f) => !f.positive)?.insight };
  };
  const context = state.assessmentContext;
  const candidates: FrameworkCandidate[] = [];
  const labelCandidate = (
    framework: FrameworkId,
    position: number,
    value: string,
    entered: string,
    option: { reflectionFeatureIds: string[]; question: string } | undefined,
    // Names the result in a bare question, so it never repeats the "You entered ..." listing beside it.
    about: string,
    isFrustration = false,
  ) => {
    if (!option) return;
    const { positive, negative } = evidenceFor(option.reflectionFeatureIds);
    const source = `assessment:${framework}:${value}`;
    const base = { framework, position, kind: 'editorial_reflection_prompt' as const };
    const differs = isFrustration ? positive : !positive && negative;
    const connects = isFrustration ? !positive && negative : positive;
    const yes = (insight: Insight) => named(insight, entryOf(insight, 'positive'));
    const no = (insight: Insight) => named(insight, entryOf(insight, 'negative'));
    if (differs) {
      candidates.push({
        ...base,
        rank: 0,
        id: `framework:${framework}:${value}:differs`,
        section: 'agreements_and_tensions',
        sourceIds: [source, ...sig(differs.signalIds)],
        text: isFrustration
          ? `You said Yes to ${yes(differs)}, even though ${lowerFirst(entered)}. Both can stand. The kind of task, the level of ownership or the working conditions may matter more to you than the label suggests. A question to test: ${option.question}`
          : `${entered}, and you said No to ${no(differs)}. Both can stand. Your reaction may depend on the task or the setting more than the label suggests. A question to test: ${option.question}`,
      });
    } else if (connects) {
      candidates.push({
        ...base,
        rank: 1,
        id: `framework:${framework}:${value}:connects`,
        section: 'agreements_and_tensions',
        sourceIds: [source, ...sig(connects.signalIds)],
        text: isFrustration
          ? `${entered}, and you said No to ${no(connects)}. That language may be one way to describe the same reaction; it describes a preference, not ability. A question to test: ${option.question}`
          : `${entered}, and you said Yes to ${yes(connects)}. That may be a useful way to name what you enjoyed: a possibility to test, not confirmation. ${option.question}`,
      });
    } else {
      candidates.push({ ...base, rank: 2, id: `framework:${framework}:${value}:question`, section: 'optional_framework_context', sourceIds: [source], text: `A question to consider about ${about}: ${option.question}` });
    }
  };

  const listing = <F extends FrameworkId>(framework: F) => {
    const record = context?.[framework];
    if (!record || !record.useInAdvice) return null;
    const rejected = record.resonance === 'does_not_resonate';
    const partly = record.resonance === 'not_sure' ? ' You said you are not sure whether it resonates.' : '';
    push({
      id: `framework:${framework}:entered`,
      section: 'optional_framework_context',
      kind: 'user_reported_framework',
      sourceIds: [`assessment:${framework}`],
      text: `${describeAssessment(framework, record as never)}${rejected ? ' You said this result does not resonate with you, so it is not used any further here.' : partly}`,
    });
    if (record.note) {
      const endorsed = record.resonance === 'resonates' || record.resonance === 'partly';
      push({
        id: `framework:${framework}:note`,
        section: 'optional_framework_context',
        kind: endorsed ? 'user_endorsed_interpretation' : 'user_reported_framework',
        sourceIds: [`assessment:${framework}`],
        text: `${endorsed ? `You said this result ${record.resonance === 'partly' ? 'partly resonates' : 'resonates'}. In your words` : 'Your note'}: ${quoted(record.note)}`,
      });
    }
    return rejected ? null : record;
  };

  const wg = listing('workingGenius');
  if (wg) {
    const types = assessmentConfig.frameworks.workingGenius.types;
    let position = 0;
    for (const group of WG_GROUPS) {
      for (const id of wg[group]) {
        const kind = { geniuses: 'Genius', competencies: 'Competency', frustrations: 'Frustration' }[group];
        const label = workingGeniusLabel(id);
        labelCandidate('workingGenius', position++, `${group}:${id}`, `You entered ${label} as a reported Working ${kind}`, types.find((t) => t.id === id), `${label}, a reported Working ${kind}`, group === 'frustrations');
      }
    }
  }
  const mb = listing('myersBriggs');
  if (mb) {
    const config = assessmentConfig.frameworks.myersBriggs;
    const entered = `You entered ${mb.typeCode} as ${mb.sourceChoice === 'official_mbti' ? 'a reported Myers-Briggs type' : 'an MBTI-style type'}`;
    const axis = config.axes.map((a) => ({ axis: a, found: evidenceFor(a.reflectionFeatureIds) })).find((a) => a.found.positive || a.found.negative);
    if (axis) {
      const insight = (axis.found.positive ?? axis.found.negative)!;
      candidates.push({
        rank: 1,
        framework: 'myersBriggs',
        position: 0,
        id: `framework:myersBriggs:${axis.axis.id}:connects`,
        section: 'agreements_and_tensions',
        kind: 'editorial_reflection_prompt',
        sourceIds: ['assessment:myersBriggs', ...sig(insight.signalIds)],
        text: `${entered}. Separately, you said ${axis.found.positive ? 'Yes' : 'No'} to ${named(insight, entryOf(insight, axis.found.positive ? 'positive' : 'negative'))}. Your own reaction is the firmer clue; the type is a prompt. A question to test: ${axis.axis.question}`,
      });
    } else {
      const letter = mb.typeCode[0]!;
      candidates.push({ rank: 2, framework: 'myersBriggs', position: 0, id: `framework:myersBriggs:${letter}:question`, section: 'optional_framework_context', kind: 'editorial_reflection_prompt', sourceIds: ['assessment:myersBriggs'], text: `A question to consider about ${mb.typeCode}, ${mb.sourceChoice === 'official_mbti' ? 'the Myers-Briggs type you reported' : 'the MBTI-style type you entered'}: ${config.letterQuestions[letter] ?? config.axes[0]!.question}` });
    }
  }
  const clifton = listing('cliftonStrengths');
  clifton?.themes.forEach((id, position) =>
    labelCandidate('cliftonStrengths', position, id, `You entered ${cliftonLabel(id)} as a CliftonStrengths theme`, assessmentConfig.frameworks.cliftonStrengths.themes.find((t) => t.id === id), `${cliftonLabel(id)}, a CliftonStrengths theme you entered`),
  );
  const interests = listing('onetInterests');
  interests?.areas.forEach((id, position) =>
    labelCandidate('onetInterests', position, id, `You entered ${interestLabel(id)} as an O*NET interest area`, assessmentConfig.frameworks.onetInterests.areas.find((a) => a.id === id), `${interestLabel(id)}, an O*NET interest area you entered`),
  );

  const frameworkOrder: FrameworkId[] = ['workingGenius', 'cliftonStrengths', 'onetInterests', 'myersBriggs'];
  candidates.sort((a, b) => a.rank - b.rank || a.position - b.position || frameworkOrder.indexOf(a.framework) - frameworkOrder.indexOf(b.framework));
  const { maximumFrameworkReflections, maximumHighlightedCliftonThemes } = assessmentConfig.adviceContract;
  let cliftonUsed = 0;
  let used = 0;
  for (const { rank: _rank, framework, position: _position, ...draft } of candidates) {
    if (used >= maximumFrameworkReflections) break;
    if (framework === 'cliftonStrengths' && cliftonUsed++ >= maximumHighlightedCliftonThemes) continue;
    push(draft);
    used++;
  }

  for (const insight of insights.mixed.slice(0, 2)) {
    push({
      id: `mixed:${insight.featureId}`,
      section: 'agreements_and_tensions',
      kind: 'direct_reaction',
      sourceIds: sig(insight.signalIds),
      text: `Your reaction to ${lowerFirst(insight.label)} may depend on where it happens. ${insight.entries.filter((e) => e.evidence === 'positive' || e.evidence === 'negative').slice(0, 2).map((e) => spoken(insight, e)).join(' ')} The setting may matter more than the activity itself.`,
    });
  }

  // 5. Conditions worth testing
  for (const insight of insights.wanted.filter((i) => i.type === 'context').slice(0, 2)) {
    push({ id: `condition:yes:${insight.featureId}`, section: 'work_conditions_to_test', kind: 'direct_reaction', sourceIds: sig(insight.signalIds), text: `You said Yes to ${named(insight, entryOf(insight, 'positive'))}. A question to test with someone doing the work: how much of an ordinary week is really like that?` });
  }
  for (const insight of insights.concerns.filter((i) => i.type === 'context').slice(0, 2)) {
    push({ id: `condition:no:${insight.featureId}`, section: 'work_conditions_to_test', kind: 'direct_reaction', sourceIds: sig(insight.signalIds), text: `You said No to ${named(insight, entryOf(insight, 'negative'))}. Ask how much of an ordinary week involves it before you rule a direction in or out.` });
  }
  const noted = ticked.filter((d) => !d.onet && !d.themeId);
  if (noted.length) {
    pushKeyed('condition:noted', { section: 'work_conditions_to_test', kind: 'direct_reaction', sourceIds: noted.map((d) => `dislike:${d.id}`), text: `You ticked ${joinList(quoteEach(noted.map((d) => d.label)))}. There is no published figure for ${noted.length > 1 ? 'these' : 'this'} here, so ask about ${noted.length > 1 ? 'them' : 'it'} for any role you look at.` });
  }
  const practical = { location: 'location', pay: 'pay', training: 'training', schedule: 'schedule' } as const;
  for (const field of Object.keys(practical) as (keyof typeof practical)[]) {
    const note = state.practicalNotes[field]?.trim();
    if (note) {
      const wrote = (words: string) => `About ${practical[field]}, you wrote: ${words}. This app has not checked it, so check it yourself.`;
      pushKeyed(`condition:practical:${field}`, { section: 'work_conditions_to_test', kind: 'direct_reaction', sourceIds: [`note:practical:${field}`], text: wrote(quoted(note)) }, wrote(`"${note}"`));
    }
  }

  // 6. Questions to ask in an interview
  for (const question of interviewQuestions(state, index)) {
    push({ id: `interview:${question.themeId}`, section: 'interview_questions', kind: 'editorial_reflection_prompt', sourceIds: question.sources.map((s) => s.sourceId), text: question.question, basis: question.sources.map((s) => s.text).join(' ') });
  }

  // 7. Directions to explore
  const ranked = bestVariantPerRole(rankStories(state, index));
  const tickedIds = ticked.map((d) => d.id);
  const directions = (state.directions ?? []).flatMap((id) => index.role(id) ?? []);
  for (const role of directions) {
    const story = ranked.find((r) => r.story.roleId === role.id)!.story;
    const explanation = explainStory(story, state, index);
    const example = `${roleInSentence(role.title)} example (${lowerFirst(story.setting)})`;
    // The first "this example" names it, so the line still makes sense when the item listing the tasks is not shown.
    const said = [...explanation.positives.map((r) => r.text), ...(explanation.tension ? [explanation.tension.text] : [])]
      .join(' ')
      .replace(/This example|in this example/, (found) => (found.startsWith('T') ? `The ${example}` : `in the ${example}`));
    push({
      id: `direction:${role.id}`,
      section: 'directions_to_explore',
      kind: 'direct_reaction',
      sourceIds: [`role:${role.id}`, ...sig([...explanation.positives.map((r) => r.signalId), ...(explanation.tension ? [explanation.tension.signalId] : [])])],
      roleId: role.id,
      storyId: story.id,
      text: `You chose ${roleInSentence(role.title)} as a direction to explore.${said ? ` ${said}` : ''}${explanation.unknowns[0] ? ` ${explanation.unknowns[0].text}` : ''}`,
    });
    push({
      id: `direction:${role.id}:tasks`,
      section: 'directions_to_explore',
      kind: 'occupational_information',
      sourceIds: [`story:${story.id}`, ...role.sourceIds.map((s) => `source:${s}`)],
      roleId: role.id,
      storyId: story.id,
      text: `In the ${example} you would: ${joinList(story.activities.map((a) => lowerFirst(a.label)))}. It is an illustrative example drawing on O*NET ${role.occupationCode}; a real job can differ.`,
    });
    const headsUp = roleTaskMixNotes(role.id, tickedIds, index).headsUps[0];
    if (headsUp) {
      const dislike = index.dislike(headsUp.dislikeId)!;
      push({ id: `direction:${role.id}:heads_up:${headsUp.dislikeId}`, section: 'directions_to_explore', kind: 'occupational_information', sourceIds: [`dislike:${headsUp.dislikeId}`, `onet:${role.occupationCode}:${dislike.onet!.elementId}`], roleId: role.id, text: `Heads-up for ${roleInSentence(role.title)}. ${headsUp.said} ${headsUp.fact}` });
    }
  }
  const comparison = state.comparison.flatMap((id) => index.story(id) ?? []);
  if (comparison.length === 2) {
    pushKeyed('direction:comparison', { section: 'directions_to_explore', kind: 'direct_reaction', sourceIds: comparison.map((s) => `story:${s.id}`), text: `You chose to compare ${joinList(comparison.map((s) => `${roleInSentence(index.role(s.roleId)?.title ?? s.roleId)} (${lowerFirst(s.setting)})`))}.` });
  }
  const suggestions = worthALook(state, index);
  const chosen = new Set(directions.map((r) => r.id));
  for (const item of suggestions.items.filter((i) => !chosen.has(i.roleId)).slice(0, directions.length ? 2 : 3)) {
    const role = index.role(item.roleId)!;
    const story = index.story(item.storyId)!;
    // A No or an open question about the example is said beside the suggestion, never dropped.
    const tension = explainStory(story, state, index).tension;
    push({
      id: `worth_a_look:${item.roleId}`,
      section: 'directions_to_explore',
      kind: 'direct_reaction',
      sourceIds: [`role:${item.roleId}`, `story:${item.storyId}`, ...item.reasons.map((r) => (r.kind === 'reaction' ? `signal:${r.signalId}` : `dislike:${r.dislikeId}`)), ...(tension ? [`signal:${tension.signalId}`] : [])],
      roleId: item.roleId,
      storyId: item.storyId,
      text: `Worth a look: ${role.title} (${lowerFirst(story.setting)}). ${[...item.reasons.slice(0, 2).map((r) => r.text), ...(tension ? [tension.text] : [])].join(' ')}`,
    });
  }
  if (!directions.length && suggestions.notEnoughYet) {
    push({ id: 'direction:none', section: 'directions_to_explore', kind: 'app_note', sourceIds: [], text: 'No direction stands out yet, and finishing unsure is a real result. Two or three examples from different kinds of work would give you something to compare.' });
  }

  // 8. One next step
  const records = [...state.experiments].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const active = records.find((r) => r.status === 'planned' || r.status === 'in_progress');
  const targetRoleId = directions[0]?.id ?? suggestions.items[0]?.roleId;
  const taster = targetRoleId ? index.tasterForRole(targetRoleId) : undefined;
  if (active) {
    const experiment = index.experiment(active.experimentId);
    const role = active.roleId ? index.role(active.roleId) : undefined;
    const title = experiment?.title ?? active.description ?? 'a step you described';
    push({
      id: `next:record:${active.id}`,
      section: 'one_next_step',
      kind: 'direct_reaction',
      sourceIds: [`experiment:${active.id}`],
      experimentId: active.experimentId,
      ...(role ? { roleId: role.id } : {}),
      text: `Your saved next step: ${quoted(title)}${role ? ` for ${roleInSentence(role.title)}` : ''}. Status: ${EXPERIMENT_STATUS_LABELS[active.status].toLowerCase()}.${active.date ? ` You set the date ${longDate(active.date)}.` : ''} Afterwards, note one thing you would want more of and one thing you would want less of.`,
    });
  } else if (taster && targetRoleId) {
    const role = index.role(targetRoleId)!;
    push({
      id: `next:taster:${taster.id}`,
      section: 'one_next_step',
      kind: 'app_note',
      sourceIds: [`role:${role.id}`, `experiment:${taster.id}`],
      roleId: role.id,
      experimentId: taster.id,
      text: `One small step: try "${taster.title}", about ${taster.minutes} minutes, made for the ${roleInSentence(role.title)} role.${taster.practice ? ` In it you would ${taster.practice}, in a small way.` : ''} A short written exercise cannot show a whole job, so a conversation with someone doing the work is worth planning too.`,
    });
  } else {
    const planner = index.conversationPlanner();
    push({
      id: 'next:uncertain',
      section: 'one_next_step',
      kind: 'app_note',
      sourceIds: [`experiment:${planner.id}`],
      experimentId: planner.id,
      text: `One small step: read an example from a kind of work you would normally pass over and notice one specific reaction. Or ask someone you know: "${planner.questions[1]}"`,
    });
  }
  const finished = records.find((r) => r.takeaway && r.status !== 'planned');
  if (finished) {
    const step = index.experiment(finished.experimentId)?.title ?? finished.description ?? 'your step';
    pushKeyed(`next:takeaway:${finished.id}`, { section: 'one_next_step', kind: 'direct_reaction', sourceIds: [`experiment:${finished.id}`], experimentId: finished.experimentId, text: `After ${quoted(step)} you wrote: ${quoted(finished.takeaway!)}` }, `After "${step}" you wrote: "${finished.takeaway}"`);
  }

  // 9. The one optional faith prompt
  push({ id: 'faith:prompt', section: 'faith_prompt', kind: 'editorial_reflection_prompt', sourceIds: [], optional: true, text: index.content.faithPrompt });
  if (state.faithNote?.trim()) push({ id: 'faith:note', section: 'faith_prompt', kind: 'direct_reaction', sourceIds: ['note:faith'], optional: true, text: `You wrote: ${quoted(state.faithNote.trim())}` });

  const hiddenIds = new Set(state.hiddenAdviceIds);
  const items: AdviceItem[] = withinDetailBudget(drafts).map((d) => ({ ...d, hidden: hiddenIds.has(d.id) }));
  const sections = ADVICE_SECTIONS.map((id) => ({ id, title: SECTION_TITLES[id], items: items.filter((i) => i.section === id) })).filter((s) => s.items.length);
  const overview = buildOverview(items);
  return {
    items,
    sections,
    // Results the person did not bring are never listed as a gap.
    stillUnknown: ADVICE_SECTIONS.filter((id) => id !== 'optional_framework_context' && !sections.some((s) => s.id === id)).map((id) => SECTION_TITLES[id]),
    overview,
    overviewWordCount: words(overview),
    sparse,
    purposeNote: 'These are possibilities to think about, drawn from what you said and entered. They are not a verdict on you or on any career.',
    inputRevision: state.revision,
    configVersion: assessmentConfig.configVersion,
    contentVersion: index.content.contentVersion,
  };
}

/** Items that are mostly the person's own quoted words, or sections with their own purpose, do not count against the budget. */
const OUTSIDE_BUDGET = /^(drained:own:|framework:\w+:note$|condition:practical:|next:takeaway:|faith:|interview:)/;
/** What goes first when the detail would run past the configured maximum (about 650 words): the least specific items. */
const DROP_ORDER: [pattern: RegExp, keep: number][] = [
  [/^worth_a_look:/, 1],
  [/^reaction:yes:more:/, 0],
  [/^framework:.+:question$/, 1],
  [/^direction:.+:tasks$/, 1],
  [/^framework:.+:connects$/, 1],
  [/^condition:yes:/, 1],
  [/^worth_a_look:/, 0],
  [/^direction:.+:heads_up:/, 1],
  [/^mixed:/, 1],
  [/^framework:.+:question$/, 0],
  [/^direction:.+:tasks$/, 0],
  [/^framework:.+:(differs|connects)$/, 2],
  [/^reaction:question:/, 1],
];

function withinDetailBudget(drafts: Draft[]): Draft[] {
  const max = assessmentConfig.adviceContract.expandedAdviceMaximumWords;
  const kept = [...drafts];
  const total = () => kept.filter((d) => !OUTSIDE_BUDGET.test(d.id)).reduce((n, d) => n + words(d.text), 0);
  for (const [pattern, keep] of DROP_ORDER) {
    while (total() > max) {
      const matching = kept.filter((d) => pattern.test(d.id));
      if (matching.length <= keep) break;
      kept.splice(kept.indexOf(matching[matching.length - 1]!), 1); // the last of its kind goes first
    }
  }
  return kept;
}

/** The overview reads as four short paragraphs: what pulled and drained, results entered, what to test and ask, where next. */
const OVERVIEW_PARAGRAPHS: AdviceSection[][] = [
  ['your_actual_reactions', 'what_drained_you'],
  ['optional_framework_context', 'agreements_and_tensions'],
  ['work_conditions_to_test', 'interview_questions'],
  ['directions_to_explore', 'one_next_step'],
];

/** A line break inside an overview paragraph. Not a newline, which typed notes can carry. */
export const LINE_BREAK = '\u2028';

/**
 * The short read-through shown above the itemised detail. It is drawn only from the visible items, so it follows
 * the same quoting rules, never says anything the detail does not, and drops a statement the moment it is hidden.
 * Items are taken round by round across sections (first of each, then second...) until the next one would pass
 * the upper word bound. With little evidence it is simply short: nothing is added to fill it.
 */
function buildOverview(items: AdviceItem[]): string {
  const [, maxWords] = assessmentConfig.adviceContract.defaultOverviewWords;
  const sentence = (item: AdviceItem) => (item.section === 'interview_questions' ? `A question to ask in an interview: ${item.text}` : item.text);
  // A dislike in the person's own words often ends with no full stop, and the overview adds nothing to an item, so
  // the next sentence starts on a new line instead of running on. Only this function puts that mark in.
  const followed = (item: AdviceItem) => `${sentence(item).replaceAll(LINE_BREAK, ' ')}${item.id.startsWith('drained:own:') && !/[.?!]['"]*$/.test(item.text) ? LINE_BREAK : ' '}`;
  const bySection = ADVICE_SECTIONS.filter((s) => s !== 'faith_prompt').map((s) => items.filter((i) => i.section === s && !i.hidden));
  const chosen = new Set<string>();
  let total = 0;
  for (let round = 0; round < 4; round++) {
    for (const sectionItems of bySection) {
      const item = sectionItems[round];
      if (!item) continue;
      const count = words(sentence(item));
      if (total + count > maxWords) continue;
      chosen.add(item.id);
      total += count;
    }
  }
  return OVERVIEW_PARAGRAPHS.map((sections) => items.filter((i) => sections.includes(i.section) && chosen.has(i.id)).map(followed).join('').trim())
    .filter(Boolean)
    .join('\n\n');
}
