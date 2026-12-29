(() => {
  'use strict';
  const M = SortQR;
  const $ = id => document.getElementById(id);
  const native = window.PartFlowAndroid;
  const svgNS = 'http://www.w3.org/2000/svg';
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const icon = name => {
    const s = document.createElementNS(svgNS, 'svg');
    s.classList.add('icon'); s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(svgNS, 'use'); u.setAttribute('href', `#i-${name}`); s.append(u);
    return s;
  };
  function button(label, cls, fn, symbol, suffix) {
    const b = make('button', `btn ${cls}`); b.type = 'button';
    if (symbol && !suffix) b.append(icon(symbol));
    b.append(label);
    if (symbol && suffix) b.append(icon(symbol));
    b.addEventListener('click', fn); return b;
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { tell('本机空间不足或存储不可用，改动可能无法续用。'); return false; }
  }
  const SERIALS_KEY = 'partflow-serials';
  function storedSerialBatches() {
    const stored = read(SERIALS_KEY, null);
    return stored && typeof stored.batches === 'object' && !Array.isArray(stored.batches)
      ? M.mergeSerialBatches(stored.batches, {}) : {};
  }
  function persistSerialBatches(batches) {
    return save(SERIALS_KEY, {batches});
  }
  let toastTimer;
  function tell(msg) {
    clearTimeout(toastTimer);
    $('notice').textContent = msg;
    toastTimer = setTimeout(() => { $('notice').textContent = ''; }, 4200);
  }
  const ERROR_KEY = 'partflow-errors';
  function logError(kind, detail) {
    console.error('PartFlow UI', kind, detail);
    const entries = read(ERROR_KEY, []);
    const next = [...(Array.isArray(entries) ? entries : []), { t: new Date().toISOString(), kind, detail: String(detail).slice(0, 300) }].slice(-30);
    try { localStorage.setItem(ERROR_KEY, JSON.stringify(next)); } catch {}
  }
  window.addEventListener('error', event => {
    if (event.message) logError('error', `${event.message} @ ${event.lineno}`);
  });
  window.addEventListener('unhandledrejection', event => {
    logError('rejection', event.reason?.stack || event.reason);
  });
  async function copy(text) {
    if (native) { native.copy(text); return true; }
    try { await navigator.clipboard.writeText(text); return true; }
    catch { return false; }
  }
  async function paste() {
    try { return native ? native.paste() : await navigator.clipboard.readText(); }
    catch { return ''; }
  }
  let wake;
  let wakeRequest = false;
  let db;
  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('partflow-local', 4);
      req.onupgradeneeded = ({oldVersion}) => {
        if (oldVersion === 0) {
          const store = req.result.createObjectStore('catalog', {keyPath: 'code'});
          for (const seed of M.seeds()) store.add(seed);
        } else {
          const store = req.transaction.objectStore('catalog');
          const all = store.getAll();
          all.onsuccess = () => {
            // Fill existing preset rows once; only pre-supplier versions need missing rows added.
            const entries = new Map(all.result.map(e => [e.code, e]));
            const {writes} = M.presetChanges(entries, oldVersion < 2);
            for (const entry of writes) { store.put(entry); entries.set(entry.code, entry); }
            // Version 4 replaces guessed supplier prefixes with part-number placeholders.
            if (oldVersion < 4) for (const entry of entries.values()) {
              if (entry.templateQr !== true || !entry.qrText || !M.catalogCategory(entry.note, ['物产', '乔路铭'])) continue;
              const qrText = M.replacePart(entry.qrText, entry.code, entry.code);
              if (qrText && qrText !== entry.qrText) { entry.qrText = qrText; store.put(entry); }
            }
          };
        }
      };
      req.onblocked = () => reject(new Error('请先关闭其他顺码窗口。'));
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        req.result.onversionchange = () => req.result.close();
        resolve(req.result);
      };
    });
  }
  function tx(mode, apply) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('本机料号库未打开。')); return; }
      const t = db.transaction('catalog', mode);
      let result;
      t.oncomplete = () => resolve(result?.result);
      t.onabort = () => reject(t.error || new Error('保存中断。'));
      try { result = apply(t.objectStore('catalog')); }
      catch (e) { t.abort(); reject(e); }
    });
  }
  let catalog = new Map(), lookup = new Map(), loaded = false, promptText = M.ocrPrompt([]);
  let searchRows = [], searchKey = new Map(), catalogGrouped = new Map(); // Precomputed keys + grouping; never recomputed during filtering.
  const resolvePart = code => M.resolvePart(code, lookup);
  const templateLinks = items => M.templateLinks(items, lookup);
  async function saveTemplateLinks(links) {
    const build = addAliases => {
      const merged = new Map(catalog), writes = [];
      for (const {entry, fullCode, qrText} of links) {
        const aliases = addAliases && !entry.aliases.includes(fullCode) && entry.aliases.length < 8
          ? [...entry.aliases, fullCode] : entry.aliases;
        if (qrText === entry.qrText && aliases === entry.aliases) continue;
        const next = {...entry, qrText, aliases};
        if (entry.templateQr) next.templateQr = true;
        merged.set(entry.code, next); writes.push(next);
      }
      M.index(merged.values());
      return {merged, writes};
    };
    let built;
    try { built = build(true); } catch { built = build(false); }
    if (!built.writes.length) return 0;
    try { await tx('readwrite', s => { for (const entry of built.writes) s.put(entry); }); }
    catch { throw new Error('无法保存自动关联的模板码，请检查本机存储空间。'); }
    setCatalog([...built.merged.values()]);
    return built.writes.length;
  }
  function setCatalog(entries) {
    lookup = M.index(entries); catalog = new Map(entries.map(e => [e.code, e]));
    searchRows = [...catalog.values()].map(entry => {
      const details = M.vendorDetails(entry.code);
      return {
        entry,
        category: M.catalogCategory(entry.note),
        key: M.codeOf([entry.code, ...entry.aliases, entry.note, details?.label, details?.variant].join(' '))
      };
    });
    searchKey = new Map(searchRows.map(row => [row.entry.code, row.key]));
    const byCategory = new Map();
    for (const row of searchRows) {
      if (!byCategory.has(row.category)) byCategory.set(row.category, []);
      byCategory.get(row.category).push(row.entry);
    }
    catalogGrouped = new Map([...byCategory].map(([category, entries]) => [category, M.groupCatalog(entries)]));
    promptText = M.ocrPrompt(entries); $('prompt-text').textContent = promptText;
    catalogDirty = true;
    invalidate('queue', 'library', 'scan');
  }
  let page = 'queue';
  let draftTimer, draftUndo;
  const preferences = read('partflow-preferences', {});
  let job = null, cursor = 0;
  let serials = {batches: storedSerialBatches(), assigned: {}, confirmedThrough: 0};
  const freshSerials = () => ({...serials, assigned: {}, confirmedThrough: 0});
  let scanGeneration = 0, scanHasCode = false;
  const isComplete = () => Boolean(job && cursor === job.items.length);
  let acceptedAt = -Infinity;
  const savedJob = read('partflow-job', null);
  if (typeof savedJob?.text === 'string') {
    const parsed = M.parse(savedJob.text);
    if (parsed.items) {
      job = {...parsed, text: savedJob.text};
      if (savedJob.unit?.label) job.unit = savedJob.unit;
      if (typeof savedJob.chainRoot === 'string') job.chainRoot = savedJob.chainRoot;
      if (Array.isArray(savedJob.companions)) job.companions = savedJob.companions.filter(c => typeof c?.text === 'string' && c.label);
      cursor = Number.isInteger(savedJob.cursor) ? Math.max(0, Math.min(savedJob.cursor, job.items.length)) : 0;
      if (savedJob.serials) {
        const stored = savedJob.serials;
        serials = {
          batches: M.mergeSerialBatches(serials.batches, stored.batches || {}),
          assigned: stored.assigned && typeof stored.assigned === 'object' ? stored.assigned : {},
          confirmedThrough: Number.isInteger(stored.confirmedThrough) ? Math.max(0, stored.confirmedThrough) : 0
        };
      }
    }
  }
  const draft = $('draft');
  const storedDraft = read('partflow-draft', '');
  draft.value = typeof storedDraft === 'string' ? storedDraft : '';
  $('prompt-text').textContent = promptText;
  $('boost').checked = preferences.boost !== false;
  $('auto-serial').checked = preferences.autoSerial !== false;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const PALETTES = ['olive', 'mist', 'indigo', 'clay'];
  function applyTheme() {
    const root = document.documentElement;
    const chosen = preferences.themeMode === 'light' || preferences.themeMode === 'dark' ? preferences.themeMode : 'system';
    const mode = chosen === 'system' ? (dark.matches ? 'dark' : 'light') : chosen;
    root.dataset.theme = mode;
    root.dataset.palette = PALETTES.includes(preferences.theme) ? preferences.theme : 'olive';
    root.dataset.textsize = preferences.textSize === 'large' ? 'large' : 'standard';
    root.dataset.density = preferences.density === 'compact' ? 'compact' : 'comfortable';
    for (const b of $('theme-mode').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === chosen));
    for (const b of $('theme-textsize').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.size === root.dataset.textsize));
    for (const b of $('theme-density').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.density === root.dataset.density));
    for (const input of $('theme-palette').querySelectorAll('input')) input.checked = input.value === root.dataset.palette;
    native?.setDark(mode === 'dark', getComputedStyle(root).getPropertyValue('--paper').trim().toUpperCase());
  }
  function updatePreferences(patch) {
    const next = {...preferences, ...patch};
    const saved = save('partflow-preferences', next);
    if (saved) Object.assign(preferences, patch);
    applyTheme(); // Re-sync controls from the stored values, including after a failed save.
    return saved;
  }
  dark.addEventListener('change', () => { if (preferences.themeMode !== 'light' && preferences.themeMode !== 'dark') applyTheme(); });
  $('theme-mode').addEventListener('click', event => {
    const option = event.target.closest('button[data-mode]');
    if (option) updatePreferences({themeMode: option.dataset.mode});
  });
  $('theme-textsize').addEventListener('click', event => {
    const option = event.target.closest('button[data-size]');
    if (option) updatePreferences({textSize: option.dataset.size});
  });
  $('theme-palette').addEventListener('change', event => {
    const option = event.target.closest('input[name="theme-palette"]');
    if (option) updatePreferences({theme: option.value});
  });
  $('theme-density').addEventListener('click', event => {
    const option = event.target.closest('button[data-density]');
    if (option) { updatePreferences({density: option.dataset.density}); catalogDirty = true; invalidate('library'); }
  });
  $('copy-diagnostics').onclick = async () => {
    const entries = read(ERROR_KEY, []);
    const payload = { app: '顺码', version: '2.0.0', theme: document.documentElement.dataset, errors: entries };
    tell(await copy(JSON.stringify(payload, null, 2)) ? `已复制诊断信息（${entries.length} 条错误）。` : '无法自动复制诊断信息。');
  };
  applyTheme();
  function persistJob(nextJob, nextCursor, nextSerials = serials) {
    const record = {text: nextJob.text, cursor: nextCursor};
    if (nextJob.unit?.label) record.unit = nextJob.unit;
    if (typeof nextJob.chainRoot === 'string') record.chainRoot = nextJob.chainRoot;
    if (nextJob.companions?.length) record.companions = nextJob.companions;
    // Sequence counters are global; slot assignments and progress belong to the current list.
    record.serials = {
      assigned: nextSerials.assigned || {},
      confirmedThrough: nextSerials.confirmedThrough || 0
    };
    if (!persistSerialBatches(nextSerials.batches)) return false;
    if (!save('partflow-job', record)) return false;
    serials = nextSerials;
    return true;
  }
  function persistDraft() {
    clearTimeout(draftTimer); draftTimer = undefined;
    const value = draft.value;
    if (value.length <= M.MAX_TEXT) save('partflow-draft', value);
  }
  async function syncDisplay() {
    const scanning = page === 'scan' && scanHasCode;
    if (native) { native.scanMode(scanning, $('boost').checked); return; }
    if (!scanning) { if (wake) { const old = wake; wake = null; await old.release().catch(() => {}); } return; }
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || wake || wakeRequest) return;
    wakeRequest = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (page !== 'scan' || !scanHasCode || document.visibilityState !== 'visible') await lock.release();
      else {
        wake = lock;
        lock.addEventListener('release', () => { if (wake === lock) wake = null; });
      }
    } catch {} finally { wakeRequest = false; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (draftTimer) persistDraft(); }
    else syncDisplay();
  });
  const nav = window.PartFlowNav.createNav({
    canEnter: target => target !== 'scan' || Boolean(job && loaded),
    onBlocked: target => tell(target === 'scan' ? '先校验清单并配齐二维码，再进入扫码。' : '该页面暂不可用。'),
    onLeave: old => {
      if (old === 'scan') scanGeneration++;
      if (old === 'library') { batchMode = false; selectedCodes.clear(); }
    },
    onEnter: (target, opts) => {
      page = target;
      if (target === 'library' && opts.params) {
        const q = opts.params.q || '', scope = opts.params.scope || '';
        if (q !== search.value) { search.value = q; catalogDirty = true; }
        catalogScopes.clear();
        if (scope) for (const s of scope.split(',')) if (M.categories.includes(s)) catalogScopes.add(s);
      }
      if (target === 'scan' && opts.params?.cursor != null && job) {
        const next = Math.max(0, Math.min(opts.params.cursor - 1, job.items.length));
        if (next !== cursor) { cursor = next; persistJob(job, cursor); }
      }
    },
    onRender: target => renderPage(target),
    libraryQuery: () => search.value.trim(),
    libraryScope: () => [...catalogScopes].join(',')
  });
  page = nav.current();
  const go = (target, focus = true) => nav.go(target, { focus });
  window.partFlowNavState = () => nav.state();
  document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
  for (const b of document.querySelectorAll('.nav-btn')) b.onclick = () => go(b.dataset.page);
  $('exit-scan').onclick = () => go('queue');
  $('boost').onchange = () => { preferences.boost = $('boost').checked; save('partflow-preferences', preferences); syncDisplay(); };
  $('auto-serial').onchange = () => {
    const enabled = $('auto-serial').checked;
    if (save('partflow-preferences', {...preferences, autoSerial: enabled})) preferences.autoSerial = enabled;
    else $('auto-serial').checked = preferences.autoSerial !== false;
  };
  window.partFlowBack = () => {
    for (const id of ['confirm-dialog', 'jump-dialog', 'date-dialog', 'batch-dialog', 'manual-qr-dialog', 'match-dialog', 'edit-dialog']) {
      const dialog = $(id);
      if (!dialog.open) continue;
      if ((id === 'edit-dialog' && (editBusy || imageBusy)) || (id === 'date-dialog' && dateBusy) || (id === 'match-dialog' && matchBusy) || (id === 'batch-dialog' && catalogBusy)) return true;
      dialog.close('cancel'); return true;
    }
    if (page === 'library' && batchMode) { toggleBatch(false); return true; }
    return nav.back();
  };
  window.partFlowNativeMessage = tell;
  const confirmBox = $('confirm-dialog');
  function ask(title, message, ok = '确认', destructive = false) {
    if (confirmBox.open) return Promise.resolve(false);
    $('confirm-title').textContent = title; $('confirm-message').textContent = message;
    const confirm = $('confirm-ok'); confirm.textContent = ok;
    confirm.classList.toggle('primary', !destructive); confirm.classList.toggle('danger', destructive);
    confirmBox.returnValue = 'cancel';
    return new Promise(resolve => {
      confirmBox.addEventListener('close', () => resolve(confirmBox.returnValue === 'ok'), {once: true});
      confirmBox.showModal();
    });
  }
  function renderComposer() {
    const hasText = Boolean(draft.value);
    $('clear-draft').disabled = !hasText;
    $('paste-label').textContent = hasText ? '粘贴替换' : '粘贴清单';
    $('validate-label').textContent = isComplete() ? '校验新清单' : '校验清单';
    $('draft-help').textContent = isComplete() ? '上单已完成。校验新清单后，从第一件开始。'
      : job ? '此处只编辑草稿。点击校验后才会更新当前清单。'
        : '可直接编辑，或粘贴 AI 返回的整段清单。';
    $('draft-recovery').hidden = !draftUndo;
    $('draft-change').textContent = draftUndo?.message || '';
  }
  function hideErrors() {
    $('job-errors').hidden = true;
    draft.removeAttribute('aria-invalid'); draft.setAttribute('aria-describedby', 'draft-help');
  }
  function showErrors(errors) {
    const p = $('job-errors'); const title = make('h2', '', '清单需要核对'); title.id = 'job-errors-title';
    const list = make('ul'); list.id = 'job-errors-list';
    for (const err of errors) list.append(make('li', '', err));
    p.replaceChildren(title, list, button('返回修改', 'text', () => draft.focus()));
    p.hidden = false;
    draft.setAttribute('aria-invalid', 'true'); draft.setAttribute('aria-describedby', 'draft-help job-errors-list');
    p.focus();
  }
  draft.addEventListener('input', () => {
    draftUndo = undefined; hideErrors(); renderComposer();
    clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 280);
  });
  function putDraft(text, message) {
    if (text === draft.value) return false;
    if (draft.value) draftUndo = {text: draft.value, message};
    else if (draftUndo) draftUndo.message = message;
    draft.value = text; hideErrors(); persistDraft(); renderComposer();
    $('draft-status').textContent = message;
    return true;
  }
  $('clear-draft').onclick = () => {
    if (putDraft('', '已清空文本。')) $('undo-draft').focus();
  };
  $('undo-draft').onclick = () => {
    if (!draftUndo) return;
    draft.value = draftUndo.text; draftUndo = undefined;
    hideErrors(); persistDraft(); renderComposer();
    $('draft-status').textContent = '已恢复上次的清单文本。';
    $('paste').focus();
  };
  $('paste').onclick = async () => {
    const before = draft.value;
    const text = await paste();
    if (page !== 'queue' || draft.value !== before) return;
    if (!text.trim()) { draft.focus(); tell('剪贴板没有可用文本，可以在输入框手动编辑或粘贴。'); return; }
    if (text.length > M.MAX_TEXT) { tell('剪贴板里的文本太长，未替换清单。'); return; }
    putDraft(text, before ? '已替换文本。' : '已粘贴清单。');
  };
  $('sample').onclick = () => putDraft(M.SAMPLE, '已载入样例。');
  function nextDraft() {
    // Keep any new draft that was already started while the previous list was active.
    if (draft.value === job?.text || draft.value === job?.chainRoot) putDraft('', '已清空上单文本。');
    if (page === 'queue') window.scrollTo(0, 0);
    nav.go('queue', { focus: false, restore: false });
    $('paste').focus();
  }
  $('validate').onclick = async () => {
    const text = draft.value;
    const parsed = M.parse(text);
    if (!parsed.items) { showErrors(parsed.errors); return; }
    const completed = isComplete();
    const continuing = !completed && job?.signature === parsed.signature;
    if (!continuing && !completed && cursor > 0 && !await ask('更换未完成的清单？', '启用新清单会清除 App 中尚未完成的扫码进度，不会撤销现场系统的录入。', '更换清单')) return;
    const next = {...parsed, text};
    const related = M.relatedLists(parsed.items, parsed.first, parsed.last);
    if (related.companions?.length) {
      next.unit = {label: related.label, direction: related.direction, part: related.part, group: related.group};
      next.companions = related.companions;
      next.chainRoot = text;
    }
    if (!persistJob(next, continuing ? cursor : 0, continuing ? serials : freshSerials())) return;
    job = next; if (!continuing) cursor = 0;
    const links = templateLinks(parsed.items);
    let linked = 0;
    if (links.length) {
      try { linked = await saveTemplateLinks(links); }
      catch (err) { await ask('模板码未自动更新', err.message, '知道了'); }
    }
    persistDraft(); hideErrors(); renderJob(); $('job-heading')?.focus();
    if (linked) tell(next.companions?.length
      ? `已更新 ${linked} 个模板码的完整料号前缀，并生成 ${next.companions.length} 张同类单。`
      : `已更新 ${linked} 个模板码的完整料号前缀。`);
    else if (next.companions?.length) tell(`已生成 ${next.companions.length} 张同类单：${next.companions.map(c => c.direction).join('、')}。`);
    else if (continuing && cursor > 0) tell('扫码顺序相同，已保留进度。若是在处理新的一单，请先重置进度。');
  };
  const jobPanel = $('active-job');
  const hasQr = entry => Boolean(entry?.qrText || entry?.image);
  const entryTemplate = entry => M.serialTemplate(entry?.qrText, entry?.note);
  function latestQrText(entry) {
    const template = entryTemplate(entry);
    const latest = template && serials.batches[template.key]?.latest;
    if (!latest || latest.length !== template.width || !/^\d+$/.test(latest)) return entry?.qrText;
    // A higher serial saved from a new box is the next label, not an old one to be hidden.
    if (Number(template.digits) > Number(latest)) return entry.qrText;
    return template.prefix + latest + template.suffix;
  }
  function qrSource(entry, remember, thumbnail = false, text = latestQrText(entry)) {
    if (text) return `/qr.svg?text=${encodeURIComponent(text)}`;
    const url = URL.createObjectURL((thumbnail && entry.thumb) || entry.image);
    remember(url); return url;
  }
  function missingItems() {
    const list = new Map();
    if (loaded && job) for (const item of job.items) {
      const entry = resolvePart(item.code);
      const key = entry?.code || item.code;
      if (!hasQr(entry) && !list.has(key)) list.set(key, {source: item.code, entry});
    }
    return list;
  }
  function jobStatus(entry) {
    if (!loaded) return '读取中';
    return !entry ? '未关联' : hasQr(entry) ? '已配码' : '待配码';
  }
  function chainPanel() {
    const section = make('section', 'chain-panel');
    section.append(make('h3', '', '同类连续单'));
    const intro = job.unit
      ? `本单 ${job.unit.label}。已自动生成其余 ${job.companions.length} 张同类单，切换时保留自动编号。`
      : `已自动生成其余 ${job.companions.length} 张同类单。`;
    section.append(make('p', 'hint', intro));
    const list = make('div', 'chain-list');
    if (job.unit) {
      const current = make('div', 'chain-row is-current');
      current.append(make('strong', 'chain-dir', job.unit.direction), make('span', 'chain-name', job.unit.part || ''),
        make('span', 'badge badge-ok', '当前'));
      list.append(current);
    }
    for (const companion of job.companions) {
      const row = make('button', 'chain-row'); row.type = 'button';
      row.append(make('strong', 'chain-dir', companion.direction), make('span', 'chain-name', companion.part || job.unit?.part || ''),
        make('span', 'tiny', `${companion.count ?? '?'} 件`), icon('arrow'));
      row.onclick = () => openCompanion(companion);
      list.append(row);
    }
    section.append(list);
    const texts = make('details', 'chain-texts');
    texts.append(make('summary', '', `查看生成的清单原文（${job.companions.length}）`));
    for (const companion of job.companions) {
      const block = make('div', 'chain-text-block');
      const head = make('div', 'row wrap');
      head.append(make('strong', '', companion.label), button('复制原文', 'text', async () =>
        tell(await copy(companion.text) ? `已复制 ${companion.label}。` : '无法自动复制，请展开后手动选择。')));
      block.append(head, make('pre', '', companion.text));
      texts.append(block);
    }
    section.append(texts);
    return section;
  }
  async function openCompanion(companion) {
    if (!job || !companion) return;
    const parsed = M.parse(companion.text);
    if (!parsed.items) { tell('这张同类单无法校验，请重新录入本单生成。'); return; }
    if (cursor > 0 && !isComplete() && !await ask('切换同类单？',
      `App 中「${job.unit?.label || '当前清单'}」的扫码进度会被清除，不会撤销现场系统的录入。`, '切换并开始')) return;
    const rest = job.companions.filter(item => item !== companion);
    const next = {...parsed, text: companion.text, chainRoot: job.chainRoot || job.text,
      unit: {label: companion.label, direction: companion.direction, part: companion.part}, companions: rest};
    if (!persistJob(next, 0, freshSerials())) return;
    job = next; cursor = 0;
    const links = templateLinks(parsed.items);
    if (links.length) {
      try { await saveTemplateLinks(links); }
      catch (err) { await ask('模板码未自动更新', err.message, '知道了'); }
    }
    invalidate('queue', 'library', 'scan'); go('scan');
    tell(`已切换到 ${companion.label}。`);
  }
  function renderJob() {
    renderComposer();
    jobPanel.replaceChildren(); jobPanel.hidden = !job;
    const pending = missingItems();
    const completed = isComplete();
    $('queue-resume').hidden = !(cursor > 0 && !completed && loaded && pending.size === 0);
    if (!job) return;
    const total = job.items.length;
    const card = make('section', 'card job-card'); card.setAttribute('aria-labelledby', 'job-heading');
    const head = make('div', 'job-head');
    const title = make('h2', '', completed ? '上一张清单' : '当前清单'); title.id = 'job-heading'; title.tabIndex = -1;
    const unresolved = [...pending.values()].filter(x => !x.entry).length;
    const missingQr = pending.size - unresolved;
    const problem = [unresolved && `未关联 ${unresolved} 个`, missingQr && `缺码 ${missingQr} 个`].filter(Boolean).join(' · ');
    const ready = loaded && pending.size === 0;
    const status = completed ? '已完成' : !loaded ? '料号库未就绪' : problem || (cursor ? '扫码未完成' : '已配齐');
    const badge = make('span', `badge ${completed || ready ? 'badge-ok' : 'badge-warn'}`, status);
    head.append(title);
    if (job.unit?.label) head.append(make('span', 'badge badge-unit', job.unit.label));
    head.append(badge); card.append(head);
    const metrics = make('div', 'metrics');
    for (const [value, label] of [[`${job.first}–${job.last}`, '地址范围'], [`${total}`, '总件数'], [`${cursor}/${total}`, '已确认']]) {
      const m = make('div', 'metric'); m.append(make('strong', '', value), make('small', '', label)); metrics.append(m);
    }
    card.append(metrics);
    const note = completed
      ? job.companions?.length ? `本单已完成。下一张同类单：${job.companions[0].label}。` : '如需处理下一单，可直接录入新清单。'
      : !loaded ? '清单已校验，料号库读取完成后才能开始。'
      : unresolved ? '先关联或新增未识别的料号，再补齐二维码。' : pending.size ? '给以下料号添加二维码后，就可以开始扫码。'
        : cursor ? `下次从地址 ${job.items[cursor].slot} 继续。` : '先核对原单。扫码枪录入成功后，再确认当前件。';
    card.append(make('p', 'job-note', note));
    if (job.companions?.length) card.append(chainPanel());
    if (completed) {
      const actions = make('div', 'job-actions');
      const record = button('查看完成记录', 'text', startScan); record.disabled = !loaded;
      if (job.companions?.length) {
        const followup = job.companions[0];
        actions.append(button(`扫下一单：${followup.label}`, 'primary', () => openCompanion(followup), 'arrow', true));
        actions.append(button('录入下一单', 'text', nextDraft, 'plus'));
      } else actions.append(button('录入下一单', 'tonal', nextDraft, 'plus'));
      actions.append(record);
      card.append(actions);
    } else if (pending.size) {
      const group = make('div', 'pending-list');
      for (const [key, {source, entry}] of pending) {
        const candidates = entry ? [] : M.suffixCandidates(source, lookup);
        const b = make('button', 'pending-line'); b.type = 'button'; b.dataset.pendingCode = key;
        const details = make('div'); details.append(make('strong', 'mono', key));
        if (entry?.note) details.append(make('div', 'tiny', entry.note));
        if (source !== key) details.append(make('div', 'tiny mono', `${lookup.has(source) ? '' : '尾号匹配 · '}${source}`));
        if (candidates.length) details.append(make('div', 'tiny', `找到 ${candidates.length} 个候选短号`));
        const action = entry ? '添加二维码' : candidates.length ? '查看尾号建议' : '新增料号';
        b.append(details, make('span', 'btn-label', action));
        b.onclick = () => candidates.length ? openMatch(source) : openEdit(entry, key);
        group.append(b);
      }
      card.append(group);
    } else {
      const start = button(cursor ? '继续扫码' : '开始扫码', 'primary full', startScan, 'scan');
      start.disabled = !loaded; card.append(start);
    }
    const details = make('details', 'details');
    details.append(make('summary', '', `核对顺序 · ${total} 件`));
    details.addEventListener('toggle', () => {
      if (!details.open || details.querySelector('ol')) return;
      const list = make('ol', 'seq-list'); list.tabIndex = 0; list.setAttribute('aria-label', '按料车地址升序排列的清单');
      for (const {slot, code} of job.items) {
        const entry = resolvePart(code);
        const line = make('li'); const label = make('div', 'mono', entry?.code || code);
        if (entry && entry.code !== code) label.append(make('div', 'tiny', `${lookup.has(code) ? '' : '尾号匹配 · '}${code}`));
        line.append(make('span', 'seq-slot mono', String(slot)), label, make('span', 'tiny', jobStatus(entry))); list.append(line);
      }
      details.append(list);
    });
    card.append(details);
    if (!completed && cursor > 0) {
      card.append(make('p', 'hint', '若要用同一顺序处理新的一单，请先重置进度。'));
      card.append(button('重置扫码进度', 'text', async () => {
        if (await ask('从头扫码？', '现场记录不会撤销；从头扫码时自动编号会接着发新号。只想核对上一件，请用「回退」。', '重置进度') && persistJob(job, 0, freshSerials())) {
          cursor = 0; renderJob(); $('job-heading')?.focus(); tell('已重置，请和现场系统记录核对。');
        }
      }));
    }
    jobPanel.append(card);
  }
  $('queue-resume').onclick = startScan;
  async function startScan() {
    if (!loaded || !job || (!isComplete() && missingItems().size)) return;
    const upcoming = job.items.slice(cursor).map(item => resolvePart(item.code));
    const needsSerialConsent = preferences.autoSerial !== false && !read('partflow-serial-authorized', false) && upcoming.some(entryTemplate);
    const needsTemplateConsent = !read('partflow-template-authorized', false) && upcoming.some(entry => entry?.templateQr);
    if (needsTemplateConsent) {
      const extra = needsSerialConsent ? '雾灯、物产会自动更换序号；乔路铭保持原样。' : '';
      if (!await ask('核对模板码后扫屏？', `本单含模板码：零件号会优先使用清单中的完整料号，日期与供应商编码来自模板，不是实物标签。${extra}请确认与现场要求一致，并试扫核对。`, '已核对，开始')) return;
      if (!save('partflow-template-authorized', true)) return;
      if (needsSerialConsent && !save('partflow-serial-authorized', true)) return;
      save('partflow-first-scan', true);
    } else if (needsSerialConsent) {
      if (!await ask('确认允许自动编号？', '雾灯使用日期后的六位序号，物产使用五位，乔路铭不编号。生成的码不是从实物读到的；若要求记录实物序列号，请扫实物。可在设置关闭自动编号。', '已确认，开始')) return;
      if (!save('partflow-serial-authorized', true)) return;
      save('partflow-first-scan', true);
    } else if (cursor === 0 && !read('partflow-first-scan', false)) {
      if (!await ask('确认可以扫屏复用？', '若二维码含随实物变化的单件码或批次，必须扫实物。请先用现场扫码枪试扫并核对内容；App 不会自动接收扫码枪的结果。', '已确认，开始')) return;
      save('partflow-first-scan', true);
    }
    go('scan');
  }
  let libraryURLs = [], batchMode = false, visibleCodes = [];
  const catalogScopes = new Set(), selectedCodes = new Set();
  const search = $('search');
  const scopeButtons = [...$('catalog-filters').querySelectorAll('button')];
  function discardLibraryURLs() { for (const url of libraryURLs) URL.revokeObjectURL(url); libraryURLs = []; }
  function ageLabel(iso) {
    const days = M.daysSince(iso);
    if (days === null) return '';
    if (days < 0) return `${-days} 天后`;
    return days === 0 ? '今天' : `${days} 天前`;
  }
  function fillRow(b, {entry, side}, category) {
    b.dataset.code = entry.code;
    b.replaceChildren();
    if (batchMode) {
      const check = make('input', 'batch-check'); check.type = 'checkbox'; check.checked = selectedCodes.has(entry.code);
      check.addEventListener('change', () => {
        if (check.checked) selectedCodes.add(entry.code); else selectedCodes.delete(entry.code);
        renderBatchTools();
      });
      b.append(check);
    } else { b.type = 'button'; b.onclick = () => openEdit(entry); }
    const thumb = make('span', 'catalog-thumb'); thumb.setAttribute('aria-hidden', 'true');
    const ready = hasQr(entry);
    if (ready && !batchMode) {
      const img = make('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.src = qrSource(entry, url => libraryURLs.push(url), true); thumb.append(img);
    } else thumb.append(icon('image'));
    const label = make('span', 'catalog-text'); label.append(make('strong', 'mono', entry.code));
    if (side) label.append(make('span', `catalog-side ${side === '左' ? 'side-left' : 'side-right'}`, side));
    const detail = M.vendorDetails(entry.code)?.label;
    if (detail) label.append(make('span', 'tiny', detail));
    if (entry.note && entry.note !== category) label.append(make('span', 'tiny', entry.note));
    const date = entry.qrText && M.qrDate(entry.qrText);
    if (date) {
      const days = M.daysSince(date.iso);
      label.append(make('span', `tiny date-meta${days != null && days > 30 ? ' is-stale' : ''}`, `生产 ${date.iso} · ${ageLabel(date.iso)}`));
    }
    if (!batchMode) b.append(thumb);
    b.append(label, make('span', `badge ${entry.templateQr ? 'badge-template' : ready ? 'badge-ok' : 'badge-warn'}`, entry.templateQr ? '模板码' : entry.qrText ? '已配码' : entry.image ? '原图' : '待配码'));
  }
  const rowSig = ({entry, side}, category) => [entry.code, side, category, batchMode, selectedCodes.has(entry.code), hasQr(entry), entry.note, entry.qrText, entry.templateQr, latestQrText(entry)].join('\u0001');
  // Fixed flat tokens make windowing O(log N) regardless of catalog size.
  const HEIGHT = { section: 52, variant: 32, row: 56, pair: 140, empty: 180 };
  const catalogList = $('catalog');
  const spacer = make('div', '', ''); spacer.id = 'catalog-spacer';
  const windowEl = make('div', '', ''); windowEl.id = 'catalog-window';
  catalogList.replaceChildren(spacer, windowEl);
  const pool = { section: [], variant: [], row: [], pair: [], empty: [] };
  let catalogTokens = [], catalogOffsets = [0], visibleRange = [-1, -1], activeNodes = new Map(), catalogTop = 0;
  const isJsdom = /jsdom/i.test(navigator.userAgent);
  const syncCatalogTop = () => { catalogTop = catalogList.getBoundingClientRect().top + window.scrollY; };

  function makeTokenNode(token) {
    const type = token.type;
    let node = pool[type].pop();
    const fresh = !node;
    if (!node) {
      if (type === 'section') {
        node = make('section', 'catalog-section');
        node.append(make('header', 'catalog-section-head'));
        node.firstChild.append(make('h2'), make('span', 'badge'));
      } else if (type === 'variant') node = make('h3', 'catalog-variant');
      else if (type === 'row') node = make(batchMode ? 'label' : 'button', 'catalog-row');
      else if (type === 'pair') {
        node = make('div', 'catalog-pair');
        node.append(make('h3', 'catalog-pair-title'), make('button', 'catalog-row'), make('button', 'catalog-row'));
      } else node = make('div', 'card empty catalog-empty');
    }
    node.hidden = false;
    if (type === 'section') {
      const [heading, badge] = node.firstChild.children;
      heading.textContent = token.category || '其他备注';
      heading.id = `catalog-section-${M.categories.indexOf(token.category) + 1}`;
      node.setAttribute('aria-labelledby', heading.id);
      badge.textContent = `${token.count} 条`;
    } else if (type === 'variant') node.textContent = token.text;
    else if (type === 'row') {
      if (node.tagName !== (batchMode ? 'LABEL' : 'BUTTON')) {
        const replacement = make(batchMode ? 'label' : 'button', 'catalog-row');
        node.replaceWith(replacement); node = replacement;
      }
      fillRow(node, token.row, token.category);
    } else if (type === 'pair') {
      node.firstChild.textContent = `${token.family} · 左右配对`;
      token.rows.forEach((row, i) => fillRow(node.children[i + 1], row, token.category));
    } else {
      node.replaceChildren(make('h2', '', token.title), make('p', '', token.message));
      if (token.reset) node.append(button('重置搜索和筛选', 'tonal', () => {
        search.value = ''; catalogScopes.clear(); catalogDirty = true; renderCatalog(); scopeButtons[0].focus();
      }));
    }
    node.dataset.tokenSig = token.sig;
    return { node, fresh };
  }

  function renderCatalogWindow() {
    const n = catalogTokens.length;
    if (!n) { windowEl.replaceChildren(); visibleRange = [-1, -1]; return; }
    const top = isJsdom ? 0 : Math.max(0, window.scrollY - catalogTop);
    const vh = isJsdom ? 100000 : (window.innerHeight || 900);
    const overscan = 240;
    const seek = y => {
      let lo = 0, hi = n;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (catalogOffsets[mid + 1] <= y) lo = mid + 1; else hi = mid; }
      return lo;
    };
    const start = seek(top - overscan);
    const end = isJsdom ? n : Math.min(n, seek(top + vh + overscan) + 1);
    if (start === visibleRange[0] && end === visibleRange[1] && !catalogDirty) return;
    visibleRange = [start, end];
    const keep = new Set();
    for (let i = start; i < end; i++) keep.add(i);
    for (const [i, entry] of activeNodes) {
      if (!keep.has(i) || entry.sig !== catalogTokens[i].sig) {
        entry.node.remove();
        pool[entry.type].push(entry.node);
        activeNodes.delete(i);
      }
    }
    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      if (activeNodes.has(i)) continue;
      const token = catalogTokens[i];
      const {node, fresh} = makeTokenNode(token);
      if (fresh || !node.isConnected) frag.append(node);
      activeNodes.set(i, { node, sig: token.sig, type: token.type });
    }
    const ordered = [];
    for (let i = start; i < end; i++) ordered.push(activeNodes.get(i).node);
    if (frag.childNodes.length) windowEl.append(frag);
    let orderedOk = windowEl.children.length === ordered.length;
    for (let i = 0; orderedOk && i < ordered.length; i++) if (windowEl.children[i] !== ordered[i]) orderedOk = false;
    if (!orderedOk) windowEl.replaceChildren(...ordered);
    windowEl.style.transform = `translate3d(0, ${catalogOffsets[start]}px, 0)`;
    catalogDirty = false;
  }

  function renderCatalog() {
    const list = catalogList;
    if (page !== 'library') { catalogDirty = true; return; }
    $('add-code').disabled = !loaded;
    $('clear-search').hidden = !search.value;
    discardLibraryURLs();
    const selected = M.categories.filter(category => catalogScopes.has(category));
    for (const b of scopeButtons) b.setAttribute('aria-pressed', String(b.dataset.scope ? catalogScopes.has(b.dataset.scope) : !selected.length));
    const query = M.codeOf(search.value);
    const words = query.split(/\s+/);
    const match = M.codePattern.test(query) ? resolvePart(query) : null;
    visibleCodes = [];
    catalogTokens = [];
    let total = 0, ready = 0;
    for (const category of [...M.categories, undefined]) {
      if (selected.length && !selected.includes(category)) continue;
      const groups = (catalogGrouped.get(category) || []).filter(({rows}) => rows.some(({entry}) =>
        entry === match || words.every(word => searchKey.get(entry.code).includes(word))));
      if (!groups.length) continue;
      const order = ({rows}) => {
        const detail = M.vendorDetails(rows[0].entry.code);
        return detail && detail.vendor === category ? detail.order : Number.MAX_SAFE_INTEGER;
      };
      groups.sort((a, b) => order(a) - order(b));
      const visible = groups.flatMap(group => group.rows);
      visibleCodes.push(...visible.map(({entry}) => entry.code));
      total += visible.length; ready += visible.filter(row => hasQr(row.entry)).length;
      catalogTokens.push({ type: 'section', category, count: visible.length, height: HEIGHT.section,
        sig: `s|${category}|${visible.length}` });
      let variant;
      for (const group of groups) {
        const detail = M.vendorDetails(group.rows[0].entry.code);
        if (detail && detail.vendor === category && detail.variant !== variant) {
          variant = detail.variant;
          catalogTokens.push({ type: 'variant', text: variant, height: HEIGHT.variant, sig: `v|${variant}` });
        }
        if (group.rows.length === 2) {
          catalogTokens.push({ type: 'pair', category, family: group.family, rows: group.rows, height: HEIGHT.pair,
            sig: `p|${group.family}|${group.rows.map(rowSig).join('~')}` });
        } else {
          catalogTokens.push({ type: 'row', category, row: group.rows[0], height: HEIGHT.row,
            sig: `r|${rowSig(group.rows[0], category)}` });
        }
      }
    }
    catalogOffsets = [0];
    for (const token of catalogTokens) catalogOffsets.push(catalogOffsets.at(-1) + token.height);
    spacer.style.height = `${catalogOffsets.at(-1)}px`;
    $('catalog-count').textContent = loaded ? `显示 ${total} 条 · ${ready} 条已配码` : '料号库未就绪';
    if (!total) {
      const narrowed = Boolean(query || selected.length);
      catalogTokens.push({ type: 'empty', height: HEIGHT.empty, reset: loaded && narrowed,
        title: !loaded ? '料号库尚未就绪' : narrowed ? '没有匹配的料号' : '料号库还是空的',
        message: !loaded ? '如果长时间未就绪，请重新打开 App。' : narrowed ? '试试少输几个字，或查看全部备注。' : '先新增料号，二维码可以稍后补。',
        sig: `e|${!loaded}|${narrowed}` });
      catalogOffsets.push(catalogOffsets.at(-1) + HEIGHT.empty);
      spacer.style.height = `${catalogOffsets.at(-1)}px`;
    }
    catalogDirty = true;
    visibleRange = [-1, -1];
    renderCatalogWindow();
    renderBatchTools();
  }
  let scrollRaf = 0;
  window.addEventListener('scroll', () => {
    if (page !== 'library' || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; syncCatalogTop(); renderCatalogWindow(); });
  }, { passive: true });
  window.addEventListener('resize', () => { if (page === 'library') syncCatalogTop(); });
  search.oninput = () => { catalogDirty = true; renderCatalog(); };
  $('clear-search').onclick = () => { search.value = ''; catalogDirty = true; renderCatalog(); search.focus(); };
  for (const b of scopeButtons) b.onclick = () => {
    const {scope} = b.dataset;
    if (!scope) catalogScopes.clear();
    else if (!catalogScopes.delete(scope)) catalogScopes.add(scope);
    catalogDirty = true; renderCatalog();
  };
  $('add-code').onclick = () => openEdit(undefined, '', catalogScopes.size === 1 ? [...catalogScopes][0] : '');
  function focusCatalog(code) {
    const idx = catalogTokens.findIndex(t => (t.type === 'row' && t.row.entry.code === code) || (t.type === 'pair' && t.rows.some(r => r.entry.code === code)));
    if (idx >= 0) {
      const y = catalogOffsets[idx];
      const top = window.scrollY + catalogList.getBoundingClientRect().top + y - 120;
      window.scrollTo(0, Math.max(0, top));
      renderCatalogWindow();
    }
    const row = [...windowEl.querySelectorAll('button[data-code]')].find(b => b.dataset.code === code);
    (row || $('catalog-filters').querySelector('[aria-pressed="true"]') || $('add-code')).focus();
  }
  let scanURL;
  function releaseScan() {
    scanHasCode = false;
    if (scanURL) { URL.revokeObjectURL(scanURL); scanURL = null; }
    $('scan-content').replaceChildren();
  }
  function assignScanCode(entry) {
    const template = entryTemplate(entry);
    const assigned = serials.assigned[cursor];
    const original = template && M.serialTemplate(assigned, entry.note);
    // Keep the on-screen code stable across reopening and undo. An unconfirmed slot may follow a
    // newly saved label only when that label's serial is ahead of the shown one.
    if (original && (cursor < serials.confirmedThrough ||
        (original.key === template?.key && Number(template.digits) <= Number(original.digits)))) {
      return {text: assigned, digits: original.digits};
    }
    if (!template || preferences.autoSerial === false) return {};
    const issued = M.issueSerial(template, serials.batches[template.key]);
    if (!issued) return {error: `该批次的${template.width} 位序号已用完，不会从零重来。请更新新批次的二维码，或扫码实物。`};
    const updated = {
      ...serials, batches: {...serials.batches, [template.key]: {...serials.batches[template.key], ...issued.sequence}},
      assigned: {...serials.assigned, [cursor]: issued.text}
    };
    // Reserve before drawing: the scanner can read the screen before the operator taps Next.
    if (!persistJob(job, cursor, updated)) return {error: '无法保存本机序号，未显示二维码。请检查存储空间后重试。'};
    return {text: issued.text, digits: issued.digits};
  }
  function renderScan(continueFocus = false) {
    releaseScan();
    if (page !== 'scan' || !job || !loaded) return;
    const gen = ++scanGeneration;
    const total = job.items.length;
    const root = $('scan-content');
    $('undo').disabled = cursor === 0;
    if (cursor === total) {
      const card = make('section', 'card empty done'); const symbol = make('div', 'info-icon'); symbol.append(icon('check'));
      const heading = make('h2', '', '清单已确认完毕'); heading.tabIndex = -1;
      const unit = job.unit?.label ? `${job.unit.label} · ` : '';
      card.append(symbol, heading, make('p', '', `${unit}${total} / ${total} 件 · 地址 ${job.first}–${job.last}。请与现场系统核对结果。`));
      const actions = make('div', 'row wrap');
      if (job.companions?.length) {
        const followup = job.companions[0];
        actions.append(button(`扫下一单：${followup.label}`, 'primary', () => openCompanion(followup), 'arrow', true));
        actions.append(button('录入下一单', 'tonal', nextDraft, 'plus'));
      } else actions.append(button('录入下一单', 'primary', nextDraft, 'arrow', true));
      actions.append(button('返回清单', 'text', () => go('queue')));
      card.append(actions); root.append(card); $('scan-announcement').textContent = `已手动确认全部 ${total} 件。`;
      return;
    }
    const item = job.items[cursor]; const entry = resolvePart(item.code);
    const top = make('div', 'scan-top'); const slot = make('div'); const label = make('div', 'scan-id');
    slot.append(make('span', 'overline', '料车地址'), make('strong', 'scan-slot', `${item.slot}`));
    label.append(make('span', 'overline', `${job.unit?.label ? `${job.unit.label} · ` : ''}第 ${cursor + 1} / ${total} 件`), make('strong', 'mono', entry?.code || item.code));
    const meta = [];
    if (entry && item.code !== entry.code) meta.push(item.code);
    top.append(slot, label); root.append(top);
    const progress = make('progress', 'scan-progress'); progress.max = total; progress.value = cursor; progress.setAttribute('aria-label', `已手动确认 ${cursor} / ${total} 件`);
    const nav = make('div', 'scan-nav');
    const locate = button('跳转', 'tonal jump-open', () => openJump(locate), 'grid');
    locate.setAttribute('aria-haspopup', 'dialog');
    locate.setAttribute('aria-label', `打开序号定位，当前第 ${cursor + 1} 件，共 ${total} 件`);
    nav.append(progress, locate); root.append(nav);
    if (!hasQr(entry)) {
      const error = make('div', 'card scan-missing'); error.append(make('h2', '', '当前料号缺码'), make('p', 'hint', '返回清单补齐后，再继续扫码。')); root.append(error); return;
    }
    const {text, digits, error} = assignScanCode(entry);
    if (error) {
      const card = make('div', 'card scan-missing'); card.append(make('h2', '', '无法分配序号'), make('p', 'hint', error));
      root.append(card); $('scan-announcement').textContent = error; return;
    }
    if (digits) meta.push(`自动序号 ${digits}`);
    if (meta.length) label.append(make('span', 'tiny mono', meta.join(' · ')));
    if (entry.templateQr) label.append(make('span', 'tiny', '模板码 · 核对批次'));
    const frame = make('div', 'scan-frame'); const img = make('img');
    img.alt = `地址 ${item.slot}、料号 ${entry.code} 的二维码${digits ? `、序号 ${digits}` : ''}`;
    const panel = make('div', 'scan-actions');
    const advance = button(cursor === total - 1 ? '已扫，完成清单' : '已扫，下一件', 'primary full', event => {
      const now = performance.now();
      if (gen !== scanGeneration || now - acceptedAt < 400) return;
      const updated = {...serials, confirmedThrough: Math.max(serials.confirmedThrough, cursor + 1)};
      const confirmedTemplate = text && M.serialTemplate(text, entry.note);
      if (confirmedTemplate && cursor >= serials.confirmedThrough) {
        updated.batches = {...serials.batches, [confirmedTemplate.key]: {...serials.batches[confirmedTemplate.key], latest: confirmedTemplate.digits}};
      } else if (!text && serials.assigned[cursor]) {
        updated.assigned = {...serials.assigned}; delete updated.assigned[cursor];
      }
      if (!persistJob(job, cursor + 1, updated)) return;
      acceptedAt = now; cursor++; renderScan(event.detail === 0); syncDisplay();
      if (cursor === total) root.querySelector('h2')?.focus();
    }, 'check');
    advance.id = 'advance'; advance.disabled = true;
    const next = job.items[cursor + 1];
    panel.append(advance, make('p', 'hint scan-next', next ? `下一地址 ${next.slot} · ${resolvePart(next.code)?.code || next.code}` : '最后一件 · 听到扫码枪确认后再完成'));
    img.addEventListener('load', () => {
      if (gen !== scanGeneration) return;
      advance.disabled = false;
      if (continueFocus && document.activeElement === document.body) advance.focus({preventScroll: true});
    }, {once: true});
    img.addEventListener('error', () => {
      if (gen !== scanGeneration) return;
      frame.replaceChildren(make('p', 'scan-missing', '二维码无法显示。请退出扫码，去料号库重新设置。'));
      scanHasCode = false; syncDisplay();
      $('scan-announcement').textContent = '二维码无法显示，不能确认当前件。';
    }, {once: true});
    img.src = qrSource(entry, url => { scanURL = url; }, false, text); frame.append(img); root.append(frame, panel);
    scanHasCode = true;
    $('scan-announcement').textContent = `第 ${cursor + 1} 件，地址 ${item.slot}，料号 ${entry.code}。`;
  }
  $('undo').onclick = async () => {
    if (!job || !cursor || !await ask('回到上一件？', '这不会撤销扫码枪在现场系统的录入。请核对后，避免重复扫描。', '回到上一件')) return;
    if (!persistJob(job, cursor - 1)) return;
    cursor--; renderScan(); syncDisplay(); $('scan-title').focus({preventScroll: true});
  };
  const jumpDialog = $('jump-dialog');
  const jumpInput = $('jump-input');
  let jumpCells = [], jumpBusy = false;
  function clearJumpError() {
    jumpInput.removeAttribute('aria-invalid');
    $('jump-input-hint').hidden = true; $('jump-input-hint').textContent = '';
  }
  function jumpState(index) {
    if (index < cursor) return 'done';
    return index === cursor ? 'current' : 'next';
  }
  function renderJump() {
    if (!job) return;
    const total = job.items.length;
    $('jump-help').textContent = `整单 ${total} 件，当前第 ${cursor + 1} 件。点按序号直接定位，也可输入序号后跳转。`;
    jumpInput.value = String(Math.min(cursor + 1, total));
    clearJumpError();
    const grid = $('jump-grid'); grid.replaceChildren(); jumpCells = [];
    const focusIndex = Math.min(cursor, total - 1);
    for (let i = 0; i < total; i++) {
      const {slot, code} = job.items[i];
      const entry = resolvePart(code);
      const state = jumpState(i), issue = !hasQr(entry);
      const cell = make('button', `jump-cell is-${state}${issue ? ' has-issue' : ''}`);
      cell.type = 'button'; cell.dataset.index = String(i); cell.tabIndex = i === focusIndex ? 0 : -1;
      cell.append(make('span', 'jump-num', String(i + 1)));
      if (issue) cell.append(make('span', 'jump-flag', '!'));
      if (i === cursor) cell.setAttribute('aria-current', 'step');
      const status = state === 'done' ? '已扫' : state === 'current' ? '当前件' : '未扫';
      cell.setAttribute('aria-label', `第 ${i + 1} 件，地址 ${slot}，料号 ${entry?.code || code}，${status}${issue ? '，待配码' : ''}`);
      grid.append(cell); jumpCells.push(cell);
    }
  }
  function openJump() {
    if (!job || page !== 'scan' || jumpDialog.open || !job.items.length) return;
    renderJump();
    jumpDialog.showModal();
    const cell = jumpCells[Math.min(cursor, jumpCells.length - 1)];
    cell?.focus({preventScroll: true});
    const grid = $('jump-grid');
    if (cell) {
      const box = grid.getBoundingClientRect(), spot = cell.getBoundingClientRect();
      if (spot.top < box.top || spot.bottom > box.bottom) grid.scrollTop += spot.top - box.top - 6;
    }
  }
  function closeJump() { if (jumpDialog.open && !jumpBusy) jumpDialog.close('cancel'); }
  async function jumpTo(index, control) {
    if (!job || jumpBusy) return;
    const total = job.items.length;
    if (!Number.isInteger(index) || index < 0 || index >= total) return;
    if (index === cursor) { jumpDialog.close(); tell(`已经在第 ${index + 1} 件。`); return; }
    jumpBusy = true;
    try {
      if (index > cursor) {
        const ok = await ask(`跳到第 ${index + 1} 件？`,
          `第 ${cursor + 1} 至 ${index} 件会记为已确认，自动编号不会补发。请确认这些件已在现场系统录入。`,
          `跳到第 ${index + 1} 件`);
        if (!ok) { control?.focus?.({preventScroll: true}); return; }
        if (!persistJob(job, index, {...serials, confirmedThrough: Math.max(serials.confirmedThrough, index)})) return;
      } else if (!persistJob(job, index)) return;
      cursor = index;
      if (jumpDialog.open) jumpDialog.close();
      renderScan(); syncDisplay();
      $('scan-title').focus({preventScroll: true});
      tell(`已定位到第 ${index + 1} 件 · 地址 ${job.items[index].slot}。`);
    } finally { jumpBusy = false; }
  }
  $('jump-close').onclick = closeJump;
  jumpDialog.addEventListener('cancel', event => { if (jumpBusy) event.preventDefault(); });
  jumpDialog.addEventListener('close', () => { jumpCells = []; });
  jumpInput.addEventListener('input', clearJumpError);
  $('jump-form').onsubmit = event => {
    event.preventDefault();
    if (!job || jumpBusy) return;
    const raw = jumpInput.value.trim(), value = Number(raw), total = job.items.length;
    if (!/^\d{1,4}$/.test(raw) || value < 1 || value > total) {
      clearJumpError();
      jumpInput.setAttribute('aria-invalid', 'true');
      $('jump-input-hint').textContent = `请输入 1–${total} 之间的序号。`;
      $('jump-input-hint').hidden = false;
      jumpInput.focus(); jumpInput.select?.();
      return;
    }
    jumpTo(value - 1);
  };
  $('jump-grid').addEventListener('click', event => {
    const cell = event.target.closest?.('.jump-cell');
    if (cell && jumpDialog.open) jumpTo(Number(cell.dataset.index), cell);
  });
  $('jump-grid').addEventListener('keydown', event => {
    const cell = event.target.closest?.('.jump-cell');
    if (!cell) return;
    const index = jumpCells.indexOf(cell);
    if (index < 0) return;
    const firstRow = jumpCells.filter(item => item.offsetTop === jumpCells[0].offsetTop).length || 1;
    let target;
    switch (event.key) {
      case 'ArrowRight': target = index + 1; break;
      case 'ArrowLeft': target = index - 1; break;
      case 'ArrowDown': target = index + firstRow; break;
      case 'ArrowUp': target = index - firstRow; break;
      case 'PageDown': target = index + firstRow * 3; break;
      case 'PageUp': target = index - firstRow * 3; break;
      case 'Home': target = 0; break;
      case 'End': target = jumpCells.length - 1; break;
      default: return;
    }
    if (target < 0 || target >= jumpCells.length) return;
    event.preventDefault();
    for (const item of jumpCells) item.tabIndex = -1;
    jumpCells[target].tabIndex = 0;
    jumpCells[target].focus({preventScroll: true});
    jumpCells[target].scrollIntoView?.({block: 'nearest'});
  });
  // Per-page dirty flags: a state change only rebuilds the active page, never all four.
  const dirty = { queue: true, library: true, scan: true };
  let catalogDirty = true;
  function renderPage(name) {
    if (name === 'queue') renderJob();
    else if (name === 'library') { syncCatalogTop(); renderCatalog(); }
    else if (name === 'scan') renderScan();
    dirty[name] = false;
    syncDisplay();
  }
  function invalidate(...pages) {
    const list = pages.length ? pages : ['queue', 'library', 'scan'];
    for (const p of list) dirty[p] = true;
    renderPage(nav.current());
  }
  const matchDialog = $('match-dialog');
  let matchSource = '', matchBusy = false;
  function matchError(text) { $('match-error').textContent = text; $('match-error').hidden = !text; }
  function matchLock(value) {
    matchBusy = value;
    for (const b of matchDialog.querySelectorAll('button')) b.disabled = value;
  }
  function openMatch(source) {
    if (!loaded || matchDialog.open || catalogBusy || resolvePart(source)) return;
    const candidates = M.suffixCandidates(source, lookup);
    if (!candidates.length) return;
    matchSource = source;
    $('match-source').textContent = source;
    const list = $('match-list'); list.replaceChildren();
    for (const candidate of candidates) {
      const b = make('button', 'pending-line'); b.type = 'button'; b.dataset.matchCode = candidate.code;
      const detail = make('div'); detail.append(make('strong', 'mono', candidate.code));
      if (candidate.note) detail.append(make('div', 'tiny', candidate.note));
      b.append(detail, make('span', `badge ${hasQr(candidate) ? 'badge-ok' : 'badge-warn'}`, hasQr(candidate) ? '已配码' : '待配码'));
      b.addEventListener('click', () => confirmMatch(source, candidate.code, b)); list.append(b);
    }
    matchError(''); matchLock(false); matchDialog.showModal();
  }
  async function confirmMatch(source, target, control) {
    if (matchBusy || catalogBusy) return;
    matchLock(true); matchError('');
    let saved = false;
    try {
      const entry = catalog.get(target);
      if (!entry || resolvePart(source) || !M.suffixCandidates(source, lookup).includes(entry)) throw new Error('可匹配料号已变化，请关闭后重新查看建议。');
      if (!await ask('确认关联这两个料号？', `${source} → ${target}。以后清单上的这个完整料号会使用该短号的二维码。请确认两者对应的是同一物料。`, '确认关联')) return;
      const qrText = entry.templateQr ? M.replacePart(entry.qrText, entry.code, source) ?? entry.qrText : entry.qrText;
      const next = makeEntry(entry.code, entry.note, [...entry.aliases, source], qrText ?? null, entry);
      if (entry.templateQr && next.qrText && next.qrText !== entry.qrText) next.templateQr = true;
      const entries = [...catalog.values()].map(e => e.code === target ? next : e);
      saved = await commitCatalog(entries, s => s.put(next));
      if (saved) {
        matchDialog.close();
        tell(hasQr(entry) ? `已关联到 ${target}，使用该料号的二维码。` : `已关联到 ${target}，还需添加二维码。`);
        const pending = [...jobPanel.querySelectorAll('[data-pending-code]')].find(b => b.dataset.pendingCode === target);
        (pending || $('job-heading'))?.focus();
      }
    } catch (err) { matchError(err.message || '未能保存关联，请重试。'); }
    finally { matchLock(false); if (!saved && matchDialog.open) control.focus({preventScroll: true}); }
  }
  matchDialog.addEventListener('cancel', e => { if (matchBusy) e.preventDefault(); });
  $('match-close').onclick = () => { if (!matchBusy) matchDialog.close(); };
  $('match-new').onclick = () => {
    if (matchBusy) return;
    matchDialog.close(); openEdit(lookup.get(matchSource), matchSource);
  };
  const editDialog = $('edit-dialog');
  let editEntry, editQrText, editURL, editBusy = false, imageBusy = false, catalogBusy = false, previewState = 'ready';
  const shownQrText = () => editQrText ?? latestQrText(editEntry);
  function releaseEdit() { if (editURL) URL.revokeObjectURL(editURL); editURL = null; }
  function previewEdit() {
    releaseEdit(); const preview = $('edit-preview'); preview.replaceChildren();
    previewState = editQrText === null ? 'ready' : 'loading';
    const shownText = shownQrText();
    const shown = shownText ? {qrText: shownText} : editEntry;
    if (hasQr(shown)) {
      const image = make('img'); image.alt = shownText ? '根据原文生成的二维码' : '已保存的原图';
      if (editQrText !== null) {
        image.onload = () => { if (editDialog.open && image.isConnected) { previewState = 'ready'; editLock(); } };
        image.onerror = () => {
          if (!editDialog.open || !image.isConnected) return;
          previewState = 'failed'; editLock();
          fieldError('无法生成二维码预览。请检查原文或重新选图，已保存的二维码未更改。');
        };
      }
      image.src = qrSource(shown, url => { editURL = url; }, true, shownText); preview.append(image);
    } else preview.append(icon('image'), make('span', '', '还没有二维码'));
    $('edit-qr-content').hidden = !shownText;
    $('edit-qr-content').open = true;
    $('edit-qr-summary').textContent = editQrText === null ? '二维码原文' : '二维码原文 · 待保存';
    $('edit-qr-text').textContent = shownText ?? '';
    $('manual-qr').replaceChildren(icon('edit'), shownText ? '编辑二维码原文' : '手动输入原文');
    $('edit-template-note').hidden = !editEntry?.templateQr || editQrText !== null;
    $('edit-legacy-note').hidden = !editEntry?.image;
    $('reuse-image').hidden = !editEntry?.image || editQrText !== null;
    const dateInfo = shownText && M.qrDate(shownText);
    $('edit-date').hidden = !dateInfo;
    $('edit-date-hint').hidden = !dateInfo;
    if (dateInfo) {
      const days = M.daysSince(dateInfo.iso);
      $('edit-date-hint').textContent = `当前生产日期 ${dateInfo.iso} · ${ageLabel(dateInfo.iso)}${days > 30 ? '。日期较旧时，可直接修改或到料号库批量更新。' : '。'}`;
    }
    editLock();
  }
  function fieldError(detail) { $('edit-error').textContent = detail; $('edit-error').hidden = !detail; }
  function editLock() {
    for (const id of ['delete-code', 'manual-qr', 'edit-date', 'pick-image', 'reuse-image', 'edit-close']) $(id).disabled = editBusy || imageBusy;
    $('save-code').disabled = editBusy || imageBusy || previewState !== 'ready';
    const status = $('edit-qr-status');
    const message = imageBusy ? '正在读取并识别二维码…'
      : previewState === 'loading' ? '正在生成预览…'
        : editQrText !== null && previewState === 'ready' ? '预览已生成。核对无误后，点「保存料号」。' : '';
    if (status.textContent !== message) status.textContent = message;
  }
  function openEdit(entry, suggest = '', note = '') {
    if (!loaded || editDialog.open || catalogBusy) return;
    editEntry = entry; editQrText = null;
    $('edit-title').textContent = entry ? '编辑料号' : '新增料号';
    $('edit-code').value = entry?.code || suggest;
    $('edit-note').value = entry?.note ?? note;
    $('edit-aliases').value = entry?.aliases.join(', ') || '';
    $('delete-code').hidden = !entry;
    fieldError(''); previewEdit(); editDialog.showModal();
  }
  editDialog.addEventListener('cancel', e => { if (editBusy || imageBusy) e.preventDefault(); });
  editDialog.addEventListener('close', () => { releaseEdit(); editEntry = editQrText = null; });
  $('edit-close').onclick = () => editDialog.close();
  const manualDialog = $('manual-qr-dialog');
  const manualText = $('manual-qr-text');
  let rawManualText = '', manualRevision = 0;
  function fillManual(text) { manualRevision++; rawManualText = text; manualText.value = text; }
  function manualError(message, invalid = false) {
    const error = $('manual-qr-error'); error.textContent = message; error.hidden = !message;
    manualText.setAttribute('aria-describedby', message ? 'manual-qr-help manual-qr-error' : 'manual-qr-help');
    if (invalid) manualText.setAttribute('aria-invalid', 'true'); else manualText.removeAttribute('aria-invalid');
  }
  $('manual-qr').onclick = () => {
    if (editBusy || imageBusy || manualDialog.open) return;
    const currentText = shownQrText();
    fillManual(currentText ?? ''); manualError('');
    $('manual-qr-help').textContent = currentText
      ? '已带入当前原文，可直接改日期或批次。请按新标签核对大小写、空格和符号。'
      : '可键入或粘贴完整原文。请核对大小写、空格和 # 等符号。';
    manualDialog.showModal(); manualText.focus();
  };
  $('edit-date').onclick = () => openManualDate(editEntry, shownQrText(), $('edit-date'));
  manualDialog.addEventListener('close', () => { if (!manualDialog.open) fillManual(''); });
  $('manual-qr-cancel').onclick = () => manualDialog.close();
  manualText.oninput = () => {
    manualRevision++; rawManualText = M.updateQrText(rawManualText, manualText.value); manualError('');
  };
  manualText.addEventListener('paste', e => {
    if (manualText.selectionStart !== 0 || manualText.selectionEnd !== manualText.value.length) return;
    const text = e.clipboardData?.getData('text/plain');
    if (text) { e.preventDefault(); fillManual(text); manualError(''); }
  });
  $('manual-qr-paste').onclick = async () => {
    const revision = manualRevision;
    const text = await paste();
    if (!manualDialog.open || revision !== manualRevision) return;
    if (text) { fillManual(text); manualError(''); manualText.focus(); }
    else manualError('剪贴板没有可用文本，可直接键入原文。');
  };
  $('manual-qr-form').onsubmit = e => {
    e.preventDefault();
    if (!manualDialog.open || !editDialog.open || editBusy || imageBusy) return;
    const text = M.updateQrText(rawManualText, manualText.value);
    if (!M.validQrText(text)) {
      const detail = !text ? '请输入二维码原文。'
        : /[\uD800-\uDFFF]/u.test(text) ? '原文包含无效字符，请核对后重新输入。'
          : `原文过长，二维码最多支持 ${M.MAX_QR_BYTES.toLocaleString('zh-CN')} 个 UTF-8 字节。`;
      manualError(detail, true); manualText.focus(); return;
    }
    manualDialog.close(); fieldError('');
    editQrText = text; previewEdit(); $('edit-qr-summary').focus();
  };
  function beginQr() {
    if (imageBusy || editBusy) return false;
    if (!native?.pickQrImage) { fieldError('请在 Android App 中识别二维码照片。'); return false; }
    imageBusy = true; editLock(); fieldError(''); return true;
  }
  $('pick-image').onclick = () => { if (beginQr()) native.pickQrImage(); };
  $('reuse-image').onclick = async () => {
    if (!editEntry?.image || !beginQr()) return;
    try {
      const encoded = await dataURL(editEntry.image);
      native.recognizeSavedQr(encoded.slice(encoded.indexOf(',') + 1));
    } catch { window.partFlowQrResult(null, '无法读取已存原图，原图未更改。'); }
  };
  window.partFlowQrResult = (text, error) => {
    if (!imageBusy || !editDialog.open) return;
    imageBusy = false; editLock();
    if (M.validQrText(text)) { editQrText = text; previewEdit(); }
    else if (error || text !== null) fieldError(error || '二维码内容无法保存。');
    $('pick-image').focus({preventScroll: true});
  };
  function typeOf(bytes) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
    return '';
  }
  async function prepareImage(file) {
    if (file.size < 12 || file.size > M.MAX_IMAGE) throw new Error('请选择不超过 8 MB 的 PNG、JPG 或 WebP 图片。');
    const type = typeOf(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!type) throw new Error('图片格式不支持，请选择 PNG、JPG 或 WebP 原图。');
    const image = file.slice(0, file.size, type);
    const url = URL.createObjectURL(image);
    const preview = new Image();
    try {
      preview.src = url; await preview.decode();
      if (preview.naturalWidth < 12 || preview.naturalHeight < 12) throw new Error();
      const scale = Math.min(1, 144 / Math.max(preview.naturalWidth, preview.naturalHeight));
      const canvas = make('canvas'); canvas.width = Math.max(1, Math.round(preview.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(preview.naturalHeight * scale));
      canvas.getContext('2d').drawImage(preview, 0, 0, canvas.width, canvas.height);
      const thumb = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      return {image, thumb};
    } catch { throw new Error('图片无法读取，或尺寸太小。请换一张清晰原图。'); }
    finally { URL.revokeObjectURL(url); }
  }
  function makeEntry(codeValue, note, aliasList, qrText, legacy = null) {
    const code = M.codeOf(codeValue);
    if (!M.codePattern.test(code)) throw new Error('请输入有效料号：1–64 个大写英数字，可含 . _ / -。');
    const aliases = Array.from(new Set(aliasList.map(M.codeOf))).filter(key => key && key !== code);
    if (aliases.length > 8 || aliases.some(key => !M.codePattern.test(key))) throw new Error('别名格式与料号相同，最多 8 个。');
    if (typeof note !== 'string' || note.length > 100) throw new Error('备注最多 100 个字符。');
    if (qrText !== null && !M.validQrText(qrText)) throw new Error(`料号 ${code} 的二维码文本无效或过长。`);
    const entry = {code, note: note.trim(), aliases, qrText};
    if (qrText === null && legacy?.image) Object.assign(entry, {image: legacy.image, thumb: legacy.thumb});
    if (qrText && legacy?.templateQr && qrText === legacy.qrText) entry.templateQr = true;
    return entry;
  }
  function orderImpact(nextIndex) {
    return cursor > 0 && job?.items.some(({code}) => {
      const before = resolvePart(code); const after = M.resolvePart(code, nextIndex);
      if (before?.code !== after?.code || before?.image !== after?.image) return true;
      if ((before?.qrText ?? null) === (after?.qrText ?? null)) return false;
      // Correcting a generated template's part number does not change which item is mapped.
      if (before?.templateQr && after?.templateQr) return false;
      // A date-only refresh keeps the same part and vendor, so the current list progress stays valid.
      const beforeDate = before?.qrText && M.qrDate(before.qrText);
      const afterDate = after?.qrText && M.qrDate(after.qrText);
      if (beforeDate && afterDate && beforeDate.part === afterDate.part && beforeDate.vendor === afterDate.vendor) return false;
      // Replacing a label with another box of the same part and vendor does not change list progress.
      const family = entryTemplate(before)?.family;
      return !family || family !== entryTemplate(after)?.family;
    });
  }
  async function commitCatalog(entries, change, confirmation) {
    const impact = orderImpact(M.index(entries));
    const warning = '这次修改会重置当前清单的 App 扫码进度，不会撤销现场系统记录。';
    if (confirmation) {
      const {title, message, action, destructive} = confirmation;
      if (!await ask(title, impact ? `${message}${warning}` : message, action, destructive)) return false;
    } else if (impact && !await ask('料号映射会影响当前清单', warning, '继续并重置')) return false;
    if (impact) {
      if (!persistJob(job, 0, freshSerials())) return false;
      cursor = 0;
    }
    try { await tx('readwrite', change); }
    catch { invalidate('queue', 'library', 'scan'); throw new Error('无法保存料号库，请检查本机剩余存储空间。'); }
    setCatalog(entries); return true;
  }
  $('edit-form').onsubmit = async e => {
    e.preventDefault(); if (editBusy || imageBusy || catalogBusy || manualDialog.open || previewState !== 'ready') return;
    editBusy = true; editLock(); fieldError('');
    try {
      const aliases = $('edit-aliases').value.normalize('NFKC').split(/[,、]/);
      const entry = makeEntry($('edit-code').value, $('edit-note').value, aliases, editQrText ?? editEntry?.qrText ?? null, editQrText === null ? editEntry : null);
      const oldCode = editEntry?.code;
      const entries = [...catalog.values()];
      const index = entries.findIndex(item => item.code === oldCode);
      if (index < 0) entries.push(entry); else entries[index] = entry;
      if (await commitCatalog(entries, s => { if (oldCode && oldCode !== entry.code) s.delete(oldCode); s.put(entry); })) {
        editDialog.close(); tell(hasQr(entry) ? '已保存料号和二维码。' : '已保存料号，稍后可添加二维码。');
        if (page === 'library') focusCatalog(entry.code);
        else $('job-heading')?.focus({preventScroll: true});
      }
    } catch (err) { fieldError(err.message); }
    finally { editBusy = false; editLock(); }
  };
  $('delete-code').onclick = async () => {
    if (!editEntry || editBusy || imageBusy || catalogBusy) return;
    editBusy = true; editLock(); fieldError('');
    try {
      const code = editEntry.code;
      if (await commitCatalog([...catalog.values()].filter(e => e.code !== code), s => s.delete(code), {
        title: `删除 ${code}？`, message: '这会删除本机的料号、别名和二维码。', action: '删除料号', destructive: true
      })) {
        editDialog.close(); tell('已删除料号。');
        if (page === 'library') focusCatalog();
        else $('job-heading')?.focus({preventScroll: true});
      }
    } catch (err) { fieldError(err.message); }
    finally { editBusy = false; editLock(); }
  };
  const batchDialog = $('batch-dialog'), batchText = $('batch-text');
  function renderBatchTools() {
    const active = page === 'library' && batchMode;
    $('batch-tools').hidden = !active;
    $('batch-toggle').textContent = active ? '完成管理' : '批量管理';
    $('batch-toggle').setAttribute('aria-expanded', String(active));
    $('batch-toggle').disabled = $('add-code').disabled = $('date-all').disabled = !loaded || catalogBusy || !catalog.size;
    $('add-code').hidden = active;
    const count = selectedCodes.size;
    const visibleSelected = visibleCodes.filter(code => selectedCodes.has(code)).length;
    $('batch-count').textContent = `已选 ${count} 条${count > visibleSelected ? `（${count - visibleSelected} 条不在当前结果）` : ''}`;
    $('batch-select-visible').disabled = catalogBusy || !visibleCodes.length || visibleSelected === visibleCodes.length;
    $('batch-unselect').disabled = catalogBusy || !count;
    $('batch-dates').disabled = catalogBusy || !count;
    $('batch-delete').disabled = catalogBusy || !count;
    $('batch-clear').disabled = catalogBusy || !catalog.size;
    for (const id of ['batch-restore', 'batch-add', 'batch-add-cancel', 'batch-apply']) $(id).disabled = catalogBusy;
    batchText.readOnly = catalogBusy;
    for (const check of $('catalog').querySelectorAll('.batch-check')) check.disabled = catalogBusy;
  }
  function toggleBatch(value) {
    if (!loaded || catalogBusy) return;
    batchMode = value; selectedCodes.clear(); renderCatalog(); syncCatalogTop(); renderCatalogWindow(); $('batch-toggle').focus();
  }
  function checkVisible() {
    for (const check of $('catalog').querySelectorAll('.batch-check')) check.checked = selectedCodes.has(check.closest('[data-code]').dataset.code);
    renderBatchTools();
  }
  $('batch-toggle').onclick = () => toggleBatch(!batchMode);
  $('batch-select-visible').onclick = () => { visibleCodes.forEach(code => selectedCodes.add(code)); checkVisible(); $('batch-delete').focus({preventScroll: true}); };
  $('batch-unselect').onclick = () => { selectedCodes.clear(); checkVisible(); ($('batch-select-visible').disabled ? $('batch-add') : $('batch-select-visible')).focus({preventScroll: true}); };
  async function bulkDelete(all) {
    if (!loaded || catalogBusy) return;
    const codes = all ? new Set(catalog.keys()) : new Set(selectedCodes);
    if (!codes.size) return;
    setCatalogBusy(true);
    try {
      const remaining = [...catalog.values()].filter(entry => !codes.has(entry.code));
      const saved = await commitCatalog(remaining, s => { if (all) s.clear(); else for (const code of codes) s.delete(code); }, {
        title: all ? `清空整个料号库（${codes.size} 条）？` : `删除选中的 ${codes.size} 条料号？`,
        message: all ? '即使正在筛选，也会删掉整个本机库及其中的别名和二维码。可恢复内置数据，但自定义资料须从备份导入。' : '所选条目的别名和二维码也会一并移除。',
        action: all ? '清空料号库' : '删除所选', destructive: true
      });
      if (saved) { selectedCodes.clear(); tell(`已删除 ${codes.size} 条料号。`); }
    } catch (err) { await ask('未能删除料号', err.message, '知道了'); }
    finally { setCatalogBusy(false); (all && catalog.size ? $('batch-clear') : selectedCodes.size ? $('batch-delete') : $('batch-add')).focus({preventScroll: true}); }
  }
  $('batch-delete').onclick = () => bulkDelete(false);
  $('batch-clear').onclick = () => bulkDelete(true);
  $('batch-restore').onclick = async () => {
    if (!loaded || catalogBusy) return;
    setCatalogBusy(true);
    try {
      const {writes, added, filled, conflicts} = M.presetChanges(catalog, true);
      if (!writes.length) { tell(conflicts ? `没有可恢复的内置条目，${conflicts} 条料号或别名有冲突。` : '内置料号已齐全。'); return; }
      const merged = new Map(catalog); for (const entry of writes) merged.set(entry.code, entry);
      const summary = `新增 ${added} 条、补码 ${filled} 条${conflicts ? `，跳过 ${conflicts} 条冲突` : ''}`;
      if (await commitCatalog([...merged.values()], s => { for (const entry of writes) s.put(entry); }, {
        title: '恢复内置料号和二维码？', message: `${summary}。不会替换已有的二维码、别名或备注。`, action: '恢复内置'
      })) tell(`已恢复：${summary}。`);
    } catch (err) { await ask('恢复失败', err.message, '知道了'); }
    finally { setCatalogBusy(false); $('batch-restore').focus({preventScroll: true}); }
  };
  function batchError(text) {
    $('batch-error').textContent = text; $('batch-error').hidden = !text;
    batchText.setAttribute('aria-describedby', text ? 'batch-help batch-error' : 'batch-help');
    if (text) batchText.setAttribute('aria-invalid', 'true'); else batchText.removeAttribute('aria-invalid');
  }
  $('batch-add').onclick = () => { if (!catalogBusy) { batchText.value = ''; batchError(''); batchDialog.showModal(); } };
  $('batch-add-cancel').onclick = () => batchDialog.close();
  batchDialog.addEventListener('cancel', e => { if (catalogBusy) e.preventDefault(); });
  batchText.oninput = () => batchError('');
  $('batch-form').onsubmit = async e => {
    e.preventDefault(); if (!loaded || catalogBusy || !batchDialog.open) return;
    batchError(''); setCatalogBusy(true);
    let done = false;
    try {
      const rows = M.batchRows(batchText.value, catalog, lookup);
      const merged = new Map(catalog), writes = [];
      let added = 0, updated = 0, skipped = 0;
      for (const row of rows) {
        const existing = lookup.get(row.code);
        if (existing && existing.code !== row.code) throw new Error(`${row.code} 是 ${existing.code} 的别名，请改用主料号。`);
        if (existing && !row.note && !row.qrText) { skipped++; continue; }
        if (existing) updated++; else added++;
        const entry = makeEntry(row.code, row.note || existing?.note || '', existing?.aliases || [], row.qrText || existing?.qrText || null, row.qrText ? null : existing);
        writes.push(entry); merged.set(entry.code, entry);
      }
      const summary = `新增 ${added} 条、更新 ${updated} 条${skipped ? `，跳过 ${skipped} 条已存在的料号` : ''}`;
      if (!writes.length || await commitCatalog([...merged.values()], s => { for (const entry of writes) s.put(entry); }, {
        title: '应用这批修改？', message: `${summary}。同名料号仅更新本次填写的备注和二维码，现有别名保留。`, action: '应用修改'
      })) { done = true; batchDialog.close(); tell(`${summary}。`); }
    } catch (err) { batchError(err.message); }
    finally { setCatalogBusy(false); if (done) $('batch-add').focus({preventScroll: true}); else if (batchDialog.open) batchText.focus(); }
  };
  const dateDialog = $('date-dialog'), dateValue = $('date-value');
  let dateMode = 'batch', dateWindow = 30, dateThreshold = 30;
  let dateTargets = [], dateRows = [], dateTrigger = null, dateBusy = false, manualBase = '';
  const dateBaseText = entry => latestQrText(entry) ?? entry.qrText;
  function dateError(text) {
    $('date-error').textContent = text; $('date-error').hidden = !text;
    dateValue.setAttribute('aria-describedby', text ? 'date-help date-error' : 'date-help');
    if (text) dateValue.setAttribute('aria-invalid', 'true'); else dateValue.removeAttribute('aria-invalid');
  }
  function setSegment(group, active) {
    for (const button of group.querySelectorAll('.seg-btn')) button.setAttribute('aria-pressed', String(button === active));
  }
  function setDateLock(value) {
    dateBusy = value;
    for (const button of dateDialog.querySelectorAll('button')) button.disabled = value;
    dateValue.disabled = value;
    if (!value && dateDialog.open) {
      if (dateMode === 'batch') updateBatchDates(); else renderManualDate();
    }
  }
  function openBatchDates(entries, trigger, scope) {
    if (!loaded || catalogBusy || dateDialog.open) return;
    dateMode = 'batch'; dateTargets = [...entries]; dateRows = []; dateTrigger = trigger || document.activeElement;
    $('date-manual').hidden = true; $('date-batch').hidden = false; $('date-reroll').hidden = false;
    $('date-apply-label').textContent = '应用新日期';
    $('date-title').textContent = scope === 'all' ? '更新全部生产日期' : '更新所选生产日期';
    $('date-help').textContent = `${scope === 'all' ? '为料号库中的' : '为选中的'} ${dateTargets.length} 条料号检查生产日期。只改 #T 后的日期，新日期只会比原日期更近；零件号、序号和供应商保持不变。`;
    $('date-window').querySelectorAll('.seg-btn').forEach(button => button.onclick = () => {
      if (dateBusy) return;
      setSegment($('date-window'), button); dateWindow = Number(button.dataset.window); updateBatchDates();
    });
    $('date-threshold').querySelectorAll('.seg-btn').forEach(button => button.onclick = () => {
      if (dateBusy) return;
      setSegment($('date-threshold'), button);
      dateThreshold = button.dataset.threshold === 'all' ? 'all' : Number(button.dataset.threshold);
      updateBatchDates();
    });
    setSegment($('date-window'), $('date-window').querySelector('[data-window="30"]'));
    setSegment($('date-threshold'), $('date-threshold').querySelector('[data-threshold="30"]'));
    dateWindow = 30; dateThreshold = 30; dateError(''); updateBatchDates();
    dateDialog.showModal();
    requestAnimationFrame(() => $('date-window').querySelector('[aria-pressed="true"]')?.focus({preventScroll: true}));
  }
  function updateBatchDates() {
    if (dateMode !== 'batch') return;
    const threshold = dateThreshold === 'all' ? null : Number(dateThreshold);
    const plan = M.datePlan(dateTargets, {thresholdDays: threshold, windowDays: dateWindow, textOf: dateBaseText});
    dateRows = plan.rows;
    const list = $('date-preview'); list.replaceChildren();
    for (const row of plan.rows.slice(0, 120)) {
      const li = make('li');
      const details = make('div', 'date-item');
      details.append(make('strong', 'mono date-code', row.entry.code));
      if (row.entry.note) details.append(make('span', 'tiny', row.entry.note));
      const shift = make('div', 'date-shift');
      shift.append(make('span', 'date-old', row.oldIso), make('span', 'date-arrow', '→'),
        make('span', 'date-new', row.iso), make('span', 'tiny', ageLabel(row.iso)));
      li.append(details, shift); list.append(li);
    }
    const count = plan.rows.length;
    $('date-count').textContent = count ? `将更新 ${count} 条` : '没有需要更新的日期';
    $('date-count').className = `badge ${count ? 'badge-ok' : 'badge-warn'}`;
    const skipped = [plan.tooNew && `${plan.tooNew} 条较新`, plan.noDate && `${plan.noDate} 条无日期或格式不支持`, plan.unchanged && `${plan.unchanged} 条已是最新，无法再前移`].filter(Boolean);
    const notes = [];
    if (skipped.length) notes.push(`跳过 ${skipped.join('、')}。`);
    if (count > 120) notes.push(`预览显示前 120 条，其余同样按范围更新。`);
    if (!count && !plan.candidates) notes.push('所选料号没有可识别的 #T 生产日期。需要带 #T 日期、#V 供应商的标签原文。');
    else if (!count && plan.unchanged && !plan.tooNew && !plan.noDate) notes.push('这些日期已经是今天，无法再前移；可手动修改单个料号。');
    else if (!count) notes.push('可放宽旧日期门槛，或选择「全部」后再更新。');
    $('date-preview-note').textContent = notes.join(' ');
    $('date-apply').disabled = dateBusy || !count;
    $('date-reroll').disabled = dateBusy || !plan.candidates;
  }
  function openManualDate(entry, base, trigger) {
    if (!base || dateDialog.open) return;
    const info = M.qrDate(base);
    if (!info) {
      fieldError('当前二维码没有可识别的生产日期，请用「手动输入原文」修改。');
      return;
    }
    dateMode = 'manual'; manualBase = base; dateTrigger = trigger || document.activeElement;
    $('date-title').textContent = '修改生产日期';
    $('date-help').textContent = `${entry?.code || '当前料号'} · 只改日期，零件号、序号和供应商保持不变。保存料号后才会写入料号库。`;
    $('date-manual').hidden = false; $('date-batch').hidden = true; $('date-reroll').hidden = true;
    $('date-apply-label').textContent = '应用日期';
    dateValue.max = M.todayIso(); dateValue.value = info.iso;
    dateError(''); renderManualDate();
    dateDialog.showModal();
    requestAnimationFrame(() => dateValue.focus({preventScroll: true}));
  }
  function renderManualDate() {
    if (dateMode !== 'manual') return;
    const iso = M.validIsoDate(dateValue.value), today = M.todayIso();
    const preview = $('date-manual-preview'); preview.replaceChildren();
    for (const button of dateDialog.querySelectorAll('.quick-date')) {
      button.setAttribute('aria-pressed', String(M.shiftIso(today, -Number(button.dataset.days)) === iso));
    }
    if (!iso) { dateError('请选择有效的生产日期。'); $('date-apply').disabled = true; return; }
    if (iso > today) { dateError('生产日期不能晚于今天。'); $('date-apply').disabled = true; return; }
    const info = M.qrDate(manualBase), next = M.withQrDate(manualBase, iso);
    if (!info || !next) { dateError('无法修改这个日期，请用「手动输入原文」。'); $('date-apply').disabled = true; return; }
    dateError('');
    const shift = make('div', 'date-shift');
    shift.append(make('span', 'date-old', info.iso), make('span', 'date-arrow', '→'),
      make('span', 'date-new', next ? iso : info.iso), make('span', 'tiny', ageLabel(iso)));
    preview.append(shift, make('pre', 'qr-text', next));
    if (info.iso === iso) preview.prepend(make('p', 'hint', '日期没有变化。'));
    $('date-apply').disabled = dateBusy;
  }
  async function applyDateRows() {
    if (dateBusy || !dateRows.length) return;
    setDateLock(true); dateError('');
    let done = false;
    try {
      const merged = new Map(catalog), writes = [];
      for (const row of dateRows) {
        const existing = catalog.get(row.entry.code);
        if (!existing || !M.validQrText(row.text)) continue;
        const next = {...existing, qrText: row.text};
        if (existing.templateQr) next.templateQr = true;
        writes.push(next); merged.set(next.code, next);
      }
      if (!writes.length) throw new Error('没有可保存的日期更改。');
      if (await commitCatalog([...merged.values()], s => { for (const entry of writes) s.put(entry); })) {
        done = true;
        dateDialog.close();
        tell(`已更新 ${writes.length} 条料号的生产日期。`);
      }
    } catch (err) { dateError(err.message || '无法保存日期更新，请检查本机存储空间。'); }
    finally { setDateLock(false); if (done) dateTrigger?.focus?.({preventScroll: true}); }
  }
  function applyManualDate() {
    const iso = M.validIsoDate(dateValue.value);
    if (!iso || iso > M.todayIso()) { dateError(!iso ? '请选择有效的生产日期。' : '生产日期不能晚于今天。'); return; }
    const next = M.withQrDate(manualBase, iso);
    if (!next || !editDialog.open) { dateError('无法应用日期，请重新打开编辑窗口。'); return; }
    dateDialog.close();
    editQrText = next; previewEdit(); $('edit-qr-summary').focus();
    tell('已填入新的生产日期，点「保存料号」后生效。');
  }
  $('date-all').onclick = () => openBatchDates([...catalog.values()], $('date-all'), 'all');
  $('batch-dates').onclick = () => {
    const entries = [...selectedCodes].map(code => catalog.get(code)).filter(Boolean);
    openBatchDates(entries, $('batch-dates'), 'selected');
  };
  $('date-close').onclick = $('date-cancel').onclick = () => { if (!dateBusy) dateDialog.close('cancel'); };
  dateDialog.addEventListener('cancel', event => { if (dateBusy) event.preventDefault(); });
  dateDialog.addEventListener('close', () => {
    dateRows = []; dateTargets = []; manualBase = '';
    if (!dateBusy) dateTrigger?.focus?.({preventScroll: true});
  });
  dateValue.oninput = renderManualDate;
  for (const button of dateDialog.querySelectorAll('.quick-date')) button.onclick = () => {
    if (dateBusy) return;
    dateValue.value = M.shiftIso(M.todayIso(), -Number(button.dataset.days));
    renderManualDate(); dateValue.focus();
  };
  $('date-reroll').onclick = () => { if (!dateBusy) updateBatchDates(); };
  $('date-form').onsubmit = event => {
    event.preventDefault();
    if (dateBusy || !dateDialog.open) return;
    if (dateMode === 'manual') applyManualDate(); else applyDateRows();
  };
  $('copy-prompt').onclick = async () => tell(await copy(promptText) ? '已复制提示词。' : '无法自动复制，可展开后手动选择。');
  function dataURL(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob);
    });
  }
  const BACKUP_ID = 'partflow.catalog/3';
  const BACKUP_IDS = new Set([BACKUP_ID, 'partflow.catalog/2', 'partflow.catalog/1']);
  const LEGACY_BACKUP_ID = 'partflow.catalog/1';
  function parseBackupSerials(value) {
    if (value == null) return {};
    const source = value && typeof value === 'object' && !Array.isArray(value) && value.batches ? value.batches : value;
    if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('备份中的发号记录格式有误。');
    const entries = Object.entries(source);
    if (entries.length > 5000) throw new Error('备份中的发号记录过多。');
    const batches = {};
    for (const [key, state] of entries) {
      if (typeof key !== 'string' || key.length > 200) throw new Error('备份中的发号记录格式有误。');
      const normalized = M.parseSerialState(state, Number.MAX_SAFE_INTEGER);
      if (!normalized) throw new Error('备份中的发号记录格式有误。');
      batches[key] = normalized;
    }
    return batches;
  }
  function exportSerialBatches() {
    const batches = {};
    for (const entry of catalog.values()) {
      const template = M.serialTemplate(entry.qrText, entry.note);
      const state = template && serials.batches[template.key];
      const normalized = state && M.parseSerialState(state, Number.MAX_SAFE_INTEGER);
      if (normalized) {
        if (normalized.latest && (normalized.latest.length !== template.width || !/^\d+$/.test(normalized.latest))) delete normalized.latest;
        batches[template.key] = normalized;
      }
    }
    return batches;
  }
  async function readBackup(file) {
    if (file.size > M.MAX_BACKUP) throw new Error('备份超过 64 MB，无法导入。');
    let parsed;
    try { parsed = JSON.parse(await file.text()); } catch { throw new Error('无法读取备份。请选择顺码导出的 JSON 文件。'); }
    if (!BACKUP_IDS.has(parsed?.format) || !Array.isArray(parsed.catalog) || parsed.catalog.length > 3000) throw new Error('不是受支持的顺码备份，或料号太多。');
    const batches = parseBackupSerials(parsed.serials);
    const items = [];
    for (const e of parsed.catalog) {
      if (typeof e?.code !== 'string' || typeof e.note !== 'string' || !Array.isArray(e.aliases) || e.aliases.length > 8 || e.aliases.some(a => typeof a !== 'string')) throw new Error('备份中的料号或别名格式有误。');
      const qrText = parsed.format === LEGACY_BACKUP_ID ? null : e.qrText;
      let legacy = null;
      if (e.image != null) {
        if (qrText !== null) throw new Error(`料号 ${e.code} 同时包含二维码文本和原图。`);
        const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(typeof e.image === 'string' ? e.image : '');
        if (!m || m[1].length > Math.ceil(M.MAX_IMAGE / 3) * 4) throw new Error(`料号 ${e.code} 的图片在备份中无效。`);
        let bytes;
        try { bytes = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)); }
        catch { throw new Error(`料号 ${e.code} 的图片在备份中损坏。`); }
        legacy = await prepareImage(new Blob([bytes]));
      }
      const item = makeEntry(e.code, e.note, e.aliases, qrText, legacy);
      if (qrText && e.templateQr === true) item.templateQr = true;
      items.push(item);
    }
    M.index(items); return {items, batches};
  }
  function setCatalogBusy(value) {
    catalogBusy = value;
    $('pick-backup').disabled = $('export').disabled = value || !loaded;
    renderBatchTools();
  }
  $('pick-backup').onclick = () => { if (!catalogBusy && loaded) $('backup-file').click(); };
  $('backup-file').onchange = async () => {
    const file = $('backup-file').files[0]; $('backup-file').value = '';
    if (!file || catalogBusy || !loaded) return;
    setCatalogBusy(true);
    try {
      const {items, batches: importedBatches} = await readBackup(file);
      const merged = new Map(catalog); let overlap = 0;
      for (const entry of items) { if (merged.has(entry.code)) overlap++; merged.set(entry.code, entry); }
      M.index(merged.values());
      if (!await ask(`导入 ${items.length} 个料号？`, `未出现在备份中的本机料号会保留。${overlap ? `备份将替换 ${overlap} 个同名料号的二维码、备注及别名。` : '没有同名料号。'} 发号记录会与本机合并，只向前推进。`, '合并导入')) return;
      if (await commitCatalog([...merged.values()], s => { for (const entry of items) s.put(entry); })) {
        const mergedBatches = M.mergeSerialBatches(serials.batches, importedBatches);
        if (!persistSerialBatches(mergedBatches)) throw new Error('料号已导入，但发号记录未能保存，请检查本机存储空间。');
        serials = {...serials, batches: mergedBatches};
        tell(`已导入 ${items.length} 个料号。`);
      }
    } catch (e) { await ask('导入失败', e.message || '未能导入备份。', '知道了'); }
    finally { setCatalogBusy(false); }
  };
  $('export').onclick = async () => {
    if (!loaded || catalogBusy) return;
    setCatalogBusy(true);
    try {
      const items = []; let size = 64;
      for (const entry of catalog.values()) {
        const {code, note, aliases, image} = entry;
        const item = JSON.stringify({code, note, aliases, qrText: latestQrText(entry) ?? null, ...(entry.templateQr ? {templateQr: true} : {}), ...(image ? {image: await dataURL(image)} : {})});
        size += new Blob([item]).size + 1;
        if (size > M.MAX_BACKUP) throw new Error('料号库备份超过 64 MB，可先把部分已存原图识别为文本码后再导出。');
        items.push(item);
      }
      const batches = exportSerialBatches();
      const serialPart = Object.keys(batches).length ? `,"serials":${JSON.stringify(batches)}` : '';
      const payload = [`{"format":"${BACKUP_ID}","catalog":[`, items.join(','), `]${serialPart}}`];
      const name = `partflow-${new Date().toISOString().slice(0, 10)}.json`;
      if (native) {
        if (!native.backupBegin()) throw new Error('无法创建临时备份，或已有备份等待保存。');
        try {
          for (const part of payload) {
            for (let i = 0; i < part.length;) {
              let end = Math.min(i + 131072, part.length);
              const tail = part.charCodeAt(end - 1);
              if (end < part.length && tail >= 0xD800 && tail <= 0xDBFF) end--;
              if (!native.backupAppend(part.slice(i, end))) throw new Error('无法写入临时备份。');
              i = end;
            }
          }
          if (!native.backupFinish(name)) throw new Error('无法打开保存窗口。');
        } catch (e) { native.backupAbort(); throw e; }
      } else {
        const url = URL.createObjectURL(new Blob(payload, {type: 'application/json'}));
        const a = make('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch (e) { await ask('导出失败', e.message || '未能导出料号库。', '知道了'); }
    finally { setCatalogBusy(false); }
  };
  async function init() {
    setCatalogBusy(false); invalidate('queue', 'library', 'scan');
    nav.measure();
    if (location.protocol.startsWith('http') && location.hostname !== 'partflow.invalid' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    try { db = await openDb(); const entries = await tx('readonly', s => s.getAll()); M.index(entries); loaded = true; setCatalog(entries); }
    catch { tell('无法打开本机料号库。请尝试重新打开 App。'); }
    finally { setCatalogBusy(false); }
  }
  init();
})();
