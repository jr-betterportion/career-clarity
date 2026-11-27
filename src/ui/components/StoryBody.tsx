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
