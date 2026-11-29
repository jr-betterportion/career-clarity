// Pure reducers for every user operation. Each takes the current state, a payload and a context (the clock and
// id source are passed in) and returns a result. A refused action returns the same state object and says why.
// Removals return what they removed so an Undo can hand it straight back to the matching add/restore action.
import { catalog, type ContentIndex } from '../content';
import { validateAssessment, type AssessmentInputs, type AssessmentRecords, type IntakeError } from '../rules/assessments';
import { currentSignals, eligiblePriorityFeatureIds, fillBatchSlots, GLOBAL_SCOPE, selectBatch, swapBatchStory } from '../rules/engine';
import {
  assessmentContextSchema,
  dateOnly,
  experimentRecordSchema,
  LIMITS,
  signalSchema,
  type Answer,
  type AppState,
  type AssessmentContext,
  type Batch,
  type ExperimentRecord,
  type ExperimentStatus,
  type FrameworkId,
  type PracticalField,
  type Reason,
  type Signal,
  type WorkplaceAnswer,
} from './schema';

export interface ActionContext {
  /** ISO timestamp for this action. */
  now: string;
  newId: () => string;
  /** Defaults to the shipped content. */
  index?: ContentIndex;
}

export interface ActionError {
  code: string;
  /** Ready to show beside the control. */
  message: string;
  /** Per-field errors from assessment intake. */
  fields?: IntakeError[];
}

export interface ActionResult<Removed = undefined> {
  state: AppState;
  ok: boolean;
  error?: ActionError;
  /** What a removal took out, for Undo. */
  removed?: Removed;
}

export type Action<Payload, Removed = undefined> = (state: AppState, payload: Payload, ctx: ActionContext) => ActionResult<Removed>;

const ok = <R = undefined>(state: AppState, removed?: R): ActionResult<R> => ({ state, ok: true, ...(removed === undefined ? {} : { removed }) });
const refuse = (state: AppState, code: string, message: string, fields?: IntakeError[]): ActionResult<never> => ({ state, ok: false, error: { code, message, ...(fields ? { fields } : {}) } });
const tooLong = (state: AppState, max: number) => refuse(state, 'too_long', `That is too long to save. Keep it to ${max} characters or fewer.`);

const sameKey = (signal: Signal, featureId: string, scope: string) => signal.featureId === featureId && signal.scope === scope;

/** Priorities whose feature no longer has a usable Yes or No are dropped, so they keep no ranking influence. */
function withCleanPriorities(state: AppState): AppState {
  const eligible = new Set(eligiblePriorityFeatureIds(state.signals));
  const priorities = state.priorities.filter((id) => eligible.has(id));
  return priorities.length === state.priorities.length ? state : { ...state, priorities };
}

// ---------------------------------------------------------------------------------------------------------
// Reactions

export interface AnswerPayload {
  featureId: string;
  /** `global` for the original prompts and work-condition questions; a story id for a reaction inside a story. */
  scope: string;
  answer: Answer;
  /** Optional, and only kept for `no`. The answer is saved whether or not a reason follows. */
  reason?: Reason | null;
  origin?: Signal['origin'];
  exposure?: Signal['exposure'];
}

/** Answers or edits a reaction. One current answer per `(scope, featureId)`: an edit replaces, it never adds a vote. */
export const answerReaction: Action<AnswerPayload> = (state, p, ctx) => {
  const index = ctx.index ?? catalog;
  if (!index.feature(p.featureId)) return refuse(state, 'unknown_feature', 'That question is not available anymore.');
  if (p.scope !== GLOBAL_SCOPE && !index.story(p.scope)) return refuse(state, 'unknown_story', 'That example is not available.');
  const existing = currentSignals(state.signals.filter((s) => sameKey(s, p.featureId, p.scope)))[0];
  const signal: Signal = {
    id: existing?.id ?? ctx.newId(),
    featureId: p.featureId,
    scope: p.scope,
    answer: p.answer,
    reason: p.answer === 'no' ? (p.reason ?? null) : null,
    revision: (existing?.revision ?? 0) + 1,
    updatedAt: ctx.now,
    ...((p.origin ?? existing?.origin) ? { origin: p.origin ?? existing?.origin } : {}),
    ...((p.exposure ?? existing?.exposure) ? { exposure: p.exposure ?? existing?.exposure } : {}),
  };
  return ok(withCleanPriorities({ ...state, signals: [...state.signals.filter((s) => !sameKey(s, p.featureId, p.scope)), signal] }));
};

