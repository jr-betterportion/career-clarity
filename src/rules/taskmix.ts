// O*NET job facts, dislike-to-task-mix matching and "worth a look". Pure.
// Every number produced here is a published figure about an occupation. Nothing here returns a number about the person.
import { joinList } from './text';
import { catalog, type ContentIndex, type Dislike, type DislikeOnet, type Role } from '../content';
import { matchKind, shareSide, topShare } from '../content/onetMath';
import { bestVariantPerRole, explainStory, rankStories, type EngineInput } from './engine';

export interface JobFact {
  elementId: string;
  elementName: string;
  /** Published share of respondents, summed over the top categories and rounded. A fact about the job. */
  share: number;
  /** "72% of workers surveyed reported sitting more than half the time." */
  text: string;
  /** Respondents for this element. */
  n: number;
  /** O*NET data date for this element, as published (MM/YYYY). */
  date: string;
  /** Ticked dislikes that concern this element. Facts with any of these come first. */
  relatedDislikeIds: string[];
}

export interface JobFacts {
  roleId: string;
  /** O*NET-SOC code. */
  code: string;
  occupationTitle: string;
  databaseVersion: string;
  /** "workers surveyed" or "occupational experts surveyed". */
  respondents: string;
  facts: JobFact[];
  /** The occupation's most important generalized work activities (published importance, 1-5), unsuppressed only. */
  topActivities: { elementId: string; name: string; importance: number }[];
  /** "Source: O*NET 31.0, 29-1141.00 Registered Nurses." */
  sourceLine: string;
  /** Set when the role maps to a broader or related occupation: names the occupation the figures describe. */
  broaderMappingLine: string | null;
  mappingNote: string;
  /** One plain sentence on the small samples and the data dates. Null when there are no facts. */
  sampleNote: string | null;
  attribution: string;
  licenseUrl: string;
}

/** Work Context elements shown as job facts when no dislike in the content already words them. */
const EXTRA_FACTS: Pick<DislikeOnet, 'elementId' | 'topCategories' | 'factPhrase'>[] = [
  { elementId: '4.C.1.b.1.e', topCategories: 2, factPhrase: '{share}% of {respondents} reported that working with a team is very or extremely important in the job' },
  { elementId: '4.C.3.a.4', topCategories: 1, factPhrase: '{share}% of {respondents} reported having a lot of freedom to make decisions' },
  { elementId: '4.C.1.a.2.h', topCategories: 1, factPhrase: '{share}% of {respondents} reported using email every day' },
  { elementId: '4.C.2.a.1.c', topCategories: 2, factPhrase: '{share}% of {respondents} reported working outdoors in all weather at least once a week' },
];

export function respondentsWording(domainSource: string | undefined): string {
  return domainSource === 'Occupational Expert' ? 'occupational experts surveyed' : 'workers surveyed';
}

function factSentence(phrase: string, share: number, respondents: string): string {
  return `${phrase.replace('{share}', String(share)).replace('{respondents}', respondents)}.`;
}

const TOP_ACTIVITY_COUNT = 5;

/** O*NET dates its figures "08/2020"; shown as "August 2020". */
const monthYear = (date: string) => {
  const [month, year] = date.split('/').map(Number);
  return month && year ? new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : date;
};

/**
 * Facts about the occupation behind a role. Suppressed or missing figures are left out, never estimated.
 * `tickedDislikeIds` only changes the order (related facts first).
 */
