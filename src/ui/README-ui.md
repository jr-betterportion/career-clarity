# UI guide for screen builders

`docs/DESIGN_GUIDE.md` is the authority; this file says what already exists so you reuse it. Screens hold no rules: call `src/rules` and `src/state` (see `src/README-core.md`).

## Phase B2b status

All seven former placeholders are built (`Clues`, `Compare`, `Reflection`, `NextStep`, `Taster`, `Settings`, `About`). The section below is kept for history.

## Replacing a placeholder

`Clues.tsx`, `Compare.tsx`, `Reflection.tsx`, `NextStep.tsx`, `Taster.tsx`, `Settings.tsx`, `About.tsx` in `src/ui/screens/` are placeholders. Replace the file contents and keep the named export (`Clues`, `Compare`, `Reflection`, `NextStep`, `Taster`, `Settings`, `About`). `src/App.tsx` already routes to them; do not touch the router. Other screens already link to `/clues`, `/reflection`, `/about`, `/settings` and `/taster/:experimentId/:roleId` (the conversation planner is linked as `/taster/worker_conversation/:roleId`).

## A new screen

```tsx
export function Clues() {
  const { state, dispatch } = useAppState();
  return (
    <Page title="My clues" width="wide" lead={<p className="lead">One line of purpose.</p>}>
      <div className="sections">          {/* 3rem between page sections */}
        <section className="stack">       {/* 1.5rem between blocks */}
          <h2>Said yes to</h2>
          ...
          <div className="actions">       {/* stacked full width on phones, a row from 600px */}
            <Button variant="primary" main>Choose a next step</Button>
            <LinkButton to="/">Back to Explore</LinkButton>
          </div>
        </section>
      </div>
    </Page>
  );
}
```

- `Page` renders the container, the one `h1` (`tabIndex={-1}`) and sets the tab title. The shell scrolls to the top and focuses that `h1` after every navigation (path or query change); you do nothing.
- State that should survive Back/Forward and is public (a step, a public id) goes in the query string with `useSearchParams`. Nothing the person typed or answered goes in a URL.
- Never recompute a position from saved answers on every render, or choosing an answer moves the page (see the `opening` state in `Questions.tsx` and `Scenarios.tsx`).
- When a pressed button disappears (remove, clear, save), send focus somewhere sensible (see `DislikesEditor`).
- `src/privacy.test.ts` scans all of `src`: no `fetch(`, `console.*`, `sessionStorage`, cookies or new `careerClarity:` key literals.
- Browser tests: the radio input covers its whole option, so use `getByRole('radio', { name }).check()`, not a click on the text.

## Components (`src/ui/components/`)

