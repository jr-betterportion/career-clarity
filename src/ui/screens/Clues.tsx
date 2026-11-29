import { lowerFirst, roleInSentence } from '../../rules/text';
import { quoted } from '../../rules/text';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { catalog, content } from '../../content';
import { assessmentConfig } from '../../rules/assessments';
import { comparisonCandidates } from '../../rules/compare';
import { activePriorities, eligiblePriorityFeatureIds, summarizeInsights, type Insight, type InsightEntry } from '../../rules/engine';
import * as actions from '../../state/actions';
import { PRACTICAL_FIELDS, type PracticalField } from '../../state/schema';
import { findUnavailableReferences, summarizeState } from '../../state/serialize';
import { useAppState } from '../../state/useAppState';
import { AssessmentIntake } from '../components/AssessmentIntake';
import { Button, LinkButton } from '../components/Button';
import { Disclosure, Fold } from '../components/Disclosure';
import { DislikesEditor } from '../components/DislikesEditor';
import { EmptyArt } from '../art/Art';
import { EmptyState } from '../components/EmptyState';
import { SavedTextArea, SelectField } from '../components/Field';
import { Page } from '../components/Page';
import { ReorderList } from '../components/ReorderList';
import { useToast } from '../components/Toast';
import { WORKPLACE_OPTIONS } from '../components/WorkplaceReactionGroup';
import { WorthALook } from '../components/WorthALook';
import { useMedia, WIDE } from '../useMedia';

/** Where an answer was given, so "Change" goes back to the same question. Public ids and positions only. */
function changeLink(insight: Insight, entry: InsightEntry): string | null {
  if (entry.storyId) return catalog.story(entry.storyId) ? `/story/${entry.storyId}` : null;
  if (insight.type === 'activity') return `/questions?step=activities&n=${content.activityFeatures.findIndex((feature) => feature.id === insight.featureId) + 1}`;
  return `/questions?step=conditions&n=${content.contextDimensions.findIndex((dimension) => dimension.features.some((feature) => feature.id === insight.featureId)) + 1}`;
}

/** A skipped question was not "said": word it as what happened. Everything else is the core's own sentence. */
const answerText = (entry: InsightEntry) => entry.text.replace(/^You said Skipped/, 'You skipped this');

/**
 * One group of answers. Each activity or condition is one row, with every answer about it underneath: the general
 * one first, then each example. The group folds away on a phone; an empty group says so in one line.
 */
