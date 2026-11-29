// Content validation shared by `npm run validate:content` and the unit tests.
// Takes raw parsed JSON so a deliberately broken copy can be checked the same way as the real files.
import { ZodError } from 'zod';
import { allFeatures, CONVERSATION_EXPERIMENT_ID, mergeContent, wordCount, type Content } from './merge';
import { matchKind, shareSide, topShare } from './onetMath';

export interface ContentReport {
  errors: string[];
  counts: Record<string, number>;
}

const isHttpUrl = (value: string) => {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
const isBlsUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === 'bls.gov' || url.hostname.endsWith('.bls.gov'));
  } catch {
    return false;
  }
};
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

/** Stories about medical, trade, repair, safety, emergency, crisis or money work. Each must keep its "not guidance" line. */
const NEEDS_NOTICE = [
  'bookkeeping_a',
  'electrical_apprentice_a',
  'electrical_apprentice_b',
  'chemical_technician_a',
  'physical_therapist_assistant_a',
  'physical_therapist_assistant_b',
  'shipping_inventory_clerk_a',
  'registered_nurse_a',
  'registered_nurse_b',
  'social_worker_a',
  'plumber_a',
  'plumber_b',
  'industrial_machinery_mechanic_a',
  'industrial_machinery_mechanic_b',
  'dental_hygienist_a',
  'dental_hygienist_b',
  'paramedic_a',
  'paramedic_b',
  'firefighter_a',
  'firefighter_b',
  'physician_assistant_a',
  'physician_assistant_b',
];

export function checkContent(seedRaw: unknown, rev4Raw: unknown, onetRaw: unknown, outlookRaw: unknown): ContentReport {
  let content: Content;
  try {
    content = mergeContent(seedRaw, rev4Raw, onetRaw, outlookRaw);
  } catch (error) {
    if (!(error instanceof ZodError)) throw error;
    return {
      errors: error.issues.map((issue) => `shape: ${issue.path.join('.') || '(root)'}: ${issue.message}`),
      counts: {},
    };
  }
  return { errors: [...content.overrideProblems, ...checkMerged(content, seedRaw)], counts: countContent(content) };
}

export function countContent(content: Content): Record<string, number> {
  return {
    roles: content.roles.length,
    stories: content.stories.length,
    roleTasters: content.experiments.filter((e) => e.kind !== 'conversation_plan').length,
    conversationPlanners: content.experiments.filter((e) => e.kind === 'conversation_plan').length,
    activityFeatures: content.activityFeatures.length,
    contextFeatures: content.contextDimensions.flatMap((d) => d.features).length,
    sources: content.sources.length,
    workplaceThemes: content.workplaceThemes.length,
    peopleMoments: content.peopleMoments.length,
    scenarios: content.scenarios.length,
    dislikes: content.dislikes.length,
    dislikesWithOnet: content.dislikes.filter((d) => d.onet).length,
    onetOccupations: Object.keys(content.onet.occupations).length,
    onetElements: Object.keys(content.onet.elements).length,
    outlookOccupations: Object.keys(content.outlook.occupations).length,
  };
}

