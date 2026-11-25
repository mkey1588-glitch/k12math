/**
 * A small parser and evaluator for typed algebra and calculus answers (no
 * math library). Grading is by equivalence: two expressions are equal when
 * they agree at many random points, skipping points where the reference
 * answer is undefined, so "2x+3", "3+2*x" and "x+x+3" all match.
 * Optional form checks ask for an expanded polynomial ("multiply out"), a
 * factored product ("factor completely") or a single logarithm.
 * Pure (no DOM), so QA and unit tests run it in Node.
 *
 * Syntax: numbers (2, 0.5, .5), the problem's letters (x, y, n, t…), + - * /
 * (also × · ÷ − and implicit multiplication: 2x, 3(x+1), (x+1)(x-1), xy),
 * ^ (also ** and ², ³), brackets ( ) [ ], |x|, pi or π, e, and the functions
 * sqrt or √, sin, cos, tan, ln, log (base 10), exp and abs. A function name
 * without brackets takes the product that follows it: sin 2x = sin(2x).
 * Implicit and explicit products share one precedence, read left to right,
 * so 1/2x = ½·x; the live preview shows learners how their entry was read.
 */

import type { ExprForm } from '../data/types';

export type { ExprForm };
export type FnName = 'sin' | 'cos' | 'tan' | 'sqrt' | 'ln' | 'log' | 'exp' | 'abs';
export type BinOp = 'add' | 'sub' | 'mul' | 'div' | 'pow';

export type Node =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'const'; name: 'pi' | 'e' }
  | { t: 'neg'; a: Node }
  | { t: BinOp; a: Node; b: Node; implicit?: boolean }
  | { t: 'fn'; name: FnName; a: Node };

export class ParseError extends Error {}

const FNS: FnName[] = ['sqrt', 'sin', 'cos', 'tan', 'exp', 'abs', 'log', 'ln'];
/** Multi-letter names, longest first, matched greedily inside a run of letters. */
const NAMES = ['sqrt', 'sin', 'cos', 'tan', 'exp', 'abs', 'log', 'pi', 'ln'];

type Tok =
  | { k: 'num'; v: number }
  | { k: 'id'; name: string }
  | { k: 'fn'; name: FnName }
  | { k: 'op'; v: '+' | '-' | '*' | '/' | '^' }
  | { k: '(' }
  | { k: ')' }
  | { k: '|' };

const SUPERSCRIPT: Record<string, string> = { '²': '2', '³': '3', '⁴': '4' };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  const s = src.replace(/\*\*/g, '^');
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const numM = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (numM) {
      out.push({ k: 'num', v: parseFloat(numM[1]) });
      i += numM[1].length;
      continue;
    }
    const idM = /^[a-zA-Z]+/.exec(s.slice(i));
    if (idM) {
      // Split a run of letters into known names and single letters: "xsin" → x, sin; "pix" → pi, x.
      const run = idM[0];
      let j = 0;
      while (j < run.length) {
        const name = NAMES.find((n) => run.startsWith(n, j));
        if (name) {
          if ((FNS as string[]).includes(name)) out.push({ k: 'fn', name: name as FnName });
          else out.push({ k: 'id', name });
          j += name.length;
        } else {
          out.push({ k: 'id', name: run[j] });
          j++;
        }
      }
      i += run.length;
      continue;
    }
    i++;
    if (ch === 'π') out.push({ k: 'id', name: 'pi' });
    else if (ch === '√') out.push({ k: 'fn', name: 'sqrt' });
    else if (ch === '+') out.push({ k: 'op', v: '+' });
    else if ('-−–'.includes(ch)) out.push({ k: 'op', v: '-' });
    else if ('*×·⋅'.includes(ch)) out.push({ k: 'op', v: '*' });
    else if ('/÷'.includes(ch)) out.push({ k: 'op', v: '/' });
    else if (ch === '^') out.push({ k: 'op', v: '^' });
    else if ('([{'.includes(ch)) out.push({ k: '(' });
    else if (')]}'.includes(ch)) out.push({ k: ')' });
    else if (ch === '|') out.push({ k: '|' });
    else if (SUPERSCRIPT[ch]) out.push({ k: 'op', v: '^' }, { k: 'num', v: +SUPERSCRIPT[ch] });
    else throw new ParseError(`I don't know the symbol “${ch}”.`);
  }
  return out;
}

const opName = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow' } as const;

