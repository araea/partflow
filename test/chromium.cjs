// Offscreen headless Chromium CDP harness. Never touches the device screen or foreground.
const { spawn } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

function fetchText(url, options) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, options, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve(body));
    });
    req.on('error', reject);
  });
}

function startServer(root, extra = {}) {
  const mime = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
    '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json; charset=utf-8'
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (extra[url.pathname]) {
      const item = extra[url.pathname];
      res.writeHead(200, { 'Content-Type': typeof item === 'string' ? 'text/plain' : (item.type || 'text/plain') });
      res.end(typeof item === 'string' ? item : item.body);
      return;
    }
    if (url.pathname === '/qr.svg') {
      // Deterministic QR-shaped placeholder with the exact same cost characteristics as the native SVG.
      const text = url.searchParams.get('text') || '';
      let hash = 2166136261;
      for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
      const cells = [];
      for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) {
        hash ^= hash << 13; hash ^= hash >>> 17; hash ^= hash << 5;
        if ((hash >>> 0) % 2) cells.push(`M${x + 4} ${y + 4}h1v1H${x + 4}z`);
      }
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, immutable' });
      res.end(`<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" viewBox="0 0 37 37"><rect width="37" height="37" fill="#fff"/><path fill="#000" d="${cells.join('')}"/></svg>`);
      return;
    }
    const rel = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener('message', e => {
      const msg = JSON.parse(e.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      } else if (msg.method) this.events.push(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression, awaitPromise = true) {
    const r = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise, userGesture: true
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + JSON.stringify(r.exceptionDetails.exception?.description));
    return r.result.value;
  }
  async navigate(url) {
    await this.send('Page.navigate', { url });
    await this.eval('document.readyState === "complete"');
    await new Promise(r => setTimeout(r, 120));
  }
  async setViewport(width, height, dpr = 1, mobile = true) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: dpr, mobile, screenWidth: width, screenHeight: height
    });
  }
  async screenshot(file, fullPage = false) {
    const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage, fromSurface: true });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  }
  close() { try { this.ws.close(); } catch {} }
}

async function launch() {
  const browser = spawn('chromium-browser', [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--hide-scrollbars', '--remote-debugging-port=0', '--mute-audio', '--no-first-run'
  ], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let stderr = '';
  browser.stderr.on('data', d => stderr += d.toString());
  const wsUrl = await new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearInterval(timer); resolve(m[1]); }
      else if (Date.now() - start > 15000) { clearInterval(timer); reject(new Error('Chromium failed: ' + stderr.slice(-600))); }
    }, 50);
  });
  const port = new URL(wsUrl).port;
  const target = JSON.parse(await fetchText(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }));
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  const cdp = new CDP(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  return {
    cdp,
    async close() {
      cdp.close();
      try { await fetchText(`http://127.0.0.1:${port}/json/close/${target.id}`); } catch {}
      try { await fetchText(`http://127.0.0.1:${port}/json/close/${target.id}`); } catch {}
      try { await new Promise(resolve => { const req = http.get(`http://127.0.0.1:${port}/json/version`, () => {}); req.on('error', resolve); req.on('close', resolve); setTimeout(resolve, 100); }); } catch {}
      try { process.kill(-browser.pid, 'SIGKILL'); } catch {}
      try { browser.kill('SIGKILL'); } catch {}
    }
  };
}

module.exports = { launch, startServer, CDP };
