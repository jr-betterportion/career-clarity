import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { roleOutlook } from '../../rules/outlook';
import { jobFacts, type JobFact } from '../../rules/taskmix';
import { Disclosure } from './Disclosure';

const SHOWN = 3;

/** One fact: the published figure inside its sentence, then a plain bar. Always the same blue, never colored by the person's answers. */
function Fact({ fact }: { fact: JobFact }) {
  const figure = `${fact.share}%`;
  const rest = fact.text.startsWith(figure) ? fact.text.slice(figure.length) : null;
  return (
    <li>
      <p>{rest === null ? fact.text : <><span className="figure">{figure}</span>{rest}</>}</p>
      <div className="bar" aria-hidden="true">
        <span style={{ width: `${Math.min(100, Math.max(0, fact.share))}%` }} />
      </div>
    </li>
  );
}

/**
 * "About this job": O*NET figures worded as facts about the occupation, with the O*NET-SOC code, who answered,
 * the data date, the small-sample note and the broader-mapping line. Facts tied to a ticked dislike come first.
 * Below them, the BLS job outlook in plain sentences with its own source line: same weight for growth and decline.
 * Renders nothing for an unknown role.
 */
export function JobFacts({ roleId, tickedDislikeIds = [], children }: { roleId: string; tickedDislikeIds?: readonly string[]; children?: ReactNode }) {
  const data = jobFacts(roleId, tickedDislikeIds);
  if (!data) return null;
  const first = data.facts.slice(0, SHOWN);
  const more = data.facts.slice(SHOWN);
  const outlook = roleOutlook(roleId);
  return (
    <section className="facts" aria-labelledby={`facts-${roleId}`}>
      <h2 id={`facts-${roleId}`}>About this job</h2>
      <p className="meta">Facts about the occupation from O*NET surveys of {data.respondents.replace(' surveyed', '')}. Not a measure of you.</p>
      {first.length > 0 ? (
        <ul className="facts__list">
          {first.map((fact) => (
            <Fact key={fact.elementId} fact={fact} />
          ))}
        </ul>
      ) : (
        <p>O*NET has no figures precise enough to show for this occupation.</p>
      )}
      {(more.length > 0 || data.topActivities.length > 0) && (
        <Disclosure summary="More job facts" flush>
          {more.length > 0 && (
            <ul className="facts__list">
              {more.map((fact) => (
                <Fact key={fact.elementId} fact={fact} />
              ))}
            </ul>
          )}
          {data.topActivities.length > 0 && <p>O*NET rates these as the most important work activities in the occupation: {data.topActivities.map((activity) => activity.name.toLowerCase()).join('; ')}.</p>}
        </Disclosure>
      )}
      <div className="facts__source meta">
        <p>
          {data.sourceLine} <Link to="/about">About this data</Link>
        </p>
        {data.broaderMappingLine && <p>{data.broaderMappingLine}</p>}
        {data.sampleNote && <p>{data.sampleNote}</p>}
      </div>
      {children}
      {outlook && (
        <div className="facts__source stack-sm" role="group" aria-labelledby={`outlook-${roleId}`}>
          <h3 id={`outlook-${roleId}`}>Job outlook</h3>
          {outlook.sentences.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
          <p>{outlook.limit}</p>
          <p className="meta">
            {outlook.sourceLine}{' '}
            <a href={outlook.sourceUrl} rel="noreferrer">
              BLS page about these figures
            </a>
          </p>
        </div>
      )}
    </section>
  );
}
