// Research mode (docs/FOUNDER_DECISIONS_REV4.md, 2026-11-29): a consented session record that stays in this browser
// until it is saved as a file. Off unless someone agreed on the `/?research=1` screen. It has its own storage key and
// is never part of the saved app state. Nothing here sends anything anywhere.
import { useSyncExternalStore } from 'react';
import { catalog, content } from '../content';
import { SCHEMA_VERSION, type AppState } from '../state/schema';

export const RESEARCH_KEY = 'careerClarity:research:v1';
/** Typing and scrolling stop counting as time spent after this long without either. */
export const IDLE_MS = 90_000;
/** A session untouched this long may now be in front of someone else, so the app asks before going on. */
export const STALE_MS = 30 * 60_000;
const MAX_EVENTS = 5000;

export const PARTICIPANT_TYPES = [
  { value: 'founder', label: 'Founder' },
  { value: 'job_holder', label: 'I do one of these jobs, or know one well' },
  { value: 'career_counselor', label: 'Career counselor' },
  { value: 'student_or_missionary', label: 'Student or missionary' },
  { value: 'other', label: 'Other' },
] as const;
export type ParticipantType = (typeof PARTICIPANT_TYPES)[number]['value'];

export interface LeaveOut {
  ownWords: boolean;
  assessments: boolean;
  faith: boolean;
}
export const LEAVE_OUT_ITEMS: { id: keyof LeaveOut; label: string }[] = [
  { id: 'ownWords', label: 'Words I type in the app, such as notes and task answers. Still saved: your feedback at the end, next step dates and any result you enter, without its notes' },
  { id: 'assessments', label: 'Results from other assessments that I enter' },
  { id: 'faith', label: 'Anything I write in the faith reflection' },
];

export interface ResearchEvent {
  at: string;
  type: string;
  item?: string;
  value?: string;
  previous?: string;
  reason?: string;
  storyId?: string;
  roleId?: string;
  /** Active seconds on a screen. */
  seconds?: number;
}

export interface Session {
  version: 1;
  code: string;
  participantType: ParticipantType;
  leaveOut: LeaveOut;
  agreedAt: string;
  /** The browser already held answers when this person agreed, so the file may hold someone else's. */
  startedWithEarlierAnswers: boolean;
  /** When the person last did something that was recorded. Time ticking on a screen does not move it. */
  lastAt: string;
  events: ResearchEvent[];
  feedback: Record<string, string>;
  /** Every file name a download was started for, oldest first. Nothing here can erase those files. */
  files: string[];
  /** The last of them, and what the session looked like then. Clearing is offered only while `mark` still matches. */
  saved: { file: string; mark: string } | null;
}

/** Random, and tied to nothing about the person. No letters or digits that read alike. */
export function newCode(): string {
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return `R-${[...globalThis.crypto.getRandomValues(new Uint8Array(6))].map((n) => letters[n % letters.length]).join('')}`;
}

// ---------------------------------------------------------------------------------------------------------
// Storage

const listeners = new Set<() => void>();
let cache: { raw: string | null; session: Session | null } = { raw: null, session: null };
/** Holds the record in this tab when storage refuses a write, so it can still be saved to a file. */
let unwritten: Session | null = null;

