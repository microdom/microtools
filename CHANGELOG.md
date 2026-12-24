# Changelog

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
