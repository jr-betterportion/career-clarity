// The one place the dislike-to-task-mix arithmetic lives. Used by src/rules/taskmix and by the content checks.
import type { DislikeOnet, OnetOccupation } from './schema';

export type ShareSide = 'high' | 'low' | 'middle';

/**
 * Summed share of respondents in the top `topCategories` categories of one Work Context element, rounded
 * to a whole percent (the figure that is displayed is also the figure that is compared).
 * Null when the occupation has no data for the element or O*NET recommends suppressing it.
 */
export function topShare(occupation: OnetOccupation | undefined, elementId: string, topCategories: number): number | null {
  const entry = occupation?.workContext[elementId];
  if (!entry || entry.suppress) return null;
  const sum = entry.shares.slice(-topCategories).reduce((a, b) => a + b, 0);
  return Math.round(sum);
}

export function shareSide(share: number, onet: Pick<DislikeOnet, 'highShare' | 'lowShare'>): ShareSide {
  if (share >= onet.highShare) return 'high';
  if (share <= onet.lowShare) return 'low';
  return 'middle';
}

/** Which side of the element is the heads-up for this dislike: the high end unless `direction` is `low`. */
export function matchKind(side: ShareSide, direction: DislikeOnet['direction']): 'heads_up' | 'eases' | 'none' {
  if (side === 'middle') return 'none';
  return side === direction ? 'heads_up' : 'eases';
}