function checkMerged(c: Content, seedRaw: unknown): string[] {
  const errors: string[] = [];
  const fail = (message: string) => errors.push(message);

  const unique = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) fail(`${kind}: duplicate id "${id}"`);
      seen.add(id);
    }
    return seen;
  };

  const features = allFeatures(c);
  const featureIds = unique('feature', features.map((f) => f.id));
  const activityIds = new Set(c.activityFeatures.map((f) => f.id));
  const dimensionOf = new Map(features.filter((f) => f.dimensionId).map((f) => [f.id, f.dimensionId!]));
  const roleIds = unique('role', c.roles.map((r) => r.id));
  const storyIds = unique('story', c.stories.map((s) => s.id));
  const sourceIds = unique('source', c.sources.map((s) => s.id));
  const experimentIds = unique('experiment', c.experiments.map((e) => e.id));
  const themeIds = unique('workplace theme', c.workplaceThemes.map((t) => t.id));
  unique('people moment', c.peopleMoments.map((m) => m.id));
  unique('scenario', c.scenarios.map((s) => s.id));
  unique('dislike', c.dislikes.map((d) => d.id));
  unique('story activity', c.stories.flatMap((s) => s.activities.map((a) => a.id)));
  unique('reaction target (people moments and scenarios share one id space)', [
    ...c.peopleMoments.map((m) => m.id),
    ...c.scenarios.map((s) => s.id),
  ]);
  void featureIds;

  // Limits and attribution
  if (c.limits.minStoryWords > c.limits.maxStoryWords) fail('limits: minStoryWords is greater than maxStoryWords');
  for (const key of ['sourceUrl', 'licenseUrl', 'exceptionsUrl'] as const) {
    if (!isHttpUrl(c.attribution[key])) fail(`attribution.${key}: not a URL`);
  }

  // Broadening order
  unique('broadeningRoleOrder', c.broadeningRoleOrder);
  for (const id of c.broadeningRoleOrder) if (!roleIds.has(id)) fail(`broadeningRoleOrder: unknown role "${id}"`);
  for (const id of roleIds) if (!c.broadeningRoleOrder.includes(id)) fail(`broadeningRoleOrder: role "${id}" is missing`);
  const seedFirst = (seedRaw as { broadeningRoleOrder?: string[] }).broadeningRoleOrder?.[0];
  if (c.broadeningRoleOrder[0] !== seedFirst) {
    fail(`broadeningRoleOrder: first role must stay "${seedFirst}" (the first-visit story), found "${c.broadeningRoleOrder[0]}"`);
  }

  // Sources
  const usedSources = new Set<string>();
  for (const s of c.sources) {
    if (!isHttpUrl(s.url)) fail(`source ${s.id}: url is not a URL`);
    if (!isHttpUrl(s.licenseUrl)) fail(`source ${s.id}: licenseUrl is not a URL`);
    if (!isDate(s.checkedAt)) fail(`source ${s.id}: checkedAt is not a YYYY-MM-DD date`);
  }

  // Experiments
  for (const e of c.experiments) {
    for (const r of e.roleIds) if (!roleIds.has(r)) fail(`experiment ${e.id}: unknown role "${r}"`);
    if (e.kind !== 'conversation_plan') {
      if (!e.materials || Object.keys(e.materials).length === 0) fail(`experiment ${e.id}: taster has no materials`);
      if (e.questions.length !== 2) fail(`experiment ${e.id}: taster needs exactly two questions, has ${e.questions.length}`);
    }
  }
  const conversation = c.experiments.find((e) => e.id === CONVERSATION_EXPERIMENT_ID);
  if (!conversation || conversation.kind !== 'conversation_plan') fail(`experiment ${CONVERSATION_EXPERIMENT_ID}: shared conversation planner is missing`);

  // Roles
  for (const role of c.roles) {
    const where = `role ${role.id}`;
    for (const s of role.sourceIds) {
      if (!sourceIds.has(s)) fail(`${where}: unknown source "${s}"`);
      usedSources.add(s);
    }
    const occupation = c.onet.occupations[role.occupationCode];
    if (!/^\d{2}-\d{4}\.\d{2}$/.test(role.occupationCode)) fail(`${where}: occupationCode "${role.occupationCode}" is not an O*NET-SOC code`);
    if (!occupation) fail(`${where}: O*NET code ${role.occupationCode} is not in the O*NET extract`);
    else if (occupation.title !== role.occupationTitle) {
      fail(`${where}: occupationTitle "${role.occupationTitle}" differs from the extract's "${occupation.title}"`);
    }
    const stories = c.stories.filter((s) => s.roleId === role.id);
    for (const s of role.storyIds) if (!storyIds.has(s)) fail(`${where}: unknown story "${s}"`);
    for (const s of stories) if (!role.storyIds.includes(s.id)) fail(`${where}: story "${s.id}" names this role but is not in its storyIds`);
    if (stories.length < 2) fail(`${where}: needs two stories, has ${stories.length}`);
    const settings = new Set(stories.map((s) => s.setting.trim().toLowerCase()));
    if (settings.size < 2) fail(`${where}: needs two distinct settings`);
    for (const e of role.experimentIds) {
      if (!experimentIds.has(e)) fail(`${where}: unknown experiment "${e}"`);
      else if (!c.experiments.find((x) => x.id === e)!.roleIds.includes(role.id)) fail(`${where}: experiment "${e}" does not list this role`);
    }
    const tasters = c.experiments.filter((e) => e.kind !== 'conversation_plan' && e.roleIds.includes(role.id));
    if (tasters.length !== 1) fail(`${where}: needs exactly one role taster, has ${tasters.length}`);
    for (const t of tasters) if (!role.experimentIds.includes(t.id)) fail(`${where}: taster "${t.id}" is not in its experimentIds`);
    if (conversation && !conversation.roleIds.includes(role.id)) fail(`${where}: the conversation planner does not list this role`);
    if (!role.experimentIds.includes(CONVERSATION_EXPERIMENT_ID)) fail(`${where}: experimentIds lacks the conversation planner`);
  }

  // Stories
  const usedActivities = new Set<string>();
  const usedDiscovery = new Set<string>();
  for (const story of c.stories) {
    const where = `story ${story.id}`;
    const role = c.roles.find((r) => r.id === story.roleId);
    if (!role) fail(`${where}: unknown role "${story.roleId}"`);
    else if (!role.storyIds.includes(story.id)) fail(`${where}: not listed in role ${role.id}`);
    for (const s of story.sourceIds) {
      if (!sourceIds.has(s)) fail(`${where}: unknown source "${s}"`);
      usedSources.add(s);
    }
    const words = wordCount(story.narrative);
    if (words < c.limits.minStoryWords || words > c.limits.maxStoryWords) {
      fail(`${where}: narrative has ${words} words; limits are ${c.limits.minStoryWords}-${c.limits.maxStoryWords}`);
    }
    if (NEEDS_NOTICE.includes(story.id) && !story.notice) fail(`${where}: needs its "not guidance" line in storyNotices`);
    if (story.humanReviewStatus !== 'not_reviewed') fail(`${where}: humanReviewStatus must stay "not_reviewed" until a person reviews it`);
    if (!/illustrative/i.test(story.provenanceLabel)) fail(`${where}: provenanceLabel does not say the story is illustrative`);
    const storyActivityFeatures = new Set(story.activities.map((a) => a.featureId));
    for (const a of story.activities) {
      if (!activityIds.has(a.featureId)) fail(`${where}: activity ${a.id} uses unknown activity feature "${a.featureId}"`);
      usedActivities.add(a.featureId);
    }
    for (const f of story.discoveryActivityFeatureIds) {
      if (!activityIds.has(f)) fail(`${where}: discovery feature "${f}" is not an activity feature`);
      else if (!storyActivityFeatures.has(f)) fail(`${where}: discovery feature "${f}" is not one of the story's activities`);
      usedDiscovery.add(f);
    }
    const dimensions = new Set<string>();
    for (const f of story.contextFeatureIds) {
      const dimension = dimensionOf.get(f);
      if (!dimension) fail(`${where}: context feature "${f}" is not a context feature`);
      else if (dimensions.has(dimension)) fail(`${where}: more than one feature from context dimension "${dimension}"`);
      else dimensions.add(dimension);
    }
    for (const e of story.experimentIds) {
      if (!experimentIds.has(e)) fail(`${where}: unknown experiment "${e}"`);
      else if (role && !role.experimentIds.includes(e)) fail(`${where}: experiment "${e}" is not one of role ${role.id}'s experiments`);
    }
  }
  for (const s of c.sources) if (!usedSources.has(s.id)) fail(`source ${s.id}: not used by any role or story`);
  for (const f of c.activityFeatures) {
    if (!usedActivities.has(f.id)) fail(`activity feature ${f.id}: not used by any story activity`);
    if (!usedDiscovery.has(f.id)) fail(`activity feature ${f.id}: never a discovery activity`);
  }

  // Revision 4: people moments, scenarios, themes
  const usedThemes = new Set<string>();
  for (const story of c.stories) {
    const moments = c.peopleMoments.filter((m) => m.storyId === story.id);
    if (moments.length !== 1) fail(`story ${story.id}: needs exactly one people moment, has ${moments.length}`);
  }
  for (const m of c.peopleMoments) {
    if (!storyIds.has(m.storyId)) fail(`people moment ${m.id}: unknown story "${m.storyId}"`);
    if (!themeIds.has(m.themeId)) fail(`people moment ${m.id}: unknown theme "${m.themeId}"`);
    usedThemes.add(m.themeId);
  }
  for (const s of c.scenarios) {
    if (!themeIds.has(s.themeId)) fail(`scenario ${s.id}: unknown theme "${s.themeId}"`);
    usedThemes.add(s.themeId);
  }
  for (const t of c.workplaceThemes) if (!usedThemes.has(t.id)) fail(`workplace theme ${t.id}: not used by any people moment or scenario`);

  // O*NET extract consistency
  for (const [code, occupation] of Object.entries(c.onet.occupations)) {
    for (const [elementId, entry] of Object.entries(occupation.workContext)) {
      const element = c.onet.elements[elementId];
      if (!element) fail(`onet ${code}: element ${elementId} is not in elements`);
      else if (element.categories.length !== entry.shares.length) fail(`onet ${code}: element ${elementId} has ${entry.shares.length} shares for ${element.categories.length} categories`);
    }
  }
  if (!isHttpUrl(c.onet.source.licenseUrl)) fail('onet source: licenseUrl is not a URL');

  // BLS outlook: every role resolves to one occupation whose code matches its O*NET-SOC code; sources are bls.gov
  const { outlook } = c;
  if (!isBlsUrl(outlook.source.url)) fail('outlook source: url is not a bls.gov URL');
  for (const key of ['releasedAt', 'accessedAt'] as const) {
    if (!isDate(outlook.source[key])) fail(`outlook source: ${key} is not a YYYY-MM-DD date`);
  }
  for (const role of c.roles) {
    const soc = outlook.roleToSoc[role.id];
    if (!soc) fail(`outlook: role ${role.id} has no roleToSoc entry`);
    else if (!outlook.occupations[soc]) fail(`outlook: role ${role.id} points at ${soc}, which is not in occupations`);
    else if (`${soc}.00` !== role.occupationCode) fail(`outlook: role ${role.id} points at ${soc}, which is not its O*NET-SOC code ${role.occupationCode}`);
  }
  for (const id of Object.keys(outlook.roleToSoc)) if (!roleIds.has(id)) fail(`outlook: roleToSoc names unknown role "${id}"`);
  const usedSocs = new Set(Object.values(outlook.roleToSoc));
  for (const [soc, occupation] of Object.entries(outlook.occupations)) {
    if (!/^\d{2}-\d{4}$/.test(soc)) fail(`outlook ${soc}: not a 6-digit SOC code`);
    if (!usedSocs.has(soc)) fail(`outlook ${soc}: not used by any role`);
    if (!isBlsUrl(occupation.sourceUrl)) fail(`outlook ${soc}: sourceUrl is not a bls.gov URL`);
  }

  // Revision 4: dislikes
  for (const id of c.noTaskMixMatching) if (!roleIds.has(id)) fail(`noTaskMixMatching: unknown role "${id}"`);
  for (const d of c.dislikes) {
    const where = `dislike ${d.id}`;
    if (d.group === 'people') {
      if (!d.themeId) fail(`${where}: a people dislike needs a themeId`);
      if (d.onet) fail(`${where}: a people dislike must not carry onet`);
    } else if (d.themeId) fail(`${where}: only people dislikes carry a themeId`);
    if (d.themeId && !themeIds.has(d.themeId)) fail(`${where}: unknown theme "${d.themeId}"`);
    if (!d.onet) continue;
    const element = c.onet.elements[d.onet.elementId];
    if (!element) {
      fail(`${where}: O*NET element ${d.onet.elementId} is not in the extract`);
      continue;
    }
    if (d.onet.topCategories >= element.categories.length) fail(`${where}: topCategories ${d.onet.topCategories} leaves no lower category in ${d.onet.elementId}`);
    if (d.onet.lowShare >= d.onet.highShare) fail(`${where}: lowShare must be below highShare`);
    for (const token of ['{share}', '{respondents}']) {
      if (!d.onet.factPhrase.includes(token)) fail(`${where}: factPhrase lacks ${token}`);
    }
    const kinds = c.roles
      .filter((role) => !c.noTaskMixMatching.includes(role.id))
      .map((role) => topShare(c.onet.occupations[role.occupationCode], d.onet!.elementId, d.onet!.topCategories))
      .filter((share): share is number => share !== null)
      .map((share) => matchKind(shareSide(share, d.onet!), d.onet!.direction));
    if (!kinds.includes('heads_up')) fail(`${where}: no role gets a heads-up from unsuppressed data`);
    if (!kinds.includes('eases')) fail(`${where}: no role gets an eases reason from unsuppressed data`);
  }

  return errors;
}
