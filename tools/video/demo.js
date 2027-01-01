// Makes the two-minute demo video from the free copy of the page in docs/. Free, and nothing to install. The live building isn't needed.
// node tools/video/demo.js film <scene> ...     films scenes (all of them if none is named)
// node tools/video/demo.js cut <out.mp4>        adds the captions and labels, and the voice if VOICE names a folder with its .wav files
// node tools/video/demo.js lines                prints what the voice should say (Kokoro's "Heart", an AI voice, free) with the tricky words spelled out
const http = require('http'), fs = require('fs'), path = require('path'), { chrome } = require('./shots.js'), late = require('../../home/late.js');
const ROOT = path.join(__dirname, '../..'), DIR = path.resolve(process.env.FRAMES || path.join(ROOT, 'video/demo')), VOICES = process.env.VOICE || '';
const FPS = 30, W = 1920, H = 1080, PIC = 960, PAGE = [1280, 640], SHARP = 3, GAP = 0.42, PACE = 14.6;   // the picture is 1920 x 960; the captions sit below it and never cover the page
const wait = ms => new Promise(ok => setTimeout(ok, ms));

const COPY = 'The free copy of the page, filmed on 1 January.', STORY = 'Simulated neighbour. The story is sped up.', MINE = 'A recording of my real window, from 30 and 31 December.';
// [scene, label, what the voice says while it shows]
const SCENES = [
  ['hook', STORY, [['01-who', 'If you live alone, who notices when you go quiet?']]],
  ['page', COPY, [['02-what', "This is Leave a Light On. It's a small building where every lit window is somebody's day, shown only as a shadow."], ['03-gold', 'Gold windows are real people. Blue ones are simulated neighbours.']]],
  ['movein', COPY, [['04-say', "You can move in. Say what you're doing, like drinking tea, and your shadow does it. Your neighbours see the shadow, never your words."]]],
  ['wave', COPY, [['05-knock', 'The only thing you can send a neighbour is a knock. The only answer is a wave.']]],
  ['train', MINE, [['06-mine', 'Flat 8 is mine, and an AI agent looks after it. Here, it put me on a train.']]],
  ['replay', MINE, [['07-claude', 'Every ten minutes, Claude reads my calendar and moves my shadow.']]],
  ['asha', STORY, [['08-asha', 'But its real job is to notice silence. This is Asha, a simulated neighbour. Asha is always up by ten. Today, nothing.']]],
  ['checks', STORY, [['09-checks', "The agent doesn't panic. It checks the day first. Were they up late? Are they travelling?"]]],
  ['asks', STORY, [['10-asks', "Nothing explains it, so it asks if they're okay."]]],
  ['letter', STORY, [['11-letter', "An hour later there's still no answer, so it writes to the one friend they chose."]]],
  ['back', STORY, [['12-back', 'The friend knocks, and there they are. Their phone was flat.']]],
  ['card', MINE, [['13-real', 'Then it happened to me. On 30 December I went quiet. At eleven, my agent asked if I was okay. At twelve, it wrote the letter.'], ['14-friend', "I haven't picked a friend yet, so for now the letters come to me."]]],
  ['email', "The email's real words. The code is hidden.", [['15-link', 'I was fine. I just never found the button to say so. Now the email has its own link, and it works on any phone.']]],
  ['sprites', '', [['16-sprites', "It's built on three Fly.io Sprites. One is the public building. One is cut off from the internet, and handles what strangers type. One is private, and reads my calendar."], ['17-connect', 'Pinecone matches the words. Deepgram listens. AgentMail sends the letters. And a connector of my own opens the calendar.']]],
  ['close', COPY, [['18-closed', 'The live building closed when my free credit ended. The same link now opens a recorded copy, so you can still look around.']]],
  ['end', '', [['19-end', 'Leave a light on for somebody.']]],
];
const heard = name => { try { return (fs.statSync(path.join(VOICES, name + '.wav')).size - 44) / 4 / 24000; } catch { return 0; } };
const length = ([name, text]) => (VOICES && heard(name)) || text.length / PACE;
const secs = (scene, lines) => lines.reduce((s, l) => s + length(l) + GAP, 0) + (scene === 'end' ? 2.4 : scene === 'hook' ? 0.5 : 0);

