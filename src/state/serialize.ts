// Reading and writing the state document as text: storage, JSON backup export and import validation.
import { catalog, type ContentIndex } from '../content';
import { GLOBAL_SCOPE } from '../rules/engine';
import { APP_ID, LIMITS, SCHEMA_VERSION, stateSchema, type AppState } from './schema';

export type ParseErrorCode = 'too_large' | 'invalid_json' | 'not_a_backup' | 'unsupported_version' | 'wrong_shape';
export type ParseResult = { ok: true; state: AppState } | { ok: false; code: ParseErrorCode; message: string };

const UNCHANGED = 'Your current answers are unchanged.';

/**
 * Validates text as a version-1 state document. Unknown keys are dropped, so imported "derived" data (rankings,
 * reasons, advice) is never trusted: those are always recomputed. Text lengths and list sizes are bounded.
 */
export function parseStateDocument(text: string): ParseResult {
  if (text.length > LIMITS.importMaxChars) {
    return { ok: false, code: 'too_large', message: `That file is too large to be a Career Clarity backup (the limit is ${LIMITS.importMaxChars / 1_000_000} MB). ${UNCHANGED}` };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, code: 'invalid_json', message: `That file is not a Career Clarity backup. ${UNCHANGED}` };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw) || (raw as { app?: unknown }).app !== APP_ID) {
    return { ok: false, code: 'not_a_backup', message: `That file is not a Career Clarity backup. ${UNCHANGED}` };
  }
  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (version !== SCHEMA_VERSION) {
    return { ok: false, code: 'unsupported_version', message: `That backup uses format version ${JSON.stringify(version) ?? 'unknown'}, which this version of Career Clarity cannot read (it reads version ${SCHEMA_VERSION}). ${UNCHANGED}` };
  }
  const parsed = stateSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, code: 'wrong_shape', message: `That backup has a part this app cannot read (${issue?.path.join('.') || 'file'}). ${UNCHANGED}` };
  }
  return { ok: true, state: parsed.data };
}

/** The full progress backup: the state document itself, including saved results the person left out of their advice. */
export function exportJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export interface StateSummary {
  updatedAt: string;
  reactions: number;
  dislikes: number;
  peopleReactions: number;
  savedResults: number;
  nextSteps: number;
  directions: number;
  notes: number;
  isEmpty: boolean;
}

/** Counts for the import dialog ("what is on this browser now and what the file holds"). */
export function summarizeState(state: AppState): StateSummary {
  const context = state.assessmentContext;
  const summary = {
    updatedAt: state.updatedAt,
    reactions: state.signals.length,
    dislikes: (state.dislikes?.ticked.length ?? 0) + (state.dislikes?.own.length ?? 0),
    peopleReactions: Object.keys(state.workplaceReactions ?? {}).length,
    savedResults: context ? [context.workingGenius, context.myersBriggs, context.cliftonStrengths, context.onetInterests].filter(Boolean).length : 0,
    nextSteps: state.experiments.length,
    directions: state.directions?.length ?? 0,
    notes: Object.keys(state.notes).length + Object.values(state.practicalNotes).filter((v) => typeof v === 'string').length + (state.faithNote ? 1 : 0),
  };
  return { ...summary, isEmpty: holdsNothing(state) };
}

const DOCUMENT_FIELDS = new Set(['app', 'schemaVersion', 'contentVersion', 'revision', 'updatedAt']);
const isBlank = (value: unknown): boolean =>
  value === null || value === undefined || value === '' || (typeof value === 'object' && Object.values(value).every(isBlank));

/**
 * True only when the document equals a fresh one apart from its revision and timestamp: every field that can hold
 * something the person did (stories opened, a comparison, hidden items, priorities, anything added later) is blank.
 */
function holdsNothing(state: AppState): boolean {
  return Object.entries(state).every(([key, value]) => DOCUMENT_FIELDS.has(key) || isBlank(value));
}

export interface UnavailableReferences {
  storyIds: string[];
  featureIds: string[];
  roleIds: string[];
  experimentIds: string[];
  dislikeIds: string[];
  workplaceIds: string[];
  count: number;
}

/**
 * Ids in the state that the current content no longer has. They are kept as historical records and shown as
 * unavailable; they are never attached to a different story and never scored.
 */
export function findUnavailableReferences(state: AppState, index: ContentIndex = catalog): UnavailableReferences {
  const missing = (ids: Iterable<string>, known: (id: string) => unknown) => [...new Set(ids)].filter((id) => !known(id));
  const refs = {
    storyIds: missing(
      [
        ...state.signals.map((s) => s.scope).filter((scope) => scope !== GLOBAL_SCOPE),
        ...state.batches.flatMap((b) => b.storyIds),
        ...state.seenStoryIds,
        ...state.comparison,
        ...Object.keys(state.notes).filter((key) => key !== 'general'),
        ...(state.practicalNotes.flaggedStoryIds ?? []),
      ],
      index.story,
    ),
    featureIds: missing([...state.signals.map((s) => s.featureId), ...state.priorities], index.feature),
    roleIds: missing([...(state.directions ?? []), ...state.experiments.flatMap((e) => e.roleId ?? [])], index.role),
    experimentIds: missing(state.experiments.map((e) => e.experimentId).filter((id) => id !== 'independent'), index.experiment),
    dislikeIds: missing(state.dislikes?.ticked ?? [], index.dislike),
    workplaceIds: missing(Object.keys(state.workplaceReactions ?? {}), index.reactionTarget),
  };
  return { ...refs, count: Object.values(refs).reduce((sum, ids) => sum + ids.length, 0) };
}
