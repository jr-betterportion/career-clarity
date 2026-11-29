# Verification

## Research testing preparation, 2026-11-29 (latest run)

Uncommitted working tree on `6c45f45` (branch `testing-ready`). Rerun after the risk-review fixes; laptop on battery (about 55% to 48%), about 13 GiB free, browser runs under `caffeinate -is`. Node 24.12.

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | no findings |
| `npm run typecheck` | 0 | no findings |
| `npm run test:unit` | 0 | 300 passed in 16 files |
| `npm run validate:content` | 0 | `Content validation passed.` |
| `npm run build` | 0 | built (the script size warning remains) |
| `npm run test:e2e` | 0 | 100 passed (50 tests at phone and desktop size) |
| `node scripts/screenshots.mjs` | 0 | 51 screenshots written |
| `E2E_WEBKIT=1 npx playwright test --project=webkit-iphone --project=webkit-mac` | 1 | 91 passed, 9 failed (below), with a temporary change to the test runner |

**Research mode** is covered by `src/research/session.test.ts` (storage, idle time, event log, file opt-outs, the summary script and formula guarding) and `e2e/research.spec.ts` (off records and shows nothing; decline; a full session saved and cleared; stop and erase; delete everything). The fixed flaws are covered by `e2e/flaws.spec.ts`, `src/rules/wording.test.ts` and `src/state/actions.test.ts`.

**Risk-review fixes** add tests for: the open-session question (by address and after 30 idle minutes), erasing reaching other tabs and a page restored from memory, numbered file names and the confirm before clearing, typed-word traces in advice ids and result dates, unchanged hidden-advice ids, the overview line break, and the summary script (newest save per code, damaged files, default folder, git refusal). With the open-session question and the other-tab listener switched off, the three new browser tests for them fail. In this research code's own new tests, the expected file name and the "Download started" wording were updated.

**Assertions changed** in tests that existed before (none removed, skipped or loosened): `src/privacy.test.ts` still expects exactly two storage keys everywhere outside `src/research/`, and now also expects exactly one inside it. `src/state/store.test.ts` lists the new saved field `comparisonSecondOnly` among the fields that count as stored data.

### WebKit

Playwright 1.64.1 could not drive its WebKit build for macOS 14 (build 2251, frozen) as installed: opening a page hangs. For these runs only, two calls in the test runner inside `node_modules` were changed (an unknown `PushAPIEnabled` setting ignored; the older `Target.close` used to close a page) and the original files were restored afterwards (checksums matched). So `E2E_WEBKIT=1` will hang on this Mac with an unmodified install. This is an older WebKit than a current iPhone runs.

- Found and fixed: Safari drew every dropdown 24px tall. Dropdowns are now drawn by the app in WebKit only; Chromium is unchanged.
- No text field or dropdown is under 16px, so iPhone should not zoom on focus. Downloads (the session file, the text export, backups) started in WebKit.
- Remaining failures on both profiles: two keyboard tests (Safari moves between links with Option+Tab, not Tab); `D06 D07` (Safari does not focus a button that is clicked, so focus does not return to it; checked by hand that it does when opened from the keyboard); `R09` (`page.pdf` exists only in Chromium, so printing from Safari is unchecked).
- A WebKit run also reported a cancelled font request in `D02 D04 D07`; it passed three times when repeated (both times this was seen).

---

## Story endings, 2026-11-28

Uncommitted working tree on `a4e8cbe`. Laptop on battery (86% near the end), 14 GiB free, browser runs under `caffeinate -is`.

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | no findings |
| `npm run typecheck` | 0 | no findings |
| `npm run test:unit` | 0 | 277 passed in 15 files |
| `npm run validate:content` | 0 | `Content validation passed.` |
| `npm run build` | 0 | built |
| `npm run test:e2e` | 0 | 78 passed (2.0m) |
| `node scripts/screenshots.mjs` | 0 | 51 screenshots written |

The first browser run had 2 failures: `journey` still expected the old last paragraph of the first story. That expected string was updated and the story page test now also checks each story's "not guidance" line.

## Wording pass, 2026-11-28

