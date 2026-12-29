// The last look, on a fake clock with a pretend Claude: when it may hold the question back, when it must ask, and who gets to see it.
// Run from the project folder: node tools/test/last.js
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), { createHash } = require('crypto');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'last')), at = f => path.join(D, f), O = 'o'.repeat(32), T = s => Date.parse(s + '+05:30'), sleep = ms => new Promise(ok => setTimeout(ok, ms));
for (const f of ['home.js', 'late.js', 'calendar.js']) fs.copyFileSync('home/' + f, at(f)); fs.copyFileSync('street/server.js', at('server.js')); fs.writeFileSync(at('door.key'), 'k');
// The pretend Claude says whatever is in say.json, and keeps what it was asked
fs.writeFileSync(at('claude.js'), `const fs=require('fs');let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{if(s.includes('Decide how many hours'))return console.log('{"hours":2,"because":"normal"}');if(!s.includes('last_sign_of_them>'))return console.log('none');fs.appendFileSync(${JSON.stringify(at('asked.txt'))},s+'\\n=====\\n');const m=JSON.parse(fs.readFileSync(${JSON.stringify(at('say.json'))}));if(m.fail)process.exit(1);setTimeout(()=>console.log(m.raw||JSON.stringify(m)),m.slow||0)})`);
const event = (t, a, b) => `BEGIN:VEVENT\nDTSTART;TZID=Asia/Kolkata:${a}\nDTEND;TZID=Asia/Kolkata:${b}\nSUMMARY:${t}\nUID:${a}\nEND:VEVENT\n`; const cal = http.createServer((q, r) => r.end(event('Secret flight to Delhi', '20261221T093000', '20261221T110000'))).listen(9390, '127.0.0.1');
let good = 0, n = 0; const t = (name, v, seen) => { n++; if (v) good++; else console.log('BAD', name, seen ?? ''); };
let street, port = 9270;
const read = f => { try { return JSON.parse(fs.readFileSync(at(f))); } catch { return null; } }, say = m => fs.writeFileSync(at('say.json'), JSON.stringify(m));
const api = (p, o = {}) => fetch(`http://127.0.0.1:${port}/api/${p}`, o).then(r => r.json()), mine = (p = 'home', method = 'GET') => api(p, { method, headers: { 'x-window': O } }), notes = l => (l.notes || []).map(x => [x.what, x.why, x.hours].filter(Boolean).join(' ')).join(', ');
async function begin(seen, opened) {   // a fresh street and a fresh agent, on 21 December
  if (street) { street.kill(); port += 2; } for (const f of ['h.json', 'held.json', 'late-state.json', 'plans.json', 'signs.json', 'outbox.json', 'asked.txt', 'last.json', 'w.json', 'd.json', 'k.json']) fs.rmSync(at(f), { force: true });
  fs.writeFileSync(at('late.json'), JSON.stringify({ usual: '10:00', graceHours: 2, answerHours: 1, name: 'A', friend: 'B', send: false })); fs.writeFileSync(at('late-state.json'), JSON.stringify({ day: '2026-12-20', due: T('2026-12-20T12:00'), stage: 'ok' })); fs.writeFileSync(at('h.json'), JSON.stringify({ seen: T(seen), opened: opened ? T(opened) : 0 }));
  street = spawn(process.execPath, [at('server.js')], { env: { ...process.env, PORT: port, DOOR: port + 1, OWNER: createHash('sha256').update(O).digest('hex'), STATE: at('w.json'), DAY: at('d.json'), KNOCKS: at('k.json'), HOME_STATE: at('h.json'), PAGES: D }, stdio: 'inherit' }); await sleep(450);
}
const run = when => new Promise(ok => { const p = spawn(process.execPath, [at('home.js')], { env: { ...process.env, ...(when && { FAKE_NOW: when + '+05:30' }), STREET_URL: `http://127.0.0.1:${port + 1}`, CALENDAR_URL: 'http://127.0.0.1:9390/x', CLAUDE: `${process.execPath.includes(' ') ? 'node' : process.execPath} ${at('claude.js')}` } }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += 'ERR ' + d); p.on('close', () => ok(o.trim().replace(/\n/g, ' / '))); });
const looks = () => { try { return fs.readFileSync(at('asked.txt'), 'utf8').split('=====').length - 1; } catch { return 0; } };
(async () => {
  let o;
  // Up until nearly four in the morning: it waits, and strangers don't hear of it
  await begin('2026-12-21T03:40'); say({ thinking: 'Up until 3:40, so asleep.', decision: 'wait', hours: 2, because: 'up late' });
  o = await run('2026-12-21T11:50'); t('no look before the time is up', looks() === 0, o);
  o = await run('2026-12-21T12:00'); t('waits when there is a reason', !(await mine()).asking && read('held.json')['2026-12-21'].hours === 4, o); t('the owner sees why', notes(await mine()) === 'wait up late 2', notes(await mine())); t('strangers see nothing', notes(await api('day')) === '');
  t('Claude gets the last sign', /03:40/.test(fs.readFileSync(at('asked.txt'), 'utf8')));
  o = await run('2026-12-21T12:10'); t('and does not look again at once', looks() === 1, o);
  o = await run('2026-12-21T14:00'); t('then looks again', looks() === 2 && read('held.json')['2026-12-21'].hours === 6, o);
  o = await run('2026-12-21T16:00'); t('a third time', looks() === 3 && read('held.json')['2026-12-21'].hours === 8, o);
  o = await run('2026-12-21T18:00'); t('after three looks it must ask', (await mine()).asking && looks() === 3, o); t('and says why', notes(await mine()).endsWith('ask limit'), notes(await mine()));
  o = await run('2026-12-21T19:00'); t('no answer: the letter to the friend', (read('outbox.json') || []).filter(l => l.what === 'tell').length === 1, o); t('still nobody else knows', notes(await api('day')) === '');
  await mine('home/okay', 'POST'); t('once they are back, the diary is open', /wait up late 2.*ask limit, tell/.test(notes(await api('day'))), notes(await api('day')));
  t('nothing private on the street', !/Delhi|flight|3:40|asleep/i.test(JSON.stringify([await api('day'), await mine(), read('h.json')])));
  // Nothing to explain it
  await begin('2026-12-20T22:00'); say({ thinking: 'Nothing.', decision: 'ask', because: 'nothing' }); o = await run('2026-12-21T12:00'); t('asks when nothing explains it', (await mine()).asking && notes(await mine()) === 'ask nothing', o);
  o = await run('2026-12-21T12:10'); t('asks only once', looks() === 1, o);
  // Claude may not hold it back for no reason, for ever, or in its own words
  for (const [name, m] of [['no reason, no waiting', { decision: 'wait', hours: 3, because: 'nothing' }], ['a made-up reason', { decision: 'wait', hours: 3, because: 'they said so' }], ['no numbers', { decision: 'wait', hours: 'never', because: 'busy' }], ['nonsense', { raw: 'I think they are fine!' }], ['Claude is away', { fail: true }]]) { await begin('2026-12-20T22:00'); say(m); o = await run('2026-12-21T12:00'); t(name + ': asks', (await mine()).asking, o); }
  await begin('2026-12-20T22:00'); say({ decision: 'wait', hours: 9999, because: 'travel' }); o = await run('2026-12-21T12:00'); t('9,999 hours becomes 3', read('held.json')?.['2026-12-21'].hours === 5, o); t('a journey is only "busy" on the street', notes(await mine()) === 'wait busy 3', notes(await mine()));
  // A small sign: the page was opened, but nothing was said
  await begin('2026-12-20T22:00', '2026-12-21T11:40'); say({ decision: 'wait', hours: 3, because: 'around' }); o = await run('2026-12-21T12:00'); t('Claude hears that the page was opened', /anything>Mon,? 11:40/.test(fs.readFileSync(at('asked.txt'), 'utf8'))); t('which is worth one hour at most', read('held.json')?.['2026-12-21'].hours === 3, o);
  // An ordinary day
  await begin('2026-12-21T09:30'); say({ fail: true }); o = await run('2026-12-21T12:00'); t('heard from them: no look, a short note for everyone', looks() === 0 && notes(await api('day')) === 'fine', o); o = await run('2026-12-21T12:10'); t('one note a day', notes(await api('day')) === 'fine');
  // They speak up while Claude is thinking (this one runs on the real clock)
  await begin('2026-12-10T09:30'); const now = new Date(Date.now() - 2.5 * 36e5), ist = f => now.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', ...f }); fs.writeFileSync(at('late.json'), JSON.stringify({ ...read('late.json'), usual: ist({ hour: '2-digit', minute: '2-digit' }) })); fs.writeFileSync(at('late-state.json'), JSON.stringify({ day: '2026-12-10', due: 0, stage: 'ok' }));
  say({ decision: 'ask', because: 'nothing', slow: 2500 }); const p = run(); for (let i = 0; i < 60 && !looks(); i++) await sleep(100); await mine('home/okay', 'POST'); o = await p; t('they spoke up meanwhile: no question', looks() === 1 && !(await mine()).asking && !/ask/.test(notes(await mine())), o);
  const x = await mine('home?back'); await sleep(300); t('opening the page is not an answer', read('h.json').opened > 0 && x.away === false);
  console.log(good + '/' + n); street.kill(); cal.close(); process.exit(good === n ? 0 : 1);
})().catch(e => { console.error(e); street?.kill(); process.exit(1); });
