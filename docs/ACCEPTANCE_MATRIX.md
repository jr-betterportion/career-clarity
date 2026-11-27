# Acceptance matrix and evidence standard

No implementation or tests have been executed by this context pack. These are requirements for the future builder. The provided data has been structurally checked during pack preparation; that does not establish app behavior or psychometric validity.

Revision 3 adds optional existing-results intake and synthesized personal advice in A01-A10, using `OPTIONAL_ASSESSMENTS.md`, `assessment_context.json` and `assessment_cases.json`. The original activity-based rules remain intact.

## Product behavior

| ID | Scenario | Required observable outcome |
| --- | --- | --- |
| P01 | First visit | A complete story can be read without sign-in or questions; library and guided next action work. |
| P02 | Guided exploration | A batch has three distinct roles, visible progress, working activity reactions and a clear ending. |
| P03 | Optional questions | A user can skip any question and dismiss why prompts without losing the initial reaction. |
| P04 | Unknown profile | All Not sure/Skip produces varied exploration, no fabricated likes and no forced career selection. |
| P05 | No vs unfamiliarity | A No is respected as scoped negative interest without requiring why; a clarified unfamiliarity/skill-gap reason contributes no negative activity evidence. Neither becomes an inability judgment or silent career exclusion. |
| P06 | Answer edit | Yes -> Not sure removes the old positive explanation and stale priority influence. |
| P07 | Story-specific override | A contextual answer affects that story, while another story can retain the global answer; no duplicate counting. |
| P08 | Ranking and priorities | Results follow documented discovery features, normalization, tie-breaks and weights; changing priority order has the expected effect. Generic supporting tasks do not create unsupported role suggestions. |
| P09 | Stable session | An edit updates insights without moving the current cards; refresh restores the frozen batch. |
| P10 | Library and setting contrast | Search/filter/reset work; another setting of one role can be inspected; no misleading exact occupational mapping. |
| P11 | Comparison | Two chosen directions use the same headings; none/one selected offers a useful continuation, not a fake pair. |
| P12 | Uncertain ending | A user who likes nothing can finish with an unknown and a question/action; this is not called a failed assessment. |
| P13 | Relevant tasters | Every role opens its supplied taster and conversation option; no unrelated exercise substitution. |
| P14 | Investigation and coordination | Both richer widgets accept real inputs, reveal an example, save reflection, and distinguish attempt from a plan. |
| P15 | General taster renderer | Supplied materials/questions render safely; responses, reveal state and takeaway survive navigation/reload. |
| P16 | Conversation check-in | Plan, tried and self-reported completion differ visibly and in export; no claim of a booking or verified interview. |
| P17 | Practical notes | Location/pay/training notes appear as things to check; no claim that missing data satisfied those needs. |
| P18 | Navigation | Direct public story links, unknown IDs, Back/Forward, new session and resume have recoverable behavior; private state stays out of URLs. |

## Content and integrity

| ID | Scenario | Required observable outcome |
| --- | --- | --- |
| C01 | Seed validation | The complete supplied catalog is imported and validated; no missing role, variant, source, feature or experiment reference. Counts come from the actual data. |
| C02 | Word limits and contrast | All narratives respect the seed limits and each role has two distinct settings. Activities, purpose, reward, hard part and variation remain populated. |
| C03 | Provenance | Illustrative labels appear on cards and details; source/license and modification disclosure are accessible. No fake names, portraits, companies, approval or salaries. |
| C04 | Human review | Pending human review and broader occupation mappings are explicit. Code/schema checks are not described as worker validation. |
| C05 | Coverage | All activity features appear in useful original prompts and at least one story; tasters are relevant to every role. |
| C06 | Updated content | Unavailable IDs remain recoverable historical references and do not crash, mutate into another story or cause quiet data loss. |

## Data and privacy

| ID | Scenario | Required observable outcome |
| --- | --- | --- |
| D01 | Refresh/resume | Reactions, priorities, current batch, comparison and plan/check-in remain intact. |
| D02 | JSON round-trip | Export, clear and import reproduce meaningful state; compare actual downloaded contents with the restored state. |
| D03 | Bad import | Invalid JSON, wrong shape, unsupported version, oversized input and canceled replacement leave valid data unchanged. |
| D04 | Readable export | Download contains actual reasons, unknowns, role-relevant next-step materials and accurate status, not placeholders. |
| D05 | Storage denied/quota | App remains usable in memory; it visibly reports that progress is not durably saved and export works. |
| D06 | Corrupt stored value | App offers recovery, preserves recoverable raw data and does not overwrite it with an empty default state. |
| D07 | Delete own data | All app-owned state/recovery keys disappear across reload; unrelated local-storage keys remain. |
| D08 | Another tab | Newer known state is not silently overwritten; deleting in one tab does not auto-resurrect data from the other. |
| D09 | Text and network | Imported notes render as text; no notes/preferences/contact details in URLs, logs, analytics or third-party requests. |

