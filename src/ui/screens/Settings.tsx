import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import { catalog } from '../../content';
import * as actions from '../../state/actions';
import { readableExportText } from '../../state/exports';
import { LIMITS } from '../../state/schema';
import { summarizeState, type StateSummary } from '../../state/serialize';
import type { ImportPreview } from '../../state/store';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { Disclosure } from '../components/Disclosure';
import { DeleteEverythingDialog, Dialog } from '../components/Dialog';
import { TextField } from '../components/Field';
import { Page } from '../components/Page';
import { useToast } from '../components/Toast';
import { longDate } from '../dates';
import { backupFilename, downloadText } from '../download';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const parts = (summary: StateSummary) =>
  [
    summary.reactions && count(summary.reactions, 'answer about activities and conditions', 'answers about activities and conditions'),
    summary.dislikes && count(summary.dislikes, 'thing that drained you', 'things that drained you'),
    summary.peopleReactions && count(summary.peopleReactions, 'reaction to people and leadership', 'reactions to people and leadership'),
    summary.savedResults && count(summary.savedResults, 'result you entered', 'results you entered'),
    summary.directions && count(summary.directions, 'chosen direction', 'chosen directions'),
    summary.nextSteps && count(summary.nextSteps, 'saved step', 'saved steps'),
    summary.notes && count(summary.notes, 'note', 'notes'),
  ].filter((line): line is string => !!line);

/** What a saved document holds, as counts of things the person entered. */
function Holds({ summary }: { summary: StateSummary }) {
  if (summary.isEmpty) return <p>Nothing saved.</p>;
  const lines = parts(summary);
  return (
    <ul className="plain-list">
      <li>Last changed {longDate(summary.updatedAt)}</li>
      {lines.length ? lines.map((line) => <li key={line}>{line}</li>) : <li>Reading progress only</li>}
    </ul>
  );
}

/** One side of the replace dialog in two short lines: when it was last changed and how much it holds. */
function Side({ title, summary }: { title: string; summary: StateSummary }) {
  const total = summary.reactions + summary.dislikes + summary.peopleReactions + summary.savedResults + summary.directions + summary.nextSteps + summary.notes;
  return (
    <div>
      <h3 className="dialog__side">{title}</h3>
      <p>{summary.isEmpty ? 'Nothing saved.' : `Last changed ${longDate(summary.updatedAt)}. ${total ? count(total, 'saved item', 'saved items') : 'Reading progress only'}.`}</p>
    </div>
  );
}

