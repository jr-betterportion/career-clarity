import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { catalog, type Story } from '../../content';
import { explainStory } from '../../rules/engine';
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
import { StoryBody } from '../components/StoryBody';
import { useToast } from '../components/Toast';
import { NotFound } from './NotFound';

export function StoryPage() {
  const { id = '' } = useParams();
  const story = catalog.story(id);
  if (!story) {
    return (
      <NotFound title="That example is not available.">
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

  // Exposure only: opening a story is not evidence of liking it.
  useEffect(() => {
    dispatch(actions.markStoryViewed, { storyId: story.id });
  }, [dispatch, story.id]);

  // Order comes from the frozen batch, never from a fresh ranking, so edits cannot move the page.
  const batch = state.batches.find((b) => b.id === state.currentBatchId && !b.endedAt);
  const position = batch ? batch.storyIds.indexOf(story.id) : -1;
  const inBatch = !!batch && position >= 0;
  const previousId = inBatch ? batch.storyIds[position - 1] : undefined;
  const nextId = inBatch ? batch.storyIds[position + 1] : undefined;

  const explanation = explainStory(story, state);
  const said = [
    ...(explanation.standing === 'supported' ? explanation.positives : []),
    ...(explanation.tension ? [explanation.tension] : []),
    ...explanation.supportingLikes,
    ...explanation.contextNotes,
  ];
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

  return (
    <Page
      title={`${title}, ${story.setting.charAt(0).toLowerCase()}${story.setting.slice(1)}`}
      heading={title}
      above={inBatch ? <BatchProgress current={position + 1} total={batch.storyIds.length + (batch.pending ?? 0)} /> : undefined}
      lead={
        <>
          <p>{story.setting}</p>
          <IllustrativeLabel story={story} />
        </>
      }
    >
      <article className="sections">
        <div className="stack">
          {inBatch && batch.sparseEvidence && batch.slots[position] === 'fallback' && <p className="meta">There is no evidence of what you prefer yet, so this one was picked for variety, not as a suggestion.</p>}
          <StoryBody story={story} />
          <div className="story-points">
            {[
              ['The satisfying part', story.satisfyingPart],
              ['The hard part', story.hardPart],
              ['What the work is for', story.purpose],
              ['What changes from place to place', story.variesByWorkplace],
            ].map(([heading, text]) => (
              <section key={heading}>
                <h2 className="h3">{heading}</h2>
                <p>{text}</p>
              </section>
            ))}
          </div>
        </div>

        {moment && <PeopleMoment moment={moment} />}

        <section className="stack" aria-labelledby="want">
          <div className="stack-xs">
            <h2 id="want">Would you want this in your day?</h2>
            <p>About this example only. Every answer is optional and saves as you choose it.</p>
          </div>
          {story.activities.map((activity) => (
            <SignalReaction key={activity.id} featureId={activity.featureId} scope={story.id} legend={activity.label} origin={{ kind: 'activity', id: activity.id }} />
          ))}
          {said.length > 0 && (
            <div className="stack-xs" role="status">
              <h3>What you have said so far</h3>
              <ul className="plain-list">
                {said.map((item) => (
                  <li key={`${item.featureId}:${item.text}`}>{item.text}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="stack">
          <JobFacts roleId={story.roleId} tickedDislikeIds={ticked} />
          {[...notes.headsUps, ...notes.eases].map((match) => (
            <ReasonNote key={match.dislikeId} kind={match.kind} said={match.said} fact={match.fact} />
          ))}
        </div>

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

        <nav className="stack" aria-label={inBatch ? 'Your set of three' : 'Where to go next'}>
          <hr className="rule" />
          {inBatch ? (
            <>
              <div className="actions">
                <Button variant="primary" main onClick={goOn}>
                  {nextId || batch.pending ? 'Read the next story' : 'See what you noticed'}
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
                  Not for this batch
                </Button>
              </div>
            </>
          ) : (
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
          )}
        </nav>
      </article>
    </Page>
  );
}
