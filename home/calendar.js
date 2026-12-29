// Reads an iCal feed and returns the timed events happening at a given moment. All-day events are marked allDay.
const DAY = 864e5, DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
// Turns a wall-clock time in a named zone into a real moment
function moment(v, tz) {
  if (/^\d{8}$/.test(v)) v += 'T000000';
  const m = v.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/); if (!m) return null;
  const wall = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]); if (m[7]) return wall;
  const off = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).map(x => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t; };
  try { return wall - off(wall - off(wall)); } catch { return wall - 19800000; }
}
const local = (t, tz) => new Date(t).toLocaleDateString('en-CA', { timeZone: tz });
function parse(ics, home) {
  const out = []; let e = null;
  for (const raw of ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (raw === 'BEGIN:VEVENT') { e = { ex: [] }; continue; }
    if (raw === 'END:VEVENT') { if (e && e.start && e.status !== 'CANCELLED') out.push(e); e = null; continue; }
    if (!e) continue;
    const i = raw.indexOf(':'), [name, ...ps] = raw.slice(0, i).split(';'), v = raw.slice(i + 1), tz = (ps.find(p => p.startsWith('TZID=')) || 'TZID=' + home).slice(5).replace(/"/g, '');
    if (name === 'DTSTART') { e.start = moment(v, tz); e.allDay = /^\d{8}$/.test(v); e.tz = v.endsWith('Z') ? home : tz; } else if (name === 'DTEND') e.end = moment(v, tz);
    else if (name === 'SUMMARY') e.title = v.replace(/\\n/gi, ' ').replace(/\\(.)/g, '$1').slice(0, 120); else if (name === 'STATUS') e.status = v; else if (name === 'UID') e.uid = v;
    else if (name === 'RRULE') e.rule = Object.fromEntries(v.split(';').map(x => x.split('='))); else if (name === 'EXDATE') e.ex.push(...v.split(',').map(x => moment(x, tz))); else if (name === 'RECURRENCE-ID') e.was = moment(v, tz);
  }
  return out;
}
function happening(ics, now = Date.now(), home = 'Asia/Kolkata') {
  const all = parse(ics, home), moved = new Set(all.filter(e => e.was).map(e => e.uid + e.was)), hits = [];
  for (const e of all) {
    const len = (e.end || e.start + (e.allDay ? DAY : 36e5)) - e.start, add = s => { if (s <= now && now < s + len && !e.ex.includes(s) && (e.was || !moved.has(e.uid + s))) hits.push({ title: e.title || 'Busy', allDay: e.allDay, start: s, end: s + len }); };
    if (!e.rule) { add(e.start); continue; }
    const r = e.rule, gap = +(r.INTERVAL || 1), until = r.UNTIL ? (moment(r.UNTIL, e.tz) ?? Date.UTC(+r.UNTIL.slice(0, 4), r.UNTIL.slice(4, 6) - 1, +r.UNTIL.slice(6, 8)) + DAY) : Infinity;
    const first = Date.parse(local(e.start, e.tz)), clock = new Date(e.start).toLocaleTimeString('en-GB', { timeZone: e.tz }).replace(/:/g, ''), by = r.BYDAY ? r.BYDAY.split(',') : [DAYS[new Date(first).getUTCDay()]];
    let count = 0; const cap = r.COUNT ? +r.COUNT : Infinity, last = Date.parse(local(now, e.tz));
    for (let d = first; d <= last && count < cap; d += DAY) {
      const n = Math.round((d - first) / DAY), date = new Date(d), wk = Math.floor((n + new Date(first).getUTCDay()) / 7);
      const on = r.FREQ === 'DAILY' ? n % gap === 0 && (!r.BYDAY || by.includes(DAYS[date.getUTCDay()])) : r.FREQ === 'WEEKLY' ? wk % gap === 0 && by.includes(DAYS[date.getUTCDay()]) : r.FREQ === 'YEARLY' ? date.toISOString().slice(5, 10) === new Date(first).toISOString().slice(5, 10) : r.FREQ === 'MONTHLY' && !r.BYDAY ? date.getUTCDate() === new Date(first).getUTCDate() : n === 0;
      if (!on) continue; count++; if (d < last - len - 3 * DAY) continue;   // long past: count it, but don't work out its exact time
      const s = moment(date.toISOString().slice(0, 10).replace(/-/g, '') + 'T' + clock, e.tz);
      if (s > until) break; if (s > now - len - DAY) add(s);
    }
  }
  return hits.sort((a, b) => !!a.allDay - !!b.allDay || b.start - a.start);
}
// Everything between two moments, earliest first
function ahead(ics, from, to) {
  const seen = new Map(); for (let t = from; t <= to; t += 15 * 6e4) for (const e of happening(ics, t)) seen.set(e.title + e.start, e);
  return [...seen.values()].sort((a, b) => a.start - b.start);
}
module.exports = { happening, ahead };
