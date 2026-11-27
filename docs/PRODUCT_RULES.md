# Product rules: deterministic behavior and data contract

Revision 3. These rules implement an editorial exploration heuristic, not a validated assessment or prediction model. The seed content and behavior fixtures are inputs, not implementation code. `OPTIONAL_ASSESSMENTS.md` adds optional existing results and attributed personal reflection; those results do not automatically change these ranking rules.

## 1. State and journey

Represent these independently: profile signals, ranked priorities, sessions/batches, saved comparisons, optional assessment context, experiment plans, attempts/check-ins and optional notes. A batch has an ID, frozen story IDs, viewed/completed positions and a content version. A session may finish with a plan, with useful uncertainty, or without a chosen career. Final personal advice can use opted-in existing assessment results as explicitly attributed reflection prompts under `OPTIONAL_ASSESSMENTS.md`.

The minimum state transitions are: first story -> optional preferences -> remaining batch -> reflection -> optional comparison -> relevant experiment or uncertainty ending -> saved next step/check-in. The library can enter/leave this path without losing state. Do not require every transition to complete a single session. Save an answer before showing an optional why prompt. Dismissing why must not erase the answer.

New batch means a new batch record while retaining the profile and earlier plans. Start fresh means confirmed data deletion. Resume means restoring the frozen batch and appropriate place, not rerunning selection on refresh. A story missing after a content update becomes an unavailable reference with a way back to Explore; do not crash or silently attach old reactions to a different story.

## 2. Signals and feature identity

Use feature IDs defined in `seed_content.json`. Activity and work-condition preferences share stable IDs but retain their feature type. A story's candidate feature set is the deduplicated union of its `discoveryActivityFeatureIds` and context feature IDs. The discovery activities are the supplied editorial choices for the example's distinctive work. Generic supporting activities remain available for reflection but must not make every occupation rank as a fit for communication or organization. For a particular story, there is at most one value per context dimension. These tags are editorial descriptions, not measured task frequencies or validated occupational scores.

Preserve reactions to supporting activities and show them in My clues. If a user likes only such an activity, say something like "You liked the conversation in this example; investigation is still unclear." Do not turn that into a supported ranking reason for the whole example. A positive work-condition preference can explain why a setting was shown, but must not imply that its main tasks are liked. Use discovery activities, not generic supporting tasks, for the diversity distance below.

Each signal stores a stable ID, feature ID, scope (`global` or one story ID), answer, optional reason, optional exposure, timestamp/revision and originating prompt/activity ID. Retain original responses for display and provenance. Free-text notes never generate features, constraints or conclusions automatically.

Assessment labels and their editorial reflection associations never create preference signals. They may support attributed questions and tentative personal reflections; notes can appear as the user's own words. Only a separate explicit user answer can add or change a structured preference. Keep optional-context provenance separate from the evidence used to calculate a candidate score.

`yes` supports a preference. A `no` with no reason, `dislike_activity` or `dislike_condition` is self-reported negative interest in the selected feature and current scope. Respect the initial answer without making the person justify it. If a user clarifies the reason as `unfamiliar`, `skill_gap`, `different_setting` or `practical_constraint`, that becomes a question/tension rather than negative evidence about the activity itself. Offer this clarification without forcing it. `not_sure`, `skipped`, missing and cleared answers are unknown, not dislike. No answer, with or without a reason, establishes inability or permits silent exclusion of a whole career.

Original activity prompts are global. A reaction within a story is story-specific by default. A user may explicitly choose "This applies generally" to save a global preference. Do not silently turn a dislike of one workplace into a global career dislike.

## 3. Replacement, scope and mixed reactions

The logical answer key is `(scope, featureId)`. Editing replaces the current answer for that key. Do not accumulate votes each time the same person clicks or rereads a card. When loading older duplicate records, pick the newest revision/timestamp; use stable signal ID as the final tie-breaker. Preserve source provenance, but count only one current answer per key.

