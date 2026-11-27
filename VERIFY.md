# Verification

- **Revision tested:** uncommitted working tree on top of `d7b8b9d` (branch `master`). The app has never been committed, so there is no commit that reproduces these results exactly.
- **Date:** 2026-11-27
- **Machine:** macOS (Darwin 23.6.0), Node v24.12.0, npm 11.6.2. The lockfile check used npm 10.9.11.
- **Browser:** Playwright 1.64.1 with its bundled Chromium (build 1248), headless. No other browser and no real phone.
- **Local URL:** http://localhost:4173 (`npm run preview`, serving the production build in `dist/`). The browser tests build and start it themselves.
- **Hosted URL:** none. See `DEPLOYMENT.md`.

## Commands run

All run on 2026-11-27 against the tree above, after the last code change.

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | `eslint .` printed nothing |
| `npm run typecheck` | 0 | `tsc --noEmit` printed nothing |
| `npm run test:unit` | 0 | `Test Files 10 passed (10)`, `Tests 206 passed (206)` |
| `npm run validate:content` | 0 | `Content validation passed.` 18 roles, 36 stories, 18 role tasters, 36 people moments, 10 scenarios, 22 dislikes (12 with an O*NET figure), 18 O*NET occupations |
| `npm run build` | 0 | `built in 125ms`. One warning: a script chunk is larger than 500 kB (`App` 682 kB, 162 kB gzipped) |
| `npm run test:e2e` (first run) | 0 | `54 passed (55.0s)` |
| `npm run test:e2e` (second run, straight after) | 0 | `54 passed (57.8s)` |
| `npx npm@10 ci --dry-run` | 0 | completed; lockfile and `package.json` agree under npm 10 |
| `node scripts/fetch-onet.mjs --check` | 0 | `OK: data/onet_task_mix.json matches a fresh O*NET 31.0 extract` (downloads from onetcenter.org) |
| `node scripts/screenshots.mjs` | 0 | `39 screenshots written to docs/screenshots/` |

The browser suite is 27 tests, each run at 360x740 (touch) and 1280x800, so 54 results: `journey` 3, `answers` 3, `rev4` 5, `next-steps` 4, `assessments` 3, `data` 6, `quality` 3. Retries are off, and there is no `test.skip`, `test.fixme` or fixed-time wait in `e2e/`. Every test also fails on any console error or warning, uncaught exception, failed request, HTTP error, or request to anything but localhost (`e2e/support.ts`).

**CI has not run.** `.github/workflows/ci.yml` (Node 22: `npm ci`, lint, typecheck, unit tests, content validation, build, install Chromium, browser tests) is written but there is no GitHub repository yet, so it has never executed. Node 22 itself was not used locally.

## Acceptance scenarios

"e2e" names the browser test whose title carries the ID; "unit" names the vitest group. Result is from the runs above. "Partly" is explained in the last column.