/** Sets or clears the optional "why" on an existing No. Dismissing the why prompt needs no action at all. */
export const setReactionReason: Action<{ featureId: string; scope: string; reason: Reason | null }> = (state, p, ctx) => {
  const existing = currentSignals(state.signals.filter((s) => sameKey(s, p.featureId, p.scope)))[0];
  if (!existing || existing.answer !== 'no') return refuse(state, 'no_answer', 'There is no No answer here to explain.');
  return answerReaction(state, { featureId: p.featureId, scope: p.scope, answer: 'no', reason: p.reason }, ctx);
};

/**
 * "Clear answer": removes the answer for that key. Clearing a story-specific answer lets the general answer
 * apply to that story again (choosing Not sure instead keeps a story-specific unknown).
 */
export const clearReaction: Action<{ featureId: string; scope: string }, Signal> = (state, p) => {
  const removed = currentSignals(state.signals.filter((s) => sameKey(s, p.featureId, p.scope)))[0];
  if (!removed) return ok(state);
  return ok(withCleanPriorities({ ...state, signals: state.signals.filter((s) => !sameKey(s, p.featureId, p.scope)) }), removed);
};

/** Undo for `clearReaction`: puts the removed answer back unless the person has answered again since. */
export const restoreReaction: Action<{ signal: Signal }> = (state, p) => {
  const parsed = signalSchema.safeParse(p.signal);
  if (!parsed.success) return refuse(state, 'invalid', 'That answer could not be restored.');
  if (state.signals.some((s) => sameKey(s, parsed.data.featureId, parsed.data.scope))) return ok(state);
  return ok({ ...state, signals: [...state.signals, parsed.data] });
};

/** "This applies generally": the story-specific answer becomes the general one, and the story follows it from then on. */
export const applyGenerally: Action<{ featureId: string; storyId: string }> = (state, p, ctx) => {
  const own = currentSignals(state.signals.filter((s) => sameKey(s, p.featureId, p.storyId)))[0];
  if (!own) return refuse(state, 'no_answer', 'Answer this in the example first.');
  const next = answerReaction(state, { featureId: p.featureId, scope: GLOBAL_SCOPE, answer: own.answer, reason: own.reason, origin: own.origin }, ctx);
  if (!next.ok) return next;
  return ok(withCleanPriorities({ ...next.state, signals: next.state.signals.filter((s) => !sameKey(s, p.featureId, p.storyId)) }));
};

// ---------------------------------------------------------------------------------------------------------
// Priorities

/** Adds a priority at the end, or at `position` when restoring one. Only features with a current Yes or No qualify. */
export const addPriority: Action<{ featureId: string; position?: number }> = (state, p) => {
  if (state.priorities.includes(p.featureId)) return ok(state);
  if (!eligiblePriorityFeatureIds(state.signals).includes(p.featureId)) return refuse(state, 'not_eligible', 'Only something you have said Yes or No to can be ranked.');
  if (state.priorities.length >= LIMITS.maxPriorities) return refuse(state, 'max_priorities', `You can rank up to ${LIMITS.maxPriorities}. Remove one first.`);
  const priorities = [...state.priorities];
  priorities.splice(Math.min(Math.max(p.position ?? priorities.length, 0), priorities.length), 0, p.featureId);
  return ok({ ...state, priorities });
};

export const removePriority: Action<{ featureId: string }, { featureId: string; position: number }> = (state, p) => {
  const position = state.priorities.indexOf(p.featureId);
  if (position < 0) return ok(state);
  return ok({ ...state, priorities: state.priorities.filter((id) => id !== p.featureId) }, { featureId: p.featureId, position });
};

/** Keyboard reordering. A move past either end is refused (the button stays focusable and says so). */
export const movePriority: Action<{ featureId: string; direction: 'up' | 'down' }> = (state, p) => {
  const from = state.priorities.indexOf(p.featureId);
  const to = from + (p.direction === 'up' ? -1 : 1);
  if (from < 0) return refuse(state, 'not_ranked', 'That is not in your priorities.');
  if (to < 0 || to >= state.priorities.length) return refuse(state, 'at_end', p.direction === 'up' ? 'That is already first.' : 'That is already last.');
  const priorities = [...state.priorities];
  [priorities[from], priorities[to]] = [priorities[to]!, priorities[from]!];
  return ok({ ...state, priorities });
};

// ---------------------------------------------------------------------------------------------------------
// Batches and exposure