For a candidate story and feature, use an explicit current signal for that story if present, including an explicit unknown/cleared signal. Otherwise use the global signal. Do not average conflicting general and story-specific answers into a fake single trait. Other stories still use the general answer. Display an appropriate contextual note such as "Your reaction differs in this example."

An insight summary may therefore show a mixed/context-dependent reaction. Changing Yes to Not sure must remove the old positive reason immediately. Removing a story-specific override explicitly allows the global answer to apply again; selecting Not sure retains a contextual unknown. Keep these UI actions distinct.

## 4. Priorities

Rank up to three current explicit preferences, whether wanted or avoided. Eligible items already have a usable Yes or No interest signal under the rules above. Not sure and unsupported notes are not ranked as if they were strong preferences; they belong in questions to investigate. All-unknown input can skip priorities.

Use weights 4, 3, 2 for priority positions 1, 2, 3 and 1 for an unprioritized feature. Reordering priorities changes weighting, not the answer itself. An answer that becomes unknown or otherwise unusable for ranking removes that feature from the active priority list while retaining no stale ranking influence. Buttons or select controls must support reordering without dragging.

## 5. Internal ranking

For each unique candidate feature with usable effective evidence, set value +1 for Yes or -1 for a usable No interest signal, and apply its priority weight. Ignore unknown/unfamiliar/skill-gap evidence in the calculation. Let:

`compatibility = sum(weight * value) / sum(weight)` over those usable candidate features only.

If the denominator is zero, the candidate is unscored/unknown, not a numeric perfect or bad match. Keep a separate count of usable features and their source IDs. Priority weights and this formula are design choices; do not expose the number as an accuracy, aptitude, percentile or success probability.

For supported suggestions, order positively scored candidates by compatibility descending, usable feature count descending, then the supplied broadening-role order and story ID. For any role, show at most one variant in a guided batch. Prefer its highest-ranked eligible variant; stable story ID breaks an exact variant tie. All-positive candidates can tie even if one has more total unknown features; use evidence count as the specified tie-breaker, never an invented statistical confidence claim.

Unknown candidates are possibilities to explore, not endorsed fits. Nonpositive-scored candidates may be shown deliberately as contrasts but must not receive positive-match language. If no positive candidate exists, fill from a varied editorial fallback and explicitly state that the app does not yet have evidence of a preference. Do not automatically exclude roles based on a single negative reaction.

Every reason needs an actual effective signal ID plus the feature and story it supports. Output at most two positive reasons, one relevant tension, and visible unknowns; do not fabricate reasons merely to fill slots. Explain the candidate setting, not the person's identity. Explanations recompute after edits; a batch's frozen story IDs do not.

## 6. Batch diversity and limited exposure

The first visit shows the first story from `broadeningRoleOrder` immediately, without saying it is personalized. Once entered, include that story in the current three-story batch. After an optional preference step, fill remaining slots from supported candidates and a broadening candidate, retaining distinct role IDs. If there are not enough supported candidates, use honest fallback wording.

For a later batch, choose up to two supported candidates from distinct roles. For a broadening slot, choose a not-yet-selected role with greatest distance between its discovery-activity set and the union of the selected stories' discovery-activity sets. Use Jaccard distance: `1 - intersection_size / union_size`. Empty union has distance 0. Break ties using supplied role order then story ID. Do not include work-condition tags or generic supporting activities in this diversity distance.

Prefer unseen stories for new batches when choices are otherwise equal. After a full pass, revisiting is allowed. Exposure is not evidence of liking. A "Not for this batch" action changes only the current batch selection and records no global dislike. Manual library search and changing a setting remain available regardless of suggestions.

## 7. Practical context and outcomes

Pay, location and training notes are personal questions to check, not active automatic matching inputs in this content version. Missing pay never satisfies a salary need. A broad occupation code does not establish a particular job's credentials, salary or legality. Use source links and explicit unknowns rather than pretending those checks are complete.

