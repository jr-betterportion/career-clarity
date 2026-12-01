import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { composeReflection } from '../rules/reflection';
import * as a from '../state/actions';
import { build, FakeStorage, fresh, richState, step } from '../testing/helpers';
import { activeSeconds, addSeconds, endSession, getSession, IDLE_MS, isStale, markSaved, newCode, record, RESEARCH_KEY, screenEvent, sessionFile, sessionMark, sessionUnwritten, setFeedback, STALE_MS, startSession, stateEvents, type LeaveOut } from './session';

const NOTHING_LEFT_OUT: LeaveOut = { assessments: false, faith: false };
const ALL_LEFT_OUT: LeaveOut = { assessments: true, faith: true };
const NOW = '2026-11-29T12:00:00.000Z';
let storage: FakeStorage;

beforeEach(() => {
  storage = new FakeStorage();
  vi.stubGlobal('localStorage', storage);
});
afterEach(() => {
  endSession();
  vi.unstubAllGlobals();
});

const start = (leaveOut = NOTHING_LEFT_OUT) => startSession({ code: 'R-TEST22', participantType: 'other', leaveOut, startedWithEarlierAnswers: false });

/** A state with a marker typed into every free-text field. */
const typed = () =>
  build(
    [
      step(a.addOwnDislike, { text: 'WORDS dislike' }),
      step(a.setWorkplaceReaction, { id: 'sc_someone_makes_time', answer: 'fine', note: 'WORDS reaction note' }),
      step(a.setNote, { key: 'general', text: 'WORDS note' }),
      step(a.setPracticalNote, { field: 'pay', text: 'WORDS pay' }),
      step(a.setFaithNote, { text: 'FAITH WORDS' }),
      step(a.saveExperiment, { description: 'WORDS plan', roleId: 'bookkeeping', takeaway: 'WORDS takeaway', responses: { '0': 'WORDS answer' } }),
      step(a.saveExperiment, { experimentId: 'worker_conversation', roleId: 'paramedic', conversation: { contact: 'CONTACT name', questions: ['WORDS question'], learned: 'WORDS learned' } }),
      step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], note: 'WORDS result note', sourceDescription: 'WORDS source', useInAdvice: true } }),
      step(a.hideAdvice, { id: 'framework:workingGenius:note' }),
      step(a.hideAdvice, { id: 'faith:prompt' }),
    ],
    richState(),
  );

describe('research mode is off unless agreed', () => {
  it('stores nothing and records nothing without a session', () => {
    expect(getSession()).toBeNull();
    expect(record({ type: 'screen', item: '/' })).toBe(-1);
    addSeconds(0, 5);
    setFeedback('missing', 'x');
    expect(storage.data.size).toBe(0);
  });

  it('keeps its record under its own key only, and erases it completely', () => {
    expect(start()).toBe(true);
    const index = record({ type: 'screen', item: '/' });
    addSeconds(index, 4);
    addSeconds(index, 2.25);
    setFeedback('missing', 'More trades');
    expect([...storage.data.keys()]).toEqual([RESEARCH_KEY]);
    expect(getSession()).toMatchObject({ code: 'R-TEST22', events: [{ type: 'screen', item: '/', seconds: 6.3 }], feedback: { missing: 'More trades' } });
    endSession();
    expect(storage.data.size).toBe(0);
    expect(getSession()).toBeNull();
  });

  it('does not start where storage refuses writes, and keeps a running record in memory when it fills up', () => {
    storage.failWrite = true;
    expect(start()).toBe(false);
    expect(getSession()).toBeNull();
    storage.failWrite = false;
    start();
    storage.failWrite = true;
    record({ type: 'screen', item: '/library' });
    expect(sessionUnwritten()).toBe(true);
    expect(getSession()!.events).toHaveLength(1);
  });

  it('makes an anonymous random code', () => {
    expect(newCode()).toMatch(/^R-[A-Z2-9]{6}$/);
    expect(newCode()).not.toBe(newCode());
  });
});

