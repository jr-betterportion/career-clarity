import { roleInSentence } from '../../rules/text';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { catalog, type Experiment, type Role } from '../../content';
import { EXPERIMENT_STATUS_LABELS } from '../../rules/reflection';
import * as actions from '../../state/actions';
import type { ExperimentStatus } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button, LinkButton } from '../components/Button';
import { SavedTextArea, SavedTextField, SelectField } from '../components/Field';
import { Page } from '../components/Page';
import { Note } from '../components/Reason';
import { ReorderList } from '../components/ReorderList';
import { StepCheckIn } from '../components/StepCheckIn';
import { NotFound } from './NotFound';

type Row = Record<string, unknown>;
const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
/** "expectedBoxes" and "draft_instruction" become "Expected boxes" and "Draft instruction". */
const humanize = (key: string) => {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};
/** Any supplied value as plain text. React renders it as text, never as markup. */
const show = (value: unknown): string => (Array.isArray(value) ? value.map(show).join(', ') || 'None' : isRow(value) ? Object.entries(value).map(([key, inner]) => `${humanize(key).toLowerCase()}: ${show(inner)}`).join('; ') : String(value));

/** A list of records as a table. Wide tables scroll inside their own named, focusable region; the page stays still. */
function RowsTable({ name, rows }: { name: string; rows: Row[] }) {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return (
    <div className="table-wrap" role="region" aria-label={name} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {humanize(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column}>{row[column] === undefined ? '' : show(row[column])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The supplied fictional materials, whatever their shape: text, numbers, lists, lists of records, small records. */
function Materials({ materials }: { materials: Experiment['materials'] }) {
  const entries = Object.entries(materials ?? {});
  if (!entries.length) return null;
  return (
    <section className="stack-sm" aria-labelledby="materials">
      <h2 id="materials">What you have to work with</h2>
      <p className="meta">All of it is made up for this task.</p>
      <dl className="materials">
        {entries.map(([key, value]) => (
          <div key={key}>
            <dt>{humanize(key)}</dt>
            <dd>
              {Array.isArray(value) && value.length > 0 && value.every(isRow) ? (
                <RowsTable name={humanize(key)} rows={value} />
              ) : Array.isArray(value) ? (
                <ul className="materials__list">
                  {value.map((item, index) => (
                    <li key={index}>{show(item)}</li>
                  ))}
                </ul>
              ) : isRow(value) ? (
                <ul className="materials__list">
                  {Object.entries(value).map(([inner, innerValue]) => (
                    <li key={inner}>
                      {humanize(inner)}: {show(innerValue)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{show(value)}</p>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface Work {
  responses: Record<string, string>;
  /** Saves one answer as it is typed. Returns the core's message when it is refused. */
  answer: (key: string, text: string) => string | undefined;
}

function Question({ experiment, index, work, label }: { experiment: Experiment; index: number; work: Work; label?: string }) {
  return <SavedTextArea label={label ?? experiment.questions[index]} hint={index === experiment.questions.length - 1 ? 'Saved as you type. There is no right answer to match.' : undefined} saved={work.responses[String(index)]} onSave={(text) => work.answer(String(index), text)} />;
}

/** Defect log: look through the rows, add up the counts different ways, then name a pattern and a question. */
function DefectLog({ experiment, work }: { experiment: Experiment; work: Work }) {
  const rows = (Array.isArray(experiment.materials?.rows) ? experiment.materials.rows : []).filter(isRow);
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((column) => column !== 'count');
  const [groupBy, setGroupBy] = useState('');
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(show(row[groupBy]), (totals.get(show(row[groupBy])) ?? 0) + (Number(row.count) || 0));
  const values = (column: string) => [...new Set(rows.map((row) => show(row[column])))].map((value) => ({ value, label: value }));
  return (
    <>
      <section className="stack" aria-labelledby="materials">
        <div className="stack-xs">
          <h2 id="materials">The defect log</h2>
          <p className="meta">Made-up product-check records.</p>
        </div>
        <RowsTable name="Defect log" rows={rows} />
        <SelectField label="Add up the counts by" hint="A quick way to look for something that repeats." placeholder="Do not add up" options={columns.map((column) => ({ value: column, label: humanize(column) }))} value={groupBy} onChange={(event) => setGroupBy(event.target.value)} />
        {groupBy && (
          <ul className="plain-list" aria-label={`Counts by ${humanize(groupBy).toLowerCase()}`}>
            {[...totals].map(([value, count]) => (
              <li key={value}>
                {humanize(groupBy)} {value}: {count} reported
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="stack" aria-labelledby="work">
        <h2 id="work">Your turn</h2>
        <fieldset className="stack-sm">
          <legend className="field-legend">{experiment.questions[0]}</legend>
          <div className="field-pair">
            {columns
              .filter((column) => column !== 'batch')
              .map((column) => (
                <SelectField key={column} label={humanize(column)} placeholder="Not chosen" options={values(column)} value={work.responses[`pattern_${column}`] ?? ''} onChange={(event) => work.answer(`pattern_${column}`, event.target.value)} />
              ))}
          </div>
          <Question experiment={experiment} index={0} work={work} label="Why that one? (optional)" />
        </fieldset>
        <Question experiment={experiment} index={1} work={work} />
      </section>
    </>
  );
}

interface Task {
  id: string;
  label: string;
  dependsOn: string[];
}

/** Dependency plan: put the tasks in order with buttons, get a gentle check, then describe what the delay changes. */
function DependencyPlan({ experiment, work }: { experiment: Experiment; work: Work }) {
  const tasks = (Array.isArray(experiment.materials?.tasks) ? experiment.materials.tasks : []).filter(isRow).map((task): Task => ({ id: String(task.id), label: String(task.label), dependsOn: Array.isArray(task.dependsOn) ? task.dependsOn.map(String) : [] }));
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const saved = (work.responses.order ?? '').split(',').filter((id) => byId.has(id));
  // Until the person moves something the list starts in reverse, so there is something to arrange.
  const order = saved.length === tasks.length ? saved : tasks.map((task) => task.id).reverse();
  const outOfOrder = order.flatMap((id, position) => byId.get(id)!.dependsOn.filter((needed) => order.indexOf(needed) > position).map((needed) => `"${byId.get(id)!.label}" comes before "${byId.get(needed)?.label ?? needed}", which it depends on.`));
  const change = experiment.materials?.change;
  return (
    <>
      <section className="stack" aria-labelledby="work">
        <div className="stack-xs">
          <h2 id="work">{experiment.questions[0]?.replace(/\.$/, '')}</h2>
          <p className="meta">Use Up and Down. Two tasks that could run side by side can go in either order.</p>
        </div>
        <ReorderList
          label="Tasks in your order"
          noun="task"
          items={order.map((id) => {
            const task = byId.get(id)!;
            return { id, name: task.label, detail: task.dependsOn.length ? `Needs: ${task.dependsOn.map((needed) => byId.get(needed)?.label ?? needed).join('; ')}` : 'Needs nothing first' };
          })}
          onMove={(id, direction) => {
            const from = order.indexOf(id);
            const next = [...order];
            next.splice(from + (direction === 'up' ? -1 : 1), 0, ...next.splice(from, 1));
            work.answer('order', next.join(','));
          }}
        />
        <div role="status">
          {outOfOrder.length ? (
            <Note icon="info" lead="A dependency to look at.">
              {outOfOrder.slice(0, 2).map((line) => (
                <p key={line}>{line}</p>
              ))}
              {outOfOrder.length > 2 && <p>There are more further down the list.</p>}
            </Note>
          ) : (
            <Note icon="check" lead="Every task now comes after what it depends on.">
              <p>There is more than one order that works.</p>
            </Note>
          )}
        </div>
      </section>
      <section className="stack" aria-labelledby="delay">
        <h2 id="delay">Then something changes</h2>
        {typeof change === 'string' && <p className="prose moment">{change}</p>}
        <Question experiment={experiment} index={1} work={work} />
      </section>
    </>
  );
}

function Guided({ experiment, work }: { experiment: Experiment; work: Work }) {
  return (
    <>
      <Materials materials={experiment.materials} />
      <section className="stack" aria-labelledby="work">
        <h2 id="work">Your turn</h2>
        {experiment.questions.map((question, index) => (
          <Question key={question} experiment={experiment} index={index} work={work} />
        ))}
      </section>
    </>
  );
}

export function Taster() {
  const { experimentId = '', roleId = '' } = useParams();
  const experiment = catalog.experiment(experimentId);
  const role = catalog.role(roleId);
  // Never another role's exercise: the activity must have been written for this role.
  if (!experiment || !role || !experiment.roleIds.includes(role.id)) {
    return (
      <NotFound title="That activity is not available">
        <p className="lead">It may have been retired, the address may be mistyped, or it was not written for that role. Anything you saved is still there.</p>
        <p>
          <Link to="/next">See your saved steps and other small steps</Link>
        </p>
      </NotFound>
    );
  }
  return <TasterView key={`${experiment.id}:${role.id}`} experiment={experiment} role={role} />;
}

function TasterView({ experiment, role }: { experiment: Experiment; role: Role }) {
  const { state, dispatch, store } = useAppState();
  const [said, setSaid] = useState('');
  const isConversation = experiment.kind === 'conversation_plan';
  const find = (experiments = state.experiments) => experiments.find((record) => record.experimentId === experiment.id && record.roleId === role.id);
  const record = find();
  const story = catalog.storiesForRole(role.id)[0];

  /** Creates the step on first use. Writing in a task starts it; writing a conversation plan keeps it a plan. */
  const write = (patch: actions.ExperimentPatch) => dispatch(actions.saveExperiment, { experimentId: experiment.id, roleId: role.id, status: isConversation ? 'planned' : 'in_progress', ...patch }).error?.message;
  const setStatus = (status: ExperimentStatus) => {
    const id = find(store.getSnapshot().state.experiments)?.id;
    return id ? dispatch(actions.setExperimentStatus, { id, status }).error?.message : 'That step is no longer saved.';
  };
  const work: Work = { responses: record?.responses ?? {}, answer: (key, text) => write({ responses: { [key]: text } }) };
  const reveal = () => {
    const error = write({});
    const id = find(store.getSnapshot().state.experiments)?.id;
    if (!error && id) dispatch(actions.revealExample, { id });
  };

  let body: ReactNode;
  if (isConversation) {
    const questions = record?.conversation?.questions?.length ? record.conversation.questions : experiment.questions;
    body = (
      <>
        <section className="stack" aria-labelledby="plan">
          <div className="stack-xs">
            <h2 id="plan">Your plan</h2>
            <p>You choose the person and you make contact. This page only keeps your plan: it does not send a message, book a time or check that a conversation happened.</p>
          </div>
          <SavedTextField label="Who could you ask, or how will you find someone?" optional hint="A name, or a step such as asking a friend's parent or a former teammate." saved={record?.conversation?.contact} onSave={(text) => write({ conversation: { contact: text } })} />
          <fieldset className="stack">
            <legend className="field-legend">Three questions to ask. Change them to fit.</legend>
            {questions.map((question, index) => (
              <SavedTextField key={index} label={`Question ${index + 1}`} saved={question} onSave={(text) => write({ conversation: { questions: questions.map((other, position) => (position === index ? text : other)) } })} />
            ))}
          </fieldset>
        </section>
      </>
    );
  } else if (experiment.kind === 'defect_log') body = <DefectLog experiment={experiment} work={work} />;
  else if (experiment.kind === 'dependency_plan') body = <DependencyPlan experiment={experiment} work={work} />;
  else body = <Guided experiment={experiment} work={work} />;

  return (
    <Page
      title={`${experiment.title}, ${role.title}`}
      heading={experiment.title}
      above={<p className="meta">A small step for the {roleInSentence(role.title)} example</p>}
      lead={
        <>
          <p className="meta">About {experiment.minutes} minutes. {isConversation ? 'A plan for a real conversation you arrange yourself.' : 'A small written task, not a simulation of the job: it cannot show the physical, people or workplace side of the work.'}</p>
          <p className="lead">{experiment.brief}</p>
        </>
      }
    >
      <div className="sections">
        {body}

        {!isConversation && (
          <section className="stack-sm" aria-labelledby="example">
            <h2 id="example">An example approach</h2>
            {record?.revealed ? (
              <Note icon="info" lead="One way to approach it.">
                <p>{experiment.exampleApproach}</p>
                <p>Looking at this is not the same as doing the task, and it is not a model answer to match.</p>
              </Note>
            ) : (
              <>
                <p>See one way someone might approach it. Opening it does not mark the task as done.</p>
                <Button onClick={reveal}>Show an example approach</Button>
              </>
            )}
          </section>
        )}

        <section className="stack" aria-labelledby="noticed">
          <div className="stack-xs">
            <h2 id="noticed">{isConversation ? 'After the conversation' : 'What you noticed'}</h2>
            <p>{isConversation ? 'Come back and record what you learned. Everything here is your own report.' : 'What matters is how the task felt, not whether you got it right. You can stop part way and still say what you noticed.'}</p>
            {record && (
              <p className="step-status">
                Status: <strong>{EXPERIMENT_STATUS_LABELS[record.status]}</strong>
              </p>
            )}
          </div>
          <StepCheckIn
            record={record}
            write={write}
            setStatus={setStatus}
            noteField={isConversation ? 'learned' : 'takeaway'}
            noteLabel={isConversation ? 'What did you learn?' : 'What would you want more of, or less of?'}
            saveLabel={isConversation ? 'Save this plan' : 'Save what you noticed'}
            primary
            withStop={!isConversation}
            defaultStatus={isConversation ? 'planned' : 'in_progress'}
          />
          {!record && (
            <div className="stack-xs">
              <Button
                variant="quiet"
                onClick={() => {
                  const result = dispatch(actions.saveExperiment, { experimentId: experiment.id, roleId: role.id, status: 'planned' });
                  setSaid(result.ok ? 'Next step saved. It is listed under Next step as planned, not started.' : (result.error?.message ?? ''));
                }}
              >
                Save this as my next step for later
              </Button>
            </div>
          )}
          <p role="status" className="saved-line">
            {said}
          </p>
        </section>

        <nav className="stack-sm" aria-label="Where to go next">
          <hr className="rule" />
          <div className="actions">
            <LinkButton to="/next">Go to Next step</LinkButton>
            {story && <LinkButton to={`/story/${story.id}`}>Read the {roleInSentence(role.title)} example</LinkButton>}
          </div>
          {!isConversation && (
            <p className="meta">
              A real person can tell you what a short task cannot. <Link to={`/taster/${catalog.conversationPlanner().id}/${role.id}`}>Plan a conversation with someone who does this</Link>
            </p>
          )}
        </nav>
      </div>
    </Page>
  );
}
