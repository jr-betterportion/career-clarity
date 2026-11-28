# Career Clarity

A story-first career-exploration web app by Better Portion, for departing SPO missionaries and campus students. A person reads one made-up working day, notices a specific reaction, and chooses a small next step. Finishing unsure is an allowed ending.

Status: built and checked locally only. Nothing is hosted. See `VERIFY.md` for evidence and `CHECKPOINT.md` for what is left.

## What it does

- **Explore**: a complete story before any question, then an optional guided set of three stories from different roles. The set stays fixed while it is being read.
- **Library**: all 48 examples (24 roles, two settings each), with search and filters.
- **Optional questions**: eight activity prompts, work conditions, and things that drained the person in past work.
- **Team and leadership scenarios**: ten short made-up situations; reactions become questions to ask in an interview and never rank a role.
- **My clues**: everything the person said, editable, with up to three priorities and "worth a look" suggestions with plain reasons. No scores, percentages or fit ratings about the person.
- **Results you already have (optional)**: Working Genius, Myers-Briggs-style type, CliftonStrengths and O*NET interest areas, entered by the person. They add attributed questions to the reflection and never change which examples are shown.
- **Comparison, personal reflection, next step**: two examples on the same headings; a reflection that can be printed or downloaded; one short exercise per role, a conversation planner, and check-ins.
- **Settings**: download a backup, import one, download the plan as text, delete everything.

Job facts come from the O*NET 31.0 Database (CC BY 4.0) and are worded as facts about the job. Under them each role shows the BLS employment projection for 2025 to 2035 and BLS's relative AI exposure group, as a published fact with its limit; it never affects which roles are suggested. Every story is a fictional illustrative example that no one who does the work has reviewed (see `CONTENT_REVIEW.md`).

## Privacy

Everything stays in this browser's local storage (`careerClarity:state:v1`, plus `careerClarity:recovery:v1` when a saved value cannot be read). There is no account, no server, no analytics, no payment and no AI call. The browser tests fail if any request leaves localhost.

## Run it

Developed and checked on Node 24.12 with npm 11.6. CI is set to Node 22 but has not run yet, so Node 22 is untested.

```
npm ci
npm run dev        # development server (Vite prints the address, normally http://localhost:5173)
npm run build      # type-check and build into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

## Check it

```
npm run lint
npm run typecheck
npm run test:unit          # vitest, 257 tests
npm run validate:content   # checks data/ and prints counts
npm run build
npm run test:e2e           # Playwright: builds, serves dist/ on 4173, 34 tests at 360x740 and 1280x800
node scripts/fetch-onet.mjs --check   # compares data/onet_task_mix.json with a fresh O*NET 31.0 download (needs internet)
node scripts/screenshots.mjs          # after a build: rewrites docs/screenshots/
```

The first browser run on a new machine needs `npx playwright install chromium`.

## Where things are

| Path | What |
| --- | --- |
| `data/` | The catalog: `seed_content.json` (12 roles), `rev4_content.json` (12 roles, people moments, scenarios, dislikes), `onet_task_mix.json` (O*NET extract for 24 occupations), `bls_outlook.json` (BLS Employment Projections 2025-35 per role: percent change, openings, entry education, relative AI exposure; copied by hand from the BLS table, no fetch script), `assessment_context.json`, behavior cases. Not edited by the app. |
| `src/content/` | Loads, merges and validates the data. |
| `src/rules/` | Deterministic rules: ranking, reasons, task-mix matching, job outlook wording, interview questions, reflection. No UI, no storage. |
| `src/state/` | Saved document schema, actions, the store (saving, recovery, other tabs), import and export. |
| `src/ui/` | Screens, components and styles. |
| `e2e/` | Browser tests; each title names the acceptance IDs it covers. |
| `scripts/` | Content validation, the O*NET extract, screenshots. |
| `docs/` | Requirements (`PRODUCT_RULES.md`, `ACCEPTANCE_MATRIX.md`, `FOUNDER_DECISIONS_REV4.md`), `BUILD_PLAN.md`, `DESIGN_GUIDE.md`, `screenshots/`. |

`src/README-core.md` describes the rules and state layer in more detail.

## Handoff documents

- `VERIFY.md`: what was run, with results, and how each acceptance scenario is covered.
- `CONTENT_REVIEW.md`: what the content is, what was and was not checked, and what a human reviewer should look at.
- `DEPLOYMENT.md`: local only for now; what hosting would take.
- `CHECKPOINT.md`: status and remaining work.
