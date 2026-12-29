// Makes docs/, the free backup copy for GitHub Pages: the same page, plus one recorded day of flat 8 for when Fly.io is off.
// node tools/backup.js [where to read the day from] [address of the live building] [address of this copy, for its link preview]
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = path.join(root, 'docs');
const FROM = process.argv[2] || 'http://localhost:8124/', LIVE = process.argv[3] || 'https://street-cakk2.sprites.app/';
(async () => {
  const r = await fetch(new URL('api/day', FROM)); if (!r.ok) throw new Error('day ' + r.status);
  const d = await r.json(), events = d.events.filter(e => e[1] === d.home).map(e => e.slice(0, 4));   // only the owner's window, never a visitor's
  // A git history can't forget, so the recording leaves out sleeping hours and special days: those moments show a candle instead
  for (const e of events) if (e[2] && !['said', 'calendar'].includes(e[3])) e.length = 2, e.push(null);
  for (let i = events.length - 1; i >= 0; i--) if (!events[i][2] && !(i && events[i - 1][2])) events.splice(i, 1);
  if (!events.length) throw new Error('nothing recorded for the owner yet');
  for (const f of ['index.html', 'building.js', 'words.js', 'tour.js', 'shadows/figure.js', 'shadows/moves.js']) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, 'pages', f), path.join(out, f)); }
  fs.copyFileSync(path.join(root, 'pages', 'card.jpg'), path.join(out, 'card.jpg'));
  if (process.argv[4]) { const p = path.join(out, 'index.html'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('https://street-cakk2.sprites.app/', process.argv[4])); }
  fs.writeFileSync(path.join(out, 'live.js'), `window.LIVE = ${JSON.stringify(LIVE)};\n`); fs.writeFileSync(path.join(out, '.nojekyll'), '');
  fs.writeFileSync(path.join(out, 'day.json'), JSON.stringify({ home: d.home, to: d.to, events, plan: d.plan, notes: d.notes }));
  console.log(`docs/ made, ${events.length} changes recorded`);
})().catch(e => { console.error(e.message); process.exit(1); });
