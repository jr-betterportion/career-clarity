// Zod schemas for the four data files. Shapes only; cross-file relationships live in checks.ts.
import { z } from 'zod';

const id = z.string().min(1);
const text = z.string().min(1);

export const featureSchema = z.object({ id, label: text, prompt: text.optional() });

export const sourceSchema = z.object({
  id,
  title: text,
  publisher: text,
  url: text,
  kind: text,
  checkedAt: text,
  licenseUrl: text,
  dataVersionNote: text,
  supports: text,
});

export const roleSchema = z.object({
  id,
  title: text,
  occupationCode: text,
  occupationTitle: text,
  mappingKind: z.enum(['occupation', 'broader_occupation', 'reported_title', 'training_stage_within_occupation']),
  mappingNote: text,
  entryQuestion: text,
  entryStatus: text,
  pay: z.null(), // no wages are supplied; pay stays unknown
  sourceIds: z.array(id).min(1),
  experimentIds: z.array(id).min(1),
  storyIds: z.array(id).min(1),
});

export const storySchema = z.object({
  id,
  roleId: id,
  setting: text,
  hook: text,
  narrative: text,
  kind: z.literal('illustrative_composite'),
  provenanceLabel: text,
  careerStage: text,
  sourceIds: z.array(id).min(1),
  workerApproval: z.null(),
  humanReviewStatus: text,
  activities: z.array(z.object({ id, featureId: id, label: text })).min(1),
  contextFeatureIds: z.array(id),
  purpose: text,
  satisfyingPart: text,
  hardPart: text,
  variesByWorkplace: text,
  experimentIds: z.array(id).min(1),
  discoveryActivityFeatureIds: z.array(id).min(1),
  /** Filled from rev4 `storyNotices`. */
  notice: text.optional(),
});

export const experimentSchema = z.object({
  id,
  roleIds: z.array(id).min(1),
  kind: z.enum(['defect_log', 'dependency_plan', 'guided_taster', 'conversation_plan']),
  title: text,
  minutes: z.number().positive(),
  brief: text,
  materials: z.record(z.string(), z.unknown()).optional(),
  questions: z.array(text).min(1),
  exampleApproach: text,
  /** Completes "In it you would ...". Filled from rev4 `tasterPractice`. */
  practice: text.optional(),
});

export const seedSchema = z.object({
  schemaVersion: z.literal(1),
  contentVersion: text,
  audience: text,
  claims: text,
  limits: z.object({
    minStoryWords: z.number().int().positive(),
    maxStoryWords: z.number().int().positive(),
    guidedBatchSize: z.number().int().positive(),
    maxPriorities: z.number().int().positive(),
  }),
  attribution: z.object({
    text,
    sourceUrl: text,
    licenseUrl: text,
    exceptionsUrl: text,
    changeDisclosure: text,
  }),
  activityFeatures: z.array(featureSchema.extend({ prompt: text })).min(1),
  contextDimensions: z.array(z.object({ id, features: z.array(featureSchema).min(1) })).min(1),
  broadeningRoleOrder: z.array(id).min(1),
  sources: z.array(sourceSchema),
  roles: z.array(roleSchema),
  stories: z.array(storySchema),
  experiments: z.array(experimentSchema),
});

const tone = z.enum(['hard', 'supportive']);

export const dislikeOnetSchema = z.object({
  elementId: id,
  topCategories: z.number().int().min(1).max(3),
  highShare: z.number().min(0).max(100),
  lowShare: z.number().min(0).max(100),
  lessPhrase: text,
  morePhrase: text,
  factPhrase: text,
  direction: z.enum(['high', 'low']).default('high'),
});

export const dislikeSchema = z.object({
  id,
  group: z.enum(['task', 'condition', 'people']),
  label: text,
  onet: dislikeOnetSchema.optional(),
  themeId: id.optional(),
});

