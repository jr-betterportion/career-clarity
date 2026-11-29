# Career Clarity design guide

Written 2026-11-27 (phase A2). For the people building `src/ui` and the reviewer checking screens. Product behavior lives in `docs/PRODUCT_RULES.md` and `docs/BUILD_PLAN.md`; this guide covers how it looks, reads and responds. Where this guide gives a value, use that value.

## 1. Design intent

Career Clarity is a reading product. An unsure 18-26 year old, often a missionary finishing their years or a campus-ministry student, opens it on a phone, reads about a working day, notices a reaction and picks one small next step. It should feel calm, editorial, warm and trustworthy: a well-set page with a few clear controls, like a good long-read article with a pencil beside it.

It is never an assessment form, a dashboard or a gamified feed. The stories surface what drains people; the interface records that plainly and never adds pressure of its own.

Spend the boldness in one place: the story typography (Lora headings, generous 18px text). Everything else stays quiet.

> Note, 2026-11-28 (artwork): JR approved decorative artwork in two registers. It is the one other bold thing, and it lives only in its own bands; see section 11. The ban on decorative imagery that this guide had before is replaced by that section.

Do not build any of these:

- Purple or any gradient fills, glassmorphism, background blur, glow.
- Emoji as icons or bullets. Use one inline SVG stroke icon set (1.5px stroke, 20px, `currentColor`), always beside a text label.

  > Note, 2026-11-27 (unslop pass): icons come in two sizes only, 20px beside 16px text and 16px beside 14px text (plus the 12px check inside a selected option), and the stroke is scaled so it is 1.5px on screen at every size. The 18px size is gone.
- Centered-everything. Text is left aligned. Only the empty-state block and dialog buttons on mobile may be centered or full width.
- Cards inside cards. One level of surface only; inside a card, separate with spacing or a hairline.
- Heavy or always-on shadows. Cards have a border and no shadow.
- Bouncy, springy or looping animation; scroll-reveal on every section; hover lift on every card.
- Streaks, badges, points, confetti, percent-complete rings, countdowns, "keep going" nudges.
- Gauges, big numerals, stat strips, or red/green coloring on job figures.
- Template chrome: tracked ALL-CAPS labels above headings, "01 / 02 / 03" markers (the design reference image uses these; do not copy them), meta strings joined with middle dots, arrows appended to link text.
- Invented portraits, names, company logos or interview badges.

The brand's cream background, serif headings and terracotta accent are also a common generated-page look. The brand is fixed, so we follow it, and we keep it from looking generic by leading with navy and blue, using terracotta in under 3% of any screen, and avoiding the chrome above.

## 2. Tokens

Put these in `src/ui/tokens.css`. Components use the semantic names only, never raw hex. Light theme only; set `color-scheme: light`.

```css
:root {
  color-scheme: light;
  /* Brand (from betterportion-site) */
  --porcelain: #f7f1e7; --sand-clay: #e8d8be; --soft-taupe: #b7a087;
  --ocean-deep: #123b5d; --ocean-navy: #0d2340; --action-blue: #1f5f8b;
  --support-blue: #4a7ea1; --terracotta: #e4b39a; --body-blue: #2c4a66;

  /* Surfaces */
  --bg: #f7f1e7;              /* page */
  --surface: #fdf9f1;         /* cards, inputs, dialogs */
  --surface-sunken: #efe6d6;  /* facts block, bar track, footer */

  /* Text */
  --text-heading: #0d2340;
  --text-body: #2c4a66;
  --text-muted: #526a81;      /* darker than the brand's #5a7188, see contrast note */
  --text-accent: #8f5538;     /* terracotta ink */
  --link: #1f5f8b;

  /* Actions */
  --primary: #1f5f8b; --primary-hover: #17496c; --primary-pressed: #123b5d;
  --on-primary: #f9f5ee;
  --focus-ring: #1f5f8b;

  /* Lines */
  --border: #dacdbc;          /* decorative hairlines only */
  --border-strong: #c7b49f;   /* card edges */
  --border-control: #857059;  /* inputs, unselected options, checkboxes */
  --accent-line: #b4785a;     /* terracotta rule, 2px or thicker */

  /* States */
  --selected-bg: #dde9f1; --selected-border: #123b5d;
  --hover-bg: #efe6d6;
  --info-bg: #e3ecf2;    --info-ink: #123b5d;     /* "eases" reasons, saved, neutral notes */
  --caution-bg: #f6e3d6; --caution-ink: #7a4428;  /* heads-up, storage warnings */
  --danger: #9c2f1e;     --danger-hover: #7f2417; --danger-bg: #f7e4dd;  /* errors, delete */
  --disabled-bg: #e9e2d5; --disabled-text: #6f7f8e;
  --bar-track: #efe6d6;  --bar-fill: #1f5f8b;

  /* Type */
  --font-display: 'Lora Variable', ui-serif, Georgia, serif;
  --font-text: 'Work Sans Variable', ui-sans-serif, system-ui, sans-serif;
  --text-sm: 0.875rem;   /* 14px: meta, source lines, helper text. Nothing smaller. */
  --text-base: 1rem;     /* 16px: UI text, labels, buttons, inputs */
  --text-read: 1.125rem; /* 18px: story narrative, reflection paragraphs */
  --text-h3: 1.25rem;    /* 20px */
  --text-h2: 1.5rem;     /* 24px; 1.75rem from 768px */
  --text-h1: 1.875rem;   /* 30px; 2.5rem from 768px */
  --lh-tight: 1.2; --lh-heading: 1.3; --lh-ui: 1.5; --lh-read: 1.7;
  --measure: 38rem;      /* reading column, about 62-68 characters at 18px */

  /* Space (use only these) */
  --s-1: 0.25rem; --s-2: 0.5rem; --s-3: 0.75rem; --s-4: 1rem;
  --s-5: 1.5rem;  --s-6: 2rem;   --s-7: 3rem;    --s-8: 4rem;

  /* Shape */
  --radius-md: 0.5rem;   /* buttons, inputs, options, chips */
  --radius-lg: 0.75rem;  /* cards, dialogs, blocks */
  --radius-full: 999px;  /* bars and progress segments only */
  --shadow-raised: 0 1px 2px rgb(13 35 64 / 0.06), 0 4px 12px rgb(13 35 64 / 0.08);  /* toast */
  --shadow-overlay: 0 2px 6px rgb(13 35 64 / 0.08), 0 16px 40px rgb(13 35 64 / 0.18); /* dialog */

  /* Motion */
  --dur-fast: 120ms; --dur: 180ms; --dur-slow: 240ms;
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);  /* ease-out, no overshoot */

  --tabbar-h: 3.5rem;    /* 56px mobile tab bar */
  --z-tabbar: 10; --z-toast: 20;
}
```

