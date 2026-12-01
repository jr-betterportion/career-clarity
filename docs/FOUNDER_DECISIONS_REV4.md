# Founder decisions, revision 4 (JR, 27 November 2026)

These answers come from JR in a question round on 2026-11-27. They **override** the "working assumptions" in `BUILD_BRIEF.md` and `docs/PREBUILD_AUDIT.md` wherever they differ. Everything else in revision 3 stands.

## The core idea, in JR's words

> "the goal is to stimulate pain points of people like a salesman would do since people often remember negative experiences better than other experiences and so they can easily remember once given a realistic scenario or example or story what they didn't like about doing that job or task or role or how they didn't like leadership or something. so the goal wouldn't be only to narrow down possible jobs (although it is still that) it is also to gather feedback about the person to help them realize what work suits them and would bless them"

So the app has two jobs, equally important:
1. **Surface what drains people.** Realistic stories and scenarios jog memories of what they disliked in past work: tasks, settings, pace, people, leadership. Capturing that is a result in itself.
2. **Narrow the options.** Use those reactions, plus what they liked, against each job's real task mix to suggest roles worth a look.

## Decisions

| Topic | Decision |
|---|---|
| **Audience** | First: SPO missionaries finishing their years with SPO, and college students in campus ministry. Later: any 18–26 year old. Write for someone who has done some work (a job, a mission year, campus leadership), not someone with no experience. |
| **Dislikes from past work** | An early, optional step: tick dislikes from a list plus add their own words. Covers tasks ("cold calling", "sitting all day"), conditions ("no clear plan", "constant interruptions") and people/leadership ("micromanaged", "no feedback", "toxic team"). The app **takes note**; it does not hide roles. |
| **What a dislike does** | It is a signal about the person, matched against each role's task mix. It feeds the "worth a look" suggestions and the reflection. Never hide a role because of it. |
| **Faith** | Plain career tool. One optional reflection prompt about calling or how their work serves others. |
| **Release** | **Local only for now.** Build and verify on this Mac. No hosting, no deployment, no accounts. Progress saved in the browser. (Prepare static hosting config, but do not deploy. `HOSTING_BLOCKED` is expected and fine.) |
| **Roles** | Keep the 12 supplied roles and **add about 6** that these groups often consider: K-12 teacher, nonprofit development/fundraising, youth or campus ministry, registered nurse, counselor or social worker, marketing coordinator. Write them to the same standard as the 12 (2 stories each, a relevant taster, sources), marked pending human review. |
| **Stories** | Made-up illustrative examples only, clearly labeled. No real interviews planned. |
| **Task mix data** | Use **O*NET** (U.S. Department of Labor, CC BY 4.0) for each role's task mix: work activities and work context, e.g. time spent sitting, contact with the public, deadline pressure, physical work, working with a team. Show these as **facts about the job** ("about 70% of the day at a desk", O*NET-sourced, with attribution and the O*NET-SOC code). This replaces the brief's ban on task-frequency figures **for job facts only**. Still no percentages or fit scores about the person. |
| **People and leadership pain** | All three: (a) every story includes a realistic people or leadership moment (a micromanaging lead, unclear direction, a hard customer, a supportive mentor); (b) a separate set of short standalone team/leadership scenarios people can react to; (c) the work tasks themselves. People/leadership reactions feed the reflection and become **questions to ask in an interview** ("How are decisions made here?"). They describe workplaces, not occupations, so they do not rank roles. |
| **Recommendations** | "Worth a look" suggestions with plain reasons tied to the task mix and the person's reactions ("less phone time, more hands-on problem solving"). **No match score per role for now**; maybe later if real usage data supports it. |
| **Assessments** | All four, optional: Working Genius, Myers-Briggs (MBTI-style), CliftonStrengths, O*NET interests (RIASEC). Rules in `docs/OPTIONAL_ASSESSMENTS.md` stand. |
| **Ending** | Both: the personal reflection (what drew them, what drained them, how their assessments connect, interview questions to ask, one next step) **and** a short list of up to three directions they chose. Printable / save as PDF. |
| **Brand and name** | "Career Clarity", a Better Portion product. Better Portion's look: porcelain / navy / terracotta, Lora headings + Work Sans text (see `~/dev/betterportion-site` for tokens). Footer: "Career Clarity by Better Portion". |

## What changes in the acceptance work

