# Core API guide for the screen builder (phase B2)

Everything under `src/content`, `src/rules` and `src/state` is finished and tested. Screens call it; they hold no rules of their own. `src/App.tsx` and `src/main.tsx` are placeholders for you to replace. `src/testing/` is for tests only.

## The three things you use everywhere

```ts
import { useAppState } from '../state/useAppState';
import * as actions from '../state/actions';
import { catalog, content } from '../content';

const { state, status, dispatch, store } = useAppState();
const result = dispatch(actions.answerReaction, { featureId, scope: storyId, answer: 'yes' });
if (!result.ok) show(result.error.message); // result.error = { code, message, fields? }
```

- `state` is the saved document (`AppState`, `src/state/schema.ts`). Never mutate it. Never store rankings, reasons or advice: call the rule functions during render (they are cheap and pure).
- `dispatch(action, payload)` returns `{ ok, error?, removed? }`. A refused action changes nothing. Every `error.message` is written to be shown as is.
- **Undo.** Every removal returns `removed`; pass it to the matching action to restore (table below). Only "delete everything" and "import and replace" use a confirm dialog.
- Rule functions take `state` directly (it satisfies their input types) and default to the shipped content.

## Global status (header line, caution notes, recovery screen)

`status` from `useAppState()` (`StoreStatus`, `src/state/store.ts`):

| `status.mode` | Show | Calls |
|---|---|---|
| `persistent` | "Saved on this browser" (`status.lastSavedAt`) | |
| `memory_only` (`memoryOnlyReason`: `unavailable` or `quota`) | Persistent caution note: answers are not being saved; offer the backup download | `store.exportJson()` |
| `paused` with `external.kind === 'newer_revision'` | "A newer version is open in another tab": "Load the newer version" / "Download this one" / keep this one | `store.resolveExternal('load')`, `store.exportJson()`, `store.resolveExternal('keep')` |
| `paused` with `external.kind === 'deleted'` | "Your data was deleted in another tab": accept, or keep this tab's copy | `store.resolveExternal('load')` (accept the deletion), `store.resolveExternal('keep')` |
| `recovery` (`recovery.reason`, `recovery.message`, `recovery.raw`) | Recovery screen instead of the route: "Download the raw data", "Start again" behind the delete dialog | `store.exportRecoveryRaw()`, `store.deleteEverything()` |

While `paused`, changes are kept in this tab but not written. While in `recovery`, `dispatch` is refused with `error.code === 'recovery'`.

Owned storage keys: `careerClarity:state:v1` and `careerClarity:recovery:v1` (`STATE_KEY`, `RECOVERY_KEY`, `OWNED_KEYS` in `src/state/schema.ts`). Nothing else is written. Text limits are in `LIMITS` (same file).

## Content (`src/content`)

`content` is the merged, validated catalog (24 roles, 48 stories, 24 tasters and the conversation planner). `catalog` has the lookups:

| Call | Returns |
|---|---|
| `catalog.roles()` | Roles in `broadeningRoleOrder` |
| `catalog.role(id)`, `catalog.story(id)`, `catalog.experiment(id)`, `catalog.feature(id)`, `catalog.source(id)`, `catalog.theme(id)`, `catalog.dislike(id)` | The item or `undefined` (unknown or retired id: show the "not available" state) |
| `catalog.storiesForRole(roleId)` | Both settings of a role |
| `catalog.firstStory()` | The first-visit story |
| `catalog.experimentsForRole(roleId)`, `catalog.tasterForRole(roleId)`, `catalog.conversationPlanner()` | The role's own taster, then the shared conversation planner |
| `catalog.sourcesFor(roleOrStory)` | Source records (title, url, licenseUrl, checkedAt) |
| `catalog.peopleMomentForStory(storyId)` | The story's people moment (`id`, `themeId`, `tone`, `text`) |
| `catalog.reactionTarget(id)` | A people moment or scenario by id |
| `catalog.onetForRole(roleId)` | The raw O*NET occupation (prefer `jobFacts`) |
| `catalog.outlookForRole(roleId)` | The BLS occupation record and its `soc` (prefer `roleOutlook` from `../rules/outlook`: display sentences, the fixed limit, the source line and link). Display only: never use it to suggest, sort or filter |
| `catalog.features` | All 8 activity and 10 context features (`type`, `prompt?`, `dimensionId?`) |
| `content.activityFeatures`, `content.contextDimensions`, `content.scenarios`, `content.dislikes`, `content.workplaceThemes`, `content.faithPrompt`, `content.attribution`, `content.claims`, `content.limits`, `content.onet.source` | Lists and texts as supplied |

