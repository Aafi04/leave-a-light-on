// The street: the public page. It knows which windows are lit and which shadow is in each. It never stores what anyone typed or said.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { createHash, randomUUID } = require('crypto'), { execFile } = require('child_process');
const EX = new Set(['sleep', 'tea', 'cook', 'eat', 'laptop', 'read', 'call', 'scroll', 'guitar', 'dance', 'lift', 'pray', 'brush', 'shower', 'tv', 'sweep', 'dog', 'bus', 'sad', 'gift', 'tree', 'cat', 'game', 'draw', 'gaze', 'party', 'closed']);
const GUEST = process.env.GUEST_URL || 'http://mind--flat-guest.sprite.internal', EMPTY = process.env.GUEST_EMPTY || '';
const PAGES = process.env.PAGES ? path.resolve(process.env.PAGES) : path.resolve(__dirname, 'pages'), FILE = process.env.STATE || path.join(__dirname, 'windows.json');
const VISITOR_FLATS = [2, 8, 9, 13, 3, 16, 5, 14, 0, 10, 17], STAY = 3 * 36e5, HOME = 7;   // the rest belong to simulated neighbours and flat 8's owner
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' };
// Saves one at a time to a spare file first, so two people moving in at once (or a crash) can't leave half a file behind
const saving = {};
function write(file, value) {
  const job = saving[file] ||= {}; job.next = JSON.stringify(value); if (job.busy) return;
  const go = () => { const data = job.next; job.next = null; job.busy = true; fs.writeFile(file + '.new', data, e => { const done = () => job.next ? go() : job.busy = false; if (e) return done(); fs.rename(file + '.new', file, done); }); }; go();
}
let windows = {}; try { windows = JSON.parse(fs.readFileSync(FILE)) || {}; } catch { /* first run */ }
// The owner's own window. Whoever holds the owner's key (only its hash is here) may light it, answer the late light, or say they're away.
const OWNER = (process.env.OWNER || '').toLowerCase(), HOMEFILE = process.env.HOME_STATE || path.join(__dirname, 'home.json');
let home = { seen: 0, away: 0, asking: false, looks: 0, day: '' }; try { home = { ...home, ...JSON.parse(fs.readFileSync(HOMEFILE)) }; } catch { /* first run */ }
const saveHome = () => write(HOMEFILE, home);
const isOwner = who => !!OWNER && createHash('sha256').update(who).digest('hex') === OWNER;
// Only something ordinary counts as being fine. Once a question is waiting, because they went quiet or said something that didn't sound okay, only its buttons answer it.
const waiting = () => home.asking || home.low > home.seen, sign = () => waiting() ? stirred() : seenNow(), stirred = low => { home.opened = Date.now(); if (low) home.low = Math.max(home.opened, (home.seen || 0) + 1); saveHome(); };   // danger wins a tie
const seenNow = () => { home.seen = Math.max(Date.now(), home.low || 0); home.away = 0; home.asking = false; delete home.pass; saveHome(); };
const dayNow = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), midnight = () => Date.parse(dayNow() + 'T00:00+05:30') + 864e5;
// The last two days, for the replay: when, which flat, which shadow. Never who. For flat 8 also what kind of thing its agent went by.
const WHY = new Set(['calendar', 'special', 'habit']), PLANS = new Set(['normal', 'late night', 'busy', 'celebration', 'day off']); let looked = 0, warmed = 0;
// The agent's own diary lines about checking on the owner. Only these words, and strangers don't see a silence until the owner is back.
const NOTES = new Set(['fine', 'wait', 'ask', 'tell', 'back']), SILENCE = new Set(['nothing', 'quiet', 'up late', 'busy', 'celebration', 'around', 'limit']);
// Notes go after two days, except the last time they went quiet, from the question to hearing from them: that stays until the next time.
const quiet = l => { const b = l.findLastIndex(n => n.what === 'back'), a = b < 0 ? -1 : l.slice(0, b).findLastIndex(n => n.what === 'ask'); return a < 0 ? [] : l.slice(a, b + 1); }, unforgotten = l => { const q = quiet(l); return l.filter(n => Date.now() - n.at < 2 * 864e5 || q.includes(n)); };
const notes = all => unforgotten(home.notes || []).filter(n => all || open(n)).map(n => all && !open(n) ? { ...n, mine: true } : n), open = n => n.what === 'fine' || n.what === 'back' || home.seen > n.at;
const DAYFILE = process.env.DAY || path.join(__dirname, 'day.json');
let events = []; try { events = JSON.parse(fs.readFileSync(DAYFILE)) || []; } catch { /* first run */ }
const over = {};   // when a light ran out, if that is why it is off
function save() {
  let changed = false;
  for (let f = 0; f < 18; f++) {
    const w = windows[f], doing = w ? w.doing : null, was = events.findLast(e => e[1] === f);
    if (doing !== (was ? was[2] : null)) { events.push([w ? w.at : over[f] || Date.now(), f, doing, ...(w ? w.why ? [w.why] : [] : over[f] ? ['over'] : [])]); changed = true; }
    delete over[f];
  }
  if (changed) { events = events.filter(e => Date.now() - e[0] < 48 * 36e5).slice(-3000); write(DAYFILE, events); }
  write(FILE, windows);
}
const sweep = () => { let out = false; for (const [f, w] of Object.entries(windows)) if (Date.now() - w.at > STAY) { over[f] = w.at + STAY; delete windows[f]; out = true; } if (out) save(); };
save();
// What anyone may see of the last day: flat 8's shadows, but for visitors only that a light was on
function day() {
  const lit = {}, out = [];
  for (const e of events) { if (e[1] === HOME) out.push(e); else if (!!e[2] !== !!lit[e[1]]) { lit[e[1]] = !!e[2]; out.push([e[0], e[1], e[2] && 'closed']); } }
  // Nothing older than a day, except what each window showed when that day began
  const from = Date.now() - 24 * 36e5, last = {}; for (const e of out) if (e[0] < from) last[e[1]] = e;
  return out.filter(e => e[0] >= from || last[e[1]] === e);
}
// The free backup page may talk to this building from its own address
const ORIGINS = (process.env.ORIGIN || '').split(',').filter(Boolean);

