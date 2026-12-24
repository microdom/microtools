/*! µSlide — the Mode slider · MicroTools / mode.js family · MIT
 * Docs & install: README.md · (c) 2026 Microdom · https://microdom.dev */
(() => {
  'use strict';
  let M, AT;                                       /* our verified µ / µatom (collision-safe) */
  const wired = new WeakSet();                     /* one machine per mark, ever */

  const mkSlide = (root, cfg = {}) => {
    if (!root || wired.has(root)) return;
    wired.add(root);
    const { atom, computed, effect } = AT;
    const viewport = M([':scope > div', root]);    /* the contract: viewport first */
    if (!viewport) return;
    const track = viewport.firstElementChild;
    const items = () => track.children.length;
    const loop = (M(root, { attr: { 'µ-slide': null } }) || '').split(/\s+/).includes('loop');
    /* position is the address (first = previous, last = next): labels stay the
       consumer's, in any language (second real integration, Kuber 3) */
    const navA = M(['nav button:first-of-type', root]);
    const navB = M(['nav button:last-of-type', root]);
    const prevBtn = navA && navA !== navB ? navA : null;
    const nextBtn = navB || navA;

    /* state: where we are; metrics: what the STYLESHEET decided (measured) */
    const index = atom(0);
    const metrics = atom({ step: 0, perView: 1 });
    const measure = () => {
      const first = track.children[0];
      if (!first) return;
      const w = first.getBoundingClientRect().width;
      if (!w) return;                              /* hidden — keep last */
      const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      const perView = Math.max(1, Math.round((viewport.clientWidth + gap) / (w + gap)));
      metrics.set({ step: w + gap, perView });
    };
    const maxIndex = computed(() => Math.max(0, items() - metrics.get().perView), [metrics]);
    effect(() => {                                 /* clamp when layout shrinks the range */
      if (index.get() > maxIndex.get()) index.set(maxIndex.get());
    }, [maxIndex]);

    const goTo = n => index.set(Math.max(0, Math.min(maxIndex.get(), n | 0)));
    const go = d => index.upd(i => {
      const mx = maxIndex.get();
      const n = i + d;
      if (loop) return n < 0 ? mx : n > mx ? 0 : n;
      return Math.max(0, Math.min(mx, n));
    });

    /* the machine states WHERE; the cascade states HOW (transition) */
    M(track, { css: computed(() =>
      ({ transform: 'translateX(' + (-index.get() * metrics.get().step) + 'px)' }),
      [index, metrics]) });

    /* arrows — disabled is the truth of the boundary (never in loop mode) */
    if (prevBtn) M(prevBtn, { on: { e: 'click', fn: () => go(-1) },
      attr: computed(() => (!loop && index.get() <= 0) ? { disabled: '' } : { del: 'disabled' }, [index]) });
    if (nextBtn) M(nextBtn, { on: { e: 'click', fn: () => go(1) },
      attr: computed(() => (!loop && index.get() >= maxIndex.get()) ? { disabled: '' } : { del: 'disabled' }, [index, maxIndex]) });

    /* keyboard — bubbles up from anything focused inside the section */
    M(root, { on: { e: 'keydown', fn: e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    } } });

    /* swipe — the drag idiom: smooth stream, quantized settle.
       (Pointer capture on the viewport; the platform retargets the post-drag
       click there — documented hard place for linked cards, README.) */
    let drag = null, swallow = false;
    M(viewport, { on: [
      { e: 'pointerdown', fn: e => {
        drag = { x: e.clientX, id: e.pointerId, base: -index.get() * metrics.get().step, moved: false };
      } },
      { e: 'pointermove', fn: e => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 4) {
          drag.moved = true;                       /* NOW it is a swipe: capture from here on, so a
            plain click never gets retargeted and links in slides stay alive (Kuber 3, r3 #3) */
          viewport.setPointerCapture(drag.id);
          M(track, { classes: { add: 'dragging' } });    /* state: finger owns motion */
        }
        if (drag.moved) M(track, { css: { transform: 'translateX(' + (drag.base + dx) + 'px)' } });
      } },
      { e: 'pointerup', fn: e => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        M(track, { classes: { remove: 'dragging' } });   /* cascade takes motion back */
        const step = metrics.get().step || 1;
        if (drag.moved) swallow = true;            /* the click that follows belongs to the swipe */
        const target = Math.round((index.get() * step - dx) / step);   /* settle: nearest item */
        index.set(Math.max(0, Math.min(maxIndex.get(), target)));
        /* same-index release still needs the track re-seated: */
        M(track, { css: { transform: 'translateX(' + (-index.get() * step) + 'px)' } });
        drag = null;
      } },
      { e: 'click', fn: e => {
        if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); }
      } },
      { e: 'pointercancel', fn: () => {
        if (!drag) return;
        M(track, { classes: { remove: 'dragging' } });
        M(track, { css: { transform: 'translateX(' + (-index.get() * metrics.get().step) + 'px)' } });
        drag = null;
      } },
    ] });

    /* the page hears every move: one event, never on mount (Kuber 3 r3 #2) */
    let told = -1;
    effect(() => { const i = index.get();
      if (told !== -1 && i !== told) M.d(M.e('muslide:change', { index: i }), root);
      told = i; }, [index]);

    /* thumbnails: a consumer list, wired not authored — click goes, state shows */
    if (cfg.thumbs) {
      const box = M(cfg.thumbs);
      if (box) {
        M(box, { on: { e: 'click', fn: ev => {
          const kids = [...box.children];
          const hit = kids.find(k => k === ev.target || k.contains(ev.target));
          if (hit) { ev.preventDefault(); goTo(kids.indexOf(hit)); }
        } } });
        effect(() => { const i = index.get();
          [...box.children].forEach((c, k) =>
            M(c, { classes: { [k === i ? 'add' : 'remove']: 'current' } })); }, [index]);
      }
    }

    /* honest ARIA, maintained by the machine (its legitimate job) */
    M(root, { attr: { 'aria-roledescription': 'carousel' } });

    /* the stylesheet may re-decide at any width: measure, don't assert */
    new ResizeObserver(measure).observe(viewport);
    measure();
    return { index, go, goTo };
  };

  /* family Rule-5 registration: loading IS the installation; composes with prior extensions */
  const register = core => {
    if (typeof core !== 'function') {
      console.warn('[µSlide] mode.js core not found — extension not installed.'); return false;
    }
    const prev = core._ext;
    core._ext = _el => {
      const base = typeof prev === 'function' ? prev(_el) : {};
      base.slide = (cfg) => {
        const el = NodeList.prototype.isPrototypeOf(_el) || Array.isArray(_el) ? _el[0] : _el;
        mkSlide(el, cfg);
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
    if (!isMode(window.µ) || !isAtomLib(window.µatom)) return;  /* load failed: loader already warned */
    M = window.µ; AT = window.µatom;                /* capture OURS, verified by fingerprint */
    if (foreignM) window.µ = foreignM;              /* the page's own µ goes back untouched */
    if (foreignA) window.µatom = foreignA;
    window.µdom = M;                                /* stable alias, collision or not */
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

    /* the attribute is the contract: wire every slider, now or at DOM ready */
    const go = () => M('/[µ-slide]/', { each: mkSlide });
    document.readyState === 'loading' ? M.l(document, 'DOMContentLoaded', go) : go();
  };
  if (!missing.length) boot();
  else {
    /* bootstrap moment: µ cannot load itself — platform loader, sequential to keep the order */
    const step = i => {
      if (i >= missing.length) return boot();
      const s = document.createElement('script');
      s.src = CDN + missing[i];
      s.onload = () => step(i + 1);
      s.onerror = () => console.warn('[µSlide] could not load ' + CDN + missing[i] + ' — tool not installed.');
      document.head.appendChild(s);
    };
    step(0);
  }
})();
