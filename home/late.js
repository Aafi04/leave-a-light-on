// The late light: notices when someone hasn't been seen by two hours after their usual time.
// Only something the person did counts as being seen (a line, or "I'm okay"). A calendar event lighting the window does not.
const HOUR = 36e5, DAY = 864e5;
const dayOf = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
// The agent may plan a shorter or longer wait for a day, but only within these limits. It can never switch the late light off.
const LEAST = 1, MOST = 8, wait = (cfg, day) => { const w = Number(cfg.plans && cfg.plans[day]); return w ? Math.min(MOST, Math.max(LEAST, w)) : cfg.graceHours; };
// The most recent moment when a day's usual time plus that day's wait had passed
function lastDue(cfg, now) {
  const [h, m] = cfg.usual.split(':').map(Number);
  for (let t = now; ; t -= DAY) { const day = dayOf(t), usual = Date.parse(day + 'T00:00+05:30') + h * HOUR + m * 6e4, due = usual + wait(cfg, day) * HOUR; if (due <= now) return { day, usual, due }; }
}
// One look at the clock. Returns the new state and what to do: ask, tell, clear or relief.
function step(cfg, state, now, seen, awayUntil) {
  const { day, usual, due } = lastDue(cfg, now);
  if (!state) return [{ day, due, stage: 'ok' }, []];                              // just switched on: never start by worrying
  if (state.stage !== 'ok' && seen > state.askedAt) return [{ day, due, stage: 'ok' }, [state.stage === 'told' ? 'relief' : 'clear']];
  if (awayUntil > now) return [{ day, due, stage: 'ok' }, state.stage === 'told' ? ['relief'] : state.stage === 'asked' ? ['clear'] : []];
  if (state.stage === 'told') return [state, []];                                  // one email is enough
  if (state.stage === 'asked') return now - state.askedAt >= cfg.answerHours * HOUR ? [{ ...state, stage: 'told' }, ['tell']] : [state, []];
  if ((state.day || dayOf(state.due)) === day) return [state, []];                 // one check a day, even if the plan changes later
  if (seen >= usual - 6 * HOUR) return [{ day, due, stage: 'ok' }, []];
  return [{ day, due, stage: 'asked', askedAt: now }, ['ask']];
}
// What else the friend should know: the page was opened after the question, the question may never have arrived, or the page is down
const at = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
// With no friend chosen yet, both addresses are the owner's own. Then the letters say so, instead of pretending somebody else was told.
const letters = (cfg, x = {}, own = !!cfg.friendEmail && cfg.friendEmail === cfg.ownEmail, hi = own ? 'This is the letter for your friend. For now it comes to you, and to nobody else.\n\nHi' : `Hi ${cfg.friend}`) => ({
  ask: { to: cfg.ownEmail, subject: 'Are you okay?', text: `Hi ${cfg.name},\n\nI haven't heard from you yet today, and I usually do by ${cfg.usual}. Are you okay?\n\n${cfg.link && x.pass ? `Open this on any phone or computer and press "I'm okay". The link works once.\n${cfg.link.replace(/\/+$/, '')}/#okay=${x.pass}\n\n` : `Open the building${cfg.link ? ` (${cfg.link})` : ''} and press "I'm okay". `}If I don't hear from you within ${cfg.answerHours === 1 ? 'an hour' : cfg.answerHours + ' hours'}, ${own ? "I'll write the letter for your friend. For now, that comes to you too." : `I'll let ${cfg.friend} know.`}\n\nThe building` },
  tell: { to: cfg.friendEmail, subject: `Could you check on ${cfg.name}?`, text: `${hi},\n\n${cfg.name} asked me to write to you if I ever went too long without hearing from them.\n\nI usually do by ${cfg.usual}. Today I haven't, and they didn't answer when I asked if they were okay.${x.opened ? ` Their page was opened at ${at(x.opened)}, after I asked, but nobody pressed "I'm okay".` : ''}${x.unsent ? ' My email to them didn\'t go through, so they may not have seen the question.' : ''}${x.down ? ' My page can\'t be reached right now either, so they may have had no way to answer.' : ''} It may be nothing, like a flat phone battery. Could you call them?\n\nI'm a small computer program, not an emergency service, and I can't check on them any other way. I'll write again when I hear from them.\n\nThe building` },
  // The page itself is down, so nobody can be seen or asked. Say so, instead of going quiet or pretending to know
  blind: { to: cfg.ownEmail, subject: `I can't see the building`, text: `Hi ${cfg.name},\n\nI haven't been able to reach the building for an hour. Until it's back, I can't tell if you're okay, and you can't answer me there. If I still can't when I'd normally have heard from you, ${own ? "I'll write the letter that tells your friend I can't tell. For now, that comes to you too." : `I'll let ${cfg.friend} know that I can't tell.`}\n\nThe building` },
  lost: { to: cfg.friendEmail, subject: `I can't tell if ${cfg.name} is okay`, text: `${hi},\n\n${cfg.name} asked me to write to you if I ever went too long without hearing from them.\n\nI haven't today, but my own page is down, so they may have had no way to tell me. This is most likely my fault, not theirs. Could you say hello to them, to be sure?\n\nI'm a small computer program, not an emergency service, and I can't check on them any other way. I'll write again when I hear from them.\n\nThe building` },
  relief: { to: cfg.friendEmail, subject: `${cfg.name} is okay`, text: `${hi},\n\nI've heard from ${cfg.name}. Thank you for looking out for them.\n\nThe building` },
});
module.exports = { step, letters, dayOf, LEAST, MOST };
