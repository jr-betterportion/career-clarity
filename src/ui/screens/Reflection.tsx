import { useState } from 'react';
import { Link } from 'react-router';
import { catalog, content } from '../../content';
import { assessmentConfig } from '../../rules/assessments';
import { composeReflection, PROVENANCE_LABELS, type AdviceItem } from '../../rules/reflection';
import * as actions from '../../state/actions';
import { LIMITS } from '../../state/schema';
import { readableExportMarkdown } from '../../state/exports';
import { useAppState } from '../../state/useAppState';
import { Button, LinkButton } from '../components/Button';
import { Disclosure } from '../components/Disclosure';
import { SavedTextArea, SelectField } from '../components/Field';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { ReorderList } from '../components/ReorderList';
import { useToast } from '../components/Toast';
import { backupFilename, downloadText } from '../download';

/** Where the answer or story behind an item can be seen or changed. */
function backLink(item: AdviceItem): { to: string; label: string } | null {
  if (item.experimentId && item.roleId && catalog.experiment(item.experimentId)) return { to: `/taster/${item.experimentId}/${item.roleId}`, label: 'Open this step' };
  if (item.section === 'one_next_step') return { to: '/next', label: 'Go to Next step' };
  if (item.storyId && catalog.story(item.storyId)) return { to: `/story/${item.storyId}`, label: 'See the example' };
  if (item.sourceIds.some((id) => id.startsWith('assessment:'))) return { to: '/clues?open=results', label: 'Change this result' };
  if (item.sourceIds.some((id) => /^(signal|dislike|own_dislike|workplace|note):/.test(id)) && item.id !== 'faith:note') return { to: '/clues', label: 'See this in My clues' };
  return null;
}

function Item({ item }: { item: AdviceItem }) {
  const { dispatch } = useAppState();
  const toast = useToast();
  const back = backLink(item);
  return (
    <li className="advice">
      <p>{item.text}</p>
      {item.basis && <p className="meta">{item.basis}</p>}
      <div className="advice__meta">
        <span className="meta">{PROVENANCE_LABELS[item.kind]}</span>
        {back && (
          <Link className="btn btn--quiet" to={back.to}>
            {back.label}
          </Link>
        )}
        <Button
          variant="quiet"
          aria-label={`Hide this item: ${item.text.slice(0, 60)}`}
          onClick={() => {
            dispatch(actions.hideAdvice, { id: item.id });
            toast.show({ message: 'Hidden. The answer behind it is kept.', undo: () => dispatch(actions.unhideAdvice, { id: item.id }) });
          }}
        >
          Hide
        </Button>
      </div>
    </li>
  );
}

/** Up to three roles, the person's own choice. Never filled in for them; a fourth is refused in words. */
function Directions() {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const [pick, setPick] = useState('');
  const [error, setError] = useState<string>();
  const chosen = state.directions ?? [];
  const add = () => {
    if (!pick) return setError('Choose a role from the list first.');
    const result = dispatch(actions.addDirection, { roleId: pick });
    if (!result.ok) {
      setError(result.error?.message);
      return toast.show({ message: result.error?.message ?? 'That could not be added.' });
    }
    setPick('');
    setError(undefined);
  };
  return (
    <section className="stack" aria-labelledby="chosen">
      <div className="stack-xs">
        <h2 id="chosen">Directions you chose</h2>
        <p className="no-print">Up to {LIMITS.maxDirections} roles you want to keep looking at. This list is yours: the app never fills it in.</p>
      </div>
      <ReorderList
        label="Directions you chose"
        noun="direction"
        ordered={false}
        from="your directions"
        items={chosen.map((id) => ({ id, name: catalog.role(id)?.title ?? 'A role that is no longer available' }))}
        onRemove={(roleId) => {
          setError(undefined);
          const { removed } = dispatch(actions.removeDirection, { roleId });
          if (removed) toast.show({ message: 'Removed.', undo: () => dispatch(actions.addDirection, removed) });
        }}
        empty={<p>You have not chosen a direction. That is a fine place to be.</p>}
      />
      <div className="field-row no-print">
        <SelectField
          label="Add a direction"
          placeholder="Choose a role"
          options={catalog.roles().filter((role) => !chosen.includes(role.id)).map((role) => ({ value: role.id, label: role.title }))}
          value={pick}
          error={error}
          onChange={(event) => {
            setPick(event.target.value);
            setError(undefined);
          }}
        />
        <Button icon="plus" onClick={add}>
          Add
        </Button>
      </div>
    </section>
  );
}

