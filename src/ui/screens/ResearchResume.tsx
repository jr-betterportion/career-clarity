import { useState } from 'react';
import { useNavigate } from 'react-router';
import { downloadsNote, eraseAll, type Session } from '../../research/session';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { Page } from '../components/Page';

/** A session is already open. The next person must not slip into it unnoticed. */
export function ResearchResume({ session, onContinue }: { session: Session; onContinue: () => void }) {
  const { store } = useAppState();
  const navigate = useNavigate();
  const [erasing, setErasing] = useState(false);
  const started = new Date(session.agreedAt).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });

  return (
    <main id="main" tabIndex={-1}>
      <Page title="A research session is still open" lead={<p className="lead">Nothing is recorded until you choose.</p>}>
        <div className="stack">
          <p>
            Session {session.code}, started {started}.
          </p>
          <p>Continue only if you are the person who started it. If you are not, ask the person running the test.</p>
          <div className="actions">
            <Button variant="primary" main onClick={onContinue}>
              Continue as the same person
            </Button>
            <Button
              main
              onClick={() => {
                onContinue();
                navigate('/feedback', { replace: true });
              }}
            >
              Save it first, then start fresh
            </Button>
          </div>
          <Button variant="quiet" onClick={() => setErasing(true)}>
            Erase it and start fresh
          </Button>
        </div>
        <Dialog
          open={erasing}
          onClose={() => setErasing(false)}
          title="Erase the open session?"
          actions={
            <>
              <Button data-autofocus onClick={() => setErasing(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => eraseAll(() => store.deleteEverything(), '/?research=1')}>
                Erase and start fresh
              </Button>
            </>
          }
        >
          <p>This erases the answers in the app and the research record from this browser. It cannot be undone. No new file will be saved.</p>
          {session.files.length > 0 && <p>{downloadsNote(session.files)}</p>}
        </Dialog>
      </Page>
    </main>
  );
}
