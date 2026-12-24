# MicroTools

**Drop-in UI micro-tools, born in Mode.** One package, five tools, zero build.

Each tool is a file you link, not a framework you adopt. A tool checks the page for
the Mode core (`µ`, and `µatom` when it needs atoms) by fingerprint, and fetches from
the pinned CDN only what is missing — pages already running Mode pay zero extra
bytes. The core is never bundled into this package: it lives apart, in
[`@microdom/mode@2`](https://www.npmjs.com/package/@microdom/mode).

| Tool | Subpath | What it is | Weight (gzip, tool only) |
|---|---|---|---|
| **µSlide** | `/slide` | Slider: arrows, keyboard, swipe with snap; your stylesheet decides items-per-view | 3.7 KB js + 0.8 KB css |
| **MicroDrag** | `/drag` | Drag & drop: one code path for mouse, pen and finger; sort, nest, boards | 6.3 KB js + 1.0 KB css |
| **MicroEdit** | `/edit` | Rich-text editor: neutral HTML out, host seams for upload, library, links and embeds; pieces load on demand | 12.8 KB js + 2.0 KB css (core) |
| **µLight** | `/light` | Lightbox on the native `<dialog>`; images and video | 3.2 KB js + 0.7 KB css |
| **µNotBot** | `/notbot` | Two-layer human check for forms: silent signals, plus a gesture slider only for doubtful sessions | 4.9 KB js + 1.4 KB css |

Weights measured with `gzip -9` on the files in this release (1 KB = 1024 B). The shared Mode
runtime (core ≈ 3 KB gzip, + atom when a tool needs it) is extra only on pages that
don't already run Mode.

## Use it from the CDN

The four classic tools are one stylesheet and one script:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@microdom/microtools@1/slide/muslide.css">
<script src="https://cdn.jsdelivr.net/npm/@microdom/microtools@1/slide/muslide.js"></script>
```

Swap `slide/muslide` for `drag/microdrag`, `light/mulight` or `notbot/notbot`. Each
tool's README (in its folder) has a snippet that runs as pasted, its configuration,
and when *not* to use it.

MicroEdit is an ES module that loads its own stylesheet and pieces (`tools/`,
`lang/`) relative to itself:

```html
<div id="editor"></div>
<script type="module">
  import { mount } from 'https://cdn.jsdelivr.net/npm/@microdom/microtools@1/edit/microedit.esm.min.js'
  const ed = mount('#editor', { preset: 'extended', onChange: html => save(html) })
</script>
```

## From npm

```sh
npm install @microdom/microtools @microdom/mode
```

Subpath exports: `@microdom/microtools/slide`, `/drag`, `/edit`, `/light`,
`/notbot`; any other file by its path (e.g. `@microdom/microtools/slide/muslide.css`).
The package is `"type": "module"`. The four classic tools are side-effect scripts
(they install themselves on load); MicroEdit exports `mount` and friends.

## Versioning

One version for the whole family: every tool ships under the same
`@microdom/microtools` version. The core is versioned apart
(`@microdom/mode@2`, a peer dependency).

## License

MIT — see [LICENSE](LICENSE). Part of [MicroDOM](https://microdom.dev).
