// The deterministic exploration engine of docs/PRODUCT_RULES.md sections 2-6. Pure: no React, no storage, no clock.
// It is an editorial heuristic. `compatibility` is an internal sort key and is never shown to the person.
import { joinList, lowerFirst, roleInSentence } from './text';
import { candidateFeatureIds, catalog, type ContentIndex, type Story } from '../content';

export type Answer = 'yes' | 'no' | 'not_sure' | 'skipped';
export type Reason = 'dislike_activity' | 'dislike_condition' | 'unfamiliar' | 'skill_gap' | 'different_setting' | 'practical_constraint';

/** The fields the engine reads. `AppState['signals']` satisfies this, and so do the behavior-case fixtures. */
export interface SignalLike {
  id: string;
  featureId: string;
  /** `global` or a story id. */
  scope: string;
  answer: Answer;
  reason?: Reason | null;
  revision?: number;
  updatedAt?: string;
  /** Where the answer was given. For an answer inside a story, `id` is the activity the person reacted to. */
  origin?: { kind: string; id: string };
}

export interface EngineInput<S extends SignalLike = SignalLike> {
  signals: readonly S[];
  priorities: readonly string[];
}

/**
 * What an answer counts as:
 * `positive` = Yes; `negative` = No with no reason, or a stated dislike;
 * `question` = No clarified as unfamiliar, skill gap, different setting or practical constraint (not a dislike);
 * `unknown` = Not sure or Skip.
 */
export type Evidence = 'positive' | 'negative' | 'question' | 'unknown';

export const GLOBAL_SCOPE = 'global';
export const PRIORITY_WEIGHTS = [4, 3, 2] as const;
export const UNPRIORITIZED_WEIGHT = 1;

export function evidenceOf(signal: Pick<SignalLike, 'answer' | 'reason'> | undefined): Evidence {
  if (!signal) return 'unknown';
  if (signal.answer === 'yes') return 'positive';
  if (signal.answer === 'no') {
    return !signal.reason || signal.reason === 'dislike_activity' || signal.reason === 'dislike_condition' ? 'negative' : 'question';
  }
  return 'unknown';
}

export const isUsable = (evidence: Evidence) => evidence === 'positive' || evidence === 'negative';