## Design, runtime and deployment

| ID | Scenario | Required observable outcome |
| --- | --- | --- |
| Q01 | Mobile + desktop | Inspect the working app at 360px width and desktop; no clipped controls, horizontal overflow or focus hidden by overlays. |
| Q02 | Keyboard/accessibility | Core path, reaction choices, filters, priority/task ordering, modals and exports are usable by keyboard with meaningful labels and visible focus. |
| Q03 | Runtime | No material console errors, broken assets, unhandled exceptions or dead controls on core routes. |
| Q04 | Automation | Lint, typecheck, unit tests, content validation, browser tests and production build run with actual exit codes. No fake/no-op checks or weakened failing criteria. |
| Q05 | Production-like build | Serve and inspect built output; direct-route refresh and asset paths work. Development success alone is insufficient. |
| Q06 | Hosted preview | If an authorized target exists, verify the shareable preview and core path there. Missing access is reported as hosting blocked, not a made-up URL or completed hosted outcome. |
| Q07 | Handoff | README, VERIFY, CONTENT_REVIEW, DEPLOYMENT and CHECKPOINT describe actual behavior, assumptions, evidence, gaps and resume steps. |

## Optional existing results and personal reflection

| ID | Scenario | Required observable outcome |
| --- | --- | --- |
| A01 | Skip everything | The full journey and useful personal advice work without assessment results; no penalty, purchase requirement or invented type. |
| A02 | Working Genius intake | Genius/competency/frustration groups accept valid partial results, reject duplicate/overlapping types and never infer unentered groups. A reported frustration is not treated as inability. |
| A03 | Myers-Briggs-style intake | Valid codes normalize; unknown provider and suffix metadata remain attributed correctly; invalid input cannot erase other valid state. No type automatically promotes/excludes a role. |
| A04 | StrengthsFinder/CliftonStrengths | Known themes and supplied order persist, partial/top-five/full entries work, duplicates are rejected, and omitted/lower-ranked themes are not labeled weaknesses. |
| A05 | O*NET interests | Optional RIASEC areas preserve known order/source and partial input. They stay distinct from occupational facts and other frameworks; no raw-score invention or blended scales. |
| A06 | Synthesized advice | Actual reactions, opted-in context, agreements/tensions, conditions, selected directions and a relevant next step are connected with attributable evidence. A result list or generic type paragraph alone fails. |
| A07 | Disagreement and sparse data | Conflicting results/reactions remain visible as possibilities to test; framework-only/all-unknown input produces questions and exploration, not fabricated observed strengths or career certainty. |
| A08 | Ranking boundary | Holding direct signals fixed while changing assessment context leaves candidate scores/order/frozen batch unchanged. Reflection questions may change. A new preference requires a separate explicit answer. |
| A09 | Update, exclusion and privacy | Save/refresh/edit/exclude/delete regenerates advice correctly with no stale framework claims. Progress backup round-trips context; readable advice uses only opted-in context; app deletion removes all of it, without third-party transmission. |
| A10 | Compatibility and real browser flow | Legacy version-1 progress without assessment fields imports intact. A browser run demonstrates optional intake -> changed personal reflection -> edit/exclude/remove, alongside a complete all-skipped path. |

## Required evidence portfolio

Use unit tests for recommendation invariants and state validation; integration tests for serialization/storage/recovery; and a compact set of end-to-end browser scenarios covering the primary path and critical failures. Browser scenarios can cover several matrix IDs. Do not create one shallow snapshot test per row or optimize toward an arbitrary coverage percentage.

Use `data/behavior_cases.json` as independent expected behavior, not as a test implementation to copy blindly. Add application-level checks around those rules. Verify both a normal user journey and a sparse/all-unknown journey. Exercise real file downloads and imports, not just mocked button events.

Also use `data/assessment_cases.json` for the optional intake and advice scenarios. Check each reflection's source category and actual referenced input, as well as the user-visible wording. A disclaimer does not excuse an otherwise objective or unsupported personality/career claim. Inspect one supportive and one conflicting-results example manually.

For visual evidence, capture first story, a reflected state, comparison, a relevant taster and a saved next step at mobile/desktop sizes. Inspect the screenshots; their existence alone is not visual QA. Check keyboard behavior and a small automated accessibility scan or equivalent targeted audit; an automated pass alone does not prove accessibility.

`VERIFY.md` should map matrix IDs to command/test names and actual results. Mark unrun checks as unrun, not passed. Include the tested code/build revision and actual URL. Work is incomplete if a critical workflow fails even while the build compiles. There is no claim in this pack that the app has already passed any of these gates.

