import { quoted, roleInSentence } from '../../rules/text';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { catalog } from '../../content';
import { nextStepOptions } from '../../rules/compare';
import { EXPERIMENT_STATUS_LABELS } from '../../rules/reflection';
import { worthALook } from '../../rules/taskmix';
import * as actions from '../../state/actions';
import type { ExperimentRecord } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button, LinkButton } from '../components/Button';
import { Disclosure } from '../components/Disclosure';
import { TextArea, TextField } from '../components/Field';
import { Page } from '../components/Page';
import { StepCheckIn } from '../components/StepCheckIn';
import { Note } from '../components/Reason';
import { useToast } from '../components/Toast';
import { longDate } from '../dates';

/** One saved step: what it is, where the person says they are with it, and the check-in. */
function SavedStep({ record, level: Heading = 'h3', justSaved }: { record: ExperimentRecord; level?: 'h3' | 'h4'; /** Saved a moment ago on this page: say so here, where the person is now looking. */ justSaved?: boolean }) {
  const { dispatch } = useAppState();
  const toast = useToast();
  const experiment = catalog.experiment(record.experimentId);
  const role = record.roleId ? catalog.role(record.roleId) : undefined;
  const title = experiment?.title ?? (record.mode === 'independent' ? 'A step you described' : 'An activity that is no longer available');
  const openable = experiment && role && experiment.roleIds.includes(role.id);
  const learned = record.mode === 'conversation' ? record.conversation?.learned : record.takeaway;
  return (
    <li className="card stack-sm" data-step={record.id}>
      {justSaved && (
        <Note icon="check" lead="Next step saved." role="status">
          <p>It is listed here as planned, not started.</p>
        </Note>
      )}
      <div className="stack-xs">
        <Heading className="h3" tabIndex={-1}>
          {openable ? <Link to={`/taster/${experiment.id}/${role.id}`}>{title}</Link> : title}
        </Heading>
        {role && <p className="meta">For the {roleInSentence(role.title)} example</p>}
      </div>
      <p className="step-status">
        <strong>{EXPERIMENT_STATUS_LABELS[record.status]}</strong>
        {record.date && <span>, dated {longDate(record.date)}</span>}
      </p>
      {record.description && <p>Your plan, in your words: {quoted(record.description)}</p>}
      {record.mode === 'conversation' && <p className="meta">A conversation you arrange yourself. This app did not book or send anything, and what you record is self-reported.</p>}
      {learned && <p>You wrote: {quoted(learned)}</p>}
      <Disclosure summary="Check in on this step" flush>
        <StepCheckIn
          record={record}
          noteField={record.mode === 'conversation' ? 'learned' : 'takeaway'}
          noteLabel={record.mode === 'conversation' ? 'What did you learn from the conversation?' : 'What did you learn or notice?'}
          write={(patch) => dispatch(actions.updateExperiment, { id: record.id, ...patch }).error?.message}
          setStatus={(status) => dispatch(actions.setExperimentStatus, { id: record.id, status }).error?.message}
        />
      </Disclosure>
      <div className="cluster cluster--loose">
        <Button
          variant="quiet"
          aria-label={`Remove this step: ${title}`}
          onClick={() => {
            const { removed } = dispatch(actions.removeExperiment, { id: record.id });
            if (removed) toast.show({ message: 'Removed.', undo: () => dispatch(actions.restoreExperiment, { record: removed }) });
          }}
        >
          Remove
        </Button>
      </div>
    </li>
  );
}

/** A step in the person's own words. Also the next step when no direction stands out. */
function OwnStep({ suggestion, onSaved }: { suggestion: string; onSaved: (id: string) => void }) {
  const { dispatch, store } = useAppState();
  const what = useRef<HTMLTextAreaElement>(null);
  const when = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [errors, setErrors] = useState<{ description?: string; date?: string }>({});
  const save = () => {
    const before = new Set(store.getSnapshot().state.experiments.map((record) => record.id));
    const result = dispatch(actions.saveExperiment, { description, ...(date ? { date } : {}) });
    if (!result.ok) {
      // Straight to the field that needs fixing.
      const dateWrong = result.error?.code === 'invalid_date';
      (dateWrong ? when : what).current?.focus();
      return setErrors(dateWrong ? { date: result.error?.message } : { description: result.error?.message });
    }
    setDescription('');
    setDate('');
    setErrors({});
    const created = store.getSnapshot().state.experiments.find((record) => !before.has(record.id));
    if (created) onSaved(created.id);
  };
  return (
    <div className="stack">
      <TextArea
        ref={what}
        label="What will you do?"
        hint="One small thing you can do yourself. It is saved as you wrote it."
        value={description}
        error={errors.description}
        onChange={(event) => {
          setDescription(event.target.value);
          setErrors({});
        }}
      />
      <Button variant="quiet" onClick={() => setDescription(suggestion)}>
        Fill in a suggestion
      </Button>
      <TextField ref={when} label="Date" optional type="date" hint="The day you plan to do it." value={date} error={errors.date} onChange={(event) => setDate(event.target.value)} />
      <div className="actions">
        <Button variant="primary" main onClick={save}>
          Save next step
        </Button>
      </div>
    </div>
  );
}

const DONE = new Set(['completed', 'stopped']);
/** More saved steps than this and the list is grouped by role, with finished and stopped ones folded away. */
const MANY = 3;