`content.audience` is internal; do not show it. `candidateFeatureIds(story)` and `wordCount(text)` are also exported. Types: `Role`, `Story`, `Experiment`, `Feature`, `Dislike`, `PeopleMoment`, `Scenario`, `WorkplaceTheme`, `Source`, `Content` from `../content`.

`experiment.materials` is `Record<string, unknown>` and differs per taster (strings, numbers, lists, lists of rows). Render it generically; `materialsToMarkdown` in `src/state/exports.ts` shows one way to walk it. `kind` is `defect_log`, `dependency_plan`, `guided_taster` or `conversation_plan`.

## Actions (`src/state/actions.ts`)

All are used as `dispatch(actions.name, payload)`.

| Action | Payload | Notes |
|---|---|---|
| `answerReaction` | `{ featureId, scope, answer, reason?, origin?, exposure? }` | `scope` is `'global'` (`GLOBAL_SCOPE` from `../rules/engine`) or a story id. `answer`: `yes`, `no`, `not_sure`, `skipped`. Saves at once; one answer per `(scope, featureId)`. |
| `setReactionReason` | `{ featureId, scope, reason }` | The optional why after No. Reasons: `dislike_activity`, `dislike_condition`, `unfamiliar`, `skill_gap`, `different_setting`, `practical_constraint`, or `null`. Closing the why prompt needs no call. |
| `clearReaction` | `{ featureId, scope }` | "Clear answer". Returns `removed` (the signal). Undo: `restoreReaction({ signal: removed })`. |
| `applyGenerally` | `{ featureId, storyId }` | "This applies generally". |
| `addPriority` / `removePriority` / `movePriority` | `{ featureId, position? }` / `{ featureId }` / `{ featureId, direction: 'up' \| 'down' }` | Max 3. `movePriority` past an end is refused with `error.code === 'at_end'` (keep the button focusable). `removePriority` returns `{ featureId, position }` for `addPriority`. |
| `startBatch` | `{ entryStoryId? }` | With `entryStoryId` (the first set): the batch holds that story only, plus `pending: 2`. The other two are chosen once, when the person moves on, then frozen. Without it: three stories chosen and frozen at once. |
| `fillBatch` | `undefined` | Chooses the pending stories now, from the answers as they stand. Use it if a screen needs the full set before the person moves on ("What is next?"). Does nothing to a filled or ended batch. |
| `markStoryViewed` / `markStoryCompleted` | `{ storyId }` | Call `markStoryViewed` when any story page opens. `markStoryCompleted` also fills a pending batch, so read the next story id from the store after dispatching it (`store.getSnapshot().state`), not from the batch you rendered. |
| `swapBatchStoryAction` | `{ storyId }` | "Not for this batch". Returns `removed` for `restoreBatchStory(removed)` (Undo; refused once that position changed again). |
| `endBatch` | `undefined` | "Stop here" / end of the set. |
| `toggleDislike` | `{ dislikeId, ticked? }` | Saves as ticked. |
| `addOwnDislike` / `editOwnDislike` / `removeOwnDislike` | `{ text, id?, position? }` / `{ id, text }` / `{ id }` | `removeOwnDislike` returns `{ id, text, position }` for `addOwnDislike`. |
| `setWorkplaceReaction` / `clearWorkplaceReaction` | `{ id, answer, note? }` / `{ id }` | `id` is a people moment or scenario id. `answer`: `draining`, `fine`, `energizing`, `not_sure`. `clear` returns `{ id, answer, note? }`. |
| `setComparison` | `{ storyIds }` (0 to 2) | |
| `addDirection` / `removeDirection` | `{ roleId, position? }` / `{ roleId }` | A fourth is refused: `error.code === 'max_directions'`, message "You can choose up to three directions." |
| `saveExperiment` | `{ experimentId?, roleId?, status?, responses?, takeaway?, date?, description?, conversation? }` | Saves a plan (`planned`) or starts (`status: 'in_progress'`). One record per experiment and role. Omit `experimentId` and give `description` for a step the person describes. |
| `updateExperiment` | `{ id, responses?, takeaway?, date?, description?, conversation? }` | `responses` keys are question indexes (`"0"`, `"1"`) or your widget's own keys. `date` is `YYYY-MM-DD`; `''` clears. |
| `revealExample` | `{ id }` | Remembers that the example approach was opened. Never changes the status. |
| `setExperimentStatus` | `{ id, status }` | `planned`, `in_progress`, `tried`, `completed`, `stopped`. An in-app exercise with nothing written cannot be `completed` (`error.code === 'nothing_written'`). |
| `removeExperiment` | `{ id }` | Returns the record for `restoreExperiment({ record })`. |
| `saveAssessment` | `{ framework, input }` | `framework`: `workingGenius`, `myersBriggs`, `cliftonStrengths`, `onetInterests`. Validates; on error nothing changes and `error.fields` is `[{ field, code, message }]` for inline display. Input shapes: `WorkingGeniusInput`, `MyersBriggsInput`, `CliftonStrengthsInput`, `OnetInterestsInput` in `../rules/assessments`. `useInAdvice` defaults to false. |
| `setAssessmentUse` | `{ framework, useInAdvice }` | Include or leave out of the reflection. |
| `deleteAssessment` | `{ framework }` | Also removes the hide choices for that result's advice items (`framework:<framework>:...`). Returns `removed` (`DeletedAssessment`: `{ framework, record, hiddenAdviceIds? }`); pass it whole to `restoreAssessment` for Undo. Saving a result with changed content also drops its hide choices; switching `useInAdvice` does not. |
| `hideAdvice` / `unhideAdvice` | `{ id }` | Advice item ids from `composeReflection`. |
| `setNote` | `{ key, text }` | `key` is a story id or `'general'`. Empty text removes it and returns `{ key, text }`. |
| `setPracticalNote` | `{ field, text }` | `field`: `location`, `pay`, `training`, `schedule`. |
| `toggleStoryFlag` | `{ storyId }` | The person's own "conflicts with a need" flag. |
| `setFaithNote` | `{ text }` | |