// Limits, so one visitor can't use up the free credit
const from = new Map(), hits = new Map(); let today = 0, heard = 0, capDay = '';
function allowed(ip) {
  const now = Date.now(), d = new Date().toDateString(); if (d !== capDay) { capDay = d; today = heard = 0; hits.clear(); }
  const mine = hits.get(ip) || []; if (mine.filter(t => now - t < 6e4).length >= 12 || mine.length >= 100 || today >= 1200) return false;
  mine.push(now); hits.set(ip, mine); today++; return true;
}
// After each visitor the guest flat goes back to its empty checkpoint, once it has been quiet for a moment
let busy = 0, timer, resetting = Promise.resolve();
function resetSoon(wait = 8000) {
  clearTimeout(timer); if (!EMPTY) return;
  timer = setTimeout(() => { if (busy) return resetSoon(); resetting = new Promise(ok => execFile('sprite-env', ['sprite', 'restore', 'flat-guest', EMPTY], { timeout: 30000 }, (e, out, err) => { console.log(e ? 'reset failed: ' + (err || e.message).slice(0, 200) : 'flat-guest emptied'); ok(); if (e) resetSoon(6e4); })); }, wait);
}
async function ask(body, type) {
  clearTimeout(timer); await resetting; busy++;
  try {
    // While the guest flat wakes up, Fly.io lets only so many callers wait at its door and turns the rest away (502), so they try again
    let r; for (const wait of [0, 500, 1300, 2600]) { if (wait) await new Promise(ok => setTimeout(ok, wait * (0.7 + Math.random() * 0.6))); r = await fetch(GUEST + '/shadow', { method: 'POST', headers: { 'content-type': type }, body, signal: AbortSignal.timeout(20000) }); if (r.status < 500) break; }
    if (!r.ok) throw new Error('flat ' + r.status);
    const { shadow, help } = await r.json(); return { doing: shadow === null ? null : EX.has(shadow) ? shadow : 'closed', help: help === true };
  } finally { busy--; resetSoon(); }
}
// Knocks: hello without words. Each one waits for the person it was meant for, who can wave back. Nothing else can be said.
const KNOCKFILE = process.env.KNOCKS || path.join(__dirname, 'knocks.json'), WAIT = 24 * 36e5;
let knocks = {}; try { knocks = JSON.parse(fs.readFileSync(KNOCKFILE)) || {}; } catch { /* first run */ }
const keyOf = who => isOwner(who) ? 'home' : createHash('sha256').update(who).digest('hex').slice(0, 16);
const flatOf = key => { const f = Object.keys(windows).find(f => windows[f].key === key); return f === undefined ? null : +f; };
const recent = new Map(), taps = new Map();
const keep = (key, l) => { if (l.length) knocks[key] = l; else delete knocks[key]; write(KNOCKFILE, knocks); };
function tooMany(map, key, max, ms) { const now = Date.now(), l = (map.get(key) || []).filter(t => now - t < ms); if (l.length >= max) return true; if (map.size > 5000) map.clear(); l.push(now); map.set(key, l); return false; }
function leave(to, k) {
  for (const [key, l] of Object.entries(knocks)) { knocks[key] = l.filter(k => Date.now() - k.at < WAIT); if (!knocks[key].length) delete knocks[key]; }
  knocks[to] = [...(knocks[to] || []), { at: Date.now(), ...k }].slice(-5); write(KNOCKFILE, knocks);
}
function knock(who, m, json, ip) {
  if (tooMany(taps, ip, 20, 6e4)) return json(429, {});
  const me = keyOf(who); sweep();
  const reply = m.back ?? m.seen;
  if (typeof reply === 'string') {
    const k = (knocks[me] || []).find(k => k.id === reply); if (!k) return json(404, {});
    keep(me, knocks[me].filter(x => x !== k)); if (m.back) leave(k.from, { back: true, flat: flatOf(me) });
  } else {
    const w = !Number.isInteger(m.flat) ? null : m.flat === HOME ? { key: 'home' } : windows[m.flat]; if (!w || w.key === me) return json(404, {});   // flat 8 can be knocked on even when only its candle is lit
    // One knock per person every ten minutes, and a few per address, so nobody can push out everyone else's
    if (tooMany(recent, me + '>' + w.key, 1, 10 * 6e4) || tooMany(recent, ip + '>' + w.key, 3, 10 * 6e4)) return json(200, { again: true });
    leave(w.key, { id: randomUUID(), from: me, flat: flatOf(me) });
  }
  if (me === 'home') sign();
  json(200, {});
}
// A knock stays until it is answered or put away; a wave is handed over once. The sender's key never leaves the street.
function collect(who) {
  const me = keyOf(who), l = (knocks[me] || []).filter(k => Date.now() - k.at < WAIT);
  if (l.some(k => k.back)) keep(me, l.filter(k => !k.back));
  return l.map(k => ({ id: k.id, back: k.back, flat: k.flat, at: k.at }));
}
const list = () => { sweep(); return Object.entries(windows).map(([flat, w]) => ({ flat: +flat, doing: w.doing, at: w.at, home: +flat === HOME || undefined })); };

