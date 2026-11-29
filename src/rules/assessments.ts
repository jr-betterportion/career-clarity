// Optional existing-results intake (docs/OPTIONAL_ASSESSMENTS.md section 2). Pure validation and normalization.
// These are results the person reports. Nothing here administers a test, infers a result or touches other state.
import { z } from 'zod';
import configRaw from '../../data/assessment_context.json';
import type { CliftonStrengths, FrameworkId, MyersBriggs, OnetInterests, Resonance, WorkingGenius } from '../state/schema';

const labelled = z.object({ id: z.string(), label: z.string(), reflectionFeatureIds: z.array(z.string()), question: z.string() });
const configSchema = z.object({
  configVersion: z.string(),
  copy: z.record(z.string(), z.string()),
  resonanceValues: z.array(z.string()),
  frameworks: z.object({
    workingGenius: z.object({ label: z.string(), groups: z.array(z.string()), maximumPerGroup: z.number(), types: z.array(labelled), sourceUrls: z.array(z.string()) }),
    myersBriggs: z.object({
      label: z.string(),
      validTypes: z.array(z.string()),
      sourceChoices: z.array(z.string()),
      letterQuestions: z.record(z.string(), z.string()),
      axes: z.array(z.object({ id: z.string(), letters: z.array(z.string()), question: z.string(), reflectionFeatureIds: z.array(z.string()) })),
      sourceUrls: z.array(z.string()),
    }),
    cliftonStrengths: z.object({ label: z.string(), maximumThemes: z.number(), rankMeans: z.string(), themes: z.array(labelled), sourceUrls: z.array(z.string()) }),
    onetInterests: z.object({ label: z.string(), maximumAreas: z.number(), areas: z.array(labelled), sourceUrls: z.array(z.string()) }),
  }),
  adviceContract: z.object({
    defaultOverviewWords: z.tuple([z.number(), z.number()]),
    expandedAdviceMaximumWords: z.number(),
    maximumFrameworkReflections: z.number(),
    maximumHighlightedCliftonThemes: z.number(),
    provenanceKinds: z.array(z.string()),
    forbiddenClaims: z.array(z.string()),
  }),
});

/** Canonical labels and original reflection prompts from data/assessment_context.json. */
export const assessmentConfig = configSchema.parse(configRaw);
export type AssessmentConfig = typeof assessmentConfig;

export const FRAMEWORK_IDS: FrameworkId[] = ['workingGenius', 'myersBriggs', 'cliftonStrengths', 'onetInterests'];
export const WG_GROUPS = ['geniuses', 'competencies', 'frustrations'] as const;
export type WorkingGeniusGroup = (typeof WG_GROUPS)[number];
/** External link the app keeps offering for people who want to take the official interest profiler. */
export const INTEREST_PROFILER_URL = 'https://onetinterestprofiler.org/';

export interface IntakeError {
  /** The form field to show the message beside. */
  field: string;
  code: 'empty' | 'unknown_value' | 'duplicate' | 'overlap' | 'too_many' | 'invalid_type' | 'invalid_choice' | 'invalid_date' | 'too_long';
  message: string;
}
export type IntakeResult<T> = { ok: true; value: T } | { ok: false; errors: IntakeError[] };

interface CommonInput {
  sourceDescription?: string;
  resultDate?: string;
  resonance?: string;
  note?: string;
  /** Explicit choice. Defaults to false: no result is used unless the person says so. */
  useInAdvice?: boolean;
}
export interface WorkingGeniusInput extends CommonInput {
  geniuses?: readonly string[];
  competencies?: readonly string[];
  frustrations?: readonly string[];
}
export interface MyersBriggsInput extends CommonInput {
  originalEntry?: string;
  sourceChoice?: string;
}
export interface CliftonStrengthsInput extends CommonInput {
  themes?: readonly string[];
  orderKnown?: boolean;
}
export interface OnetInterestsInput extends CommonInput {
  areas?: readonly string[];
  orderKnown?: boolean;
}
export interface AssessmentInputs {
  workingGenius: WorkingGeniusInput;
  myersBriggs: MyersBriggsInput;
  cliftonStrengths: CliftonStrengthsInput;
  onetInterests: OnetInterestsInput;
}
export interface AssessmentRecords {
  workingGenius: WorkingGenius;
  myersBriggs: MyersBriggs;
  cliftonStrengths: CliftonStrengths;
  onetInterests: OnetInterests;
}