function parse(raw: string | null): Session | null {
  try {
    const value = JSON.parse(raw ?? 'null') as Session | null;
    return value?.version === 1 && typeof value.code === 'string' && Array.isArray(value.events) ? value : null;
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  if (unwritten) return unwritten;
  let raw: string | null = null;
  try {
    raw = globalThis.localStorage.getItem(RESEARCH_KEY);
  } catch {
    // blocked storage: research mode cannot start there
  }
  if (raw !== cache.raw) cache = { raw, session: parse(raw) };
  return cache.session;
}

/** True when the record could not be written and lives in this tab only. */
export const sessionUnwritten = () => unwritten !== null;

const publish = () => listeners.forEach((listener) => listener());

function write(session: Session, acted = true): boolean {
  if (acted) session = { ...session, lastAt: new Date().toISOString() };
  try {
    globalThis.localStorage.setItem(RESEARCH_KEY, JSON.stringify(session));
    unwritten = null;
  } catch {
    unwritten = session;
  }
  publish();
  return unwritten === null;
}

function update(change: (session: Session) => Session, acted = true) {
  const session = getSession();
  if (session) write(change(session), acted);
}

export function startSession(input: Pick<Session, 'code' | 'participantType' | 'leaveOut' | 'startedWithEarlierAnswers'>): boolean {
  const at = new Date().toISOString();
  const ok = write({ version: 1, ...input, agreedAt: at, lastAt: at, events: [], feedback: {}, files: [], saved: null });
  if (!ok) endSession(); // a session that would vanish on reload is not started
  return ok;
}

/**
 * Erases the research record; the app's own answers are not touched here, so delete those first.
 * The key is written and then removed, so every other open tab hears of it (`ResearchGate`) even with no session.
 */
export function endSession() {
  unwritten = null;
  try {
    globalThis.localStorage.setItem(RESEARCH_KEY, 'erased');
  } catch {
    // full storage: removing an existing record below still tells the other tabs
  }
  try {
    globalThis.localStorage.removeItem(RESEARCH_KEY);
  } catch {
    // nothing could have been written either
  }
  publish();
}

/** Erases the answers and the record, then loads afresh, so nothing is left in memory or behind an Undo. */
export function eraseAll(deleteAnswers: () => void, to: string) {
  deleteAnswers();
  endSession();
  window.location.replace(to);
}

export const isStale = (session: Session, now = Date.now()) => now - Date.parse(session.lastAt) > STALE_MS;

/** Keeps a session the person said is still theirs from being asked about again straight away. */
export const touchSession = () => update((session) => session);

/** Said wherever erasing or saving again is offered. */
export const downloadsNote = (files: string[]) => (files.length ? `Files already downloaded are not erased or changed. Delete them yourself: ${files.join(', ')}.` : '');

/** Returns the new event's position, for adding time to it later. Does nothing without a session. */
export function record(...events: Omit<ResearchEvent, 'at'>[]): number {
  const session = getSession();
  if (!session || !events.length || session.events.length >= MAX_EVENTS) return -1;
  const at = new Date().toISOString();
  write({ ...session, events: [...session.events, ...events.map((event) => ({ at, ...event }))] });
  return session.events.length;
}

export function addSeconds(index: number, seconds: number) {
  if (seconds <= 0) return;
  update((session) => ({ ...session, events: session.events.map((event, i) => (i === index ? { ...event, seconds: Math.round(((event.seconds ?? 0) + seconds) * 10) / 10 } : event)) }), false);
}

export const setFeedback = (key: string, value: string) => update((session) => ({ ...session, feedback: { ...session.feedback, [key]: value } }));
export const setLeaveOut = (leaveOut: LeaveOut) => update((session) => ({ ...session, leaveOut }));
export const markSaved = (file: string, mark: string) => update((session) => ({ ...session, files: [...session.files, file], saved: { file, mark } }));

export function useResearch(): Session | null {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', listener);
    };
  }, getSession);
}

// ---------------------------------------------------------------------------------------------------------
// What gets logged

/** The part of `from`..`to` that counts: nothing past `IDLE_MS` after the last key, click or scroll. */
export const activeSeconds = (from: number, to: number, lastInput: number) => Math.max(0, Math.min(to, lastInput + IDLE_MS) - from) / 1000;

/** The screen event for an address. Addresses carry public ids only; library searches never reach them. */
export function screenEvent(pathname: string, search: string): Omit<ResearchEvent, 'at'> {
  const params = new URLSearchParams(search);
  params.delete('research');
  const query = params.toString();
  const [, first, second, third] = pathname.split('/');
  const story = first === 'story' ? catalog.story(second ?? '') : undefined;
  const roleId = story?.roleId ?? (first === 'taster' ? third : undefined);
  return { type: 'screen', item: query ? `${pathname}?${query}` : pathname, ...(story ? { storyId: story.id } : {}), ...(roleId ? { roleId } : {}), seconds: 0 };
}

type Change = Omit<ResearchEvent, 'at'>;

function changes<T>(before: Map<string, T>, after: Map<string, T>, each: (key: string, previous: T | undefined, next: T | undefined) => Change | null): Change[] {
  return [...new Set([...before.keys(), ...after.keys()])].flatMap((key) => each(key, before.get(key), after.get(key)) ?? []);
}

const set = (values: readonly string[]) => new Map(values.map((value) => [value, true]));