// The page's clock is ours, so every frame is exactly 1/30 of a second after the one before. It is always 21:30 there: flat 8 was on the train then.
const CLOCK = `(() => { let now = 0, id = 1; const Real = Date, from = new Real(new Real().toDateString() + ' 21:30').getTime(); let frames = [], timers = new Map(); const seen = new WeakMap();
  performance.now = () => now; window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(from + now); } static now() { return from + now; } };
  requestAnimationFrame = f => { frames.push(f); return id++; }; setTimeout = (f, ms = 0, ...a) => { timers.set(id, { at: now + ms, f: () => f(...a) }); return id++; }; setInterval = (f, ms) => { timers.set(id, { at: now + ms, f, every: ms }); return id++; }; clearTimeout = clearInterval = i => timers.delete(i);
  window.__tick = ms => { now += ms; for (const [i, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now) { if (t.every) t.at = now + t.every; else timers.delete(i); t.f(); } const list = frames; frames = []; for (const f of list) f(now); for (const a of document.getAnimations()) { if (!seen.has(a)) { a.pause(); seen.set(a, now); } a.currentTime = now - seen.get(a); } }; })()`;

const press = s => `document.querySelector(${JSON.stringify(s)}).click()`, flat = i => `document.querySelectorAll('#flats button')[${i}].click()`;
const typed = (from, text, each = 0.11) => Object.fromEntries([...text].map((_, i) => [from + i * each, `document.querySelector('#line').value = ${JSON.stringify(text.slice(0, i + 1))}`]));
// The camera is [seconds, x, y, width] in page pixels. big: the building fills the picture; otherwise the whole page is there. html: a page of our own.
const SHOTS = {
  hook: { big: 1, before: [press('#what')], look: at => [[0, ...at(4, 0, 12), 520], [4.5, ...at(4, 0, 8), 470]] },
  page: { look: () => [[0, 640, 320, 1280], [2.2, 640, 320, 1280], [8, 640, 300, 610], [14, 640, 300, 580]] },
  movein: { look: at => [[0, 640, 480, 760], [3.3, 640, 470, 720], [5, ...at(2, 10, 72), 520], [11, ...at(2, 0, 50), 430]], at: { 0.5: `document.querySelector('#line').focus({ focusVisible: true })`, ...typed(0.9, 'drinking chai'), 3.1: `document.querySelector('#line').form.requestSubmit()` } },
  wave: { before: [flat(15), 400], look: () => [[0, 640, 320, 980], [7, 640, 320, 900]], at: { 2.6: `[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent === 'Knock').click()` } },
  train: { big: 1, look: at => [[0, ...at(7, 60, 20), 700], [5.5, ...at(7, 0, 5), 330]] },
  replay: { low: 1, before: [press('#replay'), 250], look: () => [[0, 640, 228, 912], [6, 640, 222, 860]] },
  asha: { big: 1, look: at => [[0, 640, 320, 1120], [2.4, 640, 320, 1080], [4.4, ...at(4, -40, 30), 640], [9.5, ...at(4, -30, 20), 560]], at: { 3: press('#what') } },
  checks: { big: 1, before: [press('#what'), 6000], look: at => [[0, ...at(4, -30, 20), 560], [7.5, ...at(4, -40, 25), 600]], panel: [[1.9, 'Anything in the calendar? No.'], [3.1, 'Up late last night? No.'], [4.4, 'Travelling? No.']] },
  asks: { big: 1, before: [press('#what'), 13250], look: at => [[0, ...at(4, -30, 15), 520], [4, ...at(4, -20, 5), 440]], hold: 3.3 },
  letter: { big: 1, before: [press('#what'), 17500], look: at => [[0, ...at(4, -60, 60), 760], [1.8, 640, 320, 980], [7, 640, 320, 940]] },
  back: { big: 1, before: [press('#what'), 20500, press('#letter button')], look: at => [[0, ...at(4, -20, 10), 520], [2.2, ...at(4, -20, 10), 500], [5, 640, 320, 1100]] },
  card: { low: 1, before: [flat(7), 500], look: () => [[0, 640, 320, 1060], [2.4, 640, 320, 1000], [4.6, 803, 254, 500], [16, 803, 256, 480]] },
  email: { low: 1, html: 'email', look: () => [[0, 640, 320, 1280], [3.6, 640, 322, 1240], [5.6, 640, 374, 860], [10, 640, 374, 848]] },
  sprites: { html: 'sprites', look: () => [[0, 640, 320, 1280], [24, 640, 320, 1220]] },
  close: { look: () => [[0, 640, 320, 1280], [3.6, 640, 330, 1240], [6, 640, 480, 640], [11, 640, 480, 620]] },
  end: { html: 'end', look: () => [[0, 640, 320, 1280], [6, 640, 320, 1240]] },
};
const ease = k => k * k * (3 - 2 * k);
function camera(keys, t) { let a = keys[0], b = keys[0]; for (const k of keys) if (k[0] <= t) a = k; else { b = k; break; } if (b[0] <= a[0]) b = a; const k = a === b ? 0 : ease((t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * k); }

// Our own three pages. Things with data-at appear at that second.
const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const HEAD = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:1280px;height:640px;overflow:hidden;background:radial-gradient(900px 560px at 50% 40%,#1c2750,#0a1128);color:#e6ecfb;font:400 21px/1.45 "Segoe UI",sans-serif}h1,h2{font-family:Georgia,serif;font-weight:400;color:#fff4dc;margin:0}[data-at]{opacity:0}</style><script>window.__at=t=>{for(const e of document.querySelectorAll('[data-at]')){const k=Math.max(0,Math.min(1,(t-e.dataset.at)/.45));e.style.opacity=k;e.style.transform='translateY('+(1-k)*10+'px)'}}</script>`;
const PAGES = {
  email: () => {
    const l = late.letters({ name: 'Aafi', usual: '10:00', answerHours: 1, friend: 'you', friendEmail: 'x', ownEmail: 'x', link: 'https://street-cakk2.sprites.app' }, { pass: 'CODE' }).ask;
    const text = safe(l.text).replace(/https:\S+CODE/, '<mark>https://street-cakk2.sprites.app/#okay=\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</mark>');
    return `${HEAD}<style>main{position:absolute;left:230px;top:72px;width:820px;height:500px;background:#fffdf8;color:#2b2430;border-radius:16px;padding:30px 40px;box-shadow:0 24px 70px #0008}main h2{color:#2b2430;font-size:34px}small{color:#7a6f80;font-size:17px;display:block;margin:4px 0 16px;padding-bottom:14px;border-bottom:1px solid #e6dfd2}p{white-space:pre-line;margin:0;font-size:19px;line-height:1.5}mark{background:#ffe2ab;color:#7a3d06;border-radius:5px;padding:2px 6px;font-weight:600}</style><main><h2>${safe(l.subject)}</h2><small>From the building, to me</small><p>${text}</p></main>`;
  },
  sprites: () => {
    const first = length(SCENES.find(s => s[0] === 'sprites')[2][0]), part = s => first * s, next = first + GAP, second = length(SCENES.find(s => s[0] === 'sprites')[2][1]);
    const box = (x, at, name, line, colour, tools) => `<section data-at="${at.toFixed(2)}" style="left:${x}px;border-color:${colour}"><i style="background:${colour}"></i><h2>${name}</h2><p>${line}</p>${tools.map(([t, when]) => `<b data-at="${when.toFixed(2)}">${t}</b>`).join('')}</section>`;
    return `${HEAD}<style>h1{position:absolute;top:42px;width:100%;text-align:center;font-size:44px}section{position:absolute;top:130px;width:366px;height:432px;border:2px solid;border-radius:18px;background:#0d1532e6;padding:28px 26px}section i{display:block;width:44px;height:52px;border-radius:4px;margin-bottom:18px;box-shadow:0 0 34px #f7bd6255}section h2{font-size:37px}section p{margin:8px 0 18px;font-size:24px;line-height:1.38;color:#c9d3ee;min-height:100px}section b{display:block;font-weight:600;font-size:22px;color:#fff4dc;background:#24305e;border-radius:10px;padding:9px 14px;margin-top:10px}</style><h1 data-at="0.2">Three small computers, kept apart</h1>`
      + box(66, part(0.19), 'The building', 'Public. Shows the shadows, and never sees my calendar.', '#92b6cc', [])
      + box(457, part(0.42), 'The guest flat', 'No internet. Turns what strangers say into one word.', '#8fa0d8', [['Pinecone matches words', next + 0.1], ['Deepgram listens', next + second * 0.24]])
      + box(848, part(0.79), 'My flat', 'Private. Claude reads my calendar here.', '#f7bd62', [['AgentMail sends the letters', next + second * 0.42], ['My own calendar connector', next + second * 0.68]]);
  },
  end: () => `${HEAD}<style>body{text-align:center}div{position:absolute;left:575px;top:66px;width:130px;height:148px;background:#f7bd62;border:9px solid #2a1623;box-shadow:0 0 120px 40px #f7bd6266}div:before,div:after{content:"";position:absolute;background:#2a1623}div:before{left:52px;top:0;width:8px;height:130px}div:after{left:0;top:52px;width:112px;height:8px}h1{position:absolute;top:262px;width:100%;font-size:78px}p{position:absolute;width:100%;margin:0;top:376px;font-size:27px;color:#ffd48a}p+p{top:446px;font-size:25px;color:#e6ecfb;line-height:1.6}small{position:absolute;bottom:34px;width:100%;left:0;font-size:18px;color:#aab6d8}</style><div></div><h1>Leave a Light On</h1><p>An AI agent built on Fly.io Sprites, for Hack-mas</p><p>aafi04.github.io/leave-a-light-on<br>github.com/Aafi04/leave-a-light-on</p><small>Not an emergency service.${VOICES ? ' The voice is an AI voice.' : ''}</small>`,
};

// The free copy, with the live building's address switched off
function serve() {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg' }, docs = path.join(ROOT, 'docs');
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(docs, u === '/' ? 'index.html' : u);
    if (u === '/live.js') { r.setHeader('content-type', TYPES['.js']); return r.end('window.LIVE = "http://127.0.0.1:9/";'); }
    if (u.startsWith('/own/')) { r.setHeader('content-type', TYPES['.html']); return r.end(PAGES[path.basename(u)]()); }
    if (!f.startsWith(docs) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
    r.end(u.endsWith('building.js') ? fs.readFileSync(f, 'utf8').replace('Math.min(devicePixelRatio || 1, 2)', SHARP).replace('% 3 === 0', '% 1 === 0') : fs.readFileSync(f));   // sharp close-ups
  }).listen(0, '127.0.0.1');
  return new Promise(ok => s.on('listening', () => ok([s, `http://127.0.0.1:${s.address().port}/`])));
}

async function film(name, url, only) {
  const s = SHOTS[name], c = await chrome(), long = secs(name, SCENES.find(x => x[0] === name)[2]) * (VOICES ? 1 : 1.1) + 0.4, n = Math.ceil(long * FPS);
  try {
    await c.cdp('Page.enable'); await c.cdp('Runtime.enable'); await c.cdp('Emulation.setDeviceMetricsOverride', { width: PAGE[0], height: PAGE[1], deviceScaleFactor: SHARP, mobile: false });
    if (!s.html) await c.cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage['light.tour'] = '1'; } catch { /* no page yet */ }" + CLOCK });
    await c.cdp('Page.navigate', { url: url + (s.html ? 'own/' + s.html : '') }); let at = () => [640, 320];
    if (!s.html) {
      for (let i = 0; i < 40; i++) { await wait(60); await c.js('window.__tick && __tick(33)'); }
      await c.js(`{ const e = document.createElement('style'); e.textContent = '#tag,#guide,.skip{display:none!important}*{caret-color:transparent!important}${s.big ? 'body>form,header{display:none!important}#tale{opacity:0!important}' : ''}'; document.head.append(e); dispatchEvent(new Event('resize')); }`);
      await c.js('__tick(20000)'); for (let i = 0; i < 40; i++) await c.js('__tick(33)');
      const spots = await c.js(`[...document.querySelectorAll('#flats button')].map(b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`); at = (i, dx = 0, dy = 0) => [spots[i][0] + dx, spots[i][1] + dy];
    } else await wait(300);
    const pass = async ms => { for (let left = ms; left > 0; left -= 50) await c.js(`__tick(${Math.min(50, left)})`); await wait(5); };
    for (const b of s.before || []) { if (typeof b === 'number') await pass(b); else { await c.js(b + ';0'); await wait(60); } }
    const keys = s.look(at), todo = Object.entries(s.at || {}).map(([t, w]) => [+t, w]).sort((a, b) => a[0] - b[0]); let done = 0;
    for (let i = 0; i < n; i++) {
      const t = i / FPS; while (todo.length && todo[0][0] <= t) { await c.js(todo.shift()[1] + ';0'); await wait(40); }
      if (s.html) await c.js(`__at(${t})`); else if (!(s.hold && t > s.hold)) await c.js(`__tick(${1000 / FPS})`);
      if (only && !only.includes(i)) { if (i % 10 === 0) await wait(1); continue; }
      let [x, y, w] = camera(keys, t); const h = w * PIC / W; x = Math.max(w / 2, Math.min(PAGE[0] - w / 2, x)); y = Math.max(h / 2, Math.min(PAGE[1] - h / 2, y));
      const r = await c.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: { x: x - w / 2, y: y - h / 2, width: w, height: h, scale: W / (w * SHARP) } });
      fs.writeFileSync(path.join(DIR, `${name}-${String(i).padStart(4, '0')}.jpg`), Buffer.from(r.data, 'base64')); done++;
    }
    return `${name}: ${done} of ${n} frames`;
  } finally { await c.close(); }
}

