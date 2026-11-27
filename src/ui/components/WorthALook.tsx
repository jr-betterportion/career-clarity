import { Link } from 'react-router';
import { catalog } from '../../content';
import { worthALook } from '../../rules/taskmix';
import { useAppState } from '../../state/useAppState';
import { ReasonChip } from './Reason';

/** "Worth a look": roles with plain reasons. No score, no order number, nothing about the person as a figure. Used by Explore and My clues. */
export function WorthALook() {
  const { state } = useAppState();
  const { items, notEnoughYet } = worthALook(state);
  return (
    <section className="stack" aria-labelledby="worth">
      <h2 id="worth">Worth a look</h2>
      {notEnoughYet ? (
        <p>There is not enough to go on yet. A few more examples would help, or you can stop here.</p>
      ) : (
        <>
          <p>These come from what you said, set against each job's published task mix. They are places to look, not answers. Open one to see the figures behind each note.</p>
          <ul className="stack">
            {items.map((item) => {
              const story = catalog.story(item.storyId);
              return (
                <li key={item.roleId} className="stack-xs">
                  <h3>
                    <Link className="tap" to={`/story/${item.storyId}`}>{catalog.role(item.roleId)?.title}</Link>
                  </h3>
                  {story && <p className="meta">In this example: {story.setting}</p>}
                  {item.reasons.map((reason) => (reason.kind === 'reaction' ? <p key={reason.signalId}>{reason.text}</p> : null))}
                  {item.tension && <p>{item.tension}</p>}
                  {(item.headsUps.length > 0 || item.reasons.some((reason) => reason.kind === 'eases')) && (
                    <div className="cluster">
                      {item.reasons.map((reason) =>
                        reason.kind === 'eases' ? (
                          <ReasonChip key={reason.dislikeId} kind="eases">
                            {reason.chip}
                          </ReasonChip>
                        ) : null,
                      )}
                      {item.headsUps.map((match) => (
                        <ReasonChip key={match.dislikeId} kind="heads_up">
                          {match.chip}
                        </ReasonChip>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
