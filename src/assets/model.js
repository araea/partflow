(function (root) {
  'use strict';
  const HEADER = 'SORTQR/1';
  const MAX_TEXT = 60000;
  const MAX_ITEMS = 3000;
  const MAX_IMAGE = 8 * 1024 * 1024; // Legacy backup photos only.
  const MAX_QR_BYTES = 2330;
  function validQrText(text) {
    return typeof text === 'string' && text.length > 0 && text.length <= MAX_QR_BYTES
      && !/[\uD800-\uDFFF]/u.test(text) && new TextEncoder().encode(text).length <= MAX_QR_BYTES;
  }
  // The textarea uses LF. Keep original line endings outside the changed span.
  function updateQrText(raw, value) {
    if (!raw.includes('\r')) return value;
    const old = raw.replace(/\r\n?/g, '\n');
    if (old === value) return raw;
    const shared = Math.min(old.length, value.length);
    let prefix = 0, suffix = 0;
    while (prefix < shared && old[prefix] === value[prefix]) prefix++;
    while (suffix < shared - prefix && old.at(-1 - suffix) === value.at(-1 - suffix)) suffix++;
    const rawOffset = count => {
      let i = 0;
      while (count-- > 0) { if (raw[i] === '\r' && raw[i + 1] === '\n') i++; i++; }
      return i;
    };
    // Joining a lone CR to an LF must not collapse two visible newlines into one.
    const join = (a, b) => a + (a.endsWith('\r') && b.startsWith('\n') ? '\n' : '') + b;
    return join(join(raw.slice(0, rawOffset(prefix)), value.slice(prefix, value.length - suffix)), raw.slice(rawOffset(old.length - suffix)));
  }
  const labelVendors = new Map([['576075', '雾灯'], ['574452', '物产'], ['280088', '乔路铭']]);
  // Only these suppliers have a known date/serial layout. Anything else is left byte-for-byte alone.
  const labelSpecs = new Map([
    ['576075', {category: '雾灯', format: 'yymmdd', dateWidth: 6, serialWidth: 6}],
    ['574452', {category: '物产', format: 'yyyymmdd', dateWidth: 8, serialWidth: 5}],
    ['280088', {category: '乔路铭', format: 'slash', dateWidth: 0, serialWidth: 0}]
  ]);
  const labelSpec = vendor => labelSpecs.get(vendor) ?? null;
  const vendors = ['物产', '乔路铭'];
  const categories = ['雾灯', ...vendors];
  const labelFields = text => typeof text === 'string' && /^([ \t\r\n]*)([A-Za-z0-9._/-]+)#T(\d+(?:\/\d+){0,2})#V([A-Za-z0-9._/-]+)#([ \t\r\n]*)$/.exec(text);
  function parseSerialState(batch, max = 1e9) {
    if (!batch || typeof batch !== 'object' || Array.isArray(batch)) return null;
    const counter = value => typeof value === 'number' && Number.isInteger(value) ? value
      : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
    const start = counter(batch.start), count = counter(batch.count);
    if (!Number.isInteger(start) || !Number.isInteger(count) || start < 0 || count < 0) return null;
    if (start > max || start + count > max + 1) return null;
    return {
      start, count,
      swap: batch.swap === true && count > 0 && count % 2 === 0,
      ...(typeof batch.latest === 'string' && /^\d+$/.test(batch.latest) ? {latest: batch.latest} : {})
    };
  }
  // Merge two local stores without ever moving a counter backwards. Counters, not display text, decide.
  function mergeSerialBatches(local = {}, incoming = {}) {
    const merged = {};
    const keys = new Set([...Object.keys(local || {}), ...Object.keys(incoming || {})]);
    for (const key of keys) {
      const a = parseSerialState(local?.[key], Number.MAX_SAFE_INTEGER);
      const b = parseSerialState(incoming?.[key], Number.MAX_SAFE_INTEGER);
      if (!a) { if (b) merged[key] = b; continue; }
      if (!b) { merged[key] = a; continue; }
      const pick = b.start + b.count > a.start + a.count ? b : a;
      const latest = [a.latest, b.latest].filter(Boolean).sort((x, y) => Number(y) - Number(x))[0];
      merged[key] = {...pick, ...(latest ? {latest} : {})};
    }
    return merged;
  }
  // Change only the serial field, never the label's date, supplier, part ID or surrounding whitespace.
  function serialTemplate(text, note = '') {
    const match = labelFields(text);
    if (!match) return null;
    const [, leading, part, batch, vendor, trailing] = match;
    const spec = labelSpec(vendor);
    if (!spec || !spec.serialWidth) return null;
    // A note may narrow the accepted supplier, but it can never make an unknown vendor eligible.
    const category = catalogCategory(note);
    if (category && category !== spec.category) return null;
    const noteCategories = categories.filter(name => note.normalize('NFKC').includes(name));
    if (noteCategories.some(name => name !== spec.category)) return null;
    if (batch.length !== spec.dateWidth + spec.serialWidth || !/^\d+$/.test(batch)) return null;
    const date = batch.slice(0, spec.dateWidth), digits = batch.slice(spec.dateWidth);
    const parsed = numericQrDate(date, spec.dateWidth);
    if (!parsed || parsed.format !== spec.format || parsed.width !== spec.dateWidth) return null;
    return {
      key: `${part}#T${date}#V${vendor}#`, family: `${part}#V${vendor}#`,
      vendor, category: spec.category, date, digits, width: spec.serialWidth,
      max: 10 ** spec.serialWidth - 1,
      prefix: `${leading}${part}#T${date}`, suffix: `#V${vendor}#${trailing}`
    };
  }
  function issueSerial(template, previous, random = Math.random) {
    if (!template || !Number.isInteger(template.width) || !/^\d+$/.test(template.digits)) return null;
    const width = template.width, max = 10 ** width - 1;
    const labelStart = Number(template.digits);
    if (!Number.isInteger(labelStart) || labelStart < 0 || labelStart > max) return null;
    const stored = parseSerialState(previous, max);
    let start = stored?.start ?? labelStart;
    let count = stored?.count ?? 0;
    let swap = stored?.swap === true;
    // A new box can start ahead of the local counter. Never move backwards for an older label.
    if (labelStart > start + count) { start = labelStart; count = 0; swap = false; }
    const next = start + count;
    if (next > max) return null;
    // Use the label's number first. Then optionally swap each complete pair, never skipping a number permanently.
    const firstOfPair = count % 2 === 1;
    const swapNext = firstOfPair && next < max && randomUnit(random) < 0.5;
    const offset = swapNext ? 1 : (!firstOfPair && swap ? -1 : 0);
    const value = next + offset;
    if (value < 0 || value > max) return null;
    const digits = String(value).padStart(width, '0');
    return {
      text: template.prefix + digits + template.suffix, digits,
      sequence: {start, count: count + 1, swap: swapNext}
    };
  }
  const pad2 = value => String(value).padStart(2, '0');
  function validYmd(year, month, day) {
    if (![year, month, day].every(Number.isInteger)) return false;
    if (year < 1900 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const calendar = new Date(0);
    calendar.setUTCFullYear(year, month - 1, day);
    return calendar.getUTCMonth() === month - 1 && calendar.getUTCDate() === day;
  }
  const isoOf = (year, month, day) => `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
  function numericQrDate(token, expectedWidth = 0) {
    if (!/^\d+$/.test(token)) return null;
    const widths = expectedWidth ? [expectedWidth] : [8, 6];
    let found = null;
    for (const width of widths) {
      if (token.length < width) continue;
      const year = width === 8 ? Number(token.slice(0, 4)) : 2000 + Number(token.slice(0, 2));
      const month = Number(token.slice(width === 8 ? 4 : 2, width === 8 ? 6 : 4));
      const day = Number(token.slice(width === 8 ? 6 : 4, width));
      if (!validYmd(year, month, day)) continue;
      const candidate = {format: width === 8 ? 'yyyymmdd' : 'yymmdd', year, month, day, width};
      // For an unknown supplier a long numeric field can look valid both as YYYYMMDD and
      // YYMMDD. Refuse to guess instead of silently editing the wrong bytes.
      if (found && found.iso !== candidate.iso) return null;
      if (found && found.iso === candidate.iso) continue;
      found = {...candidate, iso: isoOf(year, month, day)};
    }
    return found;
  }
  function slashQrDate(token) {
    const parts = token.split('/');
    if (parts.length !== 3 || parts.some(part => !/^\d{1,4}$/.test(part))) return null;
    const [shortYear, month, day] = parts.map(Number);
    const yearWidth = parts[0].length;
    if (yearWidth !== 2 && yearWidth !== 4) return null;
    const year = yearWidth === 2 ? 2000 + shortYear : shortYear;
    if (!validYmd(year, month, day)) return null;
    return {
      format: 'slash', year, month, day, width: token.length, yearWidth,
      padMonth: parts[1].length === 2, padDay: parts[2].length === 2
    };
  }
  // Read the #T date even when the label has no serial field (for example Qiaoluming).
  function qrDate(text) {
    const match = labelFields(text);
    if (!match) return null;
    const [, leading, part, token, vendor] = match;
    const spec = labelSpec(vendor);
    // Parse the known supplier's date width first. A 12-digit fog label must never be read as a
    // YYYYMMDD date by accident when its first two serial digits happen to form a valid day.
    const expected = spec?.format === 'yyyymmdd' ? 8 : spec?.format === 'yymmdd' ? 6 : 0;
    const parsed = token.includes('/') ? slashQrDate(token) : numericQrDate(token, expected);
    if (!parsed) return null;
    const start = leading.length + part.length + 2;
    return {
      ...parsed, token, part, vendor, start,
      end: start + (parsed.format === 'slash' ? token.length : parsed.width),
      iso: isoOf(parsed.year, parsed.month, parsed.day)
    };
  }
  function validIsoDate(value) {
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(typeof value === 'string' ? value.trim() : '');
    if (!match) return null;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    return validYmd(year, month, day) ? isoOf(year, month, day) : null;
  }
  // Replace only the date token and keep serial digits, part number, vendor and whitespace.
  function withQrDate(text, value) {
    const info = qrDate(text), iso = validIsoDate(value);
    if (!info || !iso) return null;
    const [year, month, day] = iso.split('-').map(Number);
    let token;
    if (info.format === 'yymmdd') token = pad2(year % 100) + pad2(month) + pad2(day);
    else if (info.format === 'yyyymmdd') token = String(year).padStart(4, '0') + pad2(month) + pad2(day);
    else token = `${info.yearWidth === 2 ? pad2(year % 100) : String(year).padStart(4, '0')}/${info.padMonth ? pad2(month) : month}/${info.padDay ? pad2(day) : day}`;
    const next = text.slice(0, info.start) + token + text.slice(info.end);
    // Re-parse before returning: a date edit must never shift the part, vendor or serial boundary.
    const check = qrDate(next);
    return check && check.iso === iso && check.part === info.part && check.vendor === info.vendor &&
      check.start === info.start ? next : null;
  }
  function todayIso(now = new Date()) {
    return isoOf(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }
  function daysSince(iso, now = new Date()) {
    const value = validIsoDate(iso);
    if (!value) return null;
    return dayNumber(todayIso(now)) - dayNumber(value);
  }
  function shiftIso(iso, days) {
    const value = validIsoDate(iso);
    if (!value || !Number.isInteger(days)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const calendar = new Date(0);
    calendar.setUTCFullYear(year, month - 1, day + days);
    return isoOf(calendar.getUTCFullYear(), calendar.getUTCMonth() + 1, calendar.getUTCDate());
  }
  const dayNumber = iso => Math.floor(Date.UTC(...iso.split('-').map((part, i) => i === 1 ? Number(part) - 1 : Number(part))) / 86400000);
  function randomUnit(random) {
    const value = Number(random());
    return Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999999) : 0;
  }
  // Spread new dates across the chosen window instead of putting every material on one day.
  function datePlan(entries, options = {}) {
    const {today = new Date(), thresholdDays = 30, windowDays = 30, random = Math.random, textOf = entry => entry?.qrText} = options;
    const nowIso = todayIso(today), nowDay = dayNumber(nowIso);
    const span = Math.max(0, Math.floor(Number(windowDays) || 0));
    const groups = [];
    let noDate = 0, tooNew = 0;
    for (const entry of entries) {
      if (!entry) continue;
      const text = textOf(entry);
      const info = typeof text === 'string' ? qrDate(text) : null;
      if (!info) { noDate++; continue; }
      const age = nowDay - dayNumber(info.iso);
      if (thresholdDays !== null && thresholdDays !== undefined && age <= thresholdDays) { tooNew++; continue; }
      groups.push({entry, info, text, age});
    }
    if (!groups.length) return {rows: [], candidates: 0, noDate, tooNew, unchanged: 0, windowDays: span, today: nowIso};
    const pool = [];
    for (let copy = 0, copies = Math.ceil(groups.length / (span + 1)); copy < copies; copy++) {
      for (let offset = 0; offset <= span; offset++) pool.push(offset);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(randomUnit(random) * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const rows = [];
    let unchanged = 0;
    for (const {entry, info, text, age} of groups) {
      // Refresh means "move forward": never replace a label with an older or identical date.
      const limit = Math.min(span, age - 1);
      if (limit < 0) { unchanged++; continue; }
      let offset = null;
      const pick = pool.findIndex(value => value <= limit);
      if (pick >= 0) { offset = pool[pick]; pool.splice(pick, 1); }
      for (let attempt = 0; offset === null && attempt < 16; attempt++) {
        offset = Math.floor(randomUnit(random) * (limit + 1));
      }
      if (offset === null) { unchanged++; continue; }
      const iso = shiftIso(nowIso, -offset), next = withQrDate(text, iso);
      if (!next) { noDate++; continue; }
      rows.push({entry, text: next, oldIso: info.iso, iso, daysAgo: offset, age});
    }
    return {rows, candidates: groups.length, noDate, tooNew, unchanged, windowDays: span, today: nowIso};
  }
  const MAX_BACKUP = 64 * 1024 * 1024;
  const codePattern = /^[A-Z0-9][A-Z0-9._/-]{0,63}$/;
  // NFKC is only needed when the text contains compatibility characters; ASCII, CJK unified
  // ideographs and the middle dot are already NFKC-stable, so the common path skips normalize().
  const NFKC_STABLE = /^[\x20-\x7E\u3400-\u9FFF\u00B7]*$/;
  const codeOf = (s) => { const t = String(s); return (NFKC_STABLE.test(t) ? t : t.normalize('NFKC')).trim().toUpperCase(); };
  const SAMPLE = `SORTQR/1
RANGE 1-48
6608509493G79 | 11 | 1,3,5,11,15,17,31,35,37,41,47
6608509493J16 | 2 | 10,14
6608509494I66 | 3 | 19,21,25
6608509494G79 | 11 | 2,4,6,12,16,18,32,36,38,42,48
6608509493I66 | 3 | 20,22,26
6608509493K34 | 8 | 7,23,27,29,33,39,43,45
6608509494K34 | 8 | 8,24,28,30,34,40,44,46
6608509494J16 | 2 | 9,13`;
  const FOG_CODES = `9494I66 9493I66 9494K34 9493K34 9494G79 9493G79 9494C49 9493C49 9494E62 9493E62 9494C34 9493C34 9494J16 9493J16 9494GC4 9493GC4 3261 3262 3263 3264`.split(' ');
  const knownAliases = new Map(SAMPLE.split('\n').slice(2).map(line => {
    const full = line.split(' | ')[0];
    return [full.slice(6), full];
  }));
  // Preserve the local label originals and the two originals provided for the supplier formats.
  const seedLabels = new Map(Object.entries({
    '3261': '6608763261#T261011000043#V576075#',
    '3264': '66087632614#T261012000080#V576075#',
    '9493C34': 'P6608509493C34#T261118000467#V576075#',
    '9493C49': 'P6608509493C49#T261124000537#V576075#',
    '9493E62': 'P6608509493E62#T261006000037#V576075#',
    '9493G79': 'P6608509493G79#T261106000303#V576075#',
    '9493I66': 'P6608509493I66#T261124000708#V576075#',
    '9493J16': 'P6608509493J16#T261118000628#V576075#',
    '9493K34': 'P6608509493K34#T261128001110#V576075#',
    '9494C34': 'P6608509494C34#T261106000017#V576075#',
    '9494C49': 'P6608509494C49#T261122000567#V576075#',
    '9494E62': 'P6608509494E62#T261006000085#V576075#',
    '9494G79': 'P6608509494G79#T261124000809#V576075#',
    '9494I66': 'P6608509494I66#T261105000269#V576075#',
    '9494J16': 'P6608509494J16#T261108000552#V576075#',
    '9494K34': 'P6608509494K34#T261126000887#V576075#',
    '2495BD7': 'P6608382495BD7#T2026112602626#V574452#',
    '2826BD7': 'P6608692826BD7#T2026/10/5#V280088#'
  }));
  function seedWithLabel(code, note, aliases = []) {
    const original = seedLabels.get(code);
    if (original) return {code, note, aliases, qrText: original};
    const sampleCode = note === '物产' ? '2495BD7' : note === '乔路铭' ? '2826BD7' : code.length === 4 ? '3261' : '9493C49';
    const sample = seedLabels.get(sampleCode);
    const cut = sample.indexOf('#');
    // Supplier templates keep the part number as a placeholder until a full part number is matched from a list.
    const vendorTemplate = note === '物产' || note === '乔路铭';
    let qrText = vendorTemplate
      ? `P${code}${sample.slice(cut)}`
      : sample.slice(0, cut - sampleCode.length) + code + sample.slice(cut);
    const template = serialTemplate(qrText, note);
    if (template) {
      // Stable pseudo-random starts so reinstalling/restoring doesn't change the embedded templates.
      let hash = 2166136261;
      for (const char of template.key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
      const width = template.width;
      // Daily label runs stay in a realistic four-digit range, even though the field is wider.
      const start = 1 + (hash >>> 0) % 9999;
      qrText = template.prefix + String(start).padStart(width, '0') + template.suffix;
    }
    return {code, note, aliases, qrText, templateQr: true};
  }
  const fogSeeds = () => FOG_CODES.map(code => seedWithLabel(code, '雾灯', knownAliases.has(code) ? [knownAliases.get(code)] : []));
  const positions = ['右后', '左后', '右前', '左前'];
  const colors = [['BD7', '黑'], ['E69', '红'], ['K48', '棕']];
  // Lists are grouped the way the supplier ships them: one direction per list.
  const partGroups = {
    '轮眉后段': {part: '轮眉后段', positions: ['右后', '左后']},
    '轮眉前段·后': {part: '轮眉前段', positions: ['右后', '左后']},
    '轮眉前段·前': {part: '轮眉前段', positions: ['右前', '左前']},
    '门下': {part: '门下', positions: ['右后', '左后', '右前', '左前']}
  };
  // Keep the four digits as strings: leading zeroes are part of the tail.
  const vendorParts = new Map();
  for (const [variant, palette, parts] of [
    ['普通色', colors, [
      ['轮眉后段', '轮眉后段', '3006/2827 3007/2828'],
      ['轮眉前段（非P）', '轮眉前段·后', '3008/2829 3009/2830'],
      ['轮眉前段（非P）', '轮眉前段·前', '3005/2831 3004/2832'],
      ['门下', '门下', '2493/2823 2494/2824 2495/2825 2496/2826']
    ]],
    ['杠P · 仅黑色', colors.slice(0, 1), [
      ['轮眉后段', '轮眉后段', '0425/3879 0426/3877'],
      ['轮眉前段', '轮眉前段·后', '0424/3880 0427/3878'],
      ['轮眉前段', '轮眉前段·前', '0092/3882 0094/3881'],
      ['门下', '门下', '6819/3873 6821/3874 6824/3875 6832/3876']
    ]]
  ]) {
    for (const [part, group, pairs] of parts) pairs.split(' ').forEach((pair, i) => {
      const position = partGroups[group].positions[i];
      pair.split('/').forEach((prefix, v) => {
        for (const [suffix, color] of palette) {
          const short = prefix + suffix;
          vendorParts.set(short, {
            vendor: vendors[v], variant, label: `${part} · ${position} · ${color}`, order: vendorParts.size,
            short, part, group, position, color
          });
        }
      });
    });
  }
  const vendorDetails = code => vendorParts.get(code);
  const codeMeta = code => {
    const upper = codeOf(code);
    let found;
    for (const [short, meta] of vendorParts) {
      if (upper !== short && !(upper.endsWith(short) && /^(?:P)?\d*$/i.test(upper.slice(0, -short.length)))) continue;
      if (!found || short.length > found.short.length) found = meta;
    }
    return found;
  };
  const vendorCode = (group, variant, position, vendor, color) => {
    for (const [short, meta] of vendorParts) {
      if (meta.group === group && meta.variant === variant && meta.position === position &&
          meta.vendor === vendor && meta.color === color) return short;
    }
  };
  const listText = (first, last, rows) => [HEADER, `RANGE ${first}-${last}`,
    ...rows.map(([code, slots]) => `${code} | ${slots.length} | ${slots.join(',')}`)].join('\n');
  // Generate the sibling direction lists for the same supplier group and part.
  function relatedLists(items, first, last) {
    const sorted = [...items].sort((a, b) => a.slot - b.slot);
    const unknown = [], metas = [];
    for (const item of sorted) {
      const meta = codeMeta(item.code);
      if (meta) metas.push(meta); else unknown.push(item.code);
    }
    if (unknown.length) return {reason: `无法对应方向：${unknown.slice(0, 4).join('、')}${unknown.length > 4 ? ' 等' : ''}。`};
    if (!metas.length) return {reason: '清单中没有物产或乔路铭的零件号。'};
    const groups = new Set(metas.map(meta => meta.group));
    const directions = new Set(metas.map(meta => meta.position));
    if (groups.size !== 1) return {reason: '清单包含多个部位，不能自动生成同类单。'};
    if (directions.size !== 1) return {reason: '清单包含多个方向，不能自动生成同类单。'};
    const group = metas[0].group, direction = metas[0].position;
    const info = partGroups[group];
    if (!info?.positions.includes(direction)) return {reason: '清单方向与部位不匹配，不能自动生成同类单。'};
    const companions = [];
    for (const target of info.positions) {
      if (target === direction) continue;
      const rows = new Map();
      let missing = '';
      for (const item of sorted) {
        const meta = codeMeta(item.code);
        const short = vendorCode(group, meta.variant, target, meta.vendor, meta.color);
        if (!short) { missing = `${meta.vendor} ${meta.color} ${meta.part}`; break; }
        const prefix = item.code.slice(0, item.code.length - meta.short.length);
        const code = prefix + short;
        if (!rows.has(code)) rows.set(code, []);
        rows.get(code).push(item.slot);
      }
      if (missing) return {reason: `${target} 缺少 ${missing} 的零件号。`};
      const text = listText(first, last, [...rows]);
      const parsed = parse(text);
      if (!parsed.items) return {reason: `${target} 的同类单校验失败：${parsed.errors[0]}`};
      companions.push({
        direction: target, label: `${target} · ${info.part}`, part: info.part,
        text, first, last, count: parsed.items.length
      });
    }
    return {
      group, direction, part: info.part, label: `${direction} · ${info.part}`,
      positions: info.positions, companions
    };
  }
  // Keep the full-number prefix and swap only the four-digit direction tail.
  function relatedPartCodes(code) {
    const meta = codeMeta(code);
    if (!meta) return [];
    const upper = codeOf(code);
    const prefix = upper.slice(0, upper.length - meta.short.length);
    const info = partGroups[meta.group];
    if (!info) return [];
    return info.positions.map(position => {
      const short = vendorCode(meta.group, meta.variant, position, meta.vendor, meta.color);
      return short ? {position, short, code: prefix + short} : null;
    }).filter(Boolean);
  }
  // Correct every still-placeholder template in the same supplier group, not just the current list.
  function templateLinks(items, exact) {
    const groups = new Map();
    const add = (entry, fullCode) => {
      if (!entry?.templateQr || !entry.qrText) return;
      const qrText = replacePart(entry.qrText, entry.code, fullCode);
      if (!qrText) return;
      const group = groups.get(entry.code) ?? {entry, codes: new Set(), qrText};
      group.codes.add(fullCode); groups.set(entry.code, group);
    };
    for (const {code} of items) {
      const meta = codeMeta(code);
      if (!meta || code.length <= meta.short.length) continue;
      for (const related of relatedPartCodes(code)) add(exact.get(related.short), related.code);
    }
    // Two different full numbers for one short code: leave the placeholder for manual review.
    return [...groups.values()].filter(group => group.codes.size === 1)
      .map(({entry, codes, qrText}) => ({entry, fullCode: [...codes][0], qrText}));
  }
  const vendorSeeds = () => Array.from(vendorParts, ([code, {vendor}]) => seedWithLabel(code, vendor));
  const seeds = () => [...fogSeeds(), ...vendorSeeds()];
  const presetTails = new Set([...FOG_CODES, ...vendorParts.keys()]);
  function catalogCategory(note, scopes = categories) {
    const text = note.normalize('NFKC');
    return scopes.find(category => text.includes(category));
  }
  function groupCatalog(entries) {
    const groups = new Map();
    for (const entry of entries) {
      // Pair only matching primary codes in the fog-lamp number family, never aliases.
      const match = /^(.*949)([34])([A-Z0-9]{3})$/.exec(entry.code);
      const key = match ? `${match[1]}*${match[3]}` : entry.code;
      if (!groups.has(key)) groups.set(key, {family: match?.[3], rows: []});
      groups.get(key).rows.push({entry, side: match ? (match[2] === '4' ? '左' : '右') : null});
    }
    return [...groups.keys()].sort().map(key => {
      const group = groups.get(key);
      if (group.rows[0].side === '右' && group.rows.length === 2) group.rows.reverse();
      return group;
    });
  }
  function index(entries) {
    const map = new Map();
    for (const entry of entries) {
      for (const key of new Set([entry.code, ...entry.aliases])) {
        if (map.has(key)) throw new Error(`${key} 已用于料号 ${map.get(key).code}，不能同时指向两个料号。`);
        map.set(key, entry);
      }
    }
    return map;
  }
  function suffixCandidates(code, exact) {
    if (exact.has(code)) return [];
    const result = [];
    for (let start = 1; start <= code.length - 4; start++) {
      const tail = code.slice(start);
      const candidate = exact.get(tail);
      if (candidate?.code === tail) result.push(candidate); // Never use an alias as a tail.
    }
    return result;
  }
  function resolvePart(code, exact) {
    const direct = exact.get(code);
    if (direct) return direct;
    const candidates = suffixCandidates(code, exact);
    // Only preset primary codes are eligible, including the four-digit fog-lamp tails.
    if (candidates.length === 1 && presetTails.has(candidates[0].code)) return candidates[0];
  }
  function presetChanges(entries, addMissing) {
    const used = index(entries.values());
    const writes = [];
    let added = 0, filled = 0, conflicts = 0;
    for (const seed of seeds()) {
      const entry = entries.get(seed.code);
      if (entry) {
        if (seed.qrText && !entry.qrText && !entry.image && entry.note === seed.note) {
          writes.push({...entry, qrText: seed.qrText, ...(seed.templateQr ? {templateQr: true} : {})}); filled++;
        }
      } else if (addMissing) {
        const keys = [seed.code, ...seed.aliases];
        if (keys.some(key => used.has(key))) { conflicts++; continue; }
        for (const key of keys) used.set(key, seed);
        writes.push(seed); added++;
      }
    }
    return {writes, added, filled, conflicts};
  }
  const MAX_BATCH_TEXT = 256000;
  function batchRows(source, entries, exact) {
    if (source.length > MAX_BATCH_TEXT) throw new Error('批量文本过长，请分次处理。');
    const byLabel = new Map();
    const labelKey = (part, vendor) => `${codeOf(part)}#${codeOf(vendor)}`;
    for (const entry of entries.values()) {
      const fields = labelFields(entry.qrText);
      if (!fields) continue;
      const key = labelKey(fields[2], fields[4]);
      if (!byLabel.has(key)) byLabel.set(key, []);
      byLabel.get(key).push(entry);
    }
    const rows = [], used = new Set();
    for (const [i, raw] of source.split(/\r\n?|\n/).entries()) {
      if (!raw.trim()) continue;
      const fail = message => { throw new Error(`第 ${i + 1} 行：${message}`); };
      if (rows.length >= MAX_ITEMS) fail('每次最多 3000 条。');
      let code, note = '', qrText = '';
      const label = labelFields(raw);
      if (label) {
        const [, , part, , vendor] = label;
        const known = byLabel.get(labelKey(part, vendor)) ?? [];
        const withoutP = /^P\d/i.test(part) ? codeOf(part.slice(1)) : codeOf(part);
        const partCode = codeOf(part);
        const eligible = new Set([...known, exact.get(partCode), exact.get(withoutP)].filter(Boolean));
        if (!eligible.size) {
          const match = resolvePart(withoutP, exact);
          if (match) eligible.add(match);
        }
        if (eligible.size !== 1) fail('找不到唯一对应料号，请用「料号 | 备注 | 二维码原文」指定。');
        const entry = [...eligible][0];
        const category = catalogCategory(entry.note), vendorCategory = labelVendors.get(vendor);
        if (category && vendorCategory && category !== vendorCategory) fail(`标签供应商与 ${entry.code} 的备注不符，请先核对。`);
        code = entry.code; qrText = raw;
      } else {
        const columns = /^([^|]*)\|([^|]*)\|(.*)$/.exec(raw);
        if (columns) {
          code = codeOf(columns[1]); note = columns[2].trim(); qrText = columns[3].trim();
        } else code = codeOf(raw);
      }
      if (!codePattern.test(code)) fail('料号无效，请填料号，或使用「料号 | 备注 | 二维码原文」。');
      if (note.length > 100) fail('备注最多 100 个字符。');
      if (qrText && !validQrText(qrText)) fail('二维码原文无效或过长。');
      if (used.has(code)) fail(`${code} 在同一批次重复。`);
      used.add(code);
      rows.push({code, note, qrText});
    }
    if (!rows.length) throw new Error('请输入至少一条料号或标签原文。');
    return rows;
  }
  function replacePart(text, code, fullCode) {
    const match = labelFields(text);
    if (!match) return null;
    const [, leading, part, batch, vendor, trailing] = match;
    const tail = codeOf(code), full = codeOf(fullCode);
    if (!codePattern.test(tail) || !codePattern.test(full) || !full.endsWith(tail)) return null;
    // Replace the whole part field; keep a literal P marker from the old label if needed.
    const marker = /^P(?=\d)/i.test(part) ? 'P' : '';
    const nextPart = marker + full.replace(/^P(?=\d)/i, '');
    if (nextPart === part) return text;
    const next = `${leading}${nextPart}#T${batch}#V${vendor}#${trailing}`;
    return labelFields(next) ? next : null;
  }
  function ocrPrompt() {
    const tailRule = '第一列保留照片中完整的零件号，包括全部前缀和尾号；不要截成尾号，不要自行加减字符或补前缀。原字看不清填 ?。';
    return `你是「顺码」App 的排序单转录助手。只读取我照片中下方标题为「零件汇总」的表格。忽略上方「零件信息」表及其「序号」列，忽略页眉、VIN 和其他信息。

从「零件汇总」逐行抄录「零件号」「数量」「料车地址」。料号用大写英数字，保留前导零；仔细区分 I/1、O/0。数量用表上印的数量，不要用数出来的地址数替换。把同一行的地址全部抄下来，地址之间用英文半角逗号；不要把料车地址当成行序、位号或数量。照片有换行时，把属于同一格的地址合在一行。同料号如果在原表分成几行，逐行保留。

料号输出规则：${tailRule}

仅输出一个 text 代码块，不加解释。代码块内第一行固定 SORTQR/1，第二行是 RANGE 起始地址-结束地址，之后每个表格行对应一行：零件号 | 数量 | 料车地址。对完整清单，RANGE 是整单应扫范围（例如 1-48）；仅当表格完整、凭原表数量和地址可确认完整范围时才填写。不要用页码或上表序号推断范围。某格看不清填 ?、范围不能确认填 RANGE ?；表格裁切、不完整、数量和地址个数不一致、地址重号或断号时，不要猜测、补号、删号或替换原值。App 会提示返查。

格式示例（以下是假数据，不要抄进实际结果）：
SORTQR/1
RANGE 1-4
00001A | 2 | 1,3
00001B | 2 | 2,4`;
  }
  const PROMPT = ocrPrompt();

  function parse(source) {
    if (source.length > MAX_TEXT) return {errors: ['文本太长，请按实际清单拆分。']};
    let text = source.normalize('NFKC').replace(/\r\n?/g, '\n').trim();
    text = text.replace(/^```[\w-]*[ \t]*\n([\s\S]*?)\n```$/, '$1').trim();
    const lines = text.split('\n').map((str, idx) => ({text: str.trim(), num: idx + 1})).filter(x => x.text);
    if (lines[0]?.text !== HEADER) return {errors: ['第一行须为 SORTQR/1。请复制整个代码块。']};
    const range = /^RANGE\s+(\d{1,6})\s*-\s*(\d{1,6})$/.exec(lines[1]?.text || '');
    const first = Number(range?.[1]);
    const last = Number(range?.[2]);
    if (!range || first < 1 || last < first || last - first + 1 > MAX_ITEMS) {
      return {errors: [`请核对第二行：必须写成 RANGE 起点-终点（例如 RANGE 1-48，最多 ${MAX_ITEMS} 件）。` ]};
    }
    const errors = [];
    let omitted = false;
    const err = message => { if (errors.length < 12) errors.push(message); else omitted = true; };
    const seen = new Map();
    for (const line of lines.slice(2)) {
      const parts = line.text.split('|').map(s => s.trim());
      const msg = (s) => err(`第 ${line.num} 行：${s}`);
      if (parts.length !== 3) { msg('请按「料号 | 数量 | 料车地址」填写。'); continue; }
      const [rawCode, count, ids] = parts;
      const code = codeOf(rawCode);
      if (!codePattern.test(code)) { msg('料号无效或有不确定字符，请对照原单。'); continue; }
      if (!/^\d{1,6}$/.test(count) || +count < 1 || +count > MAX_ITEMS) { msg(`${code} 的数量未确认或无效。`); continue; }
      const addresses = ids.split(',').map(x => x.trim());
      if (addresses.some(a => !/^\d{1,6}$/.test(a))) { msg(`${code} 的料车地址必须是逗号分隔的完整数字。`); continue; }
      if (addresses.length !== +count) msg(`${code} 的数量是 ${+count}，但录入了 ${addresses.length} 个地址。`);
      for (const address of addresses) {
        const slot = Number(address);
        if (slot < first || slot > last) msg(`地址 ${slot} 在 ${first}–${last} 范围之外。`);
        else if (seen.has(slot)) msg(`地址 ${slot} 重复（也在第 ${seen.get(slot).num} 行）。`);
        else seen.set(slot, {code, num: line.num});
      }
    }
    if (seen.size !== last - first + 1) {
      const missing = [];
      for (let i = first; i <= last; i++) if (!seen.has(i)) missing.push(i);
      const summary = missing.slice(0, 12).join('、') + (missing.length > 12 ? ' 等' : '');
      err(`缺 ${missing.length} 个料车地址：${summary}。请对照原单，不要自行补号。`);
    }
    if (omitted) errors.push('还有其他问题，修正后请重新校验。');
    if (errors.length) return {errors};
    const items = Array.from({length: seen.size}, (_, i) => ({slot: first + i, code: seen.get(first + i).code}));
    return {errors, items, first, last, signature: JSON.stringify(items)};
  }

  const api = {HEADER, SAMPLE, PROMPT, parse, codeOf, codePattern, seeds, vendorSeeds, vendorDetails, codeMeta, relatedLists, relatedPartCodes, templateLinks, partGroups, categories, catalogCategory, groupCatalog, index, suffixCandidates, resolvePart, ocrPrompt, presetChanges, batchRows, validQrText, updateQrText, serialTemplate, issueSerial, parseSerialState, mergeSerialBatches, labelSpec, replacePart, qrDate, withQrDate, validIsoDate, todayIso, daysSince, shiftIso, datePlan, MAX_TEXT, MAX_BATCH_TEXT, MAX_IMAGE, MAX_BACKUP, MAX_QR_BYTES};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SortQR = api;
})(globalThis);
