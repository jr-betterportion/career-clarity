# Content review

Written 2026-11-27, updated 2026-11-28 (wording pass and story endings). **No person who does any of this work has reviewed any of the content.** Every story is fictional and carries review status `not_reviewed`; the content check refuses a story marked otherwise. What follows says what the content is, what was checked and how, and what a human reviewer should look at first.

## What is in the app

Counts printed by `npm run validate:content` from the data files (exit 0 on 2026-11-27):

| Item | Count |
| --- | --- |
| Roles | 24 (12 from `data/seed_content.json`, 12 in `data/rev4_content.json`: 6 from revision 4 and 6 added in revision 5) |
| Stories | 48 (two settings per role), all `illustrative_composite`, 130 to 180 words |
| People or leadership moments | 48 (one per story) |
| Team and leadership scenarios | 10 |
| Workplace themes | 11 |
| Role tasters | 24, plus 1 conversation planner |
| Activity features / context features | 8 / 10 |
| Things that drained you (dislikes) | 22: 11 matched to an O*NET figure, 5 with no figure, 6 about people and leadership |
| Sources (O*NET occupation profiles) | 24 |
| O*NET occupations / work-context and activity elements in the extract | 24 / 57 |
| BLS occupations with a job outlook (`data/bls_outlook.json`) | 24, one per role |

The six roles added in revision 4: K-12 teacher, nonprofit development and fundraising, youth or campus minister, registered nurse, social worker, marketing coordinator. The six added in revision 5: plumber, industrial machinery mechanic, dental hygienist, paramedic (EMT as a first step), firefighter, physician assistant. See "Revision 5" at the end of this file.

## What was checked, and how

**Occupation profiles.** For the six added roles, the O*NET OnLine profile pages were opened on 2026-11-27 during the content phase of this build (recorded as `checkedAt` in `data/rev4_content.json`). For the twelve seed roles, the profiles were opened in the audit recorded in `docs/SOURCE_REGISTER.md` (prepared 12 November 2026). Both were AI-assisted editorial checks of role family and task grounding. Neither was a worker interview, and the pages were not reopened in this phase.

**Job figures.** `data/onet_task_mix.json` is an extract of the O*NET 31.0 Database (CC BY 4.0). On 2026-11-27 `node scripts/fetch-onet.mjs --check` downloaded the database files again and reported that the stored extract matches. The browser test "R04 R07 C03" opens every story and compares every figure shown with the extract. So the figures are the published ones; whether a published figure describes the job a reader has in mind is a different question (below).

**Structure.** The content check and its 27 unit tests cover: every reference resolves, two distinct settings per role, word limits, a people moment per story, a taster per role, illustrative labels, every activity feature used, well-formed source addresses. A well-formed address is not proof that a source is available or accurate, and none of this is a review of realism.

## Limits of the O*NET figures

- **Small samples.** Each figure rests on 15 to 46 respondents per question (the app says so under the facts when the number is small). Survey dates on the work-context figures in the extract run from 07/2017 to 08/2026 (Registered Nurses: 08/2021).
- **Rated by occupational experts, not workers,** for four occupations: Project Management Specialists (13-1082.00), Fundraisers (13-1131.00), Market Research Analysts and Marketing Specialists (13-1161.00) and Graphic Designers (27-1024.00). The app words those as "occupational experts surveyed".
- **Suppressed figures.** O*NET flags 217 of the 1,026 work-context figures in the extract as too imprecise to publish, across the 18 occupations of revision 4 (now 222 of 1,368 across 11 of 24, with Firefighters adding 5): Electricians 43, Computer User Support Specialists 37, Community Health Workers 31, Shipping clerks 26, Chemical Technicians 18, Customer Service Representatives 16, Sales Representatives 14, Child, Family, and School Social Workers 12, Directors of Religious Activities 10, Physical Therapist Assistants 10. The app shows nothing for a suppressed figure and never uses one for a heads-up.
- **Not an exact occupation.** Seven roles are mapped to something wider than the role: quality engineer (a reported job title within Industrial Engineers), electrical apprentice (a training stage within Electricians), and five marked as a broader occupation: project coordinator (Project Management Specialists), K-12 teacher (Secondary School Teachers), social worker (Child, Family, and School Social Workers), marketing coordinator (Market Research Analysts and Marketing Specialists), youth or campus minister (Directors, Religious Activities and Education). The app says so beside the figures (for example "Figures are for Industrial Engineers, the closest O*NET occupation; this role can differ"); the wording was read for quality engineer and K-12 teacher, not for all seven.
- **Campus minister is left out of dislike matching.** Its figures are for directors of religious activities and education. That profile reports 16% constant contact with others and 0% daily time pressure (`docs/BUILD_PLAN.md`), which contradicts both stories, so a ticked dislike never produces a heads-up or an "eases this" note for this role (`noTaskMixMatching`). The job facts are still shown with the broader-occupation wording. A reviewer should decide whether showing those facts at all helps or misleads.

