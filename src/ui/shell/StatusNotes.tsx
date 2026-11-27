import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { Note } from '../components/Reason';
import { useToast } from '../components/Toast';
import { backupFilename, downloadText } from '../download';

/** Persistent caution notes at the top of `<main>`: storage unavailable or full, and changes made in another tab. */
export function StatusNotes() {
  const { status, store } = useAppState();
  const toast = useToast();
  const download = () => {
    downloadText(backupFilename(), store.exportJson());
    toast.show({ message: 'Backup downloaded' });
  };

  if (status.mode === 'memory_only') {
    return (
      <div className="page page--wide status-notes">
        <Note tone="caution" icon="alert" lead="Your answers are not being saved on this browser." role="status">
          <p>{status.memoryOnlyReason === 'quota' ? 'This browser has run out of storage space for this site.' : 'This browser is blocking storage for this site, which is common in private windows.'} Everything works until you close this tab. Download a backup to keep your answers.</p>
          <div className="actions">
            <Button icon="download" onClick={download}>
              Download a backup
            </Button>
          </div>
        </Note>
      </div>
    );
  }

  if (status.mode === 'paused' && status.external) {
    const deleted = status.external.kind === 'deleted';
    return (
      <div className="page page--wide status-notes">
        <Note tone="caution" icon="alert" lead={deleted ? 'Your data was deleted in another tab.' : 'A newer version is open in another tab.'} role="status">
          <p>{deleted ? 'This tab still holds a copy. Nothing here is saved until you choose.' : 'Changes in this tab are not being saved until you choose which version to keep.'}</p>
          <div className="actions">
            <Button onClick={() => store.resolveExternal('load')}>{deleted ? 'Accept the deletion' : 'Load the newer version'}</Button>
            {!deleted && (
              <Button icon="download" onClick={download}>
                Download this one
              </Button>
            )}
            <Button variant="quiet" onClick={() => store.resolveExternal('keep')}>
              {deleted ? "Keep this tab's copy" : "Keep this tab's version"}
            </Button>
          </div>
        </Note>
      </div>
    );
  }
  return null;
}
