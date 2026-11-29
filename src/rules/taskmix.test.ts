import { describe, expect, it } from 'vitest';
import { catalog, content, indexContent, type Content, type Dislike } from '../content';
import { evaluateStory, rankStories, selectBatch, type SignalLike } from './engine';
import { jobFacts, matchDislike, roleTaskMixNotes, worthALook } from './taskmix';

const sig = (id: string, featureId: string, answer: SignalLike['answer']): SignalLike => ({ id, featureId, answer, scope: 'global', reason: null, revision: 1 });
const role = (id: string) => catalog.role(id)!;
const dislike = (id: string) => catalog.dislike(id)!;
const nurse = content.onet.occupations['29-1141.00']!;

describe('job facts (R07)', () => {
  it('copies figures from the stored extract and words them as facts about the job', () => {
    const facts = jobFacts('registered_nurse')!;
    const sitting = facts.facts.find((f) => f.elementId === '4.C.2.d.1.a')!;
    const entry = nurse.workContext['4.C.2.d.1.a']!;
    expect(sitting.share).toBe(Math.round(entry.shares[3]! + entry.shares[4]!));
    expect(sitting.text).toBe(`${sitting.share}% of workers surveyed reported sitting more than half the time.`);
    expect(sitting).toMatchObject({ n: entry.n, date: entry.date });
    expect(facts.sourceLine).toBe('Source: O*NET 31.0, 29-1141.00 Registered Nurses.');
    expect(facts.broaderMappingLine).toBeNull();
    expect(facts.attribution).toContain('CC BY 4.0');
    expect(facts.attribution).toContain('modified');
    expect(facts.sampleNote).toMatch(/small survey: \d+ to \d+ workers per question, data from August 2021/);
    for (const fact of facts.facts) expect(fact.text).not.toMatch(/\byou\b|\byour\b/i);
  });

  it('says "occupational experts surveyed" where experts answered', () => {
    const facts = jobFacts('fundraiser')!;
    expect(facts.respondents).toBe('occupational experts surveyed');
    expect(facts.facts.every((f) => f.text.includes('of occupational experts surveyed reported'))).toBe(true);
    expect(jobFacts('k12_teacher')!.facts.every((f) => f.text.includes('of workers surveyed reported'))).toBe(true);
  });

  it('names the O*NET occupation when the mapping is broader than the role', () => {
    expect(jobFacts('k12_teacher')!.broaderMappingLine).toBe('Figures are for Secondary School Teachers, Except Special and Career/Technical Education, the closest O*NET occupation; this role can differ.');
    for (const r of content.roles) expect(jobFacts(r.id)!.broaderMappingLine === null).toBe(r.mappingKind === 'occupation');
  });

  it('never shows a suppressed figure or work activity', () => {
    for (const r of content.roles) {
      const occupation = catalog.onetForRole(r.id)!;
      const facts = jobFacts(r.id)!;
      for (const fact of facts.facts) expect(occupation.workContext[fact.elementId]!.suppress).toBe(false);
      for (const activity of facts.topActivities) expect(occupation.workActivities.find((a) => a.elementId === activity.elementId)!.suppress).toBe(false);
      const importances = facts.topActivities.map((a) => a.importance);
      expect(importances).toEqual([...importances].sort((a, b) => b - a));
    }
    // Electricians: most Work Context rows are flagged, so few facts remain
    const suppressed = Object.values(catalog.onetForRole('electrical_apprentice')!.workContext).filter((e) => e.suppress).length;
    expect(suppressed).toBeGreaterThan(0);
    expect(jobFacts('electrical_apprentice')!.facts.length).toBeLessThan(jobFacts('registered_nurse')!.facts.length);
  });

  it('puts facts tied to a ticked dislike first and changes no figure', () => {
    const plain = jobFacts('registered_nurse')!;
    const ordered = jobFacts('registered_nurse', ['deadlines'])!;
    expect(ordered.facts[0]).toMatchObject({ elementId: '4.C.3.d.1', relatedDislikeIds: ['deadlines'] });
    expect(new Set(ordered.facts.map((f) => f.text))).toEqual(new Set(plain.facts.map((f) => f.text)));
    expect(jobFacts('nobody')).toBeNull();
  });
});

