/*! µNotBot — human-interaction check · MicroTools / mode.js family · MIT
 * Docs & install: README.md · (c) 2026 Microdom · https://microdom.dev */
(() => {
  'use strict';
  let M, AT;                                        /* our verified µ / µatom (collision-safe) */
  const _regs = new WeakMap();                       // per-form cleanup registry

  const variance = a => { if (a.length < 3) return 0; const m = a.reduce((p, c) => p + c, 0) / a.length;
    return a.reduce((p, c) => p + (c - m) ** 2, 0) / a.length; };

  const mountNotbot = (form, cfg) => {
    const { atom, computed, effect } = AT;
    const THRESHOLD = { low: 45, medium: 60, high: 101 }[cfg.level] ?? Math.min(+cfg.threshold || 60, 101);
    let dead = false;

    /* the widget injects its own host — the integrator never touches the HTML */
    const host = M('<div µ-notbot></div>');
    M(host, { attr: { 'µ-notbot-text': cfg.text || 'Drag to the end' } }); /* CSS attr() renders it */
    if (cfg.color) M(host).style.setProperty('--nb-c', cfg.color);  /* custom prop: setProperty via µ's return */
    M(form, { insert: host });

    /* the honeypot: off-screen (not display:none — bots skip that), out of the tab order */
    const trap = M('<input tabindex="-1" autocomplete="off" aria-hidden="true" ' +
      'style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">');
    M(trap, { attr: { name: cfg.trap || 'nb_extra' } });
    M(form, { insert: trap });

    /* ───── passive layer: count and time, never read content ───── */
    const t0 = performance.now();
    let keys = 0, lastKey = 0, pasted = 0, moves = 0, synthetic = 0;
    const cadence = [];                              /* ms between keystrokes */
    M.l(window, 'pointermove', e => { if (dead || moves > 400) return;
      moves++; if (!e.isTrusted) synthetic++; });    /* window is not an Element: µ.l is the door */

    const passive = () => {
      let s = 15;
      s += Math.min(30, (performance.now() - t0) / 1000 * 3);   /* filling takes time */
      s += Math.min(35, keys * 1.5);                             /* typing leaves keystrokes */
      s += moves > 10 ? 20 : moves > 0 ? 8 : 0;                  /* the hand wanders */
      if (cadence.length > 4 && variance(cadence) > 2000) s += 10;  /* human rhythm is irregular */
      if (pasted && keys < 5) s -= 20;                           /* everything pasted, nothing typed */
      if (synthetic) s = Math.min(s, 20);                        /* synthetic events: low ceiling */
      if (M(trap, { value: null })) s = 0;                       /* touched the honeypot: bot */
      return Math.max(0, Math.min(100, Math.round(s)));
    };
    const signals = () => ({ passive: passive(), secs: Math.round((performance.now() - t0) / 1000),
      keys, moves, pasted, trap: !!M(trap, { value: null }), synthetic });

    /* ───── state: atoms; the DOM follows, nobody syncs by hand ───── */
    const open = atom(false), grab = atom(false), result = atom(null);  /* null | 'ok' | 'locked' */
    /* ONE classes binding: re-binding the same key releases the previous subscription
     * (the pack's re-binding rule) — so the whole command derives from the three atoms */
    M(host, { classes: computed(() => {
      const add = [], remove = [];
      (open.get() ? add : remove).push('nb-open');
      (grab.get() ? add : remove).push('nb-grab');
      for (const r of ['ok', 'locked']) (result.get() === r ? add : remove).push('nb-' + r);
      return { add, remove };
    }, [open, grab, result]) });

    let passed = false, tries = 0, attempt = 0;
    const S = [];                                    /* gesture samples {t,x,y,i,k?,tr} */
    const emit = (pass, score, mode, f) => M.d(M.e('notbot', { pass, score, mode, features: f,
      payload: btoa(JSON.stringify({ v: 2, f, s: S.slice(-400) })) }), host);
    const approve = (score, mode, f) => {
      passed = true; result.set('ok');
      M(['button', host], { text: '✓', attr: { disabled: '', 'aria-label': cfg.ok || 'Verified' } });
      emit(true, score, mode, f);
      M(form).requestSubmit ? M(form).requestSubmit() : form.submit();  /* release the form's own submit */
    };

    /* form signals and the submit decision: one µ phrase over the form */
    M(form, { on: [
      { e: 'keydown', fn: e => {
          if (dead || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target === trap) return;
          keys++; if (!e.isTrusted) synthetic++;
          const n = performance.now(); if (lastKey) cadence.push(Math.round(n - lastKey)); lastKey = n; } },
      { e: 'paste', fn: () => { if (!dead) pasted++; } },
      { e: 'submit', fn: e => {
          if (dead || passed) return;                /* approved: the submit goes through */
          e.preventDefault();
          const p = passive();
          if (p >= THRESHOLD) approve(p, 'silent', { mode: 'silent', ...signals() });
          else openSlider(); } },
    ] });

    /* ───── the slider: one step, with the gesture signature ───── */
    const openSlider = () => {
      if (open.get()) { M(['button', host]).focus(); return; }
      open.set(true);
      /* the span is the target check: grey at the far end; the piece arrives and relieves it */
      M(host, { html: '<span>✓</span><button type="button" role="slider" aria-valuemin="0" ' +
        'aria-valuemax="100" aria-valuenow="0" aria-label="' +
        (cfg.label || 'Verification: slide the piece to the end to send') + '">→</button>' });
      const th = M(['button', host]);                /* scoped selection: ['sel', container] */
      const prog = atom(0);                          /* 0..1 — the DOM tracks it by itself */
      const max = () => Math.max(1, host.clientWidth - 48);
      let on = false, x0 = 0, p0 = 0;
      const sample = (e, k) => S.push({ t: Math.round(performance.now()),
        x: Math.round(e.clientX ?? prog.get() * max()), y: Math.round(e.clientY ?? 0), i: attempt, k,
        tr: e.isTrusted !== false });

      M(th, {
        css: computed(() => ({ left: prog.get() * max() + 'px' }), [prog]),
        attr: computed(() => ({ 'aria-valuenow': Math.round(prog.get() * 100) }), [prog]),
        on: [
          { e: 'pointerdown', fn: e => { if (dead || passed) return; on = true;
              x0 = e.clientX; p0 = prog.get(); grab.set(true);
              try { th.setPointerCapture(e.pointerId); } catch (_) {}  /* synthetic pointers can't — and that signs */
              sample(e); e.preventDefault(); } },
          { e: 'pointermove', fn: e => { if (!on || passed) return;
              prog.set(Math.max(0, Math.min(1, p0 + (e.clientX - x0) / max()))); sample(e); } },
          { e: ['pointerup', 'pointercancel'], fn: () => { if (!on) return; on = false; grab.set(false);
              prog.get() >= .94 ? (prog.set(1), judge()) : snapBack(); } },
          { e: 'keydown', fn: e => { if (dead || passed) return;
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault();
                prog.set(Math.max(0, Math.min(1, prog.get() + (e.key === 'ArrowRight' ? .08 : -.08))));
                sample(e, 1); if (prog.get() >= 1) judge(); } } },
        ],
      });                                            /* dressing + aria + listeners: one phrase */
      /* --nb-fill is a custom property: css:{} can't write it — setProperty through an effect (the pack's cure) */
      effect(() => { M(host).style.setProperty('--nb-fill', prog.get() * max() + 48 + 'px'); }, [prog]);
      th.focus();                                    /* native method through µ's return */

      const snapBack = () => { M(host, { classes: { add: 'nb-return' } }); prog.set(0); attempt++;
        setTimeout(() => M(host, { classes: { remove: 'nb-return' } }), 300); };
      const gesture = () => {
        const ss = S.filter(s => s.i === attempt && !s.k), tk = S.filter(s => s.i === attempt && s.k);
        const d = []; for (let j = 1; j < ss.length; j++) d.push(Math.abs(ss[j].x - ss[j - 1].x));
        const m = d.reduce((a, c) => a + c, 0) / (d.length || 1);
        const cv = d.length > 3 && m ? variance(d) / (m * m) : 0;    /* step-size CV: clock-immune */
        let rev = 0; for (let j = 2; j < ss.length; j++)
          if (Math.sign(ss[j].x - ss[j - 1].x) * Math.sign(ss[j - 1].x - ss[j - 2].x) < 0) rev++;
        const jit = variance(ss.map(s => s.y));
        let g = 0;
        if (tk.length > 3) { g = 40; if (variance(tk.map((s, j, a) => j ? s.t - a[j - 1].t : 0)) > 400) g += 30; }
        else { if (cv > .4) g += 30; else if (cv > .2) g += 15;
               if (jit > 1.2) g += 20; if (rev >= 1) g += 15; if (ss.length > 25) g += 10;
               if (ss.length < 6) g = Math.min(g, 5); }              /* teleport guard */
        if (ss.concat(tk).some(s => !s.tr)) g = Math.min(g, 5);      /* synthetic events */
        return { score: g, cv: +cv.toFixed(3), reversals: rev, jitterY: +jit.toFixed(2),
                 samples: ss.length, keys: tk.length };
      };
      const judge = () => {
        const g = gesture(), p = passive();
        const score = Math.min(100, g.score + Math.round(p * .25));  /* the gesture rules; passive assists */
        const f = { mode: 'slider', attempt: attempt + 1, score, gesture: g, ...signals() };
        if (score >= Math.min(THRESHOLD, 60)) return approve(score, 'slider', f);
        tries++; snapBack();
        if (tries >= 3) result.set('locked');                        /* no scores in the face: offer another path */
        emit(false, score, 'slider', f);
      };
    };

    return () => { dead = true; M(host).remove(); M(trap).remove(); };  /* cleanup for re-binding */
  };

  /* family Rule-5 registration: loading IS the installation; composes with prior extensions */
  const register = core => {
    if (typeof core !== 'function') {
      console.warn('[µNotBot] mode.js core not found — extension not installed.'); return false;
    }
    const prev = core._ext;
    core._ext = _el => {
      const base = typeof prev === 'function' ? prev(_el) : {};
      base.notbot = cfg => {
        const form = NodeList.prototype.isPrototypeOf(_el) || Array.isArray(_el) ? _el[0] : _el;
        if (!form) return;
        const rec = _regs.get(form) || {};
        rec.notbot?.();                              /* re-bind on the same form: release the previous one */
        rec.notbot = mountNotbot(form, cfg || {});
        _regs.set(form, rec);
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
    M = window.µ; AT = window.µatom;                 /* capture OURS, verified by fingerprint */
    if (foreignM) window.µ = foreignM;                /* the page's own µ goes back untouched */
    if (foreignA) window.µatom = foreignA;
    window.µdom = M;                                  /* stable alias, collision or not */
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
  };
  if (!missing.length) boot();
  else {
    /* bootstrap moment: µ cannot load itself — platform loader, sequential to keep the order */
    const step = i => {
      if (i >= missing.length) return boot();
      const s = document.createElement('script');
      s.src = CDN + missing[i];
      s.onload = () => step(i + 1);
      s.onerror = () => console.warn('[µNotBot] could not load ' + CDN + missing[i] + ' — tool not installed.');
      document.head.appendChild(s);
    };
    step(0);
  }
})();