| Component | Props | Notes |
|---|---|---|
| `Page` | `title`, `heading?`, `width?: 'read' \| 'wide' \| 'library'`, `above?`, `lead?` | 38rem / 44rem / 72rem. `above` sits over the `h1` (progress). |
| `Button`, `LinkButton` | `variant?: 'primary' \| 'secondary' \| 'quiet' \| 'danger'` (default secondary), `main?` (48px), `icon?`, plus all `<button>` / router `Link` props | One primary per view. Quiet is the underlined text button. |
| `Icon` | `name` (`explore clues next check info alert ease chevron close search download plus`), `size?` | Drawn for this app (no third-party set, nothing to attribute). Always decorative, beside text. |
| `OptionGroup` | `legend`, `hint?`, `options: {value,label}[]`, `value`, `onChange`, `layout?: 'row' \| 'four' \| 'stack'`, `tone?: 'ui' \| 'read'`, `children?`, `pen?` | The one radio style. Use it for any single choice (resonance, source choice). |
| `ReactionGroup` | `legend`, `value`, `onAnswer`, `onClear?`, `reason?`, `onReason?`, `onApplyGenerally?`, `hint?`, `tone?` | Yes / No / Not sure, quiet Skip, Clear answer, optional why after No. Presentational. `REASON_OPTIONS` exported. |
| `SignalReaction` | `featureId`, `scope` (`GLOBAL_SCOPE` or story id), `legend`, `origin`, `tone?` | `ReactionGroup` bound to the store, with Undo on clear. Use this unless you need something unusual. |
| `WorkplaceReactionGroup` / `WorkplaceReaction` | group: `legend`, `value`, `onAnswer`, `onClear?`, `note?`, `onNote?`; bound: `id`, `legend`, `tone?` | Draining / Fine / Energizing / Not sure plus optional note. `WORKPLACE_OPTIONS` exported for labels. |
| `PeopleMoment` | `moment` | Heading, the moment, its bound reaction. |
| `StoryCard` | `story`, `level?: 'h2' \| 'h3'`, `reacted?`, `headsUps?`, `status?` | Whole card is one link. |
| `StoryBody` | `story` | Hook and narrative in reading type. |
| `IllustrativeLabel` | `story`, `short?` | The provenance line with reading time. `readingMinutes(story)` exported. |
| `JobFacts` | `roleId`, `tickedDislikeIds?` | The whole "About this job" block, source lines included, with the BLS "Job outlook" sub-block at its foot (sentences only; no color, badge or bar). |
| `ReasonChip` | `kind: 'heads_up' \| 'eases'`, children (`match.chip`) | 32px, not interactive. |
| `ReasonNote` | `kind`, `said`, `fact` | Two separate sentences, always. |
| `Note` | `tone?: 'info' \| 'caution' \| 'danger'`, `icon?`, `lead?`, `role?`, children | Tinted block with left edge. Put `<div className="actions">` inside for buttons. |
| `Checklist` | `legend`, `items: {id,label}[]`, `checkedIds`, `onToggle(id, checked)` | Native checkboxes, two columns from 600px. |
| `DislikesEditor` | none | The three lists plus own words with edit, remove and Undo. Drop it into My clues as is. |
| `TextField`, `TextArea` | `label`, `hint?`, `error?`, `optional?`, plus all `<input>` / `<textarea>` props (including `ref`) | Error sets `aria-invalid` and shows the message. Native `<select>`: wrap in `<div className="field">` with a `<label>`. |
| `Disclosure` | `summary`, `children`, `defaultOpen?`, `flush?` | Native `<details>`. |
| `Fold` | `title`, `id`, `level?`, `count?`, `defaultOpen?`, `children` | A page section that folds: the heading is the summary, with a count. Closed on a phone, open from 768px: `defaultOpen={useMedia(WIDE)}` (`src/ui/useMedia.ts`). Prints open. |
| `SourceDrawer` | `story` | "Sources for this example". |
| `Dialog` | `open`, `onClose`, `title`, `children`, `actions` | Native modal. Put `data-autofocus` on Cancel. Only for delete-everything and import-and-replace. |
| `DeleteEverythingDialog` | `open`, `onClose`, `onDelete`, `backupLabel`, `onBackup` | Ready for Settings: `onDelete={() => store.deleteEverything()}`. |
| `useToast().show` | `{ message, undo?, at? }` | 5s, or 8s with Undo. Cleared when the route changes (pass `at: '/path'` when the action itself navigates there) and by `useToast().clear()`. Every single removal: `toast.show({ message: 'Removed.', undo: () => dispatch(restoreAction, removed) })`. |
| `EmptyState` | `title`, `children?`, `action?`, `art?` | `h2`, one sentence, one action; `art` is an optional `EmptyArt` band above (first-visit states only). |
| `BatchProgress` | `current`, `total`, `noun?` | "Story 2 of 3" plus segments. |
| `WorthALook` | none | The "Worth a look" section (reasons and chips, no score). Used by Explore and My clues. |
| `SelectField` | `label`, `options: {value,label}[]`, `placeholder?`, `hint?`, `error?`, plus `<select>` props | Labelled native select (in `Field.tsx`). |
| `SavedTextArea`, `SavedTextField` | `saved`, `onSave(text) => message \| undefined`, plus field props | Text that saves as it is typed (notes, taster answers, conversation plan). A refused save shows the core's message and keeps the typed text. |
| `ReorderList` | `label`, `noun`, `items: {id,name,detail?}[]`, `onMove?`, `onRemove?`, `ordered?`, `from?`, `empty?` | Up / Down / Remove buttons, focus kept on the pressed button, results announced. Priorities, entered themes, the dependency taster, chosen directions (`ordered={false}`). |
| `StepCheckIn` | `record`, `write(patch)`, `setStatus(status)`, `noteLabel`, `noteField?`, `saveLabel?`, `primary?`, `withStop?`, `defaultStatus?` | What was learned, date-only date and self-reported status for one saved step. Next step and the taster page. |
| `AssessmentIntake` | none | The four "results you already have" panels (one open at a time). My clues only; link to it with `/clues?open=results`. |

