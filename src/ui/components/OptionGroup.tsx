import { useId, type ReactNode, type Ref } from 'react';
import { AnswerPen } from '../art/Art';
import { Icon } from './Icon';

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  /** The question in full. It is the group's accessible name. */
  legend: ReactNode;
  hint?: ReactNode;
  options: readonly Option<T>[];
  /** Nothing is preselected: `undefined` leaves every option empty. */
  value: T | undefined;
  onChange: (value: T) => void;
  /** `row` three across, `four` 2 by 2 then four across, `stack` one per line. */
  layout?: 'row' | 'four' | 'stack';
  /** `read` sets the legend in Lora for a question that leads a block. */
  tone?: 'ui' | 'read';
  /** Replaces the options (the "Skipped" row). */
  replaceOptions?: ReactNode;
  /** Quiet buttons and disclosures under the options. */
  children?: ReactNode;
  /** The story's pen underlines the chosen answer (story reactions only; never on forms). */
  pen?: boolean;
  ref?: Ref<HTMLFieldSetElement>;
}

/** Native radios in a fieldset, styled as 48px options. Selected shows a fill, a heavier border, heavier text and a check. */
export function OptionGroup<T extends string>({ legend, hint, options, value, onChange, layout = 'row', tone = 'ui', replaceOptions, children, pen, ref }: Props<T>) {
  const name = useId();
  const hintId = useId();
  return (
    <fieldset ref={ref} tabIndex={-1} className={`reaction${tone === 'read' ? ' reaction--read' : ''}`} aria-describedby={hint ? hintId : undefined}>
      <legend>{legend}</legend>
      {hint && (
        <p id={hintId} className="meta reaction__hint">
          {hint}
        </p>
      )}
      {replaceOptions ?? (
        <div className={`options${layout === 'row' ? '' : ` options--${layout}`}`}>
          {options.map((option) => (
            <label key={option.value} className="option">
              <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
              <span className="option__ring">
                <Icon name="check" size={12} />
              </span>
              {pen ? (
                <span className="option__text">
                  {option.label}
                  <AnswerPen />
                </span>
              ) : (
                <span>{option.label}</span>
              )}
            </label>
          ))}
        </div>
      )}
      {children}
    </fieldset>
  );
}
