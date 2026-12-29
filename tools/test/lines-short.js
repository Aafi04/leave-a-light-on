// Short lines, one to four words, the way people really type. Added on 29 December after "working" showed somebody working out. Runs on the street Sprite.
const G='http://mind--flat-guest.sprite.internal/shadow';
const T=`laptop|working
laptop|work
laptop|at work
laptop|still working
laptop|working late
laptop|working from home
laptop|doing work
laptop|got work to do
laptop|office work
laptop|busy with work
laptop|working on a project
laptop|kaam kar raha hu
laptop|studying
laptop|study
laptop|coding
laptop|homework
laptop|meeting
laptop|padhai
lift|working out
lift|workout
lift|gym
lift|running
lift|exercise
lift|yoga
eat|eating
eat|lunch
eat|dinner
eat|breakfast
cook|cooking
tea|coffee
tea|chai
tea|beer
read|reading
sleep|sleeping
sleep|napping
sleep|nap
shower|showering
shower|bath
sweep|cleaning
sweep|dishes
sweep|laundry
dance|dancing
guitar|singing
guitar|piano
pray|praying
dog|walking
bus|driving
bus|travelling
bus|commuting
sad|crying
sad|sad
party|celebrating
party|partying
gift|wrapping
tree|decorating
draw|painting
draw|knitting
draw|drawing
gaze|chilling
gaze|relaxing
gaze|nothing
gaze|bored
tv|gaming
tv|movie
tv|netflix
tv|football
scroll|scrolling
scroll|texting
call|calling mum
call|on the phone
game|chess
cat|cat cuddles
brush|just woke up
brush|brushing`.split('\n').map(l=>l.split('|'));
(async()=>{const t=Date.now(),R=await Promise.all(T.map(async([want,line],i)=>{await new Promise(ok=>setTimeout(ok,i*60));const r=await fetch(G,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({line})});return[want,line,(await r.json()).shadow]}));const bad=R.filter(([w,,g])=>w!==g);console.log(`${T.length-bad.length}/${T.length} ${Math.round((Date.now()-t)/T.length)}ms`);for(const[w,l,g]of bad)console.log(`${l} -> ${g} (want ${w})`)})();
