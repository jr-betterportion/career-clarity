// Side-by-side comparison and next-step options. Pure.
import { catalog, type ContentIndex, type Experiment } from '../content';
import { explainStory, GLOBAL_SCOPE, type EngineInput } from './engine';

export interface ComparisonColumn {
  storyId: string;
  roleId: string;
  roleTitle: string;
  /** The same headings for both columns. Empty lists mean "nothing yet", never filler. */
  activities: string[];
  setting: string;
  possibleAttraction: { text: string; signalId: string }[];
  possibleTension: { text: string; signalId: string } | null;
  importantUnknowns: string[];
  entryQuestion: string;
  nextExperiment: { experimentId: string; title: string } | null;
}

/** Null for an id that is no longer in the content, so the screen can ask for another choice. */
export function compareStories(storyIds: readonly string[], input: EngineInput, index: ContentIndex = catalog): (ComparisonColumn | null)[] {
  return storyIds.map((id) => {
    const story = index.story(id);
    const role = story && index.role(story.roleId);
    if (!story || !role) return null;
    const explanation = explainStory(story, input, index);
    const taster = index.tasterForRole(role.id);
    return {
      storyId: story.id,
      roleId: role.id,
      roleTitle: role.title,
      activities: story.activities.map((a) => a.label),
      setting: story.setting,
      possibleAttraction: explanation.positives.map((r) => ({ text: r.text, signalId: r.signalId })),
      possibleTension: explanation.tension ? { text: explanation.tension.text, signalId: explanation.tension.signalId } : null,
      importantUnknowns: explanation.unknowns.map((u) => u.text),
      entryQuestion: role.entryQuestion,
      nextExperiment: taster ? { experimentId: taster.id, title: taster.title } : null,
    };
  });
}

/**
 * Stories the person has actually met: opened, reacted to, or belonging to a direction they chose.
 * Fewer than two means the compare screen offers more examples or a single-direction plan instead of a made-up pair.
 */
export function comparisonCandidates(
  input: { signals: readonly { scope: string }[]; seenStoryIds?: readonly string[]; directions?: readonly string[] },
  index: ContentIndex = catalog,
): string[] {
  const ids = new Set<string>([
    ...(input.seenStoryIds ?? []),
    ...input.signals.map((s) => s.scope).filter((scope) => scope !== GLOBAL_SCOPE),
    ...(input.directions ?? []).flatMap((roleId) => index.storiesForRole(roleId).map((s) => s.id)),
  ]);
  return index.content.stories.filter((s) => ids.has(s.id)).map((s) => s.id);
}

/** The role's own taster and the shared conversation planner. Never another role's exercise. */
export function nextStepOptions(roleId: string, index: ContentIndex = catalog): Experiment[] {
  return index.experimentsForRole(roleId);
}