describe('the event log', () => {
  it('does not count time after the person has been idle', () => {
    expect(activeSeconds(0, 5000, 0)).toBe(5);
    expect(activeSeconds(IDLE_MS - 2000, IDLE_MS + 3000, 0)).toBe(2);
    expect(activeSeconds(10 * IDLE_MS, 10 * IDLE_MS + 5000, 0)).toBe(0);
  });

  it('names screens by public ids, without the research flag', () => {
    expect(screenEvent('/story/bookkeeping_a', '?research=1')).toEqual({ type: 'screen', item: '/story/bookkeeping_a', storyId: 'bookkeeping_a', roleId: 'bookkeeping', seconds: 0 });
    expect(screenEvent('/taster/worker_conversation/paramedic', '')).toMatchObject({ roleId: 'paramedic' });
    expect(screenEvent('/scenarios', '?s=all')).toMatchObject({ item: '/scenarios?s=all' });
  });

  it('logs answers given and changed, dislikes, tasters, comparison and scenarios, and never typed words', () => {
    const one = build([step(a.answerReaction, { featureId: 'investigate', scope: 'quality_engineer_a', answer: 'yes' })]);
    expect(stateEvents(fresh(), one)).toEqual([{ type: 'reaction', item: 'investigate', value: 'yes', storyId: 'quality_engineer_a' }]);
    const two = build([step(a.answerReaction, { featureId: 'investigate', scope: 'quality_engineer_a', answer: 'no' })], one);
    expect(stateEvents(one, two)).toEqual([{ type: 'reaction', item: 'investigate', value: 'no', previous: 'yes', storyId: 'quality_engineer_a' }]);
    expect(stateEvents(two, two)).toEqual([]);
    const events = stateEvents(fresh(), typed());
    expect(new Set(events.map((event) => event.type))).toEqual(new Set(['reaction', 'people_reaction', 'dislike', 'own_dislike', 'priorities', 'comparison', 'directions', 'set', 'taster', 'assessment', 'advice']));
    expect(JSON.stringify(events)).not.toMatch(/WORDS|CONTACT/);
  });
});