describe('dislike matching (R02)', () => {
  it('heads-up at or over highShare, eases at or under lowShare, nothing in between', () => {
    const phone = dislike('phone_time');
    const headsUp = matchDislike(phone, role('customer_support'))!;
    expect(headsUp).toMatchObject({ kind: 'heads_up', share: 100, chip: 'Heads-up: daily phone calls' });
    expect(headsUp.said).toBe('You ticked "Cold calling or lots of phone time" as something that drained you.');
    expect(headsUp.fact).toBe('100% of workers surveyed reported having telephone conversations every day.');
    expect(matchDislike(phone, role('chemical_technician'))).toMatchObject({ kind: 'eases', chip: 'Fewer daily phone calls' });
    // every role in the middle band says nothing
    for (const r of content.roles) {
      const entry = catalog.onetForRole(r.id)!.workContext[phone.onet!.elementId];
      const match = matchDislike(phone, r);
      if (!entry || entry.suppress || content.noTaskMixMatching.includes(r.id)) expect(match).toBeNull();
      else {
        const share = Math.round(entry.shares.at(-1)!);
        expect(match?.kind ?? 'none').toBe(share >= phone.onet!.highShare ? 'heads_up' : share <= phone.onet!.lowShare ? 'eases' : 'none');
      }
    }
  });

  it('keeps what the person said and the job figure as two sentences', () => {
    for (const d of content.dislikes) {
      for (const r of content.roles) {
        const match = matchDislike(d, r);
        if (!match) continue;
        expect(match.said).not.toMatch(/\d/);
        expect(match.fact).toMatch(/^\d+% of (workers|occupational experts) surveyed reported .+\.$/);
        expect(match.text).toBe(`${match.said} ${match.fact}`);
      }
    }
  });

  it('`direction: low` flips which side is the heads-up but not the phrase (synthetic dislike: no shipped dislike uses it)', () => {
    expect(content.dislikes.filter((d) => d.onet?.direction === 'low')).toEqual([]);
    const sitting = dislike('sitting');
    // The same element and thresholds as "Sitting at a desk all day", read from the other end.
    const restless: Dislike = { id: 'synthetic_rarely_sitting', group: 'condition', label: 'Hardly ever getting to sit down', onet: { ...sitting.onet!, direction: 'low' } };
    const index = indexContent({ ...content, dislikes: [...content.dislikes, restless] });
    expect(matchDislike(sitting, role('graphic_designer'))).toMatchObject({ kind: 'heads_up', phrase: 'a lot of sitting' });
    expect(matchDislike(restless, role('graphic_designer'), index)).toMatchObject({ kind: 'eases', phrase: 'a lot of sitting', chip: 'A lot of sitting' });
    expect(matchDislike(sitting, role('k12_teacher'))).toMatchObject({ kind: 'eases', phrase: 'less sitting' });
    expect(matchDislike(restless, role('k12_teacher'), index)).toMatchObject({ kind: 'heads_up', phrase: 'less sitting', chip: 'Heads-up: less sitting' });
    expect(roleTaskMixNotes('k12_teacher', [restless.id, 'sitting'], index)).toMatchObject({ headsUps: [{ dislikeId: restless.id }], eases: [{ dislikeId: 'sitting' }] });
    // in the middle band it says nothing, whichever end it is read from
    const middle = content.roles.find((r) => matchDislike(sitting, r) === null && !content.noTaskMixMatching.includes(r.id) && catalog.onetForRole(r.id)!.workContext[sitting.onet!.elementId]?.suppress === false)!;
    expect(matchDislike(restless, middle, index)).toBeNull();
  });

  it('"Working alone most of the day" is only noted: constant contact is not a measure of working alone', () => {
    const alone = dislike('working_alone');
    expect(alone.onet).toBeUndefined();
    for (const r of content.roles) expect(matchDislike(alone, r)).toBeNull();
    // the reviewer's case: 95% of graphic designers surveyed report contact most of the time or constantly
    expect(roleTaskMixNotes('graphic_designer', ['working_alone'])).toEqual({ headsUps: [], eases: [] });
    expect(jobFacts('graphic_designer', ['working_alone'])!.facts.every((f) => f.relatedDislikeIds.length === 0)).toBe(true);
    expect(worthALook({ signals: [], priorities: [], dislikes: { ticked: ['working_alone'] } })).toEqual({ items: [], notEnoughYet: true });
  });

  it('suppressed or missing data, dislikes without an element, and unknown ids say nothing', () => {
    const sitting = dislike('sitting');
    const flagged: Content = structuredClone(content);
    flagged.onet.occupations['27-1024.00']!.workContext['4.C.2.d.1.a']!.suppress = true;
    const flaggedIndex = indexContent(flagged);
    expect(matchDislike(sitting, role('graphic_designer'))).toMatchObject({ kind: 'heads_up' });
    expect(matchDislike(sitting, role('graphic_designer'), flaggedIndex)).toBeNull();
    expect(jobFacts('graphic_designer', [], flaggedIndex)!.facts.some((f) => f.elementId === '4.C.2.d.1.a')).toBe(false);
    delete flagged.onet.occupations['27-1024.00']!.workContext['4.C.2.d.1.a'];
    expect(matchDislike(sitting, role('graphic_designer'), indexContent(flagged))).toBeNull();
    expect(matchDislike(dislike('paperwork'), role('bookkeeping'))).toBeNull();
    expect(matchDislike(dislike('micromanaged'), role('bookkeeping'))).toBeNull();
    expect(roleTaskMixNotes('bookkeeping', ['not_a_dislike', 'paperwork'])).toEqual({ headsUps: [], eases: [] });
  });

  it('roles in noTaskMixMatching keep their job facts but never get a heads-up or an eases reason', () => {
    expect(content.noTaskMixMatching).toContain('campus_minister');
    const everyDislike = content.dislikes.map((d) => d.id);
    expect(roleTaskMixNotes('campus_minister', everyDislike)).toEqual({ headsUps: [], eases: [] });
    expect(jobFacts('campus_minister')!.facts.length).toBeGreaterThan(0);
    expect(jobFacts('campus_minister')!.broaderMappingLine).toContain('Directors, Religious Activities and Education');
    // The figures themselves would otherwise have matched: the exclusion is doing the work.
    const open = indexContent({ ...content, noTaskMixMatching: [] });
    const notes = roleTaskMixNotes('campus_minister', everyDislike, open);
    expect(notes.headsUps.length + notes.eases.length).toBeGreaterThan(0);
    expect(worthALook({ signals: [], priorities: [], dislikes: { ticked: everyDislike } }).items.map((i) => i.roleId)).not.toContain('campus_minister');
    expect(worthALook({ signals: [sig('1', 'persuade', 'yes')], priorities: [], dislikes: { ticked: everyDislike } }).items.map((i) => i.roleId)).toContain('campus_minister');
  });
});

