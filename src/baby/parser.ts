// ─────────────────────────────────────────────────────────────
// BABY · PARSER  (stage 2 of 3)  — ported from baby-lang, typed.
// Turns the flat token list into an AST that captures structure.
// Recursive descent: one function per grammar rule; precedence is
// encoded by which function calls which.
// ─────────────────────────────────────────────────────────────

import type { Token } from './lexer';

// ---- AST node types -------------------------------------------
export type Node =
  | { type: 'Number'; value: number }
  | { type: 'Str'; value: string }
  | { type: 'Bool'; value: boolean }
  | { type: 'Ask' }
  | { type: 'Var'; name: string }
  | { type: 'Unary'; op: string; operand: Node }
  | { type: 'Logical'; op: 'and' | 'or'; left: Node; right: Node }
  | { type: 'Binary'; op: string; left: Node; right: Node }
  | { type: 'Call'; callee: Node; args: Node[] };

export type Stmt =
  | { type: 'Make'; name: string; value: Node }
  | { type: 'Show'; value: Node }
  | { type: 'When'; cond: Node; then: Stmt[]; otherwise: Stmt[] | null }
  | { type: 'While'; cond: Node; body: Stmt[] }
  | { type: 'Spell'; name: string; params: string[]; body: Stmt[] }
  | { type: 'Give'; value: Node }
  | { type: 'ExprStmt'; expr: Node };

export interface Program {
  type: 'Program';
  body: Stmt[];
}

export function parse(tokens: Token[]): Program {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const check = (t: string) => peek().type === t;
  const match = (t: string) => (check(t) ? (pos++, true) : false);
  const expect = (t: string, what?: string) => {
    if (!check(t)) {
      throw new Error(
        `Parse error on line ${peek().line}: expected ${what || t}, got '${peek().value}'`,
      );
    }
    return next();
  };

  // ---- top level ----------------------------------------------
  function parseProgram(): Program {
    const body: Stmt[] = [];
    while (!check('EOF')) body.push(parseStatement());
    return { type: 'Program', body };
  }

  function parseBlock(): Stmt[] {
    expect('{');
    const stmts: Stmt[] = [];
    while (!check('}') && !check('EOF')) stmts.push(parseStatement());
    expect('}');
    return stmts;
  }

  // ---- statements ---------------------------------------------
  function parseStatement(): Stmt {
    if (match('make')) {
      const name = expect('IDENT', 'a name').value as string;
      expect('be', "'be'");
      return { type: 'Make', name, value: parseExpression() };
    }

    if (match('show')) {
      return { type: 'Show', value: parseExpression() };
    }

    if (match('when')) {
      const cond = parseExpression();
      const then = parseBlock();
      let otherwise: Stmt[] | null = null;
      if (match('otherwise')) {
        // allow "otherwise when ..." chaining
        otherwise = check('when') ? [parseStatement()] : parseBlock();
      }
      return { type: 'When', cond, then, otherwise };
    }

    if (match('while')) {
      const cond = parseExpression();
      return { type: 'While', cond, body: parseBlock() };
    }

    if (match('spell')) {
      const name = expect('IDENT', 'a spell name').value as string;
      expect('(');
      const params: string[] = [];
      if (!check(')')) {
        do { params.push(expect('IDENT', 'a parameter').value as string); } while (match(','));
      }
      expect(')');
      return { type: 'Spell', name, params, body: parseBlock() };
    }

    if (match('give')) {
      return { type: 'Give', value: parseExpression() };
    }

    // anything else is a bare expression (e.g. a function call)
    return { type: 'ExprStmt', expr: parseExpression() };
  }

  // ---- expressions (lowest precedence first) ------------------
  const parseExpression = (): Node => parseOr();

  function parseOr(): Node {
    let left = parseAnd();
    while (check('or')) { next(); left = { type: 'Logical', op: 'or', left, right: parseAnd() }; }
    return left;
  }
  function parseAnd(): Node {
    let left = parseEquality();
    while (check('and')) { next(); left = { type: 'Logical', op: 'and', left, right: parseEquality() }; }
    return left;
  }
  function parseEquality(): Node {
    let left = parseComparison();
    while (check('==') || check('!=')) {
      const op = next().type;
      left = { type: 'Binary', op, left, right: parseComparison() };
    }
    return left;
  }
  function parseComparison(): Node {
    let left = parseTerm();
    while (check('<') || check('>') || check('<=') || check('>=')) {
      const op = next().type;
      left = { type: 'Binary', op, left, right: parseTerm() };
    }
    return left;
  }
  function parseTerm(): Node {
    let left = parseFactor();
    while (check('+') || check('-')) {
      const op = next().type;
      left = { type: 'Binary', op, left, right: parseFactor() };
    }
    return left;
  }
  function parseFactor(): Node {
    let left = parseUnary();
    while (check('*') || check('/') || check('%')) {
      const op = next().type;
      left = { type: 'Binary', op, left, right: parseUnary() };
    }
    return left;
  }
  function parseUnary(): Node {
    if (check('not') || check('-')) {
      const op = next().type;
      return { type: 'Unary', op, operand: parseUnary() };
    }
    return parseCall();
  }
  function parseCall(): Node {
    let expr = parsePrimary();
    while (check('(')) {
      next();
      const args: Node[] = [];
      if (!check(')')) {
        do { args.push(parseExpression()); } while (match(','));
      }
      expect(')');
      expr = { type: 'Call', callee: expr, args };
    }
    return expr;
  }
  function parsePrimary(): Node {
    if (check('NUMBER')) return { type: 'Number', value: next().value as number };
    if (check('STRING')) return { type: 'Str', value: next().value as string };
    if (check('yes')) { next(); return { type: 'Bool', value: true }; }
    if (check('no')) { next(); return { type: 'Bool', value: false }; }
    if (check('ask')) { next(); return { type: 'Ask' }; }
    if (check('IDENT')) return { type: 'Var', name: next().value as string };
    if (match('(')) { const e = parseExpression(); expect(')'); return e; }
    throw new Error(`Parse error on line ${peek().line}: unexpected '${peek().value}'`);
  }

  return parseProgram();
}
