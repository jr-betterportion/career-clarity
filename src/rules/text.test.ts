import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { joinList, quoted, roleInSentence } from './text';

describe('wording helpers', () => {
  it('writes a role title mid-sentence without losing acronyms or doubling brackets', () => {
    expect(['Registered nurse', 'IT support specialist', 'K-12 teacher', 'Paramedic (EMT as a first step)'].map(roleInSentence)).toEqual(['registered nurse', 'IT support specialist', 'K-12 teacher', 'paramedic']);
    for (const role of content.roles) expect(roleInSentence(role.title)).not.toContain('(');
  });

  it('joins lists and never doubles quotes', () => {
    expect(joinList(['a', 'b', 'c'])).toBe('a, b and c');
    expect(quoted('a boss who "jokes"')).toBe(`"a boss who 'jokes'"`);
  });
});
