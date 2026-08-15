// ─────────────────────────────────────────────────────────────
// BABY · INTERPRETER  (stage 3 of 3)
// Ported from baby-lang with exactly three deliberate changes so it
// can live inside a browser game instead of a Node CLI:
//   1. No Node I/O. The original blocked on stdin via readSync — you
//      can NEVER block a 60fps loop, so that's gone. `ask` routes to
//      an optional host binding instead.
//   2. `show` prints through an injected `print` callback (defaults to
//      console.log) so scripts stay debuggable without owning stdout.
//   3. Native functions. Alongside user-defined spells, a callable may
//      be a { __native } JS function — this is the seam that lets Baby
//      scripts call into the engine (say, recall, remember, ...).
// The language itself is unchanged.
// ─────────────────────────────────────────────────────────────

import type { Node, Program, Stmt } from './parser';

// A user-defined function ("spell").
export interface Spell {
  __spell: true;
  name: string;
  params: string[];
  body: Stmt[];
  closure: Environment;
}

// A host (engine) function exposed to Baby. Args are already evaluated.
export interface NativeFn {
  __native: true;
  name: string;
  fn: (...args: Value[]) => Value;
}

export type Value = number | string | boolean | null | Spell | NativeFn;

// A scope: name -> value, with a link to its parent. Global code shares
// one Environment; each spell call gets a fresh child.
export class Environment {
  vars = new Map<string, Value>();
  constructor(public parent: Environment | null = null) {}

  get(name: string): Value {
    let env: Environment | null = this;
    while (env) {
      if (env.vars.has(name)) return env.vars.get(name)!;
      env = env.parent;
    }
    throw new Error(`Unknown name '${name}'`);
  }

  // `make` uses this: update the variable wherever it already lives,
  // otherwise create it here.
  assign(name: string, value: Value): void {
    let env: Environment | null = this;
    while (env) {
      if (env.vars.has(name)) { env.vars.set(name, value); return; }
      env = env.parent;
    }
    this.vars.set(name, value);
  }

  define(name: string, value: Value): void {
    this.vars.set(name, value);
  }
}

// `give` unwinds back to the calling spell by throwing this.
class ReturnSignal {
  constructor(public value: Value) {}
}

// Only `no` / nothing are false. Everything else is true.
const truthy = (v: Value): boolean => v !== false && v !== null && v !== undefined;

export function stringify(v: Value): string {
  if (v === true) return 'yes';
  if (v === false) return 'no';
  if (v === null || v === undefined) return 'nothing';
  if (v && (v as Spell).__spell) return `<spell ${(v as Spell).name}>`;
  if (v && (v as NativeFn).__native) return `<native ${(v as NativeFn).name}>`;
  return String(v);
}

export interface InterpretOptions {
  /** Environment to run against (pre-seeded with native fns by the runtime). */
  globals: Environment;
  /** Where `show` sends its output. Defaults to console.log. */
  print?: (line: string) => void;
  /** Optional handler for `ask` (unused in normal engine flow). */
  ask?: () => string;
}

/** Run a whole program's statements against the given environment. */
export function interpret(program: Program, opts: InterpretOptions): void {
  const print = opts.print ?? ((line: string) => console.log(line));
  const ask = opts.ask ?? (() => { throw new Error("'ask' is not available here"); });
  for (const stmt of program.body) execStmt(stmt, opts.globals, print, ask);
}

/** Invoke a defined spell with already-evaluated args, honouring `give`.
 *  Used by the runtime to fire engine hooks. */
export function callSpell(spell: Spell, args: Value[], opts: InterpretOptions): Value {
  const print = opts.print ?? ((line: string) => console.log(line));
  const ask = opts.ask ?? (() => { throw new Error("'ask' is not available here"); });
  const local = new Environment(spell.closure);
  spell.params.forEach((p, idx) => local.define(p, args[idx] ?? null));
  try {
    execBlock(spell.body, local, print, ask);
  } catch (e) {
    if (e instanceof ReturnSignal) return e.value;
    throw e;
  }
  return null;
}

