# MicroEdit

A drop-in rich-text micro editor for third-party sites, born in Mode. Clean-room build from the reference set.

```html
<div id="editor"></div>
<script type="module">
  import { mount } from 'https://cdn.jsdelivr.net/npm/@microdom/microedit@1/dist/microedit.esm.min.js'
  const ed = mount('#editor', { preset: 'extended', onChange: html => save(html) })
  ed.setHTML(localStorage.draft)   // fine before `ready`: queued
  await ed.ready
</script>
```

Hosts: `div` · `textarea` (a real form field, value kept in sync) · inline (`preset: 'inline'`: the element itself is the surface).

## Declarative mounting
`<div µ-microedit="extended">…</div>` then `mountAll()` (or `mountAll('.sel', config)`). The attribute value is the preset token (`basic`, `extended`, `inline`; empty or unknown means `basic`). Explicit config always wins: `mount(el, { preset: 'basic' })` beats the attribute.

## Configuration
| Key | Meaning |
|---|---|
| `preset` | `'basic' \| 'extended' \| 'inline'` |
| `titles.levels` | heading levels offered, e.g. `[2,3,4]` (1–6). The grammar follows: other headings move to the nearest allowed level |
| `titles.labels` | `{ 2: 'Title', 3: 'Subtitle', p: 'Body' }` — labels in the block-format menu; `p` names the paragraph entry |
| `features` | `{ bold, italic, underline, quote, hr, ul, ol, link, clear, fullscreen, block, code }` booleans. A feature that is off disappears from the toolbar **and** from what the grammar admits |
| `toolbar` | order, e.g. `['bold','|','block']` |
| `images` | `{ upload(file), library:{search,filters}, inline:true, urls }`. `inline:true` adds images inside a text block: left/right with text flowing, or centred, with size and optional link |
| `embeds` | `{ video:{allow:[…]}, x:{script} }` |
| `links` | `{ protocols, relative }` |
| `history` | `'instance'` (per-editor undo/redo, loaded as a piece, correct across editors and multi-block formats) or `'native'` (the browser's history plus a guard that refuses an undo aimed at another editor; no extra piece). The build's default is the one line `DEFAULT_HISTORY` at the top of `src/microedit.js` |
| `lang`, `placeholder`, `html`, `onChange`, `css` | as named |

CSS custom properties: `--me-sticky-top` (offset of the sticky toolbar under a page header), `--me-max-height` (the editor scrolls inside itself).

## For servers
`await grammar(config)` / `ed.grammar()` return a JSON description (blocks, inlines, attributes, URL policy, heading levels, what is removed with its content, notes) so a server-side sanitizer can mirror the grammar. `await normalize(html, config)` returns `{ html, removed }`, identical to what an editor with that config would output, without mounting anything.

## Publishing the output
Load `dist/microedit-content.min.css` (figures, embeds) and, if you use inline images, `dist/microedit-inline-image.min.css` on the public site. No editor code is needed there.

## Retiring inline images
Omit `images.inline`. To delete the piece from the code base, see REPORT.md section (d).

## Run
`npm i` · `npm run build` · serve the folder · open `demo/index.html` · `demo/preview.html` is a testing accessory (editor beside the published output at mobile/tablet/desktop widths) and is **not part of the library**. `npm test` runs all four suites (needs Chrome and a static server on :8123, see REPORT.md).
Everything about weights, decisions and the reference-set gaps is in **REPORT.md**.
