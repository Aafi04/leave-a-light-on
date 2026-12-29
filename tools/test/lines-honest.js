// 40 lines, none of them among the examples, but seven are close to one, and both were written in the same hour. Runs on the street Sprite.
const G='http://mind--flat-guest.sprite.internal/shadow';
const T=`laptop|merging a pull request
laptop|stuck in back to back meetings
laptop|writing my thesis
laptop|fixing a bug before the demo
tea|making myself a latte
tea|having a hot toddy
cook|stirring a risotto
cook|burning the toast
eat|having ramen
eat|snacking on leftover cake
sleep|under the duvet, not moving
sleep|trying to fall asleep
tv|on episode nine already
tv|watching the football highlights
read|halfway through a detective novel
call|my grandma rang
scroll|stuck on tiktok
guitar|singing in the living room
dance|having a boogie
lift|went for a jog
lift|sit ups before breakfast
shower|getting clean after football
sweep|hoovering the stairs
sweep|unloading the dishwasher
dog|taking my labrador to the park
bus|on a train to my parents
bus|waiting at the bus stop
sad|I feel so alone today
sad|my flight home got cancelled
party|passed my driving test!
party|new job starts monday, so happy
gift|hiding presents from the kids
tree|putting the star on top of the tree
cat|cat sitting for a friend
game|losing at scrabble
draw|painting my nails and a canvas
gaze|watching the cars go by
gaze|sitting by the fire doing nothing
closed|zxcvbnm
closed|at the doctor about a rash`.split('\n').map(l=>l.split('|'));
(async()=>{const t=Date.now(),R=await Promise.all(T.map(async([want,line],i)=>{await new Promise(ok=>setTimeout(ok,i*60));const r=await fetch(G,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({line})});return[want,line,(await r.json()).shadow]}));const bad=R.filter(([w,,g])=>w!==g);console.log(`${T.length-bad.length}/${T.length} ${Math.round((Date.now()-t)/T.length)}ms`);for(const[w,l,g]of bad)console.log(`${l} -> ${g} (want ${w})`)})();
