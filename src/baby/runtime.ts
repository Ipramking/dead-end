// ─────────────────────────────────────────────────────────────
// BABY · RUNTIME
// The bridge between the engine and the language. It:
//   • compiles + caches .baby sources into ASTs,
//   • holds ONE persistent global Environment seeded with host fns,
//   • lets the engine call named "hook" spells at trigger points.
// Scripts are optional: an undefined hook is simply a no-op, so new
// events/dialogue are added by dropping in .baby files, never by
// touching engine code. This is what makes "the game remembers you"
// script-driven and endlessly expandable (spec §24, §25, §30).
// ─────────────────────────────────────────────────────────────

import { tokenize } from './lexer';
import { parse, type Program } from './parser';
import {
  callSpell,
  Environment,
  interpret,
  stringify,
  type NativeFn,
  type Spell,
  type Value,
} from './interpreter';

export class BabyRuntime {
  private globals = new Environment();
  private cache = new Map<string, Program>();
  private print: (line: string) => void;

  constructor(print: (line: string) => void = (l) => console.log('[baby]', l)) {
    this.print = print;
  }

  /** Expose a JS function to Baby scripts under `name`. */
  bind(name: string, fn: (...args: Value[]) => Value): void {
    const native: NativeFn = { __native: true, name, fn };
    this.globals.define(name, native);
  }

  /** Bind many host functions at once. */
  bindAll(fns: Record<string, (...args: Value[]) => Value>): void {
    for (const [name, fn] of Object.entries(fns)) this.bind(name, fn);
  }

  /** Parse (and cache) a source under a name, without running it. */
  compile(name: string, source: string): Program {
    let prog = this.cache.get(name);
    if (!prog) {
      prog = parse(tokenize(source));
      this.cache.set(name, prog);
    }
    return prog;
  }

  /** Compile + execute a script's top level. Defines its spells into the
   *  shared global environment so hooks become callable afterwards. */
  run(name: string, source: string): void {
    const prog = this.compile(name, source);
    interpret(prog, { globals: this.globals, print: this.print });
  }

  /** Is a spell with this name currently defined? */
  hasHook(name: string): boolean {
    try {
      const v = this.globals.get(name);
      return !!v && (v as Spell).__spell === true;
    } catch {
      return false;
    }
  }

  /** Invoke a defined spell as a hook. No-op if it isn't defined. */
  callHook(name: string, ...args: Value[]): Value {
    let callee: Value;
    try {
      callee = this.globals.get(name);
    } catch {
      return null; // hook not defined → silently skip
    }
    if (!callee || (callee as Spell).__spell !== true) return null;
    return callSpell(callee as Spell, args, { globals: this.globals, print: this.print });
  }

  /** For debugging/tests: read a global value as a display string. */
  peek(name: string): string {
    try {
      return stringify(this.globals.get(name));
    } catch {
      return 'nothing';
    }
  }
}