const mapCurrentBatch = (state: AppState, change: (batch: Batch) => Batch): AppState => ({
  ...state,
  batches: state.batches.map((b) => (b.id === state.currentBatchId ? change(b) : b)),
});

/**
 * The open slots of a set that was started from a story are chosen here, once, from the answers as they stand
 * at that moment (PRODUCT_RULES section 6). After that the set is frozen like any other.
 */
function withFilledBatch(state: AppState, index: ContentIndex): AppState {
  const batch = state.batches.find((b) => b.id === state.currentBatchId);
  if (!batch?.pending || batch.endedAt) return state;
  const { pending: _pending, ...filled } = batch;
  return mapCurrentBatch(state, () => ({ ...filled, ...fillBatchSlots(batch, state, index) }));
}

/**
 * Starts a new guided batch. The profile and earlier plans are kept.
 * Without `entryStoryId` the three stories are chosen from current evidence and frozen at once.
 * With `entryStoryId` (the person came in through a story, as on the first visit) that story joins at once and
 * the other slots stay `pending` until the person moves on from it (`markStoryCompleted`) or asks what is next
 * (`fillBatch`), so they can reflect what was said on the first story and in the optional questions.
 */
export const startBatch: Action<{ entryStoryId?: string }> = (state, p, ctx) => {
  const index = ctx.index ?? catalog;
  const entry = p.entryStoryId ? index.story(p.entryStoryId) : undefined;
  const open = index.content.limits.guidedBatchSize - 1;
  const selection = entry && open > 0 ? { storyIds: [entry.id], slots: ['entry' as const], sparseEvidence: false, pending: open } : selectBatch(state, {}, index);
  if (!selection.storyIds.length) return refuse(state, 'no_stories', 'The examples could not be loaded.');
  const batch: Batch = {
    id: ctx.newId(),
    ...selection,
    viewedStoryIds: [],
    completedStoryIds: [],
    dismissedRoleIds: [],
    contentVersion: index.content.contentVersion,
    createdAt: ctx.now,
  };
  const closed = state.batches.map((b) => (b.id === state.currentBatchId && !b.endedAt ? { ...b, endedAt: ctx.now } : b));
  return ok({ ...state, batches: [...closed, batch].slice(-LIMITS.maxBatches), currentBatchId: batch.id });
};

/** Ends the current batch (a clear ending, "Stop here"). Nothing else is lost. */
export const endBatch: Action<void> = (state, _p, ctx) => {
  if (!state.currentBatchId) return ok(state);
  return ok({ ...mapCurrentBatch(state, (b) => ({ ...b, endedAt: b.endedAt ?? ctx.now })), currentBatchId: null });
};

/** Records that a story was opened (exposure only) and, if it is in the current batch, its viewed position. */
export const markStoryViewed: Action<{ storyId: string }> = (state, p) => {
  const seen = state.seenStoryIds.includes(p.storyId);
  const batch = state.batches.find((b) => b.id === state.currentBatchId);
  const inBatch = !!batch && batch.storyIds.includes(p.storyId) && !batch.viewedStoryIds.includes(p.storyId);
  if (seen && !inBatch) return ok(state);
  const next = seen ? state : { ...state, seenStoryIds: [...state.seenStoryIds, p.storyId].slice(-500) };
  return ok(inBatch ? mapCurrentBatch(next, (b) => ({ ...b, viewedStoryIds: [...b.viewedStoryIds, p.storyId] })) : next);
};

/** "What is next?" on a set whose other stories are not chosen yet: chooses them now. A no-op for any other set. */
export const fillBatch: Action<void> = (state, _p, ctx) => ok(withFilledBatch(state, ctx.index ?? catalog));

/** Marks a batch story as finished ("Read the next story"). Moving on from the first story of a set also chooses the rest of it. */
export const markStoryCompleted: Action<{ storyId: string }> = (state, p, ctx) => {
  const batch = state.batches.find((b) => b.id === state.currentBatchId);
  if (!batch || !batch.storyIds.includes(p.storyId)) return ok(state);
  const marked = batch.completedStoryIds.includes(p.storyId) ? state : mapCurrentBatch(state, (b) => ({ ...b, completedStoryIds: [...b.completedStoryIds, p.storyId] }));
  return ok(withFilledBatch(marked, ctx.index ?? catalog));
};

/** What "Not for this batch" took out of the batch, for Undo. */
export interface SwappedOut {
  storyId: string;
  replacementId: string;
  position: number;
  slot: Batch['slots'][number];
  sparseEvidence: boolean;
  dismissedRoleIds: string[];
  viewed: boolean;
  completed: boolean;
}