class Parser {
  private i = 0;
  /** Depth of open |…| bars: inside one, a bar closes it instead of opening a new one. */
  private bars = 0;
  constructor(private toks: Tok[]) {}
  private peek(): Tok | undefined {
    return this.toks[this.i];
  }
  private isOp(v: string) {
    const t = this.peek();
    return t?.k === 'op' && t.v === v;
  }
  parse(): Node {
    if (!this.toks.length) throw new ParseError('Type your answer first.');
    const n = this.sum();
    const t = this.peek();
    if (t) {
      if (t.k === ')') throw new ParseError('There is an extra closing bracket.');
      if (t.k === '|') throw new ParseError('An absolute-value bar | is not matched.');
      throw new ParseError('Part of the answer could not be read.');
    }
    return n;
  }
  private sum(): Node {
    let a = this.product();
    for (;;) {
      const t = this.peek();
      if (t?.k === 'op' && (t.v === '+' || t.v === '-')) {
        this.i++;
        this.needOperand(t.v);
        a = { t: opName[t.v], a, b: this.product() };
      } else return a;
    }
  }
  /** Is the next token the start of a factor (for implicit multiplication)? */
  private startsFactor(): boolean {
    const t = this.peek();
    if (!t) return false;
    if (t.k === '|') return this.bars === 0;
    return t.k === 'num' || t.k === 'id' || t.k === 'fn' || t.k === '(';
  }
  private product(): Node {
    let a = this.unary();
    for (;;) {
      const t = this.peek();
      if (t?.k === 'op' && (t.v === '*' || t.v === '/')) {
        this.i++;
        this.needOperand(t.v === '*' ? '×' : '÷');
        a = { t: opName[t.v], a, b: this.unary() };
      } else if (this.startsFactor()) {
        a = { t: 'mul', a, b: this.power(), implicit: true };
      } else return a;
    }
  }
  private needOperand(op: string) {
    const t = this.peek();
    if (!t || t.k === ')' || (t.k === '|' && this.bars > 0) || (t.k === 'op' && t.v !== '-' && t.v !== '+')) throw new ParseError(`Something is missing after “${op}”.`);
  }
  private unary(): Node {
    const t = this.peek();
    if (t?.k === 'op' && (t.v === '-' || t.v === '+')) {
      this.i++;
      this.needOperand(t.v === '-' ? '−' : '+');
      const a = this.unary();
      return t.v === '-' ? { t: 'neg', a } : a;
    }
    return this.power();
  }
  private power(): Node {
    const base = this.primary();
    if (this.isOp('^')) {
      this.i++;
      this.needOperand('^');
      // Right-associative, and the exponent may carry a sign: 2^-x, x^2^3 = x^(2^3).
      return { t: 'pow', a: base, b: this.unary() };
    }
    return base;
  }
  private primary(): Node {
    const t = this.peek();
    if (!t) throw new ParseError('The answer ends too soon.');
    this.i++;
    switch (t.k) {
      case 'num':
        return { t: 'num', v: t.v };
      case 'id':
        if (t.name === 'pi') return { t: 'const', name: 'pi' };
        if (t.name === 'e') return { t: 'const', name: 'e' };
        return { t: 'var', name: t.name };
      case '(': {
        if (this.peek()?.k === ')') throw new ParseError('The brackets are empty.');
        const saved = this.bars;
        this.bars = 0;
        const n = this.sum();
        this.bars = saved;
        if (this.peek()?.k !== ')') throw new ParseError('A bracket is not closed.');
        this.i++;
        return n;
      }
      case '|': {
        this.bars++;
        const n = this.sum();
        this.bars--;
        if (this.peek()?.k !== '|') throw new ParseError('An absolute-value bar | is not closed.');
        this.i++;
        return { t: 'fn', name: 'abs', a: n };
      }
      case 'fn':
        return this.call(t.name);
      case ')':
        throw new ParseError('There is a closing bracket with nothing before it.');
      case 'op':
        throw new ParseError(`Something is missing before “${t.v === '*' ? '×' : t.v === '/' ? '÷' : t.v}”.`);
    }
  }
  private call(name: FnName): Node {
    const label = name === 'sqrt' ? '√' : name;
    // sin^2 x means (sin x)^2.
    let exp: Node | null = null;
    if (this.isOp('^') && name !== 'sqrt') {
      this.i++;
      exp = this.primary();
    }
    let arg: Node;
    const t = this.peek();
    if (!t || t.k === ')' || t.k === 'op' || (t.k === '|' && this.bars > 0)) throw new ParseError(`Put something after ${label}.`);
    if (t.k === '(') arg = this.primary();
    else if (name === 'sqrt') arg = this.power();
    else {
      // sin 2x = sin(2x); stop at the next function: sin x cos x = sin(x)·cos(x).
      arg = this.power();
      while (this.startsFactor() && this.peek()?.k !== 'fn') arg = { t: 'mul', a: arg, b: this.power(), implicit: true };
    }
    const call: Node = { t: 'fn', name, a: arg };
    return exp ? { t: 'pow', a: call, b: exp } : call;
  }
}

