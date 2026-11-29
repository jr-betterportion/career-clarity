// The versioned participant state document (PRODUCT_RULES section 8, OPTIONAL_ASSESSMENTS section 3, BUILD_PLAN "State additions").
// Only what the person did is stored. Rankings, reasons and advice are always recomputed.
import { z } from 'zod';

export const APP_ID = 'career-clarity';
export const SCHEMA_VERSION = 1;
export const STATE_KEY = 'careerClarity:state:v1';
export const RECOVERY_KEY = 'careerClarity:recovery:v1';
/** Every localStorage key this app owns. Deletion removes exactly these. */
export const OWNED_KEYS = [STATE_KEY, RECOVERY_KEY] as const;

/** Text and size bounds, shared by the reducers and by import validation so the app's own exports always re-import. */
export const LIMITS = {
  importMaxChars: 2_000_000,
  idChars: 120,
  shortText: 200, // own-words dislike, source description, contact
  noteText: 2000, // notes, takeaways, practical notes, faith note, workplace-reaction notes
  assessmentNote: 500,
  responseText: 4000,
  maxPriorities: 3,
  maxDirections: 3,
  maxOwnDislikes: 30,
  maxBatches: 200,
  maxSignals: 3000,
  maxExperiments: 300,
} as const;

const id = z.string().min(1).max(LIMITS.idChars);
const iso = z.string().max(40).refine((v) => !Number.isNaN(Date.parse(v)), 'not a timestamp');
const shortText = z.string().max(LIMITS.shortText);
const noteText = z.string().max(LIMITS.noteText);
/** Human-entered dates are date-only so a timezone can never move them to another day. */
export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD');

export const ANSWERS = ['yes', 'no', 'not_sure', 'skipped'] as const;
export const REASONS = ['dislike_activity', 'dislike_condition', 'unfamiliar', 'skill_gap', 'different_setting', 'practical_constraint'] as const;

export const signalSchema = z.object({
  id,
  featureId: id,
  /** `global`, or the id of the one story the answer is about. */
  scope: id,
  answer: z.enum(ANSWERS),
  /** Only meaningful for `no`. Null means "No" with no reason given, which is respected as it stands. */
  reason: z.enum(REASONS).nullable().default(null),
  /** Optional: whether the person has done this kind of thing before. Never used for ranking. */
  exposure: z.enum(['done_before', 'not_done_before']).optional(),
  revision: z.number().int().nonnegative(),
  updatedAt: iso,
  /** Where the answer was given: an original activity prompt, a story activity, or a work-condition question. */
  origin: z.object({ kind: z.enum(['prompt', 'activity', 'context']), id }).optional(),
});

export const batchSchema = z.object({
  id,
  /** Frozen once chosen. Only "Not for this batch" changes it (and, once, the filling of `pending` slots). */
  storyIds: z.array(id).min(1).max(6),
  /** Why each story is in the batch, same order as `storyIds`. */
  slots: z.array(z.enum(['entry', 'supported', 'broadening', 'fallback'])).max(6),
  /** True when there was not enough positive evidence to fill the supported slots. */
  sparseEvidence: z.boolean(),
  /**
   * How many slots are still to be chosen. Only set on a set started from a story, until the person moves on
   * from that story; then the slots are filled once and this field is removed. Absent on every frozen set.
   */
  pending: z.number().int().min(1).max(5).optional(),
  viewedStoryIds: z.array(id).max(6).default([]),
  completedStoryIds: z.array(id).max(6).default([]),
  /** Roles the person swapped out with "Not for this batch". Not a dislike. */
  dismissedRoleIds: z.array(id).max(60).default([]),
  contentVersion: z.string().max(40),
  createdAt: iso,
  endedAt: iso.optional(),
});

export const EXPERIMENT_STATUSES = ['planned', 'in_progress', 'tried', 'completed', 'stopped'] as const;

export const experimentRecordSchema = z.object({
  id,
  /** A content experiment id, or `independent` for a step the person described themselves. */
  experimentId: id,
  roleId: id.nullable(),
  /** In-app exercise, self-reported activity done independently, or self-reported conversation. */
  mode: z.enum(['in_app', 'independent', 'conversation']),
  status: z.enum(EXPERIMENT_STATUSES),
  /** Answers typed into the taster, keyed by question index ("0", "1") or a widget's own control id. */
  responses: z.record(z.string().max(60), z.string().max(LIMITS.responseText)).default({}),
  /** The example approach was opened. Looking is not completing. */
  revealed: z.boolean().default(false),
  takeaway: noteText.optional(),
  date: dateOnly.optional(),
  /** For `independent`: what the person plans to do, in their words. */
  description: noteText.optional(),
  /** Conversation plan fields. Nothing is sent or booked. */
  conversation: z
    .object({
      contact: shortText.optional(),
      questions: z.array(z.string().max(LIMITS.shortText * 2)).max(10).optional(),
      learned: noteText.optional(),
    })
    .optional(),
  createdAt: iso,
  updatedAt: iso,
});

export const RESONANCE = ['resonates', 'partly', 'does_not_resonate', 'not_sure'] as const;
const frameworkCommon = {
  sourceDescription: shortText.optional(),
  /** YYYY, YYYY-MM or YYYY-MM-DD. Unknown stays absent; never invented. */
  resultDate: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/).optional(),
  resonance: z.enum(RESONANCE).optional(),
  note: z.string().max(LIMITS.assessmentNote).optional(),
  useInAdvice: z.boolean(),
};

