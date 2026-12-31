// A full test copy of the building on http://127.0.0.1:8221 with a pretend guest flat, a made-up day and every banner on.
// Open /#home= followed by 32 letter o's to see it as the owner, or /#okay= followed by 32 letter p's for the link in the "Are you okay?" email. Run from the project folder; stops itself after 25 minutes.
const fs=require('fs'),http=require('http'),{spawn}=require('child_process'),T=fs.mkdtempSync(require('path').join(require('os').tmpdir(),'look')),n=Date.now(),H=36e5;
const words={wrap:'gift',cat:'cat',chai:'tea',secret:'closed'};
http.createServer((q,r)=>{let s='';q.on('data',b=>s+=b).on('end',()=>{const k=Object.keys(words).find(w=>s.includes(w));r.setHeader('content-type','application/json');r.end(JSON.stringify({doing:words[k]||'read',shadow:words[k]||'read'}))})}).listen(8233,'127.0.0.1');
const O='o'.repeat(32),hash=require('crypto').createHash('sha256').update(O).digest('hex');
fs.writeFileSync(T+'/w.json',JSON.stringify({7:{key:'home',doing:'bus',why:'calendar',at:n-5*6e4},2:{key:'v',doing:'tree',at:n-6e4},9:{key:'u',doing:'closed',at:n-6e4}}));
fs.writeFileSync(T+'/d.json',JSON.stringify([[n-20*H,7,'sleep','habit'],[n-13*H,7,null],[n-12*H,7,'laptop','calendar'],[n-9*H,7,'cook','said'],[n-8*H,7,null],[n-6*H,7,'tea','said'],[n-3*H,7,null],[n-5*6e4,7,'bus','calendar']]));
fs.writeFileSync(T+'/h.json',JSON.stringify({seen:n-20*H,away:0,asking:true,pass:require('crypto').createHash('sha256').update('p'.repeat(32)).digest('hex'),notes:[{at:n-30*H,what:'ask',why:'nothing'},{at:n-29*H,what:'tell',sent:true},{at:n-28*H,what:'back',sent:true}]}));fs.writeFileSync(T+'/k.json','{}');
const p=spawn(process.execPath,['street/server.js'],{stdio:'inherit',env:{...process.env,PORT:8221,DOOR:8222,PAGES:process.cwd()+'/pages',GUEST_URL:'http://127.0.0.1:8233',OWNER:hash,STATE:T+'/w.json',DAY:T+'/d.json',KNOCKS:T+'/k.json',HOME_STATE:T+'/h.json'}});
setTimeout(()=>{p.kill();process.exit()},25*6e4);