## What a human reviewer should look at first

Someone with experience of each field, ideally. In rough order of risk:

1. **Hospital nurse story** (`registered_nurse_a`): "My twelve-hour shift starts with a handoff from the night nurse" and "I eat lunch late and chart at a computer in the hallway". Are the shift length and charting detail fair for a typical unit, or do they read as one hospital's habits?
2. **County family services story** (`social_worker_b`): "gather school and medical records for a court report. The paperwork takes at least as long as the visits, and many of the deadlines are set by law or the court." Is the paperwork share and the deadline claim (not separately sourced) right, and does it hold outside one state?
3. **Campus ministry support raising** (`campus_minister_a`): added on 2026-11-28 at the founder's request: "This ministry requires me to raise my own financial support, so this week I also meet with supporters. Others may pay a salary instead." Does it ring true for the audience, including departing SPO missionaries?
4. **Standing figures that are lower than people expect.** O*NET reports 30% of registered nurses and 35% of secondary school teachers standing more than half the time (nurses surveyed 08/2021, 34 respondents; teachers 08/2025, 35 respondents). Because of this, "On my feet all day" produces no heads-up for either role. A nurse or teacher may find that plainly wrong.
5. **Marketing coordinator and time pressure.** The extract reports 5% of experts saying time pressure is an every-day thing for Market Research Analysts and Marketing Specialists (20 experts, 08/2026), while story A is a week of due dates and contradicting edits. The figure describes a research-leaning occupation; the story describes a coordinator.
6. **The five dislikes with no figure**: "Selling or asking people for money", "Paperwork and data entry", "No clear plan for the day", "Constant interruptions", "Working alone most of the day". Working alone was matched to a figure before and is not now: the only available O*NET element measures constant contact with others, and a low share of constant contact does not show that people work alone. The app records them and says there is no published figure, so they never produce a heads-up. For this audience, asking for money and paperwork are likely to be common answers; decide whether story-based notes are needed.
7. **All 48 people moments and all 10 scenarios.** Written for this app and never read by anyone with experience of these workplaces. Check that the hard ones are fair to managers as well as staff, and that none reads as a real organization.
8. **The six people-and-leadership dislikes and the interview questions they produce** (for example "How much say would I have over how I do my work day to day?"). Check that a person could actually ask each one in an interview.
9. **The 24 tasters.** Each is a short written exercise with made-up materials. Check that each resembles something the role really does, and that the example approaches are sound (the bookkeeping, defect-log and dependency ones were exercised in tests for behavior, not judged for realism).
10. **Entry questions.** Each role asks one question about training or licensing and gives no answer. Confirm none implies a requirement that is wrong.

## What the app does not contain

