import { content } from '../../content';
import * as actions from '../../state/actions';
import { useAppState } from '../../state/useAppState';
import { Checklist } from './Checklist';

const GROUPS = [
  { group: 'task', legend: 'Tasks' },
  { group: 'condition', legend: 'Conditions' },
  { group: 'people', legend: 'People and leadership' },
] as const;

/**
 * Dislikes from past work: three ticked lists, saved as they are ticked. No free text: the research keeps the app
 * free of note-taking. Used by `/questions` step 3 and by My clues.
 */
export function DislikesEditor() {
  const { state, dispatch } = useAppState();
  const ticked = state.dislikes?.ticked ?? [];
  return (
    <div className="stack">
      {GROUPS.map(({ group, legend }) => (
        <Checklist key={group} legend={legend} items={content.dislikes.filter((dislike) => dislike.group === group)} checkedIds={ticked} onToggle={(dislikeId, isTicked) => dispatch(actions.toggleDislike, { dislikeId, ticked: isTicked })} />
      ))}
    </div>
  );
}
