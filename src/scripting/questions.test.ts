import { describe, expect, it } from 'vitest';
import { BabyRuntime } from '../baby/runtime';
// The actual authored scripts, so the tests track real content.
import AWARENESS from '../../scripts/events/awareness.baby?raw';
import QUESTIONS from '../../scripts/events/questions.baby?raw';

interface Opts {
  level?: number;
  chance?: boolean; // what chance(pct) returns
  pick?: number; // what random_int returns
  waiter?: boolean;
  rusher?: boolean;
}

function makeRuntime(opts: Opts = {}) {
  const mem = new Map<string, number | string | boolean>();
  if (opts.level !== undefined) mem.set('level', opts.level);
  const said: string[] = [];
  const effects: string[] = [];
  const questionsAsked: Array<{ id: string; text: string; options: string[] }> = [];

  const rt = new BabyRuntime();
  rt.bindAll({
    say: (t) => { said.push(String(t)); return null; },
    recall: (k) => (mem.has(String(k)) ? (mem.get(String(k)) as number) : 0),
    remember: (k, v) => { mem.set(String(k), v as number); return null; },
    deaths_total: () => Number(mem.get('deaths') ?? 0),
    deaths_here: () => Number(mem.get('deaths_here') ?? 0),
    level: () => Number(mem.get('level') ?? 1),
    chance: () => opts.chance ?? false,
    random_int: () => opts.pick ?? 0,
    is_waiter: () => opts.waiter ?? false,
    is_rusher: () => opts.rusher ?? false,
    is_cautious: () => false,
    is_jumpy: () => false,
    ask_question: (id, text, ...o) => {
      questionsAsked.push({ id: String(id), text: String(text), options: o.map(String) });
      return null;
    },
    ask_random: () => {
      questionsAsked.push({ id: 'pool', text: '(pool question)', options: ['A', 'B'] });
      return null;
    },
    say_random: () => { said.push('(pool line)'); return null; },
    add_hazards: () => { effects.push('add_hazards'); return null; },
    disable_hazards: () => { effects.push('disable_hazards'); return null; },
    reverse_controls: (on) => { effects.push('reverse_controls:' + (on !== false)); return null; },
    full_heal: () => { effects.push('full_heal'); return null; },
    reveal_path: () => { effects.push('reveal_path'); return null; },
  });

  rt.run('awareness', AWARENESS);
  rt.run('questions', QUESTIONS);
  return { rt, mem, said, effects, questionsAsked };
}

describe('awareness gate — no interaction before level 30', () => {
  it('is silent below level 30 even if the game would otherwise speak', () => {
    const { rt, questionsAsked } = makeRuntime({ level: 5, chance: true, pick: 0 });
    rt.callHook('maybe_ask', 'start');
    rt.callHook('maybe_ask', 'explore');
    rt.callHook('maybe_ask', 'idle');
    expect(questionsAsked).toHaveLength(0);
  });

  it('intensity is 0 below 30, positive above, and capped', () => {
    expect(makeRuntime({ level: 10 }).rt.callHook('intensity')).toBe(0);
    // callHook returns via give; read through a spell wrapper instead:
    const at40 = makeRuntime({ level: 40 });
    expect(at40.rt.callHook('intensity')).toBeGreaterThan(0);
    const at200 = makeRuntime({ level: 200 });
    expect(at200.rt.callHook('intensity')).toBeLessThanOrEqual(85);
  });
});

describe('awareness gate — awake from level 30', () => {
  it('asks at level 30+ when the game decides to speak', () => {
    const { rt, questionsAsked } = makeRuntime({ level: 32, chance: true, pick: 0 });
    rt.callHook('maybe_ask', 'explore');
    expect(questionsAsked).toHaveLength(1);
    expect(questionsAsked[0].id).toBe('pool'); // from the 150+ pool
  });

  it('asks at most once per level (latch)', () => {
    const { rt, questionsAsked } = makeRuntime({ level: 32, chance: true, pick: 1 });
    rt.callHook('maybe_ask', 'start');
    rt.callHook('maybe_ask', 'explore'); // same level → silent
    rt.callHook('maybe_ask', 'idle');
    expect(questionsAsked).toHaveLength(1);
  });

  it('stays silent at 30+ when the roll fails', () => {
    const { rt, questionsAsked } = makeRuntime({ level: 32, chance: false, pick: 0 });
    rt.callHook('maybe_ask', 'explore');
    expect(questionsAsked).toHaveLength(0);
  });

  it('tailors the question to how you play (§40)', () => {
    const waiter = makeRuntime({ level: 32, chance: true, waiter: true });
    waiter.rt.callHook('maybe_ask', 'explore');
    expect(waiter.questionsAsked[0].id).toBe('waiting');

    const rusher = makeRuntime({ level: 32, chance: true, rusher: true });
    rusher.rt.callHook('maybe_ask', 'explore');
    expect(rusher.questionsAsked[0].id).toBe('patience');
  });
});

describe('milestone interactions — the scripted "game knows you" beats', () => {
  it('level 30 asks the first-contact question exactly once', () => {
    const m = makeRuntime({ level: 30 });
    m.rt.callHook('maybe_ask', 'start');
    m.rt.callHook('maybe_ask', 'start'); // latched — silent second time
    expect(m.questionsAsked.map((q) => q.id)).toEqual(['m_trust']);
    expect(m.said).toContain('Before you continue... I have a question.');
  });

  it('milestones are level-specific', () => {
    const a = makeRuntime({ level: 70 });
    a.rt.callHook('maybe_ask', 'start');
    expect(a.questionsAsked[0].id).toBe('m_trust2');

    const b = makeRuntime({ level: 247 });
    b.rt.callHook('maybe_ask', 'start');
    expect(b.questionsAsked[0].id).toBe('m_last');
  });

  it('level 155 "easier?" makes it harder either way (the joke)', () => {
    const yes = makeRuntime();
    yes.rt.callHook('on_answer', 'm_easier', 0);
    expect(yes.effects).toContain('add_hazards');
    const no = makeRuntime();
    no.rt.callHook('on_answer', 'm_easier', 1);
    expect(no.effects).toContain('add_hazards');
  });

  it('trusting me twice (level 70) reverses your controls', () => {
    const m = makeRuntime();
    m.rt.callHook('on_answer', 'm_trust2', 0);
    expect(m.effects).toContain('reverse_controls:true');
  });
});

describe('consequences still fire from answers', () => {
  it('BETRAYS the first "easier / YES" — harder, not easier (§12)', () => {
    const { rt, said, effects } = makeRuntime();
    rt.callHook('on_answer', 'easier', 0);
    expect(said).toContain('Interesting.');
    expect(effects).toContain('add_hazards');
    expect(effects).toContain('reverse_controls:true');
  });

  it('trust: YES punishes, NO heals, ABSOLUTELY NOT reveals the path', () => {
    const y = makeRuntime();
    y.rt.callHook('on_answer', 'trust', 0);
    expect(y.effects).toContain('reverse_controls:true');
    const n = makeRuntime();
    n.rt.callHook('on_answer', 'trust', 1);
    expect(n.effects).toContain('full_heal');
    const hard = makeRuntime();
    hard.rt.callHook('on_answer', 'trust', 2);
    expect(hard.effects).toContain('reveal_path');
  });
});
