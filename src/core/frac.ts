/** Exact fractions and number formatting used by generators and widgets. */

export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a || 1;
}
export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export class Frac {
  readonly n: number;
  readonly d: number;
  constructor(n: number, d = 1, simplify = true) {
    if (d === 0) throw new Error('zero denominator');
    if (d < 0) {
      n = -n;
      d = -d;
    }
    if (simplify) {
      const g = gcd(n, d);
      n /= g;
      d /= g;
    }
    this.n = n;
    this.d = d;
  }
  static of(x: number | Frac): Frac {
    return x instanceof Frac ? x : new Frac(x, 1);
  }
  add(o: Frac | number): Frac {
    const b = Frac.of(o);
    return new Frac(this.n * b.d + b.n * this.d, this.d * b.d);
  }
  sub(o: Frac | number): Frac {
    const b = Frac.of(o);
    return new Frac(this.n * b.d - b.n * this.d, this.d * b.d);
  }
  mul(o: Frac | number): Frac {
    const b = Frac.of(o);
    return new Frac(this.n * b.n, this.d * b.d);
  }
  div(o: Frac | number): Frac {
    const b = Frac.of(o);
    return new Frac(this.n * b.d, this.d * b.n);
  }
  get val(): number {
    return this.n / this.d;
  }
  eq(o: Frac | number): boolean {
    const b = Frac.of(o);
    return this.n * b.d === b.n * this.d;
  }
  /** "3/4" */
  str(): string {
    return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`;
  }
  /** TeX, e.g. \frac{3}{4} (no $ delimiters). */
  tex(): string {
    if (this.d === 1) return `${this.n}`;
    const s = this.n < 0 ? '-' : '';
    return `${s}\\frac{${Math.abs(this.n)}}{${this.d}}`;
  }
  /** Mixed-number TeX, e.g. 1\frac{1}{2}. */
  mixedTex(): string {
    const a = Math.abs(this.n);
    if (this.d === 1 || a < this.d) return this.tex();
    const w = Math.floor(a / this.d);
    const r = a % this.d;
    const s = this.n < 0 ? '-' : '';
    return r === 0 ? `${s}${w}` : `${s}${w}\\tfrac{${r}}{${this.d}}`;
  }
}

/** Format a number for display: thousands separators, trimmed decimals. */
export function fmt(x: number, maxDp = 4): string {
  if (!isFinite(x)) return String(x);
  const r = Math.round(x * 10 ** maxDp) / 10 ** maxDp;
  const neg = r < 0;
  const [i, f] = Math.abs(r).toString().split('.');
  const s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + s + (f ? '.' + f : '');
}

/** Plain format without separators (for TeX). */
export function num(x: number, maxDp = 4): string {
  const r = Math.round(x * 10 ** maxDp) / 10 ** maxDp;
  return Object.is(r, -0) ? '0' : String(r);
}

/** Round to n decimal places. */
export function round(x: number, dp = 2): number {
  const p = 10 ** dp;
  return Math.round(x * p) / p;
}

/** Signed term for building expressions: (3,'x') -> "+ 3x", (-1,'x') -> "- x". */
export function term(c: number, v = '', first = false): string {
  if (c === 0) return '';
  const abs = Math.abs(c);
  const coef = v && abs === 1 ? '' : num(abs);
  if (first) return (c < 0 ? '-' : '') + coef + v;
  return (c < 0 ? ' - ' : ' + ') + coef + v;
}

/** Build a polynomial-like expression from [coef, var] pairs, skipping zeros. */
export function expr(...parts: [number, string][]): string {
  let out = '';
  for (const [c, v] of parts) {
    if (c === 0) continue;
    out += term(c, v, out === '');
  }
  return out || '0';
}

/**
 * Parse a learner's typed answer: integers, decimals, fractions "3/4",
 * mixed numbers "1 1/2", negatives, percents "25%", commas "1,200",
 * unicode minus, and pi as "pi"/"π" multiples.
 */
export function parseAnswer(raw: string): number | null {
  let s = raw.trim().toLowerCase().replace(/−/g, '-').replace(/,/g, '').replace(/\s+/g, ' ');
  if (!s) return null;
  let pct = false;
  if (s.endsWith('%')) {
    pct = true;
    s = s.slice(0, -1).trim();
  }
  let mult = 1;
  const piM = s.match(/^(.*?)\s*(pi|π)$/);
  if (piM) {
    mult = Math.PI;
    s = piM[1].trim();
    if (s === '' || s === '+') s = '1';
    if (s === '-') s = '-1';
  }
  let v: number | null = null;
  const mixed = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/);
  const frac = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
  if (mixed) {
    const w = +mixed[2];
    const n = +mixed[3];
    const d = +mixed[4];
    if (d === 0) return null;
    v = (w + n / d) * (mixed[1] ? -1 : 1);
  } else if (frac) {
    const d = parseFloat(frac[2]);
    if (d === 0) return null;
    v = parseFloat(frac[1]) / d;
  } else if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(s)) {
    v = parseFloat(s);
  }
  if (v === null || !isFinite(v)) return null;
  v *= mult;
  return pct ? v / 100 : v;
}
