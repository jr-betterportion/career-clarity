import { useState } from 'react';
import { catalog, content } from '../../content';
import { downloadsNote, eraseAll, LEAVE_OUT_ITEMS, markSaved, sessionFile, sessionMark, sessionUnwritten, setFeedback, setLeaveOut, useResearch, type Session } from '../../research/session';
import { useAppState } from '../../state/useAppState';
import { Button, LinkButton } from '../components/Button';
import { Checklist } from '../components/Checklist';
import { Dialog } from '../components/Dialog';
import { SelectField, TextArea } from '../components/Field';
import { OptionGroup } from '../components/OptionGroup';
import { Page } from '../components/Page';
import { Note } from '../components/Reason';
import { downloadText } from '../download';
import { NotFound } from './NotFound';

const NOTICED = [
  { value: 'yes', label: 'Yes' },
  { value: 'a_little', label: 'A little' },
  { value: 'no', label: 'No' },
  { value: 'not_sure', label: 'Not sure' },
];
const AGAIN = [
  { value: 'yes', label: 'Yes' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'No' },
];

/** Only exists during a research session. */
export function Feedback() {
  const session = useResearch();
  if (!session) return <NotFound title="That page is not here" />;
  return <FeedbackView session={session} />;
}

function FeedbackView({ session }: { session: Session }) {
  const { state, store } = useAppState();
  const [confirm, setConfirm] = useState<'clear' | 'stop'>();
  const saved = session.saved;
  const current = !!saved && saved.mark === sessionMark(session, state);
  // The browser does not say whether a download arrived, so the person running the test confirms it.
  const [seen, setSeen] = useState<string>();
  const confirmed = current && seen === saved.file;
  const outdated = current ? session.files.slice(0, -1) : session.files;

  // The stories this person opened come first in the list; with none opened, all of them are offered.
  const opened = [...new Set(session.events.flatMap((event) => (event.type === 'screen' && event.storyId ? [event.storyId] : [])))];
  const stories = (opened.length ? opened.flatMap((id) => catalog.story(id) ?? []) : content.stories).map((story) => ({ value: story.id, label: `${catalog.role(story.roleId)?.title}: ${story.setting}` }));

  const words = (key: string, label: string) => <TextArea key={key} label={label} optional maxLength={2000} value={session.feedback[key] ?? ''} onChange={(event) => setFeedback(key, event.target.value)} />;
  const pick = (key: string, label: string, options: { value: string; label: string }[]) => (
    <SelectField label={label} optional placeholder="No answer" options={options} value={session.feedback[key] ?? ''} onChange={(event) => setFeedback(key, event.target.value)} />
  );

  const save = () => {
    const file = sessionFile(session, state, new Date().toISOString());
    downloadText(file.name, JSON.stringify(file.data, null, 2));
    markSaved(file.name, sessionMark(session, state));
  };
  const erase = (to: string) => eraseAll(() => store.deleteEverything(), to);

  return (
    <Page title="Your feedback" lead={<p className="lead">Two or three minutes. Every question is optional, and your words are saved as you type. Please leave out names and private details.</p>}>
      <div className="sections">
        <section className="stack" aria-label="Questions">
          {pick('realStory', 'Which story felt most real?', stories)}
          {words('realStoryWhy', 'What made it feel real?')}
          {pick('wrongStory', 'Which story felt wrong or hard to believe?', stories)}
          {words('wrongStoryWhy', 'What was wrong with it?')}
          <OptionGroup legend="Did anything help you notice something you did not like about past work?" layout="four" options={NOTICED} value={session.feedback.noticed} onChange={(value) => setFeedback('noticed', value)} />
          {words('noticedWhat', 'What did you notice?')}
          {words('confusing', 'Was anything confusing or worded oddly?')}
          <OptionGroup legend="Would you use this again, or send it to a friend?" options={AGAIN} value={session.feedback.again} onChange={(value) => setFeedback('again', value)} />
          {words('againWhy', 'Why or why not?')}
          {words('missing', 'What is missing?')}
          {session.participantType === 'job_holder' && (
            <>
              {pick('jobRole', 'Which job do you do or know?', [...catalog.roles().map((role) => ({ value: role.id, label: role.title })), { value: 'not_listed', label: 'A job that is not here' }])}
              {words('jobStory', 'What did its story get wrong or leave out?')}
            </>
          )}
          {session.participantType === 'career_counselor' && words('counselor', 'How would you use this with someone, and what would worry you?')}
        </section>

        <section className="stack" aria-labelledby="save">
          <div className="stack-xs">
            <h2 id="save">Save and finish</h2>
            <p>One file holds your answers in the app, what was opened and for how long, and this feedback. It is saved to this computer only. Session code {session.code}.</p>
          </div>
          <Checklist
            legend="Leave out of the saved file"
            items={LEAVE_OUT_ITEMS}
            checkedIds={LEAVE_OUT_ITEMS.filter((item) => session.leaveOut[item.id]).map((item) => item.id)}
            onToggle={(id, checked) => setLeaveOut({ ...session.leaveOut, [id]: checked })}
          />
          {sessionUnwritten() && (
            <Note tone="caution" icon="alert" lead="This browser could not store the latest record.">
              <p>Save the file now, before closing this tab.</p>
            </Note>
          )}
          <div className="actions">
            <Button variant="primary" main icon="download" onClick={save}>
              Save the session file
            </Button>
            <LinkButton to="/" main>
              Back to the app
            </LinkButton>
          </div>
          <div role="status" className="stack-sm">
            {current && <p>Download started: {saved.file}. Look for it in the Downloads folder.</p>}
            {saved && !current && <p>Something changed since the file was saved. Save it again before clearing.</p>}
            {!saved && <p className="meta">Clearing for the next person is offered after the file is saved.</p>}
            {outdated.length > 0 && <p>{downloadsNote(outdated)}</p>}
          </div>
          {current && (
            <Checklist legend="Before you clear" items={[{ id: 'seen', label: `I can see ${saved.file} in the Downloads folder` }]} checkedIds={confirmed ? ['seen'] : []} onToggle={(_, checked) => setSeen(checked ? saved.file : undefined)} />
          )}
          {confirmed && (
            <div className="actions">
              <Button variant="danger-outline" onClick={() => setConfirm('clear')}>
                Clear and start the next person
              </Button>
            </div>
          )}
          <Button variant="quiet" onClick={() => setConfirm('stop')}>
            Stop and erase without saving
          </Button>
        </section>
      </div>
      <Dialog
        open={confirm !== undefined}
        onClose={() => setConfirm(undefined)}
        title={confirm === 'clear' ? 'Clear this session?' : 'Erase without saving?'}
        actions={
          <>
            <Button data-autofocus onClick={() => setConfirm(undefined)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => erase(confirm === 'clear' ? '/?research=1' : '/')}>
              {confirm === 'clear' ? 'Clear and start the next person' : 'Erase it all'}
            </Button>
          </>
        }
      >
        <p>
          This erases the answers in the app and the research record from this browser. It cannot be undone.
          {confirm === 'clear' ? ` Keep ${saved?.file}.` : ' No new file will be saved.'}
        </p>
        {(confirm === 'clear' ? outdated : session.files).length > 0 && <p>{downloadsNote(confirm === 'clear' ? outdated : session.files)}</p>}
      </Dialog>
    </Page>
  );
}