// Everything below runs inside Chrome: draw each frame with its caption and label, encode it, and wrap picture and sound in an MP4 file
const inPage = async (CUT, VOICE, FPS, W, H, PIC, LOUD) => {
  const cv = new OffscreenCanvas(W, H), c = cv.getContext('2d'), chunks = []; let config = null, bad = null, n = 0;
  const enc = new VideoEncoder({ output: (k, meta) => { if (meta.decoderConfig) config = meta.decoderConfig; const b = new Uint8Array(k.byteLength); k.copyTo(b); chunks.push({ b, key: k.type === 'key' }); }, error: e => { bad = e; } });
  enc.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 7e6, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' });
  const soft = (t, from, len = 0.3) => Math.max(0, Math.min(1, (t - from) / len)), pic = async (s, i) => createImageBitmap(await (await fetch(`/f/${s.name}-${String(Math.min(i, s.frames - 1)).padStart(4, '0')}.jpg`)).blob());
  for (const s of CUT) for (let i = 0; i < s.count; i++, n++) {
    if (bad) throw bad; const t = i / FPS, im = await pic(s, i); c.globalAlpha = 1; c.drawImage(im, 0, 0, W, PIC); im.close(); c.fillStyle = '#070c1f'; c.fillRect(0, PIC, W, H - PIC);
    if (i < 8 && n >= 8) { c.globalAlpha = 1 - (i + 1) / 8; c.fillRect(0, 0, W, PIC); c.globalAlpha = 1; }   // a short dip to dark between scenes
    if (s.panel) { const on = soft(t, s.panel[0][0] - 0.1); c.globalAlpha = on; c.fillStyle = '#070c1fd9'; c.beginPath(); c.roundRect(110, 300, 720, 340, 22); c.fill(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '600 42px "Segoe UI", sans-serif'; s.panel.forEach(([from, text], k) => { const a = soft(t, from), y = 380 + k * 92; c.globalAlpha = a; c.strokeStyle = '#f7bd62'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(155, y + 2); c.lineTo(168, y + 15); c.lineTo(191, y - 14); c.stroke(); c.fillStyle = '#e6ecfb'; c.fillText(text, 220, y); }); c.globalAlpha = 1; }
    if (s.label) { c.font = '600 27px "Segoe UI", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; const w = c.measureText(s.label).width + 40; const x = s.low ? W - w - 28 : 28, y = s.low ? PIC - 76 : 26; c.fillStyle = '#070c1fd9'; c.beginPath(); c.roundRect(x, y, w, 50, 12); c.fill(); c.fillStyle = '#d5dcf0'; c.fillText(s.label, x + 20, y + 26); }
    const now = s.words.filter(x => x[0] <= t).pop(); if (now) { c.font = '500 45px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff4dc'; c.globalAlpha = soft(t, now[0], 0.12); c.fillText(now[1], W / 2, PIC + (H - PIC) / 2 - 2); c.globalAlpha = 1; }
    const f = new VideoFrame(cv, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: n % 60 === 0 }); f.close(); if (enc.encodeQueueSize > 8) await new Promise(ok => setTimeout(ok, 10));
    if (n % 45 === 20) await fetch(`/still/${n}`, { method: 'POST', body: await cv.convertToBlob({ type: 'image/jpeg', quality: 0.8 }) });
  }
  await enc.flush(); if (bad) throw bad;
  const cat = a => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }, u32 = v => new Uint8Array([v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255]), u16 = v => new Uint8Array([v >> 8 & 255, v & 255]), u8 = v => new Uint8Array([v]), str = s => new TextEncoder().encode(s), zero = k => new Uint8Array(k);
  const box = (name, ...x) => { const d = cat(x); return cat([u32(d.length + 8), str(name), d]); }, full = (name, flags, ...x) => box(name, u32(flags), ...x), each = (l, f) => cat(l.map(f));
  const RATE = 48000, sound = []; let aac = null;
  if (VOICE.length) {
    const strip = new Float32Array(Math.round(n / FPS * RATE));
    for (const [name, from] of VOICE) { const raw = Uint8Array.from(atob(await (await fetch('/v/' + name)).text()), x => x.charCodeAt(0)).buffer, v = new DataView(raw), rate = v.getUint32(24, true), d = new Float32Array(raw.slice(44)); if (v.getUint16(20, true) !== 3 || v.getUint16(22, true) !== 1) throw new Error(name + '.wav must be one channel of 32-bit float'); const long = new OfflineAudioContext(1, Math.ceil(d.length / rate * RATE), RATE), b = long.createBuffer(1, d.length, rate), src = long.createBufferSource(); b.copyToChannel(d, 0); src.buffer = b; src.connect(long.destination); src.start(); const w = (await long.startRendering()).getChannelData(0), o = Math.round(from * RATE); let peak = 0, sum = 0, many = 0; for (const s of w) { const a = Math.abs(s); if (a > peak) peak = a; if (a > 0.02) { sum += s * s; many++; } } const gain = Math.min(0.92 / peak, LOUD / Math.sqrt(sum / many));   // every line equally loud, and none so loud that it crackles
      for (let i = 0; i < w.length && o + i < strip.length; i++) strip[o + i] += w[i] * gain; }
    const ae = new AudioEncoder({ output: (k, meta) => { if (meta.decoderConfig) aac = new Uint8Array(meta.decoderConfig.description); const b = new Uint8Array(k.byteLength); k.copyTo(b); sound.push(b); }, error: e => { bad = e; } }); ae.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 1, bitrate: 128000 });
    for (let i = 0; i < strip.length; i += 1024) { const part = new Float32Array(1024); part.set(strip.subarray(i, i + 1024)); const d = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: 1024, numberOfChannels: 1, timestamp: Math.round(i / RATE * 1e6), data: part }); ae.encode(d); d.close(); if (ae.encodeQueueSize > 50) await new Promise(ok => setTimeout(ok, 5)); }
    await ae.flush(); if (bad) throw bad;
  }
  const scale = FPS * 1000, len = chunks.length * 1000, ms = Math.round(len / scale * 1000), matrix = cat([u32(65536), zero(12), u32(65536), zero(12), u32(0x40000000)]), tag = (k, ...x) => { const d = cat(x); return cat([u8(k), u8(d.length), d]); }, dinf = () => box('dinf', full('dref', 0, u32(1), full('url ', 1)));
  const avc1 = box('avc1', zero(6), u16(1), zero(16), u16(W), u16(H), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), new Uint8Array([255, 255]), box('avcC', new Uint8Array(config.description)), box('colr', str('nclx'), u16(1), u16(1), u16(1), zero(1)));
  const track = (id, wide, high, loud, rate, length, kind, head, entry, sizes, times, keys, at) => box('trak', full('tkhd', 3, zero(8), u32(id), zero(4), u32(ms), zero(8), zero(4), u16(loud), zero(2), matrix, u32(wide * 65536), u32(high * 65536)),
    box('mdia', full('mdhd', 0, zero(8), u32(rate), u32(length), u16(0x55c4), zero(2)), full('hdlr', 0, zero(4), str(kind), zero(12), str(kind + '\0')),
      box('minf', head, dinf(), box('stbl', full('stsd', 0, u32(1), entry), full('stts', 0, u32(1), u32(sizes.length), u32(times)), keys, full('stsc', 0, u32(1), u32(1), u32(sizes.length), u32(1)), full('stsz', 0, u32(0), u32(sizes.length), each(sizes, u32)), full('stco', 0, u32(1), u32(at))))));
  const mp4a = aac && box('mp4a', zero(6), u16(1), zero(8), u16(1), u16(16), zero(4), u32(RATE * 65536), full('esds', 0, tag(3, u16(2), u8(0), tag(4, u8(0x40), u8(0x15), zero(3), u32(128000), u32(128000), tag(5, aac)), tag(6, u8(2)))));
  const sizes = chunks.map(k => k.b.length), pictures = sizes.reduce((x, y) => x + y, 0), keyed = full('stss', 0, u32(chunks.filter(k => k.key).length), each(chunks.map((k, i) => k.key ? i + 1 : 0).filter(Boolean), u32));
  const moov = at => box('moov', full('mvhd', 0, zero(8), u32(1000), u32(ms), u32(65536), u16(256), zero(10), matrix, zero(24), u32(3)),
    track(1, W, H, 0, scale, len, 'vide', full('vmhd', 1, zero(8)), avc1, sizes, 1000, keyed, at), ...(aac ? [track(2, 0, 0, 256, RATE, sound.length * 1024, 'soun', full('smhd', 0, zero(4)), mp4a, sound.map(b => b.length), 1024, zero(0), at + pictures)] : []));
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), head = ftyp.length + moov(0).length + 8, file = cat([ftyp, moov(head), box('mdat', ...chunks.map(k => k.b), ...sound)]);
  await fetch('/done', { method: 'POST', body: file }); return { seconds: n / FPS, megabytes: +(file.length / 1e6).toFixed(1), voiceLines: VOICE.length };
};