/** Parse a typed expression. Throws `ParseError` with a learner-friendly message. */
export function parseExpr(src: string): Node {
  return new Parser(tokenize(src)).parse();
}

/** Parse, or return the error message. */
export function tryParse(src: string): { node: Node } | { error: string } {
  try {
    return { node: parseExpr(src) };
  } catch (e) {
    if (e instanceof ParseError) return { error: e.message };
    throw e;
  }
}

/** The letters an expression uses. */
export function varsOf(n: Node, out = new Set<string>()): Set<string> {
  if (n.t === 'var') out.add(n.name);
  else if (n.t === 'neg' || n.t === 'fn') varsOf(n.a, out);
  else if (n.t !== 'num' && n.t !== 'const') {
    varsOf(n.a, out);
    varsOf(n.b, out);
  }
  return out;
}

/** Function names an expression calls. */
export function callsOf(n: Node, out: FnName[] = []): FnName[] {
  if (n.t === 'fn') {
    out.push(n.name);
    callsOf(n.a, out);
  } else if (n.t === 'neg') callsOf(n.a, out);
  else if (n.t !== 'num' && n.t !== 'const' && n.t !== 'var') {
    callsOf(n.a, out);
    callsOf(n.b, out);
  }
  return out;
}

/* ------------------------------ evaluation ------------------------------ */

export function evaluate(n: Node, env: Record<string, number>): number {
  switch (n.t) {
    case 'num':
      return n.v;
    case 'var':
      return env[n.name] ?? NaN;
    case 'const':
      return n.name === 'pi' ? Math.PI : Math.E;
    case 'neg':
      return -evaluate(n.a, env);
    case 'add':
      return evaluate(n.a, env) + evaluate(n.b, env);
    case 'sub':
      return evaluate(n.a, env) - evaluate(n.b, env);
    case 'mul':
      return evaluate(n.a, env) * evaluate(n.b, env);
    case 'div': {
      const d = evaluate(n.b, env);
      return d === 0 ? NaN : evaluate(n.a, env) / d;
    }
    case 'pow':
      return Math.pow(evaluate(n.a, env), evaluate(n.b, env));
    case 'fn': {
      const x = evaluate(n.a, env);
      switch (n.name) {
        case 'sin':
          return Math.sin(x);
        case 'cos':
          return Math.cos(x);
        case 'tan':
          return Math.abs(Math.cos(x)) < 1e-12 ? NaN : Math.tan(x);
        case 'sqrt':
          return x < 0 ? NaN : Math.sqrt(x);
        case 'ln':
          return x <= 0 ? NaN : Math.log(x);
        case 'log':
          return x <= 0 ? NaN : Math.log10(x);
        case 'exp':
          return Math.exp(x);
        case 'abs':
          return Math.abs(x);
      }
    }
  }
}

/* ------------------------------ equivalence ------------------------------ */

export interface EquivOpts {
  /** Letters the expressions may use. */
  vars: string[];
  /** Sample range per letter; the default is [-4, 4]. */
  domain?: Record<string, [number, number]>;
  /** Answers may differ by a constant (antiderivatives, "+ C"). The letter C counts as 0. */
  plusC?: boolean;
}

/** A tiny seeded PRNG, so a check gives the same verdict every time. */
function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POINTS = 12;
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Random sample points where the reference expression is defined (finite and
 * not huge). Fewer than `POINTS` only when the reference is undefined almost
 * everywhere in the domain, which QA reports as a content bug.
 */
export function samplePoints(ref: Node, o: EquivOpts): Record<string, number>[] {
  const rnd = prng(0x5eed);
  const pts: Record<string, number>[] = [];
  for (let tries = 0; tries < 400 && pts.length < POINTS; tries++) {
    const env: Record<string, number> = {};
    for (const v of o.vars) {
      const [a, b] = o.domain?.[v] ?? [-4, 4];
      env[v] = a + rnd() * (b - a);
    }
    if (o.plusC) env.C = 0;
    const y = evaluate(ref, env);
    if (Number.isFinite(y) && Math.abs(y) < 1e12) pts.push(env);
  }
  return pts;
}

/**
 * Do two expressions agree wherever the reference `ref` is defined? With
 * `plusC`, they may differ by a constant. Points where the learner's
 * expression is undefined but the reference is not count as a mismatch.
 */
