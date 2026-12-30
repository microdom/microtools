/*! µLight — the Mode lightbox · MicroTools / mode.js family · MIT
 * Docs & install: README.md · (c) 2026 Microdom · https://microdom.dev */
(() => {
  'use strict';
  let M, AT;                                       /* our verified µ / µatom (collision-safe) */
  const html = String.raw;
  const wired = new WeakSet();
  const isVideo = a => a.hasAttribute('data-video') || /\.(mp4|webm)(\?|$)/i.test(a.href);

  /* ── ONE machine per page, built lazily, serving every µ-lightbox scope ── */
  let machine = null;
  const ensure = labels => {
    if (machine) return machine;
    const { atom, computed, effect } = AT;
    const L = { close: 'Close', prev: 'Previous item', next: 'Next item', ...labels };
    /* the machine owns its surface (the dialog is machinery, not content);
       icons are inline — the tool depends on no page markup */
    const dlg = M(html`<dialog µ-light>
      <button type="button" aria-label="${L.close}"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg></button>
      <button type="button" aria-label="${L.prev}"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M15 5l-7 7 7 7"/></svg></button>
      <figure></figure>
      <button type="button" aria-label="${L.next}"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M9 5l7 7-7 7"/></svg></button>
      <p></p>
    </dialog>`);
    M('body', { insert: dlg });
    const stage = M(['figure', dlg]);
    const counter = M(['p', dlg]);
    const lb = atom(null);                         /* null | { list: [a…], i } */
    const stop = () => { const v = M(['video', stage]); if (v) v.pause(); };

    /* population changes rebuild; states bind */
    effect(() => {
      const s = lb.get();
      stop();
      M(stage, { html: '' });
      if (!s) { if (dlg.open) dlg.close(); return; }
      const a = s.list[s.i];
      M(stage, { insert: isVideo(a)
        ? M(html`<video controls autoplay playsinline></video>`, { attr: { src: a.href } })
        : M(html`<img>`, { attr: { src: a.href, alt: (M(['img', a]) || {}).alt || '' } }) });
      if (!dlg.open) dlg.showModal();              /* native: Esc, trap, focus-return */
    }, [lb]);

    M(counter, { text: computed(() => {
      const s = lb.get(); return s ? (s.i + 1) + ' / ' + s.list.length : '';
    }, [lb]) });

    const go = d => lb.upd(s => s && ({ ...s, i: (s.i + d + s.list.length) % s.list.length }));

    M(['button[aria-label="' + L.prev + '"]', dlg],  { on: { e: 'click', fn: () => go(-1) } });
    M(['button[aria-label="' + L.next + '"]', dlg],  { on: { e: 'click', fn: () => go(1) } });
    M(['button[aria-label="' + L.close + '"]', dlg], { on: { e: 'click', fn: () => lb.set(null) } });

    M(dlg, { on: [
      { e: 'click', fn: e => { if (e.target === dlg) lb.set(null); } },   /* backdrop */
      { e: 'close', fn: () => { stop(); lb.set(null); } },                /* native close → state syncs */
      { e: 'cancel', fn: () => { stop(); lb.set(null); } },               /* Esc's own event — both paths idempotent */
      { e: 'keydown', fn: e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      } },
    ] });
    return (machine = { lb });
  };

  /* wire a scope: delegated open. NOT µ.t here — µ.t brakes unconditionally
     (preventDefault+stop before resolving), which is right for a container that
     owns every click but wrong for a mixed scope: buttons, labels and
     checkboxes living next to the thumbnails must keep working (first real
     integration, Kuber 3). Resolve FIRST, brake only when it IS a gallery link,
     and never stopPropagation. */
  let labels = null;                               /* last wire with labels wins (before first use) */
  const cfgs = new WeakMap();                      /* per-scope config, updatable: a later wire
                                                      adjusts items/labels, never duplicates listeners */
  const mkLight = (scope, cfg) => {
    if (!scope) return;
    if (cfg && cfg.labels) labels = cfg.labels;
    if (cfg && Object.keys(cfg).length) cfgs.set(scope, cfg);
    if (wired.has(scope)) return;                  /* config taken; listener already there */
    wired.add(scope);
    M(scope, { on: { e: 'click', fn: e => {
      const sel = (cfgs.get(scope) || {}).items || 'a[href]';   /* read at click: order-proof */
      const a = e.target.closest(sel);
      if (!a || !a.href || !scope.contains(a)) return;
      e.preventDefault();
      /* the machine is built at FIRST USE, so any wire (or the page config
         window.µlight = { labels }) that ran before the first click names it */
      const m = ensure(labels || (window.µlight && window.µlight.labels));
      const list = [...M(['/' + sel + '/', scope])].filter(x => x.href);
      m.lb.set({ list, i: list.indexOf(a) });
    } } });
  };

  /* family Rule-5 registration */
  const register = core => {
    if (typeof core !== 'function') {
      console.warn('[µLight] mode.js core not found — extension not installed.'); return false;
    }
    const prev = core._ext;
    core._ext = _el => {
      const base = typeof prev === 'function' ? prev(_el) : {};
      base.light = cfg => {
        const el = NodeList.prototype.isPrototypeOf(_el) || Array.isArray(_el) ? _el[0] : _el;
        mkLight(el, cfg || {});
      };
      return base;
    };
    return true;
  };

  /* fingerprint, not name: our library answers to its doors, not to being called µ */
  const isMode = f => typeof f === 'function' && typeof f.l === 'function' &&
    typeof f.e === 'function' && typeof f.d === 'function';
  const isAtomLib = o => !!o && typeof o.atom === 'function' &&
    typeof o.computed === 'function' && typeof o.effect === 'function';

  /* µboot v1.2 (microtools-boot.md): never touch a global that is not ours; the core is
     µdom, then µ, by fingerprint — again after a load; FLOOR = oldest core, same major */
  const TOOL = '[µLight]', FLOOR = '2.0.1', V = '1.0.1';
  const CDN = (typeof window !== 'undefined' && window.µcdn) ||
    'https://cdn.jsdelivr.net/npm/@microdom/mode@2/dist/';
  const core = () => [window.µdom, window.µ].find(isMode);
  const fits = (v = '2.2.99') => {
    const [a, b, c] = v.split('.'), [x, y, z] = FLOOR.split('.');
    return a == x && (b - y || c - z) >= 0;
  };
  const have = core();
  const missing = have && !fits(have.version) ? [] :  /* never a second core */
    [!have && 'mode.min.js', !isAtomLib(window.µatom) && 'atom.min.js'].filter(Boolean);
  const boot = () => {
    const c = core();
    if (!c) return register(c);
    if (!fits(c.version))
      return console.warn(`${TOOL} needs Mode ≥${FLOOR}, found ${c.version || 'pre-2.3'} — tool not installed.`);
    if (!isAtomLib(AT = window.µatom))
      return console.warn(TOOL + ' Mode atom not found — tool not installed.');
    register(M = c);
    window.µdom ??= M;
    const q = window.µq, run = f => { try { f(M); } catch (err) { console.error(err); } };
    if (q && q.µboot) (q.done || []).forEach(run);
    else {
      const done = [];
      window.µq = { µboot: 1, done, push: f => { done.push(f); run(f); } };
      if (Array.isArray(q)) q.forEach(window.µq.push);
    }

    const go = () => M('/[µ-lightbox]/', { each: s => mkLight(s, {}) });
    document.readyState === 'loading' ? M.l(document, 'DOMContentLoaded', go) : go();
  };
  if (!missing.length) boot();
  else {
    /* bootstrap moment: µ cannot load itself — platform loader, in order; ?v= per release */
    const step = i => {
      if (i >= missing.length) return boot();
      const s = document.createElement('script');
      s.src = CDN + missing[i] + '?v=' + V;
      s.onload = () => step(i + 1);
      s.onerror = () => console.warn(TOOL + ' could not load ' + CDN + missing[i] + ' — tool not installed.');
      document.head.appendChild(s);
    };
    step(0);
  }
})();
