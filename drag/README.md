# MicroDrag

Drag & drop in **~6.4 KB gzip** (tool, before the shared mode runtime). **One
input stream, one code path**: Pointer Events + capture on the scope — mouse,
pen and finger never diverge, no `isTouch` branch. Ghost on the compositor (the
individual `translate` property — composes before any `scale:` you put on it),
hit-testing by `elementFromPoint` through a `pointer-events:none` ghost, smooth
stream while the hand moves, ONE decision (place / move / swap) at release.
The machine never touches your state: callbacks report, your graph repaints —
with no callbacks, the DOM itself is the state.

**Requires Mode ≥ 2.0.1** (any 2.x core; another major is refused with one console warning).

## Quick start — the wiring is your phrase

A structural seam is required — `cfg.drop` or `cfg.sort` by phrase, or a
subfamily token on the attribute (see the three layers below) — and there is
no attribute auto-mount: you always phrase the wiring (through the family
queue, so it runs whether or not mode was preloaded).

```html
<link rel="stylesheet" href="microdrag.css">
<script src="microdrag.js"></script>

<section µ-drag>
  <ul>                                   <!-- the pool -->
    <li draggable="true">ᚠ</li>          <!-- what can be GRABBED: the honest
                                              native attribute (the native DnD
                                              engine is dismissed — no finger
                                              story; draggable="false" freezes) -->
  </ul>
  <ol><li></li><li></li></ol>            <!-- targets: named by YOUR selector -->
</section>

<script>
  (window.µq = window.µq || []).push((µ) => {
    µ('[µ-drag]', { drag: {
      drop: 'ol > li',                   // target selector (required)
      canDrop: (target, grab, from) => true,          // veto a target
      place: (target, grab) => {},       // pool → target   (default: clone in, REPLACING an occupant)
      move:  (from, to, grab) => {},     // target → empty target (default: move node)
      swap:  (from, to, grab, other) => {},           // target → occupied (default: exchange)
      start: (grab, from) => {}, end: (grab, droppedOnOrNull) => {},
      threshold: 4,                      // px before a mouse press becomes a drag
      liftOnPress: false,                // ghost at pointerdown (false | 'touch' | true)
      handle: '.grip',                   // optional: grip only inside this selector —
                                         // buttons inside the draggable keep their clicks
    } });
  });
</script>
```

## Subfamilies & instances — the three layers

MicroDrag is a library, not an instance. Many drags live on one page — an
admin can run five — and they must never touch each other, in behavior or in
dress. The published Mode grammar gives the seams:

| Layer | Attribute | Carries |
| :---- | :-------- | :------ |
| **Structure** | `µ-drag` (bare) | the machine — mechanics only, dressed by `microdrag.css` |
| **Modifier** | `µ-drag="menu"` | a **subfamily**: a functional preset that configures the machine AND a minimal floor in CSS |
| **Semantic** | `µ-admin-nav` (yours) | **the instance** — all of its dress hangs here; children stay bare |

Subfamily tokens ship today:

| Token | Functional preset |
| :---- | :---------------- |
| `menu` | `sort: 'ul'`, nestable (`depth: 2`, `[no-nest]` veto) — vertical columning floor |
| `list` | `sort: 'ul'` — flat ordering, no nesting |
| `board` | `sort: 'ul'`, nestable — columns of tasks; lists sort within AND across (kanban-like); an emptied column stays a drop zone |
| `blocks` | `drop: '[µ-slot]'` — slots declared in markup by the `µ-slot` attribute |

The phrase always wins over the preset — a token is a starting point, not a
cage. With a token doing the structural work, the phrase states only what is
the instance's own:

```html
<nav µ-drag="menu" µ-admin-nav> … </nav>
```
```js
µ('[µ-admin-nav]', { drag: {} });
```
```css
[µ-admin-nav] li { background: var(--card); }   /* instance dress — collides with nothing */
```

Never dress `[µ-drag]` itself in a consumer sheet: that is the structure
layer, shared by every instance on the page.

## Sorting & nesting — `sort:` (the other mode of the same gesture)

For menus, galleries and any reorderable list, `sort` replaces `drop`: targets
are the list items themselves, and the drop POSITION is the decision.

