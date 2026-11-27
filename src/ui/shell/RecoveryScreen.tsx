import { useState } from 'react';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { DeleteEverythingDialog } from '../components/Dialog';
import { Page } from '../components/Page';
import { backupFilename, downloadText } from '../download';

/** Replaces every route while the saved value cannot be read. Nothing is written until the person decides. */
export function RecoveryScreen() {
  const { status, store } = useAppState();
  const [confirming, setConfirming] = useState(false);
  const downloadRaw = () => downloadText(backupFilename('unreadable-data', 'txt'), store.exportRecoveryRaw() ?? '', 'text/plain');
  return (
    <Page title="Saved data could not be read" heading="Your saved data could not be read">
      <div className="stack">
        <p className="lead">{status.recovery?.message}</p>
        <p>You can download it exactly as it is and keep the file, in case it can be repaired. To use Career Clarity on this browser again, start again. That deletes the unreadable data.</p>
        <div className="actions">
          <Button variant="primary" main icon="download" onClick={downloadRaw}>
            Download the raw data
          </Button>
          <Button main onClick={() => setConfirming(true)}>
            Start again
          </Button>
        </div>
      </div>
      <DeleteEverythingDialog open={confirming} onClose={() => setConfirming(false)} onDelete={() => store.deleteEverything()} backupLabel="Download the raw data first" onBackup={downloadRaw} />
    </Page>
  );
}