/** Newest first: higher revision, then later timestamp, then the smaller id as a stable final tie-break. */
function newerFirst(a: SignalLike, b: SignalLike): number {
  return (
    (b.revision ?? 0) - (a.revision ?? 0) ||
    (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') ||
    a.id.localeCompare(b.id)
  );
}

/** One current signal per `(scope, featureId)`. Older duplicates never count twice. */
export function currentSignals<S extends SignalLike>(signals: readonly S[]): S[] {
  const byKey = new Map<string, S>();
  for (const signal of signals) {
    const key = `${signal.scope}\u0000${signal.featureId}`;
    const existing = byKey.get(key);
    if (!existing || newerFirst(signal, existing) < 0) byKey.set(key, signal);
  }
  return [...byKey.values()];
}

/**
 * The signal that applies to a feature in one story: the story's own current signal if there is one
 * (even an explicit Not sure or Skip), otherwise the global one. Never an average of the two.
 */
export function effectiveSignal<S extends SignalLike>(signals: readonly S[], featureId: string, storyId: string | null): S | undefined {
  const current = currentSignals(signals).filter((s) => s.featureId === featureId);
  return (storyId ? current.find((s) => s.scope === storyId) : undefined) ?? current.find((s) => s.scope === GLOBAL_SCOPE);
}

/** Features that can be ranked as a priority: those with a current usable Yes or No in any scope. */
export function eligiblePriorityFeatureIds(signals: readonly SignalLike[]): string[] {
  return [...new Set(currentSignals(signals).filter((s) => isUsable(evidenceOf(s))).map((s) => s.featureId))];
}

/** The priority list with anything no longer eligible removed, so a stale entry cannot hold a weight slot. */
export function activePriorities(signals: readonly SignalLike[], priorities: readonly string[]): string[] {
  const eligible = new Set(eligiblePriorityFeatureIds(signals));
  return [...new Set(priorities)].filter((id) => eligible.has(id)).slice(0, PRIORITY_WEIGHTS.length);
}

export interface FeatureEvaluation<S extends SignalLike = SignalLike> {
  featureId: string;
  /** The effective signal, if the person has answered at all. */
  signal: S | undefined;
  evidence: Evidence;
  weight: number;
  /** True when a story-specific answer is in effect and reads differently from the general answer. */
  differsFromGeneral: boolean;
}

export interface Evaluation<S extends SignalLike = SignalLike> {
  candidateId: string;
  /** Null when there is no usable evidence: unscored, not a zero. Internal only. */
  compatibility: number | null;
  usableFeatureCount: number;
  positiveFeatureIds: string[];
  negativeFeatureIds: string[];
  /** No answers clarified as unfamiliar, skill gap, different setting or practical constraint. */
  questionFeatureIds: string[];
  /** No answer, Not sure or Skip. */
  unknownFeatureIds: string[];
  /** Ids of the effective signals for the candidate's features, usable or not. */
  effectiveSignalIds: string[];
  features: FeatureEvaluation<S>[];
}

/** PRODUCT_RULES section 5 for one candidate. `candidate.id` is the story id used for story-specific answers. */
export function evaluateCandidate<S extends SignalLike>(
  candidate: { id: string; featureIds: readonly string[] },
  signals: readonly S[],
  priorities: readonly string[],
): Evaluation<S> {
  const current = currentSignals(signals);
  const active = activePriorities(current, priorities);
  const features: FeatureEvaluation<S>[] = [...new Set(candidate.featureIds)].map((featureId) => {
    const forFeature = current.filter((s) => s.featureId === featureId);
    const own = forFeature.find((s) => s.scope === candidate.id);
    const general = forFeature.find((s) => s.scope === GLOBAL_SCOPE);
    const signal = own ?? general;
    const position = active.indexOf(featureId);
    return {
      featureId,
      signal,
      evidence: evidenceOf(signal),
      weight: PRIORITY_WEIGHTS[position] ?? UNPRIORITIZED_WEIGHT,
      differsFromGeneral: !!own && !!general && evidenceOf(own) !== evidenceOf(general),
    };
  });
  const usable = features.filter((f) => isUsable(f.evidence));
  const denominator = usable.reduce((sum, f) => sum + f.weight, 0);
  const numerator = usable.reduce((sum, f) => sum + f.weight * (f.evidence === 'positive' ? 1 : -1), 0);
  const idsWith = (evidence: Evidence) => features.filter((f) => f.evidence === evidence).map((f) => f.featureId);
  return {
    candidateId: candidate.id,
    compatibility: denominator === 0 ? null : numerator / denominator,
    usableFeatureCount: usable.length,
    positiveFeatureIds: idsWith('positive'),
    negativeFeatureIds: idsWith('negative'),
    questionFeatureIds: idsWith('question'),
    unknownFeatureIds: idsWith('unknown'),
    effectiveSignalIds: features.flatMap((f) => (f.signal ? [f.signal.id] : [])),
    features,
  };
}

export function evaluateStory<S extends SignalLike>(story: Story, input: EngineInput<S>): Evaluation<S> {
  return evaluateCandidate({ id: story.id, featureIds: candidateFeatureIds(story) }, input.signals, input.priorities);
}

export interface RankedStory<S extends SignalLike = SignalLike> {
  story: Story;
  evaluation: Evaluation<S>;
  /** Positive compatibility. Only these may be described with positive language. */
  supported: boolean;
}

/**
 * Every story, supported ones first in the documented order (compatibility, usable feature count,
 * broadening role order, story id). The rest follow in role order then story id; they are possibilities
 * or contrasts, not endorsed.
 */
export function rankStories<S extends SignalLike>(input: EngineInput<S>, index: ContentIndex = catalog): RankedStory<S>[] {
  return index.content.stories
    .map((story) => {
      const evaluation = evaluateStory(story, input);
      return { story, evaluation, supported: (evaluation.compatibility ?? 0) > 0 };
    })
    .sort((a, b) => compareRanked(a, b, index));
}

function compareRanked(a: RankedStory, b: RankedStory, index: ContentIndex, seen?: ReadonlySet<string>): number {
  if (a.supported !== b.supported) return a.supported ? -1 : 1;
  if (a.supported) {
    const byScore = b.evaluation.compatibility! - a.evaluation.compatibility! || b.evaluation.usableFeatureCount - a.evaluation.usableFeatureCount;
    if (byScore) return byScore;
  }
  return (
    (seen ? Number(seen.has(a.story.id)) - Number(seen.has(b.story.id)) : 0) ||
    index.roleRank(a.story.roleId) - index.roleRank(b.story.roleId) ||
    a.story.id.localeCompare(b.story.id)
  );
}

/** The highest-ranked variant of each role, keeping the ranked order. */
export function bestVariantPerRole<T extends { story: Story }>(ranked: readonly T[]): T[] {
  const roles = new Set<string>();
  return ranked.filter((r) => !roles.has(r.story.roleId) && roles.add(r.story.roleId));
}

// ---------------------------------------------------------------------------------------------------------
// Reasons

export interface StoryReason {
  kind: 'positive' | 'tension';
  /** `negative` = a stated No. `question` = a No the person clarified as not being a dislike. */
  evidence: Evidence;
  featureId: string;
  storyId: string;
  /** Always a real, current signal. */
  signalId: string;
  /** Whether the answer was given for this story or in general. */
  scope: string;
  text: string;
}

export interface StoryUnknown {
  featureId: string;
  storyId: string;
  /** The explicit Not sure or Skip, or null when the person has simply not answered. */
  signalId: string | null;
  state: 'not_sure' | 'skipped' | 'no_answer';
  text: string;
}

export interface StoryExplanation {
  storyId: string;
  roleId: string;
  /** `supported`: positive evidence outweighs. `contrast`: scored but not positive. `unscored`: no usable evidence. */
  standing: 'supported' | 'contrast' | 'unscored';
  /** At most two. */
  positives: StoryReason[];
  /** At most one. */
  tension: StoryReason | null;
  unknowns: StoryUnknown[];
  /** Liked activities in the story that are not its distinctive work. Shown, never used to rank. */
  supportingLikes: { featureId: string; signalId: string; text: string }[];
  /** "Your reaction differs in this example." notes. */
  contextNotes: { featureId: string; signalId: string; text: string }[];
  /** Every signal id the explanation rests on. */
  signalIds: string[];
}

const REASON_PHRASE: Record<Exclude<Reason, 'dislike_activity' | 'dislike_condition'>, string> = {
  unfamiliar: 'it is unfamiliar',
  skill_gap: 'you have not learned it yet',
  different_setting: 'you might like it in a different setting',
  practical_constraint: 'of a practical constraint',
};

export function questionPhrase(reason: Reason | null | undefined): string {
  return REASON_PHRASE[reason as keyof typeof REASON_PHRASE] ?? 'you were not sure';
}


/**
 * The words the person saw when they gave an answer: the story activity's label for an answer given inside a
 * story (the activity they reacted to, else the story's activity of that kind), the feature label for a general
 * answer, which is what the prompt showed. Null when the story, activity or feature is no longer in the content.
 */
export function shownLabel(signal: Pick<SignalLike, 'featureId' | 'scope' | 'origin'>, index: ContentIndex = catalog): string | null {
  if (signal.scope === GLOBAL_SCOPE) return index.feature(signal.featureId)?.label ?? null;
  return activityFor(index.story(signal.scope), signal)?.label ?? null;
}

function activityFor(story: Story | undefined, signal: Pick<SignalLike, 'featureId' | 'origin'>) {
  const ofKind = (story?.activities ?? []).filter((a) => a.featureId === signal.featureId);
  return ofKind.find((a) => a.id === signal.origin?.id) ?? ofKind[0];
}

/** Reasons for one story, recomputed from current signals. Every positive and tension carries a real signal id. */
export function explainStory(story: Story, input: EngineInput, index: ContentIndex = catalog): StoryExplanation {
  const evaluation = evaluateStory(story, input);
  const label = (featureId: string) => index.feature(featureId)?.label ?? featureId;
  const activityLabel = (featureId: string) => story.activities.find((a) => a.featureId === featureId)?.label;
  // Quote what the person saw: this story's own activity wording for an answer given here (or not given yet),
  // the general label only for a general answer.
  const shown = (featureId: string, signal: SignalLike | undefined) =>
    (signal?.scope === GLOBAL_SCOPE ? undefined : signal ? activityFor(story, signal)?.label : activityLabel(featureId)) ?? label(featureId);
  const here = (f: FeatureEvaluation) => f.signal!.scope !== GLOBAL_SCOPE;
  const byWeight = (a: FeatureEvaluation, b: FeatureEvaluation) => b.weight - a.weight;
  const withEvidence = (evidence: Evidence) => evaluation.features.filter((f) => f.evidence === evidence).sort(byWeight);

  const positives: StoryReason[] = withEvidence('positive')
    .slice(0, 2)
    .map((f) => {
      const activity = activityLabel(f.featureId);
      const includes = activity ? `This example includes it: ${lowerFirst(activity)}.` : 'This example includes it.';
      return {
        kind: 'positive',
        evidence: 'positive',
        featureId: f.featureId,
        storyId: story.id,
        signalId: f.signal!.id,
        scope: f.signal!.scope,
        text: here(f) ? `You said Yes to "${shown(f.featureId, f.signal)}" in this example.` : `You said Yes to "${label(f.featureId)}". ${includes}`,
      };
    });

  const tensionFeature = withEvidence('negative')[0] ?? withEvidence('question')[0];
  const tension: StoryReason | null = tensionFeature
    ? {
        kind: 'tension',
        evidence: tensionFeature.evidence,
        featureId: tensionFeature.featureId,
        storyId: story.id,
        signalId: tensionFeature.signal!.id,
        scope: tensionFeature.signal!.scope,
        text:
          tensionFeature.evidence === 'negative'
            ? here(tensionFeature)
              ? `You said No to "${shown(tensionFeature.featureId, tensionFeature.signal)}" in this example.`
              : `You said No to "${label(tensionFeature.featureId)}". This example includes it.`
            : `You said No to "${shown(tensionFeature.featureId, tensionFeature.signal)}" because ${questionPhrase(tensionFeature.signal!.reason)}. That is a question to test, not a dislike of the work.`,
      }
    : null;

  const unknowns: StoryUnknown[] = withEvidence('unknown').map((f) => ({
    featureId: f.featureId,
    storyId: story.id,
    signalId: f.signal?.id ?? null,
    state: f.signal ? (f.signal.answer === 'skipped' ? 'skipped' : 'not_sure') : 'no_answer',
    text: `Still unclear: "${shown(f.featureId, f.signal)}".`,
  }));

  const discovery = new Set(story.discoveryActivityFeatureIds);
  const stillUnclear = story.discoveryActivityFeatureIds
    .filter((id) => !evaluation.positiveFeatureIds.includes(id))
    .map((id) => `"${shown(id, effectiveSignal(input.signals, id, story.id))}"`);
  const supportingLikes = [...new Set(story.activities.map((a) => a.featureId))]
    .filter((featureId) => !discovery.has(featureId))
    .flatMap((featureId) => {
      const signal = effectiveSignal(input.signals, featureId, story.id);
      if (evidenceOf(signal) !== 'positive') return [];
      const unclear = stillUnclear.length ? ` ${joinList(stillUnclear)} ${stillUnclear.length > 1 ? 'are' : 'is'} still unclear.` : '';
      return [{ featureId, signalId: signal!.id, text: `You liked "${shown(featureId, signal)}" in this example.${unclear}` }];
    });

  const contextNotes = evaluation.features
    .filter((f) => f.differsFromGeneral)
    .map((f) => ({ featureId: f.featureId, signalId: f.signal!.id, text: `Your answer to "${shown(f.featureId, f.signal)}" here differs from your general answer to "${label(f.featureId)}".` }));

  return {
    storyId: story.id,
    roleId: story.roleId,
    standing: evaluation.compatibility === null ? 'unscored' : evaluation.compatibility > 0 ? 'supported' : 'contrast',
    positives,
    tension,
    unknowns,
    supportingLikes,
    contextNotes,
    signalIds: [
      ...new Set([
        ...positives.map((r) => r.signalId),
        ...(tension ? [tension.signalId] : []),
        ...unknowns.flatMap((u) => (u.signalId ? [u.signalId] : [])),
        ...supportingLikes.map((s) => s.signalId),
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------
// Insight summary ("My clues")

export interface InsightEntry {
  signalId: string;
  scope: string;
  /** Null for a general answer. */
  storyId: string | null;
  answer: Answer;
  reason: Reason | null;
  evidence: Evidence;
  /** What the person saw when they answered (`shownLabel`): quote this, not the feature label, for a story answer. */
  shown: string | null;
  text: string;
}

export interface Insight {
  featureId: string;
  label: string;
  type: 'activity' | 'context';
  /** `mixed`: Yes in one place and No in another. Shown as context-dependent, never averaged. */
  status: 'wanted' | 'concern' | 'mixed' | 'question' | 'unknown';
  signalIds: string[];
  entries: InsightEntry[];
}

export interface InsightSummary {
  wanted: Insight[];
  concerns: Insight[];
  mixed: Insight[];
  /** No answers the person clarified as unfamiliarity, skill gap, setting or practical constraint. */
  questions: Insight[];
  /** Not sure or Skip only. */
  unknown: Insight[];
  hasPositiveEvidence: boolean;
  hasUsableEvidence: boolean;
  /** Current signals whose feature is no longer in the content. Kept, shown as unavailable, never scored. */
  unavailable: SignalLike[];
}

const ANSWER_WORD: Record<Answer, string> = { yes: 'Yes', no: 'No', not_sure: 'Not sure', skipped: 'Skipped' };

export function summarizeInsights(input: EngineInput, index: ContentIndex = catalog): InsightSummary {
  const current = currentSignals(input.signals);
  const summary: InsightSummary = { wanted: [], concerns: [], mixed: [], questions: [], unknown: [], hasPositiveEvidence: false, hasUsableEvidence: false, unavailable: [] };
  summary.unavailable = current.filter((s) => !index.feature(s.featureId));

  for (const feature of index.features) {
    const signals = current
      .filter((s) => s.featureId === feature.id)
      .sort((a, b) => Number(a.scope !== GLOBAL_SCOPE) - Number(b.scope !== GLOBAL_SCOPE) || a.scope.localeCompare(b.scope));
    if (!signals.length) continue;
    const entries: InsightEntry[] = signals.map((s) => {
      const story = s.scope === GLOBAL_SCOPE ? undefined : index.story(s.scope);
      const where =
        s.scope === GLOBAL_SCOPE
          ? 'in general'
          : story
            ? `in the ${roleInSentence(index.role(story.roleId)?.title ?? story.roleId)} example (${lowerFirst(story.setting)})`
            : 'in an example that is no longer available';
      const evidence = evidenceOf(s);
      const why = evidence === 'question' ? `, because ${questionPhrase(s.reason)}` : '';
      return {
        signalId: s.id,
        scope: s.scope,
        storyId: s.scope === GLOBAL_SCOPE ? null : s.scope,
        answer: s.answer,
        reason: s.reason ?? null,
        evidence,
        shown: shownLabel(s, index),
        text: `You said ${ANSWER_WORD[s.answer]} ${where}${why}.`,
      };
    });
    const has = (evidence: Evidence) => entries.some((e) => e.evidence === evidence);
    const status: Insight['status'] = has('positive') && has('negative') ? 'mixed' : has('positive') ? 'wanted' : has('negative') ? 'concern' : has('question') ? 'question' : 'unknown';
    const insight: Insight = { featureId: feature.id, label: feature.label, type: feature.type, status, signalIds: entries.map((e) => e.signalId), entries };
    const bucket = { wanted: summary.wanted, concern: summary.concerns, mixed: summary.mixed, question: summary.questions, unknown: summary.unknown }[status];
    bucket.push(insight);
    summary.hasPositiveEvidence ||= has('positive');
    summary.hasUsableEvidence ||= has('positive') || has('negative');
  }
  return summary;
}

// ---------------------------------------------------------------------------------------------------------
// Batches (PRODUCT_RULES section 6)

export type BatchSlot = 'entry' | 'supported' | 'broadening' | 'fallback';

export interface BatchSelection {
  storyIds: string[];
  /** Same order as `storyIds`. `fallback` marks a slot that should have held a supported story but had none. */
  slots: BatchSlot[];
  /** True when at least one slot is a fallback: say plainly that there is no evidence of a preference yet. */
  sparseEvidence: boolean;
}

export interface BatchInput extends EngineInput {
  seenStoryIds?: readonly string[];
}

/** `1 - |A ∩ B| / |A ∪ B|` over discovery-activity ids. An empty union has distance 0. */
export function jaccardDistance(a: readonly string[], b: readonly string[]): number {
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  const setB = new Set(b);
  const intersection = [...new Set(a)].filter((x) => setB.has(x)).length;
  return 1 - intersection / union.size;
}

function pickSupported(input: BatchInput, index: ContentIndex, takenRoles: ReadonlySet<string>): Story | undefined {
  const seen = new Set(input.seenStoryIds ?? []);
  return rankStories(input, index)
    .filter((r) => r.supported && !takenRoles.has(r.story.roleId))
    .sort((a, b) => compareRanked(a, b, index, seen))[0]?.story;
}

function pickBroadening(input: BatchInput, index: ContentIndex, selected: readonly Story[], takenRoles: ReadonlySet<string>): Story | undefined {
  const seen = new Set(input.seenStoryIds ?? []);
  const union = selected.flatMap((s) => s.discoveryActivityFeatureIds);
  return index.content.stories
    .filter((s) => !takenRoles.has(s.roleId))
    .map((story) => ({ story, distance: jaccardDistance(story.discoveryActivityFeatureIds, union) }))
    .sort(
      (a, b) =>
        b.distance - a.distance ||
        Number(seen.has(a.story.id)) - Number(seen.has(b.story.id)) ||
        index.roleRank(a.story.roleId) - index.roleRank(b.story.roleId) ||
        a.story.id.localeCompare(b.story.id),
    )[0]?.story;
}

/**
 * Chooses a guided batch from current evidence: the entry story if given, then supported stories from
 * distinct roles (two, or one when there is an entry story), then one broadening story by Jaccard distance.
 * Missing supported stories are filled the same way as the broadening slot and marked `fallback`.
 * Unseen stories win ties. The result is frozen by the caller.
 */
export function selectBatch(input: BatchInput, options: { entryStoryId?: string } = {}, index: ContentIndex = catalog): BatchSelection {
  const entry = options.entryStoryId ? index.story(options.entryStoryId) : undefined;
  return fillBatchSlots({ storyIds: entry ? [entry.id] : [], slots: entry ? ['entry'] : [] }, input, index);
}

/**
 * Fills the open slots of a batch by the rules of `selectBatch`, from the evidence as it stands now. The stories
 * already in the batch keep their place and their slot; roles swapped out earlier are not offered again.
 * Used once for a set started from a story, when the person moves on from that story (PRODUCT_RULES section 6).
 */
export function fillBatchSlots(
  existing: { storyIds: readonly string[]; slots: readonly BatchSlot[]; dismissedRoleIds?: readonly string[] },
  input: BatchInput,
  index: ContentIndex = catalog,
): BatchSelection {
  const size = index.content.limits.guidedBatchSize;
  const storyIds = [...existing.storyIds];
  const slots = [...existing.slots];
  const selected: Story[] = storyIds.flatMap((id) => index.story(id) ?? []);
  const roles = new Set<string>([...selected.map((s) => s.roleId), ...(existing.dismissedRoleIds ?? [])]);
  const add = (story: Story, slot: BatchSlot) => {
    storyIds.push(story.id);
    selected.push(story);
    slots.push(slot);
    roles.add(story.roleId);
  };

  let supportedWanted = Math.max(0, size - 1 - storyIds.length);
  while (supportedWanted > 0) {
    const story = pickSupported(input, index, roles);
    if (!story) break;
    add(story, 'supported');
    supportedWanted--;
  }
  const sparseEvidence = supportedWanted > 0 || slots.includes('fallback');
  while (storyIds.length < size) {
    const story = pickBroadening(input, index, selected, roles);
    if (!story) break;
    add(story, supportedWanted-- > 0 ? 'fallback' : 'broadening');
  }
  return { storyIds, slots, sparseEvidence };
}

/**
 * "Not for this batch": replaces one story in a batch and records no dislike. The swapped-out role (and any
 * swapped out earlier, passed as `dismissedRoleIds`) is not offered again in this batch.
 * Returns null when nothing is left to offer.
 */
export function swapBatchStory(
  batch: { storyIds: readonly string[]; slots: readonly BatchSlot[]; dismissedRoleIds?: readonly string[] },
  storyId: string,
  input: BatchInput,
  index: ContentIndex = catalog,
): (BatchSelection & { dismissedRoleIds: string[] }) | null {
  const position = batch.storyIds.indexOf(storyId);
  if (position < 0) return null;
  const others = batch.storyIds.filter((id) => id !== storyId).flatMap((id) => index.story(id) ?? []);
  const outgoingRole = index.story(storyId)?.roleId;
  const dismissedRoleIds = [...new Set([...(batch.dismissedRoleIds ?? []), ...(outgoingRole ? [outgoingRole] : [])])];
  const taken = new Set([...others.map((s) => s.roleId), ...dismissedRoleIds]);

  const wasSupported = batch.slots[position] === 'supported';
  const supported = wasSupported ? pickSupported(input, index, taken) : undefined;
  const replacement = supported ?? pickBroadening(input, index, others, taken);
  if (!replacement) return null;
  const slot: BatchSlot = supported ? 'supported' : wasSupported ? 'fallback' : batch.slots[position] === 'fallback' ? 'fallback' : 'broadening';
  const storyIds = [...batch.storyIds];
  const slots = [...batch.slots];
  storyIds[position] = replacement.id;
  slots[position] = slot;
  return { storyIds, slots, sparseEvidence: slots.includes('fallback'), dismissedRoleIds };
}
