# Career Clarity: audited build contract

Revision 3 - 13 November 2026. This file supersedes earlier build briefs. Career Clarity is a working name. The founder has explicitly requested optional existing assessment intake in the first release, used to support comprehensive personal reflection without objective career/personality claims.

> **Revision 4 (27 November 2026).** `docs/FOUNDER_DECISIONS_REV4.md` overrides this brief where they differ, and `docs/BUILD_PLAN.md` holds the shared contract for the additions. In short: the audience is departing SPO missionaries and campus-ministry students with some work experience; an optional dislikes-from-past-work step; O*NET task-mix facts per role (job facts only, which lifts the ban on task-frequency figures for job facts and nothing else); a people or leadership moment in every story plus standalone scenarios; six more roles (18 roles, 36 stories, 18 tasters); "worth a look" suggestions with reasons and no scores; interview questions and up to three chosen directions in a printable reflection; Better Portion brand in place of the green/sage/amber direction in section 8; local only, so the expected final status is `VERIFIED_LOCAL / HOSTING_BLOCKED`.

## 1. What this build must accomplish

Build a complete, polished career-discovery web app for U.S. adults ages 18-26 who are unsure about an early career direction. Its promise is **See a day. Notice what fits. Try something small.**

A useful outcome is a clearer reason to explore or avoid a specific kind of work, plus a next question or experiment. Users must be allowed to finish uncertain. The product must not imply that avoiding all examples is failure or that everyone should pick one of the supplied careers.

Working assumptions, not confirmed founder decisions:

1. A shareable guest-first pilot, with progress saved in the same browser, is the first release. No account system, cloud sync, payments, employer access or content-admin backend in this assignment.
2. Show a story before asking for a questionnaire. Guidance and a searchable library coexist.
3. Initial stories are clearly labeled illustrative examples, grounded in occupational information. They are not real interviews.

Confirmed first-release requirement: optionally accept existing Working Genius results, Myers-Briggs/MBTI-style type, CliftonStrengths/StrengthsFinder themes and known O*NET/RIASEC interest areas. Connect these with actual task reactions and occupational information in the final personal advice. User-supplied results are reflection context, not objective traits, ability measurements or job-fit evidence.

The founder requested a single strong build assignment. Interpret that as implementation, integration, correction and verification within one assignment; do not interpret it as permission to skip feedback or proof. This pack contains requirements and content, not the application itself.

## 2. Read and use the provided context

Read in this order:

1. `CLAUDE.md` and this brief.
2. `docs/PRODUCT_RULES.md`, `docs/OPTIONAL_ASSESSMENTS.md` and `docs/ACCEPTANCE_MATRIX.md`.
3. The structure and full contents of `data/seed_content.json`; it is the current content source of truth.
4. `data/assessment_context.json` and `data/assessment_cases.json`, then `docs/DESIGN_REFERENCE.png` and `docs/RESEARCH_REPORT_TEXT.md`; consult the original PDF for visuals.
5. `docs/PREBUILD_AUDIT.md` for rationale and remaining assumptions.

The original research PDF remains unchanged as an evidence snapshot. Its six-role pilot, questionnaire-first sequence, two sample exercises and deferral of framework context are superseded by this brief. The earlier decision to leave personality labels out of the matching engine still stands; it must not be misread as a ban on the now-required optional intake and supportive final reflection. Older appendices do not override current scope.

## 3. First-use experience

### A. Show value immediately

The landing screen includes a complete supplied story card and a clear next action. No account, personal details, context form or assessment is required to read it. Use specific human copy, such as "Would this kind of day suit you?" A button may offer a short guided exploration; the career library is also reachable immediately.

Every story shows its role, particular setting, estimated reading effort, and visible illustrative-example label. Keep the source accessible without making the card look like a research paper. Use the supplied hook, purpose, concrete activities and hard part. Do not embellish the story with an invented employee photograph, name, company or interview badge.

### B. Learn preferences through reactions

