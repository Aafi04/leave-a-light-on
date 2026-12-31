// Makes the short video for X: films every shot of shots.js, adds the words, and writes one MP4. Free, and nothing to install.
// node tools/video/make.js video/x.mp4          films and cuts        node tools/video/make.js video/x.mp4 --cut   cuts again without filming
// Needs the test copy (node tools/test/look.js) and, for the real shot, the tunnel to the building.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { SHOTS, FPS, SIZE, chrome } = require('./shots.js');
const OUT = path.resolve(process.argv[2] || 'video/x.mp4'), DIR = process.env.FRAMES || path.join(require('os').tmpdir(), 'light-frames');
const filmed = s => { try { return fs.statSync(path.join(DIR, s + '-0000.jpg')).mtime.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); } catch { return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); } }, STORY = 'Simulated neighbour. The story is sped up.';
// [shot, seconds, words: [from, big line, small line], label]
const CUT = [
  ['lit', 2.5, [[0, 'If you live alone,', ''], [1.15, 'who notices when\nyou go quiet?', '']], STORY],
  ['dark', 3.7, [[0, "By now, Asha's light\nis always on.", ''], [1.7, 'Their AI agent\nchecks the day.', 'Calendar: nothing on|Up late last night? No|Last sign of them: yesterday']], STORY],
  ['asks', 2, [[0, 'So it asks.', ''], [1.1, 'No answer.', '']], STORY],
  ['letter', 2.8, [[0, 'It writes to the one\nfriend they chose.', '']], STORY],
  ['knock', 3.1, [[0, 'The friend knocks.', ''], [1.35, 'And there they are.', '']], STORY],
  ['real', 1.4, [[0, 'This window is real.', '']], `The real page, filmed on ${filmed('real')}.`],
  ['diary', 3.1, [[0, 'On 30 December I went\nquiet. Its agent noticed.', '']], `The real page, filmed on ${filmed('diary')}. Its emails go only to its owner for now.`],
  [null, 1.4, [[0, 'Leave a Light On', 'An AI agent on three Fly.io Sprites']], ''],
];