// Captions: one short line at a time. Long sentences break at a comma, or else near the middle.
function pieces(text) {
  const out = []; for (const s of text.split(/(?<=[.?!]) /)) { const split = p => { if (p.length <= 66) return [p]; const mid = p.length / 2, cuts = [...p.matchAll(/, | (?=so |and |is |that )/g)].map(m => m.index + (m[0] === ', ' ? 1 : 0)), at = cuts.length ? cuts.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] : p.lastIndexOf(' ', mid); return [...split(p.slice(0, at).trim()), ...split(p.slice(at).trim())]; }; out.push(...split(s)); }
  return out.reduce((l, p) => { if (l.length && l[l.length - 1].length + p.length < 46) l[l.length - 1] += ' ' + p; else l.push(p); return l; }, []);
}
async function cut(out) {
  let clock = 0; const VOICE = [], CUT = SCENES.map(([name, label, lines]) => {
    let t = name === 'hook' ? 0.3 : 0.12; const words = []; for (const l of lines) { const long = length(l), list = pieces(l[1]), all = list.join('').length; if (VOICES) VOICE.push([l[0], clock + t]); const quiet = VOICES && heard(l[0]) ? 0.8 : 0; let at = t + (quiet && 0.2); for (const p of list) { words.push([at, p]); at += (long - quiet) * p.length / all; } t += long + GAP; }
    const count = Math.round(secs(name, lines) * FPS), frames = fs.readdirSync(DIR).filter(f => f.startsWith(name + '-')).length; if (!frames) throw new Error(name + ' has not been filmed'); if (frames < count) console.log(`${name}: ${count - frames} frames short, the last one is held`); clock += count / FPS; return { name, label, count, frames, words, panel: SHOTS[name].panel, low: SHOTS[name].low };
  });
  const stills = path.join(DIR, 'stills'); fs.rmSync(stills, { recursive: true, force: true }); fs.mkdirSync(stills);
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)).on('end', () => { fs.writeFileSync(q.url === '/done' ? out : path.join(stills, path.basename(q.url).padStart(4, '0') + '.jpg'), Buffer.concat(b)); r.end('ok'); }); return; }
    if (q.url.startsWith('/v/')) return r.end(fs.readFileSync(path.join(VOICES, path.basename(q.url) + '.wav')).toString('base64'));   // as text: download managers grab sound files on their way to Chrome
    if (q.url.startsWith('/f/')) return r.end(fs.readFileSync(path.join(DIR, path.basename(q.url)))); r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>cut</title>');
  }).listen(0, '127.0.0.1'); await new Promise(ok => server.on('listening', ok));
  const c = await chrome(); try { await c.cdp('Page.enable'); await c.cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` }); await wait(600); console.log(path.relative(process.cwd(), out), JSON.stringify(await c.js(`(${inPage})(${JSON.stringify(CUT)},${JSON.stringify(VOICE)},${FPS},${W},${H},${PIC},0.16)`))); } finally { await c.close(); server.close(); }
}

(async () => {
  const [what, ...rest] = process.argv.slice(2); fs.mkdirSync(DIR, { recursive: true });
  if (what === 'lines') return console.log(JSON.stringify(SCENES.flatMap(s => s[2]).map(([n, text]) => [n, text.replace('On 30 December', 'On the thirtieth of December').replace('Fly.io', 'Fly dot I O'), 1]), null, 1), 'about', Math.round(SCENES.reduce((s, x) => s + secs(x[0], x[2]), 0)), 'seconds');
  if (what === 'short') return console.log(SCENES.map(([n, , l]) => [n, +secs(n, l).toFixed(1), fs.readdirSync(DIR).filter(f => f.startsWith(n + '-')).length / FPS]).map(([n, want, have]) => `${n} needs ${want} s, has ${have.toFixed(1)} s${have < want ? '  TOO SHORT' : ''}`).join('\n'));
  if (what === 'cut') return cut(path.resolve(rest[0] || 'video/demo.mp4'));
  const [server, url] = await serve(), few = process.env.ONLY && process.env.ONLY.split(',').map(t => Math.round(t * FPS));
  try { for (const name of rest.length ? rest : Object.keys(SHOTS)) { for (const f of fs.readdirSync(DIR)) if (f.startsWith(name + '-')) fs.unlinkSync(path.join(DIR, f)); console.log(await film(name, url, few)); } } finally { server.close(); }
})().then(() => process.exit(), e => { console.error(e.message); process.exit(1); });
