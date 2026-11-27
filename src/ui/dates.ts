/** "November 27, 2026" for a date-only value (`2026-11-27`), a timestamp or a `Date`. One format on screen and in print. */
export function longDate(value: string | Date): string {
  const only = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  // A date-only value is a calendar day, not midnight UTC: build it in local time so it never shows the day before.
  const date = only ? new Date(Number(only[1]), Number(only[2]) - 1, Number(only[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-US', { dateStyle: 'long' });
}
