# µLight

A lightbox in **~3.3 KB gzip** (tool, before the shared mode runtime), born on
the native `<dialog>`: `showModal()` buys Esc, focus-trapping, focus-return and
`::backdrop` for free — the machine only feeds it. Images and video (videos
pause on navigate and on close), gallery walking with arrows and keyboard,
counter. **Progressive by construction**: a gallery IS links to the full media,
so without JS the links still open the files.

**Requires Mode ≥ 2.0.1** (any 2.x core; another major is refused with one console warning).

## Quick start — the attribute is the contract

```html
<link rel="stylesheet" href="mulight.css">
<script src="mulight.js"></script>

<section µ-lightbox>
  <a href="photos/a-large.jpg"><img src="photos/a-thumb.jpg" alt="…"></a>
  <a href="photos/b-large.jpg"><img src="photos/b-thumb.jpg" alt="…"></a>
  <a href="clips/c.mp4" data-video><img src="clips/c-poster.jpg" alt="…"></a>
</section>
```

Every descendant `<a href>` in a `µ-lightbox` scope is a gallery item. Media
kind by extension (`.mp4`/`.webm` → video) or an explicit `data-video`. One
machine per page serves every scope; the dialog is machine-owned markup.

Programmatic wiring (the `light:` key registers on load — Rule-5 extension):

```js
µ(scope, { light: {
  items: 'a[data-zoom]',     // which links form the gallery (default: every a[href])
  labels: { close: 'Cerrar', prev: 'Anterior', next: 'Siguiente' },   // aria texts
} });
```

`items` keeps view/download/edit links out of the walk. Labels are
screen-reader texts (the visible UI is icons only) and resolve at **first
use**: any wire before the first click names the machine — or set them once,
page-wide, with `window.µlight = { labels: {…} }`. Other clicks inside the
scope (buttons, checkboxes) are untouched: the tool brakes only real gallery
links. Pages without mode preloaded: wrap phrases in
`(window.µq = window.µq || []).push((µ) => …)`.

## Measured weight

`mulight.js` 8.1 KB raw / **3.3 KB gzip** · `mulight.css` 1.5 KB raw / **0.7 KB
gzip** · mode core + atom (fetched only if absent) **4.1 KB gzip**, shared.
Re-measure: `gzip -9 -c mulight.js | wc -c`.

## When NOT to use it

- **Content other than media** (forms, iframes, arbitrary HTML) — this is a
  media lightbox, not a modal framework; use the native `<dialog>` directly.
- **Browsers without `<dialog>`** (pre-2022) — no fallback is shipped; the
  links still open the media, which is the honest degradation.
- **Zoom/pan inside the image** — out of contract.

## Family

µLight is part of **MicroTools**, the tool family of the MicroDOM standard
(mode.js / mode.css): a µ extension by the family's installation rule,
native-first (`<dialog>` with the documented UA-baggage reset), classless,
dressed by `--color-*` variables when mode.css is present. *Each tool stands
alone; together they are a standard.*
