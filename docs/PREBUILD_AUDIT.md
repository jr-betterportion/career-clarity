# Thorough prebuild audit

## Revision 3 clarification - 13 November 2026

The founder has now explicitly requested **optional intake of existing Working Genius, Myers-Briggs/MBTI-style, CliftonStrengths/StrengthsFinder and O*NET interest results in the first release**. These support more comprehensive personal advice without objective claims about traits, ability or career suitability. This is a confirmed feature request; the earlier guest-first/story-first/content assumptions remain separate.

The current pack adds `docs/OPTIONAL_ASSESSMENTS.md`, `data/assessment_context.json` and `data/assessment_cases.json`, and updates the brief, project instructions, goal, source register and acceptance matrix. Users can skip, enter partial results, say what resonates, edit/exclude/delete a framework and receive a synthesized reflection that connects actual reactions, optional context, tensions, working conditions, the actual shortlist and a next step. A list of assessment labels alone is insufficient.

O*NET-grounded job facts remain distinct from user-entered Interest Profiler results. Reported types/themes do not automatically become preference answers or ranking weights. They may generate attributed reflection prompts and tentative possibilities. Only a separate explicit user answer can change the activity/condition profile. No proprietary test administration, paid-report reproduction, vendor API or model API is required.

The update supplies canonical input labels, original questions and 12 assessment-behavior scenarios. The acceptance matrix now has 50 scenarios, including 10 for optional intake and advice. Saving, export/import, exclusion, deletion, backward-compatible progress and stale-advice removal are explicitly covered. This validates the context contract; no application has been built or tested by this update.

The original revision-2 audit below is retained as history. Current scope comes from the revision-3 brief and optional-assessment specification. Its recommendation to keep objective personality matching out of the engine must not be misread as a ban on this now-required supportive intake and reflection.

---

Prepared for Jonathan Ryan - 12 November 2026. This audits the original seven-file build pack and records the changes in revision 2. It does not audit an existing application; no app has been built or tested in this review.

## Verdict

The first pack was a useful product direction and a reasonable local prototype brief. It was not sufficiently specific to treat a single build as a reliable handoff of the whole product. The biggest weaknesses were unresolved release scope, content still delegated to the coding agent, vague recommendation behavior, and a questionnaire-heavy path that could weaken the original idea.

The revised pack is a stronger input for one substantial build assignment. It supplies usable content, explicit behavioral rules, independent edge cases, a clearer opening and release evidence requirements. It still assumes a guest-first pilot rather than a complete account-based commercial product. A single assignment can include many implementation/test/correction cycles; it cannot remove the need for founder review, content review or actual user evidence.

## 1. What was already good

- The product outcome was about a useful next decision, rather than a personality label or time spent in the app.
- Unknown preferences, unfamiliarity and dislike were distinguished.
- The report was candid that the custom app and one-minute format had not been validated.
- The brief resisted invented employees, wages and proprietary-test copying.
- Persistence, export, deletion, accessibility and real browser testing were included.
- The compact goal fit the tool limit and pointed to external context rather than trying to cram the research into the command.

These strengths remain. The revision tightens their implementation rather than adding a large architecture around them.

## 2. Findings and resolution