/** "Not for this batch": swaps one story in the current batch. It records no dislike and changes nothing else. */
export const swapBatchStoryAction: Action<{ storyId: string }, SwappedOut> = (state, p, ctx) => {
  const batch = state.batches.find((b) => b.id === state.currentBatchId);
  if (!batch || !batch.storyIds.includes(p.storyId)) return refuse(state, 'not_in_batch', 'That example is not in the current set.');
  const swapped = swapBatchStory(batch, p.storyId, state, ctx.index ?? catalog);
  if (!swapped) return refuse(state, 'nothing_left', 'There is no other example left to swap in.');
  const position = batch.storyIds.indexOf(p.storyId);
  return ok(
    mapCurrentBatch(state, (b) => ({
      ...b,
      ...swapped,
      viewedStoryIds: b.viewedStoryIds.filter((id) => id !== p.storyId),
      completedStoryIds: b.completedStoryIds.filter((id) => id !== p.storyId),
    })),
    {
      storyId: p.storyId,
      replacementId: swapped.storyIds[position]!,
      position,
      slot: batch.slots[position]!,
      sparseEvidence: batch.sparseEvidence,
      dismissedRoleIds: batch.dismissedRoleIds,
      viewed: batch.viewedStoryIds.includes(p.storyId),
      completed: batch.completedStoryIds.includes(p.storyId),
    },
  );
};

/** Undo for "Not for this batch": puts the swapped-out story back in its position. Refused once that position has changed again. */
export const restoreBatchStory: Action<SwappedOut> = (state, p) => {
  const batch = state.batches.find((b) => b.id === state.currentBatchId);
  if (!batch || batch.endedAt || batch.storyIds[p.position] !== p.replacementId) return refuse(state, 'not_in_batch', 'That set has changed since, so the swap cannot be undone.');
  const without = (ids: string[]) => ids.filter((id) => id !== p.replacementId);
  return ok(
    mapCurrentBatch(state, (b) => ({
      ...b,
      storyIds: b.storyIds.map((id, i) => (i === p.position ? p.storyId : id)),
      slots: b.slots.map((slot, i) => (i === p.position ? p.slot : slot)),
      sparseEvidence: p.sparseEvidence,
      dismissedRoleIds: p.dismissedRoleIds,
      viewedStoryIds: [...without(b.viewedStoryIds), ...(p.viewed ? [p.storyId] : [])],
      completedStoryIds: [...without(b.completedStoryIds), ...(p.completed ? [p.storyId] : [])],
    })),
  );
};

// ---------------------------------------------------------------------------------------------------------
// Dislikes from past work. Stored apart from signals: a dislike never creates a signal or changes a batch.

const dislikesOf = (state: AppState) => state.dislikes ?? { ticked: [], own: [] };

/** Ticks or unticks a listed dislike. Pass `ticked` to set it explicitly; omit it to toggle. */
export const toggleDislike: Action<{ dislikeId: string; ticked?: boolean }> = (state, p, ctx) => {
  if (!(ctx.index ?? catalog).dislike(p.dislikeId)) return refuse(state, 'unknown_dislike', 'That item is not on the list anymore.');
  const current = dislikesOf(state);
  const has = current.ticked.includes(p.dislikeId);
  const want = p.ticked ?? !has;
  if (want === has) return ok(state);
  return ok({ ...state, dislikes: { ...current, ticked: want ? [...current.ticked, p.dislikeId] : current.ticked.filter((id) => id !== p.dislikeId) } });
};

function ownText(state: AppState, raw: string): { text: string } | ActionResult<never> {
  const text = raw.trim();
  if (!text) return refuse(state, 'empty', 'Type a few words first.');
  if (text.length > LIMITS.shortText) return tooLong(state, LIMITS.shortText);
  return { text };
}

/** Adds a dislike in the person's own words. Stored as text and shown back as text; never interpreted. */
export const addOwnDislike: Action<{ text: string; id?: string; position?: number }> = (state, p, ctx) => {
  const checked = ownText(state, p.text);
  if (!('text' in checked)) return checked;
  const current = dislikesOf(state);
  if (current.own.length >= LIMITS.maxOwnDislikes) return refuse(state, 'max_own', `You can add up to ${LIMITS.maxOwnDislikes} of your own. Remove one first.`);
  const own = [...current.own];
  const id = p.id && !own.some((o) => o.id === p.id) ? p.id : ctx.newId();
  own.splice(Math.min(Math.max(p.position ?? own.length, 0), own.length), 0, { id, text: checked.text });
  return ok({ ...state, dislikes: { ...current, own } });
};

