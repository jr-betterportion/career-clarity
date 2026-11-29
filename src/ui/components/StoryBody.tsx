import type { Story } from '../../content';

/** The hook and the narrative, set for reading. Used on Explore (first story) and on the story page. */
export function StoryBody({ story }: { story: Story }) {
  return (
    <div className="prose">
      <p className="hook">{story.hook}</p>
      {story.narrative.split(/\n{2,}/).map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

/** The four short closing points of a story, then its "not guidance" line if it has one. `level` keeps the page outline stepping by one. */
export function StoryPoints({ story, level: Heading = 'h2' }: { story: Story; level?: 'h2' | 'h3' }) {
  return (
    <div className="story-points">
      {[
        ['The satisfying part', story.satisfyingPart],
        ['The hard part', story.hardPart],
        ['What the work is for', story.purpose],
        ['What changes from place to place', story.variesByWorkplace],
      ].map(([heading, text]) => (
        <section key={heading}>
          <Heading className="h3">{heading}</Heading>
          <p>{text}</p>
        </section>
      ))}
      {story.notice && <p className="meta">{story.notice}</p>}
    </div>
  );
}
