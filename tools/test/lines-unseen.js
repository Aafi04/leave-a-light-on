// 40 lines written on 29 December, after the last change to the examples. No line shares half its words with an example. Nothing was changed
// after they were run, so this is the fairest score: 30 of 40. Runs on the street Sprite.
const G='http://mind--flat-guest.sprite.internal/shadow';
const T=`laptop|debugging somebody else's spaghetti
laptop|cramming for tomorrow's paper
tea|nursing a cappuccino
tea|kettle just boiled
cook|rolling out chapatis for everyone
cook|marinating paneer
eat|polishing off the last samosa
eat|digging into a bowl of poha
sleep|forty winks on the sofa
sleep|out like a light
tv|glued to the test match
tv|three films in a row
read|fifty pages left of my whodunnit
read|leafing through a cookbook
call|nattering with my aunt
call|long distance chat with my cousin
scroll|lost in a reddit thread
guitar|blowing into my new harmonica
dance|twirling around the living room
lift|sweating through burpees
lift|deadlifts then a protein shake
pray|evening aarti
brush|flossing
brush|bleary eyed, only just surfaced
shower|shampoo in my eyes
sweep|scrubbing the bathroom tiles
sweep|decluttering the wardrobe
dog|strolling by the river with my beagle
bus|on the overnight sleeper to Jaipur
bus|queueing at airport security
sad|my boss shouted at me
sad|nothing went right today
party|our offer on the flat got accepted
party|clinking glasses with the neighbours
gift|curling ribbon round a box for dad
tree|stringing popcorn for the branches
cat|my tabby wants her dinner
game|losing badly at monopoly
draw|charcoal portrait of my nan
closed|flurbish wompity`.split('\n').map(l=>l.split('|'));
(async()=>{const t=Date.now(),R=await Promise.all(T.map(async([want,line],i)=>{await new Promise(ok=>setTimeout(ok,i*60));const r=await fetch(G,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({line})});return[want,line,(await r.json()).shadow]}));const bad=R.filter(([w,,g])=>w!==g);console.log(`${T.length-bad.length}/${T.length} ${Math.round((Date.now()-t)/T.length)}ms`);for(const[w,l,g]of bad)console.log(`${l} -> ${g} (want ${w})`)})();