export const editOwnDislike: Action<{ id: string; text: string }> = (state, p) => {
  const checked = ownText(state, p.text);
  if (!('text' in checked)) return checked;
  const current = dislikesOf(state);
  if (!current.own.some((o) => o.id === p.id)) return refuse(state, 'not_found', 'That item is no longer there.');
  return ok({ ...state, dislikes: { ...current, own: current.own.map((o) => (o.id === p.id ? { ...o, text: checked.text } : o)) } });
};

export const removeOwnDislike: Action<{ id: string }, { id: string; text: string; position: number }> = (state, p) => {
  const current = dislikesOf(state);
  const position = current.own.findIndex((o) => o.id === p.id);
  if (position < 0) return ok(state);
  return ok({ ...state, dislikes: { ...current, own: current.own.filter((o) => o.id !== p.id) } }, { ...current.own[position]!, position });
};

// ---------------------------------------------------------------------------------------------------------
// People moments and scenarios

export const setWorkplaceReaction: Action<{ id: string; answer: WorkplaceAnswer; note?: string }> = (state, p, ctx) => {
  if (!(ctx.index ?? catalog).reactionTarget(p.id)) return refuse(state, 'unknown_target', 'That moment is not available anymore.');
  const note = (p.note ?? state.workplaceReactions?.[p.id]?.note)?.trim();
  if (note && note.length > LIMITS.noteText) return tooLong(state, LIMITS.noteText);
  return ok({ ...state, workplaceReactions: { ...state.workplaceReactions, [p.id]: { answer: p.answer, ...(note ? { note } : {}), updatedAt: ctx.now } } });
};

export const clearWorkplaceReaction: Action<{ id: string }, { id: string; answer: WorkplaceAnswer; note?: string }> = (state, p) => {
  const existing = state.workplaceReactions?.[p.id];
  if (!existing) return ok(state);
  const { [p.id]: _removed, ...rest } = state.workplaceReactions!;
  return ok({ ...state, workplaceReactions: rest }, { id: p.id, answer: existing.answer, ...(existing.note ? { note: existing.note } : {}) });
};

// ---------------------------------------------------------------------------------------------------------
// Comparison and directions

/** Zero, one or two distinct story ids. The compare screen never fills a pair on the person's behalf. */
export const setComparison: Action<{ storyIds: string[]; secondOnly?: boolean }> = (state, p, ctx) => {
  const ids = [...new Set(p.storyIds)];
  if (ids.length > 2) return refuse(state, 'max_comparison', 'Compare two at a time.');
  if (ids.some((id) => !(ctx.index ?? catalog).story(id))) return refuse(state, 'unknown_story', 'That example is not available.');
  const next = { ...state, comparison: ids };
  delete next.comparisonSecondOnly;
  if (p.secondOnly && ids.length === 1) next.comparisonSecondOnly = true;
  return ok(next);
};

/** Adds a direction the person chose. A fourth is refused with the message to show; nothing is ever auto-filled. */
export const addDirection: Action<{ roleId: string; position?: number }> = (state, p, ctx) => {
  const directions = [...(state.directions ?? [])];
  if (directions.includes(p.roleId)) return ok(state);
  if (!(ctx.index ?? catalog).role(p.roleId)) return refuse(state, 'unknown_role', 'That role is not available.');
  if (directions.length >= LIMITS.maxDirections) return refuse(state, 'max_directions', 'You can choose up to three directions.');
  directions.splice(Math.min(Math.max(p.position ?? directions.length, 0), directions.length), 0, p.roleId);
  return ok({ ...state, directions });
};

export const removeDirection: Action<{ roleId: string }, { roleId: string; position: number }> = (state, p) => {
  const position = (state.directions ?? []).indexOf(p.roleId);
  if (position < 0) return ok(state);
  return ok({ ...state, directions: state.directions!.filter((id) => id !== p.roleId) }, { roleId: p.roleId, position });
};

// ---------------------------------------------------------------------------------------------------------
// Experiments: tasters, conversation plans and steps the person describes

export interface ExperimentPatch {
  /** Merged into the saved responses. An empty string removes that response. */
  responses?: Record<string, string>;
  takeaway?: string;
  /** Date only, YYYY-MM-DD. An empty string clears it. */
  date?: string;
  description?: string;
  conversation?: ExperimentRecord['conversation'];
}

