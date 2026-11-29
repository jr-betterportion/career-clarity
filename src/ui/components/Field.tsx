import { useId, useState, type ChangeEvent, type ComponentProps, type ReactNode } from 'react';
import { Icon } from './Icon';

interface FieldProps {
  /** Always visible, above the field. */
  label: ReactNode;
  hint?: ReactNode;
  /** What happened and how to fix it. Shown under the field and tied to it. */
  error?: string | null;
  /** Adds "(optional)" to the label. */
  optional?: boolean;
  /** Extra class on the wrapper (`search` insets the text for a leading icon). */
  wrapClassName?: string;
  /** A decorative icon laid over the start of the field. */
  before?: ReactNode;
}

function useField({ hint, error }: Pick<FieldProps, 'hint' | 'error'>) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return { id, describedBy };
}

function Frame({ id, label, hint, error, optional, wrapClassName, before, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={`field${wrapClassName ? ` ${wrapClassName}` : ''}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      <div className="field__control">
        {before}
        {children}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="meta field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/** A labelled 48px text input. Pass any `<input>` prop; `error` sets `aria-invalid` and shows the message. */
export function TextField({ label, hint, error, optional, wrapClassName, before, ...input }: FieldProps & Omit<ComponentProps<'input'>, 'id'>) {
  const { id, describedBy } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error, optional, wrapClassName, before }}>
      <input id={id} type="text" aria-describedby={describedBy} aria-invalid={error ? true : undefined} {...input} />
    </Frame>
  );
}

/** The multi-line version of `TextField`. */
export function TextArea({ label, hint, error, optional, wrapClassName, before, ...textarea }: FieldProps & Omit<ComponentProps<'textarea'>, 'id'>) {
  const { id, describedBy } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error, optional, wrapClassName, before }}>
      <textarea id={id} rows={3} aria-describedby={describedBy} aria-invalid={error ? true : undefined} {...textarea} />
    </Frame>
  );
}

interface SelectProps extends FieldProps {
  /** Options sharing a `group` sit together under that name. */
  options: readonly { value: string; label: string; group?: string }[];
  /** The first, empty choice ("Choose a role"). Omit when one option is always selected. */
  placeholder?: string;
}

/** A labelled native `<select>`. */
export function SelectField({ label, hint, error, optional, wrapClassName, before, options, placeholder, ...select }: SelectProps & Omit<ComponentProps<'select'>, 'id'>) {
  const { id, describedBy } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error, optional, wrapClassName, before }}>
      <select id={id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} {...select}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {[...new Set(options.map((option) => option.group))].map((group) => {
          const items = options
            .filter((option) => option.group === group)
            .map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ));
          return group === undefined ? items : <optgroup key={group} label={group}>{items}</optgroup>;
        })}
      </select>
    </Frame>
  );
}

/**
 * Text that saves as it is typed, so it survives a reload without a Save button. `onSave` returns a message when
 * the core refuses the text (too long); the typed text stays on screen and the last saved text stays saved.
 */
function useSavedText(saved: string, onSave: (text: string) => string | undefined) {
  const [text, setText] = useState(saved);
  const [seen, setSeen] = useState(saved);
  const [error, setError] = useState<string>();
  // The saved value changed from outside this field (Undo, import): show it.
  if (saved !== seen) {
    setSeen(saved);
    if (saved.trim() !== text.trim()) {
      setText(saved);
      setError(undefined);
    }
  }
  return {
    value: text,
    error,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setText(event.target.value);
      setError(onSave(event.target.value));
    },
  };
}

interface SavedProps extends Omit<FieldProps, 'error'> {
  saved: string | undefined;
  onSave: (text: string) => string | undefined;
}

export function SavedTextArea({ saved, onSave, ...rest }: SavedProps & Omit<ComponentProps<'textarea'>, 'id' | 'value' | 'onChange'>) {
  return <TextArea {...rest} {...useSavedText(saved ?? '', onSave)} />;
}

export function SavedTextField({ saved, onSave, ...rest }: SavedProps & Omit<ComponentProps<'input'>, 'id' | 'value' | 'onChange'>) {
  return <TextField autoComplete="off" {...rest} {...useSavedText(saved ?? '', onSave)} />;
}
