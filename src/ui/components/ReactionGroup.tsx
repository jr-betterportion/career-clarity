import { useEffect, useRef, useState } from 'react';
import { catalog } from '../../content';
import { GLOBAL_SCOPE, currentSignals, effectiveSignal } from '../../rules/engine';
import * as actions from '../../state/actions';
import type { Answer, Reason, Signal } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button } from './Button';
import { Disclosure } from './Disclosure';
import { OptionGroup, type Option } from './OptionGroup';
import { useToast } from './Toast';

const ANSWER_OPTIONS: Option<Exclude<Answer, 'skipped'>>[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'not_sure', label: 'Not sure' },
];

/** The optional reasons after No (PRODUCT_RULES section 2), in the person's voice. */
export const REASON_OPTIONS: Option<Reason>[] = [
  { value: 'dislike_activity', label: 'I do not enjoy this kind of task' },
  { value: 'dislike_condition', label: 'I do not like the conditions around it' },
  { value: 'unfamiliar', label: 'I have not tried it, so I cannot tell' },
  { value: 'skill_gap', label: 'I have not learned how to do it yet' },
  { value: 'different_setting', label: 'I might like it in a different setting' },
  { value: 'practical_constraint', label: 'Something practical gets in the way' },
];

export interface ReactionGroupProps {
  /** The activity or question in full. */
  legend: string;
  /** Lora legend for a question that leads its own block (the one-at-a-time prompts). */
  tone?: 'ui' | 'read';
  hint?: string;
  value: Answer | undefined;
  /** Called the moment an option is chosen, and with `skipped` for Skip. */
  onAnswer: (answer: Answer) => void;
  /** "Clear answer" (and "Answer" after a skip). Omit to hide it. */
  onClear?: () => void;
  reason?: Reason | null;
  /** Omit to hide the optional why after No. */
  onReason?: (reason: Reason | null) => void;
  /** "Make this my answer everywhere". Omit to hide it. */
  onApplyGenerally?: () => void;
  /** Underline the chosen answer with the story's pen. */
  pen?: boolean;
  /** The question is about a working condition, not a task, so the first reason after No is worded for that. */
  condition?: boolean;
}

/**
 * Yes / No / Not sure as native radios, with a quiet Skip, "Clear answer", the optional why after No and
 * "Make this my answer everywhere". Presentational: `SignalReaction` below wires it to the saved state.
 */
export function ReactionGroup({ legend, tone, hint, value, onAnswer, onClear, reason, onReason, onApplyGenerally, pen, condition }: ReactionGroupProps) {
  const group = useRef<HTMLFieldSetElement>(null);
  // Skip, Clear answer and "Make this my answer everywhere" remove the button that was pressed, so focus goes back to the group.
  const [refocus, setRefocus] = useState(0);
  useEffect(() => {
    if (refocus) group.current?.focus();
  }, [refocus]);
  const thenRefocus = (run: () => void) => () => {
    run();
    setRefocus((n) => n + 1);
  };

  const skipped = value === 'skipped';
  const reasons = condition ? REASON_OPTIONS.map((option) => (option.value === 'dislike_activity' ? { ...option, label: 'I would not want this in my work' } : option)) : REASON_OPTIONS;
  const reasonLabel = reasons.find((option) => option.value === reason)?.label;
  return (
    <OptionGroup
      ref={group}
      legend={legend}
      tone={tone}
      hint={hint}
      options={ANSWER_OPTIONS}
      pen={pen}
      value={skipped ? undefined : value}
      onChange={onAnswer}
      replaceOptions={
        skipped ? (
          <p className="reaction__skipped">
            <span>Skipped</span>
            {onClear && (
              <Button variant="quiet" onClick={thenRefocus(onClear)} aria-label={`Answer: ${legend}`}>
                Answer
              </Button>
            )}
          </p>
        ) : undefined
      }
    >
      {value === 'no' && onReason && (
        <Disclosure summary={reasonLabel ? `Why: ${reasonLabel}` : 'Say why (optional)'}>
          <OptionGroup legend="What is behind the No?" hint="Your No is saved either way." options={reasons} value={reason ?? undefined} onChange={onReason} layout="stack">
            {reason && (
              <div className="reaction__meta">
                <Button variant="quiet" onClick={() => onReason(null)}>
                  Clear reason
                </Button>
              </div>
            )}
          </OptionGroup>
        </Disclosure>
      )}
      {!skipped && (
        <div className="reaction__meta">
          {value === undefined ? (
            <Button variant="quiet" onClick={thenRefocus(() => onAnswer('skipped'))} aria-label={`Skip: ${legend}`}>
              Skip
            </Button>
          ) : (
            onClear && (
              <Button variant="quiet" onClick={thenRefocus(onClear)} aria-label={`Clear answer: ${legend}`}>
                Clear answer
              </Button>
            )
          )}
          {value !== undefined && onApplyGenerally && (
            <Button variant="quiet" onClick={thenRefocus(onApplyGenerally)} aria-label={`Make this my answer everywhere: ${legend}`}>
              Make this my answer everywhere
            </Button>
          )}
        </div>
      )}
    </OptionGroup>
  );
}

interface SignalReactionProps {
  featureId: string;
  /** `GLOBAL_SCOPE` for the original prompts and work conditions, or the story id for a reaction inside a story. */
  scope: string;
  legend: string;
  tone?: 'ui' | 'read';
  /** Where the answer is given, kept with the signal for provenance. */
  origin: NonNullable<Signal['origin']>;
}

/**
 * A `ReactionGroup` bound to the saved state: answers save at once, "Clear answer" offers Undo, and inside a
 * story a general answer shows through until the person answers for that story.
 */
export function SignalReaction({ featureId, scope, legend, tone, origin }: SignalReactionProps) {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const inStory = scope !== GLOBAL_SCOPE;
  const signal = inStory ? effectiveSignal(state.signals, featureId, scope) : currentSignals(state.signals).find((s) => s.featureId === featureId && s.scope === GLOBAL_SCOPE);
  const own = signal?.scope === scope;
  // A general Skip is not an answer worth showing inside a story.
  const shown = signal && (own || signal.answer !== 'skipped') ? signal : undefined;

  const say = (result: { ok: boolean; error?: { message: string } }) => {
    if (!result.ok && result.error) toast.show({ message: result.error.message });
  };

  return (
    <ReactionGroup
      legend={legend}
      tone={tone}
      pen={inStory}
      condition={catalog.feature(featureId)?.type === 'context'}
      hint={shown && !own ? 'This is your general answer. Choosing here changes it for this example only.' : undefined}
      value={shown?.answer}
      reason={shown?.reason}
      onAnswer={(answer) => say(dispatch(actions.answerReaction, { featureId, scope, answer, origin }))}
      onReason={own ? (reason) => say(dispatch(actions.setReactionReason, { featureId, scope, reason })) : undefined}
      onClear={
        own
          ? () => {
              const { removed } = dispatch(actions.clearReaction, { featureId, scope });
              if (removed && removed.answer !== 'skipped') toast.show({ message: 'Answer cleared.', undo: () => dispatch(actions.restoreReaction, { signal: removed }) });
            }
          : undefined
      }
      onApplyGenerally={
        inStory && own && signal.answer !== 'skipped'
          ? () => {
              const result = dispatch(actions.applyGenerally, { featureId, storyId: scope });
              toast.show({ message: result.ok ? 'This is now your answer everywhere.' : (result.error?.message ?? 'That could not be saved.') });
            }
          : undefined
      }
    />
  );
}
