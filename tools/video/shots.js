// Films the real page, frame by frame, in the Chrome that is already on this computer. Nothing to install.
// node tools/video/shots.js <shot name> <folder for the frames>   (make.js runs them all)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const FPS = 30, SIZE = 1080, SHARP = 3, CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const COPY = process.env.COPY || 'http://127.0.0.1:8221/', REAL = process.env.REAL || 'http://localhost:8124/';
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// The page's clock is ours, so every frame is exactly 1/30 of a second after the one before, however slow the filming is
const CLOCK = night => `(() => { let now = 0, id = 1; const Real = Date, from = ${night ? "new Real(new Real().toDateString() + ' 21:30').getTime()" : 'Real.now()'}; let frames = [], timers = new Map(); const seen = new WeakMap();
  performance.now = () => now; window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(from + now); } static now() { return from + now; } };
  requestAnimationFrame = f => { frames.push(f); return id++; }; setTimeout = (f, ms = 0, ...a) => { timers.set(id, { at: now + ms, f: () => f(...a) }); return id++; }; setInterval = (f, ms) => { timers.set(id, { at: now + ms, f, every: ms }); return id++; }; clearTimeout = clearInterval = i => timers.delete(i);
  window.__tick = ms => { now += ms; for (const [i, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now) { if (t.every) t.at = now + t.every; else timers.delete(i); t.f(); } const list = frames; frames = []; for (const f of list) f(now); for (const a of document.getAnimations()) { if (!seen.has(a)) { a.pause(); seen.set(a, now); } a.currentTime = now - seen.get(a); } }; })()`;