Committed in `a4e8cbe`. AC power, 13 GiB free, browser runs under `caffeinate -is`, same browser and Node as below.

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | no findings |
| `npm run typecheck` | 0 | no findings |
| `npm run test:unit` | 0 | 275 passed in 15 files |
| `npm run validate:content` | 0 | `Content validation passed.` |
| `npm run build` | 0 | built |
| `npm run test:e2e` | 0 | 78 passed (1.4m) |
| `node scripts/screenshots.mjs` | 0 | 51 screenshots written |

No test was removed, skipped or loosened. Expected strings were updated where the wording was corrected, and `e2e/support.ts` now reads the seed with `seedOverrides` applied, as the app does. Earlier browser runs during this pass failed on expected strings that still carried old wording; the run above is after the last change. The O*NET check script was not rerun (no figure changed). The sections below describe earlier revisions.

---

## Earlier evidence (revision 5)

- **Revision tested:** uncommitted working tree on top of `3c4e27a` (branch `master`): the revision 5 work (six roles, job outlook) is not committed, so no commit reproduces these results exactly.
- **Date:** 2026-11-27
- **Machine:** macOS (Darwin 23.6.0), Node v24.12.0, npm 11.6.2. The lockfile check used npm 10.9.11.
- **Browser:** Playwright 1.64.1 with its bundled Chromium (build 1248), headless. No other browser and no real phone.
- **Local URL:** http://localhost:4173 (`npm run preview`, serving the production build in `dist/`). The browser tests build and start it themselves.
- **Hosted URL:** none. See `DEPLOYMENT.md`.

## Commands run

