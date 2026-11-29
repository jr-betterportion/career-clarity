import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { catalog, content, type Story } from '../../content';
import * as actions from '../../state/actions';
import type { Batch } from '../../state/schema';
import { HeroArt, RestLine } from '../art/Art';
import { summarizeState } from '../../state/serialize';
import { useAppState } from '../../state/useAppState';
import { BatchProgress } from '../components/BatchProgress';
import { Button, LinkButton } from '../components/Button';
import { IllustrativeLabel } from '../components/IllustrativeLabel';
import { Page } from '../components/Page';
import { Note } from '../components/Reason';
import { StoryBody, StoryPoints } from '../components/StoryBody';
import { useToast } from '../components/Toast';
import { WorthALook } from '../components/WorthALook';

const storiesOf = (batch: Batch): Story[] => batch.storyIds.flatMap((id) => catalog.story(id) ?? []);

/** Said once, plainly, when a set had to be filled without an answer pointing to it: what it was chosen from, nothing more. */
const SPARSE = 'This set is a varied mix, not a suggestion: there is not enough in your answers yet to point toward one kind of work.';

/** The stories of a set, in their frozen order, as plain links. */
function SetList({ stories, note }: { stories: Story[]; note: (story: Story) => string | null }) {
  return (
    <ol className="link-list">
      {stories.map((story) => (
        <li key={story.id}>
          <Link to={`/story/${story.id}`}>
            <span>{catalog.role(story.roleId)?.title}</span>
            <span className="meta">{[story.setting, note(story)].filter(Boolean).join('. ')}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Optional side paths, always reachable from Explore. */
function OtherPaths() {
  return (
    <section className="stack-sm" aria-labelledby="paths">
      <h2 id="paths">Other things you can do</h2>
      <p>All optional, in any order. You can change any answer later.</p>
      <ul className="link-list">
        <li>
          <Link to="/library">
            <span>Browse all {content.stories.length} examples</span>
            <span className="meta">Search by role or by kind of task.</span>
          </Link>
        </li>
        <li>
          <Link to="/questions">
            <span>Answer a few questions about what you like</span>
            <span className="meta">8 short prompts and 5 pairs of work conditions.</span>
          </Link>
        </li>
        <li>
          <Link to="/questions?step=dislikes">
            <span>Note what drained you in past work</span>
            <span className="meta">Tick from a list, or use your own words.</span>
          </Link>
        </li>
        <li>
          <Link to="/scenarios">
            <span>React to team and leadership scenarios</span>
            <span className="meta">They become questions to ask in an interview.</span>
          </Link>
        </li>
        <li>
          <Link to="/clues?open=results">
            <span>Bring results you already have (optional)</span>
            <span className="meta">Working Genius, Myers-Briggs (MBTI-style), CliftonStrengths or O*NET interests, if you have them.</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}

export function Explore() {
  const { state, status, dispatch, store } = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const [finished, setFinished] = useState(false);

  const batch = state.batches.find((b) => b.id === state.currentBatchId && !b.endedAt);
  const lastBatch = state.batches.at(-1);
  const first = catalog.firstStory();

  const start = (entryStoryId?: string) => {
    const result = dispatch(actions.startBatch, entryStoryId ? { entryStoryId } : {});
    if (!result.ok) return toast.show({ message: result.error?.message ?? 'The set could not be started.' });
    // The store has already committed, so the new set can be read straight back.
    const saved = store.getSnapshot().state;
    const created = saved.batches.find((b) => b.id === saved.currentBatchId);
    // The first story has just been read here, so its page opens at the questions, not at the top again.
    navigate(`/story/${entryStoryId ?? created?.storyIds[0] ?? first.id}`, entryStoryId ? { state: { to: 'want' } } : undefined);
  };

  // A set in progress: resume it.
  if (batch) {
    const stories = storiesOf(batch);
    const next = stories.find((story) => !batch.completedStoryIds.includes(story.id)) ?? stories.at(-1);
    const done = stories.filter((story) => batch.completedStoryIds.includes(story.id)).length;
    const total = stories.length + (batch.pending ?? 0);
    return (
      <Page title="Explore" heading="Would this kind of day suit you?" lead={<p className="lead">You have a set of three in progress. Read at your own pace; there is no clock.</p>}>
        <div className="sections">
          <section className="stack" aria-labelledby="set">
            <h2 id="set">Your set of three</h2>
            <BatchProgress current={Math.min(done + 1, stories.length)} total={total} />
            {batch.sparseEvidence && <p>{SPARSE}</p>}
            <div className="actions">
              {next && (
                <LinkButton to={`/story/${next.id}`} variant="primary" main>
                  Pick up where you left off
                </LinkButton>
              )}
              <Button main onClick={() => dispatch(actions.endBatch, undefined)}>
                Stop here
              </Button>
            </div>
            <SetList stories={stories} note={(story) => (batch.completedStoryIds.includes(story.id) ? 'Read' : story.id === next?.id ? 'Up next' : null)} />
            {batch.pending && <p className="meta">The other {batch.pending === 1 ? 'example is' : `${batch.pending} examples are`} chosen when you finish the one you are reading, from what you have said by then.</p>}
          </section>
          <OtherPaths />
        </div>
      </Page>
    );
  }

  // After a set: a clear ending with choices. Finishing unsure is a real result.
  if (lastBatch) {
    const stories = storiesOf(lastBatch);
    const readAll = !lastBatch.pending && stories.every((story) => lastBatch.completedStoryIds.includes(story.id));
    return (
      <Page title="Explore" heading={readAll ? 'You have finished that set' : 'You stopped that set early'} above={<RestLine />} lead={<p className="lead">That is a natural place to pause. Finishing unsure is a real result.</p>}>
        <div className="sections">
          <section className="stack" aria-labelledby="choices">
            <h2 id="choices">What would you like to do now?</h2>
            <div className="actions">
              <Button variant="primary" main onClick={() => start()}>
                Start a new set of three
              </Button>
              <LinkButton to="/library" main>
                Browse all examples
              </LinkButton>
              <LinkButton to="/reflection" main>
                See your reflection
              </LinkButton>
              <Button main onClick={() => setFinished(true)}>
                Finish for now
              </Button>
            </div>
            <div role="status">
              {finished && (
                <Note icon="check" lead={status.mode === 'persistent' ? 'Your answers are saved.' : 'Your answers are not saved.'}>
                  <p>{status.mode === 'persistent' ? 'They are on this browser. You can close this page and pick it up whenever you like.' : 'Your answers are not being saved on this browser. Download a backup before you close this page if you want to keep them.'}</p>
                </Note>
              )}
            </div>
          </section>
          <WorthALook />
          <section className="stack" aria-labelledby="last-set">
            <h2 id="last-set">{readAll ? 'The set you just read' : stories.length === 1 ? 'The example in that set' : 'The examples in that set'}</h2>
            <SetList stories={stories} note={(story) => (state.signals.some((signal) => signal.scope === story.id) ? 'You reacted to this' : null)} />
            <p>
              <Link to="/clues">See everything you have noted in My clues</Link>
            </p>
          </section>
          <OtherPaths />
        </div>
      </Page>
    );
  }

  // First visit: a whole story before anything is asked.
  const hasClues = !summarizeState(state).isEmpty;
  return (
    <Page title="Explore" heading="Would this kind of day suit you?" above={<HeroArt />} lead={<p className="lead">Read one working day. Notice what pulls you in and what would wear you down.</p>}>
      <div className="sections">
        <article className="stack" aria-labelledby="first-story">
          <div className="stack-xs">
            <h2 id="first-story">{catalog.role(first.roleId)?.title}</h2>
            <p>{first.setting}</p>
            <IllustrativeLabel story={first} />
          </div>
          <StoryBody story={first} />
          <StoryPoints story={first} level="h3" />
          <div className="stack-sm">
            <div className="actions">
              <Button variant="primary" main onClick={() => start(first.id)}>
                Start a short set of three
              </Button>
              <LinkButton to="/library" main>
                Browse all examples
              </LinkButton>
            </div>
            <p className="meta">The set starts with this example: next you say what you would and would not want in your day. Then come two more from different roles, chosen from what you said. You can stop at any point.</p>
          </div>
        </article>
        {hasClues && <WorthALook />}
        <OtherPaths />
      </div>
    </Page>
  );
}
