import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { catalog, content } from '../../content';
import { assessmentConfig } from '../../rules/assessments';
import { composeReflection, PROVENANCE_LABELS, type AdviceItem } from '../../rules/reflection';
import * as actions from '../../state/actions';
import { LIMITS } from '../../state/schema';
import { readableExportText } from '../../state/exports';
import { useAppState } from '../../state/useAppState';
import { RestLine } from '../art/Art';
import { Button, LinkButton } from '../components/Button';
import { Disclosure, Fold } from '../components/Disclosure';
import { SavedTextArea, SelectField } from '../components/Field';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { ReorderList } from '../components/ReorderList';
import { useToast } from '../components/Toast';
import { longDate } from '../dates';
import { backupFilename, downloadText } from '../download';
import { useMedia, WIDE } from '../useMedia';

/** Where the answer or story behind an item can be seen or changed. */
function backLink(item: AdviceItem): { to: string; label: string } | null {
  if (item.experimentId && item.roleId && catalog.experiment(item.experimentId)) return { to: `/taster/${item.experimentId}/${item.roleId}`, label: 'Open this step' };
  if (item.section === 'one_next_step') return { to: '/next', label: 'Go to Next step' };
  if (item.storyId && catalog.story(item.storyId)) return { to: `/story/${item.storyId}`, label: 'See the example' };
  if (item.sourceIds.some((id) => id.startsWith('assessment:'))) return { to: '/clues?open=results', label: 'Change this result' };
  if (item.sourceIds.some((id) => /^(signal|dislike|own_dislike|workplace|note):/.test(id)) && item.id !== 'faith:note') return { to: '/clues', label: 'See this in My clues' };
  return null;
}

type Section = ReturnType<typeof composeReflection>['sections'][number];

/**
 * The sections a person acts on always stand open; the rest is detail that folds away on a phone. The notes about
 * directions are acted on while the person has chosen none (they are the suggestions); once they have chosen, their
 * own list is what stands open and the notes behind it are detail.
 */
const actedOn = (sectionId: string, hasChosen: boolean) => sectionId === 'interview_questions' || sectionId === 'one_next_step' || (sectionId === 'directions_to_explore' && !hasChosen);
const PLURAL: Record<string, string> = { 'A question to consider': 'Questions to consider', 'A note from Career Clarity': 'Notes from Career Clarity' };

/** Where a section's statements come from, said once: the commonest kind first, in the core's own labels. */
function provenance(items: AdviceItem[]): { line: string; main: AdviceItem['kind'] | undefined } {
  const counts = new Map<AdviceItem['kind'], number>();
  for (const item of items) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  const kinds = [...counts].sort((x, y) => y[1] - x[1]);
  const label = ([kind, n]: [AdviceItem['kind'], number]) => (n > 1 ? (PLURAL[PROVENANCE_LABELS[kind]] ?? PROVENANCE_LABELS[kind]) : PROVENANCE_LABELS[kind]);
  return { line: kinds.map(label).join('. ') + '.', main: kinds[0]?.[0] };
}

/**
 * One section's statements as clean reading text, with where they come from said once above them. "Edit this
 * section" brings out the two controls an item has: the way back to the answer behind it, and Hide.
 */