export function Reflection() {
  const { state, dispatch } = useAppState();
  const toast = useToast();
  const reflection = composeReflection(state);
  const today = new Date().toLocaleDateString(undefined, { dateStyle: 'long' });
  const hidden = reflection.items.filter((item) => item.hidden);
  const hasResults = reflection.sections.some((section) => section.id === 'optional_framework_context');
  const { source } = content.onet;

  const tools = (
    <div className="actions no-print">
      <Button onClick={() => window.print()}>Print or save as PDF</Button>
      <Button
        variant="quiet"
        icon="download"
        onClick={() => {
          downloadText(backupFilename('plan', 'md'), readableExportMarkdown(state, new Date().toISOString()), 'text/markdown');
          toast.show({ message: 'Plan downloaded' });
        }}
      >
        Download as a text file
      </Button>
    </div>
  );

  return (
    <Page
      title="Your personal reflection"
      lead={
        <>
          <p className="meta">As of {today}</p>
          <p>{reflection.purposeNote}</p>
        </>
      }
    >
      <div className="sections reflection">
        <div className="stack-sm no-print">
          {tools}
          {!hasResults && (
            <p>
              <Link to="/clues?open=results">{assessmentConfig.copy.entryLabel}</Link>
            </p>
          )}
        </div>

        {reflection.sections.flatMap((section) => {
          const visible = section.items.filter((item) => !item.hidden);
          const blocks = [];
          if (section.id === 'faith_prompt') {
            const prompt = visible.find((item) => item.id === 'faith:prompt');
            const note = visible.find((item) => item.id === 'faith:note');
            if (prompt) {
              blocks.push(
                <section key={section.id} className={`stack${state.faithNote?.trim() ? '' : ' no-print'}`} aria-labelledby={section.id}>
                  <h2 id={section.id}>{section.title}</h2>
                  <p className="prose">{prompt.text}</p>
                  {note && <p className="print-only">{note.text}</p>}
                  <div className="no-print stack-sm">
                    <SavedTextArea label="A private note" optional hint="Saved as you type, on this browser only. It appears here and in your own downloads, nowhere else." saved={state.faithNote} onSave={(text) => dispatch(actions.setFaithNote, { text }).error?.message} />
                    <Button variant="quiet" onClick={() => dispatch(actions.hideAdvice, { id: prompt.id })}>
                      Hide this prompt
                    </Button>
                  </div>
                </section>,
              );
            }
            return blocks;
          }
          if (visible.length) {
            blocks.push(
              <section key={section.id} className="stack" aria-labelledby={section.id}>
                <div className="stack-xs">
                  <h2 id={section.id}>{section.title}</h2>
                  {section.id === 'optional_framework_context' && <p className="meta">Results you entered yourself and chose to use. They are prompts for reflection, not verified records or measurements.</p>}
                  {section.id === 'interview_questions' && <p className="meta">Each question comes from something you said about people or leadership.</p>}
                </div>
                <ul className="advice-list">
                  {visible.map((item) => (
                    <Item key={item.id} item={item} />
                  ))}
                </ul>
                {section.id === 'one_next_step' && (
                  <div className="actions no-print">
                    <LinkButton to="/next" variant="primary" main>
                      Choose a next step
                    </LinkButton>
                  </div>
                )}
              </section>,
            );
          }
          if (section.id === 'directions_to_explore') blocks.push(<Directions key="chosen" />);
          return blocks;
        })}

        {reflection.stillUnknown.length > 0 && (
          <section className="stack-sm" aria-labelledby="unknown">
            <h2 id="unknown">Still unknown</h2>
            <p>Nothing yet for: {reflection.stillUnknown.map((title) => title.charAt(0).toLowerCase() + title.slice(1)).join('; ')}. That is a fair place to stop, or something to come back to.</p>
          </section>
        )}

        {hidden.length > 0 && (
          <div className="no-print">
            <Disclosure summary="Items you hid" flush>
              <p className="meta">Hiding an item never deletes the answer or result behind it.</p>
              <ul className="row-list">
                {hidden.map((item) => (
                  <li key={item.id}>
                    <span className="row-list__text">{item.text}</span>
                    <Button variant="quiet" aria-label={`Show again: ${item.text.slice(0, 60)}`} onClick={() => dispatch(actions.unhideAdvice, { id: item.id })}>
                      Show again
                    </Button>
                  </li>
                ))}
              </ul>
            </Disclosure>
          </div>
        )}

        <div className="stack-sm">
          <hr className="rule" />
          {tools}
          <Disclosure summary="Sources and attribution">
            <p>{content.claims}</p>
            <p>Stories are made-up illustrative examples, not employee interviews, and no one who does the work has reviewed them yet. Results from other assessments are whatever you entered; Career Clarity is independent of their owners.</p>
            <p>{source.attribution}</p>
            <p>
              <a href={source.url} rel="noreferrer">
                {source.name}
              </a>
              . License: <a href={source.licenseUrl} rel="noreferrer">CC BY 4.0</a>
            </p>
            <p>{content.attribution.changeDisclosure}</p>
            <p className="no-print">
              <Link to="/about">About and sources</Link>
            </p>
          </Disclosure>
          <p className="print-only">Printed {today}.</p>
          <p className="icon-line meta no-print">
            <Icon name="info" size={18} />
            <span>Finishing unsure is a real result. You can come back and change anything.</span>
          </p>
        </div>
      </div>
    </Page>
  );
}