export function equivalent(given: Node, ref: Node, o: EquivOpts): boolean {
  const pts = samplePoints(ref, o);
  if (!pts.length) return false;
  let shift: number | null = null;
  for (const env of pts) {
    const a = evaluate(given, env);
    const b = evaluate(ref, env);
    if (!Number.isFinite(a)) return false;
    if (o.plusC) {
      const d = a - b;
      if (shift === null) shift = d;
      else if (!close(d + b, shift + b)) return false;
    } else if (!close(a, b)) return false;
  }
  return true;
}

/* ------------------------------ forms ------------------------------ */

/** A monomial c·x^a·y^b, or null when a term is not one. */
interface Mono {
  c: number;
  pow: Record<string, number>;
}

const isNum = (n: Node): boolean => n.t === 'num' || (n.t === 'neg' && isNum(n.a)) || (n.t === 'div' && isNum(n.a) && isNum(n.b));

const isSum = (n: Node) => n.t === 'add' || n.t === 'sub';

/**
 * Flatten a sum into signed terms. Sums read left to right, so a sum on the
 * right of + or −, or under a minus sign, was written in brackets: it stays
 * one term ("x − (y − 1)" and "−(x + 1)" are not expanded).
 */
function termsOf(n: Node, sign = 1, out: [number, Node][] = []): [number, Node][] {
  if (n.t === 'add' || n.t === 'sub') {
    termsOf(n.a, sign, out);
    const s = n.t === 'sub' ? -sign : sign;
    if (isSum(n.b)) out.push([s, n.b]);
    else termsOf(n.b, s, out);
  } else if (n.t === 'neg' && !isSum(n.a)) termsOf(n.a, -sign, out);
  else out.push([sign, n]);
  return out;
}

/** Flatten a product into factors, with divisors marked. */
function factorsOf(n: Node, out: { n: Node; div: boolean }[] = [], div = false): { n: Node; div: boolean }[] {
  if (n.t === 'mul') {
    factorsOf(n.a, out, div);
    factorsOf(n.b, out, div);
  } else if (n.t === 'div') {
    factorsOf(n.a, out, div);
    factorsOf(n.b, out, !div);
  } else out.push({ n, div });
  return out;
}

/**
 * A term in simplest monomial form: at most one number on top and one below
 * (3x/2 or (3/2)x, not 2·3x), each letter at most once with a whole-number
 * power (x², not x·x), and nothing else (no brackets around sums).
 */
function monomial(n: Node): Mono | null {
  let c = 1;
  let nums = 0;
  let dens = 0;
  const pow: Record<string, number> = {};
  for (const f of factorsOf(n)) {
    if (isNum(f.n)) {
      const v = evaluate(f.n, {});
      if (f.div) {
        if (++dens > 1 || v === 0) return null;
        c /= v;
      } else {
        if (++nums > 1) return null;
        c *= v;
      }
      continue;
    }
    if (f.div) return null;
    let name: string;
    let p = 1;
    if (f.n.t === 'var') name = f.n.name;
    else if (f.n.t === 'pow' && f.n.a.t === 'var' && f.n.b.t === 'num' && Number.isInteger(f.n.b.v) && f.n.b.v >= 1) {
      name = f.n.a.name;
      p = f.n.b.v;
    } else return null;
    if (pow[name]) return null;
    pow[name] = p;
  }
  return { c, pow };
}

const monoKey = (m: Mono) =>
  Object.keys(m.pow)
    .sort()
    .map((k) => `${k}^${m.pow[k]}`)
    .join('*');

/** Expanded polynomial terms, or null when the expression is not in expanded form. */
function expandedTerms(n: Node): Mono[] | null {
  const out: Mono[] = [];
  const keys = new Set<string>();
  for (const [s, t] of termsOf(n)) {
    const m = monomial(t);
    if (!m) return null;
    const k = monoKey(m);
    if (keys.has(k)) return null; // like terms not combined
    keys.add(k);
    out.push({ c: s * m.c, pow: m.pow });
  }
  return out;
}

const degreeOf = (ms: Mono[]) => Math.max(0, ...ms.map((m) => Object.values(m.pow).reduce((a, b) => a + b, 0)));