function SectionBody({ section, items, note, onHidden, children }: { section: Section; items: AdviceItem[]; note?: string; onHidden: (index: number) => void; children?: ReactNode }) {
  const { dispatch } = useAppState();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const { line, main } = provenance(items);
  return (
    <div className="stack-sm" data-section={section.id}>
      <p className="meta">
        {line}
        {note ? ` ${note}` : ''}
      </p>
      <ul className="advice-list">
        {items.map((item, index) => {
          const back = backLink(item);
          return (
            <li key={item.id} className="advice">
              <p>{item.text}</p>
              {item.basis && <p className="meta">{item.basis}</p>}
              {item.kind !== main && <p className="meta no-print">{PROVENANCE_LABELS[item.kind]}</p>}
              {editing && (
                <div className="advice__meta no-print">
                  {back && (
                    <Link className="btn btn--quiet" to={back.to}>
                      {back.label}
                    </Link>
                  )}
                  <Button
                    variant="quiet"
                    data-hide
                    aria-label={`Hide this item: ${item.text.slice(0, 60)}`}
                    onClick={() => {
                      dispatch(actions.hideAdvice, { id: item.id });
                      toast.show({ message: 'Hidden. The answer behind it is kept.', undo: () => dispatch(actions.unhideAdvice, { id: item.id }) });
                      onHidden(index);
                    }}
                  >
                    Hide
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {children}
      <Button variant="quiet" className="no-print" aria-pressed={editing} onClick={() => setEditing(!editing)}>
        {editing ? 'Done editing' : 'Edit this section'}
      </Button>
    </div>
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
        empty={<p>No direction chosen yet.</p>}
      />
      <div className="field-row no-print">
        <SelectField
          label="Add a direction"
          placeholder="Choose a role"
          options={catalog.roles().filter((role) => !chosen.includes(role.id)).map((role) => ({ value: role.id, label: role.title })).sort((a, b) => a.label.localeCompare(b.label))}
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
  const wide = useMedia(WIDE);
  const reflection = composeReflection(state);
  const today = longDate(new Date());
  const hidden = reflection.items.filter((item) => item.hidden);
  const hasResults = reflection.sections.some((section) => section.id === 'optional_framework_context');
  const { source } = content.onet;
  const overview = reflection.overview.split(/\n{2,}|\u2028/).filter((paragraph) => paragraph.trim());
  const sections = reflection.sections.map((section) => ({ section, visible: section.items.filter((item) => !item.hidden) }));
  const hasChosen = (state.directions ?? []).length > 0;
  const detail = sections.filter(({ section, visible }) => visible.length > 0 && !actedOn(section.id, hasChosen) && section.id !== 'faith_prompt');
  const actOn = sections.filter(({ section }) => actedOn(section.id, hasChosen));
  const nextStep = actOn.findIndex(({ section }) => section.id === 'one_next_step');
  const beforeChosen = nextStep < 0 ? actOn : actOn.slice(0, nextStep);
  const afterChosen = nextStep < 0 ? [] : actOn.slice(nextStep);
  const faith = sections.find(({ section }) => section.id === 'faith_prompt');
  const faithPrompt = faith?.visible.find((item) => item.id === 'faith:prompt');
  const faithNote = faith?.visible.find((item) => item.id === 'faith:note');
  // The core's own notes already say this once when no direction stands out; it is not said twice on one page.
  const saidUnsure = sections.some(({ visible }) => visible.some((item) => /finishing unsure is a real result/i.test(item.text)));

  // Hide and Show again remove the button that was pressed. Focus goes to the next one, or to the nearest thing left.
  const [refocus, setRefocus] = useState<{ selector: string; index: number; fallback: string; n: number }>();
  useEffect(() => {
    if (!refocus) return;
    const buttons = document.querySelectorAll<HTMLElement>(refocus.selector);
    const target = buttons[Math.min(refocus.index, buttons.length - 1)] ?? document.querySelector<HTMLElement>(refocus.fallback) ?? document.querySelector<HTMLElement>('main h1');
    // A folded section's heading sits in its summary, which is the thing that can be operated.
    (target?.closest('summary') ?? target)?.focus();
  }, [refocus]);
  const focusAfter = (selector: string, index: number, fallback: string) => setRefocus((previous) => ({ selector, index, fallback, n: (previous?.n ?? 0) + 1 }));
  const afterHide = (sectionId: string) => (index: number) => focusAfter(`[data-section="${sectionId}"] [data-hide]`, index, '#hidden-items > summary');

  const download = () => {
    downloadText(backupFilename('plan', 'txt'), readableExportText(state, new Date().toISOString()), 'text/plain');
    toast.show({ message: 'Text file downloaded' });
  };
  const tools = (
    <div className="actions no-print">
      <Button onClick={() => window.print()}>Print or save as PDF</Button>
      <Button
        variant="quiet"
        icon="download"
        onClick={download}
      >
        Download as a text file
      </Button>
    </div>
  );
  const body = ({ section, visible }: (typeof sections)[number], extra?: ReactNode) => (
    <SectionBody section={section} items={visible} onHidden={afterHide(section.id)} note={section.id === 'optional_framework_context' ? 'They are prompts for reflection, not verified records or measurements.' : section.id === 'interview_questions' ? 'Each one comes from something you said about people or leadership.' : undefined}>
      {extra}
    </SectionBody>
  );

  const open = (entry: (typeof sections)[number]) =>
    entry.visible.length > 0 && (
      <section key={entry.section.id} className="stack" aria-labelledby={entry.section.id}>
        <h2 id={entry.section.id} tabIndex={-1}>
          {entry.section.title}
        </h2>
        {body(
          entry,
          entry.section.id === 'one_next_step' && (
            <div className="actions no-print">
              <LinkButton to="/next" variant="primary" main>
                Choose a next step
              </LinkButton>
            </div>
          ),
        )}
      </section>
    );

  return (
    <Page
      title="Your personal reflection"
      above={<RestLine />}
      lead={
        <>
          <p className="meta">As of {today}</p>
          <p>{reflection.purposeNote}</p>
        </>
      }
    >
      <div className="sections reflection">
        {/* Quiet at the top so the reading starts at once; the full buttons are at the end. */}
        <div className="cluster cluster--loose no-print reflection__tools">
          <Button variant="quiet" onClick={() => window.print()}>
            Print or save as PDF
          </Button>
          <Button variant="quiet" onClick={download}>
            Download as a text file
          </Button>
        </div>
        {overview.length > 0 && (
          <section className="stack-sm" aria-labelledby="in-short">
            <h2 id="in-short">In short</h2>
            <div className="prose">
              {overview.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        )}

        {detail.length > 0 && (
          <section className="stack-sm" aria-labelledby="detail">
            <div className="stack-xs">
              <h2 id="detail">The detail</h2>
              <p className="no-print">Each statement behind the summary, by section. Open one to read it, or to hide a line you do not want here.</p>
            </div>
            <div className="folds">
              {detail.map((entry) => (
                <section key={entry.section.id} aria-labelledby={entry.section.id}>
                  <Fold id={entry.section.id} title={entry.section.title} count={entry.visible.length} defaultOpen={wide}>
                    {body(entry)}
                  </Fold>
                </section>
              ))}
            </div>
          </section>
        )}

        {beforeChosen.map(open)}
        <Directions />
        {afterChosen.map(open)}

        {faithPrompt && (
          <section className={`stack${state.faithNote?.trim() ? '' : ' no-print'}`} aria-labelledby="faith_prompt" data-section="faith_prompt">
            <h2 id="faith_prompt">{faith!.section.title}</h2>
            {/* The heading already says it is optional; the prompt and the field do not say it again. */}
            <p className="prose">{faithPrompt.text.replace(/^Optional:\s*(\w)/, (_, first: string) => first.toUpperCase())}</p>
            {faithNote && <p className="print-only">{faithNote.text}</p>}
            <div className="no-print stack-sm">
              <SavedTextArea label="A private note" hint="Saved as you type, on this browser only. It appears here and in your own downloads, nowhere else." saved={state.faithNote} onSave={(text) => dispatch(actions.setFaithNote, { text }).error?.message} />
              <Button
                variant="quiet"
                onClick={() => {
                  dispatch(actions.hideAdvice, { id: faithPrompt.id });
                  focusAfter('[data-none]', 0, '#hidden-items > summary');
                }}
              >
                Hide this prompt
              </Button>
            </div>
          </section>
        )}

        {reflection.stillUnknown.length > 0 && (
          <section className="stack-sm" aria-labelledby="unknown">
            <h2 id="unknown">Still unknown</h2>
            <p>Nothing yet for: {reflection.stillUnknown.map((title) => title.charAt(0).toLowerCase() + title.slice(1)).join('; ')}.</p>
          </section>
        )}

        <div className="stack-sm">
          <hr className="rule no-print" />
          {tools}
          {!hasResults && (
            <p className="no-print">
              <Link to="/clues?open=results">{assessmentConfig.copy.entryLabel}</Link>
            </p>
          )}
          {hidden.length > 0 && (
            <details className="disclosure disclosure--flush no-print" id="hidden-items">
              <summary>
                <Icon name="chevron" />
                <span>Items you hid ({hidden.length})</span>
              </summary>
              <div className="disclosure__body">
                <p className="meta">Hiding an item never deletes the answer or result behind it.</p>
                <ul className="row-list">
                  {hidden.map((item, index) => (
                    <li key={item.id}>
                      <span className="row-list__text">{item.text}</span>
                      <Button
                        variant="quiet"
                        data-show
                        aria-label={`Show again: ${item.text.slice(0, 60)}`}
                        onClick={() => {
                          dispatch(actions.unhideAdvice, { id: item.id });
                          // The next hidden item, or the heading of the section the item went back to.
                          focusAfter('#hidden-items [data-show]', index, `#${item.section}`);
                        }}
                      >
                        Show again
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
          {/* Kept small and whole on paper, so the printout does not end on a page of sources. */}
          <div className="print-sources">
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
          </div>
          <p className="print-only">Printed {today}.</p>
          {!saidUnsure && (
            <p className="icon-line meta no-print">
              <Icon name="info" size={16} />
              <span>{hasChosen ? '' : 'Finishing unsure is a real result. '}You can come back and change anything.</span>
            </p>
          )}
        </div>
      </div>
    </Page>
  );
}
