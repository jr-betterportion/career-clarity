// BLS job outlook, worded for display. Pure.
// A published projection plus its limit: a fact about an occupation, never about the person, and never a promise.
// Nothing here feeds worth-a-look, ranking, batches or the reflection.
import { catalog, type ContentIndex, type Outlook, type OutlookOccupation } from '../content';
import { lowerFirst } from './text';

/** Shown once per outlook block. */
export const OUTLOOK_LIMIT = 'These are projections, not promises: no one can say for certain how any job will change.';

export interface RoleOutlook {
  roleId: string;
  /** 6-digit SOC code of the BLS occupation the figures describe. */
  soc: string;
  /** The projection, then which occupation it covers where that is wider than the role, then the BLS AI-exposure group. */
  sentences: string[];
  limit: string;
  /** "Source: BLS Employment Projections 2025-35, released August 27, 2026." */
  sourceLine: string;
  /** The BLS page that explains the table and its limits. */
  sourceUrl: string;
}

/** BLS publishes percent change to one decimal place; show it the same way, without a sign. */
const percent = (value: number) => `${Math.abs(value).toFixed(1)}%`;

/** "2025-35" -> ["2025", "2035"]. */
export function periodYears(period: string): [string, string] {
  const [start = '', end = ''] = period.split('-');
  return [start, start.slice(0, 4 - end.length) + end];
}

function longDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!)).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
}

/** The display sentences for one BLS occupation. Declines and average figures are worded as plainly as growth. */
export function outlookSentences(occupation: OutlookOccupation, outlook: Pick<Outlook, 'source' | 'allOccupationsChangePercent'>): string[] {
  const [from, to] = periodYears(outlook.source.period);
  const change = occupation.changePercent;
  const direction = change > 0 ? `grow ${percent(change)}` : change < 0 ? `fall ${percent(change)}` : 'stay about the same';
  const sentences = [
    `The U.S. Bureau of Labor Statistics (BLS) projects employment of ${occupation.proseTitle ?? lowerFirst(occupation.title)} to ${direction} from ${from} to ${to}, compared with ${percent(outlook.allOccupationsChangePercent)} growth for all jobs.`,
  ];
  if (occupation.combinedNote) sentences.push(occupation.combinedNote);
  if (occupation.aiExposure) {
    sentences.push(`BLS places this occupation in its "${occupation.aiExposure.toLowerCase()}" group for exposure to AI, compared with other occupations, which BLS says is not a forecast of job gains or losses.`);
  }
  return sentences;
}

export function outlookSourceLine(source: Outlook['source']): string {
  return `Source: BLS Employment Projections ${source.period}, released ${longDate(source.releasedAt)}.`;
}

/** The outlook note for a role, or null when the role has no BLS occupation on file (the app then says nothing). */
export function roleOutlook(roleId: string, index: ContentIndex = catalog): RoleOutlook | null {
  const occupation = index.outlookForRole(roleId);
  if (!occupation) return null;
  const { outlook } = index.content;
  return {
    roleId,
    soc: occupation.soc,
    sentences: outlookSentences(occupation, outlook),
    limit: OUTLOOK_LIMIT,
    sourceLine: outlookSourceLine(outlook.source),
    sourceUrl: outlook.source.url,
  };
}