```js
µ('#menu', { drag: {
  sort: 'ul',                        // sorting mode: lists matched by this selector
  nest: {                            // optional — without it, flat reordering only
    depth: 2,                        // max levels of lists (1 = no nesting)
    block: '[no-nest]',              // items matching this never receive children
    make: item => µ('<ol></ol>'),    // builds a missing sublist; default: a bare
  },                                 //   <tag> when `sort` is a bare tag selector
  handle: '.grip',                   // works here too
  project: true,                     // live projection (default); false = indicator lines
} });
```

- **before / after** by the flow axis — the machine measures whether the list
  runs vertically or horizontally (per list, by its siblings' geometry; the
  ghost and the folded original never count as siblings, so the scope may BE
  the list: wiring a `ul` directly with `sort: 'ul'` is fine).
- **Zones measure the item's OWN ROW, never its subtree** — a parent that
  grows (the projection just entered its sublist) keeps the same row, so the
  decision under a still pointer never alternates. Below the row still reads
  *after*: drop after a last parent through the gutter under its row.
- **inside (nesting)**: the middle band of an item, only with `nest`; vetoed by
  `depth`, by `block`, or by your `canDrop` — a vetoed band degrades to
  before/after, never dies silently. `depth` counts the RESULT: a piece
  carrying its own sublists adds its height to the target's — empty lists
  inside the piece are scaffolding and do not count — and the cap holds in
  ALL THREE zones: a carrying piece may not land before or after an item
  whose level would break it either. Dropping on an EMPTY list appends.
- **The real node moves** (never a clone); one decision at release, `end(grab,
  target)` reports. `place`/`move`/`swap` belong to the targets mode only.
- **Live projection (default).** While you drag, a muted clone of the piece —
  state class `preview` — stands where it WOULD land: the gap opens by normal
  flow, nesting shows indented (`preview in`) before its sublist even exists,
  and in targets mode an empty slot previews the piece inside it. The original
  folds away meanwhile (`lifted`). What you see is what you drop — the
  projection IS the contract, and releasing puts the real node exactly there.
  The gesture lives in the scope's area: leave it (plus a small margin) and
  the ghost dims (state class `out` on the ghost — a composable `filter`, so
  your dress keeps working), the projection returns home, and releasing there
  cancels. Two instances on one page never touch each other's territory.
  `project: false` opts out and falls back to indicator state classes —
  `before`, `after`, `inside`, plus `x` when the flow is horizontal;
  `microdrag.css` ships discreet defaults for both (override freely).

A target is OCCUPIED when it holds a `[draggable]`. A grab living inside a
target comes `from` it; otherwise from the pool (`from === null`) and `place`
fires. State classes the machine writes: `.dragging` (the grabbed piece),
`.over` (the allowed target under the pointer), `.ghost` (the floating clone).
`microdrag.css` ships the contract rules — they ARE the cure for the laggy
drag; keep them.

## Measured weight

`microdrag.js` 18.6 KB raw / **6.4 KB gzip** · `microdrag.css` 2.5 KB raw /
**1.0 KB gzip** · mode core (fetched only if absent) **3.6 KB gzip**, shared —
this tool needs no atoms. Re-measure: `gzip -9 -c microdrag.js | wc -c`.

## When NOT to use it

- **Keyboard operability is NOT in this contract** — a pointer machine cannot
  invent it; supply your own keyboard path (and keep `click` for it: pointer
  capture retargets the post-drag click onto the scope, so decide taps at
  `pointerup`).
- **A transformed scope** breaks `position:fixed` for the ghost — keep the
  scope untransformed, or append the ghost to `body` yourself.
- **Auto-scroll on long lists** — not shipped yet: sorting a list taller than
  the viewport needs manual scrolling mid-drag (honest v2 work).
- **Auto-reflow animation while sorting** — out of contract; the indicator
  line is the feedback, the move happens at release.

## Family

MicroDrag is part of **MicroTools**, the tool family of the MicroDOM standard
(mode.js / mode.css): a µ extension by the family's installation rule, one
machine per scope, classes only as state. Distilled from the SuRöku migration —
every cure in it was found by hand on a real phone, and two candidate cures
were tried and rejected the same way. *Each tool stands alone; together they
are a standard.*
