// Readable Markdown exports (PRODUCT_RULES section 9, OPTIONAL_ASSESSMENTS section 3). Everything is recomputed
// from the current state: actual reasons, unknowns, materials and statuses. Only opted-in results appear.
import { catalog, type ContentIndex, type Experiment } from '../content';
import { explainStory, rankStories, bestVariantPerRole } from '../rules/engine';
import { composeReflection, EXPERIMENT_MODE_LABELS, EXPERIMENT_STATUS_LABELS, PROVENANCE_LABELS, type AdviceSection } from '../rules/reflection';
import { jobFacts, roleTaskMixNotes } from '../rules/taskmix';
import type { AppState, ExperimentRecord } from './schema';

const humanize = (key: string) => {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};
/** User text goes on one line with Markdown control characters escaped, so it stays text. */
const plain = (text: string) => text.replace(/\s+/g, ' ').trim().replace(/([\\`*_[\]<>#|])/g, '\\$1');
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

function stepLines(record: ExperimentRecord, index: ContentIndex): string[] {
  const experiment = index.experiment(record.experimentId);
  const role = record.roleId ? index.role(record.roleId) : undefined;
  const title = experiment?.title ?? (record.mode === 'independent' ? 'A step you described' : 'An activity that is no longer available');
  const lines = [`### ${title}${role ? ` (${role.title})` : ''}`, '', `- Kind: ${EXPERIMENT_MODE_LABELS[record.mode]}`, `- Status: ${EXPERIMENT_STATUS_LABELS[record.status]}`];
  if (record.date) lines.push(`- Date you set: ${record.date}`);
  if (record.description) lines.push(`- Your plan, in your words: ${plain(record.description)}`);
  if (record.mode === 'conversation') {
    lines.push(`- Who you plan to contact: ${record.conversation?.contact ? plain(record.conversation.contact) : 'not written yet'}`);
    lines.push('', 'Questions to ask:');
    for (const q of record.conversation?.questions?.length ? record.conversation.questions : (experiment?.questions ?? [])) lines.push(`- ${plain(q)}`);
    if (record.conversation?.learned) lines.push('', `What you learned (self-reported): ${plain(record.conversation.learned)}`);
  } else if (experiment) {
    lines.push('', experiment.brief, '', ...materialsToMarkdown(experiment.materials), '');
    experiment.questions.forEach((question, i) => {
      lines.push(`${i + 1}. ${question}`);
      const answer = record.responses[String(i)];
      lines.push(`   Your answer: ${answer?.trim() ? plain(answer) : 'not written yet'}`);
    });
    const extra = Object.entries(record.responses).filter(([key, value]) => !/^\d+$/.test(key) && value.trim());
    for (const [key, value] of extra) lines.push(`- ${humanize(key)}: ${plain(value)}`);
    if (record.revealed) lines.push('', `Example approach (you opened this; looking is not the same as completing): ${experiment.exampleApproach}`);
  }
  if (record.takeaway) lines.push('', `Your takeaway: ${plain(record.takeaway)}`);
  return [...lines, ''];
}

function roleLines(roleId: string, state: AppState, index: ContentIndex): string[] {
  const role = index.role(roleId);
  if (!role) return [`### A role that is no longer available (${plain(roleId)})`, ''];
  const story = bestVariantPerRole(rankStories(state, index)).find((r) => r.story.roleId === roleId)!.story;
  const explanation = explainStory(story, state, index);
  const notes = roleTaskMixNotes(roleId, state.dislikes?.ticked ?? [], index);
  const facts = jobFacts(roleId, state.dislikes?.ticked ?? [], index);
  const lines = [`### ${role.title}`, '', `Example: ${story.setting}. ${story.provenanceLabel}.`, ''];
  lines.push(`- What drew you: ${explanation.positives.length ? explanation.positives.map((r) => r.text).join(' ') : 'nothing recorded yet.'}`);
  lines.push(`- Possible tension: ${explanation.tension ? explanation.tension.text : 'none recorded.'}`);
  lines.push(`- Still unknown: ${explanation.unknowns.length ? explanation.unknowns.map((u) => u.text.replace('Still unclear: ', '').replace(/\.$/, '')).join(', ') : 'nothing listed.'}`);
  for (const note of notes.headsUps) lines.push(`- Heads-up. ${note.said} ${note.fact}`);
  for (const note of notes.eases) lines.push(`- Eases this. ${note.said} ${note.fact}`);
  lines.push(`- Entry question to check: ${role.entryQuestion}`);
  lines.push('- Pay: not supplied in this app. Check it yourself.');
  if (facts) {
    lines.push(`- ${facts.sourceLine}${facts.broaderMappingLine ? ` ${facts.broaderMappingLine}` : ''}`);
  }
  for (const source of index.sourcesFor(role)) lines.push(`- Occupation profile: ${source.title}, ${source.url}`);
  return [...lines, ''];
}

function header(title: string, state: AppState, index: ContentIndex, now: string): string[] {
  return [
    `# ${title}`,
    '',
    `Exported ${now.slice(0, 10)} from Career Clarity by Better Portion. Content version ${index.content.contentVersion}; data format version ${state.schemaVersion}.`,
    '',
    'Everything below comes from what you entered on this browser. Stories are illustrative examples, not employee interviews. Statuses and outcomes are self-reported. Nothing here measures ability or predicts how a job would go.',
    '',
  ];
}

function sourcesFooter(index: ContentIndex): string[] {
  const { source } = index.content.onet;
  return ['## Sources', '', source.attribution, '', `License: ${source.licenseUrl}`, '', index.content.attribution.changeDisclosure, ''];
}

/** The plan: chosen directions and compared examples with exact reasons and sources, then every saved next step. */
export function planMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  const lines = header('Your Career Clarity plan', state, index, now);
  const roleIds = [...new Set([...(state.directions ?? []), ...state.comparison.flatMap((id) => index.story(id)?.roleId ?? []), ...state.experiments.flatMap((e) => e.roleId ?? [])])];

  lines.push('## Directions and examples', '');
  if (state.directions?.length) lines.push(`Directions you chose: ${state.directions.map((id) => index.role(id)?.title ?? `unavailable (${plain(id)})`).join(', ')}.`, '');
  else lines.push('You have not chosen a direction. That is a fine place to stop.', '');
  for (const roleId of roleIds) lines.push(...roleLines(roleId, state, index));

  lines.push('## Next steps', '');
  if (!state.experiments.length) lines.push('No next step is saved yet.', '');
  for (const record of [...state.experiments].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) lines.push(...stepLines(record, index));

  const practical = (['location', 'pay', 'training', 'schedule'] as const).filter((field) => state.practicalNotes[field]?.trim());
  if (practical.length || state.practicalNotes.flaggedStoryIds?.length) {
    lines.push('## Things to check', '', 'These are your own notes. This app has no local job or pay data and did not check them.', '');
    for (const field of practical) lines.push(`- ${humanize(field)}: ${plain(state.practicalNotes[field]!)}`);
    for (const id of state.practicalNotes.flaggedStoryIds ?? []) {
      const story = index.story(id);
      lines.push(`- You flagged ${story ? `the ${index.role(story.roleId)?.title} example (${story.setting})` : 'an example that is no longer available'} as possibly conflicting with a need of yours.`);
    }
    lines.push('');
  }
  return [...lines, ...sourcesFooter(index)].join('\n');
}

const SECTION_ORDER_NOTE: Partial<Record<AdviceSection, string>> = {
  optional_framework_context: 'Results you entered yourself and chose to use. They are your reported results, not verified records or measurements.',
  interview_questions: 'Each question comes from something you said.',
};

/** The personal reflection as text. Hidden items and results the person left out of their advice do not appear. */
export function reflectionMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  const reflection = composeReflection(state, index);
  const lines = header('Your personal reflection', state, index, now);
  lines.push(reflection.purposeNote, '');
  for (const section of reflection.sections) {
    const visible = section.items.filter((item) => !item.hidden);
    if (!visible.length) continue;
    lines.push(`## ${section.title}`, '');
    if (SECTION_ORDER_NOTE[section.id]) lines.push(SECTION_ORDER_NOTE[section.id]!, '');
    for (const item of visible) lines.push(`- ${item.text}${item.basis ? ` (${item.basis})` : ''} [${PROVENANCE_LABELS[item.kind]}]`);
    lines.push('');
  }
  if (reflection.stillUnknown.length) lines.push('## Still unknown', '', `Nothing yet for: ${reflection.stillUnknown.join('; ')}.`, '');
  const notes = Object.entries(state.notes).filter(([, text]) => text.trim());
  if (notes.length) {
    lines.push('## Your notes', '');
    for (const [key, text] of notes) {
      const story = index.story(key);
      lines.push(`- ${key === 'general' ? 'General' : story ? `${index.role(story.roleId)?.title} (${story.setting})` : 'An example that is no longer available'}: ${plain(text)}`);
    }
    lines.push('');
  }
  return [...lines, ...sourcesFooter(index)].join('\n');
}

/** Both readable exports in one document. */
export function readableExportMarkdown(state: AppState, now: string, index: ContentIndex = catalog): string {
  const reflection = reflectionMarkdown(state, now, index).split('\n## Sources')[0]!;
  return `${reflection.trimEnd()}\n\n---\n\n${planMarkdown(state, now, index)}`;
}