Let the person react to a concrete activity or context: Yes / No / Not sure, plus Skip. For No, offer optional reasons that distinguish dislike, unfamiliarity, skill gap, setting and practical constraints. Do not turn this into a repeated mandatory multi-question modal after every tap. Save the initial answer; asking why is optional.

After the first story, offer the eight original activity prompts from the seed as a short optional preference step, one at a time or in an accessible compact view. Also allow optional work-condition preferences. No standardized assessment is being administered. Reactions are not evidence of ability.

Separately offer "Bring results you already have (optional)" after the first story, in My clues and before final advice. Implement the manual intake and partial/skip behavior in `docs/OPTIONAL_ASSESSMENTS.md`. Do not turn this into a required onboarding gate or administer/copy the tests.

### C. Offer a finite exploration batch

A guided batch contains three stories from distinct roles, including the first displayed story if it was the entry point. Freeze that batch once started. Preference edits update insights but do not reorder the page under the reader. The next batch can use updated evidence. Use two relevant examples where supported and one deliberately broadening example; label a diverse fallback honestly when evidence is sparse.

The session is finite, not artificially limited to three stories per day. Allow a deliberate new batch, the full library, a different setting of the same role, or an ending. No infinite scroll, autoplay, streak pressure, public likes or anxiety-based reminders. Do not advertise the app as scientifically proven non-addictive.

### D. Reflect, compare and choose

Show a compact editable summary: what the user wanted more of, what concerned them, what is still unknown, and what evidence each statement uses. Rank up to three explicit preferences. Notes remain notes and never secretly feed a matcher.

Let the user choose two roles or settings to compare on identical headings: activities, setting, possible attraction, possible tension, important unknown, entry questions and next experiment. If the person has fewer than two candidates, do not fabricate a shortlist. Offer more examples, a single-direction plan, or an uncertainty-focused ending.

Add a substantive "Your personal reflection" view that connects actual reactions, any opted-in assessment context, agreements/tensions, conditions to test, the actual shortlist and one next step. Use the composition/provenance rules in `docs/OPTIONAL_ASSESSMENTS.md`; repeating labels alone does not satisfy this requirement. Advice remains useful when every assessment is skipped. Reported types/themes enrich the reflection but do not automatically change raw candidate scores or override direct answers.

### E. Try a relevant next step

Every supplied role has a relevant ten-minute taster with its complete fictional materials and reflection questions, plus a worker-conversation option. Two tasters have dedicated interactive controls: defect-log investigation and dependency planning. Other tasters use a shared, genuinely working form renderer with the supplied materials, questions, revealable example approach and saved reflection. Avoid empty buttons that only mark a task complete.

Saving a plan, trying an activity and completing an activity are distinct states. Users may stop an activity and still record a useful reaction. There is no vocational-aptitude grade. Conversation completion is always self-reported and never means an interview was automatically booked or verified.

A screen-based taster is only a small proxy, especially for practical or care work. It cannot establish whether someone likes the full physical, interpersonal or workplace experience. Keep a real-world conversation or visit available as a complementary next step; do not call a short written exercise a realistic simulation of an entire job.

## 4. Navigation and returning use

Use a small navigation model: **Explore**, **My clues**, **Next step**. The library can live under Explore. Add Settings/Data controls where discoverable; do not make export/import the main first-use CTA.

Support story deep links by public ID, meaningful Back/Forward behavior, refresh, return to an unfinished batch, and a new session without deleting the existing profile. Starting fresh with data deletion is a separate confirmed action. An unknown story ID or empty search has a useful recovery path. Private answers and notes never appear in URLs or share links.

The library must search titles, hooks and activity labels, and support simple activity filters and a clear reset. The finite guide and the library are separate modes of the same product, not mutually exclusive design alternatives.

## 5. Content is supplied, not left for the builder to invent

`data/seed_content.json` includes 12 roles, 24 complete stories, 8 activity features, work-condition features, 12 role-specific tasters, one shared conversation planner, provenance, source IDs and a content version. Use this as real input data. Do not replace it with shorter generated filler or placeholders.

