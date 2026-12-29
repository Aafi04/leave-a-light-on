// Runs whole days on a fake clock, one look every ten minutes. No emails, no network: node late.test.js
const { step } = require('./late.js'), T = s => Date.parse(s + '+05:30');
const cfg = { usual: '09:00', graceHours: 2, answerHours: 1 };
function run(from, to, events = [], c = cfg) {
  let state = null, seen = T('2026-12-28T10:00'), away = 0; const log = [];
  for (let t = T(from); t <= T(to); t += 6e5) {
    for (const [at, what, arg] of events) if (T(at) <= t && T(at) > t - 6e5) { if (what === 'seen') seen = T(at); if (what === 'away') away = T(arg); }
    const [s, a] = step(c, state, t, seen, away); state = s;
    for (const x of a) log.push(x + ' ' + new Date(t + 198e5).toISOString().slice(8, 16).replace('T', ' '));
  }
  return log.join(', ');
}
const CASES = [
  ['a normal day', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T08:30', 'seen']]), ''],
  ['never answers', run('2026-12-28T12:00', '2026-12-31T23:00'), 'ask 29 11:00, tell 29 12:00'],
  ['answers the question', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T11:25', 'seen']]), 'ask 29 11:00, clear 29 11:30'],
  ['comes back after the email', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T15:05', 'seen']]), 'ask 29 11:00, tell 29 12:00, relief 29 15:10'],
  ['said they were away', run('2026-12-28T12:00', '2026-12-30T10:00', [['2026-12-28T22:00', 'away', '2026-12-29T23:59'], ['2026-12-28T22:00', 'seen']]), ''],
  ['up at 1 am, then silent', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T01:00', 'seen']]), 'ask 29 11:00, tell 29 12:00'],
  ['up early at 5 am', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T05:00', 'seen']]), ''],
  ['switched on in the afternoon', run('2026-12-28T15:00', '2026-12-28T23:50'), ''],
  ['late two days, back between', run('2026-12-28T12:00', '2026-12-30T23:00', [['2026-12-29T14:00', 'seen']]), 'ask 29 11:00, tell 29 12:00, relief 29 14:00, ask 30 11:00, tell 30 12:00'],
  ['a night person, past midnight', run('2026-12-28T12:00', '2026-12-29T22:00', [], { ...cfg, usual: '23:00' }), 'ask 29 01:00, tell 29 02:00'],
  ['the agent waits longer: up late', run('2026-12-28T12:00', '2026-12-29T23:00', [['2026-12-29T13:30', 'seen']], { ...cfg, plans: { '2026-12-29': 5 } }), ''],
  ['longer, but still silent', run('2026-12-28T12:00', '2026-12-29T23:00', [], { ...cfg, plans: { '2026-12-29': 5 } }), 'ask 29 14:00, tell 29 15:00'],
  ['a plan can\'t switch it off', run('2026-12-28T12:00', '2026-12-29T23:00', [], { ...cfg, plans: { '2026-12-29': 9999 } }), 'ask 29 17:00, tell 29 18:00'],
  ['a nonsense plan is ignored', run('2026-12-28T12:00', '2026-12-29T23:00', [], { ...cfg, plans: { '2026-12-29': 'never' } }), 'ask 29 11:00, tell 29 12:00'],
  ['away yesterday, a new plan today', run('2026-12-28T06:00', '2026-12-29T13:30', [['2026-12-28T07:00', 'away', '2026-12-28T23:59']], { ...cfg, plans: { '2026-12-29': 5 } }), ''],
];
let ok = 0; for (const [name, got, want] of CASES) got === want ? ok++ : console.log(`BAD ${name}\n  got  ${got}\n  want ${want}`);
console.log(`${ok}/${CASES.length}`); process.exit(ok === CASES.length ? 0 : 1);
