import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { content } from '../../content';
import { GLOBAL_SCOPE, currentSignals } from '../../rules/engine';
import { useAppState } from '../../state/useAppState';
import { BatchProgress } from '../components/BatchProgress';
import { LinkButton } from '../components/Button';
import { DislikesEditor } from '../components/DislikesEditor';
import { Page } from '../components/Page';
import { SignalReaction } from '../components/ReactionGroup';

const STEPS = [
  { id: 'activities', label: 'What you like doing' },
  { id: 'conditions', label: 'Work conditions' },
  { id: 'dislikes', label: 'What drained you' },
] as const;
type StepId = (typeof STEPS)[number]['id'];

const DIMENSION_TITLES: Record<string, string> = {
  interaction: 'Time with people',
  pace: 'Pace',
  setting: 'Moving or sitting',
  structure: 'Structure',
  variety: 'Variety',
};

const stepUrl = (step: StepId, n?: number) => `/questions?step=${step}${n ? `&n=${n}` : ''}`;

/** Three separate optional steps. The step and position live in the URL (public values only) so Back and Forward work. */
export function Questions() {
  const { state } = useAppState();
  const [params] = useSearchParams();
  const step: StepId = STEPS.find((s) => s.id === params.get('step'))?.id ?? 'activities';
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const answered = new Set(currentSignals(state.signals).filter((signal) => signal.scope === GLOBAL_SCOPE).map((signal) => signal.featureId));

  // Where each step opens when the URL gives no position: the first part with nothing answered. Worked out once,
  // when the page opens, so choosing an answer never moves the person on.
  const [opening] = useState(() => ({
    activities: content.activityFeatures.findIndex((feature) => !answered.has(feature.id)),
    conditions: content.contextDimensions.findIndex((dimension) => !dimension.features.some((feature) => answered.has(feature.id))),
  }));
  /** 1-based position from `?n=`, else the opening position, else the first. */
  const positionIn = (total: number, open: number) => {
    const asked = Number(params.get('n'));
    return Number.isInteger(asked) && asked >= 1 && asked <= total ? asked : Math.max(open, 0) + 1;
  };

  let body;
  if (step === 'activities') {
    const prompts = content.activityFeatures;
    const n = positionIn(prompts.length, opening.activities);
    const feature = prompts[n - 1]!;
    body = (
      <>
        <div className="stack-xs">
          <h2>What you like doing</h2>
          <p>{prompts.length} short prompts, one at a time. They ask what you would enjoy, not what you are good at.</p>
        </div>
        <BatchProgress current={n} total={prompts.length} noun="Question" />
        <SignalReaction key={feature.id} tone="read" featureId={feature.id} scope={GLOBAL_SCOPE} legend={feature.prompt} origin={{ kind: 'prompt', id: feature.id }} />
        <StepActions primary={n < prompts.length ? { to: stepUrl('activities', n + 1), label: 'Next question' } : { to: stepUrl('conditions'), label: 'Save and go on' }} back={n > 1 ? { to: stepUrl('activities', n - 1), label: 'Previous question' } : undefined} skipTo={stepUrl('conditions')} />
      </>
    );
  } else if (step === 'conditions') {
    const dimensions = content.contextDimensions;
    const n = positionIn(dimensions.length, opening.conditions);
    const dimension = dimensions[n - 1]!;
    body = (
      <>
        <div className="stack-xs">
          <h2>Work conditions</h2>
          <p>Would you want this in your work? Each pair is two ends of the same thing, and you can say Yes to both.</p>
        </div>
        <BatchProgress current={n} total={dimensions.length} noun="Part" />
        <section className="stack" aria-labelledby="dimension">
          <h3 id="dimension">{DIMENSION_TITLES[dimension.id] ?? 'Conditions'}</h3>
          {dimension.features.map((feature) => (
            <SignalReaction key={feature.id} featureId={feature.id} scope={GLOBAL_SCOPE} legend={feature.label} origin={{ kind: 'context', id: feature.id }} />
          ))}
        </section>
        <StepActions primary={n < dimensions.length ? { to: stepUrl('conditions', n + 1), label: 'Next part' } : { to: stepUrl('dislikes'), label: 'Save and go on' }} back={n > 1 ? { to: stepUrl('conditions', n - 1), label: 'Previous part' } : undefined} skipTo={stepUrl('dislikes')} />
      </>
    );
  } else {
    body = (
      <>
        <div className="stack-xs">
          <h2>What drained you in past work</h2>
          <p>Think of a job, a mission year or a team you led. Tick anything that wore you down. The app takes note of it and never hides a role because of it.</p>
        </div>
        <DislikesEditor />
        <StepActions primary={{ to: '/', label: 'Save and go back to Explore' }} skipTo="/" />
      </>
    );
  }

  return (
    <Page title={`${STEPS[stepIndex]!.label}, optional questions`} heading="A few optional questions" above={<p className="meta">Step {stepIndex + 1} of {STEPS.length}. Optional, and every answer saves as you give it.</p>}>
      <div className="stack">
        {body}
        <nav className="stack-xs" aria-label="Steps">
          <p className="meta">Go to a step</p>
          <ul className="cluster cluster--loose">
            {STEPS.map((s) => (
              <li key={s.id}>
                <Link className="btn btn--quiet" to={stepUrl(s.id)} aria-current={s.id === step ? 'step' : undefined}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Page>
  );
}

interface Target {
  to: string;
  label: string;
}

function StepActions({ primary, back, skipTo }: { primary: Target; back?: Target; skipTo: string }) {
  return (
    <div className="stack-xs">
      <hr className="rule" />
      <div className="actions">
        <LinkButton to={primary.to} variant="primary" main>
          {primary.label}
        </LinkButton>
        <div className="cluster cluster--loose">
          {back && (
            <LinkButton variant="quiet" to={back.to}>
              {back.label}
            </LinkButton>
          )}
          <LinkButton variant="quiet" to={skipTo}>
            Skip this step
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
