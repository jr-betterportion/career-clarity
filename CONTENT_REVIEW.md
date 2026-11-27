# Content review

Written 2026-11-27. **No person who does any of this work has reviewed any of the content.** Every story is fictional and carries review status `not_reviewed`; the content check refuses a story marked otherwise. What follows says what the content is, what was checked and how, and what a human reviewer should look at first.

## What is in the app

Counts printed by `npm run validate:content` from the data files (exit 0 on 2026-11-27):

| Item | Count |
| --- | --- |
| Roles | 18 (12 from `data/seed_content.json`, 6 added in `data/rev4_content.json`) |
| Stories | 36 (two settings per role), all `illustrative_composite`, 130 to 180 words |
| People or leadership moments | 36 (one per story) |
| Team and leadership scenarios | 10 |
| Workplace themes | 11 |
| Role tasters | 18, plus 1 conversation planner |
| Activity features / context features | 8 / 10 |
| Things that drained you (dislikes) | 22: 11 matched to an O*NET figure, 5 with no figure, 6 about people and leadership |
| Sources (O*NET occupation profiles) | 18 |
| O*NET occupations / work-context and activity elements in the extract | 18 / 57 |

The six added roles: K-12 teacher, nonprofit development and fundraising, youth or campus minister, registered nurse, counselor or social worker, marketing coordinator.

## What was checked, and how

**Occupation profiles.** For the six added roles, the O*NET OnLine profile pages were opened on 2026-11-27 during the content phase of this build (recorded as `checkedAt` in `data/rev4_content.json`). For the twelve seed roles, the profiles were opened in the audit recorded in `docs/SOURCE_REGISTER.md` (prepared 12 November 2026). Both were AI-assisted editorial checks of role family and task grounding. Neither was a worker interview, and the pages were not reopened in this phase.

**Job figures.** `data/onet_task_mix.json` is an extract of the O*NET 31.0 Database (CC BY 4.0). On 2026-11-27 `node scripts/fetch-onet.mjs --check` downloaded the database files again and reported that the stored extract matches. The browser test "R04 R07 C03" opens all 36 stories and compares every figure shown with the extract. So the figures are the published ones; whether a published figure describes the job a reader has in mind is a different question (below).

**Structure.** The content check and its 27 unit tests cover: every reference resolves, two distinct settings per role, word limits, a people moment per story, a taster per role, illustrative labels, every activity feature used, well-formed source addresses. A well-formed address is not proof that a source is available or accurate, and none of this is a review of realism.

## Limits of the O*NET figures

- **Small samples.** Each figure rests on 15 to 46 respondents per question (the app says so under the facts when the number is small). Survey dates on the work-context figures in the extract run from 07/2017 to 08/2026 (Registered Nurses: 08/2021).
- **Rated by occupational experts, not workers,** for four occupations: Project Management Specialists (13-1082.00), Fundraisers (13-1131.00), Market Research Analysts and Marketing Specialists (13-1161.00) and Graphic Designers (27-1024.00). The app words those as "occupational experts surveyed".
- **Suppressed figures.** O*NET flags 217 of the 1,026 work-context figures in the extract as too imprecise to publish, across 10 of the 18 occupations (Electricians 43, Computer User Support Specialists 37, Community Health Workers 31, Shipping clerks 26, Chemical Technicians 18, Customer Service Representatives 16, Sales Representatives 14, Child, Family, and School Social Workers 12, Directors of Religious Activities 10, Physical Therapist Assistants 10). The app shows nothing for a suppressed figure and never uses one for a heads-up.
- **Not an exact occupation.** Seven roles are mapped to something wider than the role: quality engineer (a reported job title within Industrial Engineers), electrical apprentice (a training stage within Electricians), and five marked as a broader occupation: project coordinator (Project Management Specialists), K-12 teacher (Secondary School Teachers), counselor or social worker (Child, Family, and School Social Workers), marketing coordinator (Market Research Analysts and Marketing Specialists), youth or campus minister (Directors, Religious Activities and Education). The app says so beside the figures (for example "Figures are for Industrial Engineers, the closest O*NET occupation; this role can differ"); the wording was read for quality engineer and K-12 teacher, not for all seven.
- **Campus minister is left out of dislike matching.** Its figures are for directors of religious activities and education. That profile reports 16% constant contact with others and 0% daily time pressure (`docs/BUILD_PLAN.md`), which contradicts both stories, so a ticked dislike never produces a heads-up or an "eases this" note for this role (`noTaskMixMatching`). The job facts are still shown with the broader-occupation wording. A reviewer should decide whether showing those facts at all helps or misleads.

