# Checkpoint

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED.** Updated 2026-11-27. Built and checked on this machine only; nothing is committed, pushed or hosted. Evidence is in `VERIFY.md`.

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

## Remaining
1. **Founder screenshot approval.** JR has not seen the screens. Open `docs/screenshots/` for him before calling any visible work done.
2. **Human content review.** No one who does this work has read any story, people moment, scenario or taster. The list to start from is in `CONTENT_REVIEW.md`.
3. **Second-opinion review (phase C)** has not been run on this tree: two fresh reviewers, each finding checked against the code.
4. **Open observations for a decision** (details in `VERIFY.md`, "Findings from this phase"): plural wording for a single entered result; a comparison pair from an old backup is hidden until both stories are opened; the import dialog opens scrolled to its buttons on a phone.
5. **Partly covered scenarios:** C06 (retired ids proved in unit tests only), Q02 (no screen reader; filters and task ordering not driven by keyboard in a test), R10 (brand and audience judged from screenshots only). Q06 does not apply (local only).
6. **GitHub repository:** none yet. Create a private `jr-betterportion` repository when JR asks; the first push will be the first CI run.

## To resume
- `npm ci`, then the commands in `README.md` ("Check it"). The browser tests need port 4173 free.
- Nothing is committed: the whole app is uncommitted work on top of `d7b8b9d`. Do not discard the working tree.

## Not decided / later
- Hosting: local only by founder decision. `DEPLOYMENT.md` says what it would take.
- Match scores: not for now; revisit if real usage data supports it.

## Second-opinion review: NOT finished (2026-11-27)

Two independent reviewers were started on commit edcfc6a. The behavior and data reviewer stopped early because usage credits ran out (HTTP 429) and returned no findings. Until a review completes, treat the build as unreviewed.

To resume: rerun both reviews (behavior/data against the rules documents and `VERIFY.md`; UI/UX against `docs/DESIGN_GUIDE.md` in the running app), check each finding against the code, fix, rerun every check, then open `docs/screenshots/` for JR's approval.
