import { useEffect, useRef, useState, type FormEvent } from 'react';
import { content } from '../../content';
import * as actions from '../../state/actions';
import { LIMITS } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button } from './Button';
import { Checklist } from './Checklist';
import { TextField } from './Field';
import { useToast } from './Toast';

const GROUPS = [
  { group: 'task', legend: 'Tasks' },
  { group: 'condition', legend: 'Conditions' },
  { group: 'people', legend: 'People and leadership' },
] as const;

const valid = (text: string) => text.trim().length > 0 && text.trim().length <= LIMITS.shortText;

/**
 * Dislikes from past work: three ticked lists plus the person's own words (add, edit, remove with Undo).
 * Everything saves as it is made. Own words are stored and shown back as text, never interpreted.
 * Used by `/questions` step 3 and by My clues.
 */
export function DislikesEditor() {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const ticked = state.dislikes?.ticked ?? [];
  const own = state.dislikes?.own ?? [];

  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState<string>();
  const [editing, setEditing] = useState<{ id: string; text: string; error?: string } | null>(null);
  const addInput = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  // After Save, Cancel or Remove the pressed button is gone: send focus somewhere sensible.
  const [focusTarget, setFocusTarget] = useState<{ id: string | null; n: number }>({ id: null, n: 0 });
  useEffect(() => {
    if (!focusTarget.n) return;
    (focusTarget.id ? list.current?.querySelector<HTMLElement>(`[data-edit="${focusTarget.id}"]`) : addInput.current)?.focus();
  }, [focusTarget]);
  const focusOn = (id: string | null) => setFocusTarget((previous) => ({ id, n: previous.n + 1 }));

  const add = (event: FormEvent) => {
    event.preventDefault();
    const result = dispatch(actions.addOwnDislike, { text: draft });
    if (!result.ok) {
      setAddError(result.error?.message);
      addInput.current?.focus();
      return;
    }
    setDraft('');
    setAddError(undefined);
  };
  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const result = dispatch(actions.editOwnDislike, { id: editing.id, text: editing.text });
    if (!result.ok) return setEditing({ ...editing, error: result.error?.message });
    setEditing(null);
    focusOn(editing.id);
  };
  const remove = (id: string) => {
    const { removed } = dispatch(actions.removeOwnDislike, { id });
    if (removed) toast.show({ message: 'Removed.', undo: () => dispatch(actions.addOwnDislike, removed) });
    focusOn(null);
  };

  return (
    <div className="stack">
      {GROUPS.map(({ group, legend }) => (
        <Checklist key={group} legend={legend} items={content.dislikes.filter((dislike) => dislike.group === group)} checkedIds={ticked} onToggle={(dislikeId, isTicked) => dispatch(actions.toggleDislike, { dislikeId, ticked: isTicked })} />
      ))}

      <section className="stack-sm" aria-label="In your own words">
        <form className="field-row" onSubmit={add} noValidate>
          <TextField
            ref={addInput}
            label="Something else, in your own words"
            optional
            hint={`A few words is enough, up to ${LIMITS.shortText} characters. It is saved as you wrote it.`}
            value={draft}
            error={addError}
            autoComplete="off"
            onChange={(event) => {
              setDraft(event.target.value);
              if (addError && valid(event.target.value)) setAddError(undefined);
            }}
          />
          <Button type="submit" icon="plus">
            Add
          </Button>
        </form>
        {own.length > 0 && (
          <ul className="row-list row-list--open" ref={list} aria-label="Added in your own words">
            {own.map((item) =>
              editing?.id === item.id ? (
                <li key={item.id}>
                  <form className="row-list__edit stack-sm" onSubmit={saveEdit} noValidate>
                    <TextField
                      label="Edit your words"
                      autoFocus
                      value={editing.text}
                      error={editing.error}
                      autoComplete="off"
                      onChange={(event) => setEditing({ id: item.id, text: event.target.value, error: editing.error && !valid(event.target.value) ? editing.error : undefined })}
                    />
                    <div className="cluster cluster--loose">
                      <Button type="submit">Save changes</Button>
                      <Button
                        variant="quiet"
                        onClick={() => {
                          setEditing(null);
                          focusOn(item.id);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </li>
              ) : (
                <li key={item.id}>
                  <span className="row-list__text">{item.text}</span>
                  <span className="cluster cluster--loose">
                    <Button variant="quiet" data-edit={item.id} aria-label={`Edit: ${item.text}`} onClick={() => setEditing({ id: item.id, text: item.text })}>
                      Edit
                    </Button>
                    <Button variant="quiet" aria-label={`Remove: ${item.text}`} onClick={() => remove(item.id)}>
                      Remove
                    </Button>
                  </span>
                </li>
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
