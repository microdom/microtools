# µNotBot

A human-interaction check that **most humans never see** — and that installs on
**any existing site without touching its HTML**: load the scripts, point it at
your form, done. No images, no third-party service, no network calls, no
cookies, no keylogging (it counts keystrokes and their rhythm, never which keys,
never field values).

**Requires Mode ≥ 2.0.1** (any 2.x core; another major is refused with one console warning).

**Field result (first real deployment, 2026-12):** a public form that was
receiving ~5 spam submissions a day dropped to **zero** from the day µNotBot
was installed, with no human complaints of being blocked.

1. **Passive layer (silent).** While the person fills your form, µNotBot reads
   session signals — time since load, keystroke count and cadence, pointer
   movement, an injected invisible honeypot, paste-without-typing, synthetic
   (non-trusted) events. A human-looking session submits straight through:
   **nothing is ever rendered.**
2. **Slider layer (doubtful sessions only).** The tool unfolds its own
   drag-to-the-end track inside the form (keyboard: arrow keys; a grey target
   check marks the far end). It scores **how** you drag — step-size variance
   (the signature of human easing), micro-corrections, vertical jitter, pointer
   capture, `isTrusted` — so a bot sliding at constant synthetic speed fails
   even though it reaches the end. After 3 failed tries it locks so your page
   can offer another contact path.

Visible steps don't stop bots — a bot that solves one step solves three, and the
person pays for every step. The demands rise in what is *not* seen, and the real
verdict belongs to your server (re-scoring below).

µNotBot is a **mode.js family extension** — a MicroTool IS microdom, the way a
jQuery plugin uses jQuery. The file ships **only the tool**: on load it checks
for `µ` and `µatom` and fetches from the pinned CDN just what is missing — a
page already running mode pays **zero extra bytes** (self-hosters point
`window.µcdn` at their own dist path). Once deps are up it registers the
`notbot:` dispatch key into µ (import = installation). Events through
`on:`/`µ.l`, state in atoms, the DOM bound with `computed`/`effect` — read the
source and the structure reads back.

## Install — one file, one phrase, nothing to author in your HTML

```html
<link rel="stylesheet" href=".../notbot.css">
<script src=".../notbot.js"></script>      <!-- ships only the tool; fetches missing deps itself -->

<script>
  /* The family queue runs your phrase as soon as the tool is ready —
     immediately when your page already loads mode, right after the
     CDN answers when it doesn't. Race-free either way. */
  (window.µq = window.µq || []).push((µ) => {
    µ('#signup', { notbot: {               // your form's id or any selector
      text:  'Slide to send',              // your language, your strings, at runtime
      label: 'Verification: slide the piece to the end to send',
      ok:    'Verified',
    } });
  });
  // a page that already loads mode core+atom may skip the queue and phrase directly
</script>
```

**Fingerprint, not name.** The tool doesn't trust the name `µ`: it checks for the
library's own doors (`µ.l`, `µ.e`, `µ.d`; `µatom.atom/computed/effect`). If your
page defines an unrelated `window.µ` of its own, it stays untouched — mode loads,
the page's `µ` is put back, and ours is always reachable as **`window.µdom`**.
The queue callback receives our µ as its argument, so the same phrase works on
every page, squatted global or not.

That's the whole installation. The tool injects its own zero-height host and
honeypot into the form, holds the submit while it decides, and on pass releases
the form's **own** submit (`requestSubmit()`) — your action, your button, your
styles, untouched. Every person-facing text comes from the config, so a
multilingual site passes the right strings per locale.

### Config

| key | default | what it does |
|---|---|---|
| `level` | `'medium'` | `'low'` (45) / `'medium'` (60) / `'high'` (slider for everyone). |
| `threshold` | `60` | Numeric override of `level`. |
| `text` | `'Drag to the end'` | Visible caption on the track. |
| `label` | English text | Accessible name of the piece. |
| `ok` | `'Verified'` | Accessible response on success. |
| `color` | the page's `--color-text` | One palette: piece solid, track 10%, trail 28% faded. Any CSS color. |
| `trap` | `'nb_extra'` | Name of the injected honeypot field. |

### Event contract

One `notbot` CustomEvent (bubbles from the injected host through your form to
`window`) per decision — silent pass, slider pass, or failed attempt:

```js
e.detail = {
  pass:  true|false,
  score: 0..100,            // client heuristic — deterrence, not proof
  mode:  'silent' | 'slider',
  features: { passive, secs, keys, moves, pasted, trap, synthetic,
              gesture?: { score, cv, reversals, jitterY, samples, keys } },
  payload: 'base64…'        // {v, f, s: raw gesture samples} for the server
}
```

States you can style or watch on the injected host: `nb-open` (slider shown),
`nb-ok` (passed), `nb-locked` (3 failed tries — offer another path).

### Server re-scoring (do this on real sites)

The client can only deter; the server decides. Ship `payload` with the form
(e.g. drop it into a hidden input from the event), decode the base64 JSON,
recompute the step-size variance from the raw samples `s`, reject absent or
duplicate payloads (bind them to your session/nonce), and rate-limit. Plain
JSON, no SDK — `µ.ax` posts it in one line if you re-score out of band.

## Measured weight

`notbot.js` (the tool + its dependency check) 12.7 KB raw / **4.9 KB gzip** ·
`notbot.css` 3.4 KB raw / **1.4 KB gzip** · deps fetched only when the page
lacks them: `mode.min.js` + `atom.min.js` **4.1 KB gzip** from the pinned CDN.
Re-measure: `gzip -9 -c notbot.js | wc -c`.

## When NOT to use it

- **Without server-side re-scoring on a site under real attack.** Client-only is
  a speed bump, not a wall: use the payload re-score + nonce + rate-limiting, or
  a commercial challenge service.
- **When JavaScript is off** for your audience — keep a server fallback (the
  honeypot field still works, plus email confirmation).
- **For login brute-force protection** — that's rate-limiting and lockout
  territory, not an interaction check.

## Family

µNotBot is part of **MicroTools**, the tool family of the MicroDOM standard
(mode.js / mode.css): a µ extension by the family's installation rule (loading
registers it), native output, classless (classes only as state), dressed by
`--color-*` variables when mode.css is present, self-sufficient without it.
*Each tool stands alone; together they are a standard.*