| Priority | Finding in the first pack | Why it matters | Revision 2 response |
| --- | --- | --- | --- |
| Critical | "Whole project" was implicitly interpreted as a local browser pilot. | A founder may expect hosting, accounts, cloud persistence and an editor while the goal explicitly excludes them. | Release assumptions are prominent. Local verification, hosted preview and account-based product are distinguished. A hosting blocker cannot be reported as a finished hosted app. |
| High | The coding agent had to create almost all the content while building. | That combines research, copyright judgment, writing, role mapping and engineering in one long task; the content could be thin or inconsistent. | Supplied a structured seed: 12 roles, 24 complete illustrative days, actual source links, activity/context tags and relevant tasters. |
| High | Six roles covered only a narrow slice of work. | A user might reject the sample and conclude the app has nothing for them; a narrow catalog can create a misleading shortlist. | Added laboratory, community-health, physical-therapy-assistant, IT-support, sales and shipping/inventory examples. The app still states that this is a limited catalog. |
| High | Several onboarding stages came before the first value. | The original creative day-in-the-life concept risked becoming another long career questionnaire. | First story is readable immediately. Questions are optional, reactions teach the system progressively, and the library is also immediately available. |
| High | "Use priorities to weight sorting" left the core algorithm open. | Different implementations could double-count signals, reward more tags, mishandle unknowns or produce unrelated explanations while all claiming to follow the brief. | Defined feature identity, deduplication, scope, replacement, a normalized heuristic, tie-breaks and evidence-linked explanations. Added 15 independent behavior cases. |
| High | Generic supporting communication or administration could dominate matching. | Many roles involve explaining or organizing something; liking one such task should not make all those occupations look equally suitable. | Supplied distinctive discovery activities separately from supporting tasks. Only the former and explicit setting features contribute ranking reasons; other reactions remain useful reflections. These editorial distinctions are not claimed as measured task frequencies. |
| High | Conflicting general and story-specific answers were not specified. | Disliking one setting could quietly become a permanent global preference, or an older answer could remain in the explanation. | Story-specific answers override general answers only for that story. Explicit contextual unknowns are preserved; mixed reactions remain visible. |
| High | Two sample exercises did not serve every role. | A designer or care-oriented user could be offered an irrelevant defect-analysis exercise because it was the only implemented widget. | Every role has a supplied relevant taster with fictional materials, questions and an example approach, plus a shared conversation planner. Two tasters retain dedicated interactive controls. |
| High | A user could dislike everything or have fewer than two candidates. | A rigid funnel might force fake preferences or block completion until two jobs were selected. | Useful uncertain endings, single-direction plans, further exploration and optional comparison are explicit requirements. |
| High | State behavior across edits, refresh, new sessions and content changes was incomplete. | Data could disappear, cards could move, stale insights could persist or old reactions could attach to new content. | Defined frozen batches, content/schema versions, derived-state recomputation and recoverable unavailable IDs. |
| High | Local storage recovery and import were underspecified. | A model could claim "persistent" after a failed write or wipe valid state while loading invalid data. | Required validation before replacement, memory-only behavior, raw-data recovery, safe exports and app-owned deletion. Cross-tab deletion must not resurrect old state. |
| High | The deployment outcome was a local URL or an unspecified preview. | A working development server is not a shareable hosted app, and a local Vite preview is not production hosting. | Added production-build checks, static-host configuration, deep-link checks and explicit release statuses. Credentials/authorization remain real dependencies. |
| Medium | Salary/location/training questions were collected without usable matching data. | The interface could imply those needs influenced a result when they did not. | Moved them to optional "Things to check" notes and prohibited treating missing data as a satisfied constraint. |
| Medium | Occupational titles could be mapped too precisely. | An apprenticeship stage or coordinator role can be narrower than the source occupation; its entry requirements are not automatically inherited. | Source mappings distinguish occupational family, reported title, training stage and broader occupation. Local/employer checks remain explicit. |
| Medium | Source references were mostly starting links, and the exact source license was unclear. | Downloaded database, website content and assessment instruments have different boundaries. | Checked the actual O*NET OnLine profiles and website license; supplied a source register and modification attribution. No assessment items or third-party photos are used. |
| Medium | "Professional, calm" was too broad a visual acceptance criterion. | The result could be a polished but dull form instead of approachable career discovery. | Preserved the visual reference while specifying story-first content, short copy, activity icons, clear interaction states and mobile/desktop inspection. Founder taste still needs review. |
| Medium | A long brief and old research appendix could contradict each other. | A model might revive the earlier six-role count or onboarding sequence during a long session. | Current authority/read order is explicit. Counts derive from the seed. The original report stays unchanged as an evidence snapshot. |
| Medium | The goal's bounded run could be confused with successful completion. | An evaluator can stop at a checkpoint; that does not mean the application is ready. | Final handoff must distinguish ready for pilot review, verified local/hosting blocked and incomplete. Evidence must be shown in the conversation. |

## 3. Product judgments behind the revision

### Preserve the original differentiator

The useful creative idea is recognizing a type of day before having to name an identity or career. The revision makes the story the entry point. Specific tasks are more useful than generic "emails and meetings" descriptions because many unrelated roles share those surface activities.

