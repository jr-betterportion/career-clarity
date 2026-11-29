import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useNavigationType, useParams } from 'react-router';
import { catalog, type Story } from '../../content';
import { StoryLine } from '../art/Art';
import { storyRecap } from '../../rules/recap';
import { roleTaskMixNotes } from '../../rules/taskmix';
import * as actions from '../../state/actions';
import { useAppState } from '../../state/useAppState';
import { BatchProgress } from '../components/BatchProgress';
import { Button, LinkButton } from '../components/Button';
import { IllustrativeLabel } from '../components/IllustrativeLabel';
import { JobFacts } from '../components/JobFacts';
import { Page } from '../components/Page';
import { PeopleMoment } from '../components/PeopleMoment';
import { SignalReaction } from '../components/ReactionGroup';
import { ReasonNote } from '../components/Reason';
import { SourceDrawer } from '../components/SourceDrawer';
import { StoryBody, StoryPoints } from '../components/StoryBody';
import { useToast } from '../components/Toast';
import { NotFound } from './NotFound';

export function StoryPage() {
  const { id = '' } = useParams();
  const story = catalog.story(id);
  if (!story) {
    return (
      <NotFound title="That example is not available">
        <p className="lead">It may have been retired or the address may be mistyped. Anything you said about it is still saved.</p>
      </NotFound>
    );
  }
  return <StoryView key={story.id} story={story} />;
}