Type rules:

- Lora for `h1`-`h3` and the story hook only, weight 500, `--lh-heading`, color `--text-heading`, `text-wrap: balance`. Work Sans for everything else: 400 for text, 500 for labels and buttons, 600 for selected options and emphasis.
- Story narrative and reflection paragraphs: `--text-read`, `--lh-read`, `max-width: var(--measure)`, paragraph gap `--s-4`. At 360px this gives about 36 characters a line, which is fine for a phone.
- No italics except the story hook. No uppercase labels. No letter-spacing changes. Figures use `font-variant-numeric: tabular-nums`.
- Inputs are 16px or larger so iOS does not zoom on focus.

> Note, 2026-11-27 (unslop pass): names that label a row (a clue's activity, a comparison column, a taster material) are labels, so they are weight 500 like every other label, not 600. With 600 on every row nothing on the page led. 600 stays for selected options, the job figure, note leads and a saved step's status.

Motion rules: animate only `opacity`, `transform`, `background-color`, `border-color`, and list the properties (never `transition: all`). Hover and press use `--dur-fast`; disclosure, dialog and toast entry use `--dur`; nothing exceeds `--dur-slow`. Dialogs and toasts fade and move 8px; nothing else moves. Under `prefers-reduced-motion: reduce`, all durations are `0.01ms` and nothing translates.

> Note, 2026-11-28 (artwork): the artwork has its own slower, one-time motion and two tokens, `--ease-art` and `--marigold`. Its rules are in section 11; the rules above still hold for every control.

### Contrast (computed, WCAG 2 formula)

Text needs 4.5:1 (3:1 at 24px or 18.5px bold and larger). Control boundaries, focus rings and meaningful graphics need 3:1.

| Foreground | on `--bg` #f7f1e7 | on `--surface` #fdf9f1 | on `--surface-sunken` #efe6d6 | Verdict |
|---|---|---|---|---|
| `--text-heading` #0d2340 | 14.04 | 15.02 | 12.74 | Pass |
| `--text-body` #2c4a66 | 8.20 | 8.78 | 7.44 | Pass |
| `--text-muted` #526a81 | 5.00 | 5.35 | 4.54 | Pass |
| Brand muted #5a7188 (not used) | 4.50 | 4.82 | 4.08 | Fails on sunken, no margin on porcelain |
| `--link` / `--primary` #1f5f8b | 6.09 | 6.52 | 5.53 | Pass (text, ring, bar fill) |
| `--text-accent` #8f5538 | 5.30 | 5.67 | 4.81 | Pass |
| `--danger` #9c2f1e | 6.58 | 7.04 | not used | Pass |
| `--border-control` #857059 | 4.19 | 4.48 | 3.80 | Pass for boundaries (3:1) |
| `--accent-line` #b4785a | 3.24 | 3.46 | 2.94 | Lines only, not on sunken, never text |
| `--support-blue` #4a7ea1 | 3.90 | 4.17 | 3.54 | Graphics only, never text |
| `--terracotta` #e4b39a | 1.67 | 1.78 | 1.51 | Decoration only |
| `--border` / `--border-strong` | 1.39 / 1.79 | 1.49 / 1.91 | n/a | Decoration only |

| Pairing | Ratio | Verdict |
|---|---|---|
| `--on-primary` on `--primary` / hover / pressed | 6.30 / 8.76 / 10.68 | Pass |
| `--on-primary` on `--danger` / `--danger-hover` | 6.81 / 8.92 | Pass |
| Heading / body / muted on `--selected-bg` #dde9f1 | 12.77 / 7.46 / 4.55 | Pass |
| `--selected-border` on `--selected-bg` / `--bg` / `--surface` | 9.40 / 10.33 / 11.05 | Pass |
| `--info-ink` / body / muted on `--info-bg` #e3ecf2 | 9.70 / 7.70 / 4.69 | Pass |
| `--caution-ink` / body / muted on `--caution-bg` #f6e3d6 | 6.29 / 7.41 / 4.52 | Pass |
| `--danger` / heading on `--danger-bg` #f7e4dd | 6.02 / 12.84 | Pass |
| `--link` on info / selected / caution tints | 5.72 / 5.54 / 5.50 | Pass |
| `--bar-fill` on `--bar-track` | 5.53 | Pass |
| `--text-heading` on `--terracotta` | 8.42 | Pass (navy text on a terracotta fill is allowed) |
| `--disabled-text` on `--disabled-bg` | 3.20 | Exempt (inactive), still legible |
| `--border-control` on `--selected-bg` | 3.81 | Pass |
| Toast: `--on-primary` on `--text-heading` | 14.51 | Pass |

Terracotta `#e4b39a` rules. Allowed: a 2-3px decorative rule or left edge beside text that already carries the meaning, the `::selection` tint, a small decorative mark in the header, a fill behind navy text. Not allowed: text or icons in terracotta on any light surface, a control border, a focus ring, a selected state, or the only signal of anything. For terracotta-colored text use `--text-accent`; for a terracotta line that must be seen use `--accent-line` at 2px or more on `--bg` or `--surface`.

No green is added. Positive notes use the blue info tint; the palette has no green and the app has no "correct" answers to mark.

## 3. Layout

Mobile first, designed at 360px, must also work at 320px.

| Name | Min width | What changes |
|---|---|---|
| base | 0 | One column, 16px side padding, bottom tab bar |
| `sm` | 600px | Library and comparison go to two columns; 24px side padding |
| `md` | 768px | Nav moves into the header, tab bar removed; larger h1/h2 |
| `lg` | 1024px | Library goes to three columns; 32px side padding |

Containers: reading pages (story, reflection, questions, scenarios, taster, next, settings, about) use `max-width: var(--measure)`; Explore, My clues and Compare use `max-width: 44rem`; the library uses `max-width: 72rem`. Containers are centered in the viewport; text inside is left aligned. Vertical rhythm: `--s-7` between page sections, `--s-5` between blocks, `--s-3` between a label and its control.

> Note, 2026-11-27 (unslop pass): Explore now uses the reading width (`--measure`) too. At 44rem its story text stopped at 38rem while the lines and links around it ran on to 44rem, so the right edge was ragged. The gap under a heading is also one rule now (`layout.css`): 8px to the text that introduces its section, 16px to a ruled quote, 12px to a list of links. It used to be 8, 12 or 24px depending on which wrapper a screen happened to use.

Page shell, in DOM order:

1. Skip link "Skip to content" as the first focusable element, visible on focus, targets `<main id="main" tabindex="-1">`.
2. `<header>`: wordmark "Career Clarity" (Lora 20px, links to `/`) on the left; "Settings" text link on the right (44px tall). A single `role="status"` save line sits under the wordmark in `--text-sm` muted ("Saved on this browser"). The header is in normal flow and scrolls away. It is never sticky.
3. Primary nav `<nav aria-label="Primary">` with exactly three links: Explore, My clues, Next step. The current one has `aria-current="page"`.
   - From 768px: inline in the header, Work Sans 16px weight 500, 44px tall. Current item is `--text-heading` with a 2px `--accent-line` underline 8px below the text; others are `--text-body`.
   - Below 768px: a bottom tab bar, `position: fixed`, full width, height `--tabbar-h` plus `env(safe-area-inset-bottom)`, opaque `--surface`, 1px `--border-strong` top line, no blur, no shadow. Three equal cells, each a 20px icon above a 14px label. Current item is `--text-heading`, weight 600, with a 3px `--primary` bar on the cell's top edge; others are `--text-body`.
4. `<main>`.
5. `<footer>` on `--surface-sunken`: "Career Clarity by Better Portion", then links: About and sources, Settings and your data. `--text-sm`.

How the tab bar never covers a focused control:

- `html { scroll-padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 1rem); }` below 768px, so the browser scrolls a focused control clear of the bar.
- `body` gets the same value as `padding-bottom`, so the footer and the last control can always scroll above the bar.
- The tab bar is the only fixed or sticky element in the app. Page actions ("Next story", "Save") sit in the page flow, never in a second sticky bar.
- Toasts sit above the bar (`bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 0.75rem)`).
- Dialogs use native `<dialog>.showModal()`, which makes the bar inert.
- The bar is hidden in print.

Grids:

- Library: `grid-template-columns: 1fr` at base, `repeat(2, 1fr)` from 600px, `repeat(3, 1fr)` from 1024px; gap 16px at base, 24px from 600px. Cards in a row share height. Search and filters sit above the grid in one column and wrap; they never scroll sideways.
- Comparison: not an HTML table. One `<section>` per heading (Activities, Setting, Possible attraction, Possible tension, Important unknown, Entry questions, Next experiment), each with an `h3` and two blocks, each block starting with the role name in weight 600. Blocks stack at base and sit side by side (`1fr 1fr`, 24px gap) from 600px. The two role names are shown once at the top as `h2`s as well.

  > Note, 2026-11-27 (unslop pass): from 600px the two pickers sit side by side on the same two columns and gutter as the comparison under them, instead of stacked full width.

## 4. Component rules

Shared rules for every interactive element:

- Minimum target 44 by 44px (reaction options and checklist rows 48px), with at least 8px between adjacent targets.
- `:focus-visible`: `outline: 2px solid var(--focus-ring); outline-offset: 2px`. Never remove it. Never rely on a color change alone for focus.
- `touch-action: manipulation`; `cursor: pointer` on clickable things; hover styles only inside `@media (hover: hover)`.
- Disabled: `--disabled-bg`, `--disabled-text`, `cursor: not-allowed`, plus the real `disabled` attribute (or `aria-disabled="true"` when the control must stay focusable). Prefer leaving a button enabled and explaining on press over disabling it.
- Navigation uses `<a>`; actions use `<button>`.

**Buttons.** Height 44px (48px for the page's main action on mobile), padding 0 20px, radius `--radius-md`, Work Sans 16px weight 500, sentence case, a verb and an object ("Read the next story", not "Continue").

| Variant | Default | Hover | Pressed | Use |
|---|---|---|---|---|
| Primary | `--primary` fill, `--on-primary` text | `--primary-hover` | `--primary-pressed`, `scale(0.98)` | The one main action in a view |
| Secondary | `--surface` fill, 1px `--border-control`, `--text-heading` text | `--hover-bg` fill | `--selected-bg` fill | Alternatives ("Stop here", "Cancel") |
| Quiet | no fill, `--link` text, underlined | `--primary-hover` text | same | Skip, Clear answer, Edit, Undo |
| Danger | `--danger` fill, `--on-primary` text | `--danger-hover` | same, `scale(0.98)` | Only inside the delete dialog |

One primary button per view. A dialog counts as its own view. On mobile, the main action is full width; a secondary action sits below it, also full width. Never two filled buttons side by side.

**Reaction group: Yes / No / Not sure, with Skip.** A `<fieldset>` whose `<legend>` is the activity or question in full ("Look for a pattern in a recurring defect"). Inside, three native radio inputs, each wrapped in a `<label>` styled as an option: 48px tall, equal widths in one row (`grid-template-columns: repeat(3, 1fr)`, 8px gap), `--surface` fill, 1px `--border-control`, radius `--radius-md`. Each option shows an 18px ring at the left and the word. Nothing is preselected. Arrow keys move between options (native radio behavior).

- Selected: `--selected-bg` fill, 2px `--selected-border`, weight 600, and the ring becomes a filled navy disc with a check mark. Three signals besides color: border weight, text weight, check mark.
- Hover: `--hover-bg`. Pressed: `--selected-bg`. Focus: the ring outline on the label via `:has(:focus-visible)`.
- "Skip" is a quiet button to the right of or below the group, not a fourth segment, because it is the absence of an answer. After skipping, the row shows "Skipped" in muted text with an "Answer" quiet button. After any answer, a "Clear answer" quiet button appears.
- The answer saves the moment it is chosen. The optional "why" for No opens inline below the group as a disclosure, never as a modal, and closing it keeps the answer.

**Reaction group: Draining / Fine / Energizing / Not sure.** Same construction and states. Layout is a 2 by 2 grid below 480px and four in a row from 480px. Order is always Draining, Fine, Energizing, Not sure. All four look identical when unselected and identical when selected: no red for Draining, no warm color for Energizing. An optional "Add a note" disclosure opens a textarea below.

**Story card (in lists).** `<article>` on `--surface`, 1px `--border-strong`, radius `--radius-lg`, padding 20px, no shadow. Content in order: role title (`h3`, Lora), setting (16px, body color), the hook (Lora italic 18px, up to three lines), then one muted 14px line: "Illustrative example. About 1 minute to read." The whole title is the link; the card has no second link or button. Hover: border becomes `--border-control` and the title underlines; no lift. If the person has reacted to it, show "You reacted to this" with a check icon in muted text. Roles with a heads-up show the heads-up chip; they are never dimmed or reordered to the bottom.

**Full story page.** Order: batch progress (if in a batch), role as `h1`, setting, the label "Illustrative example - not an employee interview" with reading time, hook, narrative, "The satisfying part" and "The hard part" as `h2` blocks, people moment, "Would you want this in your day?" reactions, job facts, heads-up and eases notes, sources disclosure, next action. The label is a plain 14px `--text-muted` line with a small info icon, directly under the setting and always visible without scrolling at 360px. It is not a colored badge and it is not hidden in a tooltip. No portrait, avatar, name or company.

**Job facts block.** A `<section>` on `--surface-sunken`, radius `--radius-lg`, padding 20px, headed `h2` "About this job" with the sub-line "Facts about the occupation from O*NET surveys of workers. Not a measure of you." Each fact is a list item:

- The sentence in 16px body text, with the figure inside the sentence at the same size, weight 600: "**72%** of workers surveyed sit more than half the time."
- Under it a 6px bar: full-width `--bar-track`, `--bar-fill` to the percentage, radius `--radius-full`, `aria-hidden="true"` (the sentence carries the value). Always the same blue. Never colored by the person's dislikes.
- Show three facts; "More job facts" discloses the rest. Facts tied to a ticked dislike come first.
- Source line, 14px muted, always visible: "Source: O*NET 31.0, 29-1141.00 Registered Nurses." followed by an "About this data" link to `/about`. Where the mapping is a broader occupation, add the role's mapping note as a second line.
- To keep it from reading as a score about the person: no "you" or "your" in a fact sentence, no display-size numerals, no circles or gauges, no totals or averages across facts, and the block never sits inside the "Worth a look" reasons.

**Heads-up and eases reasons.** Two forms, same colors.

- Note (story and role pages): a block with a 3px left edge, an icon and a bold lead word. Heads-up: `--caution-bg`, `--caution-ink` lead, icon and edge. Text in body color: "Heads-up. You said lots of phone time drained you. 81% of workers surveyed in this occupation are on the phone every day." Eases: `--info-bg`, `--info-ink` lead and icon, edge `--primary`. "Eases this. You said sitting all day drained you. 12% of workers surveyed sit more than half the time." What the person said and the job figure are separate sentences.
- Chip (cards and Worth a look): 32px tall, radius `--radius-md`, 14px weight 500, icon plus words: "Heads-up: daily phone calls", "Fewer daily phone calls". Chips are not interactive. They wrap; they never truncate.

**People moment block.** Inside the story, after the narrative: `h2` "A moment with people", the two or three sentence moment in `--text-read` with a 3px `--accent-line` left edge and 16px left padding (one of the few terracotta uses), then the legend "How would this sit with you?" and the Draining group. Supportive and hard moments look the same.

**Checklists (dislikes).** Three `<fieldset>`s with legends "Tasks", "Conditions", "People and leadership". Native checkboxes, 20px box with `accent-color: var(--primary)`, in a 48px row where the whole row is the label. Checked rows get `--selected-bg` and weight 500. Two columns from 600px. Below the lists: a labelled text input "Something else, in your own words" with an "Add" secondary button; added items appear as a list with "Edit" and "Remove" quiet buttons. "Skip this step" is a quiet button beside the primary "Save and go on". Ticks save as they are made.

**Forms and inline errors.** Visible `<label>` above every field (never placeholder-only), optional helper text below in 14px muted, both tied with `aria-describedby`. Inputs: 48px tall, `--surface` fill, 1px `--border-control`, radius `--radius-md`, padding 0 12px, 16px text. Focus: ring plus border `--primary`. Error: 2px `--danger` border, `aria-invalid="true"`, and a message below with an alert icon in `--danger` 14px weight 500, that says what happened and how to fix it ("That is not a four-letter type. Use letters like INFJ."). Validate on blur and on save, not per keystroke; once an error shows, re-check on input and clear it the moment the value is valid. On a failed save, focus the first invalid field. Mark optional fields "(optional)"; nearly every field here is. Selects are native `<select>`. Never block paste or typing.

**Source disclosure.** Native `<details>` with `<summary>` "Sources for this example", 44px tall, chevron that rotates 90 degrees. Inside: source name, O*NET-SOC code, link, and the "pending human review" status in plain words. Not a side drawer, not a tooltip.

**Dialogs.** Native `<dialog>` opened with `showModal()`: `--surface`, radius `--radius-lg`, padding 24px, `max-width: 28rem`, 16px from screen edges, `--shadow-overlay`, backdrop `rgb(13 35 64 / 0.45)`, no blur. Title is an `h2` that says the action. Esc and Cancel close it; focus returns to the button that opened it.

- Delete everything: body says exactly what is removed ("This removes your reactions, notes, results and plans from this browser. It cannot be undone.") and offers "Download a backup first" as a quiet button. Buttons: "Cancel" (secondary, focused on open) and "Delete everything" (danger).
- Import and replace: body states what is on this browser now and what the file holds (dates, counts). Buttons: "Cancel" (secondary, focused) and "Replace with this file" (primary). An invalid file never opens this dialog; it shows an inline error next to the file input and leaves current data alone.

**Toasts and save status.** Routine saving is silent: the selected state is the feedback, and the header `role="status"` line updates ("Saved on this browser"). Toasts are only for discrete events: "Removed. Undo", "Backup downloaded", "Import complete", "You can choose up to three directions." One at a time, `--text-heading` fill with `--on-primary` text (14.51:1), radius `--radius-md`, `--shadow-raised`, `max-width: 24rem`, inside one `aria-live="polite"` region, never taking focus. Plain toasts close after 5 seconds; toasts with Undo stay 8 seconds, pause while hovered or focused, and have a close button. If storage is unavailable, show a persistent caution note at the top of `<main>` instead ("Your answers are not being saved on this browser. Download a backup to keep them."), with the download button in it.

**Empty states.** Left aligned inside the normal container: an `h2` that says what is true ("Nothing here yet"), one sentence on why and what would fill it, and one action. No mascot, no apology.

> Note, 2026-11-28 (artwork): a first-visit empty state may carry a small bold-shapes poster above its heading (`EmptyState`'s `art` prop; used on My clues and Compare). A "no results" or "not available" state stays plain. See section 11.

> Note, 2026-11-27 (unslop pass): a page heading never ends in a full stop, so the two "not available" headings read "That example is not available" and "That activity is not available". The sentence under them keeps its punctuation. The same goes for a taster instruction when it is shown as a heading.

**Batch progress.** Above the story title: the text "Story 2 of 3" in 14px muted, then three 6px segments (filled `--bar-fill` for read and current; hollow with a 1px `--border-control` outline for not yet), `aria-hidden` because the text says it. No percentage, no check-mark celebration, no "almost there". "Stop here" is always available as a secondary button next to "Read the next story".

**Priority reordering.** An `<ol>` of up to three rows. Each row: position number, label, then three 44px icon buttons with full names: "Move Investigating problems up", "Move Investigating problems down", "Remove Investigating problems from priorities". At the ends, the impossible move uses `aria-disabled="true"` and stays focusable. After a move, focus stays on the same button of the moved row and a polite live region says "Investigating problems is now priority 1 of 3." No drag handles.

**Directions (up to three).** Same row pattern without ordering. Picking a fourth is refused with the toast above and an inline line under the list; the buttons are not silently disabled.

**Print layout (reflection).** `@media print`: hide header, nav, tab bar, footer links, buttons, toasts and the faith note field if empty; white background, `--text-heading` for all text, tints removed, hairlines kept; Lora headings, Work Sans 11pt text at 1.5; page margin 18mm; `break-inside: avoid` on each section and `break-after: avoid` on headings; open every `<details>`; print link URLs after source links; end with "Career Clarity by Better Portion" and the date printed. The "Print or save as PDF" button is secondary and sits at the top and the bottom of the reflection.

## 5. UX laws, applied here

| Law | Rule in this app |
|---|---|
| Hick's law | One decision per block. A reaction group has three answers plus a quiet Skip. A view has one primary button. `/questions` is three separate steps (activity prompts, work conditions, dislikes), each with its own heading and skip, never one long form. The eight activity prompts are shown one at a time. |
| Fitts's law | Main actions are full width on mobile and sit directly under the content they follow. Reaction options are 48px tall and span the column. Primary nav is at the thumb on mobile. Destructive actions are far from primary ones and only inside a dialog. |
| Jakob's law | Bottom tab bar on phones, top nav on desktop, underlined links, native radios, checkboxes, selects, `<details>` and `<dialog>`. Back and Forward work everywhere. No invented gestures; nothing is swipe-only. |
| Miller's law and chunking | The story is short paragraphs. Dislikes are in three named groups. Job facts show three, then disclose. The reflection is named sections of a few lines each. Worth a look shows at most five roles; directions at most three. |
| Progressive disclosure | Sources, extra job facts, the "why" after No, notes, and each assessment framework are closed until asked for. Nothing required is hidden inside a disclosure. |
| Zeigarnik and goal-gradient | "Story 2 of 3" and "Pick up where you left off" show where the person is. Only that. No streaks, no percent complete, no reminders, no penalty or guilt copy for stopping, and "Stop here" has the same visual weight as a secondary action every time. |
| Peak-end rule | The reflection is the best-set page in the app: the person's own words quoted back, one next step, and an ending line that treats "still unsure" as a real result. After saving a next step, the screen says what was saved and stops. No upsell, no "explore more" wall. |
| Recognition over recall | The person ticks dislikes from a list rather than recalling them. Every reflection statement shows what it came from ("You said No to..."). Compare uses identical headings for both roles. Assessment themes are picked from lists, not typed from memory. |
| Tesler's law | The app carries the complexity: it normalizes input, saves automatically, picks the batch, orders the facts. The person never sees weights, IDs, schema words or score mechanics. |
| Postel's law | Accept `" infj-t "` and store type `INFJ` with suffix `T`; accept any case and stray spaces; trim own-words text; ignore a trailing newline. Reject only what cannot be understood, and say how to fix it. |
| Aesthetic-usability | Consistent spacing, one type scale and one option style everywhere. A tidy page earns patience for long reading, so alignment and rhythm errors are treated as bugs. |
| Doherty threshold | Every tap shows its result within 100ms (selected state first, storage after). Nothing local shows a spinner. If a lazily loaded route takes over 300ms, show the text "Loading..." and nothing animated. |
| Error prevention, undo over confirm | Removing one dislike, reaction, note, priority, direction or saved result happens at once with an Undo toast. Only two actions get a confirm dialog: delete everything and import-and-replace. Import validates before it can replace anything. |
| Von Restorff | The only filled blue shape in a view is its primary button. Heads-up notes are the only warm-tinted blocks. If everything is emphasized, remove emphasis. |
| Serial position | Draining and Yes come first, Not sure last, in the same order everywhere so position can be learned. |

## 6. Copy and tone

- Plain words, second person, short sentences, active voice. Sentence case for headings, buttons and labels. Write for someone who has held a job, served a mission year or led on campus.
- No exclamation marks. No emoji. No arrows in link text. Use numerals for counts ("3 stories").
- Use: "worth a look", "in this example", "you said", "still unclear", "a question to test", "heads-up", "workers surveyed", "this browser".
- Never use: "perfect career", "your true type", "scientifically matched", "you lack the talent", "guaranteed fit", "everyone like you" (from `docs/PRODUCT_RULES.md` section 10). Also never: "match", "fit score", "% match", "your result", "personality", "aptitude", "you are a...", "recommended for you", "unlock", "journey", "streak", "level", "don't give up", "almost there".
- A button says what it does, and the confirmation uses the same word: "Save next step" then "Next step saved".
- Job facts are about workers surveyed, never about the person. The person's reactions are quoted as theirs: "You said No to cold calling."
- Uncertainty is stated as a fact, without consolation or cheer: "Still unclear: how you would find repeated documentation." "There is not enough to go on yet. A few more examples would help, or you can stop here." "Finishing unsure is a real result. You now know two things to check."
- Draining reactions are recorded neutrally. Never dramatize ("That sounds awful") and never reassure ("Don't worry").
- Empty states say what is true and offer one step: "You have not reacted to anything yet. Read one example and say what you think."
- Errors say what happened and what to do, with no blame and no apology: "That file is not a Career Clarity backup. Your current answers are unchanged."
- Assessment context is always attributed: "You entered INFJ. One possibility to consider:..." Never "As an INFJ, you...".
- The faith prompt appears once, marked optional, in the reflection. Nothing else assumes faith.
- Storage is described plainly: "Saved on this browser only. Clearing your browser data removes it." Never "secure", "encrypted" or "synced".

## 7. Accessibility checklist (WCAG 2.2 AA)

- [ ] 1.3.1 One `h1` per route; headings step by one level; `header`, `nav` (labelled), `main`, `footer` landmarks; groups use `fieldset` and `legend`.
- [ ] 1.4.1 No meaning by color alone: selected options have a check and heavier border; heads-up and eases have icon and lead words; errors have icon and text.
- [ ] 1.4.3 Text pairs are only those in the contrast tables, all 4.5:1 or better.
- [ ] 1.4.4 and 1.4.10 Usable at 200% text zoom and at 320 CSS px wide with no sideways scrolling and nothing clipped; no fixed heights on text containers.
- [ ] 1.4.11 Input, option and checkbox boundaries use `--border-control`; focus ring and bars are 3:1 or better.
- [ ] 1.4.12 Text spacing overrides do not clip or overlap content.
- [ ] 1.4.13 No content appears on hover only; there are no tooltips.
- [ ] 2.1.1 and 2.1.2 Everything works by keyboard; no traps; dialogs close with Esc.
- [ ] 2.4.1 Skip link is first in the tab order and moves focus to `main`.
- [ ] 2.4.2 Each route sets a specific `<title>` ("Quality engineer, manufacturing team - Career Clarity").
- [ ] 2.4.3 On route change, focus moves to the new page's `h1` (`tabindex="-1"`); focus returns to the opener when a dialog closes.
- [ ] 2.4.7 Focus is always visible with the 2px ring.
- [ ] 2.4.11 A focused control is never hidden by the tab bar or a toast (scroll padding in place; test by tabbing through each page at 360 by 640).
- [ ] 2.5.7 Reordering works with buttons; nothing needs dragging.
- [ ] 2.5.8 Targets are 44px (well above the 24px minimum) with 8px gaps; inline text links are the only exception.
- [ ] Reduced motion (good practice; the related criterion 2.3.3 is AAA): `prefers-reduced-motion` removes all movement.
- [ ] 3.2.2 Choosing an answer never navigates or moves focus.
- [ ] 3.3.1, 3.3.2, 3.3.3 Every field has a visible label; errors are identified in text beside the field, tied with `aria-describedby`, and suggest a fix.
- [ ] Error prevention (good practice, in the spirit of 3.3.4): delete and import-replace are confirmed; everything else is undoable.
- [ ] 3.3.7 Nothing already entered is asked for again.
- [ ] 4.1.2 Icon-only buttons have full accessible names; decorative icons are `aria-hidden`.
- [ ] 4.1.3 Save status and toasts use one polite live region each; errors on submit use `role="alert"`; reorder results are announced.
- [ ] `lang="en"` on `html`; zoom is never disabled; axe reports no violations on every route.

## 8. Screen-by-screen notes

Content ships with the app and state is read from this browser, so most routes have no loading state: render straight away. The shared error states are: storage unavailable (persistent caution note, download offered), saved data unreadable (a recovery screen replaces the route: what happened, "Download the raw data", "Start again" behind the delete dialog), and a newer version in another tab (caution note with "Load the newer version" and "Download this one").

| Route | Purpose | Primary action | Above the fold at 360px | Empty | Error |
|---|---|---|---|---|---|
| `/` Explore | Show a whole story at once, then offer a guided set | First visit: none until the story is read, then "Start a short set of three". Returning: "Pick up where you left off" | Wordmark, `h1` "Would this kind of day suit you?", role, setting, example label, hook, first lines of the story | Never empty: the first story always shows | Content failed validation: "The examples could not be loaded." with a reload button |
| `/story/:id` | Read one day and react | In a batch: "Read the next story" (last one: "See what you noticed"). Outside: "Back to all examples" | Progress line, role, setting, label, hook, start of narrative | No dislikes ticked: no heads-up area at all, not an empty box | Unknown or retired id: "That example is not available." with links to Explore and the library; saved reactions are kept |
| `/library` | Browse and search all roles | None; the search field leads | `h1`, search field, activity filter chips (wrapping), result count, first card | No results: "No examples match 'x'." with "Clear search and filters" | n/a |
| `/questions` | Three optional steps: activity prompts, work conditions, dislikes | "Save and go on" per step; "Skip this step" beside it | Step name, "Optional" note, "Step 1 of 3", first prompt with its options | Step not started is the normal state; say it is optional | Own-words text too long: inline error, text kept |
| `/scenarios` | React to short team and leadership scenarios | "Next scenario" | `h1`, one-line purpose, first scenario title and text, the Draining group | All answered: "You have reacted to all of these. You can change any answer." with the list below | n/a |
| `/clues` My clues | See and edit what the app has noted | None; each section has "Edit" | `h1`, "Wanted more of" and the first evidence lines, section links | "Nothing here yet. Read one example and say what you think." with a link to Explore; sections with no data show one muted line, not a blank card | Assessment entry invalid: inline error; nothing else is lost |
| `/compare` | Compare two roles on the same headings | "Choose a next step" at the end | `h1`, two role pickers, first heading with both blocks | Fewer than two candidates: say so, offer "Read more examples", "Plan around one direction", "Finish for now" | A chosen role no longer exists: note it and ask for another |
| `/reflection` | The ending: what drew, what drained, questions to ask, directions, one next step | "Choose a next step"; "Print or save as PDF" is secondary | `h1` "Your personal reflection", date, "What drew you" with first lines | Little evidence: "There is not enough to go on yet." plus what would help; sections with nothing are left out and listed once as "Still unknown" | n/a |
| `/next` Next step | Pick and track one small step | "Save next step" | `h1`, current step and its status if one exists, otherwise the first option | "No next step yet." with the relevant taster and the conversation option | Date invalid: inline error |
| `/taster/:experimentId/:roleId` | A ten-minute task with real materials | "Save what you noticed"; "Stop here" secondary | Title, "About 10 minutes", the not-a-test line, start of the materials | n/a | Unknown ids: same recovery as an unknown story |
| `/settings` | Export, import, delete | None; three plain sections | `h1`, the "saved on this browser only" explanation, "Download a backup" | Nothing saved: say so; export still works; delete says there is nothing to delete | Invalid, oversized or wrong-version file: inline error beside the file input, current data unchanged |
| `/about` | Sources, O*NET attribution, what the app does not claim | None | `h1`, what the stories are (made-up examples), O*NET name, version and license | n/a | n/a |

Wide tables inside tasters (for example the defect log) are the one place sideways scrolling is allowed: wrap the table in a focusable `overflow-x: auto` region with an accessible name, and keep the rest of the page still.

## 9. Review checklist

Tick each against screenshots at 360 by 640 and 1280 by 800.

1. [ ] Is there exactly one filled primary button in the view?
2. [ ] Is all body text 16px or larger, story text 18px, and nothing under 14px?
3. [ ] Is the story column no wider than 38rem on desktop?
4. [ ] Are headings Lora and everything else Work Sans, with no uppercase labels?
5. [ ] Is terracotta used only as a thin line or mark, never as text or a control?
6. [ ] Is every color on screen a token from section 2, with no green, purple, gradient or blur?
7. [ ] Do cards have a border and no shadow, with no card inside a card?
8. [ ] Is the text left aligned?
9. [ ] On the phone, is the tab bar the only fixed element, showing Explore, My clues, Next step with the current one marked by more than color?
10. [ ] On desktop, is the nav in the header and the tab bar gone?
11. [ ] Does the footer read "Career Clarity by Better Portion"?
12. [ ] Is the "Illustrative example - not an employee interview" label visible on every story without scrolling, and quiet?
13. [ ] Does every story show role, setting and reading time, with no portrait, name or company?
14. [ ] Does a selected reaction show a check mark and a heavier border, not just a color?
15. [ ] Is Skip visibly quieter than Yes, No and Not sure?
16. [ ] Do Draining and Energizing look the same apart from the words?
17. [ ] Is every job figure inside a sentence about workers surveyed, with the O*NET code and source line visible?
18. [ ] Is there no number, percentage, score, ring or rank about the person anywhere?
19. [ ] Do heads-up and eases notes carry an icon and lead words, and are roles with a heads-up still fully visible?
20. [ ] Does batch progress read "Story n of 3" with no percentage or celebration, and is "Stop here" offered?
21. [ ] Is every control at least 44px tall with clear space around it?
22. [ ] Is a focus ring visible on every control when tabbing, and never hidden behind the tab bar?
23. [ ] At 320px wide, is there no sideways scroll and no clipped text?
24. [ ] Does every field have a visible label, and do errors appear beside the field in words?
25. [ ] Do only "delete everything" and "import and replace" use a dialog, with Cancel focused first?
26. [ ] Do single removals offer Undo instead of a confirm?
27. [ ] Does every empty state say what is true and offer one next step?
28. [ ] Is the copy free of exclamation marks, emoji, and every banned phrase in section 6?
29. [ ] Does the reflection print on white with no nav, buttons or tints, sections unbroken, and the footer line?
30. [ ] With reduced motion on, does nothing move?

## 10. Sources

All read on 2026-11-27. Everything was treated as reference material; no scripts from these repositories were run or installed.

| Source | What was taken | License |
|---|---|---|
| `github.com/Leonxlnx/taste-skill` (the "taste skill"; read `skills/taste-skill/SKILL.md` and `references/system.md`, `copy-tells.md`, `motion.md`) | One system per page (one button shape, one radius family, one card recipe); the 4-to-128 spacing scale; 16px minimum reading text and a line cap near 62 characters; sentence case and no tracked capitals; one accent used sparingly; one filled button per view; short ease-out motion with faster exits; the list of copy tells. Its marketing-page rules (hero entrances, photographs, "moments", hover lifts, a fixed top nav) were not adopted: this is an app for reading, not a company site. | MIT |
| `github.com/nextlevelbuilder/ui-ux-pro-max-skill` ("UI UX Pro Max"; read `.claude/skills/ui-ux-pro-max/SKILL.md` and `references/quick-reference.md`, skimmed `references/pro-rules.md`) | The priority order (accessibility and touch first); 44px targets with 8px gaps; no emoji icons; one primary action per screen; semantic color tokens; line-length ranges; validate on blur and clear errors on fix; undo for destructive actions; toasts that do not take focus; fixed bars reserving space. Its style, palette and font pickers were not used because the brand is fixed. | MIT |
| `github.com/heydamir/unslop` ("unslop" by Damir Sokolovsky, @heydamir; read `SKILL.md` and `references/signs.md`, `tokens.md`, `visuals.md`, `effects.md`, `refs.md` on 2026-11-27 for a second pass over the built app) | The audit method (go through each group of signs on the running screens and write down where each one lives; if a screen is already designed, fix only what the audit found). From its passes: space shows grouping, so one gap under a heading; labels and edges line up in one column; one icon stroke and fewer icon sizes; two label weights with 600 kept rare; headings and labels end without a full stop; say a reassurance once. Not adopted: its direction and "moments" steps, generated or rendered visuals, glyph effects, neutral grey surfaces, font swaps, entrance motion, the story video, and its rule against all italics (the story hook stays italic). Brand, accessibility and truthfulness rules here win. | CC BY 4.0 |
| `github.com/anthropics/skills`, `skills/frontend-design/SKILL.md` | Spend boldness in one place; structure must carry information; the list of generated-page tells (cream, serif and terracotta as a default; uppercase eyebrows; numbered markers; middle-dot meta strings; arrows on links); interface copy rules (name actions by what they do, same word through a flow, errors give direction, empty states invite action). | Apache 2.0 |
| `github.com/vercel-labs/web-interface-guidelines`, `README.md` | `:focus-visible` rings never covered by sticky elements; 16px inputs on mobile; `touch-action: manipulation`; never `transition: all`; links are links; do not pre-disable submit; errors beside fields and focus the first; trim input; polite live regions; nested radii; hover and focus increase contrast; tabular figures; all states designed, no dead ends. Its Title Case and "&" preferences are Vercel-specific and not used. | MIT |
| Laws of UX, `lawsofux.com` (index page: the 30 laws and their summaries) | The laws applied in section 5. | No license notice seen on the page; summarized in our own words |
| W3C, Understanding WCAG 2.2: 1.4.3 Contrast (Minimum), 1.4.10 Reflow, 1.4.11 Non-text Contrast, 2.4.11 Focus Not Obscured (Minimum), 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum) | Thresholds and techniques in sections 2, 3, 4 and 7, including `scroll-padding` for fixed bars and up/down buttons as the drag alternative. Other criteria in section 7 are cited from general knowledge of WCAG 2.2 and were not re-read today. | W3C document license |
| `~/dev/betterportion-site`: `src/styles/global.css`, `Nav.astro`, `Footer.astro`, `PostCard.astro`, `ContactForm.astro` | Brand tokens, fonts, radii, the 2px focus ring, press scale, the underlined current nav item, bordered list items without shadows. | Internal |
| Refactoring UI | Not read: it is a paid book with no public text to cite. Nothing here is attributed to it. | n/a |

Contrast figures were computed with a short script (WCAG 2 relative-luminance formula, checked against black on white = 21:1), not estimated.

## 11. Artwork

Written 2026-11-28, from JR's choice between the three mockups in `design/mockups/`: "b is like the path forward in your career and c is abstract visuals that draw you in ... b is more as you use the app but front facing is more c". Option A is not used.

**Two registers, one system.**

- **Bold shapes (from option C), where a person arrives.** Flat tiles on a loose grid (quarter, half and whole discs, rings, dots, stripes, bars, squares), in the brand inks plus marigold, with a printed grain. Used on: the Explore first-visit poster, one tile per role on every library card, and the first-visit empty states of My clues and Compare (each leaves one dashed tile open).
- **One pen line (from option B), while a person reads and answers.** A single terracotta-ink line (`--text-accent`, 2.25 units) with one terracotta dot. Used on: the top of every story (one line per role, hinting at the work), the chosen answer of a story reaction (underlined by the same pen), the move to the next story (the last line pulls through to the right as the next draws in from the left), and the reflection and the end of a set (the line comes in and comes to rest at its dot).
- **The bridge.** The pen line already runs through the Explore poster, entering from the left, looping once beside the sun and leaving on the right. Every story's line enters from the left at the same edge, so the thread a person follows through the stories starts on the front page.

**Where art may appear.** Only in its own band: above a page heading (Explore, a story, the reflection, the end of a set), above a card's text, above an empty state's heading, and the underline inside a chosen story answer. **Never** behind or beside story text, job facts, the reflection text, forms, dialogs, the tab bar or the header; never on the Questions, Scenarios, Next step, Settings, taster or About pages; never in print (it is hidden there). Library "no results" and "not available" pages stay plain.

**What art may never say.** It is `aria-hidden="true"`, holds no text and nothing focusable. No people, faces, hands or bodies (avoid a disc sitting on a dome or a square: it reads as a head and shoulders), no logos, no clip-art objects. Nothing that reads as a score, progress, reward, badge or game: the art never changes with what a person answered, and the answer underline is identical for Yes, No and Not sure. Batch progress stays the plain text and segments of section 4.

**Colour.** Inks are the brand tokens (`--ocean-navy`, `--action-blue`, `--support-blue`, `--terracotta`, `--sand-clay`, `--surface`, `--info-bg`) plus **marigold `--marigold` #f0b44c, which is decoration only**: never text, never a state or meaning, never on or near a control. Text contrast is unchanged because art never sits behind text.

**Motion.** CSS only: `transform`, `opacity` and `stroke-dashoffset`, with `--ease-art` (no overshoot, no bounce) and no loops. Tiles turn in once (about 0.7 to 1.7 seconds), lines draw once (about 2 to 3 seconds), the answer underline in 0.6 seconds, then nothing moves. Library cards do not animate (forty-eight at once would be busy). Content and controls never wait for art: nothing is delayed, hidden or disabled while it draws. Under `prefers-reduced-motion: reduce` every art animation is removed, so the final picture shows at once, and the leaving line is not drawn.

**Performance.** All art is inline SVG; no images, fonts or requests. The grain is one static 48px speckle tile (an inline data URI in `art.css`) laid over the shapes, because the mockup's animated turbulence filter repaints slowly on old phones. No SVG filter is used. Bands have fixed heights, so text below never moves while art draws.

**Adding art for a new role.** Add one entry to `ROLE_ART` in `src/ui/art/roleArt.ts`, keyed by the role id: `tiles` (eight columns by three rows of 40-unit tiles; each `[column, row, kind, ink, rotation, background, motion]`) and `line` (a path in a 320 by 120 box that starts at `M0 y` and ends near x 320, plus one `dot`). `src/ui/art/roleArt.test.ts` fails until every role in the catalog has both, and `e2e/art.spec.ts` checks each role's story shows its own line. Check the new role on the contact sheet and at 360px before showing JR.

