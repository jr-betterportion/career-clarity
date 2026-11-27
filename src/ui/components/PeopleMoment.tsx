import type { PeopleMoment as Moment } from '../../content';
import { WorkplaceReaction } from './WorkplaceReactionGroup';

/** The story's fictional people or leadership moment with its reaction. Supportive and hard moments look the same. */
export function PeopleMoment({ moment }: { moment: Moment }) {
  return (
    <section className="stack" aria-labelledby={`moment-${moment.id}`}>
      <h2 id={`moment-${moment.id}`}>A moment with people</h2>
      <p className="prose moment">{moment.text}</p>
      <WorkplaceReaction id={moment.id} legend="How would this sit with you?" />
    </section>
  );
}
