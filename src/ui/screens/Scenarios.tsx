import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { content } from '../../content';
import { useAppState } from '../../state/useAppState';
import { BatchProgress } from '../components/BatchProgress';
import { LinkButton } from '../components/Button';
import { Page } from '../components/Page';
import { WORKPLACE_OPTIONS, WorkplaceReaction } from '../components/WorkplaceReactionGroup';

const LEAD = 'Made-up situations about teams and leaders. Your reactions describe workplaces, not jobs, so they never rank a role.';

export function Scenarios() {
  const { state } = useAppState();
  const [params] = useSearchParams();
  const scenarios = content.scenarios;
  const reactions = state.workplaceReactions ?? {};
  const firstOpen = scenarios.find((scenario) => !reactions[scenario.id]);
  // `?s=` holds a public scenario id only. Without it: the first one not yet answered, or the full list.
  // The opening scenario is worked out once, so choosing an answer never moves the person on.
  const [opening] = useState(firstOpen);
  const current = params.get('s') === 'all' ? undefined : (scenarios.find((scenario) => scenario.id === params.get('s')) ?? (params.get('s') ? undefined : opening));

  if (current) {
    const index = scenarios.indexOf(current);
    const next = scenarios[index + 1];
    return (
      <Page title="Team and leadership scenarios" above={<BatchProgress current={index + 1} total={scenarios.length} noun="Scenario" />} lead={<p>{LEAD}</p>}>
        <div className="stack">
          <article className="stack-sm">
            <h2>{current.title}</h2>
            <p className="prose moment">{current.text}</p>
          </article>
          {/* Keyed so the note field and focus state start fresh for each scenario. */}
          <WorkplaceReaction key={current.id} id={current.id} legend="How would this sit with you?" />
          <hr className="rule" />
          <div className="actions">
            <LinkButton to={next ? `/scenarios?s=${next.id}` : '/scenarios?s=all'} variant="primary" main>
              {next ? 'Next scenario' : 'See all scenarios'}
            </LinkButton>
            <LinkButton to="/" main>
              Stop here
            </LinkButton>
          </div>
          <p className="meta">
            Answering is optional, and moving on without choosing skips this one. A reaction can become a question to ask in an interview. <Link to="/scenarios?s=all">See all scenarios</Link>
          </p>
        </div>
      </Page>
    );
  }

  const label = (id: string) => WORKPLACE_OPTIONS.find((option) => option.value === reactions[id]?.answer)?.label;
  return (
    <Page title="Team and leadership scenarios" lead={<p>{LEAD}</p>}>
      <div className="stack">
        <section className="stack-sm">
          <h2>{firstOpen ? 'All scenarios' : 'You have reacted to all of these'}</h2>
          <p>{firstOpen ? 'Open any one to react to it or to change your answer.' : 'You can change any answer. Open one to see it again.'}</p>
          <ul className="link-list">
            {scenarios.map((scenario) => (
              <li key={scenario.id}>
                <Link to={`/scenarios?s=${scenario.id}`}>
                  <span>{scenario.title}</span>
                  <span className="meta">{label(scenario.id) ? `You said: ${label(scenario.id)}` : 'No reaction yet'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div className="actions">
          {firstOpen ? (
            <LinkButton to={`/scenarios?s=${firstOpen.id}`} variant="primary" main>
              Go to the next one without a reaction
            </LinkButton>
          ) : (
            <LinkButton to="/reflection" variant="primary" main>
              See your reflection
            </LinkButton>
          )}
          <LinkButton to="/" main>
            Back to Explore
          </LinkButton>
        </div>
      </div>
    </Page>
  );
}
