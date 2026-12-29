// The whole agent on a fake clock, with real Claude, a pretend calendar and a pretend street. Needs Claude signed in, so run it on flat-home:
// put home/*.js, street/server.js, pages/index.html and this file into one new, empty folder there, then: node agent.js. It sends no emails and touches nothing real.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'), at = f => path.join(__dirname, f);
if (fs.existsSync(at('late.json'))) { console.log('Use a new, empty folder: this one has settings in it.'); process.exit(1); }
const event = (title, a, b, uid) => `BEGIN:VEVENT\nDTSTART;TZID=Asia/Kolkata:${a}\nDTEND;TZID=Asia/Kolkata:${b}\nSUMMARY:${title}\nUID:${uid}\nEND:VEVENT\n`;
let calendar = '', down = false; http.createServer((q, r) => { if (down) { r.writeHead(500); return r.end(); } r.end(calendar); }).listen(9190, '127.0.0.1');
fs.writeFileSync(at('door.key'), 'test'); fs.writeFileSync(at('late.json'), JSON.stringify({ usual: '10:00', graceHours: 2, answerHours: 1, name: 'A', friend: 'B', send: false })); fs.writeFileSync(at('habits.json'), '{"sleep":["23:00","07:00"]}');
const T = s => Date.parse(s + '+05:30'); fs.writeFileSync(at('h.json'), JSON.stringify({ seen: T('2026-12-29T22:00') }));
const street = spawn('node', [at('server.js')], { env: { ...process.env, PORT: 9180, DOOR: 9181, STATE: at('w.json'), DAY: at('d.json'), KNOCKS: at('k.json'), HOME_STATE: at('h.json'), PAGES: at('pages') }, stdio: 'inherit' });
const look = when => new Promise(ok => { const p = spawn('node', [at('home.js')], { env: { ...process.env, FAKE_NOW: when + '+05:30', STREET_URL: 'http://127.0.0.1:9181', CALENDAR_URL: 'http://127.0.0.1:9190/x' } }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += 'ERR ' + d); p.on('close', () => ok(o.trim().replace(/\n/g, ' / '))); });
const api = p => fetch('http://127.0.0.1:9180/api/' + p).then(r => r.json()), read = f => { try { return JSON.parse(fs.readFileSync(at(f))); } catch { return null; } };
let good = 0, n = 0; const t = (name, v, seen) => { n++; if (v) good++; console.log(v ? 'ok ' : 'BAD', name, v ? '' : seen); };
(async () => {
  await new Promise(ok => setTimeout(ok, 700)); const flight = event('Flight to Delhi', '20261230T093000', '20261230T141000', 1);
  let o = await look('2026-12-30T04:30'); t('no plan in the night', !read('plans.json'), o);
  calendar = flight; o = await look('2026-12-30T05:10'); const p = (read('plans.json') || {})['2026-12-30']; t('plans a longer wait for a flight', p && p.hours > 2 && p.why === 'travel', o); t('the street hears nothing of a journey', (await api('day')).plan?.why === 'busy', JSON.stringify(await api('day')));
  o = await look('2026-12-30T05:20'); t('does not plan twice', !/plan:/.test(o), o);
  o = await look('2026-12-30T10:00'); t('the window travels', (await api('building')).windows.some(w => w.flat === 7 && w.doing === 'bus'), o);
  o = await look('2026-12-30T12:10'); t('at noon it does not worry', !read('h.json').asking, o);
  down = true; o = await look('2026-12-30T13:00'); t('a broken calendar changes no plan', p && read('plans.json')['2026-12-30'].hours === p.hours, o); down = false;
  o = await look('2026-12-30T18:10'); await new Promise(ok => setTimeout(ok, 200)); t('later it asks', read('h.json').asking, o);
  o = await look('2026-12-30T19:20'); t('then it writes to the friend, once', (read('outbox.json') || []).filter(l => l.what === 'tell').length === 1, o);
  t('nothing private on the street', !/Delhi|Flight/.test(JSON.stringify([await api('day'), await api('building'), read('h.json'), read('d.json')])));
  console.log(good + '/' + n); street.kill(); process.exit(good === n ? 0 : 1);
})();