### Product

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| P01 | e2e `journey` "P01 P02 P03 P09 P18 D01 R10: first visit, guided set of three..." | Pass | |
| P02 | Same test; e2e `rev4` "P02: Not for this batch ... Undo"; unit `engine` and `actions` "batches" | Pass | |
| P03 | e2e `journey` "P01 P02 P03..." | Pass | |
| P04 | e2e `journey` "P04 P12 A01: an all Not sure / Skip profile..."; unit `reflection` "honest with little evidence (P04, P12)" | Pass | |
| P05 | e2e `answers` "P05 P06 P07: a No, an unfamiliar No, an edited Yes..."; unit `engine` "behavior cases B01-B15" | Pass | |
| P06 | Same e2e test; unit `engine` "effective signals", "reasons" | Pass | |
| P07 | Same e2e test; unit `engine` "effective signals" | Pass | |
| P08 | e2e `answers` "P08 D01: a liked supporting task suggests nothing; priority order..."; unit `engine` "ranking", "priorities", "behavior cases B01-B15" | Pass | The weights and tie-breaks are proved in unit tests; the browser test shows one documented example changing with priority order |
| P09 | e2e `journey` "P01 P02 P03 P09..." | Pass | |
| P10 | e2e `answers` "P10: library search, filters, reset, empty result..." | Pass | |
| P11 | e2e `next-steps` "P11 D01: comparison uses identical headings..."; unit `exports` "comparison and next-step options (P11, P13)" | Pass | See finding 2 below |
| P12 | e2e `journey` "P04 P12 A01" | Pass | |
| P13 | e2e `rev4` "R08 P13: all 18 roles open in two distinct settings with their own taster..." | Pass | |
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
| Q01 | e2e `quality` "Q01 Q03 Q05: every route..." (25 routes with a full profile, 8 with nothing saved, opened panels and a dialog, at both sizes: one h1, no sideways overflow, no clipped control, targets at least 44px, text at least 14px) and "Q02 Q01: ...never sits under the tab bar". Screenshots looked at: see below | Pass | Looked at by Claude, not yet by the founder. Automated Chromium only |
| Q02 | e2e `quality` "Q02: automated accessibility scan (WCAG 2.0 to 2.2, A and AA)..." (axe-core, zero violations on every route, four intake panels and forms, a form error, open disclosures, the Undo toast, both dialogs) and "Q02 Q01: the core path works with the keyboard alone..." (skip link, story, reactions with Space and arrow keys, next story, My clues, add and reorder priorities, download a backup, open and leave the delete dialog) | Partly | No screen reader was used. Library filters and the taster's task ordering are real buttons and passed the scan, but were clicked, not driven from the keyboard, in tests. An automated scan finds only part of what WCAG covers |
| Q03 | The fixture in `e2e/support.ts` on all 54 results; e2e `quality` "Q01 Q03 Q05" | Pass | |
| Q04 | The command table above | Pass locally | CI never ran |
| Q05 | e2e `quality` "Q01 Q03 Q05" (asset paths absolute and served with the right type, deep link returns the app, every route reloaded in place); all browser tests run against `dist/` | Pass | The preview server's fallback, not a real host's |
| Q06 | Not applicable: the founder decided this release is local only, and no authorized hosting target exists | Not run | No hosted preview exists |
| Q07 | `README.md`, `VERIFY.md`, `CONTENT_REVIEW.md`, `DEPLOYMENT.md`, `CHECKPOINT.md` written 2026-11-27 | Done | Not read by a second reviewer |

### Results the person already has

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| A01 | e2e `journey` "P04 P12 A01" | Pass | |
| A02 | e2e `assessments` "A02 A03 A04 A05 A08 A09: all four frameworks accept partial entry, reject bad entry..."; unit `assessments` "Working Genius intake (A02)" | Pass | |
| A03 | Same e2e test; unit "Myers-Briggs-style intake (A03)" | Pass | |
| A04 | Same e2e test; unit "CliftonStrengths intake (A04)" | Pass | |
| A05 | Same e2e test; unit "O*NET interest intake (A05)" | Pass | |
| A06 | e2e `assessments` "A06 A07 A09 A10: entered results change the reflection..."; unit `reflection` "personal reflection (A06)" | Pass | Whether the advice reads as useful is a human judgment not made here |
| A07 | Same, and e2e "A07 A10: results alone produce questions, not strengths or directions..."; unit `reflection` "assessment cases in the reflection" | Pass | |
| A08 | e2e `assessments` "A02 ... A08 A09" (ranking and the frozen set unchanged) | Pass | |
| A09 | Both e2e tests above; unit `store` "JSON backup and import (D02, D03, A09...)", `exports` "readable reflection export (A09, R06, R09)" | Pass | |
| A10 | e2e `assessments` "A06 A07 A09 A10" and "A07 A10" (a version-1 backup without these fields imports intact) | Pass | See finding 2 |

### Revision 4

