// "What you have said so far" for one story: every current answer that bears on it, in the words the person saw. Pure.
import { catalog, type ContentIndex, type Story } from '../content';
import { effectiveSignal, evidenceOf, GLOBAL_SCOPE, questionPhrase, type Answer, type Reason, type SignalLike } from './engine';
import type { WorkplaceAnswer } from './workplace';

export type StoryRecapEntry =
  | {
      kind: 'activity';
      activityId: string;
      featureId: string;
      /** The activity as the story words it. */
      label: string;
      answer: Answer;
      reason: Reason | null;
      /** True when no answer was given in this story and the person's general answer applies. */
      general: boolean;
      signalId: string;
      text: string;
    }
  | { kind: 'people_moment'; momentId: string; answer: WorkplaceAnswer; note?: string; /** `workplace:<moment id>`, as in advice provenance. */ sourceId: string; text: string };

export interface StoryRecapInput {
  signals: readonly SignalLike[];
  workplaceReactions?: Readonly<Record<string, { answer: WorkplaceAnswer; note?: string }>>;
}

const WORD: Record<Exclude<Answer, 'skipped'>, string> = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const said = (answer: Answer, what: string) => (answer === 'skipped' ? `You skipped ${what}` : `You said ${WORD[answer]} to ${what}`);
const MOMENT: Record<WorkplaceAnswer, string> = {
  draining: 'You said the moment with people here would be draining.',
  fine: 'You said the moment with people here would be fine.',
  energizing: 'You said the moment with people here would be energizing.',
  not_sure: 'You said you were not sure about the moment with people here.',
};

/**
 * Every current answer for one story, in story order: each activity that has an answer (this story's own, or the
 * general one marked `general`; Not sure and Skip included), then the reaction to its people moment.
 * Activities with no answer are left out. Nothing is ranked, weighed or dropped.
 */
export function storyRecap(story: Story, input: StoryRecapInput, index: ContentIndex = catalog): StoryRecapEntry[] {
  const entries: StoryRecapEntry[] = story.activities.flatMap((activity) => {
    const signal = effectiveSignal(input.signals, activity.featureId, story.id);
    if (!signal) return [];
    const general = signal.scope === GLOBAL_SCOPE;
    const why = evidenceOf(signal) === 'question' ? `, because ${questionPhrase(signal.reason)}` : '';
    const feature = index.feature(activity.featureId)?.label ?? activity.featureId;
    return [
      {
        kind: 'activity' as const,
        activityId: activity.id,
        featureId: activity.featureId,
        label: activity.label,
        answer: signal.answer,
        reason: signal.reason ?? null,
        general,
        signalId: signal.id,
        text: general ? `${said(signal.answer, `"${feature}"`)} in general${why}. Here that is: "${activity.label}".` : `${said(signal.answer, `"${activity.label}"`)}${why}.`,
      },
    ];
  });
  const moment = index.peopleMomentForStory(story.id);
  const reaction = moment && input.workplaceReactions?.[moment.id];
  if (moment && reaction) {
    entries.push({ kind: 'people_moment', momentId: moment.id, answer: reaction.answer, ...(reaction.note ? { note: reaction.note } : {}), sourceId: `workplace:${moment.id}`, text: MOMENT[reaction.answer] });
  }
  return entries;
}
