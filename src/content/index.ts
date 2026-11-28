// The app's content: four data files, merged and validated once at module load. No React.
import outlookRaw from '../../data/bls_outlook.json';
import onetRaw from '../../data/onet_task_mix.json';
import rev4Raw from '../../data/rev4_content.json';
import seedRaw from '../../data/seed_content.json';
import { allFeatures, CONVERSATION_EXPERIMENT_ID, mergeContent, type Content, type Feature } from './merge';
import type { Dislike, Experiment, OnetOccupation, OutlookOccupation, PeopleMoment, Role, Scenario, Source, Story, WorkplaceTheme } from './schema';

export type { Content, Feature } from './merge';
export { candidateFeatureIds, CONVERSATION_EXPERIMENT_ID, wordCount } from './merge';
export type * from './schema';

/** Throws at import time if a data file has the wrong shape (the Explore screen's "could not be loaded" state). */
export const content: Content = mergeContent(seedRaw as unknown, rev4Raw as unknown, onetRaw as unknown, outlookRaw as unknown);

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((item) => [item.id, item]));

/** Lookup tables for one content object. The app uses the default export below; tests can build their own. */
export function indexContent(c: Content) {
  const features = allFeatures(c);
  const roles = byId(c.roles);
  const stories = byId(c.stories);
  const experiments = byId(c.experiments);
  const featureMap = byId(features);
  const sources = byId(c.sources);
  const themes = byId(c.workplaceThemes);
  const dislikes = byId(c.dislikes);
  const momentByStory = new Map(c.peopleMoments.map((m) => [m.storyId, m]));
  const reactionTargets = new Map<string, PeopleMoment | Scenario>([
    ...c.peopleMoments.map((m) => [m.id, m] as const),
    ...c.scenarios.map((s) => [s.id, s] as const),
  ]);
  const roleOrder = new Map(c.broadeningRoleOrder.map((id, index) => [id, index]));

  return {
    content: c,
    features,
    /** Roles in `broadeningRoleOrder`. */
    roles: (): Role[] => [...c.roles].sort((a, b) => roleRank(a.id) - roleRank(b.id)),
    role: (id: string): Role | undefined => roles.get(id),
    story: (id: string): Story | undefined => stories.get(id),
    storiesForRole: (roleId: string): Story[] => c.stories.filter((s) => s.roleId === roleId),
    /** The first-visit story: first story of the first role in `broadeningRoleOrder`. */
    firstStory: (): Story => stories.get(roles.get(c.broadeningRoleOrder[0]!)!.storyIds[0]!)!,
    experiment: (id: string): Experiment | undefined => experiments.get(id),
    /** Matched by `roleIds`: the role's own taster first, then the shared conversation planner. */
    experimentsForRole: (roleId: string): Experiment[] =>
      c.experiments
        .filter((e) => e.roleIds.includes(roleId))
        .sort((a, b) => Number(a.kind === 'conversation_plan') - Number(b.kind === 'conversation_plan')),
    tasterForRole: (roleId: string): Experiment | undefined =>
      c.experiments.find((e) => e.kind !== 'conversation_plan' && e.roleIds.includes(roleId)),
    conversationPlanner: (): Experiment => experiments.get(CONVERSATION_EXPERIMENT_ID)!,
    feature: (id: string): Feature | undefined => featureMap.get(id),
    source: (id: string): Source | undefined => sources.get(id),
    sourcesFor: (item: { sourceIds: string[] }): Source[] =>
      item.sourceIds.map((id) => sources.get(id)).filter((s): s is Source => !!s),
    theme: (id: string): WorkplaceTheme | undefined => themes.get(id),
    peopleMomentForStory: (storyId: string): PeopleMoment | undefined => momentByStory.get(storyId),
    /** A people moment or a standalone scenario, by id (they share the workplace-reaction id space). */
    reactionTarget: (id: string): PeopleMoment | Scenario | undefined => reactionTargets.get(id),
    dislike: (id: string): Dislike | undefined => dislikes.get(id),
    onetForRole: (roleId: string): OnetOccupation | undefined => {
      const role = roles.get(roleId);
      return role ? c.onet.occupations[role.occupationCode] : undefined;
    },
    /** The BLS occupation a role's outlook figures describe, with its SOC code. */
    outlookForRole: (roleId: string): (OutlookOccupation & { soc: string }) | undefined => {
      const soc = c.outlook.roleToSoc[roleId];
      const occupation = soc ? c.outlook.occupations[soc] : undefined;
      return occupation && soc ? { ...occupation, soc } : undefined;
    },
    roleRank,
  };

  function roleRank(roleId: string): number {
    return roleOrder.get(roleId) ?? Number.MAX_SAFE_INTEGER;
  }
}

export type ContentIndex = ReturnType<typeof indexContent>;

/** Typed accessors over the shipped content. */
export const catalog: ContentIndex = indexContent(content);