export function jobFacts(roleId: string, tickedDislikeIds: readonly string[] = [], index: ContentIndex = catalog): JobFacts | null {
  const role = index.role(roleId);
  const occupation = role && index.onetForRole(roleId);
  if (!role || !occupation) return null;
  const { source, elements } = index.content.onet;
  const respondents = respondentsWording(occupation.domainSource);

  const templates = new Map<string, Pick<DislikeOnet, 'elementId' | 'topCategories' | 'factPhrase'>>();
  for (const dislike of index.content.dislikes) if (dislike.onet && !templates.has(dislike.onet.elementId)) templates.set(dislike.onet.elementId, dislike.onet);
  for (const extra of EXTRA_FACTS) if (!templates.has(extra.elementId)) templates.set(extra.elementId, extra);

  const ticked = new Set(tickedDislikeIds);
  const facts: JobFact[] = [...templates.values()].flatMap((template) => {
    const share = topShare(occupation, template.elementId, template.topCategories);
    if (share === null) return [];
    const entry = occupation.workContext[template.elementId]!;
    return [
      {
        elementId: template.elementId,
        elementName: elements[template.elementId]?.name ?? template.elementId,
        share,
        text: factSentence(template.factPhrase, share, respondents),
        n: entry.n,
        date: entry.date,
        relatedDislikeIds: index.content.dislikes.filter((d) => d.onet?.elementId === template.elementId && ticked.has(d.id)).map((d) => d.id),
      },
    ];
  });
  facts.sort((a, b) => Number(b.relatedDislikeIds.length > 0) - Number(a.relatedDislikeIds.length > 0));

  const counts = facts.map((f) => f.n);
  const dates = [...new Set(facts.map((f) => f.date))];
  const range = counts.length ? (Math.min(...counts) === Math.max(...counts) ? `${counts[0]}` : `${Math.min(...counts)} to ${Math.max(...counts)}`) : '';
  return {
    roleId,
    code: role.occupationCode,
    occupationTitle: occupation.title,
    databaseVersion: source.databaseVersion,
    respondents,
    facts,
    topActivities: occupation.workActivities
      .filter((a) => !a.suppress)
      .slice()
      .sort((a, b) => b.importance - a.importance)
      .slice(0, TOP_ACTIVITY_COUNT)
      .map((a) => ({ elementId: a.elementId, name: a.name, importance: a.importance })),
    sourceLine: `Source: O*NET ${source.databaseVersion}, ${role.occupationCode} ${occupation.title}.`,
    broaderMappingLine: role.mappingKind === 'occupation' ? null : `Figures are for ${occupation.title}, the closest O*NET occupation; this role can differ.`,
    mappingNote: role.mappingNote,
    sampleNote: facts.length ? `These figures come from a small survey: ${range} ${respondents.replace(' surveyed', '')} per question, data from ${joinList(dates.map(monthYear))}.` : null,
    attribution: source.attribution,
    licenseUrl: source.licenseUrl,
  };
}

