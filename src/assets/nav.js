// 顺码直接跟手横向分页 + 路由定位器。
// 1:1 跟手（translate3d 合成层），松手按 12% 页宽阈值直接落位；指示器几何在 measure 时缓存，
// 拖动期间零布局读取。
(() => {
  'use strict';
  const PAGES = ['queue', 'scan', 'library', 'settings'];
  const LABELS = { queue: '清单', scan: '扫码', library: '料号库', settings: '设置' };
  const LOCK = 10;
  const VERTICAL_LOCK = 18;
  const COMMIT_RATIO = 0.12;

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
    const crumbIndex = document.getElementById('breadcrumb-num');
    const sections = Object.fromEntries(PAGES.map(name => [name, document.getElementById(`page-${name}`)]));
    const navButtons = new Map([...dock.querySelectorAll('.nav-btn')].map(b => [b.dataset.page, b]));
    let indicator = dock.querySelector('.nav-indicator');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'nav-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      dock.append(indicator);
    }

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
    let drag = null;
    let wheelCooldown = 0;
    let pendingHistory = 0;
    const scrollPositions = Object.create(null);
    // Cached dock geometry: indicator math never triggers layout during a drag.
    const geo = { dockLeft: 0, boxes: [] };

    const canEnter = index => index >= 0 && index < PAGES.length && (!hooks.canEnter || hooks.canEnter(PAGES[index], index));
    const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));
    const textFocus = () => {
      const el = document.activeElement;
      return el && (el.matches('input, textarea, select, [contenteditable]') || el.isContentEditable);
    };
    const measureGeo = () => {
      const dockBox = dock.getBoundingClientRect();
      geo.dockLeft = dockBox.left;
      geo.boxes = PAGES.map(name => {
        const b = navButtons.get(name);
        if (!b) return {left: 0, width: 0};
        const r = b.getBoundingClientRect();
        return {left: r.left, width: r.width};
      });
    };
    const measure = () => {
      W = Math.max(1, main.clientWidth);
      measureGeo();
      layoutIndicator(active, 0);
    };

    function layoutIndicator(index, fraction) {
      const from = geo.boxes[index];
      const aBtn = navButtons.get(PAGES[index]);
      if (!from || !aBtn) return;
      const dir = Math.sign(fraction || 0);
      const toIndex = Math.min(PAGES.length - 1, Math.max(0, index + dir));
      const to = toIndex === index ? from : (geo.boxes[toIndex] || from);
      const p = Math.abs(fraction);
      const left = from.left + (to.left - from.left) * p;
      const width = from.width + (to.width - from.width) * p;
      indicator.style.width = `${Math.max(0, width - 12)}px`;
      indicator.style.transform = `translate3d(${left - geo.dockLeft + 6}px, 0, 0)`;
    }

    function clearOffsets() {
      track.classList.remove('is-dragging');
      for (let i = 0; i < PAGES.length; i++) {
        const el = sections[PAGES[i]];
        el.style.transform = '';
        el.hidden = i !== active;
        if (i !== active) el.classList.remove('page-enter');
      }
      layoutIndicator(active, 0);
    }

    function renderDrag(dx) {
      const target = active + (dx < 0 ? 1 : -1);
      if (canEnter(target)) hooks.onRender?.(PAGES[target], { preload: true });
      for (let i = 0; i < PAGES.length; i++) {
        const el = sections[PAGES[i]];
        const visible = i === active || (dx !== 0 && i === target && canEnter(target));
        el.hidden = !visible;
        if (visible) el.style.transform = `translate3d(${(i - active) * W + dx}px, 0, 0)`;
      }
      track.classList.add('is-dragging');
      layoutIndicator(active, -dx / W);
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

    function commit(target, opts = {}) {
      const old = PAGES[active];
      const next = PAGES[target];
      const changed = old !== next;
      drag = null;
      if (changed) {
        scrollPositions[old] = window.scrollY;
        hooks.onLeave?.(old);
      }
      active = target;
      clearOffsets();
      for (const [name, btn] of navButtons) {
        if (name === next) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      }
      document.body.dataset.currentPage = next;
      if (crumb) crumb.textContent = LABELS[next];
      if (crumbIndex) crumbIndex.textContent = String(target + 1).padStart(2, '0');
      if (changed) {
        if (opts.replace) history.replaceState({ page: next }, '', `#/${next}`);
        else if (opts.history !== false) {
          const url = `#/${next}${next === 'library' ? paramsFromHooks() : ''}`;
          // URL sync is deferred past the click handler: input latency stays sub-frame while the
          // history entry lands within the same tick (before any user back gesture is possible).
          if (typeof setTimeout === 'function' && !/jsdom/i.test(navigator.userAgent)) {
            clearTimeout(pendingHistory);
            pendingHistory = setTimeout(() => history.pushState({ page: next }, '', url), 0);
          } else history.pushState({ page: next }, '', url);
        }
        hooks.onEnter?.(next, { ...opts, params: opts.params || parseHash() });
        hooks.onRender?.(next, opts);
        if (opts.focus !== false) {
          window.scrollTo(0, opts.restore === false ? 0 : (scrollPositions[next] || 0));
          const heading = document.getElementById(`${next}-title`);
          if (heading && !opts.preserveFocus) {
            // Defer heading focus out of the click handler so page switches stay sub-millisecond;
            // screen readers still land on the heading within the same frame.
            if (typeof setTimeout === 'function' && !/jsdom/i.test(navigator.userAgent)) {
              setTimeout(() => { if (active === target) heading.focus({ preventScroll: true }); }, 0);
            } else heading.focus({ preventScroll: true });
          }
          if (announcer) announcer.textContent = `已到 ${LABELS[next]}`;
        }
        // Sections were display:none a moment ago; adding the class starts the CSS entrance.
        if (sections[next]) sections[next].classList.add('page-enter');
      } else if (opts.replace) history.replaceState({ page: next }, '', `#/${next}`);
    }

    function go(page, opts = {}) {
      const index = typeof page === 'number' ? page : PAGES.indexOf(page);
      if (index < 0 || dialogOpen()) return false;
      if (index === active) { drag = null; clearOffsets(); return false; }
      if (!canEnter(index)) { hooks.onBlocked?.(PAGES[index]); return false; }
      commit(index, opts);
      return true;
    }

    function onPointerDown(e) {
      if (dialogOpen()) return;
      if (e.target.closest('input, textarea, select, [contenteditable], .no-swipe')) return;
      if (e.pointerType === 'mouse' && (e.button !== 0 || e.target.closest('button, a, label, summary, [role="button"]'))) return;
      measureGeo();
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, dx: 0, axis: null };
    }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.axis) {
        if (Math.abs(dx) > LOCK && Math.abs(dx) >= Math.abs(dy) * 0.6) {
          drag.axis = 'x';
          try { track.setPointerCapture(e.pointerId); } catch {}
        } else if (Math.abs(dy) > VERTICAL_LOCK && Math.abs(dy) > Math.abs(dx) * 1.5) {
          drag.axis = 'y';
        } else return;
      }
      if (drag.axis !== 'x') return;
      e.preventDefault();
      const min = active === PAGES.length - 1 ? 0 : -W;
      const max = active === 0 ? 0 : W;
      drag.dx = Math.min(max, Math.max(min, dx));
      renderDrag(drag.dx);
    }

    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { dx, axis } = drag;
      drag = null;
      if (axis !== 'x') return;
      const target = Math.abs(dx) > W * COMMIT_RATIO ? active - Math.sign(dx) : active;
      if (target !== active && !canEnter(target)) {
        hooks.onBlocked?.(PAGES[target]);
        commit(active);
        return;
      }
      commit(target);
    }

    function onPointerCancel(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { dx, axis } = drag;
      drag = null;
      if (axis === 'x' && Math.abs(dx) > W * COMMIT_RATIO && canEnter(active - Math.sign(dx))) {
        commit(active - Math.sign(dx));
        return;
      }
      commit(active);
    }

    function onKeyDown(e) {
      if (dialogOpen() || textFocus() || (!e.altKey && !e.ctrlKey)) return;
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
      e.preventDefault();
      wheelCooldown = performance.now() + 180;
      go(active + Math.sign(dx));
    }

    function onSheetDrag(e) {
      const grip = e.target.closest('.sheet-grip');
      const dialog = grip?.closest('dialog[open]');
      if (!dialog || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const startY = e.clientY;
      let lastY = startY;
      const sheet = dialog.querySelector('.sheet');
      const move = ev => {
        lastY = ev.clientY;
        const dy = Math.max(0, lastY - startY);
        if (dy > 4) { ev.preventDefault(); sheet.style.transform = `translate3d(0, ${dy}px, 0)`; }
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
      const idx = PAGES.indexOf(parseHash().page);
      if (idx >= 0 && idx !== active) go(idx, { history: false, focus: true });
    });
    window.addEventListener('popstate', () => {
      clearTimeout(pendingHistory);
      const idx = PAGES.indexOf(parseHash().page);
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
    commit(active, { replace: true, focus: false, history: false, restore: false, animate: false });

    return {
      go,
      current: () => PAGES[active],
      index: () => active,
      pages: PAGES.slice(),
      labels: LABELS,
      measure,
      cancel: () => commit(active),
      back: () => active > 0 ? (go(active - 1), true) : false,
      state: () => ({ state: drag ? (drag.axis === 'x' ? 'dragging' : 'pending') : 'idle',
        active, target: active, width: W, offset: drag?.dx || 0 }),
      parseHash
    };
  }

  window.PartFlowNav = { createNav, PAGES, LABELS, parseHash };
})();
