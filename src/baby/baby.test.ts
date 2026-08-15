import { describe, expect, it } from 'vitest';
import { tokenize } from './lexer';
import { parse } from './parser';
import { BabyRuntime } from './runtime';

/** Run a program and collect everything `show` printed. */
function runCollect(src: string): string[] {
  const out: string[] = [];
  const rt = new BabyRuntime((line) => out.push(line));
  rt.run('test', src);
  return out;
}

describe('baby port — the language still works', () => {
  it('lexes and parses a program without throwing', () => {
    const src = `make x be 5\nshow x + 1`;
    expect(() => parse(tokenize(src))).not.toThrow();
  });

  it('runs variables, arithmetic, and show', () => {
    expect(runCollect('make x be 21\nshow x * 2')).toEqual(['42']);
  });

  it('handles when / otherwise and booleans', () => {
    const src = `
      make name be "world"
      when name == "world" { show "earthling detected" } otherwise { show "who?" }
      show not yes
    `;
    expect(runCollect(src)).toEqual(['earthling detected', 'no']);
  });

  it('runs while loops', () => {
    const src = `make i be 0\nwhile i < 3 { show i\nmake i be i + 1 }`;
    expect(runCollect(src)).toEqual(['0', '1', '2']);
  });

  it('defines and calls spells with give (return)', () => {
    const src = `spell double(x) { give x * 2 }\nshow double(21)`;
    expect(runCollect(src)).toEqual(['42']);
  });
});

describe('baby port — engine seam (native functions & hooks)', () => {
  it('calls a native/host function from a script', () => {
    const rt = new BabyRuntime();
    const remembered: Array<[string, unknown]> = [];
    rt.bind('remember', (k, v) => { remembered.push([k as string, v]); return null; });
    rt.run('s', 'remember("deaths", 3)');
    expect(remembered).toEqual([['deaths', 3]]);
  });

  it('fires a defined hook and reads host state back through it', () => {
    const rt = new BabyRuntime();
    const said: string[] = [];
    let deaths = 0;
    rt.bind('say', (t) => { said.push(t as string); return null; });
    rt.bind('recall', (_k) => deaths);
    rt.bind('remember', (_k, v) => { deaths = v as number; return null; });

    rt.run('on_death', `
      spell on_death() {
        make n be recall("deaths") + 1
        remember("deaths", n)
        when n == 1 { say("That wasn't my fault.") }
        otherwise { say("You're still doing that?") }
      }
    `);

    expect(rt.hasHook('on_death')).toBe(true);
    rt.callHook('on_death');
    rt.callHook('on_death');
    expect(deaths).toBe(2);
    expect(said).toEqual(["That wasn't my fault.", "You're still doing that?"]);
  });

  it('is a no-op when a hook is not defined', () => {
    const rt = new BabyRuntime();
    expect(() => rt.callHook('on_nonexistent')).not.toThrow();
  });
});
