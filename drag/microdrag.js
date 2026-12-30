/*! MicroDrag — the Mode drag & drop · MicroTools / mode.js family · MIT
 * Docs & install: README.md · (c) 2026 Microdom · https://microdom.dev */
(() => {
  'use strict';
  let M;                                           /* our verified µ (collision-safe) */
  const wired = new WeakSet();                     /* one machine per scope, ever */

  /* ── the machine. Reads the scene; reports at release. One code path for
     mouse, pen and finger (Pointer Events + capture on the SCOPE).
     Two modes, one gesture: TARGETS (cfg.drop: place/move/swap between named
     slots) and SORT (cfg.sort: reorder within lists, optionally nesting). ── */
  /* subfamilies — modifier tokens on the µ-drag attribute (the published
     three-layer grammar: structure is the bare attribute, modifier tokens
     mutate behavior, and the consumer's own semantic attribute names the
     instance). A preset is functional, not dress; the phrase always wins. */
  const FAM = {
    menu:   { sort: 'ul', nest: { depth: 2, block: '[no-nest]' } },  /* vertical, sortable, nestable */
    list:   { sort: 'ul' },                                          /* flat ordering, no nesting */
    board:  { sort: 'ul', nest: { depth: 2, block: '[no-nest]' } },  /* columns of tasks — lists sort
                                                                        within AND across; kanban-like */
    blocks: { drop: '[µ-slot]' },                                    /* declarative slots */
  };
  const mkDrag = (root, cfg) => {
    if (!root) return;
    if (wired.has(root)) { console.warn('[MicroDrag] scope already wired — skipped.'); return; }
    const toks = (root.getAttribute('µ-drag') || '').trim().split(/\s+/).filter(Boolean);
    cfg = Object.assign({}, ...toks.map(t => FAM[t]).filter(Boolean), cfg || {});
    if (!cfg.drop && !cfg.sort) throw new Error('MicroDrag: cfg.drop (targets) or cfg.sort (lists) is a required seam — by phrase or by a µ-drag subfamily token');
    wired.add(root);
    const GRAB = '[draggable="true"]', ANY = '[draggable]', TH = cfg.threshold ?? 4;
    const LIFT = cfg.liftOnPress ?? false;         /* false (default, owner's A/B) · 'touch' · true */
    const wants = (k, e) => k === true || (k === 'touch' && e.pointerType !== 'mouse');
    const SORT = cfg.sort || null;                 /* list selector → sorting mode */
    const NEST = SORT ? cfg.nest : null;           /* { depth, block, make } — nesting is sort-only */
    const PROJECT = cfg.project !== false;         /* live projection: a preview clone opens the gap
                                                      where the piece WOULD land (off: indicator lines) */
    let g = null;                                  /* the live gesture — mechanics, not state */

    const holder = el => el.parentElement?.closest(cfg.drop) || null;        /* targets: null = the pool */
    const listOf = el => el.parentElement?.closest(SORT) || null;
    const depth = list => { let d = 0, p = list;   /* how deep a list sits, in lists */
      while (p && root.contains(p)) { d++; p = p.parentElement?.closest(SORT); } return d; };

    /* targets mode: which slot is under the pointer (the ghost is pointer-events:none → transparent) */
    const targetAt = (x, y) => {
      const t = document.elementFromPoint(x, y)?.closest(cfg.drop);
      return t && root.contains(t) ? { el: t, zone: null } : null;
    };
    /* sort mode: which item, and WHERE on it — before / after by the flow axis,
       inside (nesting) on the middle band when cfg.nest allows it */
    const sortAt = (x, y) => {
      if (g.pre && g.pre.parentElement) {          /* over the projection itself: a stable zone —
        the gap is already answering the hand; re-hitting through it would oscillate */
        const p = g.pre.getBoundingClientRect();
        if (x >= p.left && x <= p.right && y >= p.top && y <= p.bottom) return KEEP;
      }
      const under = document.elementFromPoint(x, y);
      if (!under) return null;
      const item = under.closest(ANY);
      if (!item || item === g.grab || g.grab.contains(item) || !root.contains(item) || !listOf(item)) {
        const list = under.closest(SORT);          /* an empty list is a drop zone of its own */
        return list && root.contains(list) && !M([':scope > ' + ANY, list]) && !g.grab.contains(list)
          ? { el: list, zone: 'empty' } : null;
      }
      const r = item.getBoundingClientRect();
      /* zones measure the item's OWN ROW, never its subtree: a parent that grows
         (the projection just entered its sublist) keeps the same row, so the
         decision under a still pointer cannot alternate (second real
         integration, Kuber 3). Below the row still reads 'after'. */
      const sub = M([':scope > ' + SORT, item]);
      const rowH = sub ? Math.max(sub.getBoundingClientRect().top - r.top, 8) : r.height;
      const sib = [item.previousElementSibling, item.nextElementSibling]
        .find(n => n && !n.classList.contains('ghost') && !n.classList.contains('lifted')) || null;
      const horiz = !!sib && Math.abs(sib.getBoundingClientRect().top - r.top) < rowH / 2;
      const pos = horiz ? (x - r.left) / r.width : (y - r.top) / rowH;
      /* a piece that carries levels may not land where the result would break
         the cap — before and after included, not only the nest band */
      if (NEST && NEST.depth && g.carry && depth(listOf(item)) + g.carry > NEST.depth) return null;
      let zone = pos < .5 ? 'before' : 'after';
      if (NEST && pos > .33 && pos < .67) {        /* the middle band asks to nest */
        const ok = !(NEST.block && (item.matches(NEST.block) || item.closest(NEST.block))) &&
                   !(NEST.depth && depth(listOf(item)) + 1 + g.carry > NEST.depth);
        if (ok) zone = 'inside';                   /* vetoed: the band degrades to before/after */
      }
      return { el: item, zone, horiz };
    };

    const KEEP = {};                               /* sentinel: the current projection stands */
    const mark = hit => {
      if (hit === KEEP) return;
      if (hit && cfg.canDrop && !cfg.canDrop(hit.el, g.grab, g.from)) hit = null;
      if (g.over && (!hit || g.over !== hit.el || g.zone !== hit.zone))
        M(g.over, { classes: { remove: ['over', 'before', 'after', 'inside', 'x'] } });
      g.over = hit ? hit.el : null; g.zone = hit ? hit.zone : null;
      if (PROJECT) return cast(hit);               /* live projection (default) */
      if (!hit) return;                            /* fallback (project:false): indicator classes */
      const cls = SORT ? [hit.zone === 'empty' ? 'inside' : hit.zone] : ['over'];
      if (hit.horiz) cls.push('x');                /* horizontal flow: the indicator turns sideways */
      M(hit.el, { classes: { add: cls } });
    };
    /* place the preview clone where the piece WOULD land — the gap opens by normal
       flow, nothing else is touched. No-op when it is already there (anti-jitter,
       same cure as the playground's sortable indicator). */
    const cast = hit => {
      if (!g.pre) return;
      if (!hit) { if (!SORT) unseat(); return; }   /* sort keeps the last gap; targets clear it */
      if (hit.el === g.pre || g.pre.contains(hit.el)) return;
      M(g.pre, { classes: { remove: 'in' } });
      if (!SORT) {                                 /* targets: project INTO an empty slot only */
        if (M([ANY, hit.el])) { unseat(); return; }  /* occupied → swap stays un-projected (.over marks it) */
        if (g.pre.parentElement !== hit.el) M(hit.el, { insert: g.pre });
        g.inItem = null; return;
      }
      if (hit.zone === 'empty') { if (g.pre.parentElement !== hit.el) M(hit.el, { insert: g.pre }); g.inItem = null; }
      else if (hit.zone === 'inside') {
        const sub = M([':scope > ' + SORT, hit.el]);
        if (sub) { if (g.pre.parentElement !== sub) M(sub, { insert: g.pre }); g.inItem = null; }
        else {                                     /* no sublist yet: project INTENT — indented, after the item;
                                                      the real sublist is built only at release */
          if (g.pre.previousElementSibling !== hit.el || !g.inItem) hit.el.after(g.pre);
          M(g.pre, { classes: { add: 'in' } });
          g.inItem = hit.el;
        }
      }
      else {                                       /* before / after */
        g.inItem = null;
        if (hit.zone === 'before') { if (hit.el.previousElementSibling !== g.pre) hit.el.before(g.pre); }
        else { if (hit.el.nextElementSibling !== g.pre) hit.el.after(g.pre); }
      }
    };

    const lift = () => {                           /* the press is a drag now: the ghost appears */
      const r = g.grab.getBoundingClientRect();
      g.ox = r.left; g.oy = r.top; g.live = true;
      if (NEST) {                                  /* the piece's own list-height travels with it:
                                                      nest.depth vetoes the RESULT, not just the target */
        g.carry = 0;
        for (const l of g.grab.querySelectorAll(SORT)) {
          if (!M([':scope > ' + ANY, l])) continue;      /* an empty list is scaffolding, not a level */
          let d = 1, p = l.parentElement?.closest(SORT);
          while (p && g.grab.contains(p)) { d++; p = p.parentElement?.closest(SORT); }
          if (d > g.carry) g.carry = d;
        }
      }
      g.ghost = g.grab.cloneNode(true);
      g.ghost.removeAttribute('draggable');        /* the ghost is transport, never a sibling that counts
                                                      (scope-as-list: it must not read as a list item) */
      M(g.ghost, { classes: { add: 'ghost' }, css: { width: r.width + 'px', height: r.height + 'px' } });
      root.appendChild(g.ghost);
      if (PROJECT) {                               /* the projection: a muted clone of the piece itself */
        g.pre = g.grab.cloneNode(true);
        g.pre.removeAttribute('draggable');        /* never a grab, never a hit (pointer-events off in CSS) */
        M(g.pre, { classes: { add: 'preview', remove: 'dragging' } });
        if (SORT) {                                /* sort: the gap IS the piece's place — original folds away */
          g.grab.before(g.pre);
          M(g.grab, { classes: { add: 'lifted' } });
        }
      }
      M(g.grab, { classes: { add: 'dragging' } });
      cfg.start?.(g.grab, g.from);
    };
    const unseat = () => { if (g.pre) { g.pre.remove(); g.inItem = null; } };
    /* the individual property: composes BEFORE the consumer's scale */
    const track = () => M(g.ghost, { css: { translate: (g.ox + g.dx) + 'px ' + (g.oy + g.dy) + 'px' } });

    const settle = drop => {                       /* ONE decision, at release */
      if (!g) return;
      try { root.releasePointerCapture(g.id); } catch (_) {}
      if (g.live) {
        const { grab, from, over, zone } = g;
        g.ghost.remove();
        M(grab, { classes: { remove: 'dragging' } });
        if (over) M(over, { classes: { remove: ['over', 'before', 'after', 'inside', 'x'] } });
        if (SORT && PROJECT && g.pre) {            /* projected sort: the preview's place IS the decision */
          if (drop && g.pre.parentElement) {
            if (g.inItem) {                        /* projected intent to nest: build the sublist now */
              const item = g.inItem;
              let list = M([':scope > ' + SORT, item]);
              if (!list) {
                list = NEST && NEST.make ? NEST.make(item)
                     : /^[a-z]+$/i.test(SORT) ? M('<' + SORT + '></' + SORT + '>') : null;
                if (list && !root.contains(list)) M(item, { insert: list });
              }
              g.pre.remove();
              if (list) M(list, { insert: grab });
            } else g.pre.replaceWith(grab);        /* exactly where you saw it */
            M(grab, { classes: { remove: 'lifted' } });
            cfg.end?.(grab, over);
          } else {                                 /* no drop: everything back as it was */
            g.pre.remove();
            M(grab, { classes: { remove: 'lifted' } });
            cfg.end?.(grab, null);
          }
        }
        else if (drop && over && SORT) {           /* un-projected sort (project:false) */
          if (zone === 'inside') {
            let list = M([':scope > ' + SORT, over]);
            if (!list) {                           /* no sublist yet: the consumer makes it, or a bare
                                                      tag when the selector IS a bare tag */
              list = NEST && NEST.make ? NEST.make(over)
                   : /^[a-z]+$/i.test(SORT) ? M('<' + SORT + '></' + SORT + '>') : null;
              if (list && !root.contains(list)) M(over, { insert: list });
            }
            if (list) M(list, { insert: grab });
          }
          else if (zone === 'empty') M(over, { insert: grab });
          else if (zone === 'before') over.before(grab);
          else if (zone === 'after') over.after(grab);
          cfg.end?.(grab, over);
        } else if (drop && over && over !== from) { /* targets: place / move / swap */
          unseat();
          const other = M([ANY, over]);            /* the occupant, if any — a scoped µ read */
          if (!from)      cfg.place ? cfg.place(over, grab) : (other ? other.replaceWith(grab.cloneNode(true)) : over.append(grab.cloneNode(true)));   /* place REPLACES an occupant */
          else if (!other) cfg.move ? cfg.move(from, over, grab) : over.append(grab);
          else            cfg.swap ? cfg.swap(from, over, grab, other) : (from.append(other), over.append(grab));
          cfg.end?.(grab, over);
        } else { unseat(); M(grab, { classes: { remove: 'lifted' } }); cfg.end?.(grab, null); }
      }
      g = null;
    };

    M(root, { on: [
      { e: 'dragstart', fn: e => e.preventDefault() },   /* the native DnD engine is dismissed (no finger story) */
      { e: 'pointerdown', fn: e => {
        if (g || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const grab = e.target.closest(GRAB);
        if (!grab || !root.contains(grab)) return;
        if (cfg.handle && !e.target.closest(cfg.handle)) return;   /* grip only by the handle:
          buttons inside the draggable keep their clicks (first real integration, Kuber 3) */
        g = { id: e.pointerId, grab, from: SORT ? listOf(grab) : holder(grab),
              x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, live: false, over: null, zone: null, pre: null, inItem: null, out: false, carry: 0 };
        root.setPointerCapture(e.pointerId);       /* capture on the SCOPE: the piece may be re-rendered at drop */
        e.preventDefault();
        if (wants(LIFT, e)) { lift(); track(); }   /* opt-in: ghost on the press (the owner's finger preferred the threshold) */
      } },
      { e: 'pointermove', fn: e => {
        if (!g || e.pointerId !== g.id) return;
        g.dx = e.clientX - g.x0; g.dy = e.clientY - g.y0;   /* the real position, nothing predicted (prediction was tried and rejected by hand) */
        if (!g.live) { if (Math.hypot(g.dx, g.dy) < TH) return; lift(); }
        track();                                   /* smooth stream: follow the hand to the pixel */
        const rr = root.getBoundingClientRect(), MG = 24;   /* the gesture lives in the scope's area */
        const out = e.clientX < rr.left - MG || e.clientX > rr.right + MG ||
                    e.clientY < rr.top - MG || e.clientY > rr.bottom + MG;
        if (out !== !!g.out) { g.out = out; M(g.ghost, { classes: { [out ? 'add' : 'remove']: 'out' } }); }
        if (out) {                                 /* outside: the projection goes home — release here cancels */
          mark(null);
          if (g.pre) { if (SORT) { g.grab.before(g.pre); g.inItem = null; } else unseat(); }
          return;
        }
        mark((SORT ? sortAt : targetAt)(e.clientX, e.clientY));
      } },
      { e: 'pointerup',     fn: e => { if (g && e.pointerId === g.id) settle(true); } },
      { e: 'pointercancel', fn: e => { if (g && e.pointerId === g.id) settle(false); } },
    ] });
    return { cancel: () => settle(false) };
  };

  /* family Rule-5 registration: the drag: key — drop/sort are required seams,
     so there is NO attribute auto-mount: the consumer always phrases the wiring */
  const register = core => {
    if (typeof core !== 'function') {
      console.warn('[MicroDrag] mode.js core not found — extension not installed.'); return false;
    }
    const prev = core._ext;
    core._ext = _el => {
      const base = typeof prev === 'function' ? prev(_el) : {};
      base.drag = cfg => {
        const el = NodeList.prototype.isPrototypeOf(_el) || Array.isArray(_el) ? _el[0] : _el;
        if (el) mkDrag(el, cfg);
      };
      return base;
    };
    return true;
  };

  /* fingerprint, not name: our library answers to its doors, not to being called µ */
  const isMode = f => typeof f === 'function' && typeof f.l === 'function' &&
    typeof f.e === 'function' && typeof f.d === 'function';

  /* µboot v1.2 (microtools-boot.md): never touch a global that is not ours; the core is
     µdom, then µ, by fingerprint — again after a load; FLOOR = oldest core, same major */
  const TOOL = '[MicroDrag]', FLOOR = '2.0.1', V = '1.0.1';
  const CDN = (typeof window !== 'undefined' && window.µcdn) ||
    'https://cdn.jsdelivr.net/npm/@microdom/mode@2/dist/';
  const core = () => [window.µdom, window.µ].find(isMode);
  const fits = (v = '2.2.99') => {
    const [a, b, c] = v.split('.'), [x, y, z] = FLOOR.split('.');
    return a == x && (b - y || c - z) >= 0;
  };
  const missing = core() ? [] : ['mode.min.js'];
  const boot = () => {
    const c = core();
    if (!c) return register(c);
    if (!fits(c.version))
      return console.warn(`${TOOL} needs Mode ≥${FLOOR}, found ${c.version || 'pre-2.3'} — tool not installed.`);
    register(M = c);
    window.µdom ??= M;
    const q = window.µq, run = f => { try { f(M); } catch (err) { console.error(err); } };
    if (q && q.µboot) (q.done || []).forEach(run);
    else {
      const done = [];
      window.µq = { µboot: 1, done, push: f => { done.push(f); run(f); } };
      if (Array.isArray(q)) q.forEach(window.µq.push);
    }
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