const NOTE_MAX = 500;
const SOURCE_MAX = 200;
const clean = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};
const key = (value: string) => value.trim().toLowerCase().replace(/[\s_-]+/g, '');

function common(input: CommonInput, errors: IntakeError[]) {
  const sourceDescription = clean(input.sourceDescription);
  const resultDate = clean(input.resultDate);
  const note = clean(input.note);
  const resonance = clean(input.resonance);
  if (sourceDescription && sourceDescription.length > SOURCE_MAX) errors.push({ field: 'sourceDescription', code: 'too_long', message: `Keep the source to ${SOURCE_MAX} characters or fewer.` });
  if (note && note.length > NOTE_MAX) errors.push({ field: 'note', code: 'too_long', message: `Keep the note to ${NOTE_MAX} characters or fewer.` });
  if (resultDate && !/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/.test(resultDate)) {
    errors.push({ field: 'resultDate', code: 'invalid_date', message: 'Use a year (2024), a month (2024-05) or a day (2024-05-17), or leave the date empty.' });
  }
  if (resonance && !assessmentConfig.resonanceValues.includes(resonance)) errors.push({ field: 'resonance', code: 'invalid_choice', message: 'Choose one of the listed answers, or leave it empty.' });
  return {
    ...(sourceDescription ? { sourceDescription } : {}),
    ...(resultDate ? { resultDate } : {}),
    ...(resonance ? { resonance: resonance as Resonance } : {}),
    ...(note ? { note } : {}),
    useInAdvice: input.useInAdvice === true,
  };
}

/** Maps entered ids or labels to canonical ids, in the order given. Reports unknown values and repeats. */
function canonical(values: readonly string[] | undefined, options: readonly { id: string; label: string }[], field: string, noun: string, errors: IntakeError[]): string[] {
  const out: string[] = [];
  for (const raw of values ?? []) {
    if (!raw.trim()) continue;
    const match = options.find((o) => key(o.id) === key(raw) || key(o.label) === key(raw));
    if (!match) errors.push({ field, code: 'unknown_value', message: `"${raw.trim()}" is not one of the ${noun}. Pick from the list.` });
    else if (out.includes(match.id)) errors.push({ field, code: 'duplicate', message: `${match.label} is entered twice. Remove one.` });
    else out.push(match.id);
  }
  return out;
}

const finish = <T>(errors: IntakeError[], value: T): IntakeResult<T> => (errors.length ? { ok: false, errors } : { ok: true, value });

/** Up to two types per group, groups do not overlap, partial entry is fine. Unentered groups stay empty: nothing is inferred. */
export function validateWorkingGenius(input: WorkingGeniusInput): IntakeResult<WorkingGenius> {
  const errors: IntakeError[] = [];
  const { types, maximumPerGroup } = assessmentConfig.frameworks.workingGenius;
  const groups = Object.fromEntries(WG_GROUPS.map((group) => [group, canonical(input[group], types, group, 'six Working Genius types', errors)])) as Record<WorkingGeniusGroup, string[]>;
  const label = (id: string) => types.find((t) => t.id === id)!.label;
  for (const group of WG_GROUPS) {
    if (groups[group].length > maximumPerGroup) errors.push({ field: group, code: 'too_many', message: `Enter at most ${maximumPerGroup} ${group}.` });
  }
  WG_GROUPS.forEach((group, i) => {
    for (const id of groups[group]) {
      const earlier = WG_GROUPS.slice(0, i).find((g) => groups[g].includes(id));
      if (earlier) errors.push({ field: group, code: 'overlap', message: `${label(id)} is in both ${earlier} and ${group}. Each type belongs in one group only.` });
    }
  });
  if (!errors.length && WG_GROUPS.every((g) => groups[g].length === 0)) {
    errors.push({ field: 'geniuses', code: 'empty', message: 'Nothing is entered yet. Add at least one type, or skip this result.' });
  }
  const shared = common(input, errors);
  return finish(errors, { ...(groups as Pick<WorkingGenius, WorkingGeniusGroup>), ...shared });
}

