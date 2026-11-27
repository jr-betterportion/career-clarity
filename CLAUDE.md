# Career Clarity - revision 4

> **Read `docs/FOUNDER_DECISIONS_REV4.md` first.** JR's decisions of 2026-11-27 override revision 3 where they differ: audience (departing SPO missionaries and campus students), a dislikes-from-past-work step, O*NET task-mix facts per role, people/leadership moments, 6 more roles, "worth a look" suggestions without scores, Better Portion brand, local only.

Build a story-first career-exploration web app. Help an unsure young adult see a working day, notice a specific reaction and choose a small next step. Users may finish uncertain.

## Authority and reading order

`BUILD_BRIEF.md` is the current scope. `docs/PRODUCT_RULES.md` defines behavior; `docs/OPTIONAL_ASSESSMENTS.md` defines optional existing-results intake and personal reflection; `docs/ACCEPTANCE_MATRIX.md` defines evidence. `data/seed_content.json` supplies the catalog; `data/assessment_context.json` supplies canonical labels and original reflection prompts. Read these and both behavior-case files before implementation. Consult the research/design references for context. Older counts, onboarding and deferral of assessment context are superseded. Preserve existing repository instructions and unrelated user work.

## Core rules

- Deliver a working journey, including library, reflection, relevant tasters, persistence and check-ins; continue through fixes and real verification.
- Show a complete story before any required questions. Optional guidance and browsing both work. Freeze a guided batch while the person reads it.
- Use the complete supplied seed rather than generating filler. Stories are labeled illustrative examples; facts, imagined reactions and pending human review remain distinct.
- Unknown, unfamiliarity, skill gap and dislike differ. Scope and deduplicate signals, recompute explanations after edits and permit uncertain endings. No hidden personality narrative, fit percentage or claim of aptitude.
- In this first release, optionally accept existing Working Genius, Myers-Briggs/MBTI-style type, CliftonStrengths/StrengthsFinder and known O*NET/RIASEC results. Use them to enrich the final personal reflection with attributed possibilities, agreements/tensions and next questions. No objective personality or career-fit claims; no test administration or paid-report reproduction. The advice must still work with all results skipped.
- Keep reported framework context separate from direct reactions and occupational facts. Do not automatically change job scores, answers or frozen batches from a type/theme. Save, edit, exclude, export/import and delete context correctly; regenerate advice without stale claims. The composition layer remains usable without a model API.
- Guest state stays on this browser. No account system, cloud sync, remote notes/analytics, payment service or live AI dependency in this release.
- Use the existing stack when suitable; otherwise React + TypeScript + Vite. Keep content, deterministic rules, storage and UI reasonably separate.
- Verify real behavior with meaningful unit/integration/browser checks and inspect the built app on mobile and desktop. Do not fake tests, weaken checks or call unrun checks passed.
- Maintain `CHECKPOINT.md`. Handoff includes README, VERIFY, CONTENT_REVIEW and DEPLOYMENT with actual evidence and release status.
- Finish local work and prepare hosting configuration. Use an already authorized preview if available; do not buy services, publish to production, bypass permission controls or reuse another project's host. A hosting blocker is not a completed hosted outcome.