export function Settings() {
  const { state, status, dispatch, store } = useAppState();
  const toast = useToast();
  const navigate = useNavigate();
  const file = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string>();
  const [preview, setPreview] = useState<Extract<ImportPreview, { ok: true }> | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [said, setSaid] = useState('');
  const summary = summarizeState(state);

  const backup = () => {
    downloadText(backupFilename(), store.exportJson());
    toast.show({ message: 'Backup downloaded' });
  };
  const plan = () => {
    downloadText(backupFilename('plan', 'txt'), readableExportText(state, new Date().toISOString()), 'text/plain');
    toast.show({ message: 'Text file downloaded' });
  };
  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    setSaid('');
    // A file far over the limit is refused by the same check without reading it all into memory.
    const text = chosen.size > LIMITS.importMaxChars * 4 ? 'x'.repeat(LIMITS.importMaxChars + 1) : await chosen.text().catch(() => '');
    const result = store.previewImport(text);
    if (!result.ok) {
      setPreview(null);
      setImportError(result.message);
      return;
    }
    setImportError(undefined);
    setPreview(result);
  };
  const closeImport = () => {
    setPreview(null);
    if (file.current) file.current.value = '';
  };

  return (
    <Page title="Settings and your data" lead={<p className="lead">Saved on this browser only. Clearing your browser data removes it.</p>}>
      <div className="sections">
        <section className="stack-sm" aria-labelledby="where">
          <h2 id="where">Where your answers live</h2>
          <p>Everything you enter stays in this browser's own storage on this device. There is no account, nothing is sent anywhere, and nothing follows you to another browser or device unless you carry a backup file across yourself.</p>
          <p>Anyone who uses this browser profile can open this page and read it. The data is stored as plain text, not locked with a password.</p>
          {status.mode !== 'persistent' && <p>Right now your answers are not being saved on this browser. A backup file is the way to keep them.</p>}
          <h3>On this browser now</h3>
          <Holds summary={summary} />
        </section>

        <section className="stack" aria-labelledby="session">
          <div className="stack-xs">
            <h2 id="session">Start a new set of examples</h2>
            <p>A new set of 3 examples, picked from what you have said so far. Everything you have saved is kept.</p>
          </div>
          <div className="actions">
            <Button
              onClick={() => {
                const result = dispatch(actions.startBatch, {});
                if (!result.ok) return toast.show({ message: result.error?.message ?? 'The set could not be started.' });
                const saved = store.getSnapshot().state;
                navigate(`/story/${saved.batches.find((batch) => batch.id === saved.currentBatchId)?.storyIds[0] ?? catalog.firstStory().id}`);
              }}
            >
              Start a new set of three
            </Button>
          </div>
        </section>

        <section className="stack" aria-labelledby="copy">
          <div className="stack-xs">
            <h2 id="copy">Keep a copy</h2>
            <p>A backup holds everything, including results you entered but left out of your reflection, and can be brought back in below. The plan is a plain text file of your reflection and next steps, for reading or printing.</p>
          </div>
          <div className="actions">
            <Button icon="download" onClick={backup}>
              Download a backup
            </Button>
            <Button icon="download" onClick={plan}>
              Download as a text file
            </Button>
          </div>
        </section>

        <section className="stack" aria-labelledby="import">
          <div className="stack-xs">
            <h2 id="import">Bring a backup in</h2>
            <p>Choose a backup file you downloaded from Career Clarity. It is checked first, and you are asked before it replaces anything.</p>
          </div>
          <TextField ref={file} type="file" accept=".json,application/json" label="Backup file" hint={`A .json file up to ${LIMITS.importMaxChars / 1_000_000} MB.`} error={importError} onChange={choose} />
        </section>

        <section className="stack danger-zone" aria-labelledby="fresh">
          <div className="stack-xs">
            <h2 id="fresh">Delete everything</h2>
            <p>This deletes your reactions, notes, results and plans from this browser and cannot be undone. Only Career Clarity's own data is removed; nothing else in your browser is touched.</p>
          </div>
          {summary.isEmpty && status.mode !== 'recovery' ? (
            <p className="meta">There is nothing to delete.</p>
          ) : (
            <div className="actions">
              <Button variant="danger-outline" onClick={() => setDeleting(true)}>
                Delete everything
              </Button>
            </div>
          )}
          <p role="status" className="saved-line">
            {said}
          </p>
        </section>
      </div>

      <DeleteEverythingDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onDelete={() => {
          store.deleteEverything();
          setSaid('Everything was deleted from this browser.');
        }}
        backupLabel="Download a backup first"
        onBackup={backup}
      />
      <Dialog
        open={!!preview}
        onClose={closeImport}
        title="Replace what is on this browser?"
        actions={
          <>
            <Button data-autofocus onClick={closeImport}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const result = preview ? store.applyImport(preview) : { ok: false, message: undefined };
                closeImport();
                if (result.ok) toast.show({ message: 'Import complete' });
                else setImportError(result.message ?? 'That file could not be imported. Your current answers are unchanged.');
              }}
            >
              Replace with this file
            </Button>
          </>
        }
      >
        {preview && (
          <>
            <p>Importing replaces everything on this browser with what the file holds. The two are not merged.</p>
            <Side title="On this browser now" summary={preview.current} />
            <Side title="In the file" summary={preview.incoming} />
            <Disclosure summary="See what each one holds" flush>
              <p className="meta">On this browser now</p>
              <Holds summary={preview.current} />
              <p className="meta">In the file</p>
              <Holds summary={preview.incoming} />
            </Disclosure>
            {preview.unavailable.count > 0 && <p className="meta">Some items in the file refer to examples or activities this version no longer has. They are kept and not used.</p>}
          </>
        )}
      </Dialog>
    </Page>
  );
}