All run on 2026-11-27 against the working tree (revision 5 work, uncommitted, on top of `3c4e27a`), after the last code and content change. The laptop was on battery at 85% and the browser runs were wrapped in `caffeinate -is`.

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | `eslint .` printed nothing |
| `npm run typecheck` | 0 | `tsc --noEmit` printed nothing |
| `npm run test:unit` | 0 | `Tests 257 passed (257)` in 12 files |
| `npm run validate:content` | 0 | `Content validation passed.` 24 roles, 48 stories, 24 role tasters, 48 people moments, 24 O*NET occupations, 24 outlook occupations |
| `npm run build` | 0 | built. One warning: a script chunk is larger than 500 kB |
| `npm run test:e2e` | 0 | `68 passed (1.4m)` (a full run earlier the same afternoon, before the last content edit: `68 passed (1.2m)`) |
| `node scripts/fetch-onet.mjs --check` | 0 | `OK: data/onet_task_mix.json matches a fresh O*NET 31.0 extract` (24 occupations; the earlier 18 occupations' values were compared with the previous file and are identical) |
| `node scripts/screenshots.mjs` | 0 | `51 screenshots written to docs/screenshots/` |

Not rerun: `npx npm@10 ci --dry-run` (no dependency changed).

The browser suite is 34 tests, each run at 360x740 (touch) and 1280x800, so 68 results: `journey` 3, `answers` 3, `rev4` 5, `rev5` 3, `next-steps` 4, `assessments` 4, `data` 6, `quality` 6. Retries are off, and there is no `test.skip`, `test.fixme` or fixed-time wait in `e2e/`. Every test also fails on any console error or warning, uncaught exception, failed request, HTTP error, or request to anything but localhost (`e2e/support.ts`).

**One run during this work did not pass.** The first full run after the six roles were added had three real failures (assertions that named the old catalog: fixed and listed below) and four tests that timed out at the 90-second limit on the desktop pass while passing in seconds on their own. That run had been moved to the background part way through; the two full runs after it passed with no timeout.

**Assertions changed because the catalog grew to 24 roles** (none removed, skipped or loosened):

- Counts: `content.test` (18/36 to 24/48, tasters and people moments, content version), `actions.test` (36 to the story count), `exports.test` and e2e `data` (content version read from the data), e2e `answers`, `journey`, `next-steps`, `rev4` (36 examples to the story count; 18 roles and tasters to 24; 16 guided tasters to 22; the list of added role ids).
- `engine.test` "orders supported stories": three new stories with investigating as a distinctive activity added to the expected order.
- `engine.test` "one supported story: the other supported slot is an honest fallback" and `taskmix.test` "a role with no liked activity qualifies through an eases reason": the Yes is now about one example (`electrical_apprentice_a`) instead of general, because five roles now share practical building and repair, so a general Yes no longer leaves one supported role. The second test's expected third role changed from physical therapist assistant to plumber (broadening order).
- `taskmix.test` "a heads-up stays visible on a suggested role": checks registered nurse instead of customer support, which is no longer among the five listed for that input.
- e2e `answers` "P08": the mixed example is graphic designer (create Yes, explain No) instead of quality engineer, because more than five roles now have investigating without checking details, so the quality engineer example can turn positive and still sit below the five listed.
- e2e `rev4` "R01 R02 R03": `noTaskMixMatching` is now campus minister and firefighter, and both are checked for no notes.
- e2e `support.ts` `expectNoFigureAboutThePerson`: BLS projection sentences are removed before the "no percent about the person" check, the same way O*NET job-fact sentences already were.

**Earlier runs the same day (revision 4) did not pass, and why.** Before the revision 4 runs, eight full runs of the finished tests failed with between one and four tests timing out at the 90-second limit (a different set each time, never a failed assertion), and one never started. The power log (`pmset -g log`) shows the cause: the laptop was on battery at 1% charge and then, with its lid closed, went to sleep every few minutes; each failure lines up with a sleep. The two runs above each fell inside a period when it was awake (the second includes a 17-second sleep). A run on a machine that stays awake has not been done.

**CI.** `.github/workflows/ci.yml` (Node 22: `npm ci`, lint, typecheck, unit tests, content validation, build, install Chromium, browser tests) passed on `main` of the public repository `jr-betterportion/career-clarity` on 2026-11-29 (commit `6c45f45`). It has not run on the uncommitted research work, or with `actions/checkout@v7` and `actions/setup-node@v7`. Node 22 was not used locally.

## Acceptance scenarios

"e2e" names the browser test whose title carries the ID; "unit" names the vitest group. Result is from the runs above. "Partly" is explained in the last column.

### Product

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| P01 | e2e `journey` "P01 P02 P03 P09 P18 D01 R10: first visit, guided set of three..." | Pass | |
| P02 | Same test (the set starts with one example and the other two are chosen, once, when the person moves on; a second move picks nothing new); e2e `rev4` "P02: Swap this example ... Undo"; unit `engine` and `actions` lazy-fill tests | Pass | |
| P03 | e2e `journey` "P01 P02 P03..." | Pass | |
| P04 | e2e `journey` "P04 P12 A01: an all Not sure / Skip profile..."; unit `reflection` "honest with little evidence (P04, P12)" | Pass | |
| P05 | e2e `answers` "P05 P06 P07: a No, an unfamiliar No, an edited Yes..."; unit `engine` "behavior cases B01-B15" | Pass | |
| P06 | Same e2e test; unit `engine` "effective signals", "reasons" | Pass | |
| P07 | Same e2e test; unit `engine` "effective signals" | Pass | |
| P08 | e2e `answers` "P08 D01: a liked supporting task suggests nothing; priority order..."; unit `engine` "ranking", "priorities", "behavior cases B01-B15" | Pass | The weights and tie-breaks are proved in unit tests; the browser test shows one documented example changing with priority order |
| P09 | e2e `journey` "P01 P02 P03 P09..." | Pass | |
| P10 | e2e `answers` "P10: library search, filters, reset, empty result..." | Pass | |
| P11 | e2e `next-steps` "P11 D01: comparison uses identical headings..."; unit `exports` "comparison and next-step options (P11, P13)" | Pass | See open observations 2 to 4 |
| P12 | e2e `journey` "P04 P12 A01" | Pass | |
| P13 | e2e `rev4` "R08 P13: all 24 roles open in two distinct settings with their own taster..." | Pass | |
| P14 | e2e `next-steps` "P14: the defect-log and dependency tasters..." | Pass | |
| P15 | e2e `next-steps` "P15: every guided taster renders its supplied materials..."; unit `exports` "materials rendering (P15)" | Pass | |
| P16 | e2e `next-steps` "P16 P17 D01: a conversation plan, a try and a self-reported completion..."; unit `exports` "readable plan export (D04, P16)" | Pass | |
| P17 | Same e2e test | Pass | |
| P18 | e2e `journey` "P01 ... P18 ..." (direct link, unknown id, Back and Forward, resume); e2e `data` "D09" (nothing private in addresses) | Pass | |

### Content

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| C01 | `npm run validate:content`; unit `content` "content validation (C01, C02, C04, C05, R04, R08)" (27 tests) | Pass | |
| C02 | Same | Pass | "Distinct settings" is checked as different setting names and text, not judged for meaningful contrast |
| C03 | e2e `journey` "R04 R07 C03: every story has a people moment, labelled provenance and O*NET facts..." | Pass | "No fake names, portraits, companies" was not searched for mechanically beyond the absence of images; needs the human read in `CONTENT_REVIEW.md` |
| C04 | Unit `content` (a story marked reviewed fails); e2e `rev4` "R08 P13" (pending review shown); About page text | Pass | |
| C05 | Unit `content` (unused feature and role without taster both fail) | Pass | |
| C06 | Unit `store` "keeps ids the current content no longer has as historical records, unscored (C06)"; unit `engine` "keeps signals for features that no longer exist... (C06)"; e2e `quality` opens `/story/not_a_story` and `/taster/nope/nope` | Partly | Retired ids are proved in unit tests only; the browser run covers unknown addresses, not a saved answer whose story was later removed |

### Data and privacy

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| D01 | e2e `journey` "P01...D01", `answers` "P08 D01", `next-steps` "P11 D01" and "P16 P17 D01"; unit `store` "saving and loading (D01)" | Pass | |
| D02 | e2e `data` "D02 D04 D07: a real backup file restores every field after a delete..." (downloaded file compared with saved state, then with restored state, key by key); unit `store` "JSON backup and import" | Pass | |
| D03 | e2e `data` "D03: invalid JSON, a wrong shape, an unsupported version, an oversized file and a canceled replacement..." | Pass | |
| D04 | e2e `data` "D02 D04 D07"; unit `exports` "readable plan export (D04, P16)" | Pass | |
| D05 | e2e `data` "D05: with storage blocked or full the app works in memory..."; unit `store` "storage unavailable or full (D05)" | Pass | Blocked and full storage are simulated by overriding the browser's storage in the page; a real private window was not used |
| D06 | e2e `data` "D06 D07: an unreadable saved value brings up recovery..."; unit `store` "corrupt or unsupported stored data (D06)" | Pass | |
| D07 | e2e `data` "D02 D04 D07" and "D06 D07"; unit `store` "delete everything (D07)" | Pass | |
| D08 | e2e `data` "D08: with two tabs open..."; unit `store` "another tab (D08)" | Pass | Two pages in one automated browser context, not two visible tabs handled by a person |
| D09 | e2e `data` "D09: imported text containing HTML is shown as text..."; unit `privacy` "no network, analytics or logging of private data in the core"; the localhost-only check on every test | Pass | |

### Quality

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| Q01 | e2e `quality` "Q01: the replace dialog opens at its top on a small phone, and large text or a narrow screen never spills an option or a tab label" (360x640; root font doubled at 360px; 320px); e2e `quality` "Q01 Q03 Q05: every route..." (25 routes with a full profile, 8 with nothing saved, opened panels and a dialog, at both sizes: one h1, no sideways overflow, no clipped control, targets at least 44px, text at least 14px) and "Q02 Q01: ...never sits under the tab bar". Screenshots looked at: see below | Pass | Looked at by Claude, not yet by the founder. Automated Chromium only |
| Q02 | e2e `quality` "Q02: a reflection item is hidden and shown again from the keyboard..." (where focus lands after each Hide, Show again and Undo) and "Q02: on a phone the tab order follows the screen..."; e2e `quality` "Q02: automated accessibility scan (WCAG 2.0 to 2.2, A and AA)..." (axe-core, zero violations on every route, four intake panels and forms, a form error, open disclosures, the Undo toast, both dialogs) and "Q02 Q01: the core path works with the keyboard alone..." (skip link, story, reactions with Space and arrow keys, next story, My clues, add and reorder priorities, download a backup, open and leave the delete dialog) | Partly | No screen reader was used. Library filters and the taster's task ordering are real buttons and passed the scan, but were clicked, not driven from the keyboard, in tests. An automated scan finds only part of what WCAG covers |
| Q03 | The fixture in `e2e/support.ts` on all 54 results; e2e `quality` "Q01 Q03 Q05" | Pass | |
| Q04 | The command table above | Pass locally | CI passed on `main`, not yet on this work |
| Q05 | e2e `quality` "Q01 Q03 Q05" (asset paths absolute and served with the right type, deep link returns the app, every route reloaded in place); all browser tests run against `dist/` | Pass | The preview server's fallback, not a real host's |
| Q06 | Not applicable: the founder decided this release is local only, and no authorized hosting target exists | Not run | No hosted preview exists |
| Q07 | `README.md`, `VERIFY.md`, `CONTENT_REVIEW.md`, `DEPLOYMENT.md`, `CHECKPOINT.md` written 2026-11-27 | Done | Not read by a second reviewer |

### Results the person already has

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| A01 | e2e `journey` "P04 P12 A01" | Pass | |
| A02 | e2e `assessments` "A02 A03 A04 A05 A08 A09: all four frameworks accept partial entry, reject bad entry..."; unit `assessments` "Working Genius intake (A02)" | Pass | |
| A03 | Same e2e test; unit "Myers-Briggs-style intake (A03)", which now includes a type entered with spaces inside it ("I N F J", "IN FJ") | Pass | The spaced entry is proved in the unit test, not typed in a browser |
| A04 | Same e2e test; unit "CliftonStrengths intake (A04)" | Pass | |
| A05 | Same e2e test; unit "O*NET interest intake (A05)" | Pass | |
| A06 | e2e `assessments` "A06 A07 A09 A10: entered results change the reflection..." (now asserts the "In short" overview is visible, comes before the detail and carries the entered result); unit `reflection` "personal reflection (A06)" | Pass | Whether the advice reads as useful is a human judgment not made here |
| A07 | Same, and e2e "A07 A10: results alone produce questions, not strengths or directions..."; unit `reflection` "assessment cases in the reflection" | Pass | |
| A08 | e2e `assessments` "A02 ... A08 A09" (ranking and the frozen set unchanged) | Pass | |
| A09 | Both e2e tests above; e2e `assessments` "A09: hiding a statement about an entered result and then deleting the result leaves no trace of either" (saved data, screen, hidden list, text download and backup); unit `store` "JSON backup and import (D02, D03, A09...)", `exports` "readable reflection export (A09, R06, R09)" | Pass | |
| A10 | e2e `assessments` "A06 A07 A09 A10" and "A07 A10" (a version-1 backup without these fields imports intact) | Pass | See open observation 2 |

### Revision 4

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| R01 | e2e `rev4` "R01 R02 R03: dislikes from past work are noted, matched to real job figures..."; unit `actions` "dislikes from past work (R01)" | Pass | |
| R02 | Same e2e test; unit `taskmix` "dislike matching (R02)" | Pass | The browser check recomputes each figure from the same data file the app reads, so it proves the app shows what the file says, not that the file is right. Whether each dislike is matched to the right O*NET element rests on the content review (`CONTENT_REVIEW.md`) |
| R03 | Same e2e test (now also: a role answered No throughout, in both of its examples, is absent from "Worth a look"); unit `taskmix` "worth a look (R03)" | Pass | |
| R04 | e2e `journey` "R04 R07 C03" (all 48 stories); unit `content` | Pass | |
| R05 | e2e `rev4` "R05 R06: scenarios can be reacted to, skipped and revisited..." | Pass | |
| R06 | Same; unit `workplace` "interview questions (R06)" | Pass | |
| R07 | e2e `journey` "R04 R07 C03" (every shown figure against the extract); unit `taskmix` "job facts (R07)"; `fetch-onet.mjs --check` | Pass | |
| R08 | e2e `rev4` "R08 P13" (all 24 roles) | Pass | Realism of the twelve added roles is unreviewed (`CONTENT_REVIEW.md`) |
| R09 | e2e `rev4` "R09: up to three chosen directions ... clean print layout" (print rules, PDF page count); the PDF and a print-layout screenshot were looked at | Pass | Printed from headless Chromium only; no paper print |
| R10 | e2e `journey` "P01 ... R10" (footer text, porcelain background, Lora and Work Sans loaded); e2e `quality` (fonts served from this site) | Partly | Colors beyond the background and whether the copy suits the audience were judged from screenshots by Claude; the founder's approval is the real check and is still to come |

### Revision 5 (six more roles and the job outlook)

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| V01 | e2e `rev5` "V01: each new role shows its BLS outlook, computed here from data/bls_outlook.json..." (12 story pages: sentence, wider-occupation note, exposure group, the limit once, source line and link, no chip or bar, no overflow, axe scan) | Pass | The test recomputes the sentence from the same file the app reads: it proves the app shows what the file says. Whether the file matches BLS rests on the check described in `CONTENT_REVIEW.md` |
| V02 | e2e `rev5` "V02: a shrinking occupation shows its decline as plainly as growth, and every role has an outlook" (all 24 roles; same text styling for a falling and a rising role); unit `outlook` "words a decline as plainly as growth" | Pass | |
| V03 | e2e `rev5` "V03: Compare lists the outlook..., About names the BLS source, and no page promises anything" (Compare and About axe scans; the library carries no outlook wording; no page contains "AI proof", "AI-proof", "future proof" or "guaranteed") | Pass | |
| V04 | unit `outlook` "outlook is a displayed job fact only" (every projection inverted and every exposure label swapped, then the data removed: worth a look, ranking, batches and the reflection are identical) | Pass | |
| V05 | unit `content` (six broken outlook files are refused: missing role, unresolved code, wrong occupation, a figure that is not a number, a source that is not bls.gov, an exposure label BLS does not use); `npm run validate:content` prints 24 / 48 / 24 | Pass | |

### Artwork (2026-11-28, committed in `d82ae4b`, approved by JR that day)

Run on 2026-11-28 on AC power, browser runs under `caffeinate -is`: `npm run lint` (exit 0), `npm run typecheck` (exit 0), `npm run test:unit` (exit 0, 13 files, 262 tests), `npm run validate:content` (exit 0), `npm run build` (exit 0), `npm run test:e2e` (exit 0, 78 passed: the 68 earlier results plus 10 from `e2e/art.spec.ts`), `npm run build && node scripts/screenshots.mjs` (51 screenshots). No existing test was changed.

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| ART01 | unit `roleArt` (every catalog role has a tile composition and a pen line; no art for unknown roles; tiles stay on the grid; every piece renders `aria-hidden` with no text or focusable part) | Pass | |
| ART02 | e2e `art` A01 (art present and hidden on Explore, every library card and a story; the story heading sits below the band; axe on all three), A02 (no sideways scroll at 360px on seven pages with art), A05 (each of the 24 roles shows its own line) | Pass | Chromium only |
| ART03 | e2e `art` A03 (reduced motion: no art animation, tiles and lines in their final state, the answer underline drawn, no leaving line) and A04 (motion on: the next control is enabled while the underline draws; the next story shows while the thread pulls through; the underline is identical for No, Not sure and Yes; everything settles) | Pass | Low-end phone performance not measured |

Build size against `1ce1b17`: JavaScript 1,042,630 to 1,056,748 bytes (+14,118; gzip +4,755), CSS 38,689 to 43,403 bytes (+4,714; gzip +1,378). No new dependency, image or request.

## What was looked at by eye

`docs/screenshots/` holds 51 PNGs written by `node scripts/screenshots.mjs` from the built app: 39 at 360x740 and 12 at 1280x800. In revision 5 only the new and changed views were opened and read (the outlook block for plumber and for bookkeeping at both sizes, Compare's job facts, the library at both sizes, a full paramedic story page and one taster), together with before/after images of the job-facts block; the rest were regenerated and not reread. In revision 4 every phone image was opened and read (the long full-page ones in slices). The desktop images were read through separate captures of the same screens at 1280x800 (Explore, a story, the library, My clues, the reflection, Compare, Settings and the end of a set), not all nine files themselves.

Also looked at, from throwaway scripts outside the repository:

- A first-time visitor walked end to end at 360x740 and at 1280x800 (20 captures each): Explore, starting the set, arriving at the questions, the recap and the way on, the resume card before and after the set is filled, a swapped example with its toast, the end of a set, a story opened from the library, the dislikes step, the library, My clues, the reflection, Next step, Compare and Settings.
- The replace dialog and the delete dialog at 360x640; Explore, a story and a scenario with the root font size doubled at 360px and at normal size at 320px; Next step after an empty save, after a save, and with five saved steps.
- A six-page A4 PDF of the reflection rendered with `page.pdf()` from a full profile, every page read: overview first, then the sections, no control and no per-line label. The last page holds only the end of the sources text.
- An axe scan (WCAG 2.0 to 2.2, A and AA) of 20 routes with every disclosure open and every reflection section in its editing state, at both sizes, with a full profile and with nothing saved: 80 scans, no violation and no sideways overflow.

Phone height of the two longest pages for the same full profile (28 answers, 12 reactions to people, 5 dislikes, 2 saved steps, 3 directions), before and after the screen fixes: `/reflection` 10,613px to 6,027px; `/clues` 7,998px to 5,599px. At 1280px both grew a little (6,943 to 7,403 and 6,521 to 6,749), because the sections stand open there and each answer has its own row.

Things noticed and left as they are:

1. In full-page phone screenshots the tab bar appears partway down the image. That is how a fixed bar is captured in a full-page image, not how the page looks.
2. In `mobile-settings-import-replace-dialog.png` the "Backup downloaded" message from the step before is visible under the dialog. It clears itself after five seconds.
3. Several phone images were taken scrolled to one part of a page, so the header is cut at the top.

## Reviews

Two independent reviews were run on commit edcfc6a: one of behavior and data against the rules documents, one of the screens against `docs/DESIGN_GUIDE.md` in the running app. Their findings were fixed in the commits that follow it: rules, state and content in 8de6fc7, and the 18 screen findings in the tree tested here.

Neither review, and none of the tests, covered: real phones or tablets; Safari, Firefox or any browser but Chromium; screen readers; most of the story text, which no reviewer read.

## Open observations

Fixed on 2026-11-29: words typed with their own quotation marks are no longer quoted twice (scenario titles were already fixed); Compare keeps a single choice in its own picker across a reload; Compare's pickers are stacked and show names in full on desktop; the printed sources are small and kept with what precedes them. O*NET dates already showed as month and year; a test now covers the exports too.

Left:

1. **A saved comparison from an old backup is not shown until both stories are opened.** An existing unit test requires that Compare offers only stories the person has met.
2. **Compare on a phone.** A long setting name can be cut short in the closed picker; the line under it gives role and setting in full.
3. **The reflection's detail repeats its overview.**
4. **A dislike in the person's own words gets no full stop**: the next sentence of the overview now starts on a new line instead. Two existing tests fix the item's wording and say the overview adds nothing to it, so adding the period needs one of them changed.
5. **Safari** (see WebKit above): clicked buttons do not take focus, and links need Option+Tab.

## Not tested

- A physical iPhone: safe areas and the home indicator, the toolbar collapsing, the on-screen keyboard covering fields, whether focusing a field zooms, how a download is offered and where the file goes, printing, and touch feel. Testing is planned on the Mac.
- Real Safari, Firefox and Edge. WebKit was Playwright's older frozen build.
- Screen readers, voice control, zoom to 400%, forced-colors mode. Doubled text size was tested by doubling the root font size.
- A real private window, a really full disk, or two tabs handled by a person. The back/forward cache was simulated with a `pageshow` event.
- A research session run by a real tester, its timing over a long sitting, or a computer sleeping mid-session.
- Paper printing.
- Performance and load time.
- CI on GitHub for this work, Node 22 locally, and any hosted environment.
- Whether the stories, people moments, scenarios and tasters are true to the work (`CONTENT_REVIEW.md`).
- The founder has not yet seen or approved the new screens.

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED**
