# Checkpoint

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED.** Updated 2026-11-28 (story endings in the working tree on `a4e8cbe`, uncommitted). Built and checked on this machine only; nothing is pushed or hosted. Evidence is in `VERIFY.md`.

## Done
- Revision 3 build pack (2a41d97) and JR's revision 4 decisions (`docs/FOUNDER_DECISIONS_REV4.md`); plan in `docs/BUILD_PLAN.md`.
- Phase A: O*NET 31.0 extract (`data/onet_task_mix.json`), design guide, revision 4 content (`data/rev4_content.json`).
- Phase B1 and B2: content loading and validation, rules, saved state, all screens. 206 unit tests.
- Phase B3 (2026-11-27):
  - Four small fixes: priority wording without a numeral, reflection print layout, lint rule relaxation removed, Undo for "Not for this batch".
  - Browser tests in `e2e/` (27 tests at phone and desktop size, 54 passing twice in a row), covering the acceptance scenarios as mapped in `VERIFY.md`.
  - `.github/workflows/ci.yml` (never run: no GitHub repository yet).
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

## Remaining
0. **Story endings are uncommitted**; one before and after image was made outside the repo. Revision 5 is approved; its BLS figures still want a human check against the live table (`CONTENT_REVIEW.md`).
1. **Founder screenshot approval.** JR has not seen the screens. Open `docs/screenshots/` for him before calling any visible work done.
2. **Human content review.** No one who does this work has read any story, people moment, scenario or taster. The list to start from is in `CONTENT_REVIEW.md`.
3. **GitHub repository:** none yet. Create a private `jr-betterportion` repository when JR asks; the first push will be the first CI run.
4. **Not covered by either review or by the tests:** real phones, Safari and Firefox, screen readers, and most of the story text (see `VERIFY.md`, "Not tested").
5. **Partly covered scenarios:** C06 (retired ids proved in unit tests only), Q02 (no screen reader), R10 (brand and audience judged from screenshots only). Q06 does not apply (local only).
6. **Open observations for a decision** (`VERIFY.md`, "Open observations").

## To resume
- `npm ci`, then the commands in `README.md` ("Check it"). The browser tests need port 4173 free.
- The story endings are uncommitted on top of `a4e8cbe`. Do not discard the working tree.

## Not decided / later
- Hosting: local only by founder decision. `DEPLOYMENT.md` says what it would take.
- Match scores: not for now; revisit if real usage data supports it.

## Second-opinion review: done (2026-11-27)

Two independent reviews were run on commit edcfc6a: one of behavior and data against the rules documents, one of the screens against `docs/DESIGN_GUIDE.md` in the running app. Their findings were fixed in the commits that follow it: rules, state and content in 8de6fc7, and the screens, browser tests and these documents in the working tree on top of it (uncommitted at the time of writing). `VERIFY.md` has the evidence and what neither review covered.
