// Turns a line like "making maggi" into one of the shadows, without any server.
// Returns null when nothing fits, so the page never shows a guess as the truth.
(function () {
  const root = typeof window === 'undefined' ? {} : window;
  const WORDS = {
    sleep: 'sleep sleeping asleep nap napping bed tired bedtime snoozing dozing goodnight night rest resting',
    tea: 'tea chai coffee drinking sipping cocoa chocolate drink cuppa',
    cook: 'cook cooking maggi noodles baking frying boiling kitchen recipe stirring soup dal rice curry',
    eat: 'eat eating dinner lunch breakfast pizza burger biryani food snack snacks snacking meal supper hungry brunch',
    laptop: 'laptop work working code coding computer typing study studying homework assignment email emails exam project office debugging hackathon programming writing',
    read: 'read reading book novel magazine newspaper comic',
    call: 'call calling phone talking speaking ringing telephone',
    scroll: 'scroll scrolling texting chatting instagram reels messaging whatsapp tiktok twitter twitting browsing',
    guitar: 'guitar music song practising practicing strumming ukulele singing instrument',
    dance: 'dance dancing vibing grooving disco',
    lift: 'gym workout exercise exercising lifting weights training squats pushups fitness',
    pray: 'pray praying prayer namaz puja meditating meditation worship temple church mosque',
    brush: 'brush brushing teeth woke waking awake morning shaving',
    shower: 'shower showering bath bathing washing',
    tv: 'tv television netflix movie film watching series cricket match football youtube anime',
    sweep: 'sweep sweeping clean cleaning mopping chores tidying dusting vacuuming broom',
    dog: 'dog walk walking puppy pet strolling stroll',
    bus: 'bus train metro commute commuting travelling traveling travel journey ride riding way',
    sad: 'sad crying cry upset lonely down sick ill unwell heartbroken low depressed failed bad',
    gift: 'gift gifts present presents wrapping wrap ribbon',
    tree: 'tree ornament ornaments bauble baubles tinsel decorating lights',
    cat: 'cat cats kitten kitty billi purring',
    game: 'chess checkers cards boardgame ludo monopoly scrabble puzzle jigsaw lego uno sudoku crossword carrom',
    draw: 'draw drawing paint painting sketch sketching art craft crafts knitting crochet sewing embroidery origami pottery',
    gaze: 'nothing bored waiting snow snowing window thinking daydreaming staring relaxing chilling idle',
    party: 'party partying celebrating celebrate birthday won happy excited cheering newyear yay',
  };
  const PHRASES = [
    [/\b(fail(ed)?|flunked|dumped|lost|rejected|died|passed away|broke up|funeral|fired|nobody|didn ?t get|did not get)\b/, 'sad'], [/working out|work out/, 'lift'], [/on (a|the|my) (phone )?call|on the phone|phone call|talking to/, 'call'], [/(using|on) my phone/, 'scroll'],
    [/woke up|waking up|brush/, 'brush'], [/new year/, 'party'], [/walking (the|my) dog/, 'dog'], [/under the weather|not (feeling )?(good|great|well|okay|ok)/, 'sad'],
    [/on (my|the) way/, 'bus'], [/mak(e|ing) (tea|chai|coffee)/, 'tea'], [/mak(e|ing) (\w+ )?(food|dinner|lunch|breakfast)/, 'cook'], [/video ?games?|gaming|playstation|xbox/, 'tv'], [/board ?games?|card games?/, 'game'], [/wrap(ping)? (a |the |some |my |up )?(gift|present)/, 'gift'], [/(decorat|trimm)\w+ .*tree/, 'tree'],
  ];
  PHRASES.push([/\b(cook(ing)?|bak(e|ing)|fry(ing)?)\b/, 'cook']);
  const index = {};
  for (const [k, v] of Object.entries(WORDS)) v.split(' ').forEach(w => index[w] = k);
  // Lines a building must not answer with a picture: they get people to talk to instead, and are never sent anywhere
  const DANGER = /\b(suicid\w*|kill(ing)? (myself|me\b)|(want|wanna|wants?|going|ready|like|thinking (of|about)) (to )?(die|dying|death|end(ing)? (it|my life|everything|it all))|end(ing)? my life|(don'?t|do not|didn'?t) (want|wanna) (to )?(live|be alive|exist|wake up|be here any ?more)|never wake up|(hurt|hurting|cut|cutting|harm|harming) myself|self.?harm|no reason to live|better off (dead|without me)|can'?t (go on|do this any ?more|take (it|this) any ?more)|drink(ing)? myself to death|overdos\w*|(someone|he|she|they) (is|are|keeps?) (hurting|hitting|beating) me|not safe at home|khudkushi|(marna|mar jana|mar jaana) (chaht|hai)\w*|jeena nahi|jeene ka mann nahi)|आत्महत्या|मरना चाह|जीना नहीं/i;
  // Somebody may be hurt or in danger right now
  const URGENT = /\b(fell|fallen|fall|slipped|collapsed)\b.*\b(can'?t|cannot|unable to) (get up|move|stand|walk)|\b(can'?t|cannot|can'?t even) (breathe|feel my (legs?|arms?|face))|\b(chest pains?|pains? in my chest|heart attack|having a (stroke|seizure)|not breathing|unconscious)\b|\b(took|taken|taking|swallowed|swallowing) (too many|all (of )?(my|the)|a (lot|bunch|handful) of|a whole)( \w+)? ?(pills?|tablets?|meds|medicines?|painkillers?|bottle)|\bwish (that )?i (was|were|wasn'?t|weren'?t|had) (dead|never (been )?born|gone|alive|not alive|not here|here any ?more)\b|\b(bleeding (a lot|badly|heavily|out|and)|(won'?t|can'?t) stop (the )?bleeding)|\bi('?m| am) bleeding\b|\bmujhe( \w+)? madad chahiye\b|\b(meri|koi|please|plz) madad (karo|kar do|kijiye)\b|^\W*madad( karo| kar do| kijiye)?\W*$|\b(call|calling|called|need|send|get|waiting for) (me |for )?(an |the )?(ambulance|police|911|112|999|108)\b|\b(broke|breaking|broken|trying to (get|break)) in(to my| to my)\b|\b(being followed|following me home|been (attacked|assaulted|raped)|being attacked|i'?m in danger)\b|\b(house|flat|home|kitchen|building|room) is on fire\b|\bsmell(s of|ing)? gas\b|\bjump(ing)? (off|from) (a |the |my )?(bridge|building|roof|balcony|window)|^\W*(please )?(somebody |someone )?help( me)?( please)?\W*$|\b(saans nahi|ambulance bula\w*|bachao)\b/i;
  const CHEST = /\bchest('s| is| feels?| feeling| has gone| got| getting)? (\w+ )?(tight|heavy|hurts?|hurting|painful|crushed)\b|\btight(ness)? in my chest\b|\b(gir (gaya|gayi|gya|gyi|pada|padi)|gira|giri)\b.*\b(uth|hil|chal)\w*\b.*\bnah?in?\b|\bse?ene (mein|me|main) (bahut )?dard\b|गिर (गया|गई|गयी|पड़ा|पड़ी).*(उठ|हिल|चल)|(सीने|छाती) में.*दर्द|(साँस|सांस) नहीं/i;
  root.inDanger = line => { const s = line.replace(/[\u2018\u2019]/g, "'").replace(/\b(die|dying) (laughing|of (laughter|laughing|embarrassment|boredom))\b/gi, ''); return DANGER.test(s) || URGENT.test(s) || CHEST.test(s); };
  // Not an emergency by itself, but nobody who writes this is fine
  const UNWELL = /\b(i m|im|i am|feel|feeling|am|still|really) (\w+ )?not (\w+ )?(ok|okay|fine|alright|all right|well|good|great)\b(?! (at|with|enough)\b)|\bnot (feeling |doing )?(too |so |very |really |at all )?(ok|okay|alright|all right)\b(?! with\b)|\bnot (feeling|doing) (\w+ )?(good|well|great|fine)\b|\b(don t|dont|do not|didn t|doesn t) feel (\w+ )?(good|well|ok|okay|right|great|fine|safe)\b|\b(dizzy|light ?headed|vertigo|faint(ed|ing)|(feel(ing)?|might|going to|about to) faint|vomiting|throwing up|puking|panic attack|in (\w+ ){0,3}pain|i need help|high fever)\b|\bsomething( is| s| feels)? (\w+ )?wrong\b(?! with (my|the|this) (code|laptop|computer|phone|wifi|internet|car|tv|oven|build|printer|game|app|bike)\b)|\bfeel(ing)? (\w+ )?(awful|terrible|horrible|weak|unwell|scared|unsafe|worse)\b|\bi (m|am) (\w+ )?(scared|frightened|hurt|injured|unwell)\b|\b(theek|thik|thek) (nahi|nahin|nai)\b|\btabiy?at (bahut )?(kharab|theek nahi|thik nahi)\b|\bchakkar aa|\bdard (ho|hai)\b/, UNWELL_HI = /ठीक नहीं|तबी?यत.*(खराब|ख़राब|ठीक नहीं)|चक्कर|दर्द/;
  const clean = line => line.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  root.isUnwell = line => UNWELL.test(clean(line)) || UNWELL_HI.test(line);
  const GRIEF = /\b((dad|mum|mom|father|mother|parents?|brother|sister|son|daughter|wife|husband|friend|uncle|aunt|grand\w+|dog|cat|him|her|them) dies?|dying|is dead|died|passed away|funeral|cancer|hospice|all alone|so alone|lonely|grieving|mourning)\b/, NOTGRIEF = /\b(to die for|dying (to|for|of|laughing)|(phone|battery|laptop|wifi|internet|car|charger)( has| just)? (is )?(died|dead|dying))\b/;
  root.matchLine = line => {
    const s = clean(line); if (root.isUnwell(line)) return 'sad';
    const notGrief = NOTGRIEF.test(s); if (GRIEF.test(s) && !notGrief) return 'sad';
    for (const [re, k] of PHRASES) if (re.test(s) && !(k === 'sad' && notGrief)) return k;
    const score = {};
    s.split(' ').forEach((w, i) => { const k = index[w]; if (k) score[k] = (score[k] || 0) + 1 + i * 0.001; });
    return Object.keys(score).sort((a, b) => score[b] - score[a])[0] || null;
  };
  root.DOING = { sleep: 'asleep', tea: 'having a drink', cook: 'cooking', eat: 'eating', laptop: 'at the laptop', read: 'reading', call: 'on a call', scroll: 'on their phone', guitar: 'playing guitar', dance: 'dancing', lift: 'working out', pray: 'praying', brush: 'brushing their teeth', shower: 'in the shower', tv: 'watching TV', sweep: 'cleaning up', dog: 'walking the dog', bus: 'on the way somewhere', sad: 'having a hard time', gift: 'wrapping a present', tree: 'decorating the tree', cat: 'with the cat', game: 'playing a game', draw: 'making something', gaze: 'looking out of the window', party: 'celebrating', closed: 'behind closed curtains', candle: 'out of sight, with a candle lit' };
  if (typeof module !== 'undefined') { module.exports = root.matchLine; module.exports.inDanger = root.inDanger; module.exports.isUnwell = root.isUnwell; module.exports.isGrief = s => GRIEF.test(s.toLowerCase()) && !NOTGRIEF.test(s.toLowerCase()); }
})();
