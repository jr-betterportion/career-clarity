# Optional existing results and personal advice

Revision 3 - 13 November 2026. This is a required first-release feature, clarified by the founder after the prebuild audit. It supplements the task-reaction engine with optional reflection context. It does not administer an assessment or create objective claims about personality, strengths, aptitude or career suitability.

## 1. The intended experience

Offer **Bring results you already have (optional)** after the first story, in My clues, and before the final personal reflection. A user can enter any supported framework, several, or none. Reading a story, finishing a session and receiving useful personal advice never require a result, an account, a purchase, or a completed questionnaire.

Use manual selectors and short optional personal notes. Do not add report upload/OCR, vendor APIs, assessment purchases, copied questions, automatic testing or reconstruction of paid reports in this release. A save action such as "Save and use in my reflection" sets an explicit `useInAdvice` choice. Also allow saving without using it and skipping entirely. No result is assumed by default.

Each framework can be edited, excluded from advice, or deleted independently. Ask optionally whether it resonates, partly resonates, does not resonate or is uncertain. A user may add their own words about what seems helpful or unhelpful. Unentered results remain unknown. There is no "more tests means better person/more accurate career" prompt.

## 2. Intake contract

Use the canonical labels and original question prompts in `data/assessment_context.json`. Framework namespaces stay separate, so Working Genius Enablement is never confused with O*NET Enterprising or MBTI Extraversion.

| Framework | Capture | Validation and behavior |
| --- | --- | --- |
| Working Genius | Up to two reported geniuses, optionally competencies and frustrations; source/date if known; resonance and note. | Six available types: Wonder, Invention, Discernment, Galvanizing, Enablement, Tenacity. Each group holds at most two distinct types; groups do not overlap. Partial entry is valid. Never infer the other groups from a reported genius pair. The pair is not automatically ranked. |
| Myers-Briggs / MBTI-style type | Existing four-letter type, source if known, original entry, resonance and note. | Normalize case/whitespace and validate E/I, S/N, T/F, J/P. If a user enters a suffix such as `INFJ-T`, preserve the original and suffix separately; do not interpret the suffix or call an unknown-source entry an official MBTI result. Invalid typing shows a local error and cannot erase other valid progress. |
| CliftonStrengths / StrengthsFinder | Ordered themes, usually the known top five; allow a partial list or the full known order, up to 34; whether order is known; resonance and note. | Use the supplied canonical theme names, reject duplicates, preserve supplied order and accept fewer than five. Missing/lower-ranked themes are not weaknesses. If order is unknown, display an unranked set. Do not imply the app generated these results. |
| Existing O*NET Interest Profiler / RIASEC | Optional top one to three known interest areas, whether their order is known, source if known, resonance and note. | Realistic, Investigative, Artistic, Social, Enterprising, Conventional. Do not invent raw scores, infer instrument format or mix numeric scales. Continue offering the official external Interest Profiler link. User-entered interests and sourced occupational facts are different kinds of information. |

The framework labels are user-supplied context. They are not a verified test record. Allow a source choice of known official assessment, another tool, or not sure where applicable. The app remains independent of the assessment owners and must not imply endorsement or reproduce proprietary report prose.

## 3. State, backwards-compatible input and privacy

Extend the existing state with an optional `assessmentContext` collection, versioned independently from content. This is an additive optional extension to the planned state schema; existing version-1 progress without the collection must still load/import intact, with null/default optional context. Do not wipe reactions or plans to add these fields.

```text
assessmentContext: null | {
  version: 1,
  updatedAt,
  workingGenius: null | {
    geniuses[], competencies[], frustrations[],
    sourceDescription?, resultDate?, resonance?, note?, useInAdvice
  },
  myersBriggs: null | {
    typeCode, originalEntry, suffix?, sourceChoice, sourceDescription?,
    resultDate?, resonance?, note?, useInAdvice
  },
  cliftonStrengths: null | {
    themes[], orderKnown, sourceDescription?, resultDate?,
    resonance?, note?, useInAdvice
  },
  onetInterests: null | {
    areas[], orderKnown, sourceDescription?, resultDate?,
    resonance?, note?, useInAdvice
  }
}
```

Keep theme/type values as canonical IDs and preserve the user's original/source wording separately where appropriate. A result date can be unknown; do not invent one. A completely blank section is absent rather than a fake completed assessment. Short notes are rendered as user text and are not silently converted into traits or matcher signals.

Results, resonance, notes and use-in-advice choices persist in the same browser. Include them in validated JSON export/import and app-owned deletion. Readable plan export includes only the frameworks the user chose to use, their attributed influence on the advice and any actual uncertainty; excluded saved context can still exist in a full progress backup. Deleting a framework removes it from future backups as well. Exporting a full progress backup is an explicit user action, not data sharing with another service.

No assessment data is sent to a model API, vendor, analytics service or other third party. A result edit, exclusion or deletion invalidates its derived reflection immediately. Do not cache a removed personality narrative. App-wide deletion also removes every assessment record and derived advice, including normal/recovery storage and stale tab state under the existing rules.

## 4. What the results may influence

The optional context should materially enrich the final advice: which reflective questions are asked, how the user might name their preferences, which working conditions to test, where two pieces of self-description seem compatible or in tension, and how to frame a useful experiment.

