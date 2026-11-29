import { useState, type ReactNode } from 'react';
import { catalog } from '../../content';
import { compareStories, comparisonCandidates, type ComparisonColumn } from '../../rules/compare';
import { OUTLOOK_LIMIT, roleOutlook } from '../../rules/outlook';
import { jobFacts, roleTaskMixNotes } from '../../rules/taskmix';
import * as actions from '../../state/actions';
import { useAppState } from '../../state/useAppState';
import { LinkButton } from '../components/Button';
import { EmptyArt } from '../art/Art';
import { EmptyState } from '../components/EmptyState';
import { SelectField } from '../components/Field';
import { Page } from '../components/Page';
import { Note, ReasonNote } from '../components/Reason';
import { Link } from 'react-router';

const NOTHING = <p className="meta">Nothing recorded yet.</p>;
const lines = (items: string[]) =>
  items.length ? (
    <ul className="plain-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  ) : (
    NOTHING
  );

/** Two examples on identical headings. The pair is always the person's own choice; nothing is filled in for them. */
export function Compare() {
  const { state, dispatch } = useAppState();
  const candidates = comparisonCandidates(state).flatMap((id) => catalog.story(id) ?? []);
  // The two pickers keep their own slots, so choosing the second one first does not jump it into the first.
  const [slots, setSlots] = useState<[string, string]>(() => (state.comparisonSecondOnly ? ['', state.comparison[0] ?? ''] : [state.comparison[0] ?? '', state.comparison[1] ?? '']));
  const label = (storyId: string) => {
    const story = catalog.story(storyId);
    return story ? `${catalog.role(story.roleId)?.title}: ${story.setting}` : 'An example that is no longer available';
  };
  const choose = (slot: 0 | 1, storyId: string) => {
    const next: [string, string] = slot === 0 ? [storyId, slots[1]] : [slots[0], storyId];
    setSlots(next);
    dispatch(actions.setComparison, { storyIds: next.filter(Boolean), secondOnly: !next[0] && !!next[1] });
  };

  if (candidates.length < 2) {
    const only = candidates[0];
    return (
      <Page title="Compare two examples" width="wide">
        <EmptyState
          art={<EmptyArt kind="compare" />}
          title="There are not two examples to compare yet"
          action={
            <>
              <LinkButton to="/library" variant="primary" main>
                Read more examples
              </LinkButton>
              <LinkButton to="/next" main>
                Plan around one direction
              </LinkButton>
              <LinkButton to="/reflection" main>
                Finish for now
              </LinkButton>
            </>
          }
        >
          <p>{only ? `You have met one example so far: ${label(only.id)}. A comparison needs two that you have opened or reacted to, and the app will not make up a second one.` : 'A comparison needs two examples that you have opened or reacted to, and the app will not make up a pair for you.'}</p>
          <p>You can read more, plan a small step around one direction, or stop here.</p>
        </EmptyState>
      </Page>
    );
  }

  const columns = compareStories(slots.filter(Boolean), state);
  const missing = columns.some((column) => column === null);
  const pair = columns.length === 2 && !missing ? (columns as [ComparisonColumn, ComparisonColumn]) : null;
  const ticked = state.dislikes?.ticked ?? [];
  // The select shows the role alone, so it is not cut short. Two settings of one role are listed under the role's
  // name by setting; the line under each select then names the role as well.
  const twice = (roleId: string) => candidates.filter((story) => story.roleId === roleId).length > 1;
  const option = (story: (typeof candidates)[number]) => {
    const title = catalog.role(story.roleId)!.title;
    return twice(story.roleId) ? { value: story.id, label: story.setting, group: title } : { value: story.id, label: title };
  };
  const options = (other: string) => candidates.filter((story) => story.id !== other).map(option);
  const under = (storyId: string) => {
    const story = catalog.story(storyId);
    return story && (twice(story.roleId) ? `${catalog.role(story.roleId)?.title}. ${story.setting}` : story.setting);
  };

  // Two settings of one role share a title, so the setting names each block instead.
  const sameRole = pair?.[0].roleTitle === pair?.[1].roleTitle;
  const row = (heading: string, cell: (column: ComparisonColumn) => ReactNode) => (
    <section className="stack-sm" key={heading}>
      <h3>{heading}</h3>
      <div className="compare-pair">
        {pair!.map((column) => (
          <div key={column.storyId} className="stack-xs">
            <p className="compare-name">{sameRole ? column.setting : column.roleTitle}</p>
            {cell(column)}
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <Page title="Compare two examples" width="wide" lead={<p className="lead">Choose two examples you have met. They are set out on the same headings so the differences are easy to see.</p>}>
      <div className="sections">
        <section className="stack" aria-label="Examples to compare">
          {/* One above the other: side by side cuts long names short. */}
          <div className="stack">
            <SelectField label="First example" placeholder="Choose an example" hint={under(slots[0])} options={options(slots[1])} value={catalog.story(slots[0]) ? slots[0] : ''} onChange={(event) => choose(0, event.target.value)} />
            <SelectField label="Second example" placeholder="Choose an example" hint={under(slots[1])} options={options(slots[0])} value={catalog.story(slots[1]) ? slots[1] : ''} onChange={(event) => choose(1, event.target.value)} />
          </div>
          {missing && (
            <Note tone="caution" icon="alert" lead="An example you chose is no longer available.">
              <p>Choose another one above. Anything you said about it is still saved.</p>
            </Note>
          )}
          {!pair && !missing && <p>Choose two examples above to see them side by side. Only examples you have opened or reacted to are listed.</p>}
        </section>

        {pair && (
          <>
            <section className="stack" aria-label="Comparison">
              <div className="compare-pair">
                {pair.map((column) => (
                  <div key={column.storyId} className="stack-xs">
                    <h2>
                      <Link to={`/story/${column.storyId}`}>{column.roleTitle}</Link>
                    </h2>
                    <p className="meta">Illustrative example. {column.setting}</p>
                  </div>
                ))}
              </div>
              {row('Activities', (column) => lines(column.activities))}
              {row('Setting', (column) => <p>{column.setting}</p>)}
              {row('Possible attraction', (column) => lines(column.possibleAttraction.map((reason) => reason.text)))}
              {row('Possible tension', (column) => (column.possibleTension ? <p>{column.possibleTension.text}</p> : NOTHING))}
              {row('Important unknown', (column) => lines(column.importantUnknowns))}
              {row('Entry question', (column) => (
                <>
                  <p>{column.entryQuestion}</p>
                  <p className="meta">A question to check with an employer or a training provider. Pay is not supplied in this app.</p>
                </>
              ))}
              {row('Next experiment', (column) =>
                column.nextExperiment ? (
                  <p>
                    <Link to={`/taster/${column.nextExperiment.experimentId}/${column.roleId}`}>{column.nextExperiment.title}</Link>
                  </p>
                ) : (
                  NOTHING
                ),
              )}
              {row('About the job', (column) => {
                const facts = jobFacts(column.roleId, ticked);
                if (!facts) return NOTHING;
                const outlook = roleOutlook(column.roleId);
                return (
                  <>
                    {facts.facts.length ? lines(facts.facts.slice(0, 3).map((fact) => `${fact.text}${/[.!?]$/.test(fact.text) ? '' : '.'}`)) : <p>O*NET has no figures precise enough to show for this occupation.</p>}
                    <p className="meta">
                      {facts.sourceLine} {facts.broaderMappingLine}
                    </p>
                    {outlook && (
                      <>
                        {lines(outlook.sentences)}
                        <p className="meta">{outlook.sourceLine}</p>
                      </>
                    )}
                  </>
                );
              })}
              {pair.some((column) => roleTaskMixNotes(column.roleId, ticked).headsUps.length + roleTaskMixNotes(column.roleId, ticked).eases.length > 0) &&
                row('Set against what drained you', (column) => {
                  const notes = roleTaskMixNotes(column.roleId, ticked);
                  const all = [...notes.headsUps, ...notes.eases];
                  return all.length ? all.map((match) => <ReasonNote key={match.dislikeId} kind={match.kind} said={match.said} fact={match.fact} />) : <p className="meta">Nothing you ticked stands out in the published figures.</p>;
                })}
              <p className="meta">
                Job figures describe the workers or occupational experts O*NET surveyed, not you. About job outlook: {OUTLOOK_LIMIT} <Link to="/about">About this data</Link>
              </p>
            </section>
            <div className="stack-sm">
              <hr className="rule" />
              <div className="actions">
                <LinkButton to="/next" variant="primary" main>
                  Choose a next step
                </LinkButton>
                <LinkButton to="/reflection" main>
                  See your reflection
                </LinkButton>
              </div>
            </div>
          </>
        )}
      </div>
    </Page>
  );
}