async function chrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film')), ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((ok, no) => { let s = ''; ch.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
  let tab; for (let i = 0; i < 30 && !tab; i++) { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); if (!tab) await wait(100); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(ok => ws.onopen = ok); let id = 0; const asked = {}, on = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = asked[m.id]; delete asked[m.id]; m.error ? no(new Error(m.error.message)) : ok(m.result); } else on[m.method]?.(m.params); };
  const cdp = (method, params = {}) => new Promise((ok, no) => { asked[++id] = [ok, no]; ws.send(JSON.stringify({ id, method, params })); });
  const js = async s => { const r = await cdp('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  return { cdp, js, on, close: async () => { try { await cdp('Browser.close'); } catch { /* already gone */ } ch.kill(); } };
}

// A shot: which page, what happens before filming, how long it is, where the camera looks, and what is pressed while filming.
// The camera is [seconds, x, y, width] in page pixels; Asha's window is flat 5 (number 4), the real one is flat 8 (number 7).
const win = i => `(() => { const b = document.querySelectorAll('#flats button')[${i}].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`;
const press = s => `document.querySelector(${JSON.stringify(s)}).click()`;
const SHOTS = {
  lit: { secs: 2.6, before: [2700], look: ([x, y]) => [[0, x, y + 45, 330], [2.6, x, y + 40, 300]] },
  out: { secs: 2.6, before: [press('#what'), 2700], look: ([x, y]) => [[0, x, y + 45, 330], [2.6, x, y + 40, 300]] },
  dark: { secs: 5.6, before: [press('#what'), 5300], look: ([x, y]) => [[0, x, y + 40, 300], [1.5, x - 90, y + 60, 620], [5.6, x - 90, y + 60, 600]] },
  asks: { secs: 2.4, before: [press('#what'), 13200], look: ([x, y]) => [[0, x - 60, y + 50, 560], [2.4, x - 50, y + 45, 520]] },
  letter: { secs: 3.4, before: [press('#what'), 18200], look: ([x, y]) => [[0, x - 60, y + 80, 620], [1.3, 540, 475, 730], [3.4, 540, 478, 700]] },
  knock: { secs: 3.8, before: [press('#what'), 19700, press('#letter button'), 1500], look: ([x, y]) => [[0, x - 40, y + 50, 500], [1.2, x - 40, y + 50, 480], [3.8, 540, 560, 900]] },
  real: { secs: 4, real: true, star: 7, page: 800, look: ([x, y]) => [[0, x + 40, y + 10, 400], [1.39, x + 20, y - 5, 290], [1.395, 400, 400, 800], [4, 400, 405, 770]], at: { 1.4: `document.querySelectorAll('#flats button')[7].click()` } },
  diary: { secs: 4.4, real: true, star: 7, page: 800, before: [`document.querySelectorAll('#flats button')[7].click()`], look: () => [[0, 400, 400, 800], [1.1, 562, 322, 470], [4.4, 562, 318, 444]] },
};
const ease = k => k * k * (3 - 2 * k);
function camera(keys, t) { let a = keys[0], b = keys[0]; for (const k of keys) if (k[0] <= t) a = k; else { b = k; break; } if (b[0] <= a[0]) b = a; const k = a === b ? 0 : ease((t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * k); }

async function film(name, folder) {
  const s = SHOTS[name], PAGE = s.page || SIZE; fs.mkdirSync(folder, { recursive: true }); const c = await chrome();
  try {
    await c.cdp('Page.enable'); await c.cdp('Runtime.enable');
    await c.cdp('Emulation.setDeviceMetricsOverride', { width: PAGE, height: PAGE, deviceScaleFactor: SHARP, mobile: false });
    // The page draws at up to twice the screen's sharpness. For close shots, let it draw at three times.
    await c.cdp('Fetch.enable', { patterns: [{ urlPattern: '*building.js*', requestStage: 'Response' }] });
    c.on['Fetch.requestPaused'] = async e => { const r = await c.cdp('Fetch.getResponseBody', { requestId: e.requestId }), src = Buffer.from(r.body, r.base64Encoded ? 'base64' : 'utf8').toString().replace('Math.min(devicePixelRatio || 1, 2)', SHARP).replace('% 3 === 0', '% 1 === 0'); await c.cdp('Fetch.fulfillRequest', { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript; charset=utf-8' }], body: Buffer.from(src).toString('base64') }); };
    await c.cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage['light.tour'] = '1'; } catch { /* no page yet */ }" + CLOCK(!s.real) });
    await c.cdp('Page.navigate', { url: s.real ? REAL : COPY });
    for (let i = 0; i < 60; i++) { await wait(100); await c.js(`window.__tick && __tick(33)`); }
    // The real building can be slow to answer: wait until flat 8 shows what the building says
    if (s.real) for (let i = 0; i < 600 && await c.js(`!document.querySelectorAll('#flats button')[7] || !performance.getEntriesByType('resource').some(r => r.name.endsWith('/api/building') && r.responseEnd)`); i++) { await wait(100); await c.js('window.__tick && __tick(33)'); }
    // Our own words go over the picture instead of the page's small ones; the notes that aren't part of the story are left out
    await c.js(`{ const e = document.createElement('style'); e.textContent = '#tale,#tag,#guide,header,.skip{opacity:0!important}*{caret-color:transparent!important}'; document.head.append(e); }`);
    await c.js(`__tick(20000)`); for (let i = 0; i < 40; i++) await c.js(`__tick(33)`);
    const star = await c.js(win(s.star ?? 4)), keys = s.look(star), run = async what => { if (typeof what === 'number') { for (let left = what; left > 0; left -= 50) { await c.js(`__tick(${Math.min(50, left)})`); } } else { await c.js(what + ';0'); await wait(s.real ? 9000 : 60); } };
    for (const b of s.before || []) await run(b);
    const n = Math.round(s.secs * FPS), todo = Object.entries(s.at || {}).map(([t, w]) => [+t, w]);
    for (let i = 0; i < n; i++) {
      const t = i / FPS; while (todo.length && todo[0][0] <= t) { await run(todo.shift()[1]); await wait(s.real ? 9000 : 60); }
      await c.js(`__tick(${1000 / FPS})`); let [x, y, w] = camera(keys, t); w = Math.min(w, PAGE); x = Math.max(w / 2, Math.min(PAGE - w / 2, x)); y = Math.max(w / 2, Math.min(PAGE - w / 2, y));
      const r = await c.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 93, clip: { x: x - w / 2, y: y - w / 2, width: w, height: w, scale: SIZE / (w * SHARP) } });
      fs.writeFileSync(path.join(folder, `${name}-${String(i).padStart(4, '0')}.jpg`), Buffer.from(r.data, 'base64'));
    }
    return n;
  } finally { await c.close(); }
}
module.exports = { SHOTS, FPS, SIZE, chrome, film, wait };
if (require.main === module) film(process.argv[2], process.argv[3]).then(n => { console.log(process.argv[2], n, 'frames'); process.exit(); }, e => { console.error(process.argv[2], e.message); process.exit(1); });