describe('worth a look (R03)', () => {
  const everyDislike = content.dislikes.map((d) => d.id);

  it('with nothing to go on, says so', () => {
    expect(worthALook({ signals: [], priorities: [] })).toEqual({ items: [], notEnoughYet: true });
    expect(worthALook({ signals: [sig('1', 'investigate', 'not_sure')], priorities: [], dislikes: { ticked: ['paperwork', 'micromanaged'] } })).toEqual({ items: [], notEnoughYet: true });
  });

  it('positive reactions come first in the engine order, each reason tied to a real signal', () => {
    const result = worthALook({ signals: [sig('s1', 'investigate', 'yes')], priorities: [] });
    expect(result.items.map((i) => i.storyId)).toEqual(['quality_engineer_a', 'electrical_apprentice_b', 'marketing_coordinator_b', 'chemical_technician_a', 'social_worker_b']);
    expect(result.items).toHaveLength(5);
    for (const item of result.items) expect(item.reasons).toEqual([expect.objectContaining({ kind: 'reaction', signalId: 's1', featureId: 'investigate' })]);
  });

  it('a role with no liked activity qualifies through an eases reason, after the liked ones', () => {
    // A Yes about one example only, so that one role is liked and the rest of the list has to come from eases reasons.
    const result = worthALook({ signals: [{ ...sig('s1', 'build_repair', 'yes'), scope: 'electrical_apprentice_a' }], priorities: [], dislikes: { ticked: ['sitting', 'phone_time'] } });
    expect(result.items[0]).toMatchObject({ roleId: 'electrical_apprentice' });
    expect(result.items[0]!.reasons.map((r) => r.kind)).toEqual(['reaction', 'eases']);
    // then eases minus heads-ups (2, 2, 2), then broadening role order
    expect(result.items.slice(1, 4).map((i) => i.roleId)).toEqual(['k12_teacher', 'chemical_technician', 'plumber']);
    expect(result.items.slice(1).every((i) => i.reasons.every((r) => r.kind === 'eases'))).toBe(true);
  });

  it('a role the person said No to is never suggested because of a dislike alone', () => {
    const ticked = ['phone_time', 'sitting'];
    const no = (id: string, featureId: string, scope: string): SignalLike => ({ id, featureId, answer: 'no', scope, reason: 'dislike_activity', revision: 1 });
    const roleIds = (signals: SignalLike[]) => worthALook({ signals, priorities: [], dislikes: { ticked } }).items.map((i) => i.roleId);
    expect(roleTaskMixNotes('chemical_technician', ticked).eases).toHaveLength(2);
    expect(roleIds([])).toContain('chemical_technician'); // through eases alone, with no answer about it

    // No to every activity of either example of the role: the whole role is out, not just that example
    for (const storyId of ['chemical_technician_a', 'chemical_technician_b']) {
      const rejected = catalog.story(storyId)!.activities.map((activity, i) => no(`n${i}`, activity.featureId, storyId));
      expect(evaluateStory(catalog.story(storyId)!, { signals: rejected, priorities: [] }).compatibility).toBe(-1);
      expect(roleIds(rejected), storyId).not.toContain('chemical_technician');
    }
    // a general No rules out, through eases alone, every role whose examples it makes negative
    const general = [no('g1', 'investigate', 'global'), no('g2', 'reconcile', 'global')];
    const negativeRoles = new Set(rankStories({ signals: general, priorities: [] }).filter((r) => (r.evaluation.compatibility ?? 0) < 0).map((r) => r.story.roleId));
    expect(negativeRoles.has('chemical_technician')).toBe(true);
    expect(roleIds(general).filter((id) => negativeRoles.has(id))).toEqual([]);

    // no answer, or a Yes and a No that balance, can still qualify through eases, with the No shown beside it
    const balanced: SignalLike[] = [{ id: 'y', featureId: 'investigate', answer: 'yes', scope: 'chemical_technician_a', reason: null, revision: 1 }, no('n', 'reconcile', 'chemical_technician_a')];
    expect(evaluateStory(catalog.story('chemical_technician_a')!, { signals: balanced, priorities: [] }).compatibility).toBe(0);
    const item = worthALook({ signals: balanced, priorities: [], dislikes: { ticked } }).items.find((i) => i.roleId === 'chemical_technician')!;
    expect(item.reasons.map((r) => r.kind)).toEqual(['eases', 'eases']);
    expect(item.tension).toBe('You said No to "Check sample records and test results" in this example.');
    // and a Yes that outweighs still qualifies on its own
    expect(roleIds([{ id: 'y', featureId: 'investigate', answer: 'yes', scope: 'chemical_technician_a', reason: null, revision: 1 }])).toContain('chemical_technician');
  });

  it('a heads-up stays visible on a suggested role and never removes it', () => {
    const liked = [sig('s1', 'support', 'yes'), sig('s2', 'explain', 'yes')];
    const without = worthALook({ signals: liked, priorities: [] });
    const withDislikes = worthALook({ signals: liked, priorities: [], dislikes: { ticked: ['phone_time', 'people_nonstop'] } });
    expect(withDislikes.items.map((i) => i.roleId)).toEqual(without.items.map((i) => i.roleId));
    const nurseItem = withDislikes.items.find((i) => i.roleId === 'registered_nurse')!;
    expect(nurseItem.headsUps.map((h) => h.dislikeId)).toEqual(['phone_time', 'people_nonstop']);
  });

  it('a dislike never changes compatibility, ranking, a batch, or which roles exist', () => {
    const signals = [sig('s1', 'support', 'yes'), sig('s2', 'reconcile', 'no'), sig('s3', 'desk_setting', 'yes')];
    const plain = { signals, priorities: ['support'] };
    const disliking = { ...plain, dislikes: { ticked: everyDislike, own: [{ id: 'o1', text: 'being ignored' }] } };
    expect(rankStories(disliking)).toEqual(rankStories(plain));
    expect(selectBatch(disliking)).toEqual(selectBatch(plain));
    for (const s of content.stories) expect(evaluateStory(s, disliking)).toEqual(evaluateStory(s, plain));
  });

  it('returns no number about the person: only published shares inside job-fact sentences', () => {
    const result = worthALook({ signals: [sig('s1', 'support', 'yes'), sig('s2', 'explain', 'no')], priorities: ['support'], dislikes: { ticked: everyDislike } });
    expect(result.items.length).toBeGreaterThan(0);
    const scrub = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(scrub);
      if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).filter(([key]) => !['share', 'fact', 'text'].includes(key)).map(([key, v]) => [key, scrub(v)]));
      }
      return value;
    };
    const json = JSON.stringify(scrub(result));
    expect(json).not.toMatch(/compatib|score|percent|weight/i);
    expect(json).not.toMatch(/\d+(\.\d+)?%/);
    for (const item of result.items) {
      expect(Object.keys(item).sort()).toEqual(['headsUps', 'reasons', 'roleId', 'storyId', 'tension']);
      for (const reason of item.reasons) if (reason.kind === 'reaction') expect(reason.text).not.toMatch(/\d/);
    }
  });
});
