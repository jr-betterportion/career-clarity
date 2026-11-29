// Readable exports, as Markdown or as plain text (PRODUCT_RULES section 9, OPTIONAL_ASSESSMENTS section 3).
// Everything is recomputed from the current state: actual reasons, unknowns, materials and statuses. Only opted-in results appear.
import { joinList, longDate, lowerFirst, roleInSentence } from '../rules/text';
import { catalog, type ContentIndex, type Experiment } from '../content';
import { explainStory, rankStories, bestVariantPerRole } from '../rules/engine';
import { composeReflection, EXPERIMENT_MODE_LABELS, EXPERIMENT_STATUS_LABELS, PROVENANCE_LABELS, type AdviceSection, type ProvenanceKind } from '../rules/reflection';
import { OUTLOOK_LIMIT, outlookSourceLine, roleOutlook } from '../rules/outlook';
import { jobFacts, roleTaskMixNotes } from '../rules/taskmix';
import type { AppState, ExperimentRecord } from './schema';

const humanize = (key: string) => {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
/** User text goes on one line with Markdown control characters escaped, so it stays text. */
const plain = (text: string) => oneLine(text).replace(/([\\`*_[\]<>#|])/g, '\\$1');

/** The two renderings differ only here. Anything the person typed, and any sentence that quotes it, goes through `text`. */
interface Format {
  h1: (title: string) => string;
  h2: (title: string) => string;
  h3: (title: string) => string;
  /** One line that cannot start a heading, a list or a new section, whatever it contains. */
  text: (value: string) => string;
  /** Markdown labels every reflection line; plain text says once per section where its lines come from. */
  provenance: 'per_item' | 'per_section';
}
const MARKDOWN: Format = { h1: (t) => `# ${t}`, h2: (t) => `## ${t}`, h3: (t) => `### ${t}`, text: plain, provenance: 'per_item' };
const TEXT: Format = { h1: (t) => t.toUpperCase(), h2: (t) => t.toUpperCase(), h3: (t) => t, text: oneLine, provenance: 'per_section' };
const scalar = (value: unknown) => (typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value));

/** Supplied taster materials as plain Markdown, whatever their shape. */
export function materialsToMarkdown(materials: Experiment['materials']): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(materials ?? {})) {
    if (Array.isArray(value)) {
      lines.push(`${humanize(key)}:`);
      for (const item of value) {
        lines.push(
          typeof item === 'object' && item !== null
            ? `- ${Object.entries(item as Record<string, unknown>).map(([k, v]) => `${humanize(k).toLowerCase()}: ${Array.isArray(v) ? v.join(', ') || 'none' : scalar(v)}`).join('; ')}`
            : `- ${scalar(item)}`,
        );
      }
    } else if (typeof value === 'object' && value !== null) {
      lines.push(`${humanize(key)}: ${Object.entries(value as Record<string, unknown>).map(([k, v]) => `${k}: ${scalar(v)}`).join('; ')}`);
    } else {
      lines.push(`${humanize(key)}: ${scalar(value)}`);
    }
  }
  return lines;
}

function stepLines(record: ExperimentRecord, index: ContentIndex, f: Format): string[] {
  const experiment = index.experiment(record.experimentId);
  const role = record.roleId ? index.role(record.roleId) : undefined;
  const title = experiment?.title ?? (record.mode === 'independent' ? 'A step you described' : 'An activity that is no longer available');
  const lines = [f.h3(`${title}${role ? ` (${role.title})` : ''}`), '', `- Kind: ${EXPERIMENT_MODE_LABELS[record.mode]}`, `- Status: ${EXPERIMENT_STATUS_LABELS[record.status]}`];
  if (record.date) lines.push(`- Date you set: ${longDate(record.date)}`);
  if (record.description) lines.push(`- Your plan, in your words: ${f.text(record.description)}`);
  if (record.mode === 'conversation') {
    lines.push(`- Who you plan to contact: ${record.conversation?.contact ? f.text(record.conversation.contact) : 'not written yet'}`);
    lines.push('', 'Questions to ask:');
    for (const q of record.conversation?.questions?.length ? record.conversation.questions : (experiment?.questions ?? [])) lines.push(`- ${f.text(q)}`);
    if (record.conversation?.learned) lines.push('', `What you learned (self-reported): ${f.text(record.conversation.learned)}`);
  } else if (experiment) {
    lines.push('', experiment.brief, '', ...materialsToMarkdown(experiment.materials), '');
    experiment.questions.forEach((question, i) => {
      lines.push(`${i + 1}. ${question}`);
      const answer = record.responses[String(i)];
      lines.push(`   Your answer: ${answer?.trim() ? f.text(answer) : 'not written yet'}`);
    });
    const extra = Object.entries(record.responses).filter(([key, value]) => !/^\d+$/.test(key) && value.trim());
    for (const [key, value] of extra) lines.push(`- ${humanize(key)}: ${f.text(value)}`);
    if (record.revealed) lines.push('', `Example approach (you opened this; looking is not the same as completing): ${experiment.exampleApproach}`);
  }
  if (record.takeaway) lines.push('', `Your takeaway: ${f.text(record.takeaway)}`);
  return [...lines, ''];
}

function roleLines(roleId: string, state: AppState, index: ContentIndex, f: Format): string[] {
  const role = index.role(roleId);
  if (!role) return [f.h3(`A role that is no longer available (${f.text(roleId)})`), ''];
  // The example the person compared, when there is one; otherwise the one the app would show first.
  const story = state.comparison.flatMap((id) => index.story(id) ?? []).find((s) => s.roleId === roleId) ?? bestVariantPerRole(rankStories(state, index)).find((r) => r.story.roleId === roleId)!.story;
  const explanation = explainStory(story, state, index);
  const notes = roleTaskMixNotes(roleId, state.dislikes?.ticked ?? [], index);
  const facts = jobFacts(roleId, state.dislikes?.ticked ?? [], index);
  const lines = [f.h3(role.title), '', `Example: ${story.setting}. ${story.provenanceLabel}.`, ''];
  lines.push(`- What drew you: ${explanation.positives.length ? explanation.positives.map((r) => r.text).join(' ') : 'nothing recorded yet.'}`);
  lines.push(`- Possible tension: ${explanation.tension ? explanation.tension.text : 'none recorded.'}`);
  lines.push(`- Still unknown: ${explanation.unknowns.length ? joinList(explanation.unknowns.map((u) => u.text.replace('Still unclear: ', '').replace(/\.$/, ''))) : 'nothing listed.'}`);
  for (const note of notes.headsUps) lines.push(`- Heads-up. ${note.said} ${note.fact}`);
  for (const note of notes.eases) lines.push(`- Eases this. ${note.said} ${note.fact}`);
  lines.push(`- Entry question to check: ${role.entryQuestion}`);
  lines.push('- Pay: not supplied in this app. Check it yourself.');
  if (facts) {
    lines.push(`- ${facts.sourceLine}${facts.broaderMappingLine ? ` ${facts.broaderMappingLine}` : ''}`);
  }
  for (const source of index.sourcesFor(role)) lines.push(`- Occupation profile: ${source.title}, ${source.url}`);
  const outlook = roleOutlook(roleId, index);
  if (outlook) lines.push(`- Job outlook: ${outlook.sentences.join(' ')}`);
  return [...lines, ''];
}

function header(title: string, state: AppState, index: ContentIndex, now: string, f: Format): string[] {
  return [
    f.h1(title),
    '',
    `Exported ${longDate(now)} from Career Clarity by Better Portion. Content version ${index.content.contentVersion}; data format version ${state.schemaVersion}.`,
    '',
    'Everything below comes from what you entered on this browser. Stories are illustrative examples, not employee interviews. Statuses and outcomes are self-reported. Nothing here measures ability or predicts how a job would go.',
    '',
  ];
}

function sourcesFooter(index: ContentIndex, f: Format): string[] {
  const { source } = index.content.onet;
  const bls = index.content.outlook.source;
  return [f.h2('Sources'), '', source.attribution, '', `License: ${source.licenseUrl}`, '', `Job outlook. ${outlookSourceLine(bls)} ${OUTLOOK_LIMIT} ${bls.url}`, '', index.content.attribution.changeDisclosure, ''];
}

function planLines(state: AppState, now: string, index: ContentIndex, f: Format, combined = false): string[] {
  // In the combined file the date line and the disclaimer are already at the top.
  const lines = combined ? [f.h1('Your Career Clarity plan'), ''] : header('Your Career Clarity plan', state, index, now, f);
  const roleIds = [...new Set([...(state.directions ?? []), ...state.comparison.flatMap((id) => index.story(id)?.roleId ?? []), ...state.experiments.flatMap((e) => e.roleId ?? [])])];

  lines.push(f.h2('Directions and examples'), '');
  const chosen = state.directions ?? [];
  if (chosen.length) lines.push(`${chosen.length > 1 ? 'Directions' : 'Direction'} you chose: ${chosen.map((id) => index.role(id)?.title ?? `unavailable (${f.text(id)})`).join(', ')}.`, '');
  else lines.push('You have not chosen a direction.', '');
  for (const roleId of roleIds) lines.push(...roleLines(roleId, state, index, f));

  lines.push(f.h2('Next steps'), '');
  if (!state.experiments.length) lines.push('No next step is saved yet.', '');
  for (const record of [...state.experiments].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) lines.push(...stepLines(record, index, f));

  const practical = (['location', 'pay', 'training', 'schedule'] as const).filter((field) => state.practicalNotes[field]?.trim());
  if (practical.length || state.practicalNotes.flaggedStoryIds?.length) {
    lines.push(f.h2('Things to check'), '', 'These are your own notes. This app has no local job or pay data and did not check them.', '');
    for (const field of practical) lines.push(`- ${humanize(field)}: ${f.text(state.practicalNotes[field]!)}`);
    for (const id of state.practicalNotes.flaggedStoryIds ?? []) {
      const story = index.story(id);
      lines.push(`- You flagged ${story ? `the ${roleInSentence(index.role(story.roleId)?.title ?? story.roleId)} example (${lowerFirst(story.setting)})` : 'an example that is no longer available'} as possibly conflicting with a need of yours.`);
    }
    lines.push('');
  }
  return lines;
}

const SECTION_ORDER_NOTE: Partial<Record<AdviceSection, string>> = {
  optional_framework_context: 'Results you entered yourself and chose to use. They are your reported results, not verified records or measurements.',
  interview_questions: 'Each question comes from something you said.',
};

/**
 * Hidden items and results the person left out of their advice do not appear. Every item is written through
 * `f.text`, because an item can quote anything the person typed (a note on a result, a dislike in their own words).
 */
function reflectionLines(state: AppState, now: string, index: ContentIndex, f: Format): string[] {
  const reflection = composeReflection(state, index);
  const lines = header('Your personal reflection', state, index, now, f);
  lines.push(reflection.purposeNote, '');
  if (reflection.overview) {
    lines.push(f.h2('In short'), '');
    for (const paragraph of reflection.overview.split(/\n\n|\u2028/)) lines.push(f.text(paragraph), '');
  }
  for (const section of reflection.sections) {
    const visible = section.items.filter((item) => !item.hidden);
    if (!visible.length) continue;
    lines.push(f.h2(section.title), '');
    if (SECTION_ORDER_NOTE[section.id]) lines.push(SECTION_ORDER_NOTE[section.id]!, '');
    if (f.provenance === 'per_section') {
      const kinds = [...new Set(visible.map((item) => item.kind))] as ProvenanceKind[];
      lines.push(`Where these come from: ${kinds.map((kind) => lowerFirst(PROVENANCE_LABELS[kind]).replace(/^from /, '')).join('; ')}.`, '');
    }
    for (const item of visible) lines.push(`- ${f.text(item.text)}${item.basis ? ` (${f.text(item.basis)})` : ''}${f.provenance === 'per_item' ? ` [${PROVENANCE_LABELS[item.kind]}]` : ''}`);
    lines.push('');
  }
  if (reflection.stillUnknown.length) lines.push(f.h2('Still unknown'), '', `Nothing yet for: ${reflection.stillUnknown.map(lowerFirst).join('; ')}.`, '');
  const notes = Object.entries(state.notes).filter(([, text]) => text.trim());
  if (notes.length) {
    lines.push(f.h2('Your notes'), '');
    for (const [key, text] of notes) {
      const story = index.story(key);
      lines.push(`- ${key === 'general' ? 'General' : story ? `${index.role(story.roleId)?.title} (${story.setting})` : 'An example that is no longer available'}: ${f.text(text)}`);
    }
    lines.push('');
  }
  return lines;
}

const withSources = (lines: string[], index: ContentIndex, f: Format) => [...lines, ...sourcesFooter(index, f)].join('\n');

/** The plan: chosen directions and compared examples with exact reasons and sources, then every saved next step. */
export function planMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  return withSources(planLines(state, now, index, MARKDOWN), index, MARKDOWN);
}

/** The personal reflection as Markdown. */
export function reflectionMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  return withSources(reflectionLines(state, now, index, MARKDOWN), index, MARKDOWN);
}

// The two documents are joined as lists of lines, so nothing the person typed can be mistaken for a section boundary.
const both = (state: AppState, now: string, index: ContentIndex, f: Format, between: string[]) =>
  withSources([...reflectionLines(state, now, index, f), ...between, ...planLines(state, now, index, f, true)], index, f);

/** Both readable exports in one Markdown document, for anyone who wants Markdown. */
export function readableExportMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  return both(state, now, index, MARKDOWN, ['---', '']);
}

/**
 * Both readable exports as plain text: no Markdown syntax, headings as plain lines in capitals, simple hyphen
 * lists, and where each section's statements come from said once under its heading. This is the one behind
 * "Download as a text file" (save it as `.txt`, `text/plain`).
 */
export function readableExportText(state: AppState, now: string, index: ContentIndex = catalog): string {
  return both(state, now, index, TEXT, ['', '']);
}