/**
 * `" infj-t "` becomes type INFJ with suffix T, and the entry is kept as typed apart from the surrounding spaces.
 * Spaces between the four letters are fine ("I N F J"); a suffix follows a hyphen or a space ("INFJ-T", "infj t");
 * a hyphen with nothing after it is ignored ("INFJ-"). The suffix is stored, never interpreted.
 */
export function validateMyersBriggs(input: MyersBriggsInput): IntakeResult<MyersBriggs> {
  const errors: IntakeError[] = [];
  const { validTypes, sourceChoices } = assessmentConfig.frameworks.myersBriggs;
  const originalEntry = (input.originalEntry ?? '').trim();
  const normalized = originalEntry.toUpperCase();
  const parts = /^([A-Z])\s*([A-Z])\s*([A-Z])\s*([A-Z])(?:\s*-\s*([A-Z0-9]{1,8})?|\s+([A-Z0-9]{1,8}))?$/.exec(normalized);
  const match = parts && [parts[0], parts.slice(1, 5).join(''), parts[5] ?? parts[6]];
  if (!normalized) errors.push({ field: 'originalEntry', code: 'empty', message: 'Nothing is entered yet. Type a four-letter type such as INFJ, or skip this result.' });
  else if (originalEntry.length > 40 || !match || !validTypes.includes(match[1]!)) {
    errors.push({ field: 'originalEntry', code: 'invalid_type', message: 'That is not a four-letter type. Use letters like INFJ.' });
  }
  const sourceChoice = clean(input.sourceChoice) ?? 'not_sure';
  if (!sourceChoices.includes(sourceChoice)) errors.push({ field: 'sourceChoice', code: 'invalid_choice', message: 'Choose where the result came from, or "not sure".' });
  const shared = common(input, errors);
  return finish(errors, {
    typeCode: match?.[1] ?? '',
    originalEntry,
    ...(match?.[2] ? { suffix: match[2] } : {}),
    sourceChoice: sourceChoice as MyersBriggs['sourceChoice'],
    ...shared,
  });
}

/** Canonical theme ids in the order given, 1 to 34, no repeats. Themes left out mean nothing. */
export function validateCliftonStrengths(input: CliftonStrengthsInput): IntakeResult<CliftonStrengths> {
  const errors: IntakeError[] = [];
  const { themes: options, maximumThemes } = assessmentConfig.frameworks.cliftonStrengths;
  const themes = canonical(input.themes, options, 'themes', '34 CliftonStrengths themes', errors);
  if (themes.length > maximumThemes) errors.push({ field: 'themes', code: 'too_many', message: `Enter at most ${maximumThemes} themes.` });
  if (!errors.length && themes.length === 0) errors.push({ field: 'themes', code: 'empty', message: 'Nothing is entered yet. Add at least one theme, or skip this result.' });
  const shared = common(input, errors);
  return finish(errors, { themes, orderKnown: input.orderKnown === true, ...shared });
}

/** One to three reported interest areas, by letter or name. No scores are asked for or invented. */
export function validateOnetInterests(input: OnetInterestsInput): IntakeResult<OnetInterests> {
  const errors: IntakeError[] = [];
  const { areas: options, maximumAreas } = assessmentConfig.frameworks.onetInterests;
  const areas = canonical(input.areas, options, 'areas', 'six interest areas', errors);
  if (areas.length > maximumAreas) errors.push({ field: 'areas', code: 'too_many', message: `Enter at most ${maximumAreas} interest areas.` });
  if (!errors.length && areas.length === 0) errors.push({ field: 'areas', code: 'empty', message: 'Nothing is entered yet. Add at least one interest area, or skip this result.' });
  const shared = common(input, errors);
  return finish(errors, { areas: areas as OnetInterests['areas'], orderKnown: input.orderKnown === true, ...shared });
}

