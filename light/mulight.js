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

  /* ship only the tool: check what's present, fetch from the CDN just what's missing */
  const CDN = (typeof window !== 'undefined' && window.µcdn) ||
    'https://cdn.jsdelivr.net/npm/@microdom/mode@2/dist/';
  const foreignM = !isMode(window.µ) && window.µ !== undefined ? window.µ : null;
  const foreignA = !isAtomLib(window.µatom) && window.µatom !== undefined ? window.µatom : null;
  const missing = [];
  if (!isMode(window.µ)) missing.push('mode.min.js');   /* core before extension (Rule 5) */
  if (!isAtomLib(window.µatom)) missing.push('atom.min.js');
  const boot = () => {
    if (!isMode(window.µ) || !isAtomLib(window.µatom)) return;
    M = window.µ; AT = window.µatom;
    if (foreignM) window.µ = foreignM;
    if (foreignA) window.µatom = foreignA;
    window.µdom = M;
    register(M);
    /* the family queue, SHARED: one runner for every tool. A late-booting tool
       replays what already ran so its keys catch up — queue phrases must be
       tool wiring (idempotent: the tools' own re-bind guards make them so). */
    const q = window.µq;
    if (q && q.µboot) (q.done || []).forEach(f => { try { f(window.µdom); } catch (err) { console.error(err); } });
    else {
      const done = [];
      window.µq = { µboot: 1, done,
        push: f => { done.push(f); try { f(window.µdom); } catch (err) { console.error(err); } } };
      if (Array.isArray(q)) q.forEach(window.µq.push);
    }

    /* the attribute is the contract: wire every scope, now or at DOM ready */
    const go = () => M('/[µ-lightbox]/', { each: s => mkLight(s, {}) });
    document.readyState === 'loading' ? M.l(document, 'DOMContentLoaded', go) : go();
  };
  if (!missing.length) boot();
  else {
    const step = i => {
      if (i >= missing.length) return boot();
      const s = document.createElement('script');
      s.src = CDN + missing[i];
      s.onload = () => step(i + 1);
      s.onerror = () => console.warn('[µLight] could not load ' + CDN + missing[i] + ' — tool not installed.');
      document.head.appendChild(s);
    };
    step(0);
  }
})();
