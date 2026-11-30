import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkContent } from './checks';
import { catalog, content, candidateFeatureIds } from './index';

const load = (name: string) => JSON.parse(readFileSync(new URL(`../../data/${name}`, import.meta.url), 'utf8'));
const files = () => ({ seed: load('seed_content.json'), rev4: load('rev4_content.json'), onet: load('onet_task_mix.json'), outlook: load('bls_outlook.json') });
const errorsAfter = (mutate: (f: ReturnType<typeof files>) => void) => {
  const f = files();
  mutate(f);
  return checkContent(f.seed, f.rev4, f.onet, f.outlook).errors;
};

describe('content validation (C01, C02, C04, C05, R04, R08)', () => {
  it('passes on the real data files and reports counts from the data', () => {
    const f = files();
    const report = checkContent(f.seed, f.rev4, f.onet, f.outlook);
    expect(report.errors).toEqual([]);
    expect(report.counts).toMatchObject({
      roles: f.seed.roles.length + f.rev4.roles.length,
      stories: f.seed.stories.length + f.rev4.stories.length,
      roleTasters: 24,
      conversationPlanners: 1,
      peopleMoments: 48,
      outlookOccupations: 24,
    });
  });

  const broken: [string, (f: ReturnType<typeof files>) => void, RegExp][] = [
    ['a missing required field', (f) => delete f.seed.stories[0].hardPart, /shape: stories\.0\.hardPart/],
    ['a duplicate story id', (f) => (f.rev4.stories[1].id = f.rev4.stories[0].id), /duplicate id/],
    ['a story pointing at an unknown role', (f) => (f.seed.stories[2].roleId = 'nobody'), /unknown role "nobody"/],
    ['a role whose two settings are the same', (f) => (f.seed.stories[1].setting = f.seed.stories[0].setting), /two distinct settings/],
    ['a narrative under the word limit', (f) => (f.seed.stories[0].narrative = 'Too short.'), /narrative has 2 words/],
    ['two features from one context dimension', (f) => f.seed.stories[0].contextFeatureIds.push('planned_pace'), /more than one feature from context dimension "pace"/],
    ['an activity feature used as a context feature', (f) => (f.seed.stories[0].contextFeatureIds = ['investigate']), /is not a context feature/],
    ['a malformed source URL', (f) => (f.seed.sources[0].url = 'onetonline'), /url is not a URL/],
    ['a malformed source date', (f) => (f.rev4.sources[0].checkedAt = 'yesterday'), /checkedAt is not a YYYY-MM-DD date/],
    ['an activity feature no story uses', (f) => f.seed.activityFeatures.push({ id: 'juggle', label: 'Juggling', prompt: 'Would you juggle?' }), /activity feature juggle: not used/],
    ['a role without a taster', (f) => (f.rev4.experiments = f.rev4.experiments.slice(1)), /needs exactly one role taster, has 0|unknown experiment/],
    ['a story marked as reviewed', (f) => (f.seed.stories[0].humanReviewStatus = 'approved'), /humanReviewStatus must stay/],
    ['a label that drops the illustrative wording', (f) => (f.seed.stories[0].provenanceLabel = 'Employee interview'), /does not say the story is illustrative/],
    ['a story without a people moment', (f) => f.rev4.peopleMoments.pop(), /needs exactly one people moment, has 0/],
    ['a people moment with an unknown theme', (f) => (f.rev4.peopleMoments[0].themeId = 'gossip'), /unknown theme "gossip"/],
    ['a theme nobody uses', (f) => f.rev4.workplaceThemes.push({ id: 'unused', label: 'Unused', interviewQuestion: 'Why?' }), /workplace theme unused: not used/],
    ['a dislike with an element missing from the extract', (f) => (f.rev4.dislikes[0].onet.elementId = '9.Z.9'), /O\*NET element 9\.Z\.9 is not in the extract/],
    ['a role whose O*NET code is missing from the extract', (f) => delete f.onet.occupations['29-1141.00'], /O\*NET code 29-1141\.00 is not in the O\*NET extract/],
    ['a factPhrase without {respondents}', (f) => (f.rev4.dislikes[0].onet.factPhrase = '{share}% of workers surveyed phone daily'), /factPhrase lacks \{respondents\}/],
    ['a factPhrase without {share}', (f) => (f.rev4.dislikes[0].onet.factPhrase = 'Most {respondents} phone daily'), /factPhrase lacks \{share\}/],
    ['a dislike threshold no role reaches', (f) => (f.rev4.dislikes[0].onet.highShare = 100.5), /shape|no role gets a heads-up/],
    ['a dislike that can never ease', (f) => (f.rev4.dislikes[0].onet.lowShare = 0), /no role gets an eases reason|no role gets a heads-up/],
    ['a people dislike without a theme', (f) => delete f.rev4.dislikes.find((d: { group: string }) => d.group === 'people').themeId, /a people dislike needs a themeId/],
    ['an unknown role in noTaskMixMatching', (f) => f.rev4.noTaskMixMatching.push('wizard'), /noTaskMixMatching: unknown role "wizard"/],
    ['a role with no outlook entry', (f) => delete f.outlook.roleToSoc.plumber, /outlook: role plumber has no roleToSoc entry/],
    ['an outlook entry that does not resolve', (f) => (f.outlook.roleToSoc.plumber = '99-9999'), /outlook: role plumber points at 99-9999, which is not in occupations/],
    ['an outlook entry for a different occupation', (f) => (f.outlook.roleToSoc.plumber = '33-2011'), /which is not its O\*NET-SOC code 47-2152\.00/],
    ['an outlook figure that is not a number', (f) => (f.outlook.occupations['47-2152'].changePercent = '6.8'), /shape: occupations\.47-2152\.changePercent/],
    ['an outlook source that is not bls.gov', (f) => (f.outlook.occupations['47-2152'].sourceUrl = 'https://example.com/bls.gov'), /outlook 47-2152: sourceUrl is not a bls\.gov URL/],
    ['an outlook exposure label BLS does not use', (f) => (f.outlook.occupations['47-2152'].aiExposure = 'Safe'), /shape: occupations\.47-2152\.aiExposure/],
    ['a broadening order that drops a role', (f) => f.rev4.broadeningRoleOrder.pop(), /broadeningRoleOrder: role ".*" is missing/],
    ['a broadening order with a different first role', (f) => f.rev4.broadeningRoleOrder.reverse(), /first role must stay "quality_engineer"/],
    ['an override for an unknown id', (f) => f.rev4.seedOverrides.push({ id: 'nobody', from: 'a', to: 'b' }), /seedOverrides: unknown id "nobody"/],
    ['an override whose text is no longer there', (f) => f.rev4.seedOverrides.push({ id: 'bookkeeping_a', from: 'no such words', to: 'b' }), /seedOverrides bookkeeping_a: text not found/],
    ['a medical story that lost its not-guidance line', (f) => delete f.rev4.storyNotices.registered_nurse_a, /story registered_nurse_a: needs its "not guidance" line/],
    ['a not-guidance line for an unknown story', (f) => (f.rev4.storyNotices.nobody = 'Not advice.'), /storyNotices: unknown story "nobody"/],
  ];
  it.each(broken)('fails on %s', (_name, mutate, expected) => {
    const errors = errorsAfter(mutate);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join('\n')).toMatch(expected);
  });
});