Artwork (`src/ui/art/`, rules in `docs/DESIGN_GUIDE.md` section 11): `HeroArt` (Explore poster), `RoleTiles` (library card, inside `StoryCard`), `EmptyArt kind` (first-visit empty states, via `EmptyState`'s `art` prop), `StoryLine` (top of a story), `RestLine` (reflection, end of a set), `AnswerPen` (inside a story answer: pass `pen` to `OptionGroup` / `ReactionGroup`; `SignalReaction` does it inside a story). Per-role art is data in `roleArt.ts`; styles in `styles/art.css`. Never put art behind text or on a form.

Also: `downloadText(filename, text, type?)` and `backupFilename(kind?, extension?)` in `src/ui/download.ts`; `NotFound` in `screens/NotFound.tsx` takes `title` and children for "not available" states (use it for unknown taster ids).

## CSS (`src/ui/styles/`, plain CSS, imported once from `main.tsx`)

`tokens.css` (every custom property from the guide; use the semantic names, never hex), `base.css` (reset, fonts, type), `layout.css` (shell, containers, rhythm), `components.css`, `print.css` (scaffold: hides chrome and buttons, opens details, prints link URLs; add `.no-print` / `.print-only` where the reflection needs them).

| Class | Use |
|---|---|
| `sections` / `stack` / `stack-sm` / `stack-xs` | Vertical gaps of 3rem / 1.5rem / 0.75rem / 0.5rem between children. |
| `actions` | Button row (stacked on phones). |
| `cluster`, `cluster cluster--loose` | Wrapping row for chips / for quiet buttons. |
| `card-grid`, `card-grid card-grid--3` | 1 / 2 (600px) / 3 (1024px) columns. |
| `card` | The one surface: border, no shadow. Never nest. |
| `prose` | 18px reading text at the 38rem measure. `prose moment` adds the terracotta left rule (use sparingly). |
| `lead`, `meta`, `figure`, `h3`, `hook` | 18px intro line; 14px muted line; a published job figure; h3 size on another tag; Lora italic. |
| `link-list` | Bordered rows of links, each `<a>` holding a title `<span>` and a `<span className="meta">`. |
| `row-list` | Bordered rows of text with quiet buttons at the right (`row-list__text`). Use for priorities, directions, saved results. |
| `field-pair`, `compare-pair` | Two columns from 600px (two fields; the two sides of a comparison). |
| `panels` + `disclosure disclosure--panel` | Bordered rows that open in place, with a title and a status line in the summary. |
| `advice-list` / `advice` / `advice__meta` | Reflection items: reading text, then one quiet line of provenance, link and Hide. |
| `table-wrap` | The focusable, named sideways-scroll region for taster tables. |
| `saved-line` | A `role="status"` line that takes no space while empty. |
| `plain-list`, `rule`, `field`, `field-row`, `field-legend`, `toggle` (button with `aria-pressed`), `visually-hidden`, `icon-line` | As named. |

Breakpoints: 600px, 768px (nav moves to the header), 1024px. Hover styles only inside `@media (hover: hover)`. Motion uses the `--dur-*` tokens, which drop to 0.01ms under reduced motion.

Dates on screen and in print go through `longDate` (`src/ui/dates.ts`): "November 27, 2026". `Button` has a `danger-outline` variant for the button that opens a destructive dialog.
