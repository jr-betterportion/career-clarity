import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { rankStories } from './engine';
import { interviewQuestions } from './workplace';

const hard = content.peopleMoments.find((m) => m.tone === 'hard')!;
const supportive = content.peopleMoments.find((m) => m.tone === 'supportive')!;
const question = (themeId: string) => content.workplaceThemes.find((t) => t.id === themeId)!.interviewQuestion;

describe('interview questions (R06)', () => {
  it('adds a question for a draining hard moment and an energizing supportive one, with what the person said', () => {
    const questions = interviewQuestions({ workplaceReactions: { [hard.id]: { answer: 'draining' }, [supportive.id]: { answer: 'energizing' } } });
    expect(new Set(questions.map((q) => q.themeId))).toEqual(new Set([hard.themeId, supportive.themeId]));
    const fromHard = questions.find((q) => q.themeId === hard.themeId)!;
    expect(fromHard.question).toBe(question(hard.themeId));
    expect(fromHard.sources).toEqual([{ kind: 'people_moment', id: hard.id, sourceId: `workplace:${hard.id}`, text: expect.stringMatching(/^You said the moment with people in the .+ example \(.+\) would be draining\.$/) }]);
  });

  it('adds nothing for fine, not sure, a draining supportive moment or an energizing hard one', () => {
    expect(
      interviewQuestions({
        workplaceReactions: { [hard.id]: { answer: 'energizing' }, [supportive.id]: { answer: 'draining' }, sc_make_it_better: { answer: 'fine' }, sc_one_more_thing: { answer: 'not_sure' }, gone: { answer: 'draining' } },
      }),
    ).toEqual([]);
  });

  it('a ticked people dislike adds its theme question; other dislikes do not', () => {
    const questions = interviewQuestions({ dislikes: { ticked: ['micromanaged', 'phone_time', 'paperwork'] } });
    expect(questions.map((q) => q.themeId)).toEqual(['micromanagement']);
    expect(questions[0]!.sources[0]).toMatchObject({ kind: 'dislike', sourceId: 'dislike:micromanaged' });
  });

  it('asks each theme once, keeps every source, and follows the theme order', () => {
    const questions = interviewQuestions({
      workplaceReactions: { sc_every_message_rewritten: { answer: 'draining' }, sc_one_priority: { answer: 'energizing' }, sc_make_it_better: { answer: 'draining' } },
      dislikes: { ticked: ['micromanaged', 'unclear_expectations'] },
    });
    expect(questions.map((q) => q.themeId)).toEqual(['micromanagement', 'unclear_direction', 'clear_expectations']);
    expect(questions[0]!.sources.map((s) => s.kind)).toEqual(['scenario', 'dislike']);
    expect(questions[2]!.sources.map((s) => s.sourceId)).toEqual(['workplace:sc_one_priority', 'dislike:unclear_expectations']);
    expect(new Set(questions.map((q) => q.question)).size).toBe(questions.length);
  });

  it('removing the reaction removes the question; one remaining source keeps it', () => {
    const both = { workplaceReactions: { sc_every_message_rewritten: { answer: 'draining' as const } }, dislikes: { ticked: ['micromanaged'] } };
    expect(interviewQuestions(both)).toHaveLength(1);
    expect(interviewQuestions({ ...both, workplaceReactions: {} })[0]!.sources.map((s) => s.kind)).toEqual(['dislike']);
    expect(interviewQuestions({ workplaceReactions: {}, dislikes: { ticked: [] } })).toEqual([]);
    expect(interviewQuestions({ workplaceReactions: { sc_every_message_rewritten: { answer: 'fine' } } })).toEqual([]);
  });

  it('people reactions never rank roles (R05)', () => {
    const base = { signals: [], priorities: [] };
    const reacted = { ...base, workplaceReactions: Object.fromEntries([...content.peopleMoments, ...content.scenarios].map((m) => [m.id, { answer: 'draining' as const }])) };
    expect(rankStories(reacted)).toEqual(rankStories(base));
  });
});