The expanded catalog adds laboratory work, community health, physical therapy assistance, IT support, wholesale sales and shipping/inventory to the original six roles. This improves contrast for discovery but is still a limited sample of the labor market, not a comprehensive career finder.

All narratives are original fictional composites, approximately 146-157 words at pack preparation. Settings, feelings and schedules are invented. The official profiles support general tasks and occupational-family links; they do not verify a speaker or the balance of a particular working day. Every story has `humanReviewStatus: not_reviewed` and no worker approval.

Render the label on both list cards and full stories. The provided attribution and source/license links must remain available in a concise source drawer and Sources/About page. Do not describe editorial activity tags as scientifically established job measurements. No wages are supplied; keep pay unknown instead of making numbers up. Entry questions invite verification and are not eligibility determinations. The apprentice and coordinator titles use broader occupational-family mappings, explicitly identified in the data.

Write a content validation command that checks required fields, IDs, relationships, distinct settings, word limits from the data, context-dimension validity, source formats, activity coverage, every role's taster and visible provenance. A valid URL format is not proof of an available or accurate source. Preserve source-check provenance and human-review gaps in `CONTENT_REVIEW.md`.

## 6. Recommendations and state

Implement `docs/PRODUCT_RULES.md` as a small deterministic engine. It specifies signal scope, replacements, deduplication, internal sorting, diversity, unknowns and explanation provenance. `data/behavior_cases.json` supplies outcomes for edge cases. Use the supplied distinctive discovery activities for ranking; do not let generic supporting communication or administration make almost every career look equivalent.

Keep task interest, conditions, training willingness and current feasibility separate. Recommendations refer to the particular example, not the whole profession or the user's identity. Avoid fit percentages, talent judgments and clinical labels. If no positive evidence exists, say so and offer varied exploration.

Optional location, training budget, salary need and schedule notes belong in an end-of-session "Things to check" section. They are not active filters in this seed version because verified local job/pay data is not supplied. Label that boundary. Do not ask for these details early and then imply they influenced a match. A user may manually flag an example as conflicting with a need; that is their note, not an automatic occupational conclusion.

Continue linking to https://onetinterestprofiler.org/ for an optional deeper interest assessment, and accept known RIASEC interest areas as existing user-reported context. Keep O*NET occupational facts, the user's reported interests and the app's own task reactions distinct. Do not embed a proprietary test, rewrite licensed assessment items or combine outside scores into objective match claims.

## 7. Persistence, privacy and recovery

The core app must work without API keys or sign-in. Use a validated, versioned state document and the storage contract in `PRODUCT_RULES.md`. Save reactions, priorities, batches, comparisons, plans and check-ins. Recompute derived insights rather than importing them as truth.

Persist optional assessment context, resonance and use-in-advice choices under the additive state contract in `OPTIONAL_ASSESSMENTS.md`. Existing progress without these fields remains valid. Include the context in explicit progress backups, include only opted-in context in readable advice exports, and remove its derived feedback immediately when edited, excluded or deleted. No third-party assessment/model API is required.

Explain same-browser storage plainly. Do not claim encryption, secure account storage or cross-device sync. No remote analytics, advertising pixels, automatic note transmission or third-party profile sharing. Avoid unnecessary remote fonts or stock-photo requests. Local records can support the pilot; no researcher dashboard is included.

Validate JSON import before replacement and preserve good data on invalid input. Export must round-trip actual state and include schema/content version. Export a readable Markdown or text plan with actual reasons, unknowns and relevant next-step materials. Delete only this app's owned keys; test that refresh and another open tab do not resurrect deleted data. Handle corrupt and unavailable storage with recovery/memory-only behavior rather than silently discarding work.

## 8. Technical and visual direction

For a new project use React, TypeScript and Vite; reuse an existing suitable stack if one exists. Choose current compatible stable dependencies, runtime data validation, unit tests and browser automation. Retain a lockfile. Content, state/storage, recommendation rules and UI should have separate narrow responsibilities. A backend, authentication service, AI API, queue and CMS are not required for this release.