type Print = (line: string) => void;
type Ask = () => string;

function execBlock(stmts: Stmt[], env: Environment, print: Print, ask: Ask): void {
  for (const stmt of stmts) execStmt(stmt, env, print, ask);
}

function execStmt(node: Stmt, env: Environment, print: Print, ask: Ask): void {
  switch (node.type) {
    case 'Make':
      env.assign(node.name, evalNode(node.value, env, print, ask));
      return;

    case 'Show':
      print(stringify(evalNode(node.value, env, print, ask)));
      return;

    case 'When':
      if (truthy(evalNode(node.cond, env, print, ask))) execBlock(node.then, env, print, ask);
      else if (node.otherwise) execBlock(node.otherwise, env, print, ask);
      return;

    case 'While':
      while (truthy(evalNode(node.cond, env, print, ask))) execBlock(node.body, env, print, ask);
      return;

    case 'Spell':
      env.define(node.name, {
        __spell: true,
        name: node.name,
        params: node.params,
        body: node.body,
        closure: env, // remember where it was defined (closures!)
      });
      return;

    case 'Give':
      throw new ReturnSignal(evalNode(node.value, env, print, ask));

    case 'ExprStmt':
      evalNode(node.expr, env, print, ask);
      return;
  }
}

function evalNode(node: Node, env: Environment, print: Print, ask: Ask): Value {
  switch (node.type) {
    case 'Number': return node.value;
    case 'Str': return node.value;
    case 'Bool': return node.value;
    case 'Ask': return ask();
    case 'Var': return env.get(node.name);

    case 'Unary': {
      const v = evalNode(node.operand, env, print, ask);
      if (node.op === 'not') return !truthy(v);
      if (node.op === '-') return -(v as number);
      throw new Error(`Unknown unary operator '${node.op}'`);
    }

    case 'Logical': {
      const left = evalNode(node.left, env, print, ask);
      if (node.op === 'or') return truthy(left) ? left : evalNode(node.right, env, print, ask);
      // and
      return truthy(left) ? evalNode(node.right, env, print, ask) : left;
    }

    case 'Binary':
      return applyBinary(
        node.op,
        evalNode(node.left, env, print, ask),
        evalNode(node.right, env, print, ask),
      );

    case 'Call': {
      const callee = evalNode(node.callee, env, print, ask);
      const args = node.args.map((a) => evalNode(a, env, print, ask));

      // (3) Native/host function — the engine seam.
      if (callee && (callee as NativeFn).__native) {
        return (callee as NativeFn).fn(...args);
      }

      // User-defined spell.
      if (callee && (callee as Spell).__spell) {
        const spell = callee as Spell;
        if (args.length !== spell.params.length) {
          throw new Error(
            `Spell '${spell.name}' wants ${spell.params.length} argument(s), got ${args.length}`,
          );
        }
        const local = new Environment(spell.closure);
        spell.params.forEach((p, idx) => local.define(p, args[idx]));
        try {
          execBlock(spell.body, local, print, ask);
        } catch (e) {
          if (e instanceof ReturnSignal) return e.value;
          throw e;
        }
        return null; // a spell with no `give` returns nothing
      }

      throw new Error('You can only call a spell');
    }
  }
}

function applyBinary(op: string, l: Value, r: Value): Value {
  switch (op) {
    case '+':
      // "+" glues strings together if either side is text
      if (typeof l === 'string' || typeof r === 'string') return stringify(l) + stringify(r);
      return (l as number) + (r as number);
    case '-': return (l as number) - (r as number);
    case '*': return (l as number) * (r as number);
    case '/': return (l as number) / (r as number);
    case '%': return (l as number) % (r as number);
    case '<': return (l as number) < (r as number);
    case '>': return (l as number) > (r as number);
    case '<=': return (l as number) <= (r as number);
    case '>=': return (l as number) >= (r as number);
    case '==': return l === r;
    case '!=': return l !== r;
    default: throw new Error(`Unknown operator '${op}'`);
  }
}