/** What the person did between two saved states. Ids and choices only: nothing they typed is ever copied. */
export function stateEvents(before: AppState, after: AppState): Change[] {
  const signals = (state: AppState) => new Map(state.signals.map((signal) => [`${signal.scope}|${signal.featureId}`, signal]));
  const people = (state: AppState) => new Map(Object.entries(state.workplaceReactions ?? {}));
  const steps = (state: AppState) => new Map(state.experiments.map((step) => [step.id, step]));
  const results = (state: AppState) => new Map(Object.entries(state.assessmentContext ?? {}).filter(([key, value]) => key !== 'version' && key !== 'updatedAt' && value));
  const list = (type: string, a: readonly string[], b: readonly string[]): Change[] => (a.join() === b.join() ? [] : [{ type, value: b.join(' ') }]);
  const toggles = (type: string, on: string, off: string, a: readonly string[], b: readonly string[]) => changes(set(a), set(b), (item, was, is) => (was === is ? null : { type, item, value: is ? on : off }));
  const currentSet = (state: AppState) => state.batches.find((batch) => batch.id === state.currentBatchId);
  const setBefore = currentSet(before);
  const setAfter = currentSet(after);

  return [
    ...changes(signals(before), signals(after), (key, was, is) => {
      if (was?.answer === is?.answer && was?.reason === is?.reason) return null;
      const [scope, featureId] = key.split('|') as [string, string];
      return { type: 'reaction', item: featureId, value: is?.answer ?? 'cleared', ...(was ? { previous: was.answer } : {}), ...(is?.reason ? { reason: is.reason } : {}), ...(scope === 'global' ? {} : { storyId: scope }) };
    }),
    ...changes(people(before), people(after), (id, was, is) => {
      if (was?.answer === is?.answer) return null;
      const target = catalog.reactionTarget(id);
      return { type: 'people_reaction', item: id, value: is?.answer ?? 'cleared', ...(was ? { previous: was.answer } : {}), ...(target && 'storyId' in target ? { storyId: target.storyId } : {}) };
    }),
    ...toggles('dislike', 'ticked', 'unticked', before.dislikes?.ticked ?? [], after.dislikes?.ticked ?? []),
    ...toggles('own_dislike', 'added', 'removed', before.dislikes?.own.map((own) => own.id) ?? [], after.dislikes?.own.map((own) => own.id) ?? []),
    ...list('priorities', before.priorities, after.priorities),
    ...list('comparison', before.comparison, after.comparison),
    ...list('directions', before.directions ?? [], after.directions ?? []),
    ...list('set', setBefore?.storyIds ?? [], setAfter?.storyIds ?? []),
    ...(setAfter?.endedAt && !setBefore?.endedAt ? [{ type: 'set_ended' }] : []),
    ...changes(steps(before), steps(after), (_, was, is) => {
      const step = (is ?? was)!;
      const value = !is ? 'removed' : was?.status !== is.status ? is.status : is.revealed && !was?.revealed ? 'example_opened' : null;
      return value ? { type: 'taster', item: step.experimentId, value, ...(was ? { previous: was.status } : {}), ...(step.roleId ? { roleId: step.roleId } : {}) } : null;
    }),
    ...changes(results(before), results(after), (item, was, is) => (JSON.stringify(was) === JSON.stringify(is) ? null : { type: 'assessment', item, value: is ? 'saved' : 'removed' })),
    ...toggles('advice', 'hidden', 'shown', before.hiddenAdviceIds, after.hiddenAdviceIds),
  ];
}

// ---------------------------------------------------------------------------------------------------------
// The session file

/** Advice ids that end in a hash of words the person typed. */
const TYPED_ADVICE = /^(drained:own|condition:practical|next:takeaway):/;

/** The app's answers as they go into the file. A contact name in a conversation plan never does. */
function answersFor(state: AppState, leaveOut: LeaveOut): AppState {
  const answers = structuredClone(state);
  for (const step of answers.experiments) delete step.conversation?.contact;
  if (leaveOut.ownWords) {
    if (answers.dislikes) answers.dislikes.own = [];
    for (const reaction of Object.values(answers.workplaceReactions ?? {})) delete reaction.note;
    for (const step of answers.experiments) {
      step.responses = {};
      delete step.takeaway;
      delete step.description;
      delete step.conversation;
    }
    answers.notes = {};
    answers.practicalNotes = { flaggedStoryIds: answers.practicalNotes.flaggedStoryIds };
    delete answers.faithNote;
    answers.hiddenAdviceIds = answers.hiddenAdviceIds.filter((id) => !TYPED_ADVICE.test(id));
    const context = answers.assessmentContext;
    for (const result of [context?.workingGenius, context?.myersBriggs, context?.cliftonStrengths, context?.onetInterests]) {
      if (!result) continue;
      delete result.note;
      delete result.sourceDescription;
      delete result.resultDate;
      if ('originalEntry' in result) {
        result.originalEntry = result.typeCode;
        delete result.suffix;
      }
    }
  }
  if (leaveOut.assessments) {
    answers.assessmentContext = null;
    answers.hiddenAdviceIds = answers.hiddenAdviceIds.filter((id) => !id.startsWith('framework:'));
  }
  if (leaveOut.faith) {
    delete answers.faithNote;
    answers.hiddenAdviceIds = answers.hiddenAdviceIds.filter((id) => !id.startsWith('faith:'));
  }
  return answers;
}

export function sessionFile(session: Session, state: AppState, now: string) {
  const { leaveOut } = session;
  const saveNumber = session.files.length + 1;
  const kept = (event: ResearchEvent) =>
    !(leaveOut.ownWords && event.type === 'advice' && TYPED_ADVICE.test(event.item ?? '')) &&
    !(leaveOut.assessments && (event.type === 'assessment' || event.item?.startsWith('framework:'))) && !(leaveOut.faith && event.item?.startsWith('faith:'));
  return {
    name: `career-clarity-research-${session.code}-${now.slice(0, 10)}-save${saveNumber}.json`,
    data: {
      file: 'career-clarity-research',
      fileVersion: 1,
      app: { contentVersion: content.contentVersion, stateSchemaVersion: SCHEMA_VERSION },
      code: session.code,
      participantType: session.participantType,
      consent: { agreedAt: session.agreedAt, leftOut: leaveOut, startedWithEarlierAnswers: session.startedWithEarlierAnswers },
      savedAt: now,
      saveNumber,
      events: session.events.filter(kept),
      answers: answersFor(state, leaveOut),
      feedback: session.feedback,
    },
  };
}

/** Changes when anything that would go into the file changes. Time ticking on the current screen does not count. */
export const sessionMark = (session: Session, state: AppState) => JSON.stringify([state.revision, state.updatedAt, session.events.length, session.feedback, session.leaveOut]);
