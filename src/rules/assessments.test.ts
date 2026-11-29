import { describe, expect, it } from 'vitest';
import cases from '../../data/assessment_cases.json';
import { catalog } from '../content';
import {
  assessmentConfig,
  describeAssessment,
  validateCliftonStrengths,
  validateMyersBriggs,
  validateOnetInterests,
  validateWorkingGenius,
  type CliftonStrengthsInput,
  type MyersBriggsInput,
  type OnetInterestsInput,
  type WorkingGeniusInput,
} from './assessments';

type CaseInput = { workingGenius: WorkingGeniusInput; myersBriggs: MyersBriggsInput; cliftonStrengths: CliftonStrengthsInput; onetInterests: OnetInterestsInput };
const input = (id: string) => cases.cases.find((c) => c.id === id)!.input as unknown as CaseInput;
const value = <T>(result: { ok: true; value: T } | { ok: false; errors: unknown[] }): T => {
  if (!result.ok) throw new Error(`expected a valid result: ${JSON.stringify(result.errors)}`);
  return result.value;
};
const codes = (result: { ok: boolean; errors?: { field: string; code: string }[] }) => (result.errors ?? []).map((e) => `${e.field}:${e.code}`);

describe('Working Genius intake (A02)', () => {
  it('F02: saves a partial entry and infers nothing', () => {
    expect(value(validateWorkingGenius(input('F02').workingGenius))).toEqual({ geniuses: ['wonder', 'invention'], competencies: [], frustrations: [], useInAdvice: true });
  });

  it('F03: a type in two groups is an inline error, and no record is returned', () => {
    const result = validateWorkingGenius(input('F03').workingGenius);
    expect(result.ok).toBe(false);
    expect(codes(result)).toEqual(['frustrations:overlap']);
    expect((result as { errors: { message: string }[] }).errors[0]!.message).toBe('Wonder is in both geniuses and frustrations. Each type belongs in one group only.');
  });

  it('rejects three in a group, a repeat, an unknown type and an empty entry; accepts labels in any case', () => {
    expect(codes(validateWorkingGenius({ geniuses: ['wonder', 'invention', 'tenacity'] }))).toEqual(['geniuses:too_many']);
    expect(codes(validateWorkingGenius({ competencies: ['wonder', 'Wonder'] }))).toEqual(['competencies:duplicate']);
    expect(codes(validateWorkingGenius({ geniuses: ['enterprising'] }))).toEqual(['geniuses:unknown_value']);
    expect(codes(validateWorkingGenius({}))).toEqual(['geniuses:empty']);
    expect(value(validateWorkingGenius({ frustrations: [' TENACITY '] }))).toEqual({ geniuses: [], competencies: [], frustrations: ['tenacity'], useInAdvice: false });
  });
});

describe('Myers-Briggs-style intake (A03)', () => {
  it('F04: " infj-t " becomes INFJ with suffix T, the entry is kept as typed without the surrounding spaces, and the source stays unconfirmed', () => {
    expect(input('F04').myersBriggs.originalEntry).toBe(' infj-t ');
    const record = value(validateMyersBriggs(input('F04').myersBriggs));
    expect(record).toEqual({ typeCode: 'INFJ', originalEntry: 'infj-t', suffix: 'T', sourceChoice: 'not_sure', useInAdvice: true });
    const described = describeAssessment('myersBriggs', record);
    expect(described).toContain('You entered INFJ as an MBTI-style type (source not confirmed).');
    expect(described).toContain('not interpreted');
    expect(described).not.toMatch(/official/i);
  });

  it('accepts all sixteen types and rejects everything else with a fixable message', () => {
    for (const type of assessmentConfig.frameworks.myersBriggs.validTypes) expect(value(validateMyersBriggs({ originalEntry: type.toLowerCase() })).typeCode).toBe(type);
    for (const bad of ['INFX', 'INF', 'INFJJ', 'INFJT', 'XXXX', '1234', 'I-N-F-J', 'INFJ--T', 'INFJ-T-A', 'INFJ T A', 'INFJ-TOOLONGSUFFIX', 'I N F', 'JFNI', 'INFJ.', `INFJ-${'A'.repeat(40)}`]) {
      expect(codes(validateMyersBriggs({ originalEntry: bad })), bad).toEqual(['originalEntry:invalid_type']);
    }
    expect(codes(validateMyersBriggs({ originalEntry: '  ' }))).toEqual(['originalEntry:empty']);
    expect(codes(validateMyersBriggs({ originalEntry: 'ENTP', sourceChoice: 'a_friend' }))).toEqual(['sourceChoice:invalid_choice']);
    expect(describeAssessment('myersBriggs', value(validateMyersBriggs({ originalEntry: 'ENTP', sourceChoice: 'official_mbti' })))).toContain('you reported from an official MBTI assessment');
  });

  it('accepts spaces between the letters and a trailing or spaced suffix, as the field hint says', () => {
    const entries: [typed: string, typeCode: string, suffix: string | undefined, kept: string][] = [
      ['I N F J', 'INFJ', undefined, 'I N F J'],
      ['infj t', 'INFJ', 'T', 'infj t'],
      ['INFJ-', 'INFJ', undefined, 'INFJ-'],
      [' infj-t ', 'INFJ', 'T', 'infj-t'],
      ['IN FJ', 'INFJ', undefined, 'IN FJ'],
      ['e n t p - a', 'ENTP', 'A', 'e n t p - a'],
      ['\tISTJ -\n', 'ISTJ', undefined, 'ISTJ -'],
      ['INFJ  T2', 'INFJ', 'T2', 'INFJ  T2'],
    ];
    for (const [typed, typeCode, suffix, kept] of entries) {
      const record = value(validateMyersBriggs({ originalEntry: typed }));
      expect(record, typed).toEqual({ typeCode, originalEntry: kept, ...(suffix ? { suffix } : {}), sourceChoice: 'not_sure', useInAdvice: false });
    }
  });
});

