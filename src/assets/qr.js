// 顺码 QR 引擎：零依赖 ISO/IEC 18004 字节模式编码器（纠错等级 M，版本 1–40）。
// 同时服务 APK WebView 与浏览器/PWA：不再需要图片请求或原生编码往返，可在任意线程同步出码。
// 画布渲染采用模块级离屏位图 + 最近邻放大，单次 drawImage 完成，避免逐模块 fillRect。
(function (root) {
  'use strict';
  // 每版本：[每块纠错码字数, "块数 x 数据码字数 ...", "对齐图案圆心坐标"]
  // 数据取自 ISO/IEC 18004 纠错等级 M；test/engine.test.js 与 Java ZXing 交叉验证。
  const TABLE = [
    '',
    '10;1x16;',
    '16;1x28;6,18',
    '26;1x44;6,22',
    '18;2x32;6,26',
    '24;2x43;6,30',
    '16;4x27;6,34',
    '18;4x31;6,22,38',
    '22;2x38,2x39;6,24,42',
    '22;3x36,2x37;6,26,46',
    '26;4x43,1x44;6,28,50',
    '30;1x50,4x51;6,30,54',
    '22;6x36,2x37;6,32,58',
    '22;8x37,1x38;6,34,62',
    '24;4x40,5x41;6,26,46,66',
    '24;5x41,5x42;6,26,48,70',
    '28;7x45,3x46;6,26,50,74',
    '28;10x46,1x47;6,30,54,78',
    '26;9x43,4x44;6,30,56,82',
    '26;3x44,11x45;6,30,58,86',
    '26;3x41,13x42;6,34,62,90',
    '26;17x42;6,28,50,72,94',
    '28;17x46;6,26,50,74,98',
    '28;4x47,14x48;6,30,54,78,102',
    '28;6x45,14x46;6,28,54,80,106',
    '28;8x47,13x48;6,32,58,84,110',
    '28;19x46,4x47;6,30,58,86,114',
    '28;22x45,3x46;6,34,62,90,118',
    '28;3x45,23x46;6,26,50,74,98,122',
    '28;21x45,7x46;6,30,54,78,102,126',
    '28;19x47,10x48;6,26,52,78,104,130',
    '28;2x46,29x47;6,30,56,82,108,134',
    '28;10x46,23x47;6,34,60,86,112,138',
    '28;14x46,21x47;6,30,58,86,114,142',
    '28;14x46,23x47;6,34,62,90,118,146',
    '28;12x47,26x48;6,30,54,78,102,126,150',
    '28;6x47,34x48;6,24,50,76,102,128,154',
    '28;29x46,14x47;6,28,54,80,106,132,158',
    '28;13x46,32x47;6,32,58,84,110,136,162',
    '28;40x47,7x48;6,26,54,82,110,138,166',
    '28;18x47,31x48;6,30,58,86,114,142,170'
  ];
  const MAX_TEXT_BYTES = 2330;
  const MAX_VERSION = 40;

  // --- GF(256), primitive polynomial 0x11D ---
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x; LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

  const GENERATORS = [null];
  function generator(degree) {
    if (GENERATORS[degree]) return GENERATORS[degree];
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      const next = new Uint8Array(poly.length + 1);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    GENERATORS[degree] = poly;
    return poly;
  }
  function reedSolomon(data, ecCount) {
    const gen = generator(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1); rem[ecCount - 1] = 0;
      if (factor) for (let j = 0; j < ecCount; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
    return rem;
  }

  // --- UTF-8 (manual, works everywhere including bare JS engines) ---
  function utf8Bytes(text) {
    const out = [];
    for (let i = 0; i < text.length; i++) {
      let code = text.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF) {
        const low = text.charCodeAt(i + 1);
        if (low >= 0xDC00 && low <= 0xDFFF) {
          code = 0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00);
          i++;
        } else code = 0xFFFD;
      } else if (code >= 0xDC00 && code <= 0xDFFF) code = 0xFFFD;
      if (code < 0x80) out.push(code);
      else if (code < 0x800) out.push(0xC0 | (code >> 6), 0x80 | (code & 63));
      else if (code < 0x10000) out.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
      else out.push(0xF0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    }
    return Uint8Array.from(out);
  }

  const SPECS = TABLE.map((row, version) => {
    if (!row) return null;
    const [ec, blocks, centers] = row.split(';');
    const groups = blocks.split(',').map(part => {
      const [count, data] = part.split('x').map(Number);
      return {count, data};
    });
    const dataCodewords = groups.reduce((sum, g) => sum + g.count * g.data, 0);
    const lengthBits = version < 10 ? 8 : 16;
    const capacity = Math.floor((dataCodewords * 8 - 4 - lengthBits) / 8);
    return {version, ec: Number(ec), groups, dataCodewords, lengthBits, capacity,
      centers: centers ? centers.split(',').map(Number) : []};
  });
  function pickVersion(byteLength) {
    for (let v = 1; v <= MAX_VERSION; v++) if (SPECS[v].capacity >= byteLength) return SPECS[v];
    return null;
  }

  function buildCodewords(spec, bytes) {
    const totalBits = spec.dataCodewords * 8;
    const data = new Uint8Array(spec.dataCodewords);
    let bitPos = 0;
    const pushBits = (value, len) => {
      for (let i = len - 1; i >= 0 && bitPos < totalBits; i--, bitPos++) {
        if ((value >>> i) & 1) data[bitPos >> 3] |= 0x80 >> (bitPos & 7);
      }
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, spec.lengthBits);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator (up to 4 zero bits) is already zeroed; advance past it and align to a byte.
    bitPos = Math.min(totalBits, bitPos + 4);
    const bytePos = (bitPos + 7) >> 3;
    let pad = 0xEC;
    for (let i = bytePos; i < data.length; i++) { data[i] = pad; pad = pad === 0xEC ? 0x11 : 0xEC; }

    const blocks = [];
    let offset = 0;
    for (const group of spec.groups) {
      for (let c = 0; c < group.count; c++) {
        const part = data.subarray(offset, offset + group.data);
        offset += group.data;
        blocks.push({data: part, ec: reedSolomon(part, spec.ec)});
      }
    }
    const maxData = Math.max(...blocks.map(b => b.data.length));
    const out = new Uint8Array(spec.dataCodewords + spec.ec * blocks.length);
    let p = 0;
    for (let i = 0; i < maxData; i++) for (const block of blocks) if (i < block.data.length) out[p++] = block.data[i];
    for (let i = 0; i < spec.ec; i++) for (const block of blocks) out[p++] = block.ec[i];
    return out;
  }

  // --- Format / version BCH ---
  const FORMAT_BITS = new Uint16Array(8);
  for (let mask = 0; mask < 8; mask++) {
    const data = mask; // EC level M = 00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    FORMAT_BITS[mask] = ((data << 10) | rem) ^ 0x5412;
  }
  function bchVersion(version) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    return (version << 12) | rem;
  }
  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  // Penalty rules with rolling 11-bit windows for N3 and single-pass runs for N1.
  const PAT_A = 0b10111010000, PAT_B = 0b00001011101;
  function penalty(m, size) {
    let score = 0, dark = 0;
    for (let pass = 0; pass < 2; pass++) {
      const limit = size + 8;
      for (let a = 0; a < size; a++) {
        let run = 1, prev = -1, window11 = 0;
        for (let b = 0; b < limit; b++) {
          const inCode = b >= 4 && b < size + 4;
          const v = inCode ? (pass ? m[(b - 4) * size + a] : m[a * size + (b - 4)]) : 0;
          if (inCode) {
            if (v === prev) { if (++run === 5) score += 3; else if (run > 5) score += 1; }
            else { prev = v; run = 1; }
            if (!pass) dark += v;
          }
          window11 = ((window11 << 1) | v) & 0x7FF;
          if (b >= 10 && (window11 === PAT_A || window11 === PAT_B)) score += 40;
        }
      }
    }
    for (let r = 0; r < size - 1; r++) {
      const row = r * size, next = row + size;
      for (let c = 0; c < size - 1; c++) {
        const v = m[row + c];
        if (v === m[row + c + 1] && v === m[next + c] && v === m[next + c + 1]) score += 3;
      }
    }
    const percent = dark * 100 / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  function writeFormat(m, size, mask) {
    const bits = FORMAT_BITS[mask];
    const bit = i => (bits >>> i) & 1;
    for (let i = 0; i <= 5; i++) m[i * size + 8] = bit(i);
    m[7 * size + 8] = bit(6);
    m[8 * size + 8] = bit(7);
    m[8 * size + 7] = bit(8);
    for (let i = 9; i < 15; i++) m[8 * size + (14 - i)] = bit(i);
    for (let i = 0; i < 8; i++) m[8 * size + (size - 1 - i)] = bit(i);
    for (let i = 8; i < 15; i++) m[(size - 15 + i) * size + 8] = bit(i);
  }

  function buildMatrix(spec, codewords) {
    const version = spec.version;
    const size = 17 + 4 * version;
    const base = new Uint8Array(size * size);
    const func = new Uint8Array(size * size);
    const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < size && c < size) { base[r * size + c] = v; func[r * size + c] = 1; } };
    const finder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        set(r, c, inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)) ? 1 : 0);
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) { const v = i % 2 === 0 ? 1 : 0; set(6, i, v); set(i, 6, v); }
    const centers = spec.centers;
    for (const r of centers) for (const c of centers) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
    }
    set(4 * version + 9, 8, 1);
    for (let i = 0; i < 9; i++) { if (!func[8 * size + i]) set(8, i, 0); if (!func[i * size + 8]) set(i, 8, 0); }
    for (let i = 0; i < 8; i++) {
      if (!func[8 * size + size - 1 - i]) set(8, size - 1 - i, 0);
      if (!func[(size - 1 - i) * size + 8]) set(size - 1 - i, 8, 0);
    }
    if (version >= 7) {
      const bits = bchVersion(version);
      for (let i = 0; i < 18; i++) {
        const bit = (bits >>> i) & 1, a = Math.floor(i / 3), b = i % 3;
        set(size - 11 + b, a, bit);
        set(a, size - 11 + b, bit);
      }
    }
    let bitIndex = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (func[r * size + c]) continue;
          let bit = 0;
          if (bitIndex < totalBits) bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
          base[r * size + c] = bit;
          bitIndex++;
        }
      }
    }
    let bestMask = 0, bestScore = Infinity, best = null;
    const candidate = new Uint8Array(size * size);
    for (let mask = 0; mask < 8; mask++) {
      candidate.set(base);
      const fn = MASKS[mask];
      for (let r = 0; r < size; r++) {
        const row = r * size;
        for (let c = 0; c < size; c++) if (!func[row + c] && fn(r, c)) candidate[row + c] ^= 1;
      }
      writeFormat(candidate, size, mask);
      const score = penalty(candidate, size);
      if (score < bestScore) { bestScore = score; bestMask = mask; best = candidate.slice(); }
    }
    return {size, modules: best, version, mask: bestMask};
  }

  // --- Public API with LRU caches ---
  const MATRIX_CACHE = new Map();
  const SVG_CACHE = new Map();
  const CACHE_LIMIT = 160;
  function cachePut(cache, key, value) {
    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
    cache.set(key, value);
    return value;
  }
  function encode(text) {
    if (typeof text !== 'string' || !text.length) throw new Error('QR text must be a non-empty string');
    const hit = MATRIX_CACHE.get(text);
    if (hit) { MATRIX_CACHE.delete(text); MATRIX_CACHE.set(text, hit); return hit; }
    const bytes = utf8Bytes(text);
    if (bytes.length > MAX_TEXT_BYTES) throw new Error('QR text is too long');
    const spec = pickVersion(bytes.length);
    if (!spec) throw new Error('QR text is too long');
    const codewords = buildCodewords(spec, bytes);
    const {size, modules, version, mask} = buildMatrix(spec, codewords);
    return cachePut(MATRIX_CACHE, text, {version, size, modules, mask, text});
  }
  function svg(text, quiet = 4) {
    const key = `${quiet}\u0000${text}`;
    const hit = SVG_CACHE.get(key);
    if (hit) return hit;
    const matrix = encode(text);
    const {size, modules} = matrix;
    const outer = size + 2 * quiet;
    const parts = [`<svg xmlns='http://www.w3.org/2000/svg' shape-rendering='crispEdges' viewBox='0 0 ${outer} ${outer}'><rect width='100%' height='100%' fill='#fff'/><path fill='#000' d='`];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size;) {
        if (!modules[r * size + c]) { c++; continue; }
        const start = c++;
        while (c < size && modules[r * size + c]) c++;
        parts.push(`M${start + quiet} ${r + quiet}h${c - start}v1H${start + quiet}z`);
      }
    }
    parts.push("'/></svg>");
    return cachePut(SVG_CACHE, key, parts.join(''));
  }

  // Module-resolution offscreen bitmap, built once per cached matrix and blitted on demand.
  function moduleCanvas(matrix, quiet) {
    if (typeof document === 'undefined') return null;
    matrix._canvas = matrix._canvas || {};
    if (matrix._canvas[quiet]) return matrix._canvas[quiet];
    const outer = matrix.size + 2 * quiet;
    const canvas = document.createElement('canvas');
    canvas.width = outer; canvas.height = outer;
    const ctx = canvas.getContext('2d');
    if (!ctx || !ctx.createImageData) return null;
    const image = ctx.createImageData(outer, outer);
    const buf = new Uint32Array(image.data.buffer);
    buf.fill(0xFFFFFFFF);
    const {size, modules} = matrix;
    for (let r = 0; r < size; r++) {
      const rowOut = (r + quiet) * outer + quiet;
      for (let c = 0; c < size; c++) if (modules[r * size + c]) buf[rowOut + c] = 0xFF000000;
    }
    ctx.putImageData(image, 0, 0);
    matrix._canvas[quiet] = canvas;
    return canvas;
  }

  // Reusable scratch surface for large one-off codes (scan page): no canvas element churn.
  let scratch = null, scratchCtx = null, scratchImage = null;
  function scratchModules(matrix, quiet) {
    if (typeof document === 'undefined') return null;
    const outer = matrix.size + 2 * quiet;
    if (!scratch) { scratch = document.createElement('canvas'); scratchCtx = scratch.getContext('2d'); }
    if (!scratchCtx) return null;
    if (scratch.width !== outer || scratch.height !== outer) { scratch.width = outer; scratch.height = outer; scratchImage = null; }
    if (!scratchImage) scratchImage = scratchCtx.createImageData(outer, outer);
    if (!scratchImage) return null;
    const buf = new Uint32Array(scratchImage.data.buffer);
    buf.fill(0xFFFFFFFF);
    const {size, modules} = matrix;
    for (let r = 0; r < size; r++) {
      const rowOut = (r + quiet) * outer + quiet;
      for (let c = 0; c < size; c++) if (modules[r * size + c]) buf[rowOut + c] = 0xFF000000;
    }
    scratchCtx.putImageData(scratchImage, 0, 0);
    return scratch;
  }

  // Draw into a <canvas>. `fixed: true` keeps the canvas backing size and centers the code.
  function draw(canvas, text, options = {}) {
    const quiet = options.quiet ?? 4;
    const target = options.pixels || 512;
    let ctx;
    try { ctx = canvas._qrCtx || (canvas._qrCtx = canvas.getContext('2d', {alpha: false})); } catch { ctx = null; }
    if (!ctx) return false;
    const matrix = encode(text);
    const outer = matrix.size + 2 * quiet;
    const mod = target >= 512 ? scratchModules(matrix, quiet) : moduleCanvas(matrix, quiet);
    if (!mod) return false;
    if (options.fixed) {
      const dim = Math.min(canvas.width, canvas.height);
      const scale = Math.max(1, Math.floor(dim / outer));
      const offset = Math.floor((canvas.width - outer * scale) / 2);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mod, 0, 0, outer, outer, offset, offset, outer * scale, outer * scale);
    } else {
      const scale = Math.max(1, Math.floor(target / outer));
      const dim = outer * scale;
      if (canvas.width !== dim) canvas.width = dim;
      if (canvas.height !== dim) canvas.height = dim;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mod, 0, 0, outer, outer, 0, 0, dim, dim);
    }
    if (canvas.dataset) canvas.dataset.qrText = text;
    return true;
  }
  function matrixRows(text) {
    const m = encode(text);
    const rows = new Array(m.size);
    for (let r = 0; r < m.size; r++) {
      let line = '';
      for (let c = 0; c < m.size; c++) line += m.modules[r * m.size + c] ? '#' : '.';
      rows[r] = line;
    }
    return {version: m.version, size: m.size, rows};
  }

  const api = {encode, svg, draw, matrixRows, MAX_TEXT_BYTES};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PartFlowQR = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
