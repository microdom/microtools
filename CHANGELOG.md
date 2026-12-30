# Changelog

## 1.0.1

The loader learns the core's reserved handle. Since `@microdom/mode` 2.3.0 the core
does not overwrite an existing `window.µ`; it keeps its instance at `window.µdom` and
says `µ.version`. The 1.0.0 loader expected the core to land on `window.µ`: on a page
whose `µ` belongs to another library, the four classic tools did not install, and
printed nothing. Fixed in µSlide, MicroDrag, µLight and µNotBot (boot block µboot
v1.2); MicroEdit is unchanged.

- **The core is found at `window.µdom`, then `window.µ`**, by fingerprint, and again
  after a load (a core ≤ 2.2.0, from `µcdn` or the browser cache, writes only `µ`).
- **The loader never touches a global that is not ours**: no save, overwrite or
  restore. `window.µdom` is written only if free. The family queue `µq` hands each
  phrase the captured instance; its public shape is unchanged, so 1.0.0 and 1.0.1
  tools on one page share it.
- **Version floor**: each tool runs on Mode ≥ 2.0.1 of the same major. Another major
  is refused, without fetching a second core, with one warning:
  `[µSlide] needs Mode ≥2.0.1, found 3.0.0 — tool not installed.`
- **A foreign `window.µatom`** (atom has no reserved handle): µSlide, µLight and
  µNotBot do not install and warn once — a known limitation.
- **Cache refresh**: the URLs the loader builds carry `?v=1.0.1`; `µcdn` still
  replaces only the base.
- Classic globals are named `µ` + the tool's short name (`µslide`, `µdrag`,
  `µlight`, `µedit`, `µnotbot`); no new global in this release.
- Known, unchanged since 1.0.0: when another tool boots after a MicroDrag phrase
  ran, the queue replays it and MicroDrag prints `scope already wired — skipped.`

Sizes (gzip -9), 1.0.0 → 1.0.1: µSlide 3,780 → 3,755 B; µLight 3,254 → 3,387 B;
µNotBot 5,019 → 5,032 B; MicroDrag 6,397 → 6,534 B.

## 1.0.0

First publication of the MicroTools family as one package, `@microdom/microtools`,
with one version for the whole family and the Mode core apart (`@microdom/mode`,
peer `^2.0.1`; the family is verified on 2.1.0).

- **µSlide** (`/slide`), **MicroDrag** (`/drag`), **µLight** (`/light`) and
  **µNotBot** (`/notbot`) — classic drop-in scripts with their stylesheets. They
  find the Mode core by fingerprint and fetch only what is missing from the pinned
  CDN; the core is never bundled.
- **MicroEdit** (`/edit`) — the ES module build with its pieces (`tools/`, `lang/`)
  and stylesheets; the internal layout is kept literally, because the module loads
  its pieces by paths relative to itself.
- `"type": "module"`: all five entries parse as ES modules (checked with
  `node --check` and esbuild). The four classic tools are self-installing
  side-effect scripts with no exports; MicroEdit exports `mount` and friends.
- Provenance: copied byte-for-byte from the staging shelf as of 2026-12-24.
  MicroEdit is the clean-room rebuild, version 1.2.0. Per-tool demos live in the
  repository but are not in the npm package.
