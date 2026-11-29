// Small wording helpers shared by the rules, the exports and the screens. Pure.

export const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);

/** A role title inside a sentence: "the registered nurse example". "IT" and "K-12" keep their capitals; a trailing aside in brackets is dropped. */
export function roleInSentence(title: string): string {
  const short = title.replace(/ \([^)]*\)$/, '');
  return /^[A-Z][a-z ]/.test(short) ? lowerFirst(short) : short;
}

/** "a, b and c". */
export const joinList = (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** In double quotes, with any double quotes already inside turned into single ones. */
export const quoted = (value: string) => `"${value.replace(/["“”]/g, "'")}"`;

/** "November 27, 2026" for a date-only value (`2026-11-27`), a timestamp or a `Date`. One format on screen, in print and in exports. */
export function longDate(value: string | Date): string {
  const only = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  // A date-only value is a calendar day, not midnight UTC: build it in local time so it never shows the day before.
  const date = only ? new Date(Number(only[1]), Number(only[2]) - 1, Number(only[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-US', { dateStyle: 'long' });
}