function Bucket({ title, insights, empty, open }: { title: string; insights: Insight[]; empty?: string; open: boolean }) {
  const { dispatch } = useAppState();
  const toast = useToast();
  if (!insights.length && !empty) return null;
  if (!insights.length) {
    return (
      <section className="clue-empty stack-xs">
        <h3>{title}</h3>
        <p className="meta">{empty}</p>
      </section>
    );
  }
  return (
    <section>
      <Fold title={title} count={insights.length} defaultOpen={open}>
        <ul className="clue-list">
          {insights.map((insight) => (
            <li key={insight.featureId}>
              <p className="clue-list__name">{insight.label}</p>
              <ul className="row-list row-list--plain">
                {insight.entries.map((entry) => {
                  const to = changeLink(insight, entry);
                  const where = `${insight.label}, ${entry.storyId ? 'in the example' : 'in general'}`;
                  return (
                    <li key={entry.signalId}>
                      <span className="row-list__text">{answerText(entry)}</span>
                      {to ? (
                        <Link className="btn btn--quiet" to={to} aria-label={`Change your answer: ${where}`}>
                          Change
                        </Link>
                      ) : (
                        <Button
                          variant="quiet"
                          aria-label={`Clear your answer: ${where}`}
                          onClick={() => {
                            const { removed } = dispatch(actions.clearReaction, { featureId: insight.featureId, scope: entry.scope });
                            if (removed) toast.show({ message: 'Answer cleared.', undo: () => dispatch(actions.restoreReaction, { signal: removed }) });
                          }}
                        >
                          Clear
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </Fold>
    </section>
  );
}

/** Rank up to three things the person has said Yes or No to. Buttons only; anything that becomes unknown drops out. */
function Priorities() {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const [pick, setPick] = useState('');
  const [error, setError] = useState<string>();
  const ranked = activePriorities(state.signals, state.priorities);
  const insights = summarizeInsights(state);
  const said = new Map([...insights.wanted, ...insights.concerns, ...insights.mixed].map((insight) => [insight.featureId, insight.status === 'wanted' ? 'You said Yes' : insight.status === 'concern' ? 'You said No' : 'Yes in one place, No in another']));
  const candidates = eligiblePriorityFeatureIds(state.signals).filter((id) => !ranked.includes(id) && catalog.feature(id));
  const name = (id: string) => catalog.feature(id)?.label ?? id;

  return (
    <section className="stack" aria-labelledby="priorities">
      <div className="stack-xs">
        <h2 id="priorities">What matters most</h2>
        <p>Rank up to three things you have said Yes or No to. The order tells the app what to weigh first when it picks examples; it changes none of your answers.</p>
      </div>
      <ReorderList
        label="Your priorities"
        noun="priority"
        from="your priorities"
        items={ranked.map((id) => ({ id, name: name(id), detail: said.get(id) }))}
        onMove={(featureId, direction) => dispatch(actions.movePriority, { featureId, direction })}
        onRemove={(featureId) => {
          const { removed } = dispatch(actions.removePriority, { featureId });
          if (removed) toast.show({ message: 'Removed.', undo: () => dispatch(actions.addPriority, removed) });
        }}
        empty={<p className="meta">{candidates.length ? 'Nothing ranked yet. Ranking is optional.' : 'Nothing to rank yet. Something you say Yes or No to can be ranked here.'}</p>}
      />
      {candidates.length > 0 && (
        <div className="field-row">
          <SelectField
            label="Add a priority"
            placeholder="Choose from your answers"
            options={candidates.map((id) => ({ value: id, label: `${name(id)} (${lowerFirst(said.get(id) ?? 'answered')})` }))}
            value={pick}
            error={error}
            onChange={(event) => {
              setPick(event.target.value);
              setError(undefined);
            }}
          />
          <Button
            icon="plus"
            onClick={() => {
              if (!pick) return setError('Choose something from the list first.');
              const result = dispatch(actions.addPriority, { featureId: pick });
              if (!result.ok) return setError(result.error?.message);
              setPick('');
            }}
          >
            Add
          </Button>
        </div>
      )}
    </section>
  );
}

const PRACTICAL_LABELS: Record<PracticalField, string> = {
  location: 'Where you need or want to live',
  pay: 'What you need to earn',
  training: 'Training you could take on, in time or money',
  schedule: 'Hours or schedule you need',
};

export function Clues() {
  const { state, dispatch } = useAppState();
  const [params] = useSearchParams();
  const results = useRef<HTMLHeadingElement>(null);
  const wantsResults = params.get('open') === 'results';
  const wide = useMedia(WIDE);
  // Arriving from "Bring results you already have": go to that section once the shell has finished its own scroll.
  useEffect(() => {
    if (!wantsResults) return;
    const timer = window.setTimeout(() => {
      results.current?.scrollIntoView();
      results.current?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [wantsResults]);

  const insights = summarizeInsights(state);
  const empty = summarizeState(state).isEmpty;
  const ticked = (state.dislikes?.ticked ?? []).flatMap((id) => catalog.dislike(id) ?? []);
  const own = state.dislikes?.own ?? [];
  const reactions = Object.entries(state.workplaceReactions ?? {}).flatMap(([id, reaction]) => {
    const target = catalog.reactionTarget(id);
    if (!target) return [];
    const story = 'title' in target ? undefined : catalog.story(target.storyId);
    return [
      {
        id,
        to: 'title' in target ? `/scenarios?s=${id}` : `/story/${target.storyId}`,
        title: 'title' in target ? target.title : `A moment with people in the ${roleInSentence(catalog.role(story?.roleId ?? '')?.title ?? 'story')} example`,
        said: WORKPLACE_OPTIONS.find((option) => option.value === reaction.answer)?.label ?? reaction.answer,
        note: reaction.note,
      },
    ];
  });
  const reactionRows = (rows: typeof reactions) => (
    <ul className="link-list">
      {rows.map((row) => (
        <li key={row.id}>
          <Link to={row.to}>
            <span>{row.title}</span>
            <span className="meta">
              You said: {row.said}
              {row.note ? `. Your note: ${row.note.replace(/\.\s*$/, '')}` : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
  const candidates = comparisonCandidates(state);
  const unavailable = findUnavailableReferences(state).count;
  const practicalOpen = PRACTICAL_FIELDS.some((field) => state.practicalNotes[field]?.trim());

  return (
    <Page title="My clues" width="wide" lead={<p className="lead">What you have said so far, with a way to change each answer.</p>}>
      <div className="sections">
        {!empty && (
          <div className="actions page-links">
            <LinkButton to="/reflection" main>
              See your reflection
            </LinkButton>
          </div>
        )}
        {empty ? (
          <EmptyState
            art={<EmptyArt kind="clues" />}
            title="Nothing here yet"
            action={
              <LinkButton to="/" main>
                Go to Explore
              </LinkButton>
            }
          >
            <p>Read one example and say what you think. What you say shows up here, with a way to change it.</p>
          </EmptyState>
        ) : (
          <>
            <section className="stack-sm" aria-labelledby="answers">
              <h2 id="answers">From your answers</h2>
              <div className="folds">
                <Bucket open={wide} title="Said Yes to" insights={insights.wanted} empty="Nothing yet. A Yes to an activity or a work condition shows up here." />
                <Bucket open={wide} title="Said No to" insights={insights.concerns} empty="Nothing yet. A No shows up here. It is about interest, not ability." />
                <Bucket open={wide} title="Yes in one place, No in another" insights={insights.mixed} />
                <Bucket open={wide} title="Questions to test" insights={insights.questions} />
                <Bucket open={wide} title="Not sure or skipped" insights={insights.unknown} empty="Nothing marked Not sure or skipped." />
              </div>
              {insights.unavailable.length > 0 && <p className="meta">Some earlier answers are about questions this version no longer has. They are kept in your backup and not used.</p>}
            </section>

            <Priorities />

            <section className="stack" aria-labelledby="people">
              <div className="stack-xs">
                <h2 id="people">Reactions to people and leadership</h2>
                <p>These describe workplaces, not jobs. They never rank a role; they become questions to ask in an interview.</p>
              </div>
              {reactions.length === 0 ? (
                <p className="meta">
                  No reactions yet. <Link to="/scenarios">React to a team or leadership scenario</Link>
                </p>
              ) : (
                <>
                  {reactionRows(reactions.slice(0, 4))}
                  {reactions.length > 4 && (
                    <Disclosure summary="Show the rest of your reactions" flush>
                      {reactionRows(reactions.slice(4))}
                    </Disclosure>
                  )}
                </>
              )}
            </section>

            <div className="stack">
              <WorthALook />
              <div className="stack-sm">
                <p>{candidates.length >= 2 ? 'You can set two of the examples you have met side by side, on the same headings.' : 'Once you have met two examples, you can set them side by side on the same headings.'}</p>
                <div className="actions">
                  <LinkButton to="/compare">Compare two examples</LinkButton>
                </div>
              </div>
            </div>
          </>
        )}

        <section className="stack" aria-labelledby="drained">
          <div className="stack-xs">
            <h2 id="drained">What drained you in past work</h2>
            <p>The app takes note of these and sets them against each job's task mix. It never hides a role because of them.</p>
          </div>
          {ticked.length + own.length === 0 ? (
            <p className="meta">Nothing noted yet.</p>
          ) : (
            <ul className="plain-list">
              {ticked.map((dislike) => (
                <li key={dislike.id}>{dislike.label}</li>
              ))}
              {own.map((item) => (
                <li key={item.id}>In your words: {quoted(item.text)}</li>
              ))}
            </ul>
          )}
          <Disclosure summary={ticked.length + own.length ? 'Change this list' : 'Tick what drained you'} flush>
            <DislikesEditor />
          </Disclosure>
        </section>

        <section className="stack" aria-labelledby="results">
          <div className="stack-xs">
            <h2 id="results" ref={results} tabIndex={-1}>
              {assessmentConfig.copy.entryLabel}
            </h2>
            <p>{assessmentConfig.copy.intro}</p>
            <p className="meta">These are results you enter yourself. The app does not run any test, check what you enter or treat it as a fact about you, and it never changes which examples you are shown.</p>
          </div>
          <AssessmentIntake />
        </section>

        <section className="stack" aria-labelledby="check">
          <div className="stack-xs">
            <h2 id="check">Things to check</h2>
            <p>Practical needs, kept as your own notes. They do not filter or change anything: this app has no local job or pay data, so it cannot check them for you.</p>
          </div>
          <Disclosure summary={practicalOpen ? 'Your things to check' : 'Add things to check'} defaultOpen={practicalOpen} flush>
            <div className="stack">
              {PRACTICAL_FIELDS.map((field) => (
                <SavedTextArea key={field} label={PRACTICAL_LABELS[field]} optional rows={2} saved={state.practicalNotes[field]} onSave={(text) => dispatch(actions.setPracticalNote, { field, text }).error?.message} />
              ))}
              <p className="meta">Saved as you type. They appear in your reflection as things to check, in your words.</p>
            </div>
          </Disclosure>
        </section>

        <section className="stack" aria-labelledby="notes">
          <div className="stack-xs">
            <h2 id="notes">Notes</h2>
            <p>Anything else you want to remember. Notes stay notes: the app never reads meaning into them.</p>
          </div>
          <SavedTextArea label="A note for yourself" optional hint="Saved as you type, on this browser only." saved={state.notes.general} onSave={(text) => dispatch(actions.setNote, { key: 'general', text }).error?.message} />
        </section>

        <div className="stack-sm">
          <hr className="rule" />
          {unavailable > 0 && <p className="meta">Some saved items refer to examples or activities this version no longer has. They are kept and not used.</p>}
          <div className="actions">
            <LinkButton to="/reflection" main>
              See your reflection
            </LinkButton>
            <LinkButton to="/next" main>
              Choose a next step
            </LinkButton>
          </div>
        </div>
      </div>
    </Page>
  );
}