// Everything below runs inside Chrome: draw each frame, encode it, wrap the result in an MP4 file
const inPage = async (CUT, FPS, SIZE, counts) => {
  const cv = new OffscreenCanvas(SIZE, SIZE), c = cv.getContext('2d'), pic = async (shot, i) => createImageBitmap(await (await fetch(`/f/${shot}-${String(Math.min(i, counts[shot] - 1)).padStart(4, '0')}.jpg`)).blob());
  const chunks = []; let config = null, bad = null; const enc = new VideoEncoder({ output: (k, meta) => { if (meta.decoderConfig) config = meta.decoderConfig; const b = new Uint8Array(k.byteLength); k.copyTo(b); chunks.push({ b, key: k.type === 'key' }); }, error: e => { bad = e; } });
  enc.configure({ codec: 'avc1.640028', width: SIZE, height: SIZE, bitrate: 9e6, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' });
  const soft = (t, from, len = 0.14) => Math.max(0, Math.min(1, (t - from) / len));
  function words(list, t, secs, label) {
    let k = 0; while (k + 1 < list.length && list[k + 1][0] <= t) k++; const [from, big, small] = list[k], first = k === 0, a = first && from === 0 && list === CUT[0][2] ? 1 : soft(t, from);
    if (big && !(label === '')) {
      const lines = big.split('\n'), size = 78, top = 44, tall = lines.length * size * 1.12 + (small ? 34 + small.split('|').length * 50 : 0);
      const g = c.createLinearGradient(0, 0, 0, top + tall + 130); g.addColorStop(0, '#070c1ff5'); g.addColorStop(0.68, '#070c1fd9'); g.addColorStop(1, '#070c1f00'); c.fillStyle = g; c.fillRect(0, 0, SIZE, top + tall + 130);
      c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#fff4dc'; c.font = `400 ${size}px Georgia, serif`; lines.forEach((l, i) => c.fillText(l, SIZE / 2, top + i * size * 1.12));
      if (small) { c.font = '600 36px "Segoe UI", sans-serif'; const rows = small.split('|'), wide = Math.max(...rows.map(r => c.measureText(r).width)) + 50, x = SIZE / 2 - wide / 2; c.textAlign = 'left'; rows.forEach((r, i) => { const on = soft(t, from + 0.35 + i * 0.5); if (!on) return; const y = top + lines.length * size * 1.12 + 22 + i * 50; c.globalAlpha = a * on; c.strokeStyle = '#f7bd62'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x + 10, y + 33); c.lineTo(x + 29, y + 9); c.stroke(); c.fillStyle = '#e6ecfb'; c.fillText(r, x + 50, y); }); }
      c.globalAlpha = 1;
    }
    if (label) { c.font = '600 29px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(label).width + 44; c.fillStyle = '#070c1fe0'; c.beginPath(); c.roundRect(SIZE / 2 - w / 2, SIZE - 78, w, 52, 12); c.fill(); c.fillStyle = '#d5dcf0'; c.fillText(label, SIZE / 2, SIZE - 51); }
  }
  let n = 0, last = null; const stills = [];
  for (const [shot, secs, list, label] of CUT) for (let i = 0; i < Math.round(secs * FPS); i++, n++) {
    const t = i / FPS; if (bad) throw bad;
    if (shot) {
      const im = await pic(shot, i); c.globalAlpha = 1; c.drawImage(im, 0, 0, SIZE, SIZE);
      if (shot === 'lit') { const k = (t - 0.75) / 0.7, dark = k <= 0 ? 0 : k >= 1 ? 1 : Math.sin(k * 30) > 0.35 ? 0.15 : 0.35 + k * 0.65; if (dark) { const im2 = await pic('out', i); c.globalAlpha = dark; c.drawImage(im2, 0, 0, SIZE, SIZE); c.globalAlpha = 1; im2.close(); } }
      if (last !== shot && last && i === 0) { /* a straight cut */ } im.close(); last = shot;
    } else {
      const im = await pic('real', 9999); c.filter = 'blur(14px)'; c.drawImage(im, -30, -30, SIZE + 60, SIZE + 60); c.filter = 'none'; im.close(); c.fillStyle = `rgba(7,12,31,${0.55 + 0.33 * soft(t, 0, 0.4)})`; c.fillRect(0, 0, SIZE, SIZE);
      const x = SIZE / 2, w = 150, h = 170, y = 250; c.globalAlpha = soft(t, 0.05); const g = c.createRadialGradient(x, y + h / 2, 30, x, y + h / 2, 330); g.addColorStop(0, '#f7bd6299'); g.addColorStop(1, '#f7bd6200'); c.fillStyle = g; c.fillRect(x - 330, y + h / 2 - 330, 660, 660); c.fillStyle = '#f7bd62'; c.fillRect(x - w / 2, y, w, h); c.strokeStyle = '#2a1623'; c.lineWidth = 10; c.strokeRect(x - w / 2, y, w, h); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.moveTo(x - w / 2, y + h * 0.4); c.lineTo(x + w / 2, y + h * 0.4); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#fff4dc'; c.font = '400 104px Georgia, serif'; c.fillText(list[0][1], x, 500); c.font = '400 41px "Segoe UI", sans-serif'; c.fillStyle = '#ffd48a'; c.fillText(list[0][2], x, 645); c.globalAlpha = 1;
    }
    if (shot) words(list, t, secs, label);
    const f = new VideoFrame(cv, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: n % 60 === 0 }); f.close(); if (enc.encodeQueueSize > 8) await new Promise(ok => setTimeout(ok, 15));
    if (n % 15 === 0) { stills.push(n); await fetch(`/still/${n}`, { method: 'POST', body: await cv.convertToBlob({ type: 'image/jpeg', quality: 0.8 }) }); }
  }
  await enc.flush();
  // MP4: boxes inside boxes
  const cat = a => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }, u32 = v => new Uint8Array([v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255]), u16 = v => new Uint8Array([v >> 8 & 255, v & 255]), str = s => new TextEncoder().encode(s), zero = k => new Uint8Array(k);
  const box = (name, ...x) => { const d = cat(x); return cat([u32(d.length + 8), str(name), d]); }, full = (name, flags, ...x) => box(name, u32(flags), ...x), each = (l, f) => cat(l.map(f));
  const scale = FPS * 1000, len = chunks.length * 1000, ms = Math.round(len / scale * 1000), matrix = cat([u32(65536), zero(12), u32(65536), zero(12), u32(0x40000000)]);
  const avc1 = box('avc1', zero(6), u16(1), zero(16), u16(SIZE), u16(SIZE), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), new Uint8Array([255, 255]), box('avcC', new Uint8Array(config.description)), box('colr', str('nclx'), u16(1), u16(1), u16(1), zero(1)));
  const moov = at => box('moov', full('mvhd', 0, zero(8), u32(1000), u32(ms), u32(65536), u16(256), zero(10), matrix, zero(24), u32(2)),
    box('trak', full('tkhd', 3, zero(8), u32(1), zero(4), u32(ms), zero(8), zero(8), matrix, u32(SIZE * 65536), u32(SIZE * 65536)),
      box('mdia', full('mdhd', 0, zero(8), u32(scale), u32(len), u16(0x55c4), zero(2)), full('hdlr', 0, zero(4), str('vide'), zero(12), str('video\0')),
        box('minf', full('vmhd', 1, zero(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl', full('stsd', 0, u32(1), avc1), full('stts', 0, u32(1), u32(chunks.length), u32(1000)), full('stss', 0, u32(chunks.filter(k => k.key).length), each(chunks.map((k, i) => k.key ? i + 1 : 0).filter(Boolean), u32)), full('stsc', 0, u32(1), u32(1), u32(chunks.length), u32(1)), full('stsz', 0, u32(0), u32(chunks.length), each(chunks, k => u32(k.b.length))), full('stco', 0, u32(1), u32(at)))))));
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), head = ftyp.length + moov(0).length + 8, data = cat(chunks.map(k => k.b));
  const file = cat([ftyp, moov(head), box('mdat', data)]); await fetch('/done', { method: 'POST', body: file }); return { frames: n, seconds: n / FPS, bytes: file.length };
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true }); fs.mkdirSync(path.dirname(OUT), { recursive: true });
  if (!process.argv.includes('--cut')) { const names = Object.keys(SHOTS), one = async () => { while (names.length) { const s = names.shift(); await new Promise((ok, no) => spawn(process.execPath, [path.join(__dirname, 'shots.js'), s, DIR], { stdio: 'inherit' }).on('close', code => code ? no(new Error(s + ' failed')) : ok())); } }; await Promise.all([one(), one(), one()]); }
  const counts = {}; for (const s of Object.keys(SHOTS)) counts[s] = fs.readdirSync(DIR).filter(f => f.startsWith(s + '-')).length;
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)).on('end', () => { fs.writeFileSync(q.url === '/done' ? OUT : path.join(DIR, `still_${path.basename(q.url).padStart(4, '0')}.jpg`), Buffer.concat(b)); r.end('ok'); }); return; }
    if (q.url.startsWith('/f/')) return r.end(fs.readFileSync(path.join(DIR, path.basename(q.url)))); r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>cut</title>');
  }).listen(0, '127.0.0.1'); await new Promise(ok => server.on('listening', ok));
  const c = await chrome(); try { await c.cdp('Page.enable'); await c.cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` }); await new Promise(ok => setTimeout(ok, 600)); console.log(path.relative(process.cwd(), OUT), JSON.stringify(await c.js(`(${inPage})(${JSON.stringify(CUT)},${FPS},${SIZE},${JSON.stringify(counts)})`))); } finally { await c.close(); server.close(); }
  process.exit();
})().catch(e => { console.error(e.message); process.exit(1); });