const VALIDATORS = {
  workingGenius: validateWorkingGenius,
  myersBriggs: validateMyersBriggs,
  cliftonStrengths: validateCliftonStrengths,
  onetInterests: validateOnetInterests,
};

export function validateAssessment<F extends FrameworkId>(framework: F, input: AssessmentInputs[F]): IntakeResult<AssessmentRecords[F]> {
  return (VALIDATORS[framework] as (input: AssessmentInputs[F]) => IntakeResult<AssessmentRecords[F]>)(input);
}

// ---------------------------------------------------------------------------------------------------------
// Attributed display wording

const list = (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const WG_ONE: Record<WorkingGeniusGroup, string> = { geniuses: 'Genius', competencies: 'Competency', frustrations: 'Frustration' };
const WG_MANY: Record<WorkingGeniusGroup, string> = { geniuses: 'Geniuses', competencies: 'Competencies', frustrations: 'Frustrations' };

export function workingGeniusLabel(id: string): string {
  return assessmentConfig.frameworks.workingGenius.types.find((t) => t.id === id)?.label ?? id;
}
export function cliftonLabel(id: string): string {
  return assessmentConfig.frameworks.cliftonStrengths.themes.find((t) => t.id === id)?.label ?? id;
}
export function interestLabel(id: string): string {
  return assessmentConfig.frameworks.onetInterests.areas.find((a) => a.id === id)?.label ?? id;
}
export function frameworkLabel(framework: FrameworkId): string {
  return assessmentConfig.frameworks[framework].label;
}

/**
 * One attributed sentence saying what the person entered, e.g. "You entered INFJ as an MBTI-style type
 * (source not confirmed)." Always "you entered", never a statement of what the person is.
 */
export function describeAssessment<F extends FrameworkId>(framework: F, record: AssessmentRecords[F]): string {
  switch (framework) {
    case 'workingGenius': {
      const r = record as WorkingGenius;
      const parts = WG_GROUPS.filter((g) => r[g].length).map((g) => `${list(r[g].map(workingGeniusLabel))} as ${r[g].length > 1 ? `reported Working ${WG_MANY[g]}` : `a reported Working ${WG_ONE[g]}`}`);
      return `You entered ${list(parts)}.`;
    }
    case 'myersBriggs': {
      const r = record as MyersBriggs;
      const source = r.sourceChoice === 'official_mbti' ? 'as a Myers-Briggs type you reported from an official MBTI assessment' : r.sourceChoice === 'other_type_tool' ? 'as an MBTI-style type from another tool' : 'as an MBTI-style type (source not confirmed)';
      const suffix = r.suffix ? ` You also typed the suffix "${r.suffix}", which is kept as you entered it and not interpreted.` : '';
      return `You entered ${r.typeCode} ${source}.${suffix}`;
    }
    case 'cliftonStrengths': {
      const r = record as CliftonStrengths;
      if (r.themes.length === 1) return `You entered ${cliftonLabel(r.themes[0]!)} as a CliftonStrengths theme.`;
      return `You entered ${list(r.themes.map(cliftonLabel))} as CliftonStrengths themes${r.orderKnown ? ', in that order' : ', order not given'}.`;
    }
    default: {
      const r = record as OnetInterests;
      const many = r.areas.length > 1;
      return `You entered ${list(r.areas.map(interestLabel))} as ${many ? 'O*NET interest areas' : 'an O*NET interest area'} from an interest profiler${many && r.orderKnown ? ', in that order' : ''}. ${many ? 'These are your reported interests' : 'This is your reported interest'}, not ${many ? 'facts' : 'a fact'} about any occupation.`;
    }
  }
}
