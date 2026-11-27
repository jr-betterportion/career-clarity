import { useState } from 'react';
import { Link } from 'react-router';
import { catalog } from '../../content';
import { nextStepOptions } from '../../rules/compare';
import { EXPERIMENT_STATUS_LABELS } from '../../rules/reflection';
import { worthALook } from '../../rules/taskmix';
import * as actions from '../../state/actions';
import type { ExperimentRecord } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { Disclosure } from '../components/Disclosure';
import { TextArea, TextField } from '../components/Field';
import { Page } from '../components/Page';
import { StepCheckIn } from '../components/StepCheckIn';
import { useToast } from '../components/Toast';

/** One saved step: what it is, where the person says they are with it, and the check-in. */
function SavedStep({ record }: { record: ExperimentRecord }) {
  const { dispatch } = useAppState();
  const toast = useToast();
  const experiment = catalog.experiment(record.experimentId);
  const role = record.roleId ? catalog.role(record.roleId) : undefined;
  const title = experiment?.title ?? (record.mode === 'independent' ? 'A step you described' : 'An activity that is no longer available');
  const openable = experiment && role && experiment.roleIds.includes(role.id);
  const learned = record.mode === 'conversation' ? record.conversation?.learned : record.takeaway;
  return (
    <li className="card stack-sm">
      <div className="stack-xs">
        <h3>{openable ? <Link to={`/taster/${experiment.id}/${role.id}`}>{title}</Link> : title}</h3>
        {role && <p className="meta">For the {role.title} example</p>}
      </div>
      <p className="step-status">
        <strong>{EXPERIMENT_STATUS_LABELS[record.status]}</strong>
        {record.date && <span>, dated {record.date}</span>}
      </p>
      {record.description && <p>Your plan, in your words: "{record.description}"</p>}
      {record.mode === 'conversation' && <p className="meta">A conversation you arrange yourself. This app did not book or send anything, and what you record is self-reported.</p>}
      {learned && <p>You wrote: "{learned}"</p>}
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
function OwnStep({ suggestion }: { suggestion: string }) {
  const { dispatch } = useAppState();
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [errors, setErrors] = useState<{ description?: string; date?: string }>({});
  const [said, setSaid] = useState('');
  const save = () => {
    const result = dispatch(actions.saveExperiment, { description, ...(date ? { date } : {}) });
    if (!result.ok) return setErrors(result.error?.code === 'invalid_date' ? { date: result.error.message } : { description: result.error?.message });
    setDescription('');
    setDate('');
    setErrors({});
    setSaid('Next step saved. It is listed above as planned, not started.');
  };
  return (
    <div className="stack">
      <TextArea
        label="What will you do?"
        hint="One small thing you can do yourself. It is saved as you wrote it."
        value={description}
        error={errors.description}
        onChange={(event) => {
          setDescription(event.target.value);
          setErrors({});
          setSaid('');
        }}
      />
      <Button variant="quiet" onClick={() => setDescription(suggestion)}>
        Fill in a suggestion
      </Button>
      <TextField label="Date" optional type="date" hint="The day you plan to do it." value={date} error={errors.date} onChange={(event) => setDate(event.target.value)} />
      <div className="actions">
        <Button variant="primary" main onClick={save}>
          Save next step
        </Button>
      </div>
      <p role="status" className="saved-line">
        {said}
      </p>
    </div>
  );
}

export function NextStep() {
  const { state } = useAppState();
  const records = [...state.experiments].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const statusOf = (experimentId: string, roleId: string) => state.experiments.find((record) => record.experimentId === experimentId && record.roleId === roleId)?.status;

  // Only roles the person chose, is comparing, or that their own answers point to. Each offers its own taster and a conversation.
  const why = new Map<string, string>();
  for (const id of state.directions ?? []) why.set(id, 'A direction you chose');
  for (const id of state.comparison) {
    const roleId = catalog.story(id)?.roleId;
    if (roleId && !why.has(roleId)) why.set(roleId, 'One of the examples you are comparing');
  }
  // Suggestions only fill the gap when the person has not picked anything themselves, and only a few.
  if (why.size === 0) for (const item of worthALook(state).items.slice(0, 3)) why.set(item.roleId, 'Worth a look, from what you said');
  const roles = [...why.keys()].flatMap((id) => catalog.role(id) ?? []);
  const planner = catalog.conversationPlanner();
  const suggestion = `Ask someone I know about their work: "${planner.questions[1]}"`;

  return (
    <Page title="Next step" lead={<p className="lead">One small thing to try or ask. It is a way to learn something, not a commitment.</p>}>
      <div className="sections">
        <section className="stack" aria-labelledby="saved">
          <h2 id="saved">{records.length ? 'Your saved steps' : 'No next step yet'}</h2>
          {records.length ? (
            <ul className="stack">
              {records.map((record) => (
                <SavedStep key={record.id} record={record} />
              ))}
            </ul>
          ) : (
            <p>{roles.length ? 'Pick one small step below. Opening one does not commit you to anything.' : 'You can still choose one small step below, even with no direction in mind.'}</p>
          )}
        </section>

        {roles.length > 0 ? (
          <section className="stack" aria-labelledby="options">
            <div className="stack-xs">
              <h2 id="options">Small steps for the roles you are looking at</h2>
              <p>Each role has its own ten-minute task and a conversation you can plan. A written task is a small proxy, so a real conversation is worth planning too.</p>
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
            <p>That is a real result, not a gap to hide. A useful next step can be about the uncertainty itself: read an example from a kind of work you would normally pass over, or ask someone one question about their day.</p>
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
          <OwnStep suggestion={suggestion} />
        </section>
      </div>
    </Page>
  );
}