// Pages are read once and sent squeezed
const files = new Map();
function page(name) {
  const file = path.join(PAGES, path.normalize(name)); if (!file.startsWith(PAGES + path.sep)) return null;
  const at = fs.statSync(file, { throwIfNoEntry: false }); if (!at || !at.isFile()) return null;
  let p = files.get(file); if (p && p.mtime === at.mtimeMs) return p;
  const data = fs.readFileSync(file), type = TYPES[path.extname(file).slice(1)] || 'application/octet-stream';
  p = { mtime: at.mtimeMs, data, type, small: /text|svg/.test(type) ? zlib.gzipSync(data) : null, tag: `"${createHash('sha256').update(data).digest('hex').slice(0, 16)}"` }; files.set(file, p); return p;
}
// Whatever a stranger sends, the building stays up
process.on('uncaughtException', e => console.error('survived:', e.message));
const safely = handler => (req, res) => { try { handler(req, res); } catch (e) { console.error('refused:', e.code || e.message); if (!res.headersSent) res.writeHead(400, { 'content-type': 'application/json' }); res.end('{}'); } };
http.createServer(safely((req, res) => {
  const url = new URL(req.url, 'http://x'), json = (code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
  if (ORIGINS.includes(req.headers.origin)) {
    res.setHeader('access-control-allow-origin', req.headers.origin); res.setHeader('vary', 'origin');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, x-window', 'access-control-max-age': '86400' }); return res.end(); }
  }
  if (url.pathname === '/api/day') { sweep(); return json(200, { home: HOME, to: Date.now(), events: day(), plan: home.plan && Date.now() - home.plan.at < 864e5 ? home.plan : undefined, notes: notes(false) }); }
  if (url.pathname === '/api/building') return json(200, { windows: list(), home: HOME, looked, looks: home.day === dayNow() ? home.looks : 0 });
  // Someone is about to type: wake the guest flat now, so the first answer is quick
  if (url.pathname === '/api/warm' && req.method === 'POST') { if (!busy && Date.now() - warmed > 3e4) { warmed = Date.now(); resetting.then(() => fetch(GUEST + '/up', { signal: AbortSignal.timeout(20000) })).catch(() => {}); } return json(200, {}); }
  if (url.pathname.startsWith('/api/home')) {
    // Never in the public list: a late light is nobody else's business
    // The "Are you okay?" email holds a link that answers this one question, once, from any phone. Only its hash is here.
    if (req.method === 'POST' && url.pathname === '/api/home/okay' && home.asking && home.pass && sha(req.headers['x-pass'] || '') === home.pass) { seenNow(); return json(200, {}); }
    if (!isOwner(String(req.headers['x-window'] || ''))) return json(404, {});
    if (req.method === 'POST' && url.pathname === '/api/home/okay') seenNow();
    if (req.method === 'POST' && url.pathname === '/api/home/low') stirred(true);   // the page saw a line about danger. The line itself stays there
    if (req.method === 'POST' && url.pathname === '/api/home/away') { seenNow(); home.away = midnight(); saveHome(); }
    // Opening the page or coming back to it isn't an answer, but the agent may take it as a small sign
    if (url.searchParams.has('back')) { home.opened = Date.now(); saveHome(); }
    return json(200, { asking: home.asking, low: home.low > home.seen, away: home.away > Date.now(), notes: notes(true) });
  }
  if (url.pathname === '/api/knocks' || url.pathname === '/api/knock') {
    const who = String(req.headers['x-window'] || ''); if (!/^[\w-]{20,64}$/.test(who)) return json(400, {});
    if (url.pathname === '/api/knocks') return json(200, { knocks: collect(who) });
    if (req.method !== 'POST') return json(405, {});
    let s = ''; req.on('data', b => { s += b; if (s.length > 200) req.destroy(); });
    req.on('end', () => { let m; try { m = JSON.parse(s); } catch { /* below */ } if (!m || typeof m !== 'object') return json(400, {}); try { knock(who, m, json, req.headers['fly-client-ip'] || req.socket.remoteAddress); } catch (e) { console.error('refused a knock:', e.message); json(400, {}); } });
    return;
  }
  if (url.pathname === '/api/move' && req.method === 'POST') {
    const who = String(req.headers['x-window'] || ''), type = String(req.headers['content-type'] || '').startsWith('audio/') ? req.headers['content-type'] : 'application/json';
    if (!/^[\w-]{20,64}$/.test(who)) return json(400, {});
    const ip = req.headers['fly-client-ip'] || req.socket.remoteAddress, spoken = type !== 'application/json';
    if (!isOwner(who) && (!allowed(ip) || (spoken && ++heard > 300))) return json(429, {});   // listening costs more than reading, so it has its own daily limit
    const parts = []; let size = 0;
    req.on('data', b => { size += b.length; if (size > (spoken ? 4e5 : 4e3)) { json(413, {}); req.destroy(); } else parts.push(b); });
    req.on('end', async () => {
      try {
        const { doing, help } = await ask(Buffer.concat(parts), type); if (!doing) return json(200, { doing: null }); if (help) { if (isOwner(who)) stirred(true); return json(200, { doing: null, help }); }   // somebody may be in danger: nothing is shown on the street
        if (isOwner(who)) {
          const ask = home.asking ? 'still' : waiting() || doing === 'sad' ? 'low' : doing === 'closed' ? 'unsure' : undefined; if (ask) stirred(doing === 'sad'); else seenNow();
          windows[HOME] = { key: 'home', doing, why: 'said', at: Date.now(), said: Date.now() }; save(); return json(200, { flat: HOME, doing, at: windows[HOME].at, ask });
        }
        sweep(); const key = createHash('sha256').update(who).digest('hex').slice(0, 16);
        let flat = Object.keys(windows).find(f => windows[f].key === key) ?? VISITOR_FLATS.find(f => !windows[f]);
        if (flat === undefined) {   // full: the oldest visitor moves out, but one address with many windows loses its own first
          const many = {}; for (const f of VISITOR_FLATS) { const a = from.get(windows[f].key); if (a) (many[a] ||= []).push(f); }
          const crowd = Object.values(many).sort((a, b) => b.length - a.length)[0], pick = crowd && crowd.length > 2 ? crowd : VISITOR_FLATS;
          flat = pick.reduce((a, b) => windows[a].at < windows[b].at ? a : b);
        }
        if (from.size > 500) from.clear(); from.set(key, ip);   // only in memory, never saved
        windows[flat] = { key, doing, at: Date.now() }; save(); json(200, { flat: +flat, doing, at: windows[flat].at });
      } catch (e) { console.error(e.message); json(502, {}); }
    });
    return;
  }
  const p = page(decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)); if (!p) return json(404, {});
  const zip = p.small && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), head = { 'content-type': p.type, 'cache-control': 'no-cache', etag: p.tag, vary: 'accept-encoding', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
  if (req.headers['if-none-match'] === p.tag) { res.writeHead(304, head); return res.end(); }
  res.writeHead(200, { ...head, ...(zip && { 'content-encoding': 'gzip' }) }); res.end(req.method === 'HEAD' ? undefined : zip ? p.small : p.data);
})).listen(process.env.PORT || 8080, '0.0.0.0');