Create meaningful scripts with these names in a new npm project: `lint`, `typecheck`, `test:unit`, `validate:content`, `test:e2e`, `build`, and `preview`. `test:unit` must be non-watch in verification. Existing repositories may keep equivalent commands if documented. Do not make a no-op script or exclude failing code to satisfy a goal. Include a small CI workflow when compatible with the repository.

Use the supplied image as visual direction, not a literal onboarding order. Warm off-white, deep green, muted sage and amber; thoughtful editorial typography; generous spacing; short, precise copy; clear pressed/selected/focus states. Cards should feel approachable and contemporary, not like a long assessment form or a corporate slide deck. Use small, consistent activity icons rather than invented employee portraits.

Check 360px-wide mobile and a desktop viewport. Body text should be at least 16px, primary targets at least 44px, with semantic controls, contrast, visible focus, reduced-motion support, keyboard alternatives to ordering, and accessible live/save states. Long content, filters and comparisons must reflow. Do not hide a keyboard-focused control behind a sticky footer.

## 9. Verification and release

The required behavior and evidence are enumerated in `docs/ACCEPTANCE_MATRIX.md`. Add meaningful tests around the rules, data integrity and critical journey rather than every visual component. Run actual browser flows, inspect the app visually at both viewport sizes, inspect console/runtime issues, and verify exported file contents. Check the production build as well as development mode.

Prepare a static deployment configuration and `DEPLOYMENT.md` for the selected host. A Vite local preview process is not a production hosting service. Test the output build, asset paths and deep-link fallback. Use an existing authorized preview deployment if available; do not purchase services, create external accounts, publish a production site, or reuse another project's deployment target. If access is missing, finish the local build and identify the exact hosting action. Do not invent a shareable URL.

Final status must be one of:

- `READY_FOR_PILOT_REVIEW`: critical criteria pass and a shareable authorized preview has been checked. Content is still labeled illustrative and human-review status is explicit.
- `VERIFIED_LOCAL / HOSTING_BLOCKED`: local criteria pass, but a shareable preview could not be created or verified. The hosted-app outcome is incomplete.
- `INCOMPLETE`: implementation or required verification remains incomplete, including a bounded checkpoint.

None of these statuses means validated career guidance, commercial launch readiness, permission to relabel examples as interviews, or demonstrated business demand.

## 10. Builder work sequence

Inspect the repository and instructions, preserve user changes, then create a compact plan and `CHECKPOINT.md`. Implement the complete guest journey with supplied content before adding polish. Add behavior/persistence tests as those parts take shape. Correct material issues, check a production build and browser evidence, then prepare release configuration and handoff.

Do not finish after planning, scaffolding, screenshot generation or test-file creation. Continue until the acceptance evidence supports the reported status or an actual blocker remains. If a 40-evaluated-turn checkpoint is reached, save a clear resume state and mark unfinished work `INCOMPLETE`; a checkpoint is not success. Make reasonable implementation choices without repeatedly asking the founder for routine preferences.

Produce `README.md`, `VERIFY.md`, `CONTENT_REVIEW.md`, `DEPLOYMENT.md` and `CHECKPOINT.md`. The handoff should show real command exit codes, acceptance IDs, tested URL/build revision, mobile/desktop screenshots or equivalent browser evidence, data boundaries and remaining owner actions.

## 11. Founder review after the build

Try the story-first journey, the library, a role you would normally dismiss, an all-unknown profile and one taster. Ask whether the reflection makes one next decision clearer. Then test with 15-20 adults, recording concrete reasons and seven-day action outcomes without claiming causation from an uncontrolled pilot.

The original report's 60% clearer-shortlist / 40% action thresholds remain provisional founder decisions. Software completion, content credibility, user usefulness and willingness to pay are separate questions. Keep that distinction when deciding what to add next.