Experiment state is `planned`, `in_progress`, `tried`, `completed` or `stopped`. Preserve a takeaway and optional date. A saved plan is not completion. Viewing an example approach is not completion. A user confirms an attempt/completion after interacting and can record that they stopped. Distinguish an in-app exercise, a self-reported independent activity and a self-reported conversation in exports.

Match experiments by `roleIds`. The shared conversation planner applies to every role. Do not offer an irrelevant taster simply because it is one of the two richer interactive widgets. Every role already has a supplied guided taster with all its materials, two questions and an example approach.

## 8. Persistence and schema

Use app state schema version 1 and a separate content version. The primary storage key is `careerClarity:state:v1`; a recovery key, if needed, is `careerClarity:recovery:v1`. Document any additional owned keys explicitly. Store an app identifier, schemaVersion, contentVersion, revision, updatedAt and the state collections. Do not store the whole seed catalog redundantly in participant state.

Add the optional, separately versioned `assessmentContext` collection described in `OPTIONAL_ASSESSMENTS.md`. A version-1 state without it remains valid and defaults to null/empty optional context. Keep valid reactions/plans intact when adding the fields. Edits, use-in-advice switches and deletion invalidate corresponding reflection output. App-wide export/import, recovery and deletion include the new data.

Validate on load and import. Recompute derived ranking/insights from current signals; never trust imported recommendation explanations. Validate feature/story/experiment IDs against content, preserving unavailable references as recoverable historical records. Render text safely. Reject unsupported schema versions with a helpful message rather than interpreting them as the current shape.

Invalid JSON, wrong shape or oversized input must not overwrite valid current data. Apply a documented reasonable import size limit and bound text lengths; the app's own supported exports must round-trip within those bounds. Unknown metadata must not become executable HTML or alter ownership keys. Require a clear replacement decision before importing over existing progress. Cancel is a no-op.

If browser storage is unavailable or quota is exceeded, keep the working state in memory, show that it is not durably saved, and offer export. If stored data is corrupt, retain its raw recoverable value and enter a recovery state before writing; do not immediately overwrite it with empty defaults. Offer raw recovery export or confirmed reset. Deletion removes both normal and recovery owned keys.

Listen for relevant cross-tab storage changes. At minimum, detect a newer revision and offer to load it or export the current draft; do not silently overwrite another tab's newer known revision. Detect deletion and prevent an old tab from automatically repersisting removed data. This is not a distributed merge or secure account system; document simultaneous editing limits honestly.

Use a consistent serialization of dates/timestamps and localize display. Save human-entered next-step dates as date-only values where appropriate so timezone conversion cannot move them to a different day.

## 9. Export and sharing

JSON exports contain schema/content versions and actual participant state, not private application configuration or invented metrics. A readable plan includes selected examples, exact attraction/tension/unknown reasons, source links, relevant taster materials/questions or conversation plan, and current completion status. Mark all self-reported outcomes accordingly.

A readable personal-advice export also includes the attributed assessment context the user elected to use, relevant tentative reflections and visible uncertainties. A full progress backup may include excluded-but-saved context, with that choice visible; deleting a record removes it from subsequent exports. Preserve original result source labels and never export a self-reported type as a verified trait or a generated aptitude measurement.

Public story links can contain only public IDs. Notes, preferences, dates and contact text are not placed in URLs, analytics, console logs, crash messages or third-party calls. No automatic invitation, email, booking or reminder integration is included.

## 10. Terminology and language

Prefer "worth exploring", "in this example", "you said", "still unclear" and "a question to test". Avoid "perfect career", "your true type", "scientifically matched", "you lack the talent", "guaranteed fit" and "everyone like you". A common reaction or source-backed occupational fact is not a claim about all workers.

Keep provenance concise and visible, with details available when opened. Product pages should explain information that helps a user choose, not expose internal score weights, database field names or test architecture.

