/**
 * Formatting helpers for hints and worked explanations in grades 6–12.
 * Everything returns TeX-ready text (no $ delimiters) or plain lines for steps().
 */
import { num as n2 } from '../../core/frac';

/** A number for TeX, in parentheses when negative: P(-3) = "(-3)". */
export const P = (v: number): string => (v < 0 ? `(${n2(v)})` : n2(v));

/** The factor that is zero at x = r: "(x - 3)", "(x + 3)", or "x" for r = 0. */
export const xm = (r: number, v = 'x'): string => (r === 0 ? v : `(${v} ${r > 0 ? '-' : '+'} ${Math.abs(r)})`);

/** The same factor without parentheses: "x - 3", "x + 3" or "x". */
export const xmi = (r: number, v = 'x'): string => (r === 0 ? v : `${v} ${r > 0 ? '-' : '+'} ${Math.abs(r)}`);

/** A constant written after another term: " + 3", " - 3", or "" for 0. */
export const plus = (c: number): string => (c === 0 ? '' : c > 0 ? ` + ${n2(c)}` : ` - ${n2(-c)}`);

/** A coefficient in front of a variable: 1 → "", -1 → "-", else the number. */
export const coef = (c: number): string => (c === 1 ? '' : c === -1 ? '-' : n2(c));

/** "Add" or "Subtract", the move that removes a constant term c from one side. */
export const undo = (c: number): string => (c > 0 ? 'Subtract' : 'Add');

/** Positive divisors of n, ascending. */
export function divisors(n: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
}

/** Prime factors with repeats: 12 → [2, 2, 3]. */
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = Math.abs(n);
  for (let p = 2; p * p <= m; p++) while (m % p === 0) {
    out.push(p);
    m /= p;
  }
  if (m > 1) out.push(m);
  return out;
}

/** Smallest prime factor of n (n itself when n is prime). */
export const smallestPrime = (n: number): number => primeFactors(n)[0] ?? n;

/** TeX decimal for n/d (0 < n, 0 < d) with a bar over the repeating block: 1/6 → "0.1\overline{6}". */
export function decimalTex(n: number, d: number): string {
  const whole = Math.floor(n / d);
  let rem = n % d;
  const digits: number[] = [];
  const seen = new Map<number, number>();
  while (rem !== 0 && !seen.has(rem) && digits.length < 40) {
    seen.set(rem, digits.length);
    rem *= 10;
    digits.push(Math.floor(rem / d));
    rem %= d;
  }
  if (rem === 0) return digits.length ? `${whole}.${digits.join('')}` : `${whole}`;
  const at = seen.get(rem) ?? 0;
  return `${whole}.${digits.slice(0, at).join('')}\\overline{${digits.slice(at).join('')}}`;
}

/**
 * Steps that solve A·v + B = C for v (A ≠ 0): undo the constant, then the
 * coefficient. Returns plain lines for steps(); the caller adds a check.
 */
export function solveSteps(A: number, B: number, C: number, v = 'x'): string[] {
  const out: string[] = [];
  if (B !== 0) out.push(`${undo(B)} ${Math.abs(B)} on both sides: $${coef(A)}${v} = ${n2(C - B)}$.`);
  if (A !== 1) out.push(`Divide both sides by $${n2(A)}$: $${v} = ${n2((C - B) / A)}$.`);
  if (!out.length) out.push(`The equation already says $${v} = ${n2(C)}$.`);
  return out;
}
