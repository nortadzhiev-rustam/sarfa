// Drives headless Google Chrome over the DevTools protocol.
//   node render.mjs shot   <page> <out.png> <width> <height>
//       waits for window.done, then saves one screenshot (full page height when height is 0)
//   node render.mjs frames <page> <outdir> <fps> [from] [to]
//       for each frame: await window.seek(t), then saves outdir/000123.jpg
//   node render.mjs audio  <page> <out.wav>
//       awaits window.renderAudio() (base64 WAV) and saves it
// <page> is a path relative to this folder; it is served over http with Range support,
// so <video> can seek. /app/… serves the project root, for the app's own icon.
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { createReadStream, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const PROJECT = path.resolve(ROOT, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.json': 'application/json' };

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = rel.startsWith('/app/') ? path.join(PROJECT, rel.slice(5)) : path.join(ROOT, rel);
    if (!file.startsWith(PROJECT + path.sep)) { res.writeHead(403).end(); return; }
    let size;
    try { size = statSync(file).size; } catch { res.writeHead(404).end(); return; }
    const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size });
      createReadStream(file).pipe(res);
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch(width, height) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const profile = path.join(ROOT, '.build', 'chrome', String(process.pid)); // one per run, so renders can overlap
  mkdirSync(profile, { recursive: true });
  const proc = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb',
    '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank',
  ], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 100; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      console.log('[page]', msg.params.args.map((a) => a.value ?? a.description).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      console.log('[page error]', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return { send, evaluate, close: () => { ws.close(); proc.kill(); } };
}

async function open(server, page, width, height) {
  const url = `http://127.0.0.1:${server.address().port}/${page}`;
  const c = await launch(width, height);
  await c.send('Page.navigate', { url });
  for (let i = 0; i < 300; i++) {
    if (await c.evaluate('document.readyState === "complete" && !!window.ready')) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await c.evaluate('window.ready');
  return c;
}

const [mode, page, out, a, b, c] = process.argv.slice(2);
const server = await serve();
try {
  if (mode === 'shot') {
    const width = Number(a), height = Number(b);
    const cdp = await open(server, page, width, height || 1000);
    await cdp.evaluate('window.done');
    const h = height || (await cdp.evaluate('document.documentElement.scrollHeight'));
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: false });
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(out, Buffer.from(shot.data, 'base64'));
    cdp.close();
  } else if (mode === 'frames') {
    const fps = Number(a);
    const cdp = await open(server, page, 1080, 1920);
    const [W, H] = await cdp.evaluate('[window.W, window.H]');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const duration = await cdp.evaluate('window.DURATION');
    const from = b ? Math.round(Number(b) * fps) : 0;
    const to = c ? Math.round(Number(c) * fps) : Math.round(duration * fps);
    mkdirSync(out, { recursive: true });
    if (!b) for (const f of readdirSync(out)) if (f.endsWith('.jpg')) rmSync(path.join(out, f)); // frames of an older, longer cut
    const t0 = Date.now();
    for (let f = from; f < to; f++) {
      await cdp.evaluate(`window.seek(${f / fps})`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: false });
      writeFileSync(path.join(out, String(f).padStart(6, '0') + '.jpg'), Buffer.from(shot.data, 'base64'));
      if (f % 60 === 0) console.log(`frame ${f}/${to}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    console.log(`done: ${to - from} frames, ${W}x${H} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    cdp.close();
  } else if (mode === 'audio') {
    const cdp = await open(server, page, 400, 300);
    const b64 = await cdp.evaluate('window.renderAudio()');
    writeFileSync(out, Buffer.from(b64, 'base64'));
    cdp.close();
  }
} finally {
  server.close();
}
