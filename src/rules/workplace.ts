// Interview questions from people and leadership reactions. These describe workplaces, not occupations,
// so nothing here ranks a role. Pure.
import { lowerFirst, quoted, roleInSentence } from './text';
import { catalog, type ContentIndex, type PeopleMoment, type Scenario } from '../content';

export type WorkplaceAnswer = 'draining' | 'fine' | 'energizing' | 'not_sure';

export interface WorkplaceInput {
  workplaceReactions?: Readonly<Record<string, { answer: WorkplaceAnswer; note?: string }>>;
  dislikes?: { ticked: readonly string[] };
}

export interface InterviewQuestionSource {
  kind: 'people_moment' | 'scenario' | 'dislike';
  /** The people moment, scenario or dislike id. */
  id: string;
  /** Stable id used in advice provenance: `workplace:<id>` or `dislike:<id>`. */
  sourceId: string;
  /** What the person said, in plain words. */
  text: string;
}

export interface InterviewQuestion {
  themeId: string;
  themeLabel: string;
  question: string;
  /** Why this question is here. Never empty. */
  sources: InterviewQuestionSource[];
}

/**
 * What the person saw, in words they would recognize: a scenario by its title, a moment with people by its story.
 * Never the theme label, which they were not shown and which can read as the opposite of a hard moment.
 */
export function reactionTargetName(target: PeopleMoment | Scenario, index: ContentIndex = catalog): string {
  if ('title' in target) return `the scenario ${quoted(target.title)}`;
  const story = index.story(target.storyId);
  const role = index.role(story?.roleId ?? '');
  return story && role ? `the moment with people in the ${roleInSentence(role.title)} example (${lowerFirst(story.setting)})` : 'a moment with people in an example';
}

/**
 * A draining reaction to a hard moment or scenario, an energizing reaction to a supportive one, or a ticked
 * people dislike adds that theme's interview question. One question per theme, in content theme order.
 * Remove the reaction or untick the dislike and the question goes with it.
 */
export function interviewQuestions(input: WorkplaceInput, index: ContentIndex = catalog): InterviewQuestion[] {
  const byTheme = new Map<string, InterviewQuestionSource[]>();
  const add = (themeId: string, source: InterviewQuestionSource) => byTheme.set(themeId, [...(byTheme.get(themeId) ?? []), source]);

  for (const [id, reaction] of Object.entries(input.workplaceReactions ?? {})) {
    const target = index.reactionTarget(id);
    if (!target) continue; // unavailable after a content update: kept in state, says nothing
    const counts = (reaction.answer === 'draining' && target.tone === 'hard') || (reaction.answer === 'energizing' && target.tone === 'supportive');
    if (!counts) continue;
    add(target.themeId, {
      kind: 'title' in target ? 'scenario' : 'people_moment',
      id,
      sourceId: `workplace:${id}`,
      text: `You said ${reactionTargetName(target, index)} would be ${reaction.answer}.`,
    });
  }
  for (const id of new Set(input.dislikes?.ticked ?? [])) {
    const dislike = index.dislike(id);
    if (dislike?.themeId) add(dislike.themeId, { kind: 'dislike', id, sourceId: `dislike:${id}`, text: `You ticked "${dislike.label}" as something that drained you.` });
  }

  return index.content.workplaceThemes.flatMap((theme) => {
    const sources = byTheme.get(theme.id);
    return sources ? [{ themeId: theme.id, themeLabel: theme.label, question: theme.interviewQuestion, sources }] : [];
  });
}