describe('merged content and accessors', () => {
  it('lays the wording corrections over the seed without touching the seed file or any id', () => {
    const { seed } = files();
    const raw = seed.stories.find((s: { id: string }) => s.id === 'shipping_inventory_clerk_b');
    const fixed = catalog.story('shipping_inventory_clerk_b')!;
    expect(raw.setting).toBe('Small dispatch operation');
    expect(fixed.setting).toBe('Small shipping department');
    expect(fixed.activities.map((a) => [a.id, a.featureId])).toEqual(raw.activities.map((a: { id: string; featureId: string }) => [a.id, a.featureId]));
  });

  it('merges revision 4 over the seed', () => {
    expect(content.roles).toHaveLength(24);
    expect(content.stories).toHaveLength(48);
    expect(content.contentVersion).toBe('2026-11-30.1');
    expect(content.broadeningRoleOrder).toHaveLength(24);
    expect(catalog.conversationPlanner().roleIds).toHaveLength(24);
    expect(new Set(catalog.conversationPlanner().roleIds)).toEqual(new Set(content.roles.map((r) => r.id)));
  });

  it('gives every role its own taster, the conversation planner and an O*NET occupation', () => {
    for (const role of content.roles) {
      const experiments = catalog.experimentsForRole(role.id);
      expect(experiments.map((e) => e.kind === 'conversation_plan')).toEqual([false, true]);
      expect(catalog.tasterForRole(role.id)!.roleIds).toEqual([role.id]);
      expect(catalog.onetForRole(role.id)?.title).toBe(role.occupationTitle);
      expect(`${catalog.outlookForRole(role.id)?.soc}.00`).toBe(role.occupationCode);
      expect(catalog.storiesForRole(role.id)).toHaveLength(2);
    }
  });

  it('resolves stories, features, people moments and the first-visit story', () => {
    expect(catalog.firstStory().id).toBe('quality_engineer_a');
    expect(catalog.peopleMomentForStory('k12_teacher_a')?.storyId).toBe('k12_teacher_a');
    expect(catalog.feature('investigate')).toMatchObject({ type: 'activity' });
    expect(catalog.feature('desk_setting')).toMatchObject({ type: 'context', dimensionId: 'setting' });
    expect(catalog.story('nope')).toBeUndefined();
    expect(catalog.roles().map((r) => r.id)).toEqual(content.broadeningRoleOrder);
    expect(candidateFeatureIds(catalog.story('quality_engineer_a')!)).toEqual(['investigate', 'reconcile', 'reactive_pace', 'active_setting', 'clear_procedures']);
  });
});
