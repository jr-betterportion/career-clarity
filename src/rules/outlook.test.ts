import { describe, expect, it } from 'vitest';
import { catalog, content, indexContent, type Content } from '../content';
import { rankStories, selectBatch, type SignalLike } from './engine';
import { OUTLOOK_LIMIT, outlookSentences, outlookSourceLine, periodYears, roleOutlook } from './outlook';
import { composeReflection } from './reflection';
import { worthALook } from './taskmix';
import { richState } from '../testing/helpers';

const { outlook } = content;
const occupation = (soc: string) => outlook.occupations[soc]!;

describe('job outlook wording', () => {
  it('words growth as a published projection beside the figure for all jobs', () => {
    const plumbers = occupation('47-2152');
    expect(outlookSentences(plumbers, outlook)[0]).toBe(
      `The U.S. Bureau of Labor Statistics (BLS) projects employment of plumbers, pipefitters, and steamfitters to grow ${plumbers.changePercent.toFixed(1)}% from 2025 to 2035, compared with ${outlook.allOccupationsChangePercent.toFixed(1)}% growth for all jobs.`,
    );
  });

  it('words a decline as plainly as growth', () => {
    const clerks = occupation('43-3031');
    expect(clerks.changePercent).toBeLessThan(0);
    expect(outlookSentences(clerks, outlook)[0]).toBe(
      `The U.S. Bureau of Labor Statistics (BLS) projects employment of bookkeeping, accounting, and auditing clerks to fall ${Math.abs(clerks.changePercent).toFixed(1)}% from 2025 to 2035, compared with ${outlook.allOccupationsChangePercent.toFixed(1)}% growth for all jobs.`,
    );
    expect(outlookSentences(clerks, outlook)[0]).not.toContain('-');
  });

  it('keeps one decimal place, says "stay about the same" for no change, and reads the period', () => {
    expect(outlookSentences({ ...occupation('29-1292'), changePercent: 8 }, outlook)[0]).toContain('to grow 8.0% from');
    expect(outlookSentences({ ...occupation('29-1292'), changePercent: 0 }, outlook)[0]).toContain('to stay about the same from 2025 to 2035');
    expect(periodYears('2025-35')).toEqual(['2025', '2035']);
  });

  it('says which occupation the figure describes where it is wider than the role, then the BLS exposure group', () => {
    expect(outlookSentences(occupation('29-2043'), outlook)).toEqual([
      expect.stringContaining('employment of paramedics to grow'),
      'This figure is for paramedics. BLS projects emergency medical technicians, the usual first step, separately.',
      'BLS places this occupation in its "low" group for exposure to AI, compared with other occupations, which BLS says is not a forecast of job gains or losses.',
    ]);
    const { aiExposure: _omitted, combinedNote: _alsoOmitted, ...bare } = occupation('29-2043');
    expect(outlookSentences(bare, outlook)).toHaveLength(1);
  });

  it('gives every role a note with the fixed limit and a bls.gov source', () => {
    expect(outlookSourceLine(outlook.source)).toBe('Source: BLS Employment Projections 2025-35, released August 27, 2026.');
    for (const role of content.roles) {
      const note = roleOutlook(role.id)!;
      expect(note, role.id).not.toBeNull();
      expect(`${note.soc}.00`).toBe(role.occupationCode);
      expect(note.limit).toBe(OUTLOOK_LIMIT);
      expect(new URL(note.sourceUrl).hostname).toBe('www.bls.gov');
      const text = [...note.sentences, note.limit, note.sourceLine].join(' ');
      expect(text, role.id).not.toMatch(/\byou\b|\byour\b/i);
      expect(text, role.id).not.toMatch(/AI[- ]proof|future[- ]proof|guarantee|\bsafe\b|\bsecure\b|[!–—]/i);
    }
    expect(roleOutlook('nobody')).toBeNull();
  });

  it('shows declines for the roles BLS projects to shrink', () => {
    const falling = content.roles.filter((r) => catalog.outlookForRole(r.id)!.changePercent < 0);
    expect(falling.length).toBeGreaterThan(0);
    for (const role of falling) expect(roleOutlook(role.id)!.sentences[0]).toMatch(/ to fall \d+\.\d% from /);
  });
});

describe('outlook is a displayed job fact only', () => {
  const sig = (id: string, featureId: string, answer: SignalLike['answer']): SignalLike => ({ id, featureId, answer, scope: 'global', reason: null, revision: 1 });
  // Every projection turned upside down and every exposure label swapped: nothing that suggests or ranks may move.
  const flipped: Content = structuredClone(content);
  for (const o of Object.values(flipped.outlook.occupations)) {
    o.changePercent = -o.changePercent * 3;
    o.aiExposure = o.aiExposure === 'Low' ? 'Very high' : 'Low';
  }
  const flippedIndex = indexContent(flipped);
  const none = indexContent({ ...content, outlook: { ...content.outlook, occupations: {}, roleToSoc: {} } });

  it('worth a look, ranking and batches are unchanged by outlook data', () => {
    const inputs = [
      { signals: [sig('1', 'build_repair', 'yes'), sig('2', 'support', 'yes'), sig('3', 'reconcile', 'no')], priorities: ['support'], dislikes: { ticked: content.dislikes.map((d) => d.id) } },
      { signals: [sig('1', 'persuade', 'yes')], priorities: [], dislikes: { ticked: ['sitting', 'phone_time'] } },
      { signals: [], priorities: [], dislikes: { ticked: ['sitting'] } },
    ];
    for (const input of inputs) {
      for (const index of [flippedIndex, none]) {
        expect(worthALook(input, index)).toEqual(worthALook(input));
        expect(rankStories(input, index).map((r) => [r.story.id, r.evaluation])).toEqual(rankStories(input).map((r) => [r.story.id, r.evaluation]));
        expect(selectBatch(input, {}, index)).toEqual(selectBatch(input));
      }
    }
    expect(roleOutlook('plumber', flippedIndex)!.sentences[0]).toContain('to fall'); // the flip did reach the data
    expect(roleOutlook('plumber', none)).toBeNull();
  });

  it('the reflection advice is unchanged by outlook data', () => {
    const state = richState();
    expect(composeReflection(state, flippedIndex)).toEqual(composeReflection(state));
  });
});