describe('CliftonStrengths intake (A04)', () => {
  it('F05: keeps the supplied order as canonical ids and infers no other theme', () => {
    const record = value(validateCliftonStrengths(input('F05').cliftonStrengths));
    expect(record).toEqual({ themes: ['learner', 'ideation', 'analytical', 'relator', 'responsibility'], orderKnown: true, useInAdvice: true });
    expect(describeAssessment('cliftonStrengths', record)).toBe('You entered Learner, Ideation, Analytical, Relator and Responsibility as CliftonStrengths themes, in that order.');
  });

  it('accepts one theme or all 34, rejects repeats and unknown names', () => {
    const all = assessmentConfig.frameworks.cliftonStrengths.themes.map((t) => t.label);
    expect(all).toHaveLength(34);
    expect(value(validateCliftonStrengths({ themes: all })).themes).toHaveLength(34);
    expect(value(validateCliftonStrengths({ themes: ['self-assurance'] }))).toMatchObject({ themes: ['self_assurance'], orderKnown: false });
    expect(codes(validateCliftonStrengths({ themes: ['Learner', 'learner'] }))).toEqual(['themes:duplicate']);
    expect(codes(validateCliftonStrengths({ themes: ['Wonder'] }))).toEqual(['themes:unknown_value']);
    expect(codes(validateCliftonStrengths({ themes: [] }))).toEqual(['themes:empty']);
    expect(describeAssessment('cliftonStrengths', value(validateCliftonStrengths({ themes: ['Woo', 'Learner'] })))).toContain('order not given');
  });
});

describe('O*NET interest intake (A05)', () => {
  it('F10: letters become named areas, described as reported interests, in their own namespace', () => {
    const record = value(validateOnetInterests(input('F10').onetInterests));
    expect(record).toEqual({ areas: ['I', 'A'], orderKnown: true, useInAdvice: true });
    expect(describeAssessment('onetInterests', record)).toBe('You entered Investigative and Artistic as O*NET interest areas from an interest profiler, in that order. These are your reported interests, not facts about any occupation.');
    // Enablement is a Working Genius type and nothing else
    expect(value(validateWorkingGenius(input('F10').workingGenius)).geniuses).toEqual(['enablement']);
    expect(codes(validateOnetInterests({ areas: ['Enablement'] }))).toEqual(['areas:unknown_value']);
    expect(codes(validateWorkingGenius({ geniuses: ['Enterprising'] }))).toEqual(['geniuses:unknown_value']);
  });

  it('takes one to three areas by name or letter', () => {
    expect(value(validateOnetInterests({ areas: ['social', 'E'] })).areas).toEqual(['S', 'E']);
    expect(codes(validateOnetInterests({ areas: ['R', 'I', 'A', 'S'] }))).toEqual(['areas:too_many']);
    expect(codes(validateOnetInterests({ areas: ['R', 'r'] }))).toEqual(['areas:duplicate']);
  });
});

describe('reflection associations', () => {
  it('point only at features that exist in the content', () => {
    const { workingGenius, myersBriggs, cliftonStrengths, onetInterests } = assessmentConfig.frameworks;
    const ids = [...workingGenius.types, ...myersBriggs.axes, ...cliftonStrengths.themes, ...onetInterests.areas].flatMap((entry) => entry.reflectionFeatureIds);
    expect(ids.length).toBeGreaterThan(40);
    for (const id of ids) expect(catalog.feature(id), id).toBeDefined();
  });
});

describe('shared fields', () => {
  it('keeps source, date, resonance and note; never assumes use in advice; bounds the text', () => {
    const record = value(validateOnetInterests({ areas: ['R'], sourceDescription: ' school careers office ', resultDate: '2024-05', resonance: 'partly', note: ' fits the workshop part ' }));
    expect(record).toEqual({ areas: ['R'], orderKnown: false, sourceDescription: 'school careers office', resultDate: '2024-05', resonance: 'partly', note: 'fits the workshop part', useInAdvice: false });
    expect(codes(validateOnetInterests({ areas: ['R'], resultDate: 'last spring', resonance: 'totally', note: 'x'.repeat(501) }))).toEqual(['note:too_long', 'resultDate:invalid_date', 'resonance:invalid_choice']);
  });
});

describe('one entered item is worded in the singular', () => {
  it('a single genius, frustration, theme or interest area', () => {
    expect(describeAssessment('workingGenius', value(validateWorkingGenius({ geniuses: ['wonder'] })))).toBe('You entered Wonder as a reported Working Genius.');
    expect(describeAssessment('workingGenius', value(validateWorkingGenius({ competencies: ['invention'], frustrations: ['tenacity'] })))).toBe('You entered Invention as a reported Working Competency and Tenacity as a reported Working Frustration.');
    expect(describeAssessment('workingGenius', value(validateWorkingGenius({ geniuses: ['wonder', 'invention'] })))).toBe('You entered Wonder and Invention as reported Working Geniuses.');
    expect(describeAssessment('cliftonStrengths', value(validateCliftonStrengths({ themes: ['Woo'], orderKnown: true })))).toBe('You entered Woo as a CliftonStrengths theme.');
    expect(describeAssessment('onetInterests', value(validateOnetInterests({ areas: ['S'], orderKnown: true })))).toBe('You entered Social as an O*NET interest area from an interest profiler. This is your reported interest, not a fact about any occupation.');
  });
});