function gcdInt(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Is `n` written in the requested form? Returns null when it is, or a short
 * message for the learner when it is equal to the answer but not in form.
 *  expanded  a sum of monomials with like terms combined: no brackets, x² not x·x
 *  factored  a product of factors, each a number or an expanded polynomial of
 *            degree 1 at most whose whole-number coefficients share no factor
 *            ("factor completely": 2(x + 3)(x − 1), not (2x + 6)(x − 1))
 *  one-log   a single logarithm
 */
export function formProblem(n: Node, form: ExprForm): string | null {
  if (form === 'expanded') return expandedTerms(n) ? null : 'That is equal, but multiply out the brackets and combine like terms.';
  if (form === 'one-log') return callsOf(n).filter((f) => f === 'log' || f === 'ln').length === 1 ? null : 'That is equal, but write it as a single logarithm.';
  // factored
  let body = n;
  while (body.t === 'neg') body = body.a;
  const parts: Node[] = [];
  const push = (f: Node) => {
    // A sign in front of a factor does not change the factoring: −(x + 1)(x − 2).
    while (f.t === 'neg') f = f.a;
    if (f.t === 'pow' && f.b.t === 'num' && Number.isInteger(f.b.v) && f.b.v >= 2) for (let k = 0; k < f.b.v; k++) parts.push(f.a);
    else parts.push(f);
  };
  for (const f of factorsOf(body)) {
    if (f.div) {
      if (!isNum(f.n)) return 'That is equal, but write it as a product of factors.';
      continue;
    }
    push(f.n);
  }
  const polys = parts.filter((f) => !isNum(f));
  if (parts.length < 2 || !polys.length) return 'That is equal, but write it as a product of factors.';
  for (const f of polys) {
    const ms = expandedTerms(f);
    if (!ms) return 'That is equal, but factor each bracket as far as it goes.';
    if (degreeOf(ms) > 1) return 'That is equal, but it can be factored further.';
    const cs = ms.map((m) => m.c);
    if (cs.every((c) => Number.isInteger(c)) && cs.reduce((g, c) => gcdInt(g, c), 0) > 1) return 'That is equal, but a common factor is still inside a bracket. Factor completely.';
  }
  return null;
}

/* ------------------------------ TeX ------------------------------ */

const PREC: Record<string, number> = { add: 1, sub: 1, neg: 2, mul: 3, div: 3, pow: 5, fn: 6, num: 7, var: 7, const: 7 };

function numTex(v: number): string {
  const r = Math.round(v * 1e9) / 1e9;
  return String(Object.is(r, -0) ? 0 : r);
}

const FN_TEX: Record<FnName, string> = { sin: '\\sin', cos: '\\cos', tan: '\\tan', ln: '\\ln', log: '\\log', exp: 'e', sqrt: '\\sqrt', abs: '' };

/** TeX for an expression, keeping the learner's structure (used for the live preview and answers). */
export function toTex(n: Node): string {
  const wrap = (c: Node, min: number) => (PREC[c.t] < min ? `\\left(${toTex(c)}\\right)` : toTex(c));
  switch (n.t) {
    case 'num':
      return numTex(n.v);
    case 'var':
      return n.name;
    case 'const':
      return n.name === 'pi' ? '\\pi' : 'e';
    case 'neg':
      return `-${wrap(n.a, 3)}`;
    case 'add':
      return `${toTex(n.a)} + ${n.b.t === 'neg' ? `\\left(${toTex(n.b)}\\right)` : toTex(n.b)}`;
    case 'sub':
      return `${toTex(n.a)} - ${wrap(n.b, 2)}`;
    case 'mul': {
      const a = wrap(n.a, 3);
      const b = n.b.t === 'neg' ? `\\left(${toTex(n.b)}\\right)` : wrap(n.b, 3);
      // 2x, 3(x + 1), xy; a dot where juxtaposition would merge numbers (2·3, x·2).
      const juxt = !/^[\d.]/.test(b) && !(n.b.t === 'pow' && n.b.a.t === 'num');
      return juxt ? `${a}${/[a-zA-Z]$/.test(a) && /^[a-zA-Z]/.test(b) ? ' ' : ''}${b}` : `${a} \\cdot ${b}`;
    }
    case 'div':
      return `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`;
    case 'pow': {
      const base = n.a.t === 'fn' && n.a.name !== 'abs' && n.a.name !== 'sqrt' && n.a.name !== 'exp' ? `\\left(${toTex(n.a)}\\right)` : wrap(n.a, 6);
      return `${base}^{${toTex(n.b)}}`;
    }
    case 'fn':
      if (n.name === 'sqrt') return `\\sqrt{${toTex(n.a)}}`;
      if (n.name === 'abs') return `\\left|${toTex(n.a)}\\right|`;
      if (n.name === 'exp') return `e^{${toTex(n.a)}}`;
      return `${FN_TEX[n.name]}\\left(${toTex(n.a)}\\right)`;
  }
}

/** TeX for a typed expression string (throws on a parse error). */
export function texOf(src: string): string {
  return toTex(parseExpr(src));
}
