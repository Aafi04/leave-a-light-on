// Run once inside a flat: creates the Pinecone index and teaches it the examples.
const { execSync } = require('child_process'), EX = require('./examples.js');
const base = execSync('sprite-env connectors find pinecone').toString().match(/http:\/\/sprite\.internal\S+?(?=["\s]|$)/)[0];
const api = async (method, path, body) => { const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', 'x-pinecone-api-version': '2026-10' }, body: body && JSON.stringify(body) }); return [r.status, await r.json().catch(() => ({}))]; };
(async () => {
  let [s, d] = await api('POST', '/indexes', { name: 'shadows', deployment: { deployment_type: 'managed', cloud: 'aws', region: 'us-east-1' }, schema: { fields: { line: { type: 'string', embed: {} } } } });
  console.log('create', s, s >= 300 ? JSON.stringify(d).slice(0, 400) : '');
  for (let i = 0; i < 25; i++) { [s, d] = await api('GET', '/indexes/shadows'); if (d.status && d.status.ready) break; await new Promise(r => setTimeout(r, 1500)); }
  console.log('ready', d.status && d.status.ready);
  const docs = Object.entries(EX).flatMap(([k, a]) => a.map((line, i) => ({ _id: `${k}-${i}`, line, shadow: k })));
  for (let i = 0; i < docs.length; i += 90) { let s, d, tries = 0; do { if (tries) await new Promise(r => setTimeout(r, 2000)); [s, d] = await api('POST', '/indexes/shadows/namespaces/__default__/documents/upsert', { documents: docs.slice(i, i + 90) }); } while (s >= 500 && ++tries < 6); console.log('upsert', s, JSON.stringify(d).slice(0, 200)); }
})();