No pay or local job data (the only demand information is the national BLS projection described under "Revision 5"); no real names, employers, photographs or quotations; no test of ability; no reproduction of any paid assessment. Results from Working Genius, Myers-Briggs-style types, CliftonStrengths and O*NET interest areas are whatever the person typed; the labels were checked against the publishers' own pages on 13 November 2026 (`docs/SOURCE_REGISTER.md`) and the reflection questions built on them are original and unreviewed.

## Wording observations from this phase (not changed)

- Fixed 2026-11-28: a single Working Genius entry now reads as a singular noun.
- Review status can only change when a real review happens: update `reviewStatus` in the data and the About page wording together.

## Wording pass, 2026-11-28

Four AI read-only reviews (seed text, revision 4, revision 5, interface) were checked against the code and content, and the verified fixes applied. None of the reviewers does any of these jobs.

- **Seed text is corrected without editing `data/seed_content.json`.** The corrections are the `seedOverrides` list in `data/rev4_content.json` (role, story or task id, old words, new words). The content check fails on an unknown id or on old words that are no longer there. Ids, kinds and feature tags cannot be changed this way. To undo one correction, delete its line. The source register and the seed file still show the old words.
- **Renamed for readers, ids unchanged:** Social worker (was "Counselor or social worker", founder's decision), Customer service representative (was "support"), IT support specialist (was "IT user support specialist").
- **Story endings (applied 2026-11-28):** all 48 closing disclaimer paragraphs are replaced by endings in the narrator's voice; 16 end on the hard part alone (`docs/review/endings.md`). 22 stories keep a "not guidance" line under the story (`storyNotices`), and the content check fails if one of them loses it. The readable export carries no story text, so it carries no line. No one who does these jobs has read the new endings.
- **Story craft rewrite (2026-11-30, content version 2026-11-30.1):** all 48 story texts rewritten to open on a moment and show the work in scenes, at JR's request after he preferred three samples. Each keeps its three tasks, its setting, every job fact the earlier text had, and its approved ending (a few endings reworded to tie back to the scene; none changed from hard-part-only to mixed). "In this fictional example" is gone from the text; the label above each story still says it is illustrative. Names, times and small personal details are invented. For the 12 original jobs, one `seedOverrides` entry per story now replaces the whole seed text, and the 68 earlier piecemeal narrative corrections were removed. No one who does these jobs has read the rewrites.
- **Still open:** the label "Illustrative example - not an employee interview" keeps its hyphen because the design guide prescribes it.

Sources opened on 2026-11-28 (through a summarising fetch tool unless noted, so check quoted words on the live page):

| Claim | Source | Result |
| --- | --- | --- |
| Projections are not a forecast of what the future will be; AI uncertainty remains very high | `https://www.bls.gov/emp/factsheets/ai-impacts.htm` (now linked on About) | Confirmed |
| Exposure group definition and limits; AI capabilities described no later than mid-2023 | `https://www.bls.gov/emp/publications/ai-exposure-categories.htm` | Confirmed |
| School staff and social workers must report suspected abuse or neglect | Children's Bureau, "Mandatory Reporting of Child Abuse and Neglect", current through May 2023, `https://artifacts.childwelfare.gov/public/documents/mandatory-reporting-abuse-neglect.pdf` | Confirmed |
| Physician assistants pass a national exam (PANCE) and hold a state license | `https://www.nccpa.net/become-certified/`, `https://www.bls.gov/ooh/healthcare/physician-assistants.htm` | Confirmed |
| Nurses: approved program, exam, state license | `https://www.bls.gov/ooh/healthcare/registered-nurses.htm` | Confirmed |
| PTAs and dental hygienists: accredited program, state license | BLS Occupational Outlook Handbook pages | Confirmed |
| Apprentices are counted with the occupation they train for | SOC coding guidelines, `https://www.bls.gov/soc/2018/soc_2018_class_prin_cod_guide.pdf` (read as text) | Confirmed |
| Some ministries require staff to raise their own support, by meeting supporters | `https://cru.org/us/en/about/what-we-do/raising-support.html` | Confirmed for one ministry. That others pay a salary was not confirmed, so the story says "may" |
| Apprentice electricians work under a "journeyman" electrician | `https://www.bls.gov/ooh/construction-and-extraction/electricians.htm` | Page says apprentices become journey workers; it does not describe daily supervision. A person should check the wording |
| Legal or court deadlines for family-services records | None | Not sourced; worded as "many of the deadlines" |
| Community health worker certification is set by the state | None | Not sourced; it is a question to ask ("What state or local...") |

## Revision 5: six more roles and a job outlook for all 24 (2026-11-27)

**Nothing in this section has been read by a person who does the work, or by the founder.**

### The six roles

| Role | O*NET-SOC (confirmed in the 31.0 files) | Stories | Who answered O*NET |
| --- | --- | --- | --- |
| Plumber | 47-2152.00 Plumbers, Pipefitters, and Steamfitters | Residential service and repair calls; new commercial building site (apprentice) | Workers, 43 to 45 per question, 08/2022 |
| Industrial machinery mechanic | 49-9041.00 Industrial Machinery Mechanics | Night shift at a food-processing plant; planned maintenance week at a distribution warehouse | Workers, 24 to 25, 08/2021 |
| Dental hygienist | 29-1292.00 Dental Hygienists | Private family dental practice; school-based community dental program | Workers, 16 to 17, 08/2021 (small) |
| Paramedic (EMT as a first step) | 29-2043.00 Paramedics | Private ambulance crew in a city; rural county ambulance service | Occupational experts, 29 to 31, 08/2026 |
| Firefighter | 33-2011.00 Firefighters | Suburban fire station, first year; seasonal wildland fire crew | Workers, 27 to 28, 08/2026; 5 figures suppressed |
| Physician assistant | 29-1071.00 Physician Assistants | Rural family medicine clinic; orthopedic surgery team at a hospital | Occupational experts, 34 to 37, 08/2021 |

What was checked: each O*NET OnLine summary page was opened on 2026-11-27 (title, code, sample job titles, first tasks); the six codes were added to `scripts/fetch-onet.mjs` and the extract rebuilt, with the earlier 18 occupations' values proved unchanged; story word counts are 160 to 173. The training statements behind the entry questions were read on the BLS Occupational Outlook Handbook pages the same day (plumbers: "4- or 5-year apprenticeship"; physician assistants: "typically need a master's degree", applicants "typically have a bachelor's degree and experience caring directly for patients"; firefighters: written and physical tests and a fire academy; EMT programs "typically take less than 1 year"; dental hygienists: associate's degree, "programs usually take 3 years", licensed in all states). These pages were read through a summarising fetch tool, so the quoted words should be checked against the live pages.

