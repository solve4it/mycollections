# MyCollections visual design — "Cabinet & Paper"

The design direction for the app (epic #199): the navigation is a dark museum **flat-file
cabinet**; everything the collector owns sits on light **archival paper**. Actions are
ink-stamp blue, progress is manila-tag gold, and item statuses are collectors' sticker dots.
One signature element — every collection gets a deterministic **generated cover** derived from
its id.

Tokens live in `apps/web/src/styles/global.css` as CSS custom properties. Every contrast pair
below is enforced by `apps/web/src/styles/tokens.integration.test.ts` — changing a value that
breaks WCAG AA fails CI.

## Palette

| Token                                | Light                             | Dark                              | Used for                                          |
| ------------------------------------ | --------------------------------- | --------------------------------- | ------------------------------------------------- |
| `--paper`                            | `#F1F2EE`                         | `#141816`                         | Page background                                   |
| `--card`                             | `#FAFAF7`                         | `#1D2320`                         | Cards, inputs, raised surfaces                    |
| `--ink`                              | `#1D231F`                         | `#E7EAE5`                         | Body text                                         |
| `--ink-muted`                        | `#5C645E`                         | `#9AA39C`                         | Secondary text                                    |
| `--line`                             | `#DDE0D9`                         | `#2C332E`                         | Borders, dividers, progress tracks                |
| `--cabinet`                          | `#232B26`                         | `#0E120F`                         | Nav chrome (dark in both themes)                  |
| `--cabinet-ink` / `--cabinet-muted`  | `#E9ECE7` / `#A7B1A9`             | `#E9ECE7` / `#97A199`             | Nav text, active / inactive                       |
| `--stamp` / `--stamp-hover`          | `#3E46C8` / `#333BB2`             | `#4A52D6` / `#5A62E6`             | Primary action fills                              |
| `--stamp-ink`                        | `#FFFFFF`                         | `#FFFFFF`                         | Text on stamp fills                               |
| `--accent-text`                      | `#3E46C8`                         | `#97A0FF`                         | Accent-colored **text** (active nav, badges)      |
| `--focus`                            | `#3E46C8`                         | `#97A0FF`                         | Focus rings on paper/card                         |
| `--focus-on-cabinet`                 | `#97A0FF`                         | `#97A0FF`                         | Focus rings on the cabinet                        |
| `--manila`                           | `#D9B36C`                         | `#D9B36C`                         | Active notch and accents **on the cabinet only**  |
| `--progress`                         | `#9A7420`                         | `#D9B36C`                         | Progress-bar fills (manila-ink on light surfaces) |
| `--owned` / `--wanted` / `--ordered` | `#2A7448` / `#9A6208` / `#3E46C8` | `#5CBF8A` / `#E0A33E` / `#97A0FF` | Status dots + labels                              |
| `--danger`                           | `#B3261E`                         | `#F2857C`                         | Error text, and the border on an inline alert     |
| `--danger-surface`                   | `#F7EAE7`                         | `#2B201E`                         | Tint behind an inline alert (decoration only)     |

Rules the split tokens encode — don't collapse them:

- **Fill vs. text**: `--stamp` is a _fill_ (with `--stamp-ink` text on it); it is too dim as
  dark-mode text. Anything accent-colored that is _read_ uses `--accent-text`.
- **Manila never sits on paper**: as a fill on light surfaces it fails 3:1 — use `--progress`.
- **Danger is not hue-separable from wanted.** Every red that clears contrast against paper and
  card sits within 1.4:1 of `--wanted` under deuteranopia — red-vs-amber is the canonical
  red-green confusion, and no palette choice fixes it. Failures are therefore marked
  structurally (a border, and the words), never by color. Don't "fix" this by picking a
  different red.
- Legacy `--color-*` names are aliases onto these tokens; #221–#225 migrate consumers to the
  semantic names, then the aliases are removed.

## Typography

Three self-hosted variable fonts (latin subsets, ~108 KB total, `apps/web/src/styles/fonts/`,
OFL-licensed — see the LICENSE file there). No CDN: offline-safe, no host sees user traffic.

| Token            | Face                | Role                                                                 |
| ---------------- | ------------------- | -------------------------------------------------------------------- |
| `--font-display` | Bricolage Grotesque | Wordmark and `h1`/`h2` only — restraint keeps it special             |
| `--font-body`    | Instrument Sans     | Everything readable (16px base)                                      |
| `--font-mono`    | Spline Sans Mono    | Catalog codes, counts, status labels — the "typewritten label" voice |

Only upright styles ship; italics are browser-synthesized (deliberate — italics have no role
in the direction). Non-Latin locales need matching subsets plus `unicode-range` declarations.
When the PWA service worker lands (#34/#64), the precache glob must include `**/*.woff2`.

## Iconography

Hand-rolled inline SVG in `apps/web/src/components/Icon.tsx` — no dependency, no sprite, no
request to make offline. One 24px grid, 1.5px strokes, round caps and joins, `currentColor`
only, so an icon takes the color of whatever text it sits in and inverts with the theme for
free. Twelve icons: `collections`, `settings`, `add`, `back`, `edit`, `delete`, `import`,
`restore`, `export`, `logo` (the three-drawer mark), `check`, `cross`.

Sizing is em-based (`.icon` = 1.25em), so icons track the type scale; a context that needs a
different optical size sets `font-size` on the icon rather than a pixel width, keeping the
relationship relative. Icons are `aria-hidden` by default — the surrounding link, button, or
label owns the accessible name. Pass `label` only when the icon _is_ the value (the boolean
check/cross in an item row), never to restate adjacent text.

Directional icons follow the file, not the data: `export` writes a backup **down** onto the
device, `import` lifts a chosen file **up** off it — the same direction the browser's own
download UI uses, and the direction the button copy promises ("Download all your collections
as a JSON backup file"). `Icon.test.tsx` asserts both arrowheads so the pair cannot silently
invert.

No unicode glyphs are used as icons: they render in whatever face the platform supplies,
ignore the stroke weight, land in accessible names uninvited, and get announced under names
nobody chose. `icons.integration.test.ts` fails the build if one reappears in `apps/web/src`.

## Shape, elevation, rhythm

`--radius` 10px (cards) / `--radius-sm` 8px (controls); `--shadow` resting, `--shadow-lift`
hover; spacing scale `--space-1..6` = 4/8/12/16/24/32px. Motion is one gesture: 2px card
lift, 150ms transitions, skeleton shimmer — all gated by `prefers-reduced-motion`.

That gate is a single `@media (prefers-reduced-motion: reduce)` block at the end of global.css
(landed with #223; #225 inherits it), never a per-rule opt-out. It sets near-zero durations
rather than `none` so `transitionend`/`animationend` handlers still fire, and it cancels the
card's hover _displacement_ as well — zeroing the duration alone leaves a 2px jump under the
pointer, which is motion, just faster. The one orchestrated moment is reserved for set
completion (#42): the Complete badge's stamp, below.

## Theming mechanics

Light is the `:root` default. Dark ships via `@media (prefers-color-scheme: dark)`, and
`:root[data-theme="dark"|"light"]` overrides win in both directions — that attribute is the
hook the explicit theme switch (#25) writes. `color-scheme` is declared so native form controls
and scrollbars follow. Only **base tokens** are redefined per theme; aliases are declared once.

The switch itself is glue, deliberately: `src/lib/theme.ts` stamps the attribute for an explicit
choice and **removes** it for "Match system", handing the decision back to the media query — so
the app follows an OS change live with no `matchMedia` listener and no state to keep in sync.
`next-themes` was considered and rejected: it is provider-shaped and React-coupled, and the only
hard part — applying the theme before the first paint — is a render-blocking script in
`index.html` either way. The CSS `light-dark()` function would collapse the three near-identical
token blocks into one, but it is not Baseline-widely-available yet and `wcag.ts` parses literal
hex out of those blocks to compute contrast, so adopting it means rewriting the palette guard
(#275).

Browser chrome is themed by two `theme-color` meta tags, one per `prefers-color-scheme`. A UA uses
the **first** whose media matches, so an extra media-less meta would never be reached; an
explicit choice instead overwrites both, and "Match system" restores each to its own. Their hex
values are `--paper`, asserted against `global.css` by `theme-boot.integration.test.ts`.

## The shell (#222)

The sidebar and bottom nav are the **cabinet**: `--cabinet` ground, dark in both themes, with a
`--cabinet-line` seam against the paper (the mockup had no seam — in dark mode `--cabinet`
`#0E120F` and `--paper` `#141816` are near-identical and the edge disappeared). Nav labels rest
at `--cabinet-muted` and rise to `--cabinet-ink` on hover and when active; the pills are white
at 5 % / 8 % rather than a token, so they lighten whatever the cabinet currently is. The active
item carries a 3px `--manila` drawer-pull notch bleeding into the sidebar's padding, and the
bottom nav's active tab is manila with a matching notch — presence, not just hue, so it survives
forced-colors mode. Measured: `--cabinet-muted` 6.58/7.08, `--cabinet-ink` on the active pill
9.52/13.02, `--manila` 7.35/9.54 (light/dark).

Wordmark is `--font-display` at 700; the cabinet's foot is a `--font-mono`, letter-spaced
`LOCAL-FIRST` stamp. The version moved to the paper footer (#198), below the page: `--font-mono`
at 0.75rem in `--ink-muted` over a `--line` hairline, with underlined links (not color alone) —
© Solve4It, the license, the docs, and the version injected at build time from the release-please
manifest, so the chrome still states what it is and what it is running.

**Focus rings** are `:focus-visible` only (a mouse click should not ring a button), 2px with a
2px offset: `--focus` on paper, `--focus-on-cabinet` on the sidebar and bottom nav. This split is not
cosmetic — `--stamp` on `--cabinet` is **2.02:1** in light mode, under the 3:1 non-text floor,
while `--focus-on-cabinet` gives 6.08:1.

## Failure surfaces (#264)

Error styling attaches to `[role="alert"]`, not to a class, so every alert site in the app picks
it up at once and a new route — or a new failure screen (#319) — cannot forget it. Written as a
rule rather than a count on purpose: the count this paragraph used to carry had gone stale.
`role="status"` is deliberately untouched — it carries loading and success messages, and danger
styling there would be a lie.

Two shapes exist, and they are styled differently on purpose:

- **A standalone `<p role="alert">`** — the ones that appear beside working UI — gets a strip:
  danger text, a 3px `--danger` left border, and a `--danger-surface` tint. The **border** is the
  non-color cue that satisfies WCAG 1.4.1; the tint carries nothing (~1.05:1 against both
  surfaces, by design — a tint readable enough to clear 3:1 would no longer be a tint).
- **A `<div role="alert">`** — the full-page states, every one of which now renders through the
  single `FailureSurface` component (#349), and the items region — gets no strip; it already owns
  the screen. Its **title** keeps the danger ink and its
  **explanation** drops to `--ink-muted` via `> p:last-of-type`, which picks the explanation out
  of both shapes (`<h1>` + `<p>`, and the region's `<p>` + `<p>`) without either route needing a
  class. This was decided
  by looking at the running app: the whole block in red made "Your collections are safe…" read
  as an alarm.

Measured: `--danger` 5.81:1 on paper / 6.25:1 on card (light), 7.19 / 6.41 (dark); on
`--danger-surface` 5.56 / 6.34. All enforced by `tokens.integration.test.ts`;
`alerts.integration.test.ts` pins the rules themselves.

What is deliberately **outside** this treatment is the not-found screen (#344): a wrong address
is not a failure of the app, so it takes no `[role="alert"]` and therefore none of this. See
"Not found" below — that distinction is the same one #335 draws for confirmations.

## Not found (#344)

A 404 is the one screen a user reaches by getting something wrong, and it is **not** a failure of
the app: nothing threw, no request failed, and their collections are where they left them. So it
takes none of the treatment above — no `[role="alert"]`, and therefore none of the `--danger`
ink, since in this app the role _is_ the danger treatment. Its register is `.empty-state`'s: title
in `--ink`, explanation in `--ink-muted`, centered, calm. The same distinction #335 draws for
confirmations.

The **motif** is the shared one for "not filed here", and it is defined here once so the docs
site's 404 (#343) can draw the same thing rather than invent a second: **the cabinet with the
asked-for drawer missing** — a body with three drawer bands, a pull on the top and bottom ones,
and a dashed outline in the gap where the middle drawer front should be. The dashes are the
non-color cue, so the absence still reads in forced-colors mode. Deliberately _not_
`EmptyState`'s mark, which is a drawer pulled open and empty: that one says the user has nothing
filed yet, which on a 404 is a lie about their data.

It is the second illustration in the app, and it keeps every rule the first one does (see
"Waiting and emptiness" below). Those rules now live in one place — `components/Mark.tsx`, the
shared 72×64 canvas at 2px strokes with `fill="none"`, `currentColor`, round caps and
`aria-hidden` — because they are what make an illustration take its surroundings' ink and invert
with the theme for free, and a second copy is a second place for one of them to go missing. The
one override is the dashed rectangle's `stroke-linecap: butt`: a round cap extends each dash by
half the stroke width at both ends, so at 2px a `4 4` pattern paints 6 on and 2 off and the gap
closes up into a solid fourth drawer.

The screen itself shares `.empty-state`'s rule rather than restating it — one presentational
role, the calm centered mark-over-copy surface — and adds only what is genuinely different: a
page-sized `<h1>`, and a centered row of controls.

## Forms, buttons and status (#224)

**Controls.** The text-like control rule is written as _exclusions_
(`input:not([type="checkbox"]):not([type="radio"]):not([type="file"])`), never as a list of
types. An enumerated list is what left `number`, `currency`, `date`, `url`, `image` and `email`
fields — half the built-in types — rendering as bare UA controls: the rule named only `text` and
`password`. Exclusions mean a new field type is styled by default rather than forgotten, and
`forms.integration.test.ts` renders one control of every `BUILT_IN_FIELD_TYPES` value and
resolves what the cascade actually paints for it. Everything sits on `--card` with a `--line`
border at the 44px target.

A `.checkbox-row` is a `<label>` wrapping its box, so the **row** carries the 44px target — a
checkbox stretched to 44px is a 44px-wide box, not a bigger place to click. It also needs an
explicit `display: flex`: a `<label>` is inline by default, so the `flex-direction` and `gap`
the rule had always declared did nothing until that landed. The native box is themed with
`accent-color`, not replaced; the platform control is already focusable, announced and
keyboard-operable.

**Buttons.** Two skins, both opted into by class: `.button-primary` (stamp fill, `--stamp-ink`
label) and `.button-quiet` (paper ground, `--line` border, body ink). A submit button keeps the
primary skin implicitly — in this app a submit button is always the primary action of its form.
The primary skin's border is `transparent` rather than `--line`, which was a dark hairline
around a bright fill in dark mode, and is kept only so the two variants share a box model and
line up side by side.

`.button-quiet` replaced three near-duplicate rules that styled secondary buttons by **where
they sat** (`.field-row button`, `.item-actions button`, `.settings-data button`). That is why
the Cancel button in item edit mode — which matched none of them — rendered as a bare UA button.
Style by role, never by position.

**Status** is a sticker tag: a `--font-mono` uppercase label with a dot in the status token.
Deliberately flat, with **no tint behind it** — `--wanted` on a 10% wanted tint over `--card`
measures 4.28:1, under the 4.5 floor for small text, so a chip would make one of the three
statuses illegible in light mode. The dot is drawn as a `border` in `currentColor` rather than a
`background` fill, so it survives forced-colors mode where background paint is dropped — the
same reasoning as the nav's active notch. It is `aria-hidden`: it repeats the label beside it,
and status is never conveyed by color alone.

Measured on `--card` / `--paper`: `--owned` 5.44 / 5.06, `--wanted` 4.87 / 4.53, `--ordered`
6.89 / 6.41 (light); 7.06 / 7.91, 7.22 / 8.09, 6.69 / 7.50 (dark). The markup has always emitted
`item-status-<status>`; until #224 no rule matched it, so all three rendered the same indigo.

## Class roles

One class, one concern. `.touch-target` is **sizing** (the 44px minimum, plus the flex
alignment that centers content inside it); `.button-primary` and `.button-quiet` are the
**skins** (fill, padding, radius, border, icon gap). Components own their own spacing — the bottom nav wants a 2px icon
gap where a button wants 8px, so neither may inherit it from a utility. #259 is what this rule
is for: `.touch-target` also painting a background made the active nav item resolve to
`--color-primary` on `--color-primary`, an invisible tab that every palette test still passed.

## Accessibility floor

Text pairs ≥ 4.5:1 (status labels are small text — held to the strict bar), meaningful
non-text UI ≥ 3:1, both themes, enforced by `tokens.integration.test.ts` for the palette and
`nav-cascade.integration.test.ts` for what the cascade actually resolves to. Status and
progress are never color-only: dots always carry text labels, bars always carry mono count
labels, and the active nav tab carries a notch as well as a hue — a presence cue keeps working
in forced-colors mode, where a background tint does not. Touch targets stay 44px; focus rings
are 2px `--focus`/`--focus-on-cabinet`.

## Signature: generated covers (#223)

Every collection gets a cover derived from its id alone — pure, deterministic, identical on
every device, no network request to make. `apps/web/src/lib/cover.ts` hashes the id and picks
one of six archetypes plus a hue; `GeneratedCover.tsx` draws it. When real imagery lands (#37)
the pattern becomes the fallback and empty-state texture.

- **Archetypes** (order is load-bearing — reordering the array repaints every existing cover):
  `rings`, `studs`, `fan`, `dials`, `coins`, `spines`. Pictures of the things people collect,
  not abstract hash art — which is why this is hand-rolled rather than an identicon dependency
  (jdenticon, minidenticons, boring-avatars, geopattern and dicebear all score clean on
  `depscore`; none of them produce these six). Same call as `Icon.tsx`.
- **Hash**: FNV-1a 32-bit, integer-only. `Math.imul` for the multiply (past 2³ the plain
  operator silently drops low bits) and `>>> 0` before every modulo (JS bitwise ops are signed,
  and `negative % 6` indexes the archetype array out of bounds). Ids are lowercased first:
  `z.uuid()` accepts uppercase, so a restored backup could otherwise repaint the whole
  dashboard. Nothing in the hash path may touch `Intl`, `toLocaleString` or `localeCompare`.
- **Hue** is a hand-picked ladder — 22, 40, 74, 150, 190, 214, 262, 344 — read from different
  bits than the archetype, so a "coins" cover is not always the same color. Muted archival
  hues, deliberately clear of the `--stamp` indigo (236) that paints every primary action.
- **Color** is not decided in the component: it sets `--cover-hue` and the shapes reference
  `--cover-bg` / `--cover-ink` / `--cover-accent`, which global.css derives per theme. Those
  three are the only non-hex tokens in the palette, and so the only ones the contrast test
  cannot see — deliberate, because cover art is decorative (`aria-hidden`) and exempt from
  contrast requirements. The card's `<h2>` is the accessible content.
- **`cover.test.ts` freezes the output**: eight hard-coded id → `{archetype, hue}` + catalog
  code rows, the archetype order, the hue band, and a distribution check. Updating that table
  is a decision to reshuffle every existing collection's cover, never a rubber stamp.

## The collection card (#223)

Cover at 5:3, then a `--font-mono` eyebrow (`C-DZ · 3 ITEMS`), the name, and a description
clamped to two lines. The eyebrow's **catalog code is derived from the same hash, not from list
position** — `CollectionsRepository.list()` issues no `ORDER BY`, so a sequence number would
renumber itself on every create, delete and re-query. Codes may collide; it is a label in the
typewritten voice, never an identifier.

Code and count are sibling elements with the separator drawn in CSS `::before`, and the
uppercase is a `text-transform`: the DOM keeps the real translated, correctly pluralized string,
so `getByText("3 items")` — the guard that the card shows item counts rather than field counts
(#191) — still matches. The grid is `minmax(260px, 1fr)`: at 240px the covers pack into a wall
of pattern on a wide screen.

## Finite-set progress (#42)

The bar named in the original #223 scope moved to #42, because the model then had no target total:
`isFiniteSet` was a boolean, and `status` defaults to `owned` on create, so "owned of entered" would
have read 100% for nearly every collection. #42 added `targetCount` first, a nullable integer
(1–100,000) that only a finite set may hold. Progress is **owned** items against that target.
Wanted and ordered items are what remains, and trashed items do not count.

One widget, `components/CollectionProgress.tsx`, appears in two places: last in the card body,
pushed to the card's foot with `margin-block-start: auto` so bars line up across a grid row, and
directly under the collection page's title row.

- **The words are the content.** It is a `<p class="collection-progress">` holding a
  `--font-mono` count, "3 of 5 collected", pluralized on the target. Numbers interpolate the same way
  as the eyebrow's `items_count`, so the two figures on a card agree. Once owned reaches the target,
  a **Complete** badge follows, set as an uppercase sticker label in `--owned` with an `aria-hidden`
  check icon. The badge, not the green, is what says the set is done. A set over its target says so
  honestly ("6 of 5 collected").
- **The bar repeats the words for the eye.** The track and fill are `aria-hidden` `<span>`s set to
  `display: block`. The fill's width is an inline `inline-size`, capped at 100%. It is **never** a
  custom property: `--progress` is already the fill's color token, and declaring it on an element
  would shadow the color for the subtree and paint the fill an invalid color (the class of bug #223
  hit with `--cover-hue`). `card.integration.test.ts` fails if any rule outside the palette blocks,
  or any shipped component, sets `--progress`.
- **Fill** is `--progress`, then `--owned` when complete. **Track** is `--line` with a 1px
  `--ink-muted` border. `--line` on `--card` is only 1.28:1, so a bare track at 0% would be
  invisible. The border gives it an edge at 5.84:1 on card and 5.43:1 on paper (light).
- **Forced colors**: the track's border becomes `CanvasText`, and the fill opts out with
  `forced-color-adjust: none` and paints `Highlight`. Otherwise it would be repainted as Canvas and
  merge into the track.
- **Nothing to measure means no bar.** A non-finite collection shows nothing. A finite set with no
  target shows nothing on its card. Its page shows a plain `.form-hint`, "Add how many items the set
  has in Edit collection to see your progress.", which is not a live region because it is decided
  once with the collection. While the page's counts load, or if they fail, there is no bar rather
  than a zero, which would claim the set is empty.

Measured (light / dark), all enforced by `tokens.integration.test.ts` at the 3:1 non-text floor:
`--progress` on `--line` 3.22 / 6.55, on `--card` 4.10 / 8.08, on `--paper` 3.82 / 9.06; `--owned`
on `--line` 4.27 / 5.72, on `--card` 5.44 / 7.06, on `--paper` 5.06 / 7.91. Light-mode
`--progress` on `--line` has the least headroom, at 0.22.

**Why not `<progress>` or `<meter>`** (or `role="progressbar"`): on the card the widget sits inside
the card's `<Link>`. A native progress element there is a second accessible object whose value is
added to the link's name on top of the words that already say it. `<progress>` also clamps its
value to `max`, so an over-target set would read as exactly full and lose the honest "6 of 5". The
words carry the meaning, and the bar is decoration that repeats them.

### Completing a set

When an action on the set's page takes owned up to the target, the page celebrates once. The
actions are Mark collected, a row's Save, and Add item. Landing on a complete set, lowering the
target, an undo and a Settings restore are not news, and none of them celebrates.

- **The message** is the undo toast's drawer label without an action: `--cabinet` ground,
  `--cabinet-ink` text, a `--cabinet-line` border and a manila check, entering with the toast's
  `toast-in`. It holds two sentences on two lines. First comes what the action did, in that
  action's own words ("Marked “Penny” as collected."). Then comes the news, "Coin set is
  complete!", in weight 600. It sits in the toast's fixed strip, above any open toast, and clears
  after ten seconds. Its contrast is the toast's: `--cabinet-ink` and `--manila` on `--cabinet`,
  computed in `toast.integration.test.ts`. Unlike the toast it takes no pointer, the message any
  more than its region. With nothing in it to press, a message that took clicks would leave the
  input or button under it dead for ten seconds.
- **The stamp.** While the message is up, the header's Complete badge runs `stamp-in` once over
  480ms: scale 1 → 1.25 → 0.95 → rest, like a rubber stamp pressed down. It is **scale only**, and
  it starts from the badge's resting size. The badge is already painted when the celebration
  begins, because the counts land a commit first, so an entrance from opacity 0 would blink it out
  and back in. There is **no fill mode**, so a stamp that is cut short rests at the badge's own
  style. The card never stamps.
- **Reduced motion.** The global opt-out takes the stamp to 0.01ms like everything else, and the
  scale-only frames are why that is correct rather than merely fast. The badge just stays where it
  was. `motion.integration.test.ts` holds the keyframe before the opt-out block, with no opacity
  and no fill mode. The e2e sweep checks the 480ms stamp with motion on and the collapsed one with
  it off.

## Status tabs (#42)

**All / Collected / Remaining** sit between the filters and the list, on every collection. They are
a drawer's index tabs on paper rather than a segmented control: a `--line` hairline under the row,
and the selected tab standing on it with a 3px `--accent-text` underline, an `--ink` label and weight
600, where the others are `--ink-muted` at 500. Weight and underline together mean the state is
never carried by color alone. Every tab reserves the underline as a transparent border, so selecting
one moves nothing; the 44px height is `.touch-target`'s, not the tab rule's.

Measured on `--paper` (light / dark): the `--ink-muted` label 5.43 / 6.91, the `--ink` label
14.23 / 14.76, the `--accent-text` underline 6.41 / 7.50. `tabs.integration.test.ts` enforces all
three, the labels at the text floor and the underline at the non-text one. **Forced colors** paints a
transparent border, which would underline every tab alike, so unselected tabs take `Canvas` and the
selected one `Highlight`.

The panel is a tab stop (APG), so it keeps the global focus ring, drawn round the list with
`--radius-sm`. An empty tab reuses the empty state: "Nothing collected yet", and for Remaining
"Nothing on your wanted list", "N more to find" on a finite set short of its target, or "All
collected" when Remaining is empty and owned is at or past the target. (The header's Complete badge
counts owned against the target alone, so it can show while Remaining still lists wanted items.) It
never says "No items yet", which would claim the collection is empty when the tab only hides what is
in it. A search or filter whose matches are all in another tab says so — "No remaining items match
“penny”", how many match under All — with a quiet **Show them under All** button, rather than the
"try fewer words" advice for a search that matched nothing.

## Remaining rows and Mark collected (#42)

A wanted or ordered item is a catalog entry still to be filled in, so its row looks unfinished
rather than disabled. In view mode `.item-row-wanted` turns the card's border **dashed** in
`--wanted` and steps the field values back to `--ink-muted`; `.item-row-ordered` turns it
**dotted** in `--ordered`. An owned row keeps the plain `--line` border. The badge still names the
status, so the line is a second cue and never the only one. The editor drops the treatment,
because it is a form, not a view of the item.

**No opacity, no filter.** Either would fade the badge and the values together under the 4.5:1
floor, and would read as a control that cannot be used. Measured (light / dark): the `--wanted`
border on `--card` 4.87 / 7.22 and on `--paper` 4.53 / 8.09; `--ordered` on `--card` 6.89 / 6.69
and on `--paper` 6.41 / 7.50; the muted values on `--card` 5.84 / 6.16. All are enforced by
`tokens.integration.test.ts` and `rows.integration.test.ts`. **Forced colors** repaints both borders
`CanvasText`, so the dash and the dot still tell the two apart once the hues are gone.

A remaining row's first action is **Mark collected**, a quiet button with a check icon, before
Edit and Delete. Three buttons beside the fields do not fit a phone, so `.item-row` wraps. The
fields ask for `16rem` (`flex: 1 1 16rem`) before the actions move under them, the actions wrap
among themselves, and a value with no spaces breaks (`overflow-wrap: anywhere`). The keyboard sweep
checks that a long-named wanted row at 390px never makes the page scroll sideways.

## Waiting and emptiness (#225)

**Empty states** are the cabinet with a drawer pulled open and nothing in it: the mark, a title
in `--ink`, an explanation in `--ink-muted`, and — where the screen has one — the action that
fills it. The dashboard's empty state owns the page, so its title is the page's `<h1>`; the
items one sits under two headings already and its title is a `<p>`, because a third heading
would claim an outline level it does not own (`EmptyState`'s `titleAs` prop, `"p"` by default).
The illustration is one of the app's two **exceptions** to the icon rules above — the other is
the not-found mark (#344) — and it lives in `EmptyState.tsx` rather than `ICON_NAMES`, on a 72×64
canvas at 2px strokes: nothing else wants it at 1.25em.
It keeps every other rule (`fill="none"`, `currentColor`, round caps, `aria-hidden`), so it
takes the empty state's muted ink for free and survives forced-colors mode.

**Skeletons** replace the text-only "Loading…" screens on both collection routes. A skeleton is
a picture of the content that is coming, so it is drawn _inside the real containers_ —
`.collection-grid`, `.item-list` — and reserves the real boxes, including the cover's 5:3. When
the data lands, nothing moves. `.skeleton-card` deliberately does **not** reuse
`.collection-card`: that class carries the hover lift, and a placeholder is not a target.

Three rules make the skeletons accessible rather than decorative noise:

- The blocks are `aria-hidden` and the wait is said once, in words, by a `.visually-hidden`
  label inside a `role="status"` wrapper. A dozen empty boxes is not a loading message — and
  keeping the words in the DOM is what lets the #228 guards keep telling "still loading" apart
  from "there is nothing here".
- **One `role="status"` per screen**, never one per block. A page that is loading is loading
  once, however many placeholders it draws; two live regions also break the singular
  `getByRole("status")` the route tests use.
- Anything that does not depend on the pending data renders beside the skeleton, not after it:
  the dashboard's `<h1>` and Create action, the detail route's back link. Otherwise the route
  has no heading to navigate to while it loads, and the header pops in when data arrives.

The shimmer sweeps between `--line` and `--card` rather than under a white overlay. The nav
pills' white-at-low-alpha trick does not transfer: they sit on `--cabinet`, dark in both themes,
while a skeleton sits on paper, which flips. It rests with the highlight parked off-canvas
(`background-position: -150% 0`), and that resting state — not the last keyframe — is what a
reduced-motion user sees: `animation-fill-mode` is `none`, so zeroing the duration drops the
element straight back to its own declaration. Forced-colors mode discards `background-image`
entirely, so `@media (forced-colors: active)` gives each block a `CanvasText` border; presence,
not paint, as everywhere else here.

**Screen transitions** are a 150ms fade-and-rise on `.screen`, the wrapper `__root.tsx` puts
around the `<Outlet>` keyed by pathname — a CSS animation does not replay by itself, and keying
inside the shell keeps the cabinet still while the drawer opens. No `animation-fill-mode`, on
purpose: before and after the animation the element uses its own style, so an entrance that is
cut short leaves a painted page rather than an invisible one. One consequence worth knowing:
same-route param navigation now remounts the screen, discarding in-route state such as an open
item editor.

A pending **action** gets text, not a skeleton — Settings' import keeps its `role="status"`
line, because a running import has no content shape to preview. Skeletons are for content that
is arriving.

Both accessibility overrides — `@media (forced-colors: active)` and the reduced-motion block —
live at the end of global.css, and **the reduced-motion block stays last**: the style tests read
the stylesheet up to it (`css.split(REDUCED_MOTION)[0]`), so a rule added below it is invisible
to every one of them.