Each story therefore includes the object of the work, the decision or task, the person/context involved, a reward, a frustration and a practical outcome. It also includes a different setting of the same role so a reaction is not automatically generalized to the entire occupation.

### Build preference literacy without pretending to assess aptitude

Someone may dislike repetition, be unfamiliar with a technical task, fear making a mistake, or be reacting to the workplace described. Those are different observations. The app should help the person articulate them, not declare their personality or capacity.

The deterministic formula is intentionally a modest ordering tool. It does not make the tags, weights or suggested careers psychometrically validated. The app can explain "you liked this activity"; it cannot infer "you will succeed in this profession" from that answer. Free-text notes are kept out of automatic matching to avoid hidden, untestable interpretation.

### Make the ending useful without making it coercive

One next action is a useful default, but a user must be allowed to stop uncertain, pause an exercise or decide that none of the examples fits. A finite session and optional continuation can support agency. They do not prove that an experience is non-addictive.

### Keep the engineering scope aligned with the learning goal

Accounts, cloud sync and a protected editor would change architecture, security, support and deployment requirements. They may be worthwhile later, but they are not needed to see whether these stories and reflections help. The current pack makes that tradeoff explicit rather than quietly presenting local storage as the whole commercial product.

## 4. What remains uncertain

### Founder vision assumptions

Three optional clarification questions were presented during this review, and no selections were returned. Work continued with these recommendations rather than treating silence as approval:

- Release: a shareable guest-first pilot, with local browser progress.
- Entry: stories first, with optional guidance and immediate library access.
- Content: clearly labeled illustrative examples initially.

These are implementation assumptions, not recorded founder answers. An account-based release, assessment-first product or real-interviews-only launch requires a targeted revision before building. A broader life-purpose or faith-specific product would also require a different brief; neither has been assumed.

### Content truth and rights

Opening official task profiles supports general task grounding, not the realism of every constructed day, its emotional experience or its prevalence. Human occupational review is still needed. Real worker stories require actual accounts and permission; an automated agent must not manufacture those approvals.

The seed has no local wage figures, job listings or verified training eligibility. That is an explicit boundary rather than a hidden missing feature. The original report's evidence is partly abstract-based and is not a comprehensive modern systematic review. Avoid a "science-backed career match" marketing claim.

### User value and business

No users have tested this concept in this review. A smoother flow, richer catalog and passing tests are not evidence of usefulness or willingness to pay. The founder should observe whether people can explain a preference more concretely and complete an appropriate next action.

The 60% clearer-shortlist and 40% next-action thresholds are provisional founder criteria. They are not statistical guarantees, and a 15-20 person uncontrolled pilot cannot establish causation or long-term job satisfaction. Later comparison with ordinary free career tools would help test added value.

### Hosting and operating access

No target repository, host, domain, deployment credentials or permission to publish a production site was supplied. The builder can finish local implementation and deployment configuration. It can verify a shareable preview only where an authorized target is available. A missing host is an operational dependency, not something a prompt can solve by inventing a URL.

## 5. What "one-shot" can reasonably mean

Give Claude one coherent, bounded outcome with prepared inputs and enough room to inspect, implement, test, fix and verify. Do not demand one code-generation pass or a claim that no revision will ever be needed.

The strongest evidence chain is: actual requirements -> supplied content and explicit rules -> implementation -> automated behavior checks -> real browser inspection -> founder review -> pilot observation. A screenshot or a green build is only part of that chain. The acceptance matrix groups evidence around real failure modes rather than test-count theater.

Do not add more architecture merely to feel launch-ready. At this point, the valuable remaining improvements come from correcting a wrong assumption or observing a user, not expanding the prompt indefinitely.

## 6. What was verified during this audit

- The actual current ZIP was retrieved and its files read before revision.
- The original report, readable text and design reference were retained unchanged.
- Twelve official occupational profiles and the O*NET OnLine content-license page were opened.
- The revised data was structurally checked: role/story IDs, relationships, task/context features, source and experiment references, relevant tasters, narrative lengths and activity coverage.
- Fifteen independent expected-behavior cases were added for the future implementation.
- The compact goal, authority order and archive contents were checked for consistency.

These checks verify the build context. They do not mean an app has been implemented, its tests have passed, its design has been seen working, or its guidance has been validated.