- Add acceptance scenarios for: the dislikes step (tick, own words, skip, edit, delete), dislike-to-task-mix matching with reasons, people/leadership moments in every story, the standalone scenarios, interview questions in the reflection, the O*NET task-mix display with attribution, the 6 new roles, and the up-to-three directions list.
- Hosting is out of scope: report `VERIFIED_LOCAL`.

## Research testing (JR, 29 November 2026)

JR's decisions:

- Testers, in order: the founder, then job holders and career counselors, then a few missionaries.
- The app stays local. Testing happens on the founder's Mac, in person. No hosting, no accounts, no online services, nothing sent over a network.
- "we would like to gather all sorts of relevant data from this app as possible. it is purely s research project. so however is simplest to get feedback and store it maybe a few minutes max per person to spend giving feedback after using the app. we can obviously change things on the spot too as they test it locally and give me verbal feedback"

This replaces the earlier "no analytics" rule **only** inside an explicit, consented research mode that keeps everything on the machine. Outside research mode the app records and shows nothing new.

How it was built (choices made while building; change any of them on request):

| Choice | Detail |
|---|---|
| Turning it on | `/?research=1` shows a consent screen. Nothing is stored before agreeing; declining stores nothing. |
| Where it lives | One browser key, `careerClarity:research:v1`, never part of the saved state or a backup. |
| Ending | "Clear and start the next person" (offered after saving and confirming the file is there), "Stop and erase without saving", or "Delete everything". All three erase the app answers and the record, and reload every other open tab empty. None erases downloaded files. |
| An open session | `?research=1`, or 30 minutes without a recorded action, asks: continue as the same person, save it first, or erase it. Nothing is recorded until answered. |
| The file | Assessment results and the faith reflection prompt are included unless left out. The answer to "What will you do?" and the feedback answers are always included (changed 2026-12-01, see "Research fixes"). Words from note boxes the app no longer shows are never included, nor is a conversation plan's contact name. Each save has its own number in the name. |
| Not recorded | Library search text, and the wording of typed fields in the event log. |
| Where tester files go | `~/career-clarity-research/`, outside the project, because the repository is public. |

To remove research mode: delete `src/research/`, `ResearchConsent.tsx`, `ResearchResume.tsx`, `Feedback.tsx`, `scripts/research-summary.mjs`, `e2e/research.spec.ts`, and the lines in `App.tsx`, `Shell.tsx`, `Dialog.tsx` and `About.tsx` that import from `research/`.


## Research goal (JR, 30 November 2026)

- What the research is for: mainly data for JR's graduate organizational psychology project, and understanding young people so the app can help them know more about themselves and how they work. Also: does the app help people get clearer, and is there demand for it.
- Who the results are for: JR now; one day possibly a publication or a university.
- Success after the first round: most testers name one specific next step they say they would take, and say the stories felt real.
- Ethics approval: "right now this is a personal project so dont need approval" (JR, 30 November 2026). Revisit IRB approval if the data goes to a graduate program or a publication.
- Focus (JR): gather data on giving people stories to relate to, so they can tell what they like and do not like about a work day. There are too many places to take notes.

## Story craft (JR, 30 November 2026)

- JR preferred rewritten stories that open on a moment and show the work in scenes (three samples).
- "In this fictional example" is dropped from inside stories; the label above each story already says it is illustrative.
- Small invented specifics (a co-worker's name, a birthday, a holiday) are allowed. Facts about the job stay only where a source supports them.

## Fewer note boxes (JR, 30 November 2026)

- "just get rid of all of the rest of them for now we wnat it super clean": the only free-text box left is "What will you do?" on Next step. Removed: taster answer boxes (questions stay as prompts), the conversation plan's contact and question fields, step check-in notes, workplace and people-moment notes, My clues "Things to check" and general note, the reflection's faith note, own-words dislikes and the assessment note. The research feedback form is unchanged.
- Because a guided taster now has nothing to write in, "Completed" no longer requires written input; every status is the person's own choice, and opening the example still changes nothing.
- Saved state, rules and exports are unchanged, so notes in older saves still load. To undo, revert the pull request.

## Research fixes (JR, 1 December 2026)

After a second review of research mode:
- The consent choice "Words I type in the app" is removed (JR chose this over rewording it). Since the note boxes went, its only effect was to drop the answer to "What will you do?", the main thing the research looks for. That answer is now always in the file. Words left in boxes the app no longer shows never go in. The faith line reads "Anything about the faith reflection prompt".
- The summary spreadsheet gains: whether each tester named a next step, the step in their words, the dislikes they ticked, the content version and the build.
- Each session file records the build it ran on.
- To undo, revert the pull request.

