// Parses the four raw data files and merges revision 4 over the seed. Pure: no file or JSON imports here,
// so the app, the tests and scripts/validate-content.ts all share it.
import {
  onetSchema,
  outlookSchema,
  rev4Schema,
  seedSchema,
  type Dislike,
  type Experiment,
  type OnetExtract,
  type Outlook,
  type PeopleMoment,
  type Role,
  type Scenario,
  type Seed,
  type Source,
  type Story,
  type WorkplaceTheme,
} from './schema';

export interface Feature {
  id: string;
  label: string;
  type: 'activity' | 'context';
  /** Only activity features have an original prompt. */
  prompt?: string;
  /** Only context features belong to a dimension. */
  dimensionId?: string;
}

export interface Content {
  /** Combined content version (revision 4's). */
  contentVersion: string;
  seedContentVersion: string;
  /** Internal. Never shown in the app. */
  audience: string;
  claims: string;
  limits: Seed['limits'];
  attribution: Seed['attribution'];
  activityFeatures: Seed['activityFeatures'];
  contextDimensions: Seed['contextDimensions'];
  broadeningRoleOrder: string[];
  sources: Source[];
  roles: Role[];
  stories: Story[];
  experiments: Experiment[];
  workplaceThemes: WorkplaceTheme[];
  peopleMoments: PeopleMoment[];
  scenarios: Scenario[];
  dislikes: Dislike[];
  faithPrompt: string;
  noTaskMixMatching: string[];
  onet: OnetExtract;
  /** BLS projections: a displayed job fact only. */
  outlook: Outlook;
}

export const CONVERSATION_EXPERIMENT_ID = 'worker_conversation';

/** Throws a ZodError when a file has the wrong shape. */
export function mergeContent(seedRaw: unknown, rev4Raw: unknown, onetRaw: unknown, outlookRaw: unknown): Content {
  const seed = seedSchema.parse(seedRaw);
  const rev4 = rev4Schema.parse(rev4Raw);
  const onet = onetSchema.parse(onetRaw);
  const outlook = outlookSchema.parse(outlookRaw);
  return {
    contentVersion: rev4.contentVersion,
    seedContentVersion: seed.contentVersion,
    audience: rev4.audience,
    claims: seed.claims,
    limits: seed.limits,
    attribution: seed.attribution,
    activityFeatures: seed.activityFeatures,
    contextDimensions: seed.contextDimensions,
    broadeningRoleOrder: rev4.broadeningRoleOrder,
    sources: [...seed.sources, ...rev4.sources],
    roles: [...seed.roles, ...rev4.roles],
    stories: [...seed.stories, ...rev4.stories],
    experiments: [
      ...seed.experiments.map((e) =>
        e.id === CONVERSATION_EXPERIMENT_ID
          ? { ...e, roleIds: [...e.roleIds, ...rev4.conversationRoleIds.filter((r) => !e.roleIds.includes(r))] }
          : e,
      ),
      ...rev4.experiments,
    ],
    workplaceThemes: rev4.workplaceThemes,
    peopleMoments: rev4.peopleMoments,
    scenarios: rev4.scenarios,
    dislikes: rev4.dislikes,
    faithPrompt: rev4.faithPrompt,
    noTaskMixMatching: rev4.noTaskMixMatching,
    onet,
    outlook,
  };
}

export function allFeatures(content: Pick<Content, 'activityFeatures' | 'contextDimensions'>): Feature[] {
  return [
    ...content.activityFeatures.map((f) => ({ id: f.id, label: f.label, type: 'activity' as const, prompt: f.prompt })),
    ...content.contextDimensions.flatMap((d) =>
      d.features.map((f) => ({ id: f.id, label: f.label, type: 'context' as const, dimensionId: d.id })),
    ),
  ];
}

/** A story's candidate feature set: deduplicated discovery activities plus context features (PRODUCT_RULES section 2). */
export function candidateFeatureIds(story: Pick<Story, 'discoveryActivityFeatureIds' | 'contextFeatureIds'>): string[] {
  return [...new Set([...story.discoveryActivityFeatureIds, ...story.contextFeatureIds])];
}

export function wordCount(textValue: string): number {
  return textValue.trim().split(/\s+/).filter(Boolean).length;
}
