import { useEffect, useRef, useState } from 'react';
import * as actions from '../../state/actions';
import { LIMITS, type WorkplaceAnswer } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button } from './Button';
import { Disclosure } from './Disclosure';
import { TextArea } from './Field';
import { OptionGroup, type Option } from './OptionGroup';
import { useToast } from './Toast';

/** Always this order. All four look the same: no red for Draining, no warm color for Energizing. */
export const WORKPLACE_OPTIONS: Option<WorkplaceAnswer>[] = [
  { value: 'draining', label: 'Draining' },
  { value: 'fine', label: 'Fine' },
  { value: 'energizing', label: 'Energizing' },
  { value: 'not_sure', label: 'Not sure' },
];

export interface WorkplaceReactionGroupProps {
  legend: string;
  tone?: 'ui' | 'read';
  value: WorkplaceAnswer | undefined;
  onAnswer: (answer: WorkplaceAnswer) => void;
  onClear?: () => void;
  note?: string;
  /** Saves the note when the field loses focus. Return a message to show it as the field's error (the text is kept). */
  onNote?: (text: string) => string | undefined;
}

/** Draining / Fine / Energizing / Not sure with an optional note. Presentational: `WorkplaceReaction` binds it to the state. */
export function WorkplaceReactionGroup({ legend, tone, value, onAnswer, onClear, note, onNote }: WorkplaceReactionGroupProps) {
  const group = useRef<HTMLFieldSetElement>(null);
  const [refocus, setRefocus] = useState(0);
  const [noteError, setNoteError] = useState<string>();
  useEffect(() => {
    if (refocus) group.current?.focus();
  }, [refocus]);

  return (
    <OptionGroup ref={group} legend={legend} tone={tone} options={WORKPLACE_OPTIONS} value={value} onChange={onAnswer} layout="four">
      {value !== undefined && (
        <>
          {onNote && (
            <Disclosure summary={note ? 'Your note' : 'Add a note (optional)'} flush>
              <TextArea
                key={note}
                label="A note for yourself"
                hint="Saved when you leave the field. It is only shown back to you."
                defaultValue={note}
                error={noteError}
                onBlur={(event) => {
                  if (event.target.value.trim() !== (note ?? '')) setNoteError(onNote(event.target.value));
                }}
                onInput={(event) => {
                  if (noteError && event.currentTarget.value.trim().length <= LIMITS.noteText) setNoteError(undefined);
                }}
              />
            </Disclosure>
          )}
          {onClear && (
            <div className="reaction__meta">
              <Button
                variant="quiet"
                aria-label={`Clear answer: ${legend}`}
                onClick={() => {
                  onClear();
                  setRefocus((n) => n + 1);
                }}
              >
                Clear answer
              </Button>
            </div>
          )}
        </>
      )}
    </OptionGroup>
  );
}

/** A `WorkplaceReactionGroup` bound to the saved reaction for one people moment or scenario id. */
export function WorkplaceReaction({ id, legend, tone }: { id: string; legend: string; tone?: 'ui' | 'read' }) {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const reaction = state.workplaceReactions?.[id];
  return (
    <WorkplaceReactionGroup
      legend={legend}
      tone={tone}
      value={reaction?.answer}
      note={reaction?.note}
      onAnswer={(answer) => {
        const result = dispatch(actions.setWorkplaceReaction, { id, answer });
        if (!result.ok && result.error) toast.show({ message: result.error.message });
      }}
      onNote={(text) => (reaction ? dispatch(actions.setWorkplaceReaction, { id, answer: reaction.answer, note: text }).error?.message : undefined)}
      onClear={() => {
        const { removed } = dispatch(actions.clearWorkplaceReaction, { id });
        if (removed) toast.show({ message: 'Answer cleared.', undo: () => dispatch(actions.setWorkplaceReaction, removed) });
      }}
    />
  );
}