export function NextStep() {
  const { state } = useAppState();
  const records = [...state.experiments].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  // After "Save next step": the saved card is brought into view and focused, and says it was saved.
  const [savedId, setSavedId] = useState<string>();
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!savedId) return;
    const card = list.current?.querySelector<HTMLElement>(`[data-step="${CSS.escape(savedId)}"]`);
    card?.scrollIntoView({ block: 'center' });
    card?.querySelector<HTMLElement>('h3, h4')?.focus({ preventScroll: true });
  }, [savedId]);
  const many = records.length > MANY;
  const open = many ? records.filter((record) => !DONE.has(record.status) || record.id === savedId) : records;
  const done = many ? records.filter((record) => !open.includes(record)) : [];
  const groupName = (record: ExperimentRecord) => (record.roleId ? (catalog.role(record.roleId)?.title ?? 'A role that is no longer available') : 'Steps of your own');
  const groups = [...new Set(open.map(groupName))].map((name) => ({ name, records: open.filter((record) => groupName(record) === name) }));
  const cards = (items: ExperimentRecord[], level?: 'h3' | 'h4') => (
    <ul className="stack">
      {items.map((record) => (
        <SavedStep key={record.id} record={record} level={level} justSaved={record.id === savedId} />
      ))}
    </ul>
  );
  const statusOf = (experimentId: string, roleId: string) => state.experiments.find((record) => record.experimentId === experimentId && record.roleId === roleId)?.status;

  // Only roles the person chose, is comparing, or that their own answers point to. Each offers its own taster and a conversation.
  const why = new Map<string, string>();
  for (const id of state.directions ?? []) why.set(id, 'A direction you chose');
  for (const id of state.comparison) {
    const roleId = catalog.story(id)?.roleId;
    if (roleId && !why.has(roleId)) why.set(roleId, 'One of the examples you are comparing');
  }
  for (const record of state.experiments) if (record.roleId && !why.has(record.roleId)) why.set(record.roleId, 'A role you saved a step for');
  // Suggestions only fill the gap when the person has not picked anything themselves, and only a few.
  if (why.size === 0) for (const item of worthALook(state).items.slice(0, 3)) why.set(item.roleId, 'Worth a look, from what you said');
  const roles = [...why.keys()].flatMap((id) => catalog.role(id) ?? []);
  const planner = catalog.conversationPlanner();
  const suggestion = `Ask someone I know about their work: "${planner.questions[1]}"`;

  return (
    <Page title="Next step" lead={<p className="lead">One small thing to try or ask. It is a way to learn something, not a commitment.</p>}>
      <div className="sections">
        <div className="actions">
          <LinkButton to="/reflection" main>
            See your reflection
          </LinkButton>
        </div>
        <section className="stack" aria-labelledby="saved" ref={list}>
          <h2 id="saved">{records.length ? 'Your saved steps' : 'No next step yet'}</h2>
          {many ? (
            <>
              {groups.map((group) => (
                <section key={group.name} className="stack-sm">
                  <h3>{group.name}</h3>
                  {cards(group.records, 'h4')}
                </section>
              ))}
              {done.length > 0 && (
                <Disclosure summary={`Completed and stopped steps (${done.length})`} flush>
                  {cards(done, 'h4')}
                </Disclosure>
              )}
            </>
          ) : records.length ? (
            cards(records)
          ) : (
            <p>{roles.length ? 'Pick one small step below. Opening one does not commit you to anything.' : 'You can still choose one small step below, even with no direction in mind.'}</p>
          )}
        </section>

        {roles.length > 0 ? (
          <section className="stack" aria-labelledby="options">
            <div className="stack-xs">
              <h2 id="options">Small steps for the roles you are looking at</h2>
              <p>Each role has its own short task and a conversation you can plan. A written task only shows a small part of the work, so a real conversation is worth planning too.</p>
            </div>
            {roles.map((role) => (
              <section key={role.id} className="stack-sm">
                <div className="stack-xs">
                  <h3>{role.title}</h3>
                  <p className="meta">{why.get(role.id)}</p>
                </div>
                <ul className="link-list">
                  {nextStepOptions(role.id).map((experiment) => {
                    const status = statusOf(experiment.id, role.id);
                    const about = experiment.kind === 'conversation_plan' ? 'Plan who to ask and what to ask. Nothing is sent or booked.' : `A task with made-up materials. About ${experiment.minutes} minutes.`;
                    return (
                      <li key={experiment.id}>
                        <Link to={`/taster/${experiment.id}/${role.id}`}>
                          <span>{experiment.title}</span>
                          <span className="meta">{status ? `${EXPERIMENT_STATUS_LABELS[status]}. ` : ''}{about}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            <p className="meta">
              Looking for a different role? Open any example in the <Link to="/library">library</Link> and use "Ways to look closer".
            </p>
          </section>
        ) : (
          <section className="stack-sm" aria-labelledby="options">
            <h2 id="options">No direction stands out yet</h2>
            <p>A useful next step can be about the uncertainty itself: read an example from a kind of work you would normally pass over, or ask someone one question about their day.</p>
            <ul className="link-list">
              <li>
                <Link to="/library">
                  <span>Read an example you would normally pass over</span>
                  <span className="meta">Notice one specific reaction. That is enough.</span>
                </Link>
              </li>
              <li>
                <Link to="/scenarios">
                  <span>React to a team or leadership scenario</span>
                  <span className="meta">What drains you at work is a clue in itself.</span>
                </Link>
              </li>
            </ul>
          </section>
        )}

        <section className="stack" aria-labelledby="own">
          <div className="stack-xs">
            <h2 id="own">A step of your own</h2>
            <p>Describe something you will do yourself, such as a visit, a question for someone you know or a class to sit in on. The app records it; it does not arrange anything.</p>
          </div>
          <OwnStep suggestion={suggestion} onSaved={setSavedId} />
        </section>

      </div>
    </Page>
  );
}
