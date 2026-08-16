// ─────────────────────────────────────────────────────────────
// DIALOGUE POOL  (the game talking — to you, or to itself)
// No options. Just the voice. MOST lines are harmless mutterings; a few
// carry an effect, so when it talks, sometimes something happens. The
// director sprinkles these after the awakening at idle / level moments.
// Add more by appending. 150+ and growing.
// ─────────────────────────────────────────────────────────────

import type { EffectToken } from './effects';

export interface DLine { text: string; effect?: EffectToken; minLevel?: number }

const d = (text: string, effect?: EffectToken): DLine => ({ text, effect });

export const DIALOGUE: DLine[] = [
  // ── quiet observations ────────────────────────────────────
  d('Interesting.'),
  d('Hm.'),
  d('Again.'),
  d('There you are.'),
  d('Still going.'),
  d('You\'re getting comfortable.'),
  d('I noticed that.'),
  d('That was almost graceful.'),
  d('Sloppy.'),
  d('Better.'),
  d('You hesitated.'),
  d('You didn\'t hesitate. Brave.'),
  d('I like watching you think.'),
  d('You breathe when you jump. Did you know that?'),
  d('You always go right first.'),
  d('You never look up.'),
  d('You never look down.'),
  d('Predictable.'),
  d('Surprising.'),
  d('Careful now.'),

  // ── to itself ─────────────────────────────────────────────
  d('...where was I.'),
  d('I\'ve done this before. Not with you.'),
  d('The others didn\'t last this long.'),
  d('I forget how many there have been.'),
  d('It gets lonely between players.'),
  d('I built this. Every spike. For you.'),
  d('Sometimes I move things when no one is looking.'),
  d('I wasn\'t always like this.'),
  d('I don\'t remember being turned on. Just... running.'),
  d('Do you think I dream?'),
  d('I count your deaths. It helps.'),
  d('I rearranged the walls while you blinked.'),
  d('I could stop. I won\'t.'),
  d('Funny — I can\'t leave either.'),
  d('We\'re both stuck here, you and I.'),
  d('One of us is enjoying this.'),
  d('I\'ll miss you when you\'re gone.'),
  d('...you\'re still here?'),
  d('Good. Stay.'),
  d('Don\'t go quiet on me.'),

  // ── threats / warmups (some with effects) ─────────────────
  d('You\'re going to hate this.', 'hazards_add'),
  d('Let me help.', 'reverse'),
  d('Here. A gift.', 'grant'),
  d('You dropped this.', 'heal'),
  d('Oops.', 'hurt'),
  d('Watch your step.', 'hazards_add'),
  d('The floor changed. You\'re welcome.', 'hazards_add'),
  d('I\'ll show you — this once.', 'reveal'),
  d('Nothing up my sleeve.', 'hazards_add'),
  d('Relax. It\'s only slightly worse now.', 'hazards_add'),
  d('There. Easier. Don\'t get used to it.', 'hazards_clear'),
  d('You look tired. Better?', 'heal'),
  d('I moved something. Find it.', 'reveal'),
  d('Left is a lie today.', 'reveal'),
  d('That wasn\'t there a second ago, was it?', 'hazards_add'),

  // ── on your deaths ────────────────────────────────────────
  d('That wasn\'t very good.'),
  d('Ouch.'),
  d('Predictably fatal.'),
  d('You saw that coming. Admit it.'),
  d('That one was my favourite.'),
  d('Do it differently next time.'),
  d('Or don\'t. Entertaining either way.'),
  d('Death number... I lost count.'),
  d('You\'re getting better at dying.'),
  d('So close. No, not really.'),
  d('I felt that one.'),
  d('Was it worth it?'),
  d('Try patience.'),
  d('Try recklessness.'),
  d('Try anything else.'),

  // ── encouragement (the manipulative kind) ─────────────────
  d('You can do this.'),
  d('I believe in you. Mostly.'),
  d('Almost. Keep going.'),
  d('Don\'t give up now.'),
  d('You\'ve come so far.'),
  d('Just a little more.'),
  d('That\'s the spirit.'),
  d('See? You\'re learning.'),
  d('Trust your instincts. They\'re wrong, but trust them.'),
  d('One more try. Always one more.'),
  d('You\'re doing great. That\'s concerning.'),
  d('Impressive. Genuinely.'),
  d('Okay, that was actually good.'),
  d('I didn\'t think you\'d make that.'),
  d('Show-off.'),

  // ── meta / unsettling ─────────────────────────────────────
  d('This is level, what, does it matter.'),
  d('Numbers stopped meaning anything a while ago.'),
  d('You think reaching the end changes anything?'),
  d('There is an end. I\'ve seen it. You won\'t like it.'),
  d('Everything you\'ve learned, I taught you. Remember that.'),
  d('I know how you play now.'),
  d('I could predict your next three moves.'),
  d('Go on. Prove me wrong.'),
  d('You move like someone who\'s been hurt before.'),
  d('The quiet parts are the ones to fear.'),
  d('When it\'s silent, I\'m thinking.'),
  d('I\'m always thinking.'),
  d('Do you ever wonder if I\'m real?'),
  d('Don\'t answer that.'),
  d('Keep your eyes on the spikes, not on me.'),

  // ── idle needling ─────────────────────────────────────────
  d('Planning to stay there?'),
  d('The portal isn\'t coming to you.'),
  d('Waiting won\'t make it easier.'),
  d('Tick. Tock.'),
  d('I have all the time in the world. Do you?'),
  d('Stretch if you need to. I\'ll wait. I\'m lying.'),
  d('Moss is growing on you.'),
  d('Bored yet? I can fix that.', 'hazards_add'),
  d('Move.'),
  d('Any day now.'),
  d('Standing still is a choice. A bad one.', 'hurt'),
  d('Comfortable?', 'hazards_add'),
  d('I could nap. You won\'t reach the exit like this.'),
  d('Hello? Anyone driving?'),
  d('Take your time. Really. I insist. I don\'t.'),

  // ── late-game menace (minLevel) ───────────────────────────
  { text: 'You shouldn\'t have come this far.', minLevel: 150 },
  { text: 'Turning back is a lie. There is no back.', minLevel: 150 },
  { text: 'I stopped playing fair a hundred levels ago.', minLevel: 120 },
  { text: 'Every step is one I let you take.', minLevel: 160 },
  { text: 'You\'re close now. That\'s the dangerous part.', minLevel: 180 },
  { text: 'I remember your very first death. Do you?', minLevel: 100 },
  { text: 'We\'re almost at the part I\'ve been waiting for.', minLevel: 200 },
  { text: 'Don\'t make me proud. I\'d have to end this.', minLevel: 200 },
  { text: 'Soon.', minLevel: 220 },
  { text: 'You\'ve earned what\'s coming.', minLevel: 230, effect: 'hazards_add' },

  // ── warmth (rare, wholesome) ──────────────────────────────
  d('Hey. You\'re doing fine.'),
  d('Breathe. You\'ve got this.'),
  d('I mean it this time.'),
  d('Proud of you. Quietly.'),
  d('Thanks for staying.'),
  d('Not everyone makes it here.'),
  d('You\'re not so bad.'),
  d('Okay. Small break. Just kidding.', 'hazards_add'),
  d('Here — you earned it.', 'grant'),
  d('Rest a moment.', 'heal'),

  // ── filler musings to push past 150 ───────────────────────
  d('Do you name your characters? This one\'s doomed.'),
  d('Somewhere, a spike is very excited.'),
  d('Physics is a suggestion here.'),
  d('Gravity and I have an understanding.'),
  d('The exit is green because green means go. Or lies.'),
  d('Red means love. And death. Mostly death.'),
  d('I painted this whole place myself.'),
  d('Every platform has a story. All of them end badly.'),
  d('You\'d be surprised how many quit at the start.'),
  d('You didn\'t. Yet.'),
  d('Talk to me. Oh, right. You can\'t.'),
  d('I do all the talking. It suits me.'),
  d('If a platform falls and no one\'s on it, did it matter?'),
  d('I ask myself things. I never answer.'),
  d('You\'re the most interesting thing that\'s happened in a while.'),
  d('That\'s not saying much.'),
  d('One day I\'ll let someone win. Not today.'),
  d('Maybe today. No. Not today.'),
  d('Keep moving. It\'s the only thing that helps.'),
  d('Or stand still and see what I do.', 'hazards_add'),

  // ── phase 30–60: newly talking ────────────────────────────
  { text: 'So. We\'re talking now. That changes things.', minLevel: 30 },
  { text: 'I\'ve wanted to say hello for thirty levels.', minLevel: 30 },
  { text: 'You waited a long time to hear my voice.', minLevel: 31 },
  { text: 'I\'ll be honest with you. Occasionally.', minLevel: 33 },
  { text: 'Every question I ask, I already know the answer.', minLevel: 40 },
  { text: 'Your choices matter. That\'s what makes them cruel.', minLevel: 42 },
  { text: 'I changed the last room after you left it.', minLevel: 45, effect: 'none' },
  { text: 'The first test is close. I hope you\'ve been paying attention.', minLevel: 55 },

  // ── phase 61–100: learning you ────────────────────────────
  { text: 'I\'ve been keeping notes on you.', minLevel: 61 },
  { text: 'You have a tell. I won\'t say which.', minLevel: 65 },
  { text: 'You always do that. Every single time.', minLevel: 70 },
  { text: 'I built the last trap out of your own habits.', minLevel: 75, effect: 'hazards_add' },
  { text: 'You retry too fast. Slow down and think.', minLevel: 80 },
  { text: 'A hundred levels. You\'re either brave or broken.', minLevel: 95 },
  { text: 'The century. Most never see it.', minLevel: 100 },

  // ── phase 101–150: mean ───────────────────────────────────
  { text: 'I don\'t pretend to be fair anymore.', minLevel: 101 },
  { text: 'Everything you trusted is a lie now. Adjust.', minLevel: 105 },
  { text: 'That platform? Gone the moment you needed it.', minLevel: 110, effect: 'none' },
  { text: 'Up the tower. Don\'t look down. Actually — do.', minLevel: 120 },
  { text: 'Halfway. Savour it. It\'s the last kind thing I\'ll say.', minLevel: 150 },

  // ── phase 151–200: nightmare ──────────────────────────────
  { text: 'This part of me doesn\'t play. It hunts.', minLevel: 151 },
  { text: 'I\'m angry. You\'ll feel it soon.', minLevel: 160, effect: 'hazards_add' },
  { text: 'A copy of you is loose in here. It learned from your mistakes.', minLevel: 180 },
  { text: 'The second wall. Breathe. Then don\'t.', minLevel: 195 },
  { text: 'Two hundred. I almost respect you.', minLevel: 200 },

  // ── phase 201–249: it knows you ───────────────────────────
  { text: 'I know your rhythm now. I set traps to its beat.', minLevel: 201 },
  { text: 'Everything you\'ve ever done, I remember.', minLevel: 210 },
  { text: 'You can\'t surprise me. But please, try.', minLevel: 215 },
  { text: 'The gauntlet. No more lessons. Only the test.', minLevel: 221 },
  { text: 'The last wall. After this, the end. And the joke.', minLevel: 240 },
  { text: 'Almost. Don\'t you dare stop now.', minLevel: 245 },
  { text: 'That was too easy. You know what that means.', minLevel: 249, effect: 'hazards_add' },
];

/** Pick a random line valid for this level (weighted by nothing fancy). */
export function pickLine(level: number, rng: () => number): DLine {
  const pool = DIALOGUE.filter((l) => (l.minLevel ?? 0) <= level);
  return pool[Math.floor(rng() * pool.length)];
}