function StoryView({ story }: { story: Story }) {
  const { state, dispatch, store } = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const role = catalog.role(story.roleId);
  const title = role?.title ?? 'Example';

  // Arriving from "Start a short set" on Explore, where this story has just been read: go straight to the questions.
  // Deferred so it runs after the shell has scrolled to the top and focused the h1. Back and Forward keep their place.
  const want = useRef<HTMLHeadingElement>(null);
  const arrival = useLocation().state as { to?: string } | null;
  const navigationType = useNavigationType();
  const toQuestions = arrival?.to === 'want' && navigationType !== 'POP';
  useEffect(() => {
    if (!toQuestions) return;
    const timer = window.setTimeout(() => {
      want.current?.scrollIntoView();
      want.current?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [toQuestions]);

  // Exposure only: opening a story is not evidence of liking it.
  useEffect(() => {
    dispatch(actions.markStoryViewed, { storyId: story.id });
  }, [dispatch, story.id]);

  // Order comes from the frozen batch, never from a fresh ranking, so edits cannot move the page.
  const batch = state.batches.find((b) => b.id === state.currentBatchId && !b.endedAt);
  const position = batch ? batch.storyIds.indexOf(story.id) : -1;
  const inBatch = !!batch && position >= 0;
  const previousId = inBatch ? batch.storyIds[position - 1] : undefined;

  // Every current answer for this story, in the person's own labels. Nothing is ranked or dropped.
  const said = storyRecap(story, state);
  const ticked = state.dislikes?.ticked ?? [];
  const notes = roleTaskMixNotes(story.roleId, ticked);
  const moment = catalog.peopleMomentForStory(story.id);
  const otherSetting = catalog.storiesForRole(story.roleId).find((other) => other.id !== story.id);
  const taster = catalog.tasterForRole(story.roleId);
  const conversation = catalog.conversationPlanner();

  const goOn = () => {
    dispatch(actions.markStoryCompleted, { storyId: story.id });
    // Moving on from the first story of a set is what chooses the rest of it, so the next story is read after the save.
    const saved = store.getSnapshot().state;
    const ids = saved.batches.find((b) => b.id === saved.currentBatchId)?.storyIds ?? [];
    const next = ids[ids.indexOf(story.id) + 1];
    if (next) return navigate(`/story/${next}`);
    dispatch(actions.endBatch, undefined);
    navigate('/');
  };
  const swap = () => {
    const result = dispatch(actions.swapBatchStoryAction, { storyId: story.id });
    if (!result.ok) return toast.show({ message: result.error?.message ?? 'That could not be swapped.' });
    const saved = store.getSnapshot().state;
    const replacement = saved.batches.find((b) => b.id === saved.currentBatchId)?.storyIds[position];
    const removed = result.removed;
    toast.show({
      at: replacement ? `/story/${replacement}` : undefined,
      message: 'Swapped for another example. Nothing was recorded as a dislike.',
      undo: removed
        ? () => {
            const undone = dispatch(actions.restoreBatchStory, removed);
            if (!undone.ok) return toast.show({ message: undone.error?.message ?? 'That could not be undone.' });
            navigate(`/story/${removed.storyId}`, { replace: true });
          }
        : undefined,
    });
    if (replacement) navigate(`/story/${replacement}`, { replace: true });
  };

  const total = inBatch ? batch.storyIds.length + (batch.pending ?? 0) : 0;
  const facts = (
    <div className="stack">
      <JobFacts roleId={story.roleId} tickedDislikeIds={ticked}>
        {/* Beside the figures they cite, ahead of the job outlook. */}
        {[...notes.headsUps, ...notes.eases].map((match) => (
          <ReasonNote key={match.dislikeId} kind={match.kind} said={match.said} fact={match.fact} />
        ))}
      </JobFacts>
    </div>
  );
  const closer = (
    <section className="stack-sm" aria-labelledby="try">
      <h2 id="try">Ways to look closer</h2>
      <ul className="link-list">
        {otherSetting && (
          <li>
            <Link to={`/story/${otherSetting.id}`}>
              <span>Read the same role in another setting</span>
              <span className="meta">{otherSetting.setting}</span>
            </Link>
          </li>
        )}
        {taster && (
          <li>
            <Link to={`/taster/${taster.id}/${story.roleId}`}>
              <span>Try a small task from this work</span>
              <span className="meta">
                {taster.title}. About {taster.minutes} minutes.
              </span>
            </Link>
          </li>
        )}
        <li>
          <Link to={`/taster/${conversation.id}/${story.roleId}`}>
            <span>Plan a conversation with someone who does this</span>
            <span className="meta">A real person can tell you what a short example cannot.</span>
          </Link>
        </li>
      </ul>
      <SourceDrawer story={story} />
    </section>
  );

  return (
    <Page
      title={`${title}, ${story.setting.charAt(0).toLowerCase()}${story.setting.slice(1)}`}
      heading={title}
      above={
        <>
          {inBatch && <BatchProgress current={position + 1} total={total} />}
          <StoryLine roleId={story.roleId} storyId={story.id} />
        </>
      }
      lead={
        <>
          <p>{story.setting}</p>
          <IllustrativeLabel story={story} />
        </>
      }
    >
      <article className="sections">
        <div className="stack">
          {inBatch && batch.sparseEvidence && batch.slots[position] === 'fallback' && <p className="meta">Picked for variety, not as a suggestion: your answers so far do not yet point toward one kind of work.</p>}
          <StoryBody story={story} />
          <StoryPoints story={story} />
        </div>

        <section className="stack" aria-labelledby="want">
          <div className="stack-xs">
            <h2 id="want" ref={want} tabIndex={-1}>
              Would you want this in your day?
            </h2>
            <p>About this example only. Every answer is optional and saves as you choose it.</p>
          </div>
          {story.activities.map((activity) => (
            <SignalReaction key={activity.id} featureId={activity.featureId} scope={story.id} legend={activity.label} origin={{ kind: 'activity', id: activity.id }} />
          ))}
        </section>

        {moment && <PeopleMoment moment={moment} />}

        {/* What the person does ends here: the recap and the way on come straight after, the reference material below. */}
        {(said.length > 0 || inBatch) && (
        <div className="stack">
          {said.length > 0 && (
            <div className="stack-xs" role="status">
              <h2 className="h3">What you have said so far</h2>
              <ul className="plain-list">
                {said.map((entry) => (
                  <li key={entry.kind === 'activity' ? entry.activityId : entry.momentId}>{entry.text}</li>
                ))}
              </ul>
            </div>
          )}
          {inBatch && (
            <nav className="set-nav stack-sm" aria-label="Your set of three">
              <BatchProgress current={position + 1} total={total} />
              <div className="actions">
                <Button variant="primary" main onClick={goOn}>
                  {position + 1 < total ? 'Read the next story' : 'See what you noticed'}
                </Button>
                <Button
                  main
                  onClick={() => {
                    dispatch(actions.endBatch, undefined);
                    navigate('/');
                  }}
                >
                  Stop here
                </Button>
              </div>
              <div className="cluster cluster--loose">
                {previousId && (
                  <LinkButton variant="quiet" to={`/story/${previousId}`}>
                    Back to the previous story
                  </LinkButton>
                )}
                <Button variant="quiet" onClick={swap}>
                  Swap this example
                </Button>
              </div>
              <p className="meta">More about this job, a small task to try and the sources are below.</p>
            </nav>
          )}
        </div>
        )}

        {facts}
        {closer}

        {!inBatch && (
          <nav className="stack" aria-label="Where to go next">
            <hr className="rule" />
            <div className="actions">
              <LinkButton to="/library" variant="primary" main>
                Back to all examples
              </LinkButton>
              {batch && (
                <LinkButton to="/" main>
                  Return to your set of three
                </LinkButton>
              )}
            </div>
          </nav>
        )}
      </article>
    </Page>
  );
}
