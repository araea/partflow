// Page-level horizontal gesture navigation + navigation locator.
// Thresholds, state machine and conflict matrix: docs/gestures.md.
(() => {
  'use strict';
  const T = window.PartFlowTokens;
  const G = T.gesture;
  const PAGES = ['queue', 'scan', 'library', 'settings'];
  const LABELS = { queue: '清单', scan: '扫码', library: '料号库', settings: '设置' };
  const QUERY_KEYS = ['q', 'scope'];

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [head, query = ''] = raw.split('?');
    const [page, cursor] = head.split('/');
    const params = new URLSearchParams(query);
    return {
      page: PAGES.includes(page) ? page : 'queue',
      cursor: /^\d+$/.test(cursor || '') ? Number(cursor) : null,
      q: params.get('q') || '',
      scope: params.get('scope') || ''
    };
  }

  function createNav(hooks = {}) {
    const main = document.getElementById('main');
    const dock = document.getElementById('dock');
    const announcer = document.getElementById('nav-announcer');
    const crumb = document.getElementById('breadcrumb-current');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const isJsdom = /jsdom/i.test(navigator.userAgent);
    const sections = Object.fromEntries(PAGES.map(name => [name, document.getElementById(`page-${name}`)]));
    const navButtons = new Map([...dock.querySelectorAll('.nav-btn')].map(b => [b.dataset.page, b]));
    const indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    dock.append(indicator);

    let track = document.getElementById('pager-track');
    if (!track) {
      track = document.createElement('div');
      track.id = 'pager-track';
      track.className = 'pager-track';
      main.insertBefore(track, sections.queue);
      for (const name of PAGES) {
        sections[name].dataset.page = name;
        track.append(sections[name]);
      }
    }

    let W = 0;
    let active = 0;
    let state = 'idle'; // idle | pending | dragging | scrolling | settling | disabled
    let pointerId = null;
    let startX = 0, startY = 0, base = 0, intent = 0, settleTarget = 0;
    let samples = [], raf = 0, prevFrame = 0, settleV = 0, settleOffset = 0, pendingSettle = null;
    let wheelCooldown = 0, sheetDrag = null;
    const scrollPositions = Object.create(null);

    const measure = () => {
      W = Math.max(1, main.clientWidth);
      layoutIndicator(active, 0);
    };
    const canEnter = index => index >= 0 && index < PAGES.length && (!hooks.canEnter || hooks.canEnter(PAGES[index], index));
    const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));
    const textFocus = () => {
      const el = document.activeElement;
      return el && (el.matches('input, textarea, select, [contenteditable]') || el.isContentEditable);
    };
    const currentVisualOffset = () => {
      if (!raf) return 0;
      return (settleTarget - active) * W + settleOffset;
    };
    const bound = delta => {
      const min = -active * W, max = (PAGES.length - 1 - active) * W;
      if (delta < min) return min - Math.min(G.edgeBounceMax, (min - delta) * 0.28);
      if (delta > max) return max + Math.min(G.edgeBounceMax, (delta - max) * 0.28);
      return delta;
    };

    function layoutIndicator(index, fraction) {
      const from = navButtons.get(PAGES[index]);
      const to = navButtons.get(PAGES[Math.min(PAGES.length - 1, Math.max(0, index + Math.sign(fraction || 0)))]);
      if (!from) return;
      const dockBox = dock.getBoundingClientRect();
      const a = from.getBoundingClientRect();
      const t = to && to !== from ? to.getBoundingClientRect() : a;
      const p = Math.abs(fraction);
      const x = (a.left + (t.left - a.left) * p) - dockBox.left;
      const w = a.width + (t.width - a.width) * p;
      indicator.style.width = `${w - 12}px`;
      indicator.style.transform = `translate3d(${x + 6}px, 0, 0)`;
    }

    function applyOffset(delta) {
      const startIdx = Math.max(0, Math.min(PAGES.length - 1, active - Math.ceil(Math.max(0, delta) / Math.max(1, W))));
      const endIdx = Math.min(PAGES.length - 1, active + Math.ceil(Math.max(0, -delta) / Math.max(1, W)));
      for (let i = 0; i < PAGES.length; i++) {
        const el = sections[PAGES[i]];
        const visible = i >= Math.max(0, startIdx - 1) && i <= Math.min(PAGES.length - 1, endIdx + 1);
        el.hidden = !visible;
        el.classList.toggle('is-pager-active', i === active);
        if (visible) el.style.transform = `translate3d(${(i - active) * W + delta}px, 0, 0)`;
      }
      track.classList.add('is-dragging');
      layoutIndicator(active, -delta / W);
    }

    function clearOffsets() {
      track.classList.remove('is-dragging');
      for (let i = 0; i < PAGES.length; i++) {
        const el = sections[PAGES[i]];
        el.style.transform = '';
        el.hidden = i !== active;
      }
      layoutIndicator(active, 0);
    }

    function stopAnimation() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      settleOffset = 0;
      settleV = 0;
      pendingSettle = null;
    }

    function commit(target, opts = {}) {
      const old = PAGES[active];
      const next = PAGES[target];
      const changed = old !== next;
      stopAnimation();
      if (changed) {
        scrollPositions[old] = window.scrollY;
        hooks.onLeave?.(old);
      }
      active = target;
      state = 'idle';
      clearOffsets();
      for (const [name, btn] of navButtons) {
        if (name === next) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      }
      document.body.dataset.currentPage = next;
      if (crumb) crumb.textContent = LABELS[next];
      if (changed) {
        if (opts.replace) history.replaceState({ page: next }, '', `#/${next}`);
        else if (opts.history === false) { /* hashchange / popstate already owns the URL */ }
        else history.pushState({ page: next }, '', `#/${next}${next === 'library' ? paramsFromHooks() : ''}`);
        hooks.onEnter?.(next, { ...opts, params: opts.params || parseHash() });
        hooks.onRender?.(next, opts);
        if (opts.focus !== false) {
          window.scrollTo(0, opts.restore === false ? 0 : (scrollPositions[next] || 0));
          const heading = document.getElementById(`${next}-title`);
          if (heading && !opts.preserveFocus) heading.focus({ preventScroll: true });
          if (announcer) announcer.textContent = `已到 ${LABELS[next]}`;
        }
      } else if (opts.replace) history.replaceState({ page: next }, '', `#/${next}`);
    }

    function paramsFromHooks() {
      const q = hooks.libraryQuery?.() || '';
      const scope = hooks.libraryScope?.() || '';
      const p = new URLSearchParams();
      if (q) p.set('q', q);
      if (scope) p.set('scope', scope);
      const s = p.toString();
      return s ? `?${s}` : '';
    }

    function settle(target, opts = {}) {
      if (!canEnter(target)) {
        hooks.onBlocked?.(PAGES[target]);
        target = active;
      }
      pendingSettle = null;
      settleTarget = target;
      const from = currentVisualOffset();
      const goal = (target - active) * W;
      if (opts.instant || reduced.matches || isJsdom || Math.abs(goal - from) < 0.5) {
        commit(target, opts);
        return;
      }
      state = 'settling';
      settleOffset = from - goal;
      settleV = 0;
      prevFrame = performance.now();
      const { stiffness, damping, mass } = T.motion.settle;
      const step = now => {
        if (state !== 'settling') return;
        const dt = Math.min(0.016, Math.max(0.001, (now - prevFrame) / 1000));
        prevFrame = now;
        const accel = (-stiffness * settleOffset - damping * settleV) / mass;
        settleV += accel * dt;
        settleOffset += settleV * dt;
        const remaining = goal + settleOffset;
        if (Math.abs(settleOffset) < 0.6 && Math.abs(settleV) < 12) {
          commit(target, opts);
          return;
        }
        applyOffset(remaining);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    function go(page, opts = {}) {
      const index = typeof page === 'number' ? page : PAGES.indexOf(page);
      if (index < 0) return false;
      if (index === active && state === 'idle') return false;
      if (!canEnter(index)) { hooks.onBlocked?.(PAGES[index]); return false; }
      if (dialogOpen()) return false;
      settle(index, opts);
      return true;
    }

    function velocity() {
      const now = performance.now();
      const recent = samples.filter(s => now - s.t <= G.historyWindow);
      if (recent.length < 2) return 0;
      const a = recent[0], b = recent[recent.length - 1];
      return (b.x - a.x) / Math.max(1, b.t - a.t);
    }

    function verticalScrollable(target, dy) {
      let el = target instanceof Element ? target : null;
      while (el && el !== main) {
        if (el.matches('#catalog, .seq-list, #jump-grid, .jump-sheet, .sheet, .date-preview, .qr-text, pre')) {
          const budget = el.scrollHeight - el.clientHeight;
          if (budget > 2) {
            if (dy < 0 && el.scrollTop > 1) return true;
            if (dy > 0 && el.scrollTop < budget - 1) return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    }

    function onPointerDown(e) {
      if (dialogOpen() || textFocus()) return;
      if (e.pointerType === 'mouse' && (e.button !== 0 || e.target.closest('button, a, label, input, textarea, select, summary, [role="button"]'))) return;
      if (e.target.closest('input, textarea, select, [contenteditable], .no-swipe')) return;
      if (state === 'settling') {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        pendingSettle = settleTarget;
      }
      pointerId = e.pointerId;
      startX = e.clientX; startY = e.clientY;
      intent = e.pointerType === 'mouse' ? 24 : G.directionLock;
      samples = [{ x: e.clientX, t: performance.now() }];
      base = currentVisualOffset();
      state = 'pending';
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId || (state !== 'pending' && state !== 'dragging')) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      samples.push({ x: e.clientX, t: performance.now() });
      if (samples.length > 8) samples.shift();
      if (state === 'pending') {
        if (Math.abs(dy) > intent && Math.abs(dy) >= Math.abs(dx) / G.verticalDominance) {
          if (verticalScrollable(e.target, dy)) { state = 'scrolling'; return; }
        }
        if (Math.abs(dx) > intent && Math.abs(dx) > Math.abs(dy) * G.verticalDominance) {
          const target = dx < 0 ? active + 1 : active - 1;
          if (!canEnter(target)) {
            state = 'idle'; pointerId = null;
            if (target >= 0 && target < PAGES.length && Math.abs(dx) > intent * 2) hooks.onBlocked?.(PAGES[target]);
            return;
          }
          state = 'dragging';
          hooks.onRender?.(PAGES[target], { preload: true });
          try { track.setPointerCapture(e.pointerId); } catch {}
        } else return;
      }
      if (state === 'dragging') {
        e.preventDefault();
        applyOffset(bound(base + dx));
      }
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      if (state !== 'dragging') {
        pointerId = null; state = 'idle';
        if (pendingSettle != null && pendingSettle !== active) settle(pendingSettle, { focus: false });
        return;
      }
      pointerId = null;
      const delta = currentVisualOffset();
      const v = velocity();
      const projected = delta + v * G.projection;
      let target = active;
      if (delta <= -W * G.distanceRatio || v <= -G.velocityThreshold || projected <= -W * 0.5) target = active + 1;
      else if (delta >= W * G.distanceRatio || v >= G.velocityThreshold || projected >= W * 0.5) target = active - 1;
      samples = [];
      settle(target, { focus: true });
    }

    function onPointerCancel(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (state === 'dragging') settle(active, { focus: false });
      else if (state === 'pending') {
        state = 'idle';
        if (pendingSettle != null && pendingSettle !== active) settle(pendingSettle, { focus: false });
      }
    }

    function onKeyDown(e) {
      if (dialogOpen() || textFocus() || e.altKey === false && !e.ctrlKey) return;
      const forward = (e.altKey && e.key === 'ArrowRight') || (e.ctrlKey && e.key === 'PageDown');
      const backward = (e.altKey && e.key === 'ArrowLeft') || (e.ctrlKey && e.key === 'PageUp');
      if (!forward && !backward) return;
      e.preventDefault();
      go(active + (forward ? 1 : -1));
    }

    function onWheel(e) {
      if (dialogOpen() || textFocus()) return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (Math.abs(dx) < 18 || performance.now() < wheelCooldown) return;
      if (verticalScrollable(e.target, dx)) return;
      e.preventDefault();
      wheelCooldown = performance.now() + 180;
      go(active + Math.sign(dx));
    }

    function onSheetDrag(e) {
      const grip = e.target.closest('.sheet-grip');
      const dialog = grip?.closest('dialog[open]');
      if (!dialog || e.pointerType === 'mouse' && e.button !== 0) return;
      const startY = e.clientY;
      let lastY = startY;
      const sheet = dialog.querySelector('.sheet');
      const move = ev => {
        lastY = ev.clientY;
        const dy = Math.max(0, lastY - startY);
        if (dy > 4) {
          ev.preventDefault();
          sheet.style.transform = `translate3d(0, ${dy}px, 0)`;
        }
      };
      const end = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        sheet.style.transform = '';
        if (lastY - startY > 90) dialog.close('cancel');
      };
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    }

    const initial = parseHash();
    active = Math.max(0, PAGES.indexOf(initial.page));
    if (!canEnter(active)) active = 0;
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', () => setTimeout(measure, 120));
    window.addEventListener('hashchange', () => {
      const parsed = parseHash();
      const idx = PAGES.indexOf(parsed.page);
      if (idx >= 0 && idx !== active) go(idx, { history: false, focus: true });
    });
    window.addEventListener('popstate', () => {
      const parsed = parseHash();
      const idx = PAGES.indexOf(parsed.page);
      if (idx >= 0) go(idx, { history: false, focus: true });
    });
    track.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('pointerdown', onSheetDrag);
    measure();
    commit(active, { replace: true, focus: false, history: false, restore: false });

    return {
      go,
      current: () => PAGES[active],
      index: () => active,
      pages: PAGES.slice(),
      labels: LABELS,
      measure,
      cancel: () => { stopAnimation(); settle(active, { focus: false, instant: true }); },
      back: () => active > 0 ? (go(active - 1), true) : false,
      state: () => ({ state, active, target: settleTarget, width: W, offset: currentVisualOffset() }),
      parseHash
    };
  }

  window.PartFlowNav = { createNav, PAGES, LABELS, parseHash };
})();