| ID | Evidence | Result | Gaps |
| --- | --- | --- | --- |
| R01 | e2e `rev4` "R01 R02 R03: dislikes from past work are noted, matched to real job figures..."; unit `actions` "dislikes from past work (R01)" | Pass | |
| R02 | Same e2e test (figures recomputed from the data files); unit `taskmix` "dislike matching (R02)" | Pass | |
| R03 | Same e2e test; unit `taskmix` "worth a look (R03)" | Pass | |
| R04 | e2e `journey` "R04 R07 C03" (all 36 stories); unit `content` | Pass | |
| R05 | e2e `rev4` "R05 R06: scenarios can be reacted to, skipped and revisited..." | Pass | |
| R06 | Same; unit `workplace` "interview questions (R06)" | Pass | |
| R07 | e2e `journey` "R04 R07 C03" (every shown figure against the extract); unit `taskmix` "job facts (R07)"; `fetch-onet.mjs --check` | Pass | |
| R08 | e2e `rev4` "R08 P13" | Pass | Realism of the six new roles is unreviewed (`CONTENT_REVIEW.md`) |
| R09 | e2e `rev4` "R09: up to three chosen directions ... clean print layout" (print rules, PDF page count); the PDF and a print-layout screenshot were looked at | Pass | Printed from headless Chromium only; no paper print |
| R10 | e2e `journey` "P01 ... R10" (footer text, porcelain background, Lora and Work Sans loaded); e2e `quality` (fonts served from this site) | Partly | Colors beyond the background and whether the copy suits the audience were judged from screenshots by Claude; the founder's approval is the real check and is still to come |

## What was looked at by eye

`docs/screenshots/` holds 39 PNGs written by `node scripts/screenshots.mjs` from the built app: 30 at 360x740 and 9 at 1280x800. All 30 phone images were opened and read (the long full-page ones in slices). Of the desktop images, the six single-screen ones and `desktop-compare` were read in full; the top three quarters of `desktop-clues` and about half of `desktop-reflection-with-results` (the top and the directions part) were read, and the rest of those two was not opened. The same screens were read in full at phone size.

Also looked at: a five-page A4 PDF of the reflection rendered with `page.pdf()` from a full profile. Sections now follow one another with no blank page; with the earlier rule put back (whole sections not allowed to break) the same content took six pages.

Things noticed and left as they are:

1. In full-page phone screenshots the tab bar appears partway down the image. That is how a fixed bar is captured in a full-page image, not how the page looks.
2. On a phone the "Replace what is on this browser?" dialog is taller than the screen. It opens with focus on Cancel, so it is scrolled to its buttons and the heading is off the top until the person scrolls up (`mobile-settings-import-replace-dialog.png`).

## Findings from this phase

Fixed (requested): priority wording no longer uses a numeral about the person; reflection print layout flows across pages; the lint rule relaxation was removed by fixing `scripts/fetch-onet.mjs`; "Not for this batch" has an Undo.

The browser tests exposed no further app defect that needed a code change. Open observations:

1. **Wording.** With one entry the app says "You entered Wonder as Working Genius geniuses" (plural for one item). Existing unit tests pin nearby phrasing, so it was left for a decision.
2. **A saved comparison from an old backup is not shown until both stories are opened.** A version-1 backup that names a comparison pair but has no record of stories met imports intact (the pair is kept in storage), yet the Compare page says there are not two examples to compare until each story has been opened once. An existing unit test requires that Compare offers only stories the person has met, so this was left as is; the browser test opens the story first and says so.
3. **Import dialog on a phone** opens scrolled to its buttons (above).

## Not tested

- Any browser other than headless Chromium (no Safari, Firefox, or mobile browsers), and no real phone or tablet.
- Screen readers, voice control, zoom to 200% or 400%, forced-colors mode. Dark mode is not offered.
- A real private window, a really full disk, or two tabs handled by a person.
- Paper printing.
- Performance and load time; the script size warning was not acted on.
- CI on GitHub, Node 22, and any hosted environment.
- Whether the stories, people moments, scenarios and tasters are true to the work (`CONTENT_REVIEW.md`).
- The founder has not yet seen or approved the screenshots.

**Status: VERIFIED_LOCAL / HOSTING_BLOCKED**