function applyPatch(state: AppState, record: ExperimentRecord, patch: ExperimentPatch, now: string): ExperimentRecord | ActionResult<never> {
  const next: ExperimentRecord = { ...record, updatedAt: now };
  if (patch.responses) {
    const responses = { ...record.responses };
    for (const [key, value] of Object.entries(patch.responses)) {
      if (value.length > LIMITS.responseText) return tooLong(state, LIMITS.responseText);
      if (value === '') delete responses[key];
      else responses[key] = value;
    }
    next.responses = responses;
  }
  for (const field of ['takeaway', 'description'] as const) {
    const value = patch[field];
    if (value === undefined) continue;
    if (value.length > LIMITS.noteText) return tooLong(state, LIMITS.noteText);
    if (value.trim()) next[field] = value;
    else delete next[field];
  }
  if (patch.date !== undefined) {
    if (patch.date === '') delete next.date;
    else if (!dateOnly.safeParse(patch.date).success || Number.isNaN(Date.parse(patch.date))) return refuse(state, 'invalid_date', 'That is not a date. Use the form YYYY-MM-DD, for example 2026-12-05.');
    else next.date = patch.date;
  }
  if (patch.conversation) next.conversation = { ...record.conversation, ...patch.conversation };
  const parsed = experimentRecordSchema.safeParse(next);
  if (!parsed.success) return refuse(state, 'invalid', 'That could not be saved. Shorten the text and try again.');
  return parsed.data;
}

export interface SaveExperimentPayload extends ExperimentPatch {
  /** A content experiment id. Omit it (with `description`) for a step the person describes themselves. */
  experimentId?: string;
  roleId?: string | null;
  /** Defaults to `planned`. Use `in_progress` when the person starts the taster straight away. */
  status?: Extract<ExperimentStatus, 'planned' | 'in_progress'>;
}

/**
 * Saves a plan, or starts an activity. One record per experiment and role; saving again updates it.
 * A saved plan is not an attempt: the status only moves when the person says so (`setExperimentStatus`).
 */
