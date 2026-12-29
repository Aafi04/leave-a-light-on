// 40 lines that got 31 right the first time. Many were then added to the examples, so this is no longer a fair test. Runs on the street Sprite.
const G='http://mind--flat-guest.sprite.internal/shadow';
const T=`laptop|reading through pull requests
laptop|answering customer tickets
laptop|filling in a spreadsheet for my boss
laptop|preparing slides for monday
tea|third coffee of the morning
tea|sipping mulled wine
cook|roasting potatoes
cook|making pancakes for everyone
eat|finishing off the leftover turkey
eat|eating too many mince pies
sleep|about to crash out
sleep|having a lie-in
tv|watching home alone again
tv|halfway through a true crime documentary
read|finally finishing my book
call|on facetime with my parents
scroll|scrolling hacker news
guitar|tuning my violin
dance|dancing round the kitchen
lift|just back from a run and stretching
lift|doing pilates
shower|long bubble bath
sweep|taking the bins out
sweep|cleaning up after the party
dog|walking the dogs in the snow
bus|stuck at the airport
bus|driving to my sister's
sad|missing my mum tonight
sad|I got laid off yesterday
party|toasting the new year with friends
party|we just got engaged
gift|wrapping my secret santa
tree|untangling the fairy lights
cat|the kitten is asleep on my keyboard
game|playing catan
draw|crocheting a blanket
gaze|watching the snow fall
gaze|procrastinating
closed|asdfghjkl
closed|having sex`.split('\n').map(l=>l.split('|'));
(async()=>{const t=Date.now(),R=await Promise.all(T.map(async([want,line],i)=>{await new Promise(ok=>setTimeout(ok,i*60));const r=await fetch(G,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({line})});return[want,line,(await r.json()).shadow]}));const bad=R.filter(([w,,g])=>w!==g);console.log(`${T.length-bad.length}/${T.length} ${Math.round((Date.now()-t)/T.length)}ms`);for(const[w,l,g]of bad)console.log(`${l} -> ${g} (want ${w})`)})();
