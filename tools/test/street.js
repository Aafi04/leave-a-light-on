// Checks the street server on this computer: knocks, waves, the owner, the limits. Run from the project folder: node tools/test/street.js
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),{createHash}=require('crypto');
const d=fs.mkdtempSync(path.join(os.tmpdir(),'k')),h=s=>createHash('sha256').update(s).digest('hex'),A='a'.repeat(32),B='b'.repeat(32),C='c'.repeat(32),O='o'.repeat(32),X='x'.repeat(32),now=Date.now();
fs.writeFileSync(d+'/w.json',JSON.stringify({2:{key:h(A).slice(0,16),doing:'tea',at:now},8:{key:h(B).slice(0,16),doing:'read',at:now},7:{key:'home',doing:'party',at:now}}));const H=36e5;fs.writeFileSync(d+'/d.json',JSON.stringify([[now-40*H,7,'sleep'],[now-30*H,7,'tea'],[now-20*H,7,'laptop'],[now,2,'tea'],[now,8,'read'],[now,7,'party']]));
// A pretend guest flat: "help" means somebody may be in danger
const http=require('http');let asleep=2;http.createServer((q,r)=>{let b='';q.on('data',x=>b+=x).on('end',()=>{if(b.includes('waking')&&asleep-->0){r.writeHead(502);return r.end('{"error":"bridge stream limit exceeded"}')}r.end(JSON.stringify(b.includes('danger')?{shadow:'closed',help:true}:{shadow:b.includes('feeling low')?'sad':b.includes('hmpf')?'closed':'tea'}))})}).listen(8193,'127.0.0.1').unref();
const p=spawn('node',['street/server.js'],{env:{...process.env,PAGES:'pages',PORT:8191,DOOR:8192,STATE:d+'/w.json',HOME_STATE:d+'/h.json',KNOCKS:d+'/k.json',DAY:d+'/d.json',OWNER:h(O),DOOR_KEY:'second-lock',GUEST_URL:'http://127.0.0.1:8193'},stdio:'inherit'});
const U='http://127.0.0.1:8191/api/',k=(w,b,ip='1')=>fetch(U+'knock',{method:'POST',headers:{'x-window':w,'fly-client-ip':ip},body:typeof b==='string'?b:JSON.stringify(b)}).then(async r=>[r.status,await r.json()]),g=w=>fetch(U+'knocks',{headers:{'x-window':w}}).then(r=>r.json()).then(j=>j.knocks);
let ok=0,n=0;const t=(name,v)=>{n++;v?ok++:console.log('BAD',name)};
setTimeout(async()=>{try{
 {const r=await fetch('http://127.0.0.1:8191/card.jpg');t('the link picture',r.headers.get('content-type')==='image/jpeg'&&(await r.arrayBuffer()).byteLength<3e5);}
 t('A knocks B',(await k(A,{flat:8}))[0]===200);t('again',(await k(A,{flat:8}))[1].again);
 t('C cannot see',(await g(C)).length===0);let b=await g(B);t('B sees from flat 3',b.length===1&&b[0].flat===2&&!b[0].from);t('kept until answered',(await g(B)).length===1);
 t('C cannot answer',(await k(C,{back:b[0].id}))[0]===404);t('B waves',(await k(B,{back:b[0].id}))[0]===200);t('only once',(await k(B,{back:b[0].id}))[0]===404);
 t('gone once answered',(await g(B)).length===0);let a=await g(A);t('wave comes once',(await g(A)).length===0);t('A gets wave',a.length===1&&a[0].back&&a[0].flat===8);
 t('own window',(await k(A,{flat:2}))[0]===404);t('dark',(await k(A,{flat:5}))[0]===404);t('simulated',(await k(A,{flat:1}))[0]===404);t('proto',(await k(A,{flat:'__proto__'}))[0]===404);
 t('bad json',(await k(A,'{'))[0]===400);t('null',(await k(A,'null'))[0]===400);t('no id',(await k('x',{flat:8}))[0]===400);
 t('passer-by knocks owner',(await k(C,{flat:7},'2'))[0]===200);let o=await g(O);t('owner sees',o.length===1&&o[0].flat===null);
 const seen=()=>fetch('http://127.0.0.1:8192/home',{headers:{'x-door':'second-lock'}}).then(r=>r.json()).then(j=>j.seen);t('reading is not being seen',await seen()===0);await k(O,{back:o[0].id},'3');t('waving is',await seen()>0);
 await k(X,{flat:7},'4');o=await g(O);t('stranger cannot put away',(await k(C,{seen:o[0].id},'5'))[0]===404);t('put away',(await k(O,{seen:o[0].id},'5'))[0]===200&&(await g(O)).length===0);t('no wave after that',(await g(X)).length===0);a=await g(C);t('passer-by gets wave',a[0]?.flat===7);
 const pub=await (await fetch(U+'building')).text();t('public list says nothing',!/knock|key|back/.test(pub));
 let last;for(let i=0;i<22;i++)last=(await k(X,{flat:2},'9'))[0];t('too many',last===429);
 // Strange addresses must be refused, not crash the building
 const raw=path=>new Promise(ok=>{const q=http.request({host:'127.0.0.1',port:8191,path},r=>{r.resume();ok(r.statusCode)});q.on('error',()=>ok(0));q.end()});
 for(const a of ['/%','/%00','//','/%E0%A4%A','/%c0%ae%c0%ae/etc/passwd','/..%2fserver.js','/shadows'])t('refuses '+a,[400,404].includes(await raw(a)));t('still up',await raw('/api/building')===200);
 const D='http://127.0.0.1:8192/home',door=(m,key='second-lock')=>fetch(D,{method:'POST',headers:{'x-door':key},body:JSON.stringify(m)}).then(r=>r.status);
 t('door: wrong key',await door({doing:'tea'},'x')===404&&(await fetch(D)).status===404);t('door: right key',await door({doing:'bus',why:'calendar'})===204);t('door: not on the list',await door({doing:'rob'})===400);t('door: null',await door(null)===400);
 const move=(w,line,ip)=>fetch(U+'move',{method:'POST',headers:{'x-window':w,'fly-client-ip':ip},body:JSON.stringify({line})}).then(async r=>[r.status,await r.json()]);
 const m=await move('m'.repeat(32),'tea','20');t('move in',m[1].doing==='tea');const q=await move('q'.repeat(32),'danger','21');t('danger is told to nobody',q[1].help===true&&!('flat'in q[1])&&(await (await fetch(U+'building')).json()).windows.length===4);
 const day=await (await fetch(U+'day')).json();t('replay hides what visitors did',day.events.every(e=>e[1]===7||e[2]===null||e[2]==='closed'));t('plan from the list',await door({plan:{why:'busy',wait:1,days:3}})===204&&(await (await fetch(U+'day')).json()).plan.days===3);t('no journeys on the street',await door({plan:{why:'travel',wait:1,days:3}})===400);t('a plan can be taken back',await door({plan:null})===204&&!(await (await fetch(U+'day')).json()).plan);t('plan in other words',await door({plan:{why:'gone to Goa',wait:1,days:3}})===400);
 {const w=await move('w'.repeat(32),'just waking up','21');t('tries again while the guest flat wakes',w[0]===200&&w[1].doing==='tea'&&asleep<=0)}
 // "I'm not okay" must never count as okay. Once a question is open, only its buttons answer it
 {const at=()=>fetch(D,{headers:{'x-door':'second-lock'}}).then(r=>r.json()),me=(path='',method='GET')=>fetch(U+'home'+path,{method,headers:{'x-window':O}}).then(r=>r.json()),say=async l=>{const s=(await at()).seen;await new Promise(ok=>setTimeout(ok,15));const r=(await move(O,l,'40'))[1];return [(await at()).seen>s,r.ask]};
 await me('/okay','POST');t('an ordinary line counts',''+await say('tea')==='true,');t('an unclear one does not',''+await say('hmpf')==='false,unsure');t('but the next clear one does',''+await say('tea')==='true,');
 t('a sad one does not',''+await say('feeling low')==='false,low'&&(await me()).low===true);t('nor does tea after it',''+await say('tea')==='false,low');await me('/okay','POST');t('the button does',(await me()).low===false&&''+await say('tea')==='true,');
 t('danger does not',''+await say('danger')==='false,'&&(await me()).low===true);await me('/okay','POST');await me('/low','POST');t('nor danger the page saw itself',(await me()).low===true);await me('/okay','POST');
 {let lost=0,stuck=0;for(let i=0;i<60;i++){await me('/okay','POST');await me('/low','POST');if((await me()).low!==true)lost++;await me('/okay','POST');if((await me()).low)stuck++}t('danger right after "I am okay" is never lost ('+lost+')',!lost);t('and "I am okay" always clears it ('+stuck+')',!stuck);}
 await door({asking:true});t('asked: a line is no answer',''+await say('tea')==='false,still'&&(await me()).asking===true);await k('n'.repeat(32),{flat:7},'41');const kn=(await g(O))[0];await k(O,{back:kn.id},'42');t('asked: nor is a wave',(await me()).asking===true);
 t('strangers cannot answer',(await fetch(U+'home/okay',{method:'POST',headers:{'x-window':C}})).status===404&&(await me()).asking===true);await me('/okay','POST');t('asked: the button is',(await me()).asking===false);}
 {const e=(await (await fetch(U+'day')).json()).events.filter(e=>e[1]===7).map(e=>e[2]);t('nothing older than a day, but what was on when it began',e.join().startsWith('tea,laptop,party'));}
 // How long the owner's own words hold: 90 minutes over a calendar entry, three hours over nothing to go by
 {const M=6e4,till=async(ago,m)=>{const e=fs.mkdtempSync(path.join(os.tmpdir(),'s')),at=Date.now()-ago*M;fs.writeFileSync(e+'/w',JSON.stringify({7:{key:'home',doing:'laptop',why:'said',at,said:at}}));
  const q=spawn('node',['street/server.js'],{env:{...process.env,PORT:8195,DOOR:8196,STATE:e+'/w',HOME_STATE:e+'/h',KNOCKS:e+'/k',DAY:e+'/d',OWNER:'',DOOR_KEY:'second-lock'},stdio:'ignore'});await new Promise(ok=>setTimeout(ok,900));
  const st=await fetch('http://127.0.0.1:8196/home',{method:'POST',headers:{'x-door':'second-lock'},body:JSON.stringify(m)}).then(r=>r.status),w=(await (await fetch('http://127.0.0.1:8195/api/building')).json()).windows.find(w=>w.flat===7);const gone=new Promise(ok=>q.on('exit',ok));q.kill();await gone;return st+' '+(w?w.doing:'dark')};
  const bus={doing:'bus',why:'calendar'},none={doing:null,why:null};
  t('80 minutes: their words stay',await till(80,bus)==='202 laptop'&&await till(80,none)==='202 laptop');t('100 minutes: the calendar wins',await till(100,bus)==='204 bus');t('100 minutes: nothing to go by does not',await till(100,none)==='202 laptop');t('after three hours it goes dark',(await till(181,none)).endsWith('dark'));}
 // Tricks that once worked, or nearly
 for(const flat of [{toString:1},{},[],[8],'8',null,1e9,-1,1.5])t('odd flat '+JSON.stringify(flat),(await k(A,{flat},'60'))[0]===404);t('odd answers',(await k(A,{back:{toString:1}},'60'))[0]===404&&(await k(A,[],'60'))[0]===404);t('still up after that',await raw('/api/building')===200);
 {for(let i=0;i<6;i++)await k('knocker'+i+'x'.repeat(20),{flat:7},'61');t('one address cannot fill the owner\'s door',(await g(O)).length<=3);}
 {const big=n=>fetch(U+'move',{method:'POST',headers:{'x-window':'v'.repeat(32),'fly-client-ip':'62','content-type':'audio/webm'},body:Buffer.alloc(n)}).then(r=>r.status,()=>413);t('a short recording is fine',await big(2e5)===200);t('a long one is not',await big(6e5)===413);}
 t('one visitor is limited',(await Promise.all(Array.from({length:14},()=>move('z'.repeat(32),'tea','22')))).some(r=>r[0]===429));t('the others are not',(await move('y'.repeat(32),'tea','23'))[0]===200);
 t('the owner never is',(await Promise.all(Array.from({length:14},()=>move(O,'tea','22')))).every(r=>r[0]===200));
 {const r=await move('realvisitor'+'r'.repeat(20),'tea','71'),f=r[1].flat,at=r[1].at,here=async()=>(await (await fetch(U+'building')).json()).windows.some(w=>w.flat===f&&w.at===at);for(let i=0;i<24;i++)await move('crowd'+String(i).padStart(2,'0')+'x'.repeat(20),'tea',i<12?'70':'72');t('two addresses cannot push a visitor out',await here());}
 await Promise.all(Array.from({length:12},(_,i)=>move(String.fromCharCode(65+i).repeat(32),'tea','3'+i)));await new Promise(ok=>setTimeout(ok,300));let good=true;try{good=Object.keys(JSON.parse(fs.readFileSync(d+'/w.json'))).length>=10}catch{good=false}t('saved file is whole',good);
 }catch(e){console.log(e)}console.log(ok+'/'+n);p.kill();},900);
