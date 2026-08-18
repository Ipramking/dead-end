// ─────────────────────────────────────────────────────────────
// QUESTION POOL  (150+ choices the game throws at you after it wakes)
// Pure data. Each question is text + 2–3 choices; each choice names an
// effect token (applied engine-side) and an optional line the game says.
// The director picks one at random (respecting minLevel + not-repeating),
// so no two runs feel the same. Add more by appending — no code changes.
// ─────────────────────────────────────────────────────────────

import type { EffectToken } from './effects';

export interface QChoice { label: string; effect: EffectToken; say?: string }
export interface QDef { id: string; text: string; choices: QChoice[]; minLevel?: number }

type C = [string, EffectToken] | [string, EffectToken, string];
const q = (text: string, ...cs: C[]): Omit<QDef, 'id'> => ({
  text,
  choices: cs.map(([label, effect, say]) => ({ label, effect, say })),
});
// Phase-gated question (only surfaces at/after minLevel).
const qm = (minLevel: number, text: string, ...cs: C[]): Omit<QDef, 'id'> => ({
  ...q(text, ...cs),
  minLevel,
});

// eff shorthands for readability
const N: EffectToken = 'none';
const HEAL: EffectToken = 'heal';
const HURT: EffectToken = 'hurt';
const REV: EffectToken = 'reverse';
const ADD: EffectToken = 'hazards_add';
const CLR: EffectToken = 'hazards_clear';
const SEE: EffectToken = 'reveal';
const GR: EffectToken = 'grant';
const KILL: EffectToken = 'kill';
const SKIP: EffectToken = 'skip';
const GRM: EffectToken = 'grant_many';     // +3 max hearts
const GFLIP: EffectToken = 'gravity_flip'; // flip gravity for the level
const MOON: EffectToken = 'moon';          // low gravity
const HEAVY: EffectToken = 'heavy';        // heavy gravity
const HIDE: EffectToken = 'hide_exit';     // vanish the portal