describe('the session file', () => {
  it('holds consent, code, versions, events, answers and feedback, and the next step in the person\'s words', () => {
    start();
    record(screenEvent('/story/bookkeeping_a', ''));
    setFeedback('missing', 'More trades');
    const { name, data } = sessionFile(getSession()!, typed(), NOW);
    expect(name).toBe('career-clarity-research-R-TEST22-2026-11-29-save1.json');
    expect(data).toMatchObject({ file: 'career-clarity-research', code: 'R-TEST22', participantType: 'other', savedAt: NOW, consent: { leftOut: NOTHING_LEFT_OUT }, feedback: { missing: 'More trades' } });
    expect(data.app.contentVersion).toBeTruthy();
    expect(data.events).toHaveLength(1);
    const text = JSON.stringify(data);
    expect(text).toContain('WORDS plan');
    expect(text).toContain('WORDS source');
    // Boxes the app no longer shows: what an earlier version saved in them stays out of the file.
    expect(text.match(/WORDS \w+( \w+)?/g)?.sort()).toEqual(['WORDS plan', 'WORDS source']);
    expect(text).not.toMatch(/CONTACT|FAITH/);
  });

  it('leaves out assessment results and the faith reflection when asked, without touching the app state', () => {
    start(ALL_LEFT_OUT);
    const state = typed();
    record(...stateEvents(fresh(), state));
    const before = JSON.stringify(state);
    const { data } = sessionFile(getSession()!, state, NOW);
    expect(JSON.stringify(data)).not.toMatch(/WORDS (?!plan)|CONTACT|FAITH|workingGenius|INFJ|Ideation|faith:|framework:/);
    expect(data.answers.assessmentContext).toBeNull();
    expect(data.answers.signals.length).toBeGreaterThan(0);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('numbers each save, so a later file never shares a name with an earlier one', () => {
    start();
    const first = sessionFile(getSession()!, fresh(), NOW);
    markSaved(first.name, 'mark');
    const second = sessionFile(getSession()!, fresh(), NOW);
    expect([first.data.saveNumber, second.data.saveNumber]).toEqual([1, 2]);
    expect(second.name).toBe('career-clarity-research-R-TEST22-2026-11-29-save2.json');
    expect(getSession()!.files).toEqual([first.name]);
  });

  it('leaves no trace of old typed words in hidden advice ids or advice events, and keeps the result date', () => {
    start();
    const before = build(
      [
        step(a.addOwnDislike, { text: 'WORDS dislike' }),
        step(a.setPracticalNote, { field: 'pay', text: 'WORDS pay' }),
        step(a.saveExperiment, { description: 'WORDS plan', roleId: 'bookkeeping', takeaway: 'WORDS takeaway', status: 'in_progress' }),
        step(a.saveAssessment, { framework: 'workingGenius', input: { geniuses: ['wonder'], resultDate: '1987-03-14', useInAdvice: true } }),
      ],
      richState(),
    );
    const derived = composeReflection(before).items.map((item) => item.id).filter((id) => /^(drained:own|condition:practical|next:takeaway):/.test(id));
    expect(new Set(derived.map((id) => id.split(':')[0]))).toEqual(new Set(['drained', 'condition', 'next']));
    const state = build(derived.map((id) => step(a.hideAdvice, { id })), before);
    record(...stateEvents(before, state));
    const { data } = sessionFile(getSession()!, state, NOW);
    const text = JSON.stringify(data);
    for (const id of derived) expect(text).not.toContain(id);
    expect(text).toContain('1987-03-14');
    expect(data.answers.assessmentContext?.workingGenius).toBeTruthy();
  });

  it('is asked about again only after a long pause, which time ticking on a screen does not shorten', () => {
    start();
    const index = record({ type: 'screen', item: '/' });
    vi.useFakeTimers({ now: Date.now() + STALE_MS + 1000 });
    addSeconds(index, 90); // the tick after a Mac wakes from sleep
    expect(isStale(getSession()!)).toBe(true);
    vi.useRealTimers();
    expect(isStale(getSession()!)).toBe(false);
    expect(isStale(getSession()!, Date.now() + STALE_MS + 1000)).toBe(true);
  });

  it('counts a change after saving, but not time passing', () => {
    start();
    const index = record({ type: 'screen', item: '/feedback' });
    const mark = sessionMark(getSession()!, fresh());
    addSeconds(index, 30);
    expect(sessionMark(getSession()!, fresh())).toBe(mark);
    setFeedback('missing', 'x');
    expect(sessionMark(getSession()!, fresh())).not.toBe(mark);
  });
});

describe('scripts/research-summary.mjs', () => {
  const script = fileURLToPath(new URL('../../scripts/research-summary.mjs', import.meta.url));

  it('writes feedback and story events once per session, with formula-like cells defused', () => {
    const folder = mkdtempSync(join(tmpdir(), 'research-'));
    try {
      start();
      record(screenEvent('/story/bookkeeping_a', ''), { type: 'reaction', item: 'investigate', value: 'yes', storyId: 'bookkeeping_a' }, { type: 'screen', item: '/' });
      setFeedback('missing', '=HYPERLINK("http://example.org","x")');
      setFeedback('confusing', '  @SUM(1), "quoted"\nsecond line');
      setFeedback('againWhy', '-2');
      const early = sessionFile(getSession()!, fresh(), '2026-11-29T10:00:00.000Z').data;
      const answered = build([step(a.toggleDislike, { dislikeId: 'phone_time' }), step(a.toggleDislike, { dislikeId: 'sitting' }), step(a.saveExperiment, { description: 'Ask my aunt about her week', roleId: null, status: 'planned' })]);
      const late = sessionFile(getSession()!, answered, NOW).data;
      writeFileSync(join(folder, 'a.json'), JSON.stringify(early));
      writeFileSync(join(folder, 'a (1).json'), JSON.stringify(late));
      writeFileSync(join(folder, 'broken.json'), '{nope');
      const out = execFileSync(process.execPath, [script, folder], { encoding: 'utf8', stdio: 'pipe' });
      expect(out).toContain('1 session(s)');
      const feedback = readFileSync(join(folder, 'feedback.csv'), 'utf8');
      expect(feedback).toContain(`"'=HYPERLINK(""http://example.org"",""x"")"`);
      expect(feedback).toContain(`"'  @SUM(1), ""quoted""\nsecond line"`);
      expect(feedback).toContain(`"'-2"`);
      expect(feedback.split('\r\n').filter(Boolean)).toHaveLength(2);
      // Did they name a next step, in their words, and what did they tick from past work, on which build.
      expect(feedback).toContain(`"${late.app.build}","0.0","1","false","yes","Ask my aunt about her week","phone_time | sitting"`);
      const stories = readFileSync(join(folder, 'stories.csv'), 'utf8').split('\r\n').filter(Boolean);
      expect(stories).toHaveLength(3); // the header and the two events about a story
      expect(stories[2]).toContain('"reaction","bookkeeping_a","investigate","yes"');
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  const run = (args: string[], env: Record<string, string> = {}) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
  const temp = (test: (folder: string) => void) => {
    const folder = mkdtempSync(join(tmpdir(), 'research-'));
    try {
      test(folder);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  };
  const file = (folder: string, name: string, data: object) => writeFileSync(join(folder, name), JSON.stringify(data));

  it('keeps only the newest save per code and warns about the older ones by name', () =>
    temp((folder) => {
      start();
      setFeedback('missing', 'EARLIER words');
      const first = sessionFile(getSession()!, fresh(), NOW);
      markSaved(first.name, 'mark');
      setFeedback('missing', 'later words');
      const second = sessionFile(getSession()!, fresh(), '2026-11-29T09:00:00.000Z'); // a clock set back does not win
      file(folder, first.name, first.data);
      file(folder, second.name, second.data);
      const result = run([folder]);
      expect(result.stderr).toContain(`Delete: ${first.name}`);
      const feedback = readFileSync(join(folder, 'feedback.csv'), 'utf8');
      expect(feedback).toContain('later words');
      expect(feedback).not.toContain('EARLIER');
    }));

  it('skips and reports a damaged file instead of stopping', () =>
    temp((folder) => {
      start();
      const good = sessionFile(getSession()!, fresh(), NOW);
      file(folder, good.name, good.data);
      file(folder, 'null-event.json', { ...good.data, code: 'R-BAD222', events: [null] });
      writeFileSync(join(folder, 'null.json'), 'null');
      const result = run([folder]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('1 session(s)');
      expect(result.stderr).toContain('Skipped null-event.json');
      expect(result.stderr).toContain('Skipped null.json');
    }));

  it('reads ~/career-clarity-research by default, and will not write inside a git working tree unless forced', () =>
    temp((folder) => {
      mkdirSync(join(folder, 'career-clarity-research'));
      expect(run([], { HOME: folder }).status).toBe(0);
      expect(existsSync(join(folder, 'career-clarity-research', 'feedback.csv'))).toBe(true);
      mkdirSync(join(folder, '.git'));
      mkdirSync(join(folder, 'inside'));
      const refused = run([join(folder, 'inside')]);
      expect(refused.status).toBe(1);
      expect(refused.stderr).toContain('inside a git working tree');
      expect(existsSync(join(folder, 'inside', 'feedback.csv'))).toBe(false);
      expect(run([join(folder, 'inside'), '--force']).status).toBe(0);
    }));
});
