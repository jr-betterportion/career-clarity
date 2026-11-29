import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { quoted } from '../../rules/text';
import { assessmentConfig, describeAssessment, FRAMEWORK_IDS, INTEREST_PROFILER_URL, validateAssessment, WG_GROUPS, type AssessmentInputs, type IntakeError } from '../../rules/assessments';
import * as actions from '../../state/actions';
import { LIMITS, type FrameworkId } from '../../state/schema';
import { useAppState } from '../../state/useAppState';
import { Button } from './Button';
import { SelectField, TextArea, TextField } from './Field';
import { Icon } from './Icon';
import { OptionGroup } from './OptionGroup';
import { ReorderList } from './ReorderList';
import { useToast } from './Toast';

const { frameworks, copy } = assessmentConfig;

/** One editable shape for all four forms; each framework reads only its own fields. */
interface Draft {
  geniuses: string[];
  competencies: string[];
  frustrations: string[];
  originalEntry: string;
  sourceChoice: string;
  themes: string[];
  areas: string[];
  orderKnown: boolean;
  sourceDescription: string;
  resultDate: string;
  resonance: string;
  note: string;
}
const BLANK: Draft = { geniuses: [], competencies: [], frustrations: [], originalEntry: '', sourceChoice: '', themes: [], areas: [], orderKnown: false, sourceDescription: '', resultDate: '', resonance: '', note: '' };
const draftFrom = (record: object | null | undefined): Draft => ({ ...BLANK, ...Object.fromEntries(Object.entries(record ?? {}).filter(([, value]) => value !== undefined)) });

function inputFor<F extends FrameworkId>(framework: F, draft: Draft, useInAdvice: boolean): AssessmentInputs[F] {
  const common = { sourceDescription: draft.sourceDescription, resultDate: draft.resultDate, resonance: draft.resonance, note: draft.note, useInAdvice };
  const own = {
    workingGenius: { geniuses: draft.geniuses, competencies: draft.competencies, frustrations: draft.frustrations },
    myersBriggs: { originalEntry: draft.originalEntry, sourceChoice: draft.sourceChoice || undefined },
    cliftonStrengths: { themes: draft.themes, orderKnown: draft.orderKnown },
    onetInterests: { areas: draft.areas, orderKnown: draft.orderKnown },
  }[framework];
  return { ...common, ...own } as AssessmentInputs[F];
}
/** The first message per field, for showing beside that field. */
const byField = (errors: readonly IntakeError[] | undefined) => Object.fromEntries([...(errors ?? [])].reverse().map((error) => [error.field, error.message])) as Record<string, string | undefined>;

const RESONANCE_OPTIONS = [
  { value: 'resonates', label: 'It resonates' },
  { value: 'partly', label: 'Partly' },
  { value: 'does_not_resonate', label: 'It does not' },
  { value: 'not_sure', label: 'Not sure' },
];
const RESONANCE_SAID: Record<string, string> = { resonates: 'it resonates', partly: 'it partly resonates', does_not_resonate: 'it does not resonate', not_sure: 'you are not sure it resonates' };
const SOURCE_OPTIONS = [
  { value: 'official_mbti', label: 'An official MBTI assessment' },
  { value: 'other_type_tool', label: 'Another type tool or quiz' },
  { value: 'not_sure', label: 'Not sure' },
];
const WG_LEGENDS = { geniuses: 'Geniuses', competencies: 'Competencies', frustrations: 'Frustrations' } as const;
const OWNERS: Record<FrameworkId, string> = {
  workingGenius: 'Working Genius belongs to The Table Group.',
  myersBriggs: 'Myers-Briggs and MBTI belong to The Myers-Briggs Company and the Myers & Briggs Foundation.',
  cliftonStrengths: 'CliftonStrengths and StrengthsFinder belong to Gallup.',
  onetInterests: 'The O*NET Interest Profiler belongs to the U.S. Department of Labor.',
};

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="field__error" role="alert">
      <Icon name="alert" size={16} />
      <span>{children}</span>
    </p>
  );
}