Store-level (not actions): `store.deleteEverything()`, `store.exportJson()`, `store.previewImport(text)`, `store.applyImport(preview)`.

## By route

### `/` Explore
- First story: `catalog.firstStory()`. Render it complete before any question.
- Current batch: `state.batches.find((b) => b.id === state.currentBatchId)`. Fields: `storyIds` (frozen), `slots` (`entry`, `supported`, `broadening`, `fallback`), `sparseEvidence` (true: say plainly there is no evidence of a preference yet), `viewedStoryIds`, `completedStoryIds`, `pending?` (how many stories are not chosen yet; absent once the set is filled, and on every set saved before this field existed). Show progress out of `storyIds.length + (batch.pending ?? 0)`. "Pick up where you left off" when it exists and has no `endedAt`.
- Start: `dispatch(actions.startBatch, { entryStoryId })`. New set later: `dispatch(actions.startBatch, {})`.
- Worth a look: `worthALook(state)` from `../rules/taskmix` returns `{ items, notEnoughYet }`; each item has `roleId`, `storyId`, `reasons` (`kind: 'reaction' | 'eases'`, `text`, `chip?`), `headsUps`, `tension`. There is no score to show, by design.

### `/story/:id`
- `catalog.story(id)`; `undefined` means "That example is not available."
- On open: `dispatch(actions.markStoryViewed, { storyId })`.
- Reactions to each `story.activities[]` item: `answerReaction` with `scope: story.id`, `featureId: activity.featureId`, `origin: { kind: 'activity', id: activity.id }`. Current answer: `effectiveSignal(state.signals, featureId, story.id)` from `../rules/engine` (its `scope` tells you whether it is this story's answer or the general one).
- "What you have said so far": `storyRecap(story, state)` from `../rules/recap` returns one entry for every current answer in this story, in story order: `{ kind: 'activity', activityId, featureId, label, answer, reason, general, signalId, text }` for each answered activity (`general: true` when the general answer applies here; Not sure and Skip are included) and `{ kind: 'people_moment', momentId, answer, note?, sourceId, text }` last. Render `text`. Use this for the recap, not `explainStory`, which keeps at most two reasons and one tension.
- Reasons and notes: `explainStory(story, state)` returns `standing` (`supported`, `contrast`, `unscored`), `positives` (max 2), `tension`, `unknowns`, `supportingLikes`, `contextNotes`, each with ready `text`. Use positive wording only when `standing === 'supported'`.
- People moment: `catalog.peopleMomentForStory(story.id)`; reaction in `state.workplaceReactions?.[moment.id]`; save with `setWorkplaceReaction`.
- Job facts: `jobFacts(story.roleId, state.dislikes?.ticked)` from `../rules/taskmix` returns `facts[]` (`text`, `share` for the bar, `n`, `date`, `relatedDislikeIds`), `topActivities`, `sourceLine`, `broaderMappingLine` (show when not null), `mappingNote`, `sampleNote` (show once by the source line), `attribution`, `licenseUrl`. Facts tied to a ticked dislike are already first. Null only for an unknown role.
- Heads-up and eases notes: `roleTaskMixNotes(story.roleId, state.dislikes?.ticked ?? [])` returns `{ headsUps, eases }`; each has `said` and `fact` (render as two sentences), `chip`, `share`. Empty lists mean render nothing.
- Batch progress and next: positions from the batch; `markStoryCompleted`, then the next id in `storyIds`; `swapBatchStoryAction` for "Not for this batch".
- Sources: `catalog.sourcesFor(story)`, `story.provenanceLabel`, `story.humanReviewStatus`, `role.mappingKind`, `role.mappingNote`.

### `/library`
- `catalog.roles()` and `catalog.storiesForRole(role.id)`; search titles, hooks and activity labels yourself; filter by `story.activities[].featureId` against `content.activityFeatures`.
- "You reacted to this": any `state.signals` with `scope === story.id`. Heads-up chips: `roleTaskMixNotes`.

### `/questions`
- Step 1, activity prompts one at a time: `content.activityFeatures` (`prompt`); `answerReaction` with `scope: 'global'`, `origin: { kind: 'prompt', id: feature.id }`. Skip is `answer: 'skipped'`.
- Step 2, work conditions: `content.contextDimensions[].features`; `answerReaction` with `scope: 'global'`, `origin: { kind: 'context', id }`.
- Step 3, dislikes: `content.dislikes` grouped by `group` (`task`, `condition`, `people`); `state.dislikes?.ticked`, `state.dislikes?.own`; `toggleDislike`, `addOwnDislike`, `editOwnDislike`, `removeOwnDislike`.

### `/scenarios`
- `content.scenarios` (`id`, `title`, `text`, `tone`, `themeId`); `state.workplaceReactions?.[id]`; `setWorkplaceReaction`, `clearWorkplaceReaction`.

### `/clues` My clues
- Summary: `summarizeInsights(state)` from `../rules/engine` returns `wanted`, `concerns`, `mixed`, `questions`, `unknown` (each `Insight` has `label`, `status`, `entries[]` with ready `text`, `signalId`, `scope`, `storyId`), plus `hasPositiveEvidence`, `hasUsableEvidence`, `unavailable`.
- Priorities: `state.priorities`; candidates from `eligiblePriorityFeatureIds(state.signals)`; `addPriority`, `movePriority`, `removePriority`.
- Dislikes: as in `/questions` step 3.
- Results you already have: `state.assessmentContext?.[framework]`; labels and options from `assessmentConfig` in `../rules/assessments` (`frameworks.workingGenius.types`, `frameworks.myersBriggs.sourceChoices`, `frameworks.cliftonStrengths.themes`, `frameworks.onetInterests.areas`, `resonanceValues`, `copy`); one attributed sentence per saved result from `describeAssessment(framework, record)`; `saveAssessment`, `setAssessmentUse`, `deleteAssessment`. `INTEREST_PROFILER_URL` is the external link to keep offering.
- Practical notes: `state.practicalNotes`; `setPracticalNote`. Label them "Things to check"; they filter nothing.
- Historical records: `findUnavailableReferences(state)` from `../state/serialize`.

### `/compare`
- Candidates: `comparisonCandidates(state)` from `../rules/compare`. Fewer than two: offer more examples, a single-direction plan, or finishing.
- Columns: `compareStories(state.comparison, state)` returns one column per id (`activities`, `setting`, `possibleAttraction`, `possibleTension`, `importantUnknowns`, `entryQuestion`, `nextExperiment`), or `null` for an id that no longer exists. Save the choice with `setComparison`.

### `/reflection`
- `composeReflection(state)` from `../rules/reflection` returns `sections` (`id`, `title`, `items`), `items`, `overview`, `overviewWordCount`, `stillUnknown` (list once), `sparse`, `purposeNote`.
- Show `overview` first (split on a blank line into up to four short paragraphs), with the sections below it as the detail. It is built only from visible items, in their own words, and is never padded.
- Provenance kinds: `direct_reaction`, `user_reported_framework`, `user_resonance_or_note`, `occupation_evidence`, `editorial_reflection_prompt` ("A question to consider", always a question) and `app_note` ("A note from Career Clarity": the suggested next step and the plain statements that there is nothing to report yet).
- Wording rule: an answer given inside a story is quoted by the activity label the person saw (`shownLabel(signal)` from `../rules/engine`; falls back to the category, unquoted, if the activity is gone); a general answer by its prompt label. People reactions are named by what was shown (`reactionTargetName(target)` from `../rules/workplace`: the scenario title, or "the people moment in the X example"), never by the theme label.
- Ids: statements that gather several answers or quote editable words end in a hash of their text (`drained:ticked:<hash>`, `reaction:unclear:<hash>`, ...), so a hidden one shows again when what it says changes. Always take ids from the items; never hard-code one. Stable by design: per-answer ids (`reaction:yes:<featureId>`), `framework:*`, `worth_a_look:<roleId>`, `interview:<themeId>`, `faith:prompt`, `faith:note`.
- Each `AdviceItem`: `id`, `section`, `kind` (label with `PROVENANCE_LABELS[kind]`), `text`, `basis?` (the "because you said" line for interview questions), `sourceIds`, `roleId?`, `storyId?`, `experimentId?`, `optional?`, `hidden`. Hide and show with `hideAdvice` / `unhideAdvice`; skip hidden items when rendering and offer a way to bring them back.
- Section ids in order: `your_actual_reactions`, `what_drained_you`, `optional_framework_context`, `agreements_and_tensions`, `work_conditions_to_test`, `interview_questions`, `directions_to_explore`, `one_next_step`, `faith_prompt`.
- Directions: `state.directions`; `addDirection`, `removeDirection`. Faith note: `state.faithNote`; `setFaithNote`. The prompt text is the `faith:prompt` item (or `content.faithPrompt`).
- Interview questions on their own: `interviewQuestions(state)` from `../rules/workplace`.
- Print: `window.print()`; nothing in the core.

### `/next` Next step
- Options for a role: `nextStepOptions(roleId)` from `../rules/compare`.
- Saved steps: `state.experiments` (`status`, `mode`, `date`, `takeaway`, `conversation`, `revealed`). Labels: `EXPERIMENT_STATUS_LABELS`, `EXPERIMENT_MODE_LABELS` from `../rules/reflection`.
- `saveExperiment`, `updateExperiment`, `setExperimentStatus`, `removeExperiment`.

### `/taster/:experimentId/:roleId`
- `catalog.experiment(experimentId)` and `catalog.role(roleId)`; unknown ids get the same recovery as an unknown story. Check `experiment.roleIds.includes(roleId)`.
- On start: `saveExperiment({ experimentId, roleId, status: 'in_progress' })`, then find the record with `state.experiments.find((r) => r.experimentId === experimentId && r.roleId === roleId)`.
- Save typing with `updateExperiment({ id, responses: { '0': text } })`; reveal with `revealExample`; finish with `setExperimentStatus` (`tried`, `completed` or `stopped`) and `updateExperiment({ id, takeaway })`.

### `/settings`
- Backup: `store.exportJson()` (download as `.json`).
- Readable exports from `../state/exports`: for "Download as a text file" use `readableExportText(state, new Date().toISOString())` and save it as `.txt` (`text/plain`): plain headings, hyphen lists, no Markdown syntax, the overview first, and where each section comes from said once. `readableExportMarkdown` (and `planMarkdown` / `reflectionMarkdown` separately) give the same content as Markdown.
- Import: `const preview = store.previewImport(text)`. If `!preview.ok`, show `preview.message` inline (codes: `too_large`, `invalid_json`, `not_a_backup`, `unsupported_version`, `wrong_shape`). Otherwise open the replace dialog with `preview.current` and `preview.incoming` (counts and `updatedAt`), mention `preview.unavailable.count` if above 0, and call `store.applyImport(preview)` on confirm. Cancel calls nothing.
- Delete: `store.deleteEverything()` after the confirm dialog. `summarizeState(state).isEmpty` (from `../state/serialize`) tells you whether there is anything to delete: it is true only when the document holds nothing at all apart from its version, revision and timestamp, whatever the counts say.

### `/about`
- `content.attribution`, `content.claims`, `content.sources`, `content.onet.source` (`name`, `databaseVersion`, `url`, `licenseUrl`, `licenseTermsUrl`, `attribution`, `modifications`, `retrievedAt`), each role's `occupationCode`, `mappingKind`, `mappingNote`. Assessment owner links: `assessmentConfig.frameworks.*.sourceUrls`.

## Rules you must not break in the UI

- No number about the person anywhere. `evaluateStory(...).compatibility` exists for sorting only; never render it.
- A heads-up is two sentences (`said`, then `fact`). Roles with heads-ups stay visible everywhere.
- Text typed by the person (`notes`, own dislikes, takeaways, assessment notes) is rendered as text, never as HTML.
- Nothing private goes into a URL: routes carry public ids only.
- Editing an answer must not reorder the batch on screen: read story order from the batch, not from `rankStories`.
