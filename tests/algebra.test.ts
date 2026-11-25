/** The expression parser, evaluator, equivalence check and form checks behind typed algebra and calculus answers. */
import { describe, expect, it } from 'vitest';
import { equivalent, evaluate, formProblem, parseExpr, samplePoints, texOf, toTex, tryParse, varsOf, callsOf } from '../src/core/algebra';

const val = (s: string, env: Record<string, number> = {}) => evaluate(parseExpr(s), env);
const eq = (a: string, b: string, vars = ['x'], o: { plusC?: boolean; domain?: Record<string, [number, number]> } = {}) => equivalent(parseExpr(a), parseExpr(b), { vars, ...o });
const err = (s: string) => {
  const r = tryParse(s);
  return 'error' in r ? r.error : null;
};

describe('parser: precedence and syntax', () => {
  it('follows the order of operations', () => {
    expect(val('2+3*4')).toBe(14);
    expect(val('(2+3)*4')).toBe(20);
    expect(val('2^3^2')).toBe(512); // right-associative
    expect(val('-2^2')).toBe(-4); // the power binds tighter than the sign
    expect(val('2^-1')).toBe(0.5);
    expect(val('10-4-3')).toBe(3);
    expect(val('12/3/2')).toBe(2);
  });

  it('reads implicit multiplication left to right, like written products', () => {
    expect(val('2x', { x: 5 })).toBe(10);
    expect(val('3(x+1)', { x: 2 })).toBe(9);
    expect(val('(x+1)(x-1)', { x: 3 })).toBe(8);
    expect(val('xy', { x: 2, y: 7 })).toBe(14);
    expect(val('1/2x', { x: 6 })).toBe(3); // ½·x, shown in the live preview
    expect(val('2x^2', { x: 3 })).toBe(18);
  });

  it('accepts the symbols learners type: × · ÷ −, ², ** and brackets of any shape', () => {
    expect(val('3×4÷2−1')).toBe(5);
    expect(val('2·x', { x: 4 })).toBe(8);
    expect(val('x²+x³', { x: 2 })).toBe(12);
    expect(val('x**2', { x: 3 })).toBe(9);
    expect(val('[x+1]{2}', { x: 1 })).toBe(4);
  });

  it('knows constants and functions, with or without brackets', () => {
    expect(val('pi')).toBeCloseTo(Math.PI);
    expect(val('π')).toBeCloseTo(Math.PI);
    expect(val('e')).toBeCloseTo(Math.E);
    expect(val('2e^x', { x: 1 })).toBeCloseTo(2 * Math.E);
    expect(val('sqrt(16)')).toBe(4);
    expect(val('√9')).toBe(3);
    expect(val('|x-5|', { x: 2 })).toBe(3);
    expect(val('log(1000)')).toBeCloseTo(3);
    expect(val('ln(e^2)')).toBeCloseTo(2);
    expect(val('sin x', { x: Math.PI / 2 })).toBeCloseTo(1);
    // sin 2x = sin(2x); sin x cos x = sin(x)·cos(x); sin^2 x = (sin x)^2
    expect(val('sin 2x', { x: 0.3 })).toBeCloseTo(Math.sin(0.6));
    expect(val('sin x cos x', { x: 0.3 })).toBeCloseTo(Math.sin(0.3) * Math.cos(0.3));
    expect(val('sin^2 x', { x: 0.3 })).toBeCloseTo(Math.sin(0.3) ** 2);
  });

  it('splits runs of letters into names and single letters', () => {
    expect([...varsOf(parseExpr('xy+2x'))].sort()).toEqual(['x', 'y']);
    expect(val('pix', { x: 2 })).toBeCloseTo(2 * Math.PI);
    expect(callsOf(parseExpr('xsin(x)+log(y)'))).toEqual(['sin', 'log']);
  });

  it('explains what is wrong in words a learner can act on', () => {
    expect(err('')).toMatch(/Type your answer/);
    expect(err('2x+')).toMatch(/missing after “\+”/);
    expect(err('(x+1')).toMatch(/bracket is not closed/);
    expect(err('x)')).toMatch(/extra closing bracket/);
    expect(err('x^')).toMatch(/missing after “\^”/);
    expect(err('sin')).toMatch(/Put something after sin/);
    expect(err('3#')).toMatch(/symbol “#”/);
    expect(err('*x')).toMatch(/missing before “×”/);
    expect(err('()')).toMatch(/brackets are empty/);
    expect(err('|x')).toMatch(/not closed/);
  });

  it('writes TeX that keeps the learner’s structure', () => {
    expect(texOf('2x+3')).toBe('2x + 3');
    expect(texOf('(x+1)^2')).toBe('\\left(x + 1\\right)^{2}');
    expect(texOf('1/2x')).toBe('\\frac{1}{2}x');
    expect(texOf('2*3')).toBe('2 \\cdot 3');
    expect(texOf('sqrt(x)')).toBe('\\sqrt{x}');
    expect(texOf('x-(y-1)')).toBe('x - \\left(y - 1\\right)');
    expect(toTex(parseExpr('-x^2'))).toBe('-x^{2}');
  });
});

describe('equivalence by evaluation', () => {
  it('accepts any equal form', () => {
    expect(eq('2x+3', '3+2*x')).toBe(true);
    expect(eq('x+x+3', '2x+3')).toBe(true);
    expect(eq('(x+1)^2', 'x^2+2x+1')).toBe(true);
    expect(eq('x(x+5)', 'x^2+5x')).toBe(true);
    expect(eq('sin^2 x + cos^2 x', '1')).toBe(true);
    expect(eq('2sin(x)cos(x)', 'sin(2x)')).toBe(true);
    expect(eq('log(x)+log(y)', 'log(xy)', ['x', 'y'], { domain: { x: [0.5, 5], y: [0.5, 5] } })).toBe(true);
  });

  it('rejects classic slips', () => {
    expect(eq('x^2+1', '(x+1)^2')).toBe(false); // (a + b)² = a² + b²
    expect(eq('2x+4', '2(x+3)')).toBe(false);
    expect(eq('x^12', 'x^3*x^4')).toBe(false);
    expect(eq('log(x+y)', 'log(xy)', ['x', 'y'], { domain: { x: [0.5, 5], y: [0.5, 5] } })).toBe(false);
  });

  it('skips points where the reference is undefined (domain errors)', () => {
    // (x² − 1)/(x − 1) = x + 1 everywhere it is defined.
    expect(eq('x+1', '(x^2-1)/(x-1)')).toBe(true);
    // sqrt(x²) is |x|, not x: negative sample points tell them apart.
    expect(eq('x', 'sqrt(x^2)')).toBe(false);
    expect(eq('|x|', 'sqrt(x^2)')).toBe(true);
    // A learner's answer undefined where the reference is defined is wrong.
    expect(eq('sqrt(x)', 'x^(1/2)', ['x'], { domain: { x: [0.5, 4] } })).toBe(true);
    expect(eq('1/x', 'x')).toBe(false);
  });

  it('samples only where the reference is defined', () => {
    const pts = samplePoints(parseExpr('ln(x)'), { vars: ['x'] });
    expect(pts.length).toBeGreaterThanOrEqual(8);
    for (const p of pts) expect(p.x).toBeGreaterThan(0);
    expect(samplePoints(parseExpr('sqrt(-1-x^2)'), { vars: ['x'] })).toEqual([]);
  });

  it('with plusC, accepts answers that differ by a constant (antiderivatives)', () => {
    expect(eq('2x^3+2x^2', 'x^3*2+2x^2+7', ['x'], { plusC: true })).toBe(true);
    expect(eq('2x^3+2x^2+C', '2x^3+2x^2', ['x'], { plusC: true })).toBe(true);
    expect(eq('6x^3+4x^2', '2x^3+2x^2', ['x'], { plusC: true })).toBe(false);
    expect(eq('2x^3+2x^2', '2x^3+2x^2+1')).toBe(false);
  });

  it('gives the same verdict every time (seeded points)', () => {
    for (let i = 0; i < 5; i++) expect(eq('x^3-x', 'x(x-1)(x+1)')).toBe(true);
  });
});

describe('form checks', () => {
  const form = (s: string, f: 'expanded' | 'factored' | 'one-log') => formProblem(parseExpr(s), f);

  it('expanded: a sum of monomials with like terms combined', () => {
    for (const ok of ['x^2+5x+6', '6+5x+x^2', '3x/2-1', '-x^2+4', 'x^7', '2xy+y^2', '(1/2)x+3']) expect(form(ok, 'expanded'), ok).toBeNull();
    for (const bad of ['(x+2)(x+3)', 'x^2+2x+3x+6', 'x*x+5x', '2*3x+1', '-(x+1)', 'x^3*x^4', '(x^2-1)/(x-1)']) expect(form(bad, 'expanded'), bad).toMatch(/multiply out/);
  });

  it('factored: a product of factors, each of degree 1 at most, factored completely', () => {
    for (const ok of ['(x+2)(x+3)', '2(x+3)', 'x(x+5)', '-(x+1)(x-2)', '(x-1)^2', '3(2x+3)', '2(x-3)(x+3)', '(x+2)(x+3)/2']) expect(form(ok, 'factored'), ok).toBeNull();
    expect(form('x^2+5x+6', 'factored')).toMatch(/product/);
    expect(form('(2x+4)(x+1)', 'factored')).toMatch(/common factor/);
    expect(form('x(x^2-4)', 'factored')).toMatch(/further/);
  });

  it('one-log: exactly one logarithm', () => {
    expect(form('log(x*y)', 'one-log')).toBeNull();
    expect(form('log(x)+log(y)', 'one-log')).toMatch(/single logarithm/);
  });
});