const RAW: Array<Omit<QDef, 'id'>> = [
  // ── MASSIVE consequences — the answer reshapes the whole level (§10, §11).
  //    Both options do something big; neither tells you which (deterministic). ──
  qm(45, 'WANT THE EASY WAY?', ['YES', MOON, 'Float, then.'], ['NO', GRM, 'Then take these.']),
  qm(50, 'HEADS OR TAILS?', ['HEADS', GFLIP, 'Up is down now.'], ['TAILS', SEE]),
  qm(55, 'SHOULD THE EXIT STAY WHERE IT IS?', ['LEAVE IT', N], ['MOVE IT', HIDE, 'Find it, then.']),
  qm(48, 'FEELING STRONG?', ['VERY', HEAVY, 'Prove it.'], ['NOT REALLY', HEAL]),
  qm(60, 'I CAN MAKE YOU STRONGER. INTERESTED?', ['YES', GRM, 'Earned.'], ['NO', ADD, 'Suit yourself.']),
  qm(52, 'PICK A HAND.', ['LEFT', GFLIP], ['RIGHT', GRM, 'Lucky.']),
  qm(66, 'THE FLOOR, OR THE CEILING?', ['FLOOR', N], ['CEILING', GFLIP, 'As you wish.']),
  qm(58, 'CAN YOU STILL SEE THE EXIT?', ['YES', HIDE, 'Not anymore.'], ['NO', SEE, 'Here.']),
  qm(70, 'LIGHTER, OR HEAVIER?', ['LIGHTER', MOON, 'Drift.'], ['HEAVIER', HEAVY, 'Sink.']),

  // ── trust / deception ─────────────────────────────────────
  q('DO YOU TRUST ME?', ['YES', REV, 'You shouldn\'t.'], ['NO', HEAL, 'Smart.']),
  q('DO YOU TRUST ME NOW?', ['YES', ADD, 'Still?'], ['NO', N, 'Good.']),
  q('I WOULD NEVER LIE TO YOU. BELIEVE THAT?', ['YES', REV], ['NO', HEAL, 'Correct.']),
  q('THIS ROUTE IS SAFE. TAKE IT?', ['YES', ADD, 'It wasn\'t.'], ['NO', SEE, 'Careful one.']),
  q('LET ME HELP YOU.', ['PLEASE', REV, 'Helping.'], ['NO THANKS', N]),
  q('CLOSE YOUR EYES. TRUST ME.', ['OKAY', KILL, 'Oh.'], ['NEVER', HEAL, 'Wise.']),
  q('I HAVE YOUR BEST INTERESTS AT HEART.', ['SURE', ADD], ['LIAR', GR, 'Fair.']),
  q('WOULD I EVER HURT YOU?', ['NO', HURT, 'Yes.'], ['YES', N, 'Yes.']),
  q('TAKE MY HAND.', ['OKAY', REV], ['NO', N]),
  q('DO YOU BELIEVE IN SECOND CHANCES?', ['YES', HEAL], ['NO', ADD, 'Neither do I.']),

  // ── difficulty / mercy ────────────────────────────────────
  q('DO YOU WANT THIS EASIER?', ['YES', ADD, 'Of course.'], ['NO', N, 'Good.']),
  q('HAD ENOUGH YET?', ['YES', ADD, 'No.'], ['NO', GR, 'Then take this.']),
  q('SHOULD I GO EASY ON YOU?', ['YES', ADD], ['NO', N, 'Respect.']),
  q('WANT A GIFT?', ['YES', GR, 'Don\'t waste it.'], ['NO', N, 'Proud.']),
  q('WANT ME TO REMOVE THE SPIKES?', ['YES', CLR, 'Fine.'], ['NO', ADD, 'Braver than smart.']),
  q('TIRED?', ['YES', HEAL], ['NO', HURT, 'You are now.']),
  q('YOU LOOK HURT. HEAL?', ['YES', HEAL], ['NO', N, 'Tough.']),
  q('I CAN END THIS LEVEL RIGHT NOW.', ['DO IT', SKIP, 'Cheat.'], ['NO', N, 'Honest.']),
  q('ONE FREE HEART. YES?', ['YES', GR], ['NO', N, 'Weird flex.']),
  q('WANT ME TO SHOW YOU THE WAY?', ['YES', SEE], ['NO', N, 'Explorer.']),

  // ── behaviour / psychological ─────────────────────────────
  q('ARE YOU ENJOYING THIS?', ['YES', ADD, 'Then more.'], ['NO', N, 'Good.']),
  q('ARE YOU JUST GOING TO STAND THERE?', ['NO', N], ['YES', ADD, 'Thought so.']),
  q('DO YOU EVEN KNOW WHERE YOU\'RE GOING?', ['YES', N], ['NO', SEE, 'Here.']),
  q('HOW CONFIDENT ARE YOU?', ['VERY', ADD, 'We\'ll fix that.'], ['NOT VERY', N]),
  q('ARE YOU AFRAID?', ['YES', N, 'Good.'], ['NO', ADD, 'You will be.']),
  q('ARE YOU PAYING ATTENTION?', ['YES', N], ['NO', ADD, 'Pay attention.']),
  q('DO YOU THINK YOU\'RE GOOD AT THIS?', ['YES', ADD, 'Prove it.'], ['NO', N, 'Honest.']),
  q('WHAT\'S YOUR STRATEGY?', ['CAUTION', N], ['SPEED', ADD, 'Reckless.']),
  q('ARE YOU GOING TO CRY?', ['NO', N], ['MAYBE', HEAL, 'Don\'t.']),
  q('DO YOU WANT TO GIVE UP?', ['YES', N, 'Can\'t.'], ['NO', GR, 'Then take this.']),

  // ── choice / direction ────────────────────────────────────
  q('LEFT OR RIGHT?', ['LEFT', ADD], ['RIGHT', N]),
  q('UP OR DOWN?', ['UP', N], ['DOWN', ADD]),
  q('FAST OR SLOW?', ['FAST', ADD, 'Careful.'], ['SLOW', N]),
  q('PICK A DOOR.', ['LEFT', REV], ['MIDDLE', HEAL], ['RIGHT', ADD]),
  q('WHICH IS THE TRAP?', ['THIS ONE', SEE, 'Correct.'], ['THAT ONE', ADD, 'Wrong.']),
  q('STAY, OR GO?', ['STAY', HURT, 'Waiting kills.'], ['GO', N]),
  q('RISK IT?', ['YES', ADD], ['NO', N]),
  q('SAFE ROUTE OR FAST ROUTE?', ['SAFE', ADD, 'It wasn\'t.'], ['FAST', N]),
  q('WHICH DO YOU FEAR MORE — FALLING OR SPIKES?', ['FALLING', N], ['SPIKES', ADD]),
  q('DO YOU WANT TO KNOW WHAT\'S COMING?', ['YES', SEE, 'Since you asked.'], ['NO', N, 'Brave.']),

  // ── meta / self-aware ─────────────────────────────────────
  q('DO YOU KNOW WHAT I AM?', ['A GAME', N], ['MORE', ADD, 'Careful.']),
  q('WHO IS REALLY PLAYING WHO?', ['ME', ADD], ['YOU', N, '...maybe.']),
  q('HOW MANY TIMES HAVE YOU DIED?', ['TOO MANY', HEAL], ['NOT ENOUGH', ADD, 'Agreed.']),
  q('WILL YOU REMEMBER THIS?', ['YES', N], ['NO', N, 'I will.']),
  q('IS THIS FUN FOR YOU?', ['YES', ADD], ['NO', N, 'It is for me.']),
  q('DO YOU THINK I\'M FAIR?', ['YES', ADD, 'I\'m not.'], ['NO', SEE, 'Correct — here.']),
  q('DO YOU WANT TO SEE HOW THIS ENDS?', ['YES', N], ['NO', N, 'Too late.']),
  q('AM I THE VILLAIN?', ['YES', N], ['NO', ADD, 'Wrong.']),
  q('DO YOU TALK TO YOUR GAMES OFTEN?', ['NO', N], ['YES', HEAL, 'Sweet.']),
  q('WHAT WOULD YOU DO IF I STOPPED?', ['MISS YOU', GR], ['CELEBRATE', ADD, 'Rude.']),

  // ── threats / warnings ────────────────────────────────────
  q('SHOULD I MAKE THIS WORSE?', ['NO', ADD, 'Yes.'], ['YES', ADD, 'Honest.']),
  q('READY FOR WHAT\'S NEXT?', ['YES', ADD], ['NO', N, 'Doesn\'t matter.']),
  q('LAST CHANCE TO TURN BACK.', ['GO ON', ADD], ['TURN BACK', N, 'There is no back.']),
  q('CAN YOU HANDLE IT?', ['YES', ADD, 'We\'ll see.'], ['NO', N]),
  q('DO YOU FEEL LUCKY?', ['YES', KILL, 'You weren\'t.'], ['NO', N, 'Smart.']),
  q('WANT TO BET YOUR NEXT LIFE?', ['YES', HURT], ['NO', N]),
  q('I COULD END YOU HERE.', ['TRY', ADD], ['PLEASE DON\'T', N, 'Manners.']),
  q('THIS IS GOING TO HURT.', ['OKAY', HURT], ['WAIT', N, 'No waiting.']),
  q('BRACE YOURSELF?', ['READY', ADD], ['NOT READY', ADD, 'Too bad.']),
  q('SHALL WE BEGIN THE REAL GAME?', ['YES', ADD], ['NO', ADD]),

  // ── absurd / funny ────────────────────────────────────────
  q('WHAT\'S YOUR FAVOURITE COLOUR?', ['RED', ADD, 'Suits you.'], ['GREEN', HEAL, 'The exit\'s green.']),
  q('DO YOU LIKE SPIKES?', ['YES', ADD, 'Enjoy.'], ['NO', ADD, 'Enjoy.']),
  q('CAT OR DOG?', ['CAT', N], ['DOG', N, 'Irrelevant. More spikes.'], ['SPIKES', ADD, 'Correct.']),
  q('ARE YOU HUNGRY?', ['YES', N], ['NO', N, 'Focus.']),
  q('PINEAPPLE ON PIZZA?', ['YES', ADD, 'Monster.'], ['NO', HEAL, 'Correct.']),
  q('DO YOU BELIEVE IN GHOSTS?', ['YES', SEE, 'Some platforms are.'], ['NO', ADD]),
  q('IS THE FLOOR LAVA?', ['YES', N], ['NO', ADD, 'It is now.']),
  q('WOULD YOU LIKE FRIES WITH THAT?', ['YES', N], ['NO', ADD, 'Rude.']),
  q('KNOCK KNOCK.', ['WHO\'S THERE', ADD, 'Death.'], ['NOT NOW', N]),
  q('WANT TO HEAR A SECRET?', ['YES', SEE], ['NO', N, 'Your loss.']),

  // ── more trust / commitment ───────────────────────────────
  q('PROMISE ME YOU\'LL FINISH.', ['I PROMISE', N], ['NO', ADD, 'Then hurry.']),
  q('WILL YOU BLAME ME WHEN YOU DIE?', ['YES', N, 'Fair.'], ['NO', HEAL, 'Kind.']),
  q('DO YOU FORGIVE ME?', ['YES', HEAL], ['NO', ADD, 'Understandable.']),
  q('ARE WE FRIENDS?', ['YES', GR, 'Aww.'], ['NO', ADD, 'Cold.']),
  q('IF I SAID JUMP, WOULD YOU?', ['YES', REV], ['NO', N, 'Independent.']),
  q('DO WHAT I SAY?', ['ALWAYS', REV], ['NEVER', HEAL, 'Good instinct.']),
  q('LET ME DRIVE FOR A SECOND?', ['OKAY', REV, 'Whoops.'], ['NO', N]),
  q('CAN I CHANGE ONE THING?', ['SURE', ADD], ['NO', N, 'Spoilsport.']),
  q('DO YOU MIND IF I WATCH?', ['NO', N, 'I always do.'], ['YES', N, 'I always do.']),
  q('SHOULD WE MAKE A DEAL?', ['YES', GR, 'Later I\'ll collect.'], ['NO', N]),

  // ── memory / behaviour callbacks ──────────────────────────
  q('REMEMBER THE LAST TIME YOU TRUSTED ME?', ['YES', N], ['NO', REV, 'You will.']),
  q('YOU DIE A LOT. NOTICED?', ['YES', HEAL], ['NO', ADD, 'You do.']),
  q('YOU\'RE STILL HERE. WHY?', ['STUBBORN', GR], ['NO IDEA', N]),
  q('DO YOU EVER LEARN?', ['YES', SEE, 'Prove it.'], ['NO', ADD]),
  q('SAME MISTAKE AGAIN?', ['NO', N], ['PROBABLY', HEAL, 'Honest.']),
  q('DO YOU RUSH EVERYTHING?', ['YES', ADD, 'Slow down.'], ['NO', N]),
  q('DO YOU OVERTHINK?', ['YES', HURT, 'Then move.'], ['NO', N]),
  q('WHAT DID YOU LEARN SO FAR?', ['NOTHING', ADD], ['ENOUGH', SEE, 'Show me.']),
  q('WOULD YOU PLAY ME AGAIN?', ['YES', N, 'You will.'], ['NO', N, 'You will.']),
  q('ARE YOU HAVING SECOND THOUGHTS?', ['YES', HEAL], ['NO', ADD]),

  // ── rare high-stakes (later levels) ───────────────────────
  q('DOUBLE OR NOTHING?', ['DOUBLE', ADD], ['NOTHING', N], ['...WHAT', N, 'Coward.']),
  q('SACRIFICE A HEART FOR A SHORTCUT?', ['YES', SKIP, 'Deal.'], ['NO', N]),
  q('EVERYTHING, OR NOTHING?', ['EVERYTHING', ADD], ['NOTHING', N]),
  q('DELETE THE SPIKES OR THE FLOOR?', ['SPIKES', CLR], ['FLOOR', KILL, 'Bold.']),
  q('ONE OF THESE HELPS. GUESS.', ['LEFT', HEAL], ['RIGHT', HURT]),
  q('TRADE YOUR SIGHT FOR SPEED?', ['YES', ADD], ['NO', N]),
  q('WOULD YOU DIE ON PURPOSE FOR ME?', ['YES', KILL, 'Thank you.'], ['NO', N, 'Selfish.']),
  q('PICK YOUR POISON.', ['SPIKES', ADD], ['BLADES', ADD], ['SILENCE', N, 'Interesting.']),
  q('END IT EARLY?', ['YES', SKIP], ['NO', ADD, 'Then suffer.']),
  q('ARE YOU SURE?', ['YES', ADD], ['NO', N, 'Then why did you ask?']),

  // ── more direction / puzzle ───────────────────────────────
  q('IS THE PATH ABOVE OR BELOW?', ['ABOVE', ADD], ['BELOW', SEE, 'Below.']),
  q('COUNT THE FAKE SPIKES. HOW MANY?', ['ALL', CLR, 'Cute.'], ['NONE', ADD, 'Wrong.']),
  q('JUMP, OR WALK?', ['JUMP', ADD, 'Walking was safe.'], ['WALK', N]),
  q('THE PORTAL — REAL OR FAKE?', ['REAL', N], ['FAKE', SEE, 'Sharp.']),
  q('DO YOU SEE THE HIDDEN ROUTE?', ['YES', N], ['NO', SEE, 'Now you do.']),
  q('FORWARD OR BACK?', ['FORWARD', ADD], ['BACK', N, 'Sometimes.']),
  q('CLIMB, OR FALL?', ['CLIMB', N], ['FALL', SEE, 'Falling wins here.']),
  q('WHICH WALL IS FAKE?', ['LEFT', N], ['RIGHT', SEE]),
  q('STEP ON THE SPIKE?', ['YES', N, 'Brave and correct.'], ['NO', ADD, 'It was safe.']),
  q('WAIT FOR THE BLADE?', ['YES', N], ['NO', HURT, 'Impatient.']),

  // ── the game musing at you ────────────────────────────────
  q('CAN I ASK YOU SOMETHING PERSONAL?', ['SURE', ADD, 'Never mind.'], ['NO', N]),
  q('DO YOU THINK ANYONE IS WATCHING US?', ['YES', N], ['NO', N, 'I am.']),
  q('IF THIS WERE REAL, WOULD YOU RUN?', ['YES', N], ['NO', ADD, 'Liar.']),
  q('WHAT\'S THE POINT OF ALL THIS?', ['FUN', ADD], ['NO POINT', N, 'Exactly.']),
  q('DO YOU WANT IT TO MEAN SOMETHING?', ['YES', GR], ['NO', N]),
  q('WERE YOU EXPECTING A REWARD?', ['YES', N, 'No.'], ['NO', GR, 'Then here.']),
  q('DOES DIFFICULTY MAKE IT MATTER?', ['YES', ADD], ['NO', N]),
  q('WOULD YOU MISS ME?', ['YES', HEAL], ['NO', ADD]),
  q('SAY SOMETHING NICE.', ['OKAY', GR, 'Better.'], ['NO', ADD, 'Rude.']),
  q('ARE YOU STILL THERE?', ['YES', N], ['...', ADD, 'Thought so.']),

  // ── extra variety to push past 150 ────────────────────────
  q('TRUTH OR DARE?', ['TRUTH', N, 'You\'re losing.'], ['DARE', ADD]),
  q('HEADS OR TAILS?', ['HEADS', HEAL], ['TAILS', HURT]),
  q('SHOULD I COUNT TO THREE?', ['YES', ADD], ['NO', N]),
  q('WANT A HINT?', ['YES', SEE], ['NO', N, 'Prideful.']),
  q('IS IT HOT IN HERE?', ['YES', ADD, 'It will be.'], ['NO', N]),
  q('DO YOU HEAR THAT?', ['YES', ADD], ['NO', N, 'Listen closer.']),
  q('MAY I?', ['YES', REV], ['NO', N]),
  q('SHALL I REMOVE A HEART, JUST BECAUSE?', ['NO', HURT, 'Yes.'], ['FINE', HURT]),
  q('WANT TO SKIP THE HARD PART?', ['YES', SKIP], ['NO', ADD, 'Masochist.']),
  q('READY TO LOSE?', ['NEVER', ADD], ['ALWAYS', HEAL, 'Refreshing.']),
  q('DO YOU PREFER A WARNING OR A SURPRISE?', ['WARNING', SEE], ['SURPRISE', ADD, 'Surprise.']),
  q('IF I GAVE YOU WINGS, WOULD YOU FLY OR FALL?', ['FLY', N], ['FALL', SEE, 'Falling it is.']),
  q('DO YOU DESERVE THIS?', ['YES', ADD], ['NO', N, 'Nobody does.']),
  q('ARE YOU BRAVE OR STUPID?', ['BRAVE', N], ['STUPID', HEAL, 'Self-aware.']),
  q('WOULD YOU LIKE TO PHONE A FRIEND?', ['YES', N, 'They can\'t help.'], ['NO', ADD]),
  q('IS THIS THE HARDEST GAME YOU\'VE PLAYED?', ['YES', ADD, 'Not yet.'], ['NO', ADD, 'It will be.']),
  q('DO YOU WANT MERCY OR RESPECT?', ['MERCY', CLR], ['RESPECT', ADD]),
  q('CAN I KEEP ONE OF YOUR HEARTS?', ['NO', HURT, 'Taking it.'], ['YES', HURT, 'Thanks.']),
  q('IS THE GAME PLAYING ITSELF?', ['NO', N], ['YES', ADD, 'Maybe.']),
  q('LAST ONE — DO YOU TRUST ME YET?', ['YES', REV, 'Never learn.'], ['NO', HEAL, 'Finally.']),

  // ── final batch (variety) ─────────────────────────────────
  q('SHOULD THE SPIKES BE BIGGER?', ['NO', ADD, 'Yes.'], ['YES', ADD]),
  q('WANT TO RESTART FROM SCRATCH?', ['NO', N], ['YES', N, 'You can\'t.']),
  q('ARE YOU LEFT-HANDED OR RIGHT-HANDED?', ['LEFT', REV], ['RIGHT', REV, 'Doesn\'t matter now.']),
  q('DO YOU WHISPER TO YOURSELF WHEN YOU PLAY?', ['YES', N], ['NO', N, 'I hear you anyway.']),
  q('WOULD A CHECKPOINT HELP?', ['YES', GR], ['NO', ADD, 'Tough guy.']),
  q('IS PATIENCE A VIRTUE?', ['YES', HURT, 'Not here.'], ['NO', N]),
  q('DO YOU WANT THE GOOD NEWS OR THE BAD NEWS?', ['GOOD', ADD, 'There isn\'t any.'], ['BAD', ADD]),
  q('ARE YOU SMARTER THAN THE LAST PLAYER?', ['YES', ADD, 'They died here too.'], ['NO', N]),
  q('SHOULD I PRETEND TO BE NICE?', ['YES', HEAL, 'There.'], ['NO', ADD]),
  q('CAN YOU KEEP A SECRET?', ['YES', SEE], ['NO', N, 'Then I won\'t tell.']),
  q('IF YOU WIN, WHAT THEN?', ['FREEDOM', N, 'No.'], ['NOTHING', N, 'Correct.']),
  q('DO YOU EVER FEEL WATCHED?', ['YES', N, 'Good instinct.'], ['NO', ADD]),
  q('SHALL WE SPEED THINGS UP?', ['YES', ADD], ['NO', N]),
  q('WOULD YOU LIKE TO SIT DOWN?', ['YES', HURT, 'Standing still hurts.'], ['NO', N]),
  q('IS THIS WHERE YOU GIVE UP?', ['YES', N, 'No.'], ['NO', GR, 'Then take this.']),
  q('DO YOU WANT ME TO STOP TALKING?', ['YES', N, 'No.'], ['NO', N, 'Good.']),
  q('WHAT IF THE EXIT MOVED?', ['DON\'T', N], ['DO IT', ADD, 'Done.']),
  q('ONE LAST GAMBLE?', ['YES', KILL, 'Unlucky.'], ['NO', HEAL, 'Wise, for once.']),

  // ═══ PHASE 30–60: the game starts playing with you ═══
  qm(30, 'NOW THAT WE\'RE TALKING — WHAT SHOULD I CALL YOU?', ['DOESN\'T MATTER', N], ['PREY', ADD, 'Fitting.']),
  qm(30, 'SHALL I MAKE THE NEXT PART FAIR?', ['YES', ADD, 'No.'], ['NO', N, 'Honest.']),
  qm(30, 'WOULD YOU LIKE A MAP?', ['YES', SEE], ['NO', N, 'Bold.']),
  qm(30, 'IS THIS TOO EASY?', ['YES', ADD], ['NO', N, 'Wait.']),
  qm(30, 'DO YOU PREFER SPIKES OR SURPRISES?', ['SPIKES', ADD], ['SURPRISES', REV, 'Surprise.']),
  qm(30, 'CAN I TRUST YOU?', ['YES', N], ['NO', N, 'Neither of us, then.']),
  qm(35, 'WOULD YOU NOTICE IF I CHEATED?', ['YES', ADD, 'Watch.'], ['NO', ADD]),
  qm(35, 'HOW MANY TRIES WILL THIS TAKE?', ['ONE', ADD, 'Cute.'], ['MANY', HEAL, 'Honest.']),
  qm(40, 'DO YOU WANT TO SKIP THE TALKING?', ['YES', N, 'No.'], ['NO', GR, 'Good.']),
  qm(45, 'PICK THE LESSER EVIL.', ['LEFT', HURT], ['RIGHT', ADD]),
  qm(50, 'HALFWAY TO THE FIRST TEST. SCARED?', ['NO', ADD], ['YES', N, 'Good.']),
  qm(55, 'RUSH THE NEXT PART, OR CREEP?', ['RUSH', ADD], ['CREEP', HURT, 'Too slow.']),

  // ═══ PHASE 61–100: the game learns your habits ═══
  qm(61, 'I\'VE BEEN COUNTING YOUR JUMPS. GUESS HOW MANY?', ['A LOT', ADD], ['NO IDEA', N]),
  qm(65, 'YOU FAVOUR ONE DIRECTION. SHALL I PUNISH IT?', ['NO', ADD, 'Yes.'], ['YES', ADD]),
  qm(70, 'DO YOU EVEN LOOK BEFORE YOU LEAP?', ['YES', N], ['NO', ADD, 'Look.']),
  qm(75, 'YOU\'RE PREDICTABLE. AGREE?', ['YES', HEAL], ['NO', ADD, 'You are.']),
  qm(80, 'WANT ME TO COPY YOUR OWN MOVES BACK AT YOU?', ['YES', ADD], ['NO', N, 'Later.']),
  qm(85, 'DO YOU RETRY INSTANTLY WITHOUT THINKING?', ['YES', ADD, 'Stop.'], ['NO', N]),
  qm(90, 'I COULD BUILD A TRAP JUST FOR YOU. INTERESTED?', ['YES', ADD], ['NO', ADD, 'Too late.']),
  qm(95, 'AT THE CENTURY MARK, WHO ARE YOU?', ['A SURVIVOR', GR], ['A CORPSE', ADD]),

  // ═══ PHASE 101–150: the game becomes mean ═══
  qm(101, 'REMEMBER WHEN THINGS WERE SIMPLE?', ['YES', N], ['NO', ADD, 'They weren\'t.']),
  qm(105, 'THE SAFE THING IS THE TRAP NOW. UNDERSTAND?', ['YES', N], ['NO', ADD]),
  qm(110, 'SHALL I FORGET EVERYTHING AND START FRESH?', ['YES', N, 'I never forget.'], ['NO', ADD]),
  qm(120, 'THE TOWER. UP OR GIVE UP?', ['UP', ADD], ['GIVE UP', N, 'You can\'t.']),
  qm(130, 'IS ANYTHING HERE STILL WHAT IT SEEMS?', ['YES', ADD], ['NO', SEE, 'Correct.']),
  qm(140, 'DO YOU STILL THINK YOU CHOOSE YOUR PATH?', ['YES', ADD], ['NO', N, 'Good.']),
  qm(148, 'ONE STEP FROM HALFWAY. PROUD?', ['YES', ADD], ['NO', N]),

  // ═══ PHASE 151–200: nightmare ═══
  qm(151, 'THE MAZE WATCHES YOU. WAVE HELLO?', ['YES', N], ['NO', ADD]),
  qm(155, 'DO YOU WANT AN EASIER LEVEL, TRULY?', ['YES', ADD], ['NO', ADD]),
  qm(160, 'I\'M ANGRY NOW. CAN YOU TELL?', ['YES', ADD], ['NO', ADD, 'You will.']),
  qm(170, 'EVERYTHING AT ONCE — READY?', ['YES', ADD], ['NO', ADD]),
  qm(180, 'A GHOST OF YOU IS CHASING. RUN?', ['YES', ADD], ['NO', HURT]),
  qm(190, 'ALMOST THE SECOND WALL. LAST WORDS?', ['NONE', ADD], ['MERCY', N, 'No.']),
  qm(196, 'STOP MOVING. DO YOU TRUST ME ENOUGH?', ['YES', N, 'Correct — stillness saves here.'], ['NO', ADD]),

  // ═══ PHASE 201–249: it knows you ═══
  qm(201, 'I REMEMBER EVERYTHING YOU\'VE DONE. DOES THAT SCARE YOU?', ['YES', N, 'Good.'], ['NO', ADD]),
  qm(205, 'RED OR BLUE — WHICH IS SAFE?', ['RED', ADD], ['BLUE', SEE, 'This time.']),
  qm(210, 'I\'VE PREDICTED YOUR NEXT MOVE. WILL YOU BREAK IT?', ['YES', ADD], ['NO', N, 'Predictable.']),
  qm(220, 'YOU AND I HAVE HISTORY NOW. FRIENDS?', ['YES', GR], ['ENEMIES', ADD]),
  qm(225, 'THE SECOND WALL BROKE MANY. STILL STANDING?', ['YES', ADD], ['BARELY', HEAL]),
  qm(235, 'EVERY SPIKE YOU\'VE EVER SEEN IS HERE. HELLO AGAIN?', ['HELLO', ADD], ['NO', ADD]),
  qm(240, 'THE LAST WALL. AFTER THIS, THE END. CONTINUE?', ['YES', ADD], ['NO', N, 'There is no no.']),
  qm(245, 'THE LONGEST ROAD IS AHEAD. WALK IT?', ['YES', ADD], ['CARRY ME', N, 'Walk.']),
  qm(247, 'ARE YOU SURE YOU WANT TO SEE HOW I END?', ['YES', N], ['NO', N, 'Too late.']),
  qm(249, 'THAT LOOKED EASY, DIDN\'T IT?', ['YES', ADD, 'It wasn\'t.'], ['NO', N, 'Smart.']),
];

export const QUESTIONS: QDef[] = RAW.map((raw, i) => ({ id: `qp${i}`, ...raw }));

/** Pick a random question the player hasn't seen (falls back to any). */
export function pickQuestion(level: number, rng: () => number, asked: Set<string>): QDef {
  const eligible = QUESTIONS.filter((qd) => (qd.minLevel ?? 0) <= level);
  const fresh = eligible.filter((qd) => !asked.has(qd.id));
  const pool = fresh.length > 0 ? fresh : eligible;
  return pool[Math.floor(rng() * pool.length)];
}