export const rev4Schema = z.object({
  schemaVersion: z.literal(1),
  contentVersion: text,
  audience: text,
  broadeningRoleOrder: z.array(id).min(1),
  sources: z.array(sourceSchema),
  roles: z.array(roleSchema),
  stories: z.array(storySchema),
  experiments: z.array(experimentSchema),
  conversationRoleIds: z.array(id),
  tasterPractice: z.record(z.string(), text),
  /** One line per story that must say it is not guidance. Shown outside the narrator's voice. */
  storyNotices: z.record(z.string(), text),
  /** Wording corrections laid over seed_content.json: in the role, story or task `id`, the text `from` reads `to`. */
  seedOverrides: z.array(z.strictObject({ id, from: text, to: text })),
  workplaceThemes: z.array(z.object({ id, label: text, interviewQuestion: text })).min(1),
  peopleMoments: z.array(z.object({ id, storyId: id, themeId: id, tone, text })),
  scenarios: z.array(z.object({ id, themeId: id, tone, title: text, text })),
  dislikes: z.array(dislikeSchema),
  faithPrompt: text,
  noTaskMixMatching: z.array(id).default([]),
});

const onetContextValue = z.object({
  mean: z.number(),
  shares: z.array(z.number().min(0).max(100)).min(1),
  n: z.number().int().nonnegative(),
  date: text,
  suppress: z.boolean(),
});

export const onetSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    name: text,
    databaseVersion: text,
    url: text,
    files: z.array(text).optional(),
    licenseUrl: text,
    licenseTermsUrl: text.optional(),
    retrievedAt: text,
    attribution: text,
    modifications: text.optional(),
  }),
  elements: z.record(z.string(), z.object({ name: text, categories: z.array(text).min(2) })),
  occupations: z.record(
    z.string(),
    z.object({
      title: text,
      domainSource: z.enum(['Incumbent', 'Occupational Expert']),
      workContext: z.record(z.string(), onetContextValue),
      workActivities: z.array(
        z.object({ elementId: id, name: text, importance: z.number(), level: z.number(), suppress: z.boolean() }),
      ),
    }),
  ),
});

/** BLS Employment Projections figures per 6-digit SOC occupation. Displayed job facts only; never used to suggest or rank. */
export const outlookSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    name: text,
    period: z.string().regex(/^\d{4}-\d{2}$/), // "2025-35"
    releasedAt: text,
    url: text,
    accessedAt: text,
    note: text,
    aiExposureNote: text,
  }),
  allOccupationsChangePercent: z.number(),
  occupations: z.record(
    z.string(),
    z.object({
      title: text,
      changePercent: z.number(),
      openingsPerYear: z.number().int().nonnegative(),
      entryEducation: text,
      aiExposure: z.enum(['Low', 'Moderate', 'High', 'Very high']).optional(),
      sourceUrl: text,
      combinedNote: text.optional(),
      /** The official title reworded to read inside a sentence, where BLS inverts it with commas. */
      proseTitle: text.optional(),
    }),
  ),
  roleToSoc: z.record(z.string(), text),
});

export type Source = z.infer<typeof sourceSchema>;
export type Role = z.infer<typeof roleSchema>;
export type Story = z.infer<typeof storySchema>;
export type Experiment = z.infer<typeof experimentSchema>;
export type Dislike = z.infer<typeof dislikeSchema>;
export type DislikeOnet = z.infer<typeof dislikeOnetSchema>;
export type Seed = z.infer<typeof seedSchema>;
export type Rev4 = z.infer<typeof rev4Schema>;
export type OnetExtract = z.infer<typeof onetSchema>;
export type OnetOccupation = OnetExtract['occupations'][string];
export type Outlook = z.infer<typeof outlookSchema>;
export type OutlookOccupation = Outlook['occupations'][string];
export type WorkplaceTheme = Rev4['workplaceThemes'][number];
export type PeopleMoment = Rev4['peopleMoments'][number];
export type Scenario = Rev4['scenarios'][number];
export type Tone = z.infer<typeof tone>;
