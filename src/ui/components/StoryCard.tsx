import { Link } from 'react-router';
import { catalog, type Story } from '../../content';
import type { DislikeMatch } from '../../rules/taskmix';
import { RoleTiles } from '../art/Art';
import { Icon } from './Icon';
import { IllustrativeLabel } from './IllustrativeLabel';
import { ReasonChip } from './Reason';

interface StoryCardProps {
  story: Story;
  /** Heading level for the role title, so the page outline steps by one. */
  level?: 'h2' | 'h3';
  /** Shows "You reacted to this". */
  reacted?: boolean;
  /** From `roleTaskMixNotes(...).headsUps`. The card is never dimmed or moved because of them. */
  headsUps?: readonly DislikeMatch[];
  /** A short muted line under the label (for example "Read" in a batch list). */
  status?: string;
}

/** A story in a list. The whole card is one link (the title); there is no second control inside it. */
export function StoryCard({ story, level: Heading = 'h3', reacted, headsUps = [], status }: StoryCardProps) {
  return (
    <article className="card story-card">
      <RoleTiles roleId={story.roleId} />
      <Heading className="story-card__title">
        <Link to={`/story/${story.id}`}>{catalog.role(story.roleId)?.title ?? 'Example'}</Link>
      </Heading>
      <p>{story.setting}</p>
      <p className="hook">{story.hook}</p>
      <div className="story-card__foot">
        <IllustrativeLabel story={story} short />
        {reacted && (
          <p className="meta icon-line">
            <Icon name="check" size={16} />
            <span>You reacted to this</span>
          </p>
        )}
        {status && <p className="meta">{status}</p>}
        {headsUps.length > 0 && (
          <div className="cluster">
            {headsUps.map((match) => (
              <ReasonChip key={match.dislikeId} kind="heads_up">
                {match.chip}
              </ReasonChip>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