export interface DislikeMatch {
  kind: 'heads_up' | 'eases';
  dislikeId: string;
  roleId: string;
  /** Published share for the occupation. */
  share: number;
  /** Chip wording: `lessPhrase` at the low end, `morePhrase` at the high end. */
  phrase: string;
  /** "Heads-up: daily phone time" / "Less phone time". */
  chip: string;
  /** What the person said. Always its own sentence, never joined to the figure. */
  said: string;
  /** The job fact, a separate sentence about the workers surveyed. */
  fact: string;
  /** `said` and `fact` joined with a space, for plain-text uses. */
  text: string;
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/**
 * One ticked dislike against one role. Null means the app says nothing: the figure is in the middle,
 * missing or suppressed, the dislike has no O*NET element, or the role is listed in `noTaskMixMatching`.
 */
export function matchDislike(dislike: Dislike, role: Role, index: ContentIndex = catalog): DislikeMatch | null {
  if (!dislike.onet || index.content.noTaskMixMatching.includes(role.id)) return null;
  const occupation = index.content.onet.occupations[role.occupationCode];
  const share = topShare(occupation, dislike.onet.elementId, dislike.onet.topCategories);
  if (share === null) return null;
  const side = shareSide(share, dislike.onet);
  const kind = matchKind(side, dislike.onet.direction);
  if (kind === 'none') return null;
  const phrase = side === 'low' ? dislike.onet.lessPhrase : dislike.onet.morePhrase;
  const said = `You ticked "${dislike.label}" as something that drained you.`;
  const fact = factSentence(dislike.onet.factPhrase, share, respondentsWording(occupation?.domainSource));
  return {
    kind,
    dislikeId: dislike.id,
    roleId: role.id,
    share,
    phrase,
    chip: kind === 'heads_up' ? `Heads-up: ${phrase}` : capitalize(phrase),
    said,
    fact,
    text: `${said} ${fact}`,
  };
}

/** Heads-ups and eases reasons for one role from the ticked dislikes. Never hides or reorders anything by itself. */
export function roleTaskMixNotes(roleId: string, tickedDislikeIds: readonly string[], index: ContentIndex = catalog): { headsUps: DislikeMatch[]; eases: DislikeMatch[] } {
  const role = index.role(roleId);
  const matches = role
    ? [...new Set(tickedDislikeIds)].flatMap((id) => {
        const dislike = index.dislike(id);
        return (dislike && matchDislike(dislike, role, index)) ?? [];
      })
    : [];
  return { headsUps: matches.filter((m) => m.kind === 'heads_up'), eases: matches.filter((m) => m.kind === 'eases') };
}

export interface WorthALookItem {
  roleId: string;
  /** The role's best story variant under the engine. */
  storyId: string;
  /** Plain reasons: what the person said Yes to (with its signal id) and what a ticked dislike eases. */
  reasons: ({ kind: 'reaction'; text: string; signalId: string; featureId: string } | { kind: 'eases'; text: string; chip: string; dislikeId: string })[];
  /** Shown with the role. A heads-up never removes a role. */
  headsUps: DislikeMatch[];
  /** A current No or open question about this example, if any. */
  tension: string | null;
}

export interface WorthALook {
  /** At most five. */
  items: WorthALookItem[];
  /** True when nothing qualifies: say there is not enough to go on yet and offer varied exploration. */
  notEnoughYet: boolean;
}

export const WORTH_A_LOOK_MAX = 5;

export interface WorthALookInput extends EngineInput {
  dislikes?: { ticked: readonly string[] };
}

/**
 * BUILD_PLAN "Behavior added by revision 4" item 3. A role qualifies when its best variant has positive
 * compatibility, or when it has at least one eases reason and no variant of it has negative compatibility
 * (a role the person said No to is never suggested because of a dislike alone; PRODUCT_RULES section 5).
 * Order: positive compatibility first in the engine's order, then eases minus heads-ups, then broadening
 * role order. The sort keys stay internal.
 */
export function worthALook(input: WorthALookInput, index: ContentIndex = catalog): WorthALook {
  const ticked = input.dislikes?.ticked ?? [];
  const all = rankStories(input, index);
  const rejectedRoles = new Set(all.filter((r) => (r.evaluation.compatibility ?? 0) < 0).map((r) => r.story.roleId));
  const candidates = bestVariantPerRole(all).map((ranked) => ({
    ranked,
    notes: roleTaskMixNotes(ranked.story.roleId, ticked, index),
  }));
  const qualifying = candidates.filter((c) => c.ranked.supported || (c.notes.eases.length > 0 && !rejectedRoles.has(c.ranked.story.roleId)));
  const net = (c: (typeof candidates)[number]) => c.notes.eases.length - c.notes.headsUps.length;
  // `candidates` is already in engine order, so supported roles keep it; the stable sort only arranges the rest.
  qualifying.sort((a, b) => {
    if (a.ranked.supported || b.ranked.supported) return Number(b.ranked.supported) - Number(a.ranked.supported);
    return net(b) - net(a) || index.roleRank(a.ranked.story.roleId) - index.roleRank(b.ranked.story.roleId);
  });

  const items = qualifying.slice(0, WORTH_A_LOOK_MAX).map(({ ranked, notes }): WorthALookItem => {
    const explanation = explainStory(ranked.story, input, index);
    return {
      roleId: ranked.story.roleId,
      storyId: ranked.story.id,
      reasons: [
        ...(ranked.supported ? explanation.positives.map((r) => ({ kind: 'reaction' as const, text: r.text, signalId: r.signalId, featureId: r.featureId })) : []),
        ...notes.eases.map((m) => ({ kind: 'eases' as const, text: m.text, chip: m.chip, dislikeId: m.dislikeId })),
      ],
      headsUps: notes.headsUps,
      tension: explanation.tension?.text ?? null,
    };
  });
  return { items, notEnoughYet: items.length === 0 };
}