export const saveExperiment: Action<SaveExperimentPayload> = (state, p, ctx) => {
  const index = ctx.index ?? catalog;
  const experiment = p.experimentId ? index.experiment(p.experimentId) : undefined;
  if (p.experimentId && !experiment) return refuse(state, 'unknown_experiment', 'That activity is not available.');
  const roleId = p.roleId ?? null;
  if (roleId && !index.role(roleId)) return refuse(state, 'unknown_role', 'That role is not available.');
  if (experiment && roleId && !experiment.roleIds.includes(roleId)) return refuse(state, 'not_relevant', 'That activity was not written for this role.');
  if (!experiment && !p.description?.trim()) return refuse(state, 'empty', 'Say what you plan to do first.');
  const experimentId = experiment?.id ?? 'independent';
  const existing = experiment ? state.experiments.find((r) => r.experimentId === experimentId && r.roleId === roleId) : undefined;
  if (!existing && state.experiments.length >= LIMITS.maxExperiments) return refuse(state, 'max_experiments', 'There are too many saved steps. Remove one first.');
  const base: ExperimentRecord = existing ?? {
    id: ctx.newId(),
    experimentId,
    roleId,
    mode: !experiment ? 'independent' : experiment.kind === 'conversation_plan' ? 'conversation' : 'in_app',
    status: p.status ?? 'planned',
    responses: {},
    revealed: false,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  const patched = applyPatch(state, base, p, ctx.now);
  if (!('id' in patched)) return patched;
  // Starting never moves a record backwards from tried, completed or stopped.
  const record = existing && p.status === 'in_progress' && existing.status === 'planned' ? { ...patched, status: 'in_progress' as const } : patched;
  return ok({ ...state, experiments: [...state.experiments.filter((r) => r.id !== record.id), record] });
};

export const updateExperiment: Action<{ id: string } & ExperimentPatch> = (state, p, ctx) => {
  const record = state.experiments.find((r) => r.id === p.id);
  if (!record) return refuse(state, 'not_found', 'That step is no longer saved.');
  const patched = applyPatch(state, record, p, ctx.now);
  if (!('id' in patched)) return patched;
  return ok({ ...state, experiments: state.experiments.map((r) => (r.id === p.id ? patched : r)) });
};

/** Opening the example approach. It is remembered, and it is never an attempt or a completion. */
export const revealExample: Action<{ id: string }> = (state, p, ctx) => {
  const record = state.experiments.find((r) => r.id === p.id);
  if (!record) return refuse(state, 'not_found', 'That step is no longer saved.');
  if (record.revealed) return ok(state);
  return ok({ ...state, experiments: state.experiments.map((r) => (r.id === p.id ? { ...r, revealed: true, updatedAt: ctx.now } : r)) });
};

/**
 * The person confirms where they are: planned, in progress, tried, completed or stopped. All of these are
 * self-reported. An in-app exercise can only be marked completed once something has been written in it.
 */
export const setExperimentStatus: Action<{ id: string; status: ExperimentStatus }> = (state, p, ctx) => {
  const record = state.experiments.find((r) => r.id === p.id);
  if (!record) return refuse(state, 'not_found', 'That step is no longer saved.');
  const wrote = Object.values(record.responses).some((v) => v.trim()) || !!record.takeaway?.trim();
  if (p.status === 'completed' && record.mode === 'in_app' && !wrote) {
    return refuse(state, 'nothing_written', 'Write something in the activity first, or mark it as stopped. Opening the example is not the same as doing it.');
  }
  return ok({ ...state, experiments: state.experiments.map((r) => (r.id === p.id ? { ...r, status: p.status, updatedAt: ctx.now } : r)) });
};

export const removeExperiment: Action<{ id: string }, ExperimentRecord> = (state, p) => {
  const removed = state.experiments.find((r) => r.id === p.id);
  if (!removed) return ok(state);
  return ok({ ...state, experiments: state.experiments.filter((r) => r.id !== p.id) }, removed);
};

/** Undo for `removeExperiment`. */
export const restoreExperiment: Action<{ record: ExperimentRecord }> = (state, p) => {
  const parsed = experimentRecordSchema.safeParse(p.record);
  if (!parsed.success || state.experiments.some((r) => r.id === p.record.id)) return parsed.success ? ok(state) : refuse(state, 'invalid', 'That step could not be restored.');
  return ok({ ...state, experiments: [...state.experiments, parsed.data] });
};

// ---------------------------------------------------------------------------------------------------------
// Results the person already has. These never touch signals, priorities, batches or anything the engine reads.

/** Every reflection item built from one framework has an id under this prefix (see `composeReflection`). */
const adviceOf = (framework: FrameworkId) => (id: string) => id.startsWith(`framework:${framework}:`);

function withFramework(state: AppState, framework: FrameworkId, record: AssessmentContext[FrameworkId], now: string): AppState {
  const base: AssessmentContext = state.assessmentContext ?? { version: 1, updatedAt: now, workingGenius: null, myersBriggs: null, cliftonStrengths: null, onetInterests: null };
  const next = { ...base, [framework]: record, updatedAt: now } as AssessmentContext;
  const empty = !next.workingGenius && !next.myersBriggs && !next.cliftonStrengths && !next.onetInterests;
  return { ...state, assessmentContext: empty ? null : next };
}

export type SaveAssessmentPayload = { [F in FrameworkId]: { framework: F; input: AssessmentInputs[F] } }[FrameworkId];

/**
 * Validates and saves one framework's entry (new or edited). On any error nothing changes: the last valid
 * record and everything else stay as they were, and `error.fields` says what to fix.
 */
export const saveAssessment: Action<SaveAssessmentPayload> = (state, p, ctx) => {
  const result = validateAssessment(p.framework, p.input as never);
  if (!result.ok) return refuse(state, 'invalid_assessment', result.errors[0]!.message, result.errors);
  const previous = state.assessmentContext?.[p.framework];
  const next = withFramework(state, p.framework, result.value as AssessmentContext[FrameworkId], ctx.now);
  // An edited result is a new statement: anything hidden about the old one is shown again.
  const edited = !!previous && JSON.stringify({ ...previous, useInAdvice: 0 }) !== JSON.stringify({ ...result.value, useInAdvice: 0 });
  return ok(edited ? { ...next, hiddenAdviceIds: next.hiddenAdviceIds.filter((id) => !adviceOf(p.framework)(id)) } : next);
};

/** "Use in my reflection" on or off. The saved result stays either way. */
export const setAssessmentUse: Action<{ framework: FrameworkId; useInAdvice: boolean }> = (state, p, ctx) => {
  const record = state.assessmentContext?.[p.framework];
  if (!record) return refuse(state, 'not_found', 'There is no saved result to change.');
  return ok(withFramework(state, p.framework, { ...record, useInAdvice: p.useInAdvice } as AssessmentContext[FrameworkId], ctx.now));
};

/** What deleting a result took out: the record, and the hide choices that named it. */
export interface DeletedAssessment {
  framework: FrameworkId;
  record: AssessmentRecords[FrameworkId];
  hiddenAdviceIds?: string[];
}

/** Deletes one framework's result and every trace of it, including the ids of reflection items hidden about it. */
export const deleteAssessment: Action<{ framework: FrameworkId }, DeletedAssessment> = (state, p, ctx) => {
  const record = state.assessmentContext?.[p.framework];
  if (!record) return ok(state);
  const next = withFramework(state, p.framework, null, ctx.now);
  const hiddenAdviceIds = state.hiddenAdviceIds.filter(adviceOf(p.framework));
  return ok({ ...next, hiddenAdviceIds: state.hiddenAdviceIds.filter((id) => !adviceOf(p.framework)(id)) }, { framework: p.framework, record, hiddenAdviceIds });
};

/** Undo for `deleteAssessment`: the record comes back, and so do the hide choices that went with it. */
export const restoreAssessment: Action<DeletedAssessment> = (state, p, ctx) => {
  const next = withFramework(state, p.framework, p.record as AssessmentContext[FrameworkId], ctx.now);
  if (!assessmentContextSchema.nullable().safeParse(next.assessmentContext).success) return refuse(state, 'invalid', 'That result could not be restored.');
  const hidden = (p.hiddenAdviceIds ?? []).filter((id) => typeof id === 'string' && id.length <= 200 && adviceOf(p.framework)(id));
  return ok({ ...next, hiddenAdviceIds: [...new Set([...next.hiddenAdviceIds, ...hidden])].slice(-500) });
};

// ---------------------------------------------------------------------------------------------------------
// Advice visibility and notes

/** Hides one reflection item. The answer or result behind it is untouched. */
export const hideAdvice: Action<{ id: string }> = (state, p) =>
  state.hiddenAdviceIds.includes(p.id) || p.id.length > 200 ? ok(state) : ok({ ...state, hiddenAdviceIds: [...state.hiddenAdviceIds, p.id].slice(-500) });

export const unhideAdvice: Action<{ id: string }> = (state, p) =>
  state.hiddenAdviceIds.includes(p.id) ? ok({ ...state, hiddenAdviceIds: state.hiddenAdviceIds.filter((id) => id !== p.id) }) : ok(state);

/** A free-text note for a story (`key` = story id) or in general (`key` = "general"). Empty text removes it. Notes are never interpreted. */
export const setNote: Action<{ key: string; text: string }, { key: string; text: string }> = (state, p, ctx) => {
  if (p.text.length > LIMITS.noteText) return tooLong(state, LIMITS.noteText);
  // A note on a story that is no longer available can still be edited or removed, but not created.
  const known = p.key === 'general' || !!(ctx.index ?? catalog).story(p.key) || p.key in state.notes;
  if (!known) return refuse(state, 'unknown_story', 'That example is not available.');
  const { [p.key]: previous, ...rest } = state.notes;
  if (!p.text.trim()) return previous === undefined ? ok(state) : ok({ ...state, notes: rest }, { key: p.key, text: previous });
  return ok({ ...state, notes: { ...rest, [p.key]: p.text } });
};

/** "Things to check": location, pay, training, schedule. Shown back as the person's own questions; never a filter. */
export const setPracticalNote: Action<{ field: PracticalField; text: string }> = (state, p) => {
  if (p.text.length > LIMITS.noteText) return tooLong(state, LIMITS.noteText);
  const { [p.field]: _previous, ...rest } = state.practicalNotes;
  return ok({ ...state, practicalNotes: p.text.trim() ? { ...rest, [p.field]: p.text } : rest });
};

/** The person's own flag that an example conflicts with one of their needs. Their note, not a conclusion about the job. */
export const toggleStoryFlag: Action<{ storyId: string }> = (state, p) => {
  const flagged = state.practicalNotes.flaggedStoryIds ?? [];
  const next = flagged.includes(p.storyId) ? flagged.filter((id) => id !== p.storyId) : [...flagged, p.storyId].slice(-100);
  return ok({ ...state, practicalNotes: { ...state.practicalNotes, flaggedStoryIds: next } });
};

export const setFaithNote: Action<{ text: string }> = (state, p) => {
  if (p.text.length > LIMITS.noteText) return tooLong(state, LIMITS.noteText);
  const { faithNote: _previous, ...rest } = state;
  return ok(p.text.trim() ? { ...state, faithNote: p.text } : rest);
};
