# MicroEdit

A drop-in rich-text micro editor for third-party sites, born in Mode. Clean-room build from the reference set.

```html
<div id="editor"></div>
<script type="module">
  import { mount } from 'https://cdn.jsdelivr.net/npm/@microdom/microtools@1/edit/microedit.esm.min.js'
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
| `history` | `'instance'` (per-editor undo/redo, loaded as a piece, correct across editors and multi-block formats) or `'native'` (the browser's history plus a guard that refuses an undo aimed at another editor; no extra piece). Default: `'instance'` |
| `lang`, `placeholder`, `html`, `onChange`, `css` | as named |

CSS custom properties: `--me-sticky-top` (offset of the sticky toolbar under a page header), `--me-max-height` (the editor scrolls inside itself).

## For servers
`await grammar(config)` / `ed.grammar()` return a JSON description (blocks, inlines, attributes, URL policy, heading levels, what is removed with its content, notes) so a server-side sanitizer can mirror the grammar. `await normalize(html, config)` returns `{ html, removed }`, identical to what an editor with that config would output, without mounting anything.

## Publishing the output
Load `microedit-content.min.css` (figures, embeds) and, if you use inline images, `microedit-inline-image.min.css` on the public site, both from the same folder (`https://cdn.jsdelivr.net/npm/@microdom/microtools@1/edit/`). No editor code is needed there.

## Retiring inline images
Omit `images.inline`: the piece is then never loaded.

## Install
CDN: import from `https://cdn.jsdelivr.net/npm/@microdom/microtools@1/edit/microedit.esm.min.js` as above. The editor loads its own CSS, language files and tools from the same folder; no `<link>` is needed.

npm: `npm i @microdom/microtools`, then `import { mount } from '@microdom/microtools/edit'`. The core is never bundled: the editor imports it from `https://cdn.jsdelivr.net/npm/@microdom/mode@2/dist/`, so the page needs network access to jsDelivr either way.
