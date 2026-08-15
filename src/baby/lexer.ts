// ─────────────────────────────────────────────────────────────
// BABY · LEXER  (stage 1 of 3)   — ported from baby-lang, typed.
// Turns raw source text into a flat list of tokens.
//   make x be 5   ->   [make] [IDENT x] [be] [NUMBER 5]
// Knows nothing about grammar — only words, numbers, strings, symbols.
// The design is unchanged from the original language; only TS types added.
// ─────────────────────────────────────────────────────────────

export interface Token {
  type: string;
  value: string | number | null;
  line: number;
}

// Reserved words. Everything else word-like becomes an IDENT.
const KEYWORDS = new Set([
  'make', 'be', 'show',
  'when', 'otherwise', 'while',
  'spell', 'give',
  'yes', 'no',
  'and', 'or', 'not',
  'ask',
]);

const isDigit = (c: string) => c >= '0' && c <= '9';
const isAlpha = (c: string) => /[A-Za-z_]/.test(c);
const isAlphaNum = (c: string) => /[A-Za-z0-9_]/.test(c);

export function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;

  while (i < src.length) {
    const c = src[i];

    // whitespace ---------------------------------------------------
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }

    // comment:  ~ everything to end of line ------------------------
    if (c === '~') { while (i < src.length && src[i] !== '\n') i++; continue; }

    // numbers:  42   3.14 -----------------------------------------
    if (isDigit(c)) {
      const start = i;
      while (i < src.length && isDigit(src[i])) i++;
      if (src[i] === '.' && isDigit(src[i + 1])) {
        i++;
        while (i < src.length && isDigit(src[i])) i++;
      }
      tokens.push({ type: 'NUMBER', value: Number(src.slice(start, i)), line });
      continue;
    }

    // strings:  "hello" -------------------------------------------
    if (c === '"') {
      i++; // skip opening quote
      let str = '';
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\' && src[i + 1] === 'n') { str += '\n'; i += 2; continue; }
        if (src[i] === '\\' && src[i + 1] === '"') { str += '"'; i += 2; continue; }
        str += src[i];
        i++;
      }
      if (src[i] !== '"') throw new Error(`Unclosed string on line ${line}`);
      i++; // skip closing quote
      tokens.push({ type: 'STRING', value: str, line });
      continue;
    }

    // identifiers & keywords --------------------------------------
    if (isAlpha(c)) {
      const start = i;
      while (i < src.length && isAlphaNum(src[i])) i++;
      const word = src.slice(start, i);
      if (KEYWORDS.has(word)) tokens.push({ type: word, value: word, line });
      else tokens.push({ type: 'IDENT', value: word, line });
      continue;
    }

    // two-character operators:  <=  >=  ==  != --------------------
    const two = src.slice(i, i + 2);
    if (['<=', '>=', '==', '!='].includes(two)) {
      tokens.push({ type: two, value: two, line });
      i += 2;
      continue;
    }

    // single-character symbols ------------------------------------
    if ('()+-*/%,{}<>'.includes(c)) {
      tokens.push({ type: c, value: c, line });
      i++;
      continue;
    }

    throw new Error(`Unexpected character '${c}' on line ${line}`);
  }

  tokens.push({ type: 'EOF', value: null, line });
  return tokens;
}
