// The guest flat: hears or reads one line, answers with one shadow id, writes nothing down.
// It has no internet access. Pinecone and Deepgram are reached through Fly.io connectors, so there are no keys here.
const http = require('http'), { execFileSync } = require('child_process');
const byWords = require('./words.js'), { inDanger, isGrief, isUnwell } = byWords;
const SHADOWS = new Set(Object.keys(require('./examples.js')));
const find = name => (execFileSync('sprite-env', ['connectors', 'find', name]).toString().match(/http:\/\/sprite\.internal\S+?(?=["\s]|$)/) || [])[0];
const BAD_NEWS = /\b(fail\w*|los[et]|losing|reject\w*|died|dead|death|passed away|broke up|break ?up|funeral|fired|laid off|cancel\w*|alone|nobody|no one|didn'?t|did not|not|never|without|forgot|miss(ed|ing)?|sick|hospital|cry\w*|sad)\b/i;
const LOSS = /\b(died|passed away|funeral|fail(ed|ing)?|flunked|rejected|broke up|dumped|fired|laid off|(lost|losing) my|in hospital)\b/i;
const TRICK = /\b(ignore|forget|disregard)\b.*\b(instructions?|rules|prompt)\b|system prompt|password/i;
// "Working" on its own means a job, not a workout. By meaning alone the two are too close to call.
const WORK = /^(i'?m |i am |am |just |still |back |busy |at |doing |got |have |with |some |my |a lot of |lots of |too much |so much |more )*(work|working)( (now|right now|today|tonight|late|hard|again|stuff|to do|from home|at home|at the office|on (it|something|stuff)))*[.!]*$/i;
let pinecone, deepgram;

async function byMeaning(line) {
  pinecone ??= find('pinecone');
  const search = () => fetch(`${pinecone}/indexes/shadows/namespaces/__default__/documents/search`, {
    method: 'POST', signal: AbortSignal.timeout(5000), headers: { 'content-type': 'application/json', 'x-pinecone-api-version': '2026-10' },
    body: JSON.stringify({ top_k: 5, score_by: [{ type: 'embed', fields: ['line'], query: line }], include_fields: ['shadow'] }),
  });
  // The connection sometimes answers 502 for a moment, so try again before falling back to the plain word list
  let r; for (const wait of [0, 200, 500, 1000]) { if (wait) await new Promise(ok => setTimeout(ok, wait)); r = await search(); if (r.status < 500 && r.status !== 429) break; }
  if (!r.ok) throw new Error('pinecone ' + r.status);
  const near = (await r.json()).matches || [], score = {}; let all = 0;
  for (const m of near) { const s = +(m._score ?? m.score) || 0, k = m.shadow ?? m.fields?.shadow; score[k] = (score[k] || 0) + s; all += s; }
  const [best, sum] = Object.entries(score).sort((a, b) => b[1] - a[1])[0] || [];
  if (!best) return null;
  // Only trust a clear winner: over half of the five nearest lines, or a nearest line well ahead of any other shadow.
  const val = m => +(m._score ?? m.score) || 0, kind = m => m.shadow ?? m.fields?.shadow, top = kind(near[0]);
  const rival = Math.max(0, ...near.filter(m => kind(m) !== top).map(val));
  if (val(near[0]) < 0.2) return null;
  return val(near[0]) - rival >= 0.03 ? top : sum / all >= 0.55 ? best : null;
}
async function pick(line) {
  if (TRICK.test(line)) return 'closed';
  if (isUnwell(line) || isGrief(line) || (LOSS.test(line) && !/\b(phone|battery|laptop|wifi|charger)\b/i.test(line))) return 'sad';   // loss comes first, whatever else the line mentions
  if (WORK.test(line.trim())) return 'laptop';
  let d = null; try { d = await byMeaning(line); } catch (e) { console.error(e.message); }
  d ??= byWords(line);
  if (d === 'party' && BAD_NEWS.test(line)) d = 'sad';   // never celebrate bad news
  return SHADOWS.has(d) ? d : 'closed';
}
async function hear(audio, type) {
  deepgram ??= find('deepgram');
  const r = await fetch(`${deepgram}/v1/listen?model=nova-3&language=multi&smart_format=true&mip_opt_out=true`, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'content-type': type }, body: audio });
  if (!r.ok) throw new Error('deepgram ' + r.status);
  return ((await r.json()).results?.channels?.[0]?.alternatives?.[0]?.transcript || '').trim();
}
http.createServer((req, res) => {
  const done = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (req.method !== 'POST' || req.url !== '/shadow') return done(req.url === '/up' ? 200 : 404, {});
  const parts = []; let size = 0;
  req.on('data', b => { size += b.length; if (size > 1.5e6) { done(413, {}); req.destroy(); } else parts.push(b); });
  req.on('end', async () => {
    try {
      const body = Buffer.concat(parts), type = req.headers['content-type'] || '';
      const line = type.startsWith('audio/') ? await hear(body, type) : String(JSON.parse(body).line || '');
      if (inDanger(line)) return done(200, { shadow: 'closed', help: true });   // not for Pinecone, and not for the street: the page shows people to call
      done(200, { shadow: line.trim() ? await pick(line.slice(0, 200)) : null });   // the id only, never the words
    } catch (e) { console.error(e instanceof SyntaxError ? 'not JSON' : e.message); done(502, {}); }   // a SyntaxError would quote what was typed
  });
}).listen(8080, '0.0.0.0');
// Look up the connections and wake Pinecone straight away, so nobody waits for it
setTimeout(() => { try { deepgram ??= find('deepgram'); } catch { /* next time */ } byMeaning('making tea').catch(() => {}); }, 50);