What a human must check for these six, in order of risk:

1. **Paramedic and EMT.** The role is titled "Paramedic (EMT as a first step)", but every job fact and the outlook figure describe paramedics only. O*NET 31.0 has no work-context data for emergency medical technicians (29-2042.00; its page says "A subset of this occupation's profile is available"), and BLS projects EMTs separately. The mapping note and the outlook block say so. Is that clear enough for someone who would start, and may stay, as an EMT? The stories carry the hardest conditions in the catalog (24-hour shifts, lifting, calls that stay with you); the app shows no pay, which matters most for this role.
2. **Physician assistant training route.** The entry question and story A say plainly that this needs a master's degree after a bachelor's degree. Story A also says "a master's program I was not sure I would get into"; how competitive admission is was not verified. Check the route, the patient-care experience line and the supervision wording ("the supervising physician", which varies by state).
3. **Firefighter is left out of dislike matching** (`noTaskMixMatching`), like campus minister. The O*NET profile reports 38% "constant contact with others" (71% most of the time or constantly), which the app would have worded as "less constant contact with people", against two stories about living with a crew around the clock. Three of its five suppressed figures are also about people. The cost: true notes (2% sit more than half the time; 8% are on the phone daily) are not shown for this role either. A reviewer should confirm or reverse this.
4. **Plumber and customers.** O*NET reports that 43% of plumbers, pipefitters and steamfitters call dealing with customers very or extremely important, and 9% meet angry people weekly, so ticking "Dealing with customers or the public" or "Dealing with upset people" gives the plumber role an "eases this" note. The figures cover pipefitters and steamfitters too. The service-call story was written to match (a few minutes with each homeowner, no angry customer), but a residential service plumber may find the note too kind.
5. **Paramedic "less phone time" and "less repetition"** (48% phone daily, 35% rate repeating tasks very important): expert ratings, and a crew that runs many routine transfers may disagree.
6. **Each new story's realism**, especially: the wildland crew (schedule, camp, "a season that ends in the fall with no promise of work until spring"); the dental hygienist sitting "in nearly the same position all day" (O*NET: 73% sit more than half the time, 100% make repetitive motions continually; the BLS page says nothing on physical strain, so the story states the posture and does not claim injury); the night-shift mechanic told to run on a temporary repair; the physician assistant "holding, cutting where I am told and closing" in the operating room.
7. **The six tasters.** Each is a reading, ordering or writing exercise and says it involves no patient care, emergency response or trade work. Check that none could be read as clinical, emergency or trade guidance (the plumber one reasons about which drain branch to look at; the paramedic and physician assistant ones use non-medical notes).