// A second, private door. Only the owner's flat may knock here, and it can only name a shadow.
// Two locks: a Fly.io grant decides who can reach it, and door.key, a secret that only the two Sprites hold.
let lock = process.env.DOOR_KEY || ''; try { lock ||= fs.readFileSync(path.join(__dirname, 'door.key'), 'utf8').trim(); } catch { console.error('no door.key: the side door is protected by the Fly.io grant alone'); }
const sha = v => createHash('sha256').update(String(v)).digest('hex');
http.createServer(safely((req, res) => {
  const done = code => { res.writeHead(code); res.end(); };
  if (lock && sha(req.headers['x-door'] || '') !== sha(lock)) return done(404);
  if (req.method === 'GET' && req.url === '/home') { looked = Date.now(); if (home.day !== dayNow()) { home.day = dayNow(); home.looks = 0; } home.looks++; saveHome(); res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(home)); }
  if (req.method !== 'POST' || req.url !== '/home') return done(404);
  let s = ''; req.on('data', b => { s += b; if (s.length > 200) req.destroy(); });
  req.on('end', () => {
    let m, d; try { m = JSON.parse(s); d = m.doing; } catch { return done(400); }
    if (!m || typeof m !== 'object') return done(400);
    if (typeof m.asking === 'boolean') { home.asking = m.asking; if (!m.asking) delete home.pass; else if (/^[0-9a-f]{64}$/.test(m.pass)) home.pass = m.pass; saveHome(); return done(204); }
    if (m.note) {
      const { what, why, hours, sent } = m.note; if (!NOTES.has(what) || (why !== undefined && !SILENCE.has(why)) || (hours !== undefined && !(hours >= 1 && hours <= 8))) return done(400);
      home.notes = [...unforgotten(home.notes || []), { at: Date.now(), what, why, hours: hours && Math.round(hours), sent: sent === true || undefined }].slice(-12); saveHome(); return done(204);
    }
    // How long the agent decided to wait today before worrying: only shorter, usual or longer, and why, from a fixed list
    if (m.plan === null) { delete home.plan; saveHome(); return done(204); }
    if (m.plan) { if (!PLANS.has(m.plan.why) || ![-1, 0, 1].includes(m.plan.wait) || !(m.plan.days >= 0 && m.plan.days <= 7)) return done(400); home.plan = { at: Date.now(), why: m.plan.why, wait: m.plan.wait, days: Math.floor(m.plan.days) }; saveHome(); return done(204); }
    // What they said themselves comes first: for 90 minutes over anything, and for the full three hours over having nothing to go by
    if (windows[HOME] && Date.now() - (windows[HOME].said || 0) < (d === null ? STAY : 90 * 6e4)) return done(202);
    if (d === null) delete windows[HOME]; else if (EX.has(d)) windows[HOME] = { key: 'home', doing: d, at: Date.now(), ...(WHY.has(m.why) && { why: m.why }) }; else return done(400);
    save(); done(204);
  });
})).listen(process.env.DOOR || 8081, '0.0.0.0');
