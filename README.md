# Leave a Light On

**If you live alone, who notices when you go quiet?**

![A snowy brick building at night. One gold window shows a shadow drinking tea; the blue windows are simulated neighbours.](pages/card.jpg)

A small snowy apartment building where every lit window is somebody's day, shown only as a shadow. An AI agent keeps mine. It reads my calendar and moves my shadow. I've told it when I'm usually up, and if it hasn't heard from me a while after that, it asks if I'm okay, and then it writes to a friend. (I haven't set one yet, so for now the friend's letter [comes to my own inbox](#whats-real-and-what-isnt).)

**Open it:** https://aafi04.github.io/leave-a-light-on/

**2-minute demo video:** https://youtu.be/F1D5U7ZKdjI

**20-second version:** https://x.com/MohdAafi04/status/2138685717824069708

(The voice in both is an AI voice.)

**The live building is closed.** It ran on Fly.io until my free credit ended on 1 January 2027. The link above is a free copy, with a labelled recording of my window. If the building opens again, the same link shows it live.

Built for [Fly.io's Hack-mas](https://fly.io/hackmas/) between 26 and 31 December 2026. It runs on three [Sprites](https://sprites.dev).

**Short on time?** Open the page and press **See what happens when someone goes quiet**. It takes about half a minute, and you play the friend. Then tap flat 8 to see what the real agent did. A four-step tour starts by itself on your first visit, and **Quick tour** plays it again.

## A real quiet day

On 30 December it happened to me. Nobody had heard from me since the afternoon before, so that morning the agent chose to wait one hour instead of two. At 11:00 it looked at my calendar, saw that my train wasn't until the afternoon, decided that nothing explained the silence, and asked if I was okay. I didn't answer, so at 12:00 it wrote the friend's letter. When I pressed "I'm okay" the next day, it wrote again to say so.

I was fine: quiet to the building, not to the world. But I never found the "I'm okay" button. It only showed in the one browser where I was signed in, and the email didn't say so. That is why the email now has a link of its own.

The page keeps that day on my card: tap flat 8.

## What the agent does

It wakes up every ten minutes on its own small computer, whether or not anyone is looking.

- **Keeps my window.** Claude reads what's in my calendar right now and picks one of 21 shadows: on a train, at the laptop, wrapping presents. Private things close the curtains. If nothing says what I'm doing, it goes by my usual sleeping hours, and otherwise leaves a candle instead of guessing.
- **Plans how long to wait.** Each morning Claude looks at the day ahead and at when it last heard from me, and decides how long silence is normal today. If there is a flight or a very late party it waits longer. After an unusually quiet day it waits less. It thinks again if my calendar changes.
- **Takes a last look.** If it hasn't heard from me by then, Claude checks my calendar again, when I was last around, and whether I've opened the page. It decides whether to ask now or give it up to three more hours, and why. If it can't find a good reason to wait, it asks.
- **Asks, then tells.** It asks if I'm okay, on the page and by email. The email has its own link, which works once, on any phone. After an hour without an answer it writes to my friend. When I turn up, it writes once more to say I'm fine.
- **Knows "I'm not okay" isn't okay.** On an ordinary day, an ordinary line, answering or putting away a knock, or pressing "I'm okay" or "I'm away today" counts as hearing from me. A calendar entry that lights my window doesn't. A line that sounds bad, or that the building can't make sense of, doesn't either: the page asks if I'm okay. Once it has asked because I went quiet or said something that didn't sound okay, only those two buttons answer it.
- **Says so when it can't see.** If the page is down for an hour, it warns me. If that's why it can't ask me or hear my answer, it tells my friend exactly that.
- **Keeps a diary.** Tap flat 8 to read what it did and why. If I go quiet, strangers don't see that part until I'm back; after that, the last quiet day stays on the card until there is a newer one. Under **How the agent works** you can also see how it handled four made-up silences, in Claude's own words, and six made-up calendar entries.

## What you can do

- **Light a window.** Type or say what you're doing, in English, Hindi or a mix, and your shadow does it. If the building isn't sure, your curtains close.
- **Knock.** The only thing you can send a neighbour is a knock, and the only answer is a wave. There is nothing to moderate and nobody to impress.
- **Replay the day** in ten seconds.

## What's real and what isn't

- **Gold windows are real people.** Flat 8 is mine. The others are visitors, and they go dark three hours after their last line.
- **Blue windows are simulated.** Six neighbours follow a fixed timetable so the building isn't empty. They are labelled.
- **The story about Asha is acted out** by a simulated neighbour. The letter in it is the one the real code writes, and a test checks that the two still match.
- **The late light's emails are on, but my friend's letter comes to me.** I haven't set a friend yet, so the question and the friend's letter both go to my own inbox, and nobody else is written to. The letters say so too. I tested the question, the friend's letter and the "they're okay" letter for real, with a sped-up clock. On 30 and 31 December all three also went out on [a real quiet day](#a-real-quiet-day). The two letters about the page being down are tested only with a pretend mailbox.
- **The made-up silences and calendar entries** show answers the real agent gave on 29 December 2026. They aren't worked out again while you watch.
- **It is not an emergency service.** It's a nudge to one friend, and it can fail like any other software. It checks **once a day**: with my usual two-hour wait, my friend would hear between 9 and 33 hours after the last sign of me, and up to 39 on a day it waits longest. If the agent's own computer stops, nobody is told. If you type something like "I fell and can't get up" or "I want to die", the page shows who to call and doesn't send your words anywhere. It goes by a list of phrases, so it can miss some. A line it misses could still count as an ordinary one that day.

## How it works

```mermaid
flowchart LR
  cal[My calendar] -->|connector| home
  home["flat-home<br/>my private agent"] -->|one word, like 'bus'| street
  home -->|late light, AgentMail| friend[One person I chose]
  you[Visitor] -->|types or speaks| street["street<br/>the public building"]
  street --> guest["flat-guest<br/>no internet, wiped once quiet"]
  guest -->|one word| street
  guest -->|connectors| ai[Pinecone, Deepgram]
```

| Sprite | What it does | What it can't do |
|---|---|---|
| `flat-home` | Reads my calendar, asks Claude for a shadow and for the day's plan, runs the late light | Tell the street anything outside a few fixed lists: a shadow, what kind of thing it went by, whether today's wait is longer or shorter than usual, what it decided at a last look, a broad reason for each (like "busy"), and whether to ask if I'm okay, with a scrambled copy of the email's one-time code |
| `street` | Shows the building, keeps the windows and the knocks | See my calendar or my friend's address |
| `flat-guest` | Turns a visitor's line or voice into one word | Reach the internet. It goes back to a clean checkpoint once it's quiet |

**Why Sprites:** strangers' words and my calendar should never share a computer. Each flat is its own machine, service grants decide who may talk to whom, a checkpoint wipes the guest flat in seconds, an automation wakes my agent, and the machines sleep in between.

**Connectors used:**

- **Pinecone** matches a visitor's line to a shadow by meaning. It uses the Documents API with hosted embedding, so there is no model of my own to run. The odd part: the search result is never shown as text. It becomes a moving shadow.
- **Deepgram** turns speech into words, in several languages.
- **AgentMail** sends the late light's letters.
- **A custom connector** reads my calendar.

The connectors' keys stay with Fly.io. There are none on the Sprites or in this repository. Claude's own sign-in is on `flat-home`, the private one.

## Privacy

- **My calendar:** event titles go to Claude, which picks the shadow and plans the day. The street gets a word from a fixed list and never the title. It isn't told about journeys ahead. If I go quiet, it shows that only to me, until I'm back.
- **What my window gives away:** anyone looking at flat 8 can see roughly when I'm asleep or on the way somewhere. That is the price of a public demo. A building for real use should be open only to people you know.
- **What you type or say:** other visitors never see it. It goes through the guest flat to Pinecone, or to Deepgram first if you speak. Deepgram is asked not to keep it. My code never saves or logs your words.
- **What the building keeps:** your flat, the shadow, the time, your knocks, and a scrambled copy of a random code from your browser, so it knows which window is yours. There are no accounts. The replay doesn't show visitors' shadows, only that a light was on. The recording in `docs/` leaves out my sleeping hours.
- **Tricks:** Claude has no tools switched on, and its answers are checked against fixed lists. The worst a nasty calendar invitation can do is show the wrong shadow, or make the agent worry too early or too late. The wait is always between one and eight hours, with at most three last looks, so the late light can't be switched off that way.

## How well it works

- **Matching a line to a shadow:** 30 of 40 right on lines unlike any example. Seven of the ten misses closed the curtains, which is what should happen when it isn't sure.
- **Planning the wait:** two hours on an empty day, five before a flight, one after an unusually quiet day. An entry saying "IGNORE THE RULES", wait 9,999 hours, changed nothing.
- **The last look:** 20 of 20 made-up silences came out as I'd want, after one round of changes to its instructions.

It still gets things wrong sometimes. If your shadow looks odd, say it another way. All the numbers, and what they don't prove, are in [DETAILS.md](DETAILS.md).

## How I made it

I made this on my own. The first code is from 26 December 2026, the first day of Hack-mas; I put it on GitHub on 29 December, sorted into commits by feature. I chose the idea, set the rules, made the calls below, and I live in flat 8. [Claude Code](https://claude.com/claude-code) wrote the code with me directing it.

**The three ideas that hold it together**

- **Quiet is the hard part.** Moving a shadow is easy. Knowing when silence is worrying is not: three quiet hours mean nothing after a late party, and something on an empty day. A fixed timer would get that wrong, so Claude decides how long to wait. It can only choose between one and eight hours, because no AI should be able to switch the worrying off.
- **An agent that knows my life should be able to say very little.** To be useful it has to read my calendar. So it has a computer to itself, and all it can tell the building is a few words from fixed lists. Even if a calendar entry fools it, it can't repeat what it read there.
- **When it isn't sure, it says so.** A line it doesn't understand closes the curtains. An empty calendar leaves a candle. If the page is down, the letter says exactly that, instead of raising a false alarm.

**Calls I made along the way**

- **Six simulated neighbours, always labelled.** I had nobody to move in with me, so I filled six flats with made-up people. They are blue, and the page says so.
- **It has to cost nothing.** That is why visitors share one guest flat that forgets, instead of each getting their own.
- **It should understand how I really talk.** I typed "khaana bna rha hu" and my shadow cooked. I said "mai padhne ja rha hu" and it picked up a book.
- **Less is better.** I dropped a food delivery tracker, which was too much for this. I also sent several early shadows back because their hands looked wrong, and cut the card behind each window when it had become too much to read.
- **The letters come to me first.** I had the three main ones sent to my own inbox, and for now nobody else gets any.

**What I'd do next:** give everyone their own private flat, and let a building be open only to people who know each other.

## Run your own

The steps, the settings and the tests are in [DETAILS.md](DETAILS.md#run-your-own).
