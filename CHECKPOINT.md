# Checkpoint

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED.** Updated 2026-12-07. Research mode (PR #1), the story rewrite (PR #2), fewer note boxes (PR #3) and the research fixes (PR #4) are merged into `main`. Nothing is hosted; the repository is public. Evidence is in `VERIFY.md`.

## Done
- Revision 3 build pack (2a41d97) and JR's revision 4 decisions (`docs/FOUNDER_DECISIONS_REV4.md`); plan in `docs/BUILD_PLAN.md`.
- Phase A: O*NET 31.0 extract (`data/onet_task_mix.json`), design guide, revision 4 content (`data/rev4_content.json`).
- Phase B1 and B2: content loading and validation, rules, saved state, all screens. 206 unit tests.
- Phase B3 (2026-11-27):
  - Four small fixes: priority wording without a numeral, reflection print layout, lint rule relaxation removed, Undo for "Not for this batch".
  - Browser tests in `e2e/` (27 tests at phone and desktop size, 54 passing twice in a row), covering the acceptance scenarios as mapped in `VERIFY.md`.
  - `.github/workflows/ci.yml`.
  - `scripts/screenshots.mjs` and 39 screenshots in `docs/screenshots/`.
  - Static hosting fallback files (`public/_redirects`, `vercel.json`), not used on any host.
  - `README.md`, `VERIFY.md`, `CONTENT_REVIEW.md`, `DEPLOYMENT.md`.
- Review fixes (2026-11-27), after two independent reviews of edcfc6a:
  - Rules, state and content (8de6fc7): 242 unit tests.
  - Screens (working tree on 8de6fc7): the 18 UI/UX findings, 31 browser tests at phone and desktop size, screenshots regenerated. Evidence in `VERIFY.md`.

- Revision 5 (2026-11-27, committed in `e6fb110`). **Approved by JR on 2026-11-28** ("continue as is looks good"): the six new roles, the job outlook block, the "Very high" AI-exposure wording and leaving firefighter out of dislike matching.
  - Six more roles (plumber, industrial machinery mechanic, dental hygienist, paramedic, firefighter, physician assistant): 24 roles, 48 stories, 24 tasters. O*NET extract rebuilt for 24 occupations.
  - `data/bls_outlook.json`: BLS Employment Projections 2025-35 for all 24 roles, shown as a "Job outlook" sub-block under the job facts, on Compare, in the exports and on About. Display only: it never affects suggestions.
  - 257 unit tests, 34 browser tests (68 results), 51 screenshots. Evidence in `VERIFY.md`; what a human must check in `CONTENT_REVIEW.md` ("Revision 5").
- Hybrid artwork (2026-11-28, committed in `d82ae4b`). **Approved by JR on 2026-11-28.** JR chose a mix of the mockups in `design/mockups/`: bold shapes (option C) where a person arrives, one pen line (option B) through the journey:
  - Bold tiles: the Explore first-visit poster, a tile on every library card (all 24 roles), and the empty My clues and Compare states. One pen line: the top of every story (all 24 roles, drawn once), the chosen answer underlined, the line pulling through to the next story, and the line coming to rest on the reflection and the end-of-set page. The pen line already runs through the Explore poster, so the thread starts on the front page.
  - Art is data (`src/ui/art/roleArt.ts`) drawn by `src/ui/art/Art.tsx`, styled in `src/ui/styles/art.css`; rules in `docs/DESIGN_GUIDE.md` section 11. No wording, rule or data changed.
  - 262 unit tests, 39 browser tests (78 results), 51 screenshots regenerated. Before/after images for JR were made outside the repo.

- Wording, cohesion and accuracy pass (2026-11-28, approved by JR, committed in `a4e8cbe`): verified findings from four reviews, seed corrections layered as `seedOverrides`, "Social worker" rename, support raising in one campus ministry story. 275 unit tests, 78 browser results, screenshots regenerated. Details in `CONTENT_REVIEW.md`.
- Story endings (2026-11-28, working tree on `a4e8cbe`, not committed): **direction approved by JR and applied** to all 48 stories, with "not guidance" lines under 22 of them. 277 unit tests, 78 browser results, screenshots regenerated. `docs/review/endings.md`.

- Research testing preparation (2026-11-29, uncommitted): research mode (`/?research=1`), `scripts/research-summary.mjs`, `docs/TESTING_GUIDE.md`, the small flaws, and a WebKit check with the dropdown fix. Then the fixes from a risk review of research mode (open sessions, other tabs, downloaded files, opt-outs, summary script, CI action versions). 300 unit tests, 100 browser results.

- Story craft rewrite (2026-11-30, branch `story-craft`): all 48 story texts rewritten to open on a moment and show the work in scenes; tasks, facts and approved endings kept. 300 unit tests, 100 browser results, screenshots regenerated. Research goal recorded in `docs/FOUNDER_DECISIONS_REV4.md`.

- Fewer note boxes (2026-11-30, PR #3): only "What will you do?" remains.
- Second review of research mode (2026-12-01) and its fixes (PR #4, approved by JR and merged 2026-12-01): consent choice removed, summary columns, build stamp. The two risks it left (two tabs recording the same answers twice; a declined person's answers carried into the next file) are fixed on branch `research-two-risks` (JR, 2026-12-07), waiting for JR's approval of the consent screen change.

## Remaining
1. **JR's own test run** (on the CEO Tasks board). More jobs wait on it; artwork stays as is; no license for now (JR, 2026-12-01).
2. **Run the testing** in person on JR's laptop with `docs/TESTING_GUIDE.md`, after JR's own run; no date yet. Check the consent wording first. No ethics review is needed while it stays a personal project (JR, 2026-11-30, confirmed 2026-12-07); revisit if the data goes to a graduate program or a publication.
3. **Human content review** (`CONTENT_REVIEW.md`): JR does it during his own test run (JR, 2026-12-07): check 3 or 4 roles' pay and outlook against the live BLS pages, and flag any story that feels off.
4. **Not covered:** a physical iPhone, real Safari and Firefox, screen readers, most of the story text (`VERIFY.md`, "Not tested"). Sessions run on JR's laptop, so phones and Safari are not checked before testing (JR, 2026-12-07).
5. **Open observations** (`VERIFY.md`).

## To resume
- `npm ci`, then the commands in `README.md` ("Check it"). The browser tests need port 4173 free.
- `main` has everything approved; no branch is waiting.

## Not decided / later
- Hosting: local only by founder decision. `DEPLOYMENT.md` says what it would take.
- Match scores: not for now; revisit if real usage data supports it.

## Second-opinion review: done (2026-11-27)

Two independent reviews were run on commit edcfc6a: one of behavior and data against the rules documents, one of the screens against `docs/DESIGN_GUIDE.md` in the running app. Their findings were fixed in the commits that follow it: rules, state and content in 8de6fc7, and the screens, browser tests and these documents in the working tree on top of it (uncommitted at the time of writing). `VERIFY.md` has the evidence and what neither review covered.