## What a human reviewer should look at first

Someone with experience of each field, ideally. In rough order of risk:

1. **Hospital nurse story** (`registered_nurse_a`): "My twelve-hour shift starts with a handoff from the night nurse" and "I eat lunch late and chart at a computer in the hallway". Are the shift length and charting detail fair for a typical unit, or do they read as one hospital's habits?
2. **County family services story** (`social_worker_b`): "gather school and medical records for a court report. The paperwork takes at least as long as the visits, and the deadlines are set by law." Is the paperwork share and the legal-deadline claim right, and does it hold outside one state?
3. **Campus ministry line about money** (`campus_minister_a`): "whether staff raise their own financial support differ[s] between organizations." Our audience includes departing SPO missionaries, for whom support-raising is a central fact. Is one closing sentence enough?
4. **Standing figures that are lower than people expect.** O*NET reports 30% of registered nurses and 35% of secondary school teachers standing more than half the time (nurses surveyed 08/2021, 34 respondents; teachers 08/2025, 35 respondents). Because of this, "On my feet all day" produces no heads-up for either role. A nurse or teacher may find that plainly wrong.
5. **Marketing coordinator and time pressure.** The extract reports 5% of experts saying time pressure is an every-day thing for Market Research Analysts and Marketing Specialists (20 experts, 08/2026), while story A is a week of due dates and contradicting edits. The figure describes a research-leaning occupation; the story describes a coordinator.
6. **The five dislikes with no figure**: "Selling or asking people for money", "Paperwork and data entry", "No clear plan for the day", "Constant interruptions", "Working alone most of the day". Working alone was matched to a figure before and is not now: the only available O*NET element measures constant contact with others, and a low share of constant contact does not show that people work alone. The app records them and says there is no published figure, so they never produce a heads-up. For this audience, asking for money and paperwork are likely to be common answers; decide whether story-based notes are needed.
7. **All 36 people moments and all 10 scenarios.** Written for this app and never read by anyone with experience of these workplaces. Check that the hard ones are fair to managers as well as staff, and that none reads as a real organization.
8. **The six people-and-leadership dislikes and the interview questions they produce** (for example "How much say would I have over how I do my work day to day?"). Check that a person could actually ask each one in an interview.
9. **The 18 tasters.** Each is a short written exercise with made-up materials. Check that each resembles something the role really does, and that the example approaches are sound (the bookkeeping, defect-log and dependency ones were exercised in tests for behavior, not judged for realism).
10. **Entry questions.** Each role asks one question about training or licensing and gives no answer. Confirm none implies a requirement that is wrong.

## What the app does not contain

No pay, demand or local job data; no real names, employers, photographs or quotations; no test of ability; no reproduction of any paid assessment. Results from Working Genius, Myers-Briggs-style types, CliftonStrengths and O*NET interest areas are whatever the person typed; the labels were checked against the publishers' own pages on 13 November 2026 (`docs/SOURCE_REGISTER.md`) and the reflection questions built on them are original and unreviewed.

## Wording observations from this phase (not changed)

- With a single entry the reflection says "You entered Wonder as Working Genius geniuses", plural noun for one item.
- Review status can only change when a real review happens: update `reviewStatus` in the data and the About page wording together.
