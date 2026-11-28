# Checkpoint

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED.** Updated 2026-11-27 (revision 5 work in the working tree, uncommitted). Built and checked on this machine only; nothing is pushed or hosted. Evidence is in `VERIFY.md`.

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

- Revision 5 (2026-11-27, working tree on `3c4e27a`, not committed):
  - Six more roles (plumber, industrial machinery mechanic, dental hygienist, paramedic, firefighter, physician assistant): 24 roles, 48 stories, 24 tasters. O*NET extract rebuilt for 24 occupations.
  - `data/bls_outlook.json`: BLS Employment Projections 2025-35 for all 24 roles, shown as a "Job outlook" sub-block under the job facts, on Compare, in the exports and on About. Display only: it never affects suggestions.
  - 257 unit tests, 34 browser tests (68 results), 51 screenshots. Evidence in `VERIFY.md`; what a human must check in `CONTENT_REVIEW.md` ("Revision 5").

## Remaining
0. **Revision 5 needs the founder's eyes before it is called done:** the job-outlook block is a visible change (before/after images were made for him), the BLS figures need a human check against the live table, and two judgment calls are open: firefighter left out of dislike matching, and the "Very high" AI-exposure wording on nine roles.
1. **Founder screenshot approval.** JR has not seen the screens. Open `docs/screenshots/` for him before calling any visible work done.
2. **Human content review.** No one who does this work has read any story, people moment, scenario or taster. The list to start from is in `CONTENT_REVIEW.md`.
3. **GitHub repository:** none yet. Create a private `jr-betterportion` repository when JR asks; the first push will be the first CI run.
4. **Not covered by either review or by the tests:** real phones, Safari and Firefox, screen readers, and most of the story text (see `VERIFY.md`, "Not tested").
5. **Partly covered scenarios:** C06 (retired ids proved in unit tests only), Q02 (no screen reader), R10 (brand and audience judged from screenshots only). Q06 does not apply (local only).
6. **Open observations for a decision** (`VERIFY.md`, "Open observations").

## To resume
- `npm ci`, then the commands in `README.md` ("Check it"). The browser tests need port 4173 free.
- The revision 5 work is uncommitted on top of `3c4e27a`. Do not discard the working tree.

## Not decided / later
- Hosting: local only by founder decision. `DEPLOYMENT.md` says what it would take.
- Match scores: not for now; revisit if real usage data supports it.

## Second-opinion review: done (2026-11-27)

Two independent reviews were run on commit edcfc6a: one of behavior and data against the rules documents, one of the screens against `docs/DESIGN_GUIDE.md` in the running app. Their findings were fixed in the commits that follow it: rules, state and content in 8de6fc7, and the screens, browser tests and these documents in the working tree on top of it (uncommitted at the time of writing). `VERIFY.md` has the evidence and what neither review covered.
