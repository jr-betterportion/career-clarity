import { useState } from 'react';
import { endSession, LEAVE_OUT_ITEMS, newCode, PARTICIPANT_TYPES, startSession, type LeaveOut, type ParticipantType } from '../../research/session';
import { summarizeState } from '../../state/serialize';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { Checklist } from '../components/Checklist';
import { DeleteEverythingDialog } from '../components/Dialog';
import { Page } from '../components/Page';
import { OptionGroup } from '../components/OptionGroup';
import { Note } from '../components/Reason';
import { useToast } from '../components/Toast';
import { backupFilename, downloadText } from '../download';

export function ResearchConsent({ onDone }: { onDone: () => void }) {
  const { state, store } = useAppState();
  const toast = useToast();
  const [code] = useState(newCode);
  const [type, setType] = useState<ParticipantType>();
  const [leaveOut, setLeaveOut] = useState<LeaveOut>({ assessments: false, faith: false });
  const [error, setError] = useState<string>();
  const [erasing, setErasing] = useState(false);
  const [keepEarlier, setKeepEarlier] = useState(false);
  const earlier = !summarizeState(state).isEmpty;

  const agree = () => {
    if (!type) return setError('Choose which best describes you. Other is fine.');
    // Someone who said no, or the last tester, can leave answers behind; they go in only on purpose.
    if (earlier && !keepEarlier) return setError('Erase the earlier answers first, or tick that they are yours.');
    if (!startSession({ code, participantType: type, leaveOut, startedWithEarlierAnswers: earlier })) {
      return setError('This browser is blocking storage, so a research session cannot run here.');
    }
    onDone();
  };

  return (
    <main id="main" tabIndex={-1}>
      <Page title="Help us test Career Clarity" lead={<p className="lead">This is a research session. Read this, then choose.</p>}>
        <div className="sections">
          <section className="stack-sm" aria-labelledby="recorded">
            <h2 id="recorded">What is recorded</h2>
            <ul className="plain-list">
              <li>The answers you give in the app. If you change or clear a choice, what you chose before and when are kept too.</li>
              <li>Which screens and stories you open, and for how long.</li>
              <li>What you choose, download or print.</li>
              <li>The feedback you give at the end.</li>
            </ul>
            <p>It stays on this computer until the person running the test saves it as a file. Nothing is sent over a network.</p>
            <p>You may skip any question.</p>
            <p>To stop at any time, press Give feedback and finish at the top of any screen, then Stop and erase without saving. That erases what is in this app. It does not delete files already downloaded.</p>
            <p>Please do not type names or private details.</p>
          </section>

          {earlier && (
            <Note tone="caution" icon="alert" lead="This browser already holds answers from earlier.">
              <p>They would become part of this session. Erase them first. If they are yours and you want them included, tick the box instead.</p>
              <label className="checklist__row">
                <input type="checkbox" checked={keepEarlier} onChange={(event) => { setKeepEarlier(event.target.checked); setError(undefined); }} />
                <span>These answers are mine. Include them.</span>
              </label>
              <div className="actions">
                <Button onClick={() => setErasing(true)}>Erase earlier answers</Button>
              </div>
            </Note>
          )}

          <section className="stack">
            <OptionGroup
              legend="Which best describes you?"
              layout="stack"
              options={PARTICIPANT_TYPES}
              value={type}
              onChange={(value) => {
                setType(value);
                setError(undefined);
              }}
            />
            <Checklist
              legend="Leave out of the saved file"
              items={LEAVE_OUT_ITEMS}
              checkedIds={LEAVE_OUT_ITEMS.filter((item) => leaveOut[item.id]).map((item) => item.id)}
              onToggle={(id, checked) => setLeaveOut((previous) => ({ ...previous, [id]: checked }))}
            />
            <p className="meta">Your session code is {code}. It is made at random and is not linked to your name.</p>
            {error && (
              <Note tone="danger" icon="alert" lead={error} role="alert">
                {null}
              </Note>
            )}
            <div className="actions">
              <Button variant="primary" main onClick={agree}>
                I agree, start
              </Button>
              <Button
                main
                onClick={() => {
                  toast.show({ message: 'Nothing is being recorded.' });
                  onDone();
                }}
              >
                No thanks, use the app without recording
              </Button>
            </div>
          </section>
        </div>
        <DeleteEverythingDialog open={erasing} onClose={() => setErasing(false)} onDelete={() => {
          store.deleteEverything();
          endSession(); // no session yet: this only tells other open tabs to drop the earlier answers
        }} backupLabel="Download a backup first" onBackup={() => downloadText(backupFilename(), store.exportJson())} />
      </Page>
    </main>
  );
}
