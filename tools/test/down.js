// When things break: the building is down, a letter won't send, or they said they're not okay. On a fake clock with a pretend Claude and a pretend mailbox.
// Run from the project folder: node tools/test/down.js
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), { createHash } = require('crypto');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'down')), at = f => path.join(D, f), O = 'o'.repeat(32), T = s => Date.parse('2026-12-2' + s + '+05:30'), sleep = ms => new Promise(ok => setTimeout(ok, ms));
for (const f of ['home.js', 'late.js', 'calendar.js']) fs.copyFileSync('home/' + f, at(f)); fs.copyFileSync('street/server.js', at('server.js')); fs.writeFileSync(at('door.key'), 'k');
fs.writeFileSync(at('claude.js'), `let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(s.includes('last_sign_of_them>')?'{"decision":"ask","because":"nothing"}':s.includes('Decide how many hours')?'{"hours":2,"because":"normal"}':'none'))`);
let post = [], broken = false; const box = http.createServer((q, r) => { let s = ''; q.on('data', d => s += d).on('end', () => { if (broken) { r.writeHead(500); return r.end(); } post.push(JSON.parse(s)); r.end('{}'); }); }).listen(9490, '127.0.0.1');
let good = 0, n = 0, street, port = 9470; const t = (name, v, seen) => { n++; if (v) good++; else console.log('BAD', name, seen ?? ''); }, sent = who => post.filter(l => l.to === who).map(l => l.subject).join(' | ');
const up = async () => { street = spawn(process.execPath, [at('server.js')], { env: { ...process.env, PORT: port, DOOR: port + 1, OWNER: createHash('sha256').update(O).digest('hex'), STATE: at('w.json'), DAY: at('d.json'), KNOCKS: at('k.json'), HOME_STATE: at('h.json'), PAGES: D }, stdio: 'inherit' }); await sleep(450); }, off = () => new Promise(ok => { if (street.exitCode !== null || street.signalCode) return ok(); street.on('close', ok); street.kill(); });
const mine = (p = '', method = 'GET') => fetch(`http://127.0.0.1:${port}/api/home${p}`, { method, headers: { 'x-window': O } }).then(r => r.json()), set = m => { const f = at('h.json'), h = JSON.parse(fs.readFileSync(f)); fs.writeFileSync(f, JSON.stringify({ ...h, ...m })); };
async function begin(seen) {
  if (street) await off(); port += 2; post = []; broken = false; for (const f of fs.readdirSync(D)) if (/\.json$/.test(f)) fs.rmSync(at(f));
  fs.writeFileSync(at('late.json'), JSON.stringify({ usual: '10:00', graceHours: 2, answerHours: 1, name: 'A', friend: 'B', ownEmail: 'me', friendEmail: 'friend', send: true })); fs.writeFileSync(at('late-state.json'), JSON.stringify({ day: '2026-12-20', due: T('0T12:00'), stage: 'ok' })); fs.writeFileSync(at('h.json'), JSON.stringify({ seen: T(seen) })); await up();
}
const look = async (...times) => { let o = ''; for (const w of times) o += await new Promise(ok => { const p = spawn(process.execPath, [at('home.js')], { env: { ...process.env, FAKE_NOW: `2026-12-2${w}+05:30`, STREET_URL: `http://127.0.0.1:${port + 1}`, MAIL_URL: 'http://127.0.0.1:9490', INBOX: 'x', CLAUDE: `${process.execPath.includes(' ') ? 'node' : process.execPath} ${at('claude.js')}` } }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += 'ERR ' + d); p.on('close', () => ok(o + ' / ')); }); return o.replace(/\n/g, ' '); };
(async () => {
  let o;
  // The building goes down before the question
  await begin('0T22:00'); await look('1T09:00'); await off(); o = await look('1T09:10'); t('one failed look worries nobody', !post.length, o);
  o = await look('1T10:20'); t('after an hour the owner is told', sent('me') === "I can't see the building" && !sent('friend'), o); o = await look('1T12:10', '1T12:50'); t('not before the hour to answer is over', !sent('friend') && post.length === 1, o);
  o = await look('1T13:00'); t("then the friend hears that it can't tell", sent('friend') === "I can't tell if A is okay" && /most likely my fault/.test(post[1].text), o); o = await look('1T13:10', '2T13:30'); t('once', post.length === 2, o);
  await up(); o = await look('2T13:40'); t('back up: the page shows the question', (await mine()).asking === true && post.length === 2, o); await off(); set({ seen: T('2T14:00'), asking: false }); await up(); o = await look('2T14:10'); t('and the friend hears that all is well', sent('friend').endsWith('A is okay'), sent('friend')); o = await look('2T14:20'); t('once, too', post.length === 3, o);
  // Down after the question
  await begin('0T22:00'); o = await look('1T12:00'); t('asks', sent('me') === 'Are you okay?', o); await off(); o = await look('1T12:30', '1T13:00'); t('down after asking: the friend is still told, and why', sent('friend') === 'Could you check on A?' && /can't be reached right now/.test(post[1]?.text), o);
  // A short gap, on a day they were already heard from
  await begin('1T09:30'); await look('1T12:00'); await off(); o = await look('1T12:10', '1T12:40'); await up(); o += await look('1T12:50'); t('a short gap: nothing', !post.length, o);
  // Letters that fail
  await begin('0T22:00'); broken = true; o = await look('1T12:00'); t('the question is on the page even if its letter fails', (await mine()).asking && !post.length, o); broken = false; o = await look('1T12:30'); t('its letter is sent again', sent('me') === 'Are you okay?', o); o = await look('1T13:10'); t('and the hour starts there', !sent('friend'), o); set({}); o = await look('1T13:30'); t('then the friend', sent('friend') === 'Could you check on A?' && !/didn't go through/.test(post[1].text), o);
  await off(); set({ seen: T('1T14:00'), asking: false }); await up(); broken = true; o = await look('1T14:10'); broken = false; t('"A is okay" fails', !/is okay/.test(sent('friend')), o); o = await look('1T14:20'); t('and is sent again', sent('friend').endsWith('A is okay'), o);
  await begin('0T22:00'); broken = true; await look('1T12:00', '1T12:30'); broken = false; fs.writeFileSync(at('late-state.json'), JSON.stringify({ ...JSON.parse(fs.readFileSync(at('late-state.json'))), askedAt: T('1T11:50') })); o = await look('1T13:00'); t('a question that never arrived: the friend is told so', /didn't go through/.test(post.find(l => l.to === 'friend')?.text), o);
  await begin('0T22:00'); await look('1T12:00'); await off(); set({ opened: T('1T12:20') }); await up(); o = await look('1T13:00'); t('the friend hears that the page was opened', /opened at 12:20/.test(post.find(l => l.to === 'friend')?.text), o);
  // "I'm not okay"
  await begin('1T09:00'); await off(); set({ low: T('1T09:30') }); await up(); o = await look('1T12:00'); t("heard from them, but it didn't sound okay: it still asks", sent('me') === 'Are you okay?' && !/last look/.test(o), o); o = await look('1T13:00'); t('and tells', sent('friend') === 'Could you check on A?', o);
  await begin('1T09:00'); await off(); set({ low: T('1T08:30') }); await up(); o = await look('1T12:00', '1T13:00'); t('they said they were okay after that: nothing', !post.length, o);
  console.log(good + '/' + n); street.kill(); box.close(); process.exit(good === n ? 0 : 1);
})().catch(e => { console.error(e); street?.kill(); process.exit(1); });