It does **not** automatically alter the candidate score, job ordering, frozen batch, eligibility or existing preference answers. The original task-reaction engine remains intact. A reported label or theme is not an answer to one of this app's questions. If a reflection leads to a new insight, offer a separate explicit preference question; only the user's answer updates the preference profile.

`reflectionFeatureIds` in the config connect an original coaching question with a relevant **existing** reaction, if one exists. They are editorial associations for reflection only, not psychometric crosswalks or ranking weights. Do not insert them into the candidate feature set or manufacture Yes/No signals from them.

If the user says a result does not resonate, omit theme-based interpretation and respect that response. If no resonance answer is given, use the label as a tentative prompt, not a confirmed trait. If several frameworks use similar language, do not count them as independent proof or announce increased confidence.

## 5. A genuinely synthesized final reflection

Add a final **Your personal reflection** view, reachable without completing an assessment. Use a concise overview, normally around 180-300 words when enough actual information exists, with optional expanded detail up to about 650 words. Less evidence should produce shorter, more candid advice. Never pad an empty profile into a confident essay.

The reflection connects these sections:

1. **What you actually reacted to.** Name concrete activities, contexts, attractions and concerns the user expressed. Link back to the relevant answer/story when practical.
2. **Optional context you brought.** Concisely list all enabled existing results the user entered and, where useful, their own resonance note. Compose up to three relevant framework reflections overall, combining compatible prompts where useful; normally highlight at most two CliftonStrengths themes. An entered result need not receive a forced interpretation when no relevant evidence exists. Do not print every label with a generic paragraph.
3. **Where the picture is clear or mixed.** Describe overlap as a possible way of understanding the user's reactions, not verification. Preserve disagreements without deciding the test is correct or the person is inconsistent.
4. **Conditions worth trying.** Suggest a concrete work arrangement or question grounded in direct preferences or explicitly framed as a framework-inspired hypothesis.
5. **Directions to explore.** Use the actual activity-based shortlist or user-selected comparison, cite the O*NET-grounded tasks, and show the remaining unknowns. Optional context may enrich a question about a role; it cannot make that role a scientifically supported match.
6. **One next step.** Connect to the existing relevant taster or conversation plan and explain what the user would be learning. Allow an uncertainty-focused next step.

This view is personal advice expressed as reflective possibilities, not objective claims of career suitability. A single quiet explanation of that purpose is sufficient; the product should not interrupt every sentence with disclaimers or put technical validation details in the user flow.

## 6. Advice generation and provenance

The first release remains usable without a model API. Implement an inspectable template/composition layer using the supplied original prompts, actual answers and user-entered context. Personalization comes from the combination and evidence selection, not an invented psychological story. Free-text notes may be quoted as the user's words or offered back as a question; they are not semantically diagnosed or automatically translated into hidden preferences.

Each advice item should retain a stable ID, an evidence/provenance kind, the exact source answer/result IDs, a qualifying reflection/question template and the input revision/config version. Keep these source kinds distinct internally and accessible in plain language:

- Direct reaction: "You said you enjoyed..."
- User-reported framework: "You entered Wonder and Invention..."
- User-endorsed interpretation: "You said this part resonates because..."
- Occupational information: "This example includes..." with the role's source link.
- Editorial reflection prompt: "One possibility to test is..."

Give users a way to correct or hide an unhelpful reflection. Hiding advice does not erase the source result unless they choose deletion. Recompute after underlying answers/results change, and remove obsolete provenance. Do not create clinical labels, fixed strengths/weaknesses, objective personality claims, fit percentages, guaranteed paths or statements that a type makes a person unable to do a job.

## 7. Examples of the intended tone

The following examples are fictional test cases, not information about Jonathan or a default user profile.

### Reported results and reactions point toward a question

Suppose someone enters Wonder/Invention, Learner/Ideation, and reports enjoying investigation and making design alternatives.

> You enjoyed investigating a repeated problem and trying alternative designs. You also brought Wonder/Invention and Learner/Ideation language that may be useful for reflecting on that curiosity. One possibility to test is work with room to explore an idea before committing to it. Look at the design and quality-engineering examples you chose, and notice the trade-offs: revision, documentation and interruptions may feel different from the discovery itself. A useful next question for a worker is: "How much of an ordinary day is exploring possibilities, and how much is following an established process?"

Only mention the two example careers if they are actually in the user's chosen comparison or supported activity-based suggestions. The assessment labels alone do not choose them.

### A reported label and a reaction differ

Suppose someone reports Tenacity as a Working Genius frustration but enjoyed finishing/checking a specific task.

> You enjoyed bringing this particular task to a clear finish, even though you entered Tenacity in your reported frustrations. There is room to explore that difference. The kind of task, level of ownership or working conditions may matter more to you than the label suggests. Try another small follow-through activity and notice which part you enjoy or resist.

Do not replace the reaction, diagnose the reason for the difference or claim either source reveals the user's objective nature.

## 8. Verification requirements

Use `data/assessment_cases.json` and acceptance IDs A01-A10. Verify skip/partial input, all supported frameworks, duplicates and invalid values, nuanced advice, contradictory results, a framework-only profile, unchanged raw ranking, editing/excluding/deleting, legacy import and private export/deletion. Browser checks must show a real intake -> saved state -> changed advice -> edited/removed result flow. These are requirements for the future app, not claims that it has already been implemented or tested.