/** Toggle chips for picking a few items from a short list (Working Genius types). */
function ChipGroup({ legend, hint, options, selected, onToggle, error }: { legend: string; hint: string; options: readonly { id: string; label: string }[]; selected: string[]; onToggle: (id: string) => void; error?: string }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={`${id}-l`} aria-describedby={`${id}-h`} tabIndex={-1} data-invalid={error ? '' : undefined} className="chip-group">
      <p id={`${id}-l`} className="field-legend">
        {legend}
      </p>
      <p id={`${id}-h`} className="meta reaction__hint">
        {hint}
      </p>
      <div className="cluster">
        {options.map((option) => (
          <button key={option.id} type="button" className="toggle" aria-pressed={selected.includes(option.id)} onClick={() => onToggle(option.id)}>
            <Icon name="check" size={16} />
            {option.label}
          </button>
        ))}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

/** Pick from a long list into an ordered (or unordered) set: CliftonStrengths themes and O*NET interest areas. */
function OrderedPicker({ addLabel, hint, listLabel, noun, options, value, onChange, orderKnown, onOrderKnown, error }: { addLabel: string; hint: string; listLabel: string; noun: string; options: readonly { id: string; label: string }[]; value: string[]; onChange: (next: string[]) => void; orderKnown: boolean; onOrderKnown: (known: boolean) => void; error?: string }) {
  const [pick, setPick] = useState('');
  const label = (id: string) => options.find((option) => option.id === id)?.label ?? id;
  const add = () => {
    if (!pick) return;
    onChange([...value, pick]);
    setPick('');
  };
  return (
    <div className="stack-sm" data-invalid={error ? '' : undefined} tabIndex={-1}>
      <div className="field-row">
        <SelectField label={addLabel} hint={hint} placeholder="Choose one" options={options.filter((option) => !value.includes(option.id)).map((option) => ({ value: option.id, label: option.label }))} value={pick} onChange={(event) => setPick(event.target.value)} />
        <Button icon="plus" onClick={add}>
          Add
        </Button>
      </div>
      <ReorderList
        label={listLabel}
        noun={noun}
        ordered={orderKnown}
        items={value.map((id) => ({ id, name: label(id) }))}
        onMove={(id, direction) => {
          const from = value.indexOf(id);
          const next = [...value];
          next.splice(from + (direction === 'up' ? -1 : 1), 0, ...next.splice(from, 1));
          onChange(next);
        }}
        onRemove={(id) => onChange(value.filter((other) => other !== id))}
        empty={<p className="meta">Nothing added yet.</p>}
      />
      {error && <FieldError>{error}</FieldError>}
      <label className="checklist__row">
        <input type="checkbox" checked={orderKnown} onChange={(event) => onOrderKnown(event.target.checked)} />
        <span>I know the order, and the list above is in that order</span>
      </label>
    </div>
  );
}

function Panel({ framework, open, onToggle }: { framework: FrameworkId; open: boolean; onToggle: (open: boolean) => void }) {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const record = state.assessmentContext?.[framework] ?? null;
  const [draft, setDraft] = useState<Draft>(() => draftFrom(record));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [editing, setEditing] = useState(false);
  const [said, setSaid] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLElement>(null);
  const [focusInvalid, setFocusInvalid] = useState(0);
  useEffect(() => {
    if (focusInvalid) form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus();
  }, [focusInvalid]);

  const config = frameworks[framework];
  const showing = Object.values(errors).some(Boolean);
  /** Once an error shows, every change is re-checked so the message clears the moment the entry is valid. */
  const change = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (showing) {
      const result = validateAssessment(framework, inputFor(framework, next, false));
      setErrors(result.ok ? {} : byField(result.errors));
    }
  };
  const toggleIn = (group: 'geniuses' | 'competencies' | 'frustrations', id: string) => change({ [group]: draft[group].includes(id) ? draft[group].filter((other) => other !== id) : [...draft[group], id] });

  const save = (useInAdvice: boolean) => {
    const result = dispatch(actions.saveAssessment, { framework, input: inputFor(framework, draft, useInAdvice) } as actions.SaveAssessmentPayload);
    if (!result.ok) {
      // Nothing was saved: the last valid entry and everything else stay as they were.
      setErrors(byField(result.error?.fields));
      setSaid('');
      setFocusInvalid((n) => n + 1);
      return;
    }
    setErrors({});
    setEditing(false);
    setSaid(useInAdvice ? 'Saved. It will be used in your reflection.' : 'Saved. It is left out of your reflection until you choose to use it.');
    summary.current?.focus();
  };
  const remove = () => {
    const { removed } = dispatch(actions.deleteAssessment, { framework });
    setDraft(BLANK);
    setErrors({});
    setEditing(false);
    setSaid('');
    summary.current?.focus();
    if (removed) toast.show({ message: 'Removed.', undo: () => dispatch(actions.restoreAssessment, removed) });
  };

  const common = (
    <>
      {framework !== 'myersBriggs' && (
        <TextField label="Where the result came from" optional hint="For example the official assessment, a workshop or a free quiz." value={draft.sourceDescription} error={errors.sourceDescription} autoComplete="off" onChange={(event) => change({ sourceDescription: event.target.value })} />
      )}
      <TextField label="When you took it" optional hint="A year is enough, for example 2024. Leave it empty if you do not know." value={draft.resultDate} error={errors.resultDate} autoComplete="off" inputMode="numeric" onChange={(event) => change({ resultDate: event.target.value })} />
      <OptionGroup legend={copy.resonancePrompt} hint="Optional. If it does not resonate, the reflection will not build on it." options={RESONANCE_OPTIONS} value={draft.resonance || undefined} onChange={(value) => change({ resonance: value })} layout="four">
        {draft.resonance && (
          <div className="reaction__meta">
            <Button variant="quiet" onClick={() => change({ resonance: '' })}>
              Clear answer
            </Button>
          </div>
        )}
        {errors.resonance && <FieldError>{errors.resonance}</FieldError>}
      </OptionGroup>
      <TextArea label="What seems helpful or unhelpful about it, in your own words" optional hint={`Up to ${LIMITS.assessmentNote} characters. Shown back as your words and never interpreted.`} value={draft.note} error={errors.note} onChange={(event) => change({ note: event.target.value })} />
    </>
  );

  let fields: ReactNode;
  if (framework === 'workingGenius') {
    fields = WG_GROUPS.map((group) => <ChipGroup key={group} legend={WG_LEGENDS[group]} hint={`Up to ${frameworks.workingGenius.maximumPerGroup}. Leave it empty if you do not know them.`} options={frameworks.workingGenius.types} selected={draft[group]} onToggle={(id) => toggleIn(group, id)} error={errors[group]} />);
  } else if (framework === 'myersBriggs') {
    fields = (
      <>
        <TextField
          label="Your four-letter type"
          hint="For example INFJ. Capitals and spaces do not matter."
          value={draft.originalEntry}
          error={errors.originalEntry}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(event) => change({ originalEntry: event.target.value })}
          onBlur={() => {
            if (!draft.originalEntry.trim()) return;
            const result = validateAssessment('myersBriggs', inputFor('myersBriggs', draft, false));
            setErrors(result.ok ? {} : byField(result.errors));
          }}
        />
        <OptionGroup legend="Where did this type come from?" options={SOURCE_OPTIONS} value={draft.sourceChoice || undefined} onChange={(value) => change({ sourceChoice: value })} layout="stack">
          {errors.sourceChoice && <FieldError>{errors.sourceChoice}</FieldError>}
        </OptionGroup>
      </>
    );
  } else if (framework === 'cliftonStrengths') {
    fields = (
      <OrderedPicker
        addLabel="Add a theme"
        hint="Usually your top five, but one is enough. Themes you leave out mean nothing here."
        listLabel="Themes you entered"
        noun="theme"
        options={frameworks.cliftonStrengths.themes}
        value={draft.themes}
        onChange={(themes) => change({ themes })}
        orderKnown={draft.orderKnown}
        onOrderKnown={(orderKnown) => change({ orderKnown })}
        error={errors.themes}
      />
    );
  } else {
    fields = (
      <>
        <OrderedPicker
          addLabel="Add an interest area"
          hint={`Up to ${frameworks.onetInterests.maximumAreas}. No scores are needed.`}
          listLabel="Interest areas you entered"
          noun="interest area"
          options={frameworks.onetInterests.areas}
          value={draft.areas}
          onChange={(areas) => change({ areas })}
          orderKnown={draft.orderKnown}
          onOrderKnown={(orderKnown) => change({ orderKnown })}
          error={errors.areas}
        />
        <p className="meta">
          No result yet? The O*NET Interest Profiler is free on its own site: <a href={INTEREST_PROFILER_URL} rel="noreferrer">onetinterestprofiler.org</a>. This app does not run it or receive your answers.
        </p>
      </>
    );
  }

  return (
    <details className="disclosure disclosure--panel" open={open} onToggle={(event) => onToggle(event.currentTarget.open)}>
      <summary ref={summary}>
        <Icon name="chevron" />
        <span>
          <span className="panel__title">{config.label}</span>
          <span className="meta">{record ? (record.useInAdvice ? 'Saved and used in your reflection' : 'Saved, left out of your reflection') : 'Not entered'}</span>
        </span>
      </summary>
      <div className="disclosure__body">
        {record && !editing ? (
          <div className="stack-sm">
            <p className="meta">{copy.sourceLabel}</p>
            <p>{describeAssessment(framework, record as never)}</p>
            {(record.sourceDescription || record.resultDate) && <p className="meta">{[record.sourceDescription && `Source, in your words: ${record.sourceDescription}`, record.resultDate && `Taken: ${record.resultDate}`].filter(Boolean).join('. ')}</p>}
            {record.resonance && <p>You said {RESONANCE_SAID[record.resonance]}.</p>}
            {record.note && <p>Your note: {quoted(record.note)}</p>}
            <div className="cluster cluster--loose">
              <Button
                variant="quiet"
                onClick={() => {
                  setDraft(draftFrom(record));
                  setSaid('');
                  setEditing(true);
                }}
              >
                Edit
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  dispatch(actions.setAssessmentUse, { framework, useInAdvice: !record.useInAdvice });
                  setSaid(record.useInAdvice ? 'Left out of your reflection. The saved result is kept.' : 'It will be used in your reflection.');
                }}
              >
                {record.useInAdvice ? 'Leave out of my reflection' : 'Use in my reflection'}
              </Button>
              <Button variant="quiet" aria-label={`Delete your ${config.label} result`} onClick={remove}>
                Delete
              </Button>
            </div>
          </div>
        ) : (
          <form
            ref={form}
            className="stack"
            noValidate
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              save(true);
            }}
          >
            <p className="meta">Enter only what you already have. Anything left empty stays unknown; nothing is guessed from what you enter.</p>
            {fields}
            {common}
            <div className="actions">
              <Button type="submit" variant="primary">
                Save and use in my reflection
              </Button>
              <Button onClick={() => save(false)}>Save without using it</Button>
              {editing && (
                <Button
                  variant="quiet"
                  onClick={() => {
                    setEditing(false);
                    setErrors({});
                    summary.current?.focus();
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        )}
        <p role="status" className="saved-line">
          {said}
        </p>
        <p className="meta">
          {OWNERS[framework]} Career Clarity is independent and not endorsed by them.
        </p>
      </div>
    </details>
  );
}

/**
 * "Bring results you already have (optional)": manual entry for the four frameworks, one panel open at a time.
 * Every result is something the person reports. Nothing here administers a test, and a failed save changes nothing.
 */
export function AssessmentIntake() {
  const [open, setOpen] = useState<FrameworkId | null>(null);
  return (
    <div className="panels">
      {FRAMEWORK_IDS.map((framework) => (
        <Panel key={framework} framework={framework} open={open === framework} onToggle={(isOpen) => setOpen((current) => (isOpen ? framework : current === framework ? null : current))} />
      ))}
    </div>
  );
}
