import { wordCount, type Story } from '../../content';
import { Icon } from './Icon';

/** About 200 words a minute, never under a minute. */
export const readingMinutes = (story: Pick<Story, 'narrative'>) => Math.max(1, Math.round(wordCount(story.narrative) / 200));

/** The quiet, always-visible provenance line: "Illustrative example - not an employee interview. About 1 minute to read." */
export function IllustrativeLabel({ story, short }: { story: Pick<Story, 'narrative' | 'provenanceLabel'>; /** Cards say "Illustrative example." */ short?: boolean }) {
  const minutes = readingMinutes(story);
  return (
    <p className="meta icon-line">
      <Icon name="info" size={16} />
      <span>
        {short ? 'Illustrative example' : story.provenanceLabel}. About {minutes} {minutes === 1 ? 'minute' : 'minutes'} to read.
      </span>
    </p>
  );
}
