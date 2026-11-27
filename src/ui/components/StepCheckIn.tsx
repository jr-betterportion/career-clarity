import { useRef, useState } from 'react';
import { EXPERIMENT_MODE_LABELS, EXPERIMENT_STATUS_LABELS } from '../../rules/reflection';
import type { ExperimentPatch } from '../../state/actions';
import { EXPERIMENT_STATUSES, type ExperimentRecord, type ExperimentStatus } from '../../state/schema';
import { Button } from './Button';
import { longDate } from '../dates';
import { SavedTextArea, SelectField, TextField } from './Field';

interface Props {
  /** Undefined until the person saves or writes something. */
  record: ExperimentRecord | undefined;
  /** Saves part of the step (creating it if needed). Returns the core's message when it is refused. */
  write: (patch: ExperimentPatch) => string | undefined;
  /** Sets the self-reported status. Returns the core's message when it is refused. */
  setStatus: (status: ExperimentStatus) => string | undefined;
  /** A conversation records "what you learned"; everything else records a takeaway. */
  noteField?: 'takeaway' | 'learned';
  noteLabel: string;
  noteHint?: string;
  saveLabel?: string;
  /** The page's one main action (the taster page). */
  primary?: boolean;
  /** Adds "Stop here": stopping is its own status, and what was written is kept. */
  withStop?: boolean;
  /** What the status choice shows before anything is saved. */
  defaultStatus?: ExperimentStatus;
}

// The hint under the choice says once that this is the person's own record, so the options do not each repeat it.
const STATUS_OPTIONS = EXPERIMENT_STATUSES.map((value) => ({ value, label: EXPERIMENT_STATUS_LABELS[value].replace(' (self-reported)', '') }));

/**
 * The check-in for one saved step: what was learned (saved as typed), an optional date-only date and where the
 * person says they are. Planned, started, tried, completed and stopped stay distinct, and all are self-reported.
 * Used by Next step and by the taster page.
 */
export function StepCheckIn({ record, write, setStatus, noteField = 'takeaway', noteLabel, noteHint, saveLabel = 'Save check-in', primary, withStop, defaultStatus = 'in_progress' }: Props) {
  const [status, setLocalStatus] = useState<ExperimentStatus>(record?.status ?? defaultStatus);
  const [seen, setSeen] = useState(record?.status);
  if (record?.status !== seen) {
    setSeen(record?.status);
    if (record) setLocalStatus(record.status);
  }
  const [date, setDate] = useState(record?.date ?? '');
  const [errors, setErrors] = useState<{ date?: string; status?: string }>({});
  const [said, setSaid] = useState('');
  const dateInput = useRef<HTMLInputElement>(null);
  const statusInput = useRef<HTMLSelectElement>(null);

  const save = (next: ExperimentStatus) => {
    setSaid('');
    const dateError = write({ date });
    if (dateError) {
      dateInput.current?.focus();
      return setErrors({ date: dateError });
    }
    const statusError = setStatus(next);
    if (statusError) {
      statusInput.current?.focus();
      return setErrors({ status: statusError });
    }
    setErrors({});
    setLocalStatus(next);
    setSaid(`Saved. Status: ${EXPERIMENT_STATUS_LABELS[next].toLowerCase()}${date ? `, dated ${longDate(date)}` : ''}.`);
  };

  return (
    <div className="stack">
      <SavedTextArea
        label={noteLabel}
        optional
        hint={noteHint ?? 'Saved as you type. It is only shown back to you.'}
        saved={noteField === 'learned' ? record?.conversation?.learned : record?.takeaway}
        onSave={(text) => write(noteField === 'learned' ? { conversation: { learned: text } } : { takeaway: text })}
      />
      <div className="field-pair">
        <SelectField
          label="Where are you with this?"
          ref={statusInput}
          hint={`This is your own record: nothing is checked or graded.${record && record.mode !== 'in_app' ? ` ${EXPERIMENT_MODE_LABELS[record.mode].replace(/ \(self-reported.*$/, '')}.` : ''}`}
          options={STATUS_OPTIONS}
          value={status}
          error={errors.status}
          onChange={(event) => {
            setLocalStatus(event.target.value as ExperimentStatus);
            setErrors((previous) => ({ ...previous, status: undefined }));
          }}
        />
        <TextField
          ref={dateInput}
          label="Date"
          optional
          type="date"
          hint="The day you plan to do it, or the day you did."
          value={date}
          error={errors.date}
          onChange={(event) => {
            setDate(event.target.value);
            setErrors((previous) => ({ ...previous, date: undefined }));
          }}
        />
      </div>
      <div className="actions">
        <Button variant={primary ? 'primary' : 'secondary'} main={primary} onClick={() => save(status)}>
          {saveLabel}
        </Button>
        {withStop && (
          <Button main={primary} onClick={() => save('stopped')}>
            Stop here
          </Button>
        )}
      </div>
      <p role="status" className="saved-line">
        {said}
      </p>
    </div>
  );
}