### The job outlook (`data/bls_outlook.json`)

Every role now shows, inside "About this job", one sentence from the BLS Employment Projections for 2025 to 2035 (released August 27, 2026), which occupation the figure covers where that is wider than the role, the BLS relative AI exposure group, and one fixed limit: "These are projections, not promises: no one can say for certain how any job will change."

- **Source.** All 24 rows were copied on 2026-11-27 from the BLS table "AI exposure categories and 2025-35 employment projections" (`https://www.bls.gov/emp/ind-occ-matrix/ai-exposure-categories.xlsx`), fetched from bls.gov and read locally. The 3.5% figure for all occupations and the release date are from the BLS news release (`https://www.bls.gov/news.release/ecopro.nr0.htm`). The exposure definition and limits are from `https://www.bls.gov/emp/publications/ai-exposure-categories.htm`.
- **What a human must check:** each of the 24 percent figures, openings, entry education and exposure groups against the live table (the file stores openings as whole jobs; BLS publishes thousands). Stored but not shown on screen: annual openings and typical entry education.
- **Seven roles are projected to shrink** and say so in the same plain sentence: shipping and inventory clerk (-7.6%), bookkeeping clerk (-5.6%), customer support (-5.3%), IT user support (-3.5%), graphic designer (-1.7%), wholesale sales (-0.9%), K-12 teacher (-0.2%, secondary school teachers).
- **Wider or different occupations.** BLS's 6-digit codes match each role's O*NET-SOC code, so the same caveats apply as for the job facts: quality engineer (industrial engineers), electrical apprentice (electricians), project coordinator, K-12 teacher (secondary only), youth or campus minister (directors of religious activities and education), social worker, marketing coordinator, plumber (with pipefitters and steamfitters) and paramedic (EMTs separate). Each of these carries a sentence saying which occupation the figure is for.
- **Limits BLS states,** paraphrased on the About page: an exposure group is relative to other occupations, is not a forecast of growth or decline, does not imply job loss, and "Low" does not necessarily mean unaffected; most inputs cover language models as of mid-2023 or earlier. The projections are for ten years and "are not intended to be a forecast of what the future will be".
- **Never used to suggest.** The outlook is display only. Unit tests turn every projection upside down and show that "worth a look", ranking, batches and the reflection do not move.
- **A wording risk to read.** "BLS places this occupation in its "very high" group for exposure to AI, compared with other occupations, which BLS says is not a forecast of job gains or losses" appears on nine roles. It is BLS's published label with the caveat in the same sentence, but a reader may still take it as a verdict. The founder should read one such block (for example bookkeeping) before approving.