export const WG_TYPES = ['wonder', 'invention', 'discernment', 'galvanizing', 'enablement', 'tenacity'] as const;
const wgGroup = z.array(z.enum(WG_TYPES)).max(2);
export const workingGeniusSchema = z.object({ geniuses: wgGroup, competencies: wgGroup, frustrations: wgGroup, ...frameworkCommon });
export const myersBriggsSchema = z.object({
  typeCode: z.string().regex(/^[EI][SN][TF][JP]$/),
  originalEntry: z.string().max(40),
  suffix: z.string().max(8).optional(),
  sourceChoice: z.enum(['official_mbti', 'other_type_tool', 'not_sure']),
  ...frameworkCommon,
});
export const cliftonSchema = z.object({ themes: z.array(id).min(1).max(34), orderKnown: z.boolean(), ...frameworkCommon });
export const onetInterestsSchema = z.object({
  areas: z.array(z.enum(['R', 'I', 'A', 'S', 'E', 'C'])).min(1).max(3),
  orderKnown: z.boolean(),
  ...frameworkCommon,
});

export const assessmentContextSchema = z.object({
  version: z.literal(1),
  updatedAt: iso,
  workingGenius: workingGeniusSchema.nullable().default(null),
  myersBriggs: myersBriggsSchema.nullable().default(null),
  cliftonStrengths: cliftonSchema.nullable().default(null),
  onetInterests: onetInterestsSchema.nullable().default(null),
});

export const WORKPLACE_ANSWERS = ['draining', 'fine', 'energizing', 'not_sure'] as const;
export const PRACTICAL_FIELDS = ['location', 'pay', 'training', 'schedule'] as const;

export const stateSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.literal(SCHEMA_VERSION),
  contentVersion: z.string().max(40),
  revision: z.number().int().nonnegative(),
  updatedAt: iso,
  signals: z.array(signalSchema).max(LIMITS.maxSignals).default([]),
  /** Up to three feature ids, most important first. */
  priorities: z.array(id).max(LIMITS.maxPriorities).default([]),
  batches: z.array(batchSchema).max(LIMITS.maxBatches).default([]),
  currentBatchId: id.nullable().default(null),
  /** Stories the person has opened. Exposure is not evidence of liking. */
  seenStoryIds: z.array(id).max(500).default([]),
  /** Zero, one or two story ids the person chose to compare. */
  comparison: z.array(id).max(2).default([]),
  /** The one chosen story sits in the second picker. Absent otherwise. */
  comparisonSecondOnly: z.literal(true).optional(),
  experiments: z.array(experimentRecordSchema).max(LIMITS.maxExperiments).default([]),
  /** Free-text notes keyed by story id, or `general`. Never interpreted. */
  notes: z.record(id, noteText).default({}),
  /** "Things to check". Not filters: this content version has no pay or local job data. */
  practicalNotes: z
    .object({
      location: noteText.optional(),
      pay: noteText.optional(),
      training: noteText.optional(),
      schedule: noteText.optional(),
      /** Stories the person flagged as conflicting with a need. Their note, not a conclusion about the occupation. */
      flaggedStoryIds: z.array(id).max(100).optional(),
    })
    .default({}),
  hiddenAdviceIds: z.array(z.string().min(1).max(200)).max(500).default([]),
  assessmentContext: assessmentContextSchema.nullable().default(null),
  // Revision 4. All optional so earlier version-1 documents stay valid.
  dislikes: z
    .object({
      ticked: z.array(id).max(200),
      own: z.array(z.object({ id, text: z.string().min(1).max(LIMITS.shortText) })).max(LIMITS.maxOwnDislikes),
    })
    .optional(),
  workplaceReactions: z
    .record(id, z.object({ answer: z.enum(WORKPLACE_ANSWERS), note: noteText.optional(), updatedAt: iso }))
    .optional(),
  directions: z.array(id).max(LIMITS.maxDirections).optional(),
  faithNote: noteText.optional(),
});

export type AppState = z.infer<typeof stateSchema>;
export type Signal = z.infer<typeof signalSchema>;
export type Answer = (typeof ANSWERS)[number];
export type Reason = (typeof REASONS)[number];
export type Batch = z.infer<typeof batchSchema>;
export type BatchSlot = Batch['slots'][number];
export type ExperimentRecord = z.infer<typeof experimentRecordSchema>;
export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];
export type AssessmentContext = z.infer<typeof assessmentContextSchema>;
export type FrameworkId = 'workingGenius' | 'myersBriggs' | 'cliftonStrengths' | 'onetInterests';
export type WorkingGenius = z.infer<typeof workingGeniusSchema>;
export type MyersBriggs = z.infer<typeof myersBriggsSchema>;
export type CliftonStrengths = z.infer<typeof cliftonSchema>;
export type OnetInterests = z.infer<typeof onetInterestsSchema>;
export type Resonance = (typeof RESONANCE)[number];
export type WorkplaceAnswer = (typeof WORKPLACE_ANSWERS)[number];
export type PracticalField = (typeof PRACTICAL_FIELDS)[number];

export function emptyState(contentVersion: string, now: string): AppState {
  return stateSchema.parse({ app: APP_ID, schemaVersion: SCHEMA_VERSION, contentVersion, revision: 0, updatedAt: now });
}
