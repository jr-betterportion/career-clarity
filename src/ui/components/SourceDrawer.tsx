import { Link } from 'react-router';
import { catalog, content, type Story } from '../../content';
import { longDate } from '../dates';
import { Disclosure } from './Disclosure';

/** How a role relates to the O*NET occupation it cites, in plain words. Also used by About. */
export const MAPPING: Record<string, string> = {
  occupation: 'This role maps directly to that O*NET occupation.',
  broader_occupation: 'That is a broader occupation than this role, so details can differ.',
  reported_title: 'This job title sits inside that broader occupation, so details can differ.',
  training_stage_within_occupation: 'This is a training stage inside that occupation, so details can differ.',
};

/** "Sources for this example": what the story is, its review status, the occupation it leans on and the attribution. Not a drawer, not a tooltip. */
export function SourceDrawer({ story }: { story: Story }) {
  const role = catalog.role(story.roleId);
  return (
    <Disclosure summary="Sources for this example">
      <p>This story is a made-up example written for Career Clarity. It is not an interview, and the setting, feelings and schedule are invented.</p>
      <p>{story.humanReviewStatus === 'not_reviewed' ? 'Review status: pending. No one who does this work has reviewed this example yet.' : `Review status: ${story.humanReviewStatus.replaceAll('_', ' ')}.`}</p>
      {role && (
        <p>
          The general tasks come from the O*NET occupation {role.occupationCode} {role.occupationTitle}. {MAPPING[role.mappingKind]} {role.mappingKind === 'occupation' ? '' : role.mappingNote}
        </p>
      )}
      <ul className="plain-list">
        {catalog.sourcesFor(story).map((source) => (
          <li key={source.id}>
            <a href={source.url} rel="noreferrer">
              {source.title}
            </a>
            , {source.publisher}. Checked {longDate(source.checkedAt)}. <a href={source.licenseUrl} rel="noreferrer">License</a>
          </li>
        ))}
      </ul>
      <p className="meta">{content.attribution.text}</p>
      <p className="meta">{content.attribution.changeDisclosure}</p>
      <p>
        <Link to="/about">About and sources</Link>
      </p>
    </Disclosure>
  );
}
