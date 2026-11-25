/**
 * Answer by doing: the widget kit's `check(state)` specs, the graph and
 * ordering checkers, grading with known wrong answers, the problem builders,
 * and a sample of every converted concept's hands-on problems.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { CONCEPTS } from '../src/data/curriculum';
import { misconception } from '../src/data/misconceptions';
import { SPECS, checkWidget, solveWidget, startWidget, widgetLimits, fewestCoins, rectSolutions, clockText } from '../src/widgets/answers';
import { checkGraph, checkOrder, grade, gradeExpr, isDo, orderGuess, rightPlaces, sameOrder, slope, solution, solveGraph, startGraph, startInput, wrongInput, timeFactor, type DoProblem, type GraphState } from '../src/challenges/check';
import { exprQ, graphQ, orderQ, useRng, widgetQ, VIEW6 } from '../src/challenges/problem';
import { guessFor } from '../src/game/memory';
import { md1 } from '../src/core/markup';
import type { GraphTask, Level, OrderProblem, WidgetTask } from '../src/data/types';

beforeEach(() => useRng(new Rng(7)));

describe('widget specs: check(state)', () => {
  it('shade: counts shaded parts against the fraction, in any parts and any position', () => {
    const t: WidgetTask = { w: 'shade', shape: 'bar', parts: 6, n: 1, d: 2 };
    expect(checkWidget(t, { on: [true, false, true, false, true, false] })).toBe(true); // any 3 of 6
    expect(checkWidget(t, { on: [true, true, false, false, false, false] })).toBe(false);
    expect(checkWidget(t, startWidget(t))).toBe(false);
    expect(widgetLimits({ w: 'shade', shape: 'bar', parts: 4, n: 1, d: 3 })).toMatch(/not a whole number/);
    expect(widgetLimits({ w: 'shade', shape: 'bar', parts: 13, n: 1, d: 13 })).toMatch(/parts/);
  });

  it('clock: wraps around 12 hours and counts on from an elapsed-time start', () => {
    const t: WidgetTask = { w: 'clock', h: 4, m: 45, step: 5 };
    expect(checkWidget(t, { t: 4 * 60 + 45 })).toBe(true);
    expect(checkWidget(t, { t: 4 * 60 + 45 + 720 })).toBe(true);
    expect(checkWidget(t, { t: 9 * 60 + 20 })).toBe(false); // hands swapped
    const el: WidgetTask = { w: 'clock', h: 12, m: 10, step: 5, from: [11, 30] };
    expect(SPECS.clock.start(el as never).t).toBe(11 * 60 + 30);
    expect((solveWidget(el) as { t: number }).t).toBe(11 * 60 + 30 + 40); // forward 40 minutes, past 12
    expect(checkWidget(el, solveWidget(el))).toBe(true);
    expect(widgetLimits({ w: 'clock', h: 3, m: 15, step: 30 })).toMatch(/30-minute/);
    expect(clockText(0)).toBe('12:00');
    expect(clockText(725)).toBe('12:05');
  });

  it('blocks: any regrouping with the right value counts', () => {
    const t: WidgetTask = { w: 'blocks', value: 247, max: 999 };
    expect((solveWidget(t) as { c: number[] }).c).toEqual([7, 4, 2]);
    expect(checkWidget(t, { c: [17, 3, 2] })).toBe(true); // 2 hundreds, 3 tens, 17 ones
    expect(checkWidget(t, { c: [2, 4, 7] })).toBe(false);
    expect(SPECS.blocks.show(t as never)).toBe('2 hundreds, 4 tens and 7 ones');
    expect(SPECS.blocks.show({ w: 'blocks', value: 14, max: 99 } as never)).toBe('1 ten and 4 ones');
  });

  it('angle: within the tolerance, and a named range for angle types', () => {
    const t: WidgetTask = { w: 'angle', deg: 135, tol: 2 };
    expect(checkWidget(t, { deg: 133 })).toBe(true);
    expect(checkWidget(t, { deg: 130 })).toBe(false);
    const obtuse: WidgetTask = { w: 'angle', deg: 135, tol: 44, name: 'an obtuse angle' };
    expect(checkWidget(obtuse, { deg: 91 })).toBe(true);
    expect(checkWidget(obtuse, { deg: 90 })).toBe(false);
    expect(SPECS.angle.show(obtuse as never)).toMatch(/more than 90° and less than 180°/);
  });

  it('frame, coins, array, rect and grid', () => {
    expect(checkWidget({ w: 'frame', n: 7, frames: 1 }, { on: [true, true, true, true, true, true, true, false, false, false] })).toBe(true);
    expect(startWidget({ w: 'frame', n: 10, frames: 1, given: 6 })).toEqual({ on: [true, true, true, true, true, true, false, false, false, false] });
    expect(checkWidget({ w: 'coins', cents: 37, coins: [1, 5, 10, 25] }, { coins: [10, 10, 10, 5, 1, 1] })).toBe(true);
    expect(fewestCoins(37, [1, 5, 10, 25])).toEqual([25, 10, 1, 1]);
    expect(checkWidget({ w: 'array', rows: 4, cols: 6, turn: true }, { rows: 6, cols: 4 })).toBe(true);
    expect(checkWidget({ w: 'array', rows: 4, cols: 3 }, { rows: 3, cols: 4 })).toBe(false);
    expect(rectSolutions({ w: 'rect', area: 12, max: 10 })).toEqual([
      [2, 6],
      [3, 4],
    ]);
    expect(checkWidget({ w: 'rect', perim: 14, max: 10 }, { w: 5, h: 2 })).toBe(true);
    expect(checkWidget({ w: 'rect', area: 24, perim: 20, max: 10 }, { w: 6, h: 4 })).toBe(true);
    expect(checkWidget({ w: 'rect', area: 24, perim: 20, max: 10 }, { w: 3, h: 8 })).toBe(false);
    expect(checkWidget({ w: 'grid', n: 37 }, { n: 37 })).toBe(true);
  });

  it('every spec: the canonical state passes, the start does not', () => {
    const tasks: WidgetTask[] = [
      { w: 'shade', shape: 'circle', parts: 4, n: 3, d: 4 },
      { w: 'grid', n: 5, pct: true },
      { w: 'clock', h: 12, m: 0, step: 30 },
      { w: 'blocks', value: 9, max: 99 },
      { w: 'angle', deg: 60, tol: 2 },
      { w: 'frame', n: 13, frames: 2 },
      { w: 'coins', cents: 41, coins: [1, 5, 10, 25] },
      { w: 'array', rows: 2, cols: 5 },
      { w: 'rect', area: 18, max: 10 },
    ];
    for (const t of tasks) {
      expect(widgetLimits(t), t.w).toBeNull();
      expect(checkWidget(t, solveWidget(t)), t.w).toBe(true);
      expect(checkWidget(t, startWidget(t)), t.w).toBe(false);
      expect(SPECS[t.w].guess(t as never), t.w).toBeGreaterThan(0);
    }
  });
});

describe('graph checker', () => {
  const line = (a: [number, number], b: [number, number]): GraphState => ({ g: 'line', a, b });

  it('a line task can constrain the slope, the intercept or a point', () => {
    expect(checkGraph({ g: 'line', m: 2 / 3 }, line([0, 0], [3, 2]))).toBe(true);
    expect(checkGraph({ g: 'line', m: 2 / 3 }, line([-3, 1], [3, 5]))).toBe(true);
    expect(checkGraph({ g: 'line', m: 2 / 3 }, line([0, 0], [2, 3]))).toBe(false); // rise and run swapped
    expect(checkGraph({ g: 'line', m: 2, b: -1 }, line([1, 1], [2, 3]))).toBe(true);
    expect(checkGraph({ g: 'line', m: 2, b: -1 }, line([0, 1], [1, 3]))).toBe(false);
    expect(checkGraph({ g: 'line', m: 1 }, line([2, 2], [2, 2]))).toBe(false); // one point is not a line
    expect(slope([1, 1], [1, 5])).toBe(Infinity);
  });

  it('points, parabolas and regions', () => {
    expect(checkGraph({ g: 'points', pts: [[1, 2], [3, 4]] }, { g: 'points', pts: [[3, 4], [1, 2]] })).toBe(true);
    expect(checkGraph({ g: 'points', pts: [[1, 2]] }, { g: 'points', pts: [[1, 2], [3, 4]] })).toBe(false);
    expect(checkGraph({ g: 'parabola', a: 2, h: 1, k: -3 }, { g: 'parabola', v: [1, -3], p: [2, -1] })).toBe(true);
    expect(checkGraph({ g: 'parabola', a: 0.5, h: 0, k: 0 }, { g: 'parabola', v: [0, 0], p: [-2, 2] })).toBe(true);
    expect(checkGraph({ g: 'parabola', a: 2, h: 1, k: -3 }, { g: 'parabola', v: [-1, -3], p: [0, -1] })).toBe(false);
    const ok: GraphState = { g: 'region', a: [0, 1], b: [1, 3], solid: false, side: 'below' };
    expect(checkGraph({ g: 'region', m: 2, b: 1, op: '<' }, ok)).toBe(true);
    expect(checkGraph({ g: 'region', m: 2, b: 1, op: '<=' }, ok)).toBe(false); // needs a solid line
    expect(checkGraph({ g: 'region', m: 2, b: 1, op: '>' }, ok)).toBe(false); // other side
  });

  it('solves on the grid, starts wrong, and reports targets the grid cannot show', () => {
    const tasks: GraphTask[] = [
      { g: 'line', m: -3 / 2 },
      { g: 'line', m: 1, b: -2 },
      { g: 'parabola', a: -1, h: 2, k: 3 },
      { g: 'region', m: 0.5, b: -1, op: '>=' },
      { g: 'points', pts: [[-6, 6]] },
    ];
    for (const t of tasks) {
      const s = solveGraph(t, VIEW6);
      expect(s, t.g).not.toBeNull();
      expect(checkGraph(t, s!), t.g).toBe(true);
      expect(checkGraph(t, startGraph(t, VIEW6)), t.g).toBe(false);
    }
    expect(solveGraph({ g: 'points', pts: [[7, 0]] }, VIEW6)).toBeNull();
    expect(solveGraph({ g: 'line', m: 1, b: 0.5 }, VIEW6)).toBeNull(); // no grid points on it
  });
});

describe('ordering checker', () => {
  const base: OrderProblem = { kind: 'order', q: '', items: ['a', 'b', 'c', 'd'], start: [3, 2, 1, 0] };

  it('a plain list has one right order', () => {
    const p = { ...base };
    expect(checkOrder(p, [0, 1, 2, 3])).toBe(true);
    expect(checkOrder(p, [1, 0, 2, 3])).toBe(false);
    expect(checkOrder(p, [0, 1, 2])).toBe(false);
    expect(orderGuess(p)).toBeCloseTo(1 / 24);
  });

  it('rank lets independent steps swap', () => {
    const p = { ...base, rank: [0, 0, 1, 2] };
    expect(checkOrder(p, [1, 0, 2, 3])).toBe(true);
    expect(sameOrder(p, [1, 0, 2, 3], [0, 1, 2, 3])).toBe(true);
    expect(orderGuess(p)).toBeCloseTo(2 / 24);
  });

  it('after (proofs): any order that puts each statement after what it depends on', () => {
    // 0 given; 1 needs 0; 2 needs nothing; 3 needs 1 and 2
    const p = { ...base, after: [[], [0], [], [1, 2]] };
    expect(checkOrder(p, [0, 1, 2, 3])).toBe(true);
    expect(checkOrder(p, [2, 0, 1, 3])).toBe(true);
    expect(checkOrder(p, [0, 2, 1, 3])).toBe(true);
    expect(checkOrder(p, [3, 0, 1, 2])).toBe(false); // conclusion first
    expect(checkOrder(p, [1, 0, 2, 3])).toBe(false);
    expect(rightPlaces(p, [1, 0, 2, 3])).toEqual([false, false, true, true]);
    expect(orderGuess(p)).toBeCloseTo(3 / 24);
  });
});

describe('grading and known wrong answers', () => {
  it('a widget state that matches a known wrong answer names its misconception', () => {
    const p = widgetQ('Set the clock to 4:45.', { w: 'clock', h: 4, m: 45, step: 5 }, { wrong: [[{ h: 9, m: 20 }, 'clock-hands-swap']] });
    expect(grade(p, { t: 285 })).toEqual({ ok: true });
    expect(grade(p, { t: 9 * 60 + 20 })).toEqual({ ok: false, mis: 'clock-hands-swap' });
    expect(grade(p, { t: 100 })).toEqual({ ok: false, mis: undefined });
    expect(grade(p, wrongInput(p, 0)!)).toEqual({ ok: false, mis: 'clock-hands-swap' });
  });

  it('builders drop known wrong answers that would also be right or cannot be made', () => {
    const half = widgetQ('Shade one half.', { w: 'shade', shape: 'bar', parts: 2, n: 1, d: 2 }, { wrong: [[{ n: 1 }, 'other-part'], [{ n: 2 }, 'whole-count'], [{ n: 3 }, 'fraction-names']] });
    expect(half.wrong?.map((w) => w.mis)).toEqual(['whole-count']); // 1 of 2 is right; 3 of 2 is impossible
    const e = exprQ('Expand (x+1)^2', 'x^2+2x+1', { wrong: [['(x+1)^2', 'square-of-sum'], ['x^2+1', 'square-of-sum']] });
    expect(e.wrong?.map((w) => w.v)).toEqual(['x^2+1']);
    const g = graphQ('Slope 1', { g: 'line', m: 1 }, { wrong: [[{ g: 'line', m: 1 }, 'slope-sign'], [{ g: 'line', m: -1 }, 'slope-sign']] });
    expect(g.wrong).toHaveLength(1);
  });

  it('typed expressions: equal forms pass, unparsable or unfinished entries ask again', () => {
    const p = exprQ('Multiply (x+2)(x+3).', 'x^2+5x+6', { form: 'expanded', prefix: '$y =$', wrong: [['x^2+6', 'foil-missing-middle']] });
    expect(gradeExpr(p, '6 + 5x + x^2')).toEqual({ ok: true });
    expect(gradeExpr(p, 'y = x^2+5x+6')).toEqual({ ok: true }); // the prefix may be typed too
    expect(gradeExpr(p, 'X^2+5X+6')).toEqual({ ok: true }); // capital letters are read as the problem's letters
    expect(gradeExpr(p, 'x^2+6')).toEqual({ ok: false, mis: 'foil-missing-middle' });
    expect(gradeExpr(p, '(x+2)(x+3)')).toHaveProperty('retry');
    expect(gradeExpr(p, 'x^2+5x+')).toHaveProperty('retry');
    expect(gradeExpr(p, 'z^2')).toEqual({ retry: 'Use only x as letters (not z).' });
  });

  it('ordering: a wrong order equal to a known one (up to equal ranks) names its misconception', () => {
    const p = orderQ('Order the steps.', ['multiply', 'add', 'subtract'], { wrong: [[[1, 0, 2], 'order-ops-left-right']] });
    expect(checkOrder(p, p.start)).toBe(false);
    expect(grade(p, [0, 1, 2])).toEqual({ ok: true });
    expect(grade(p, [1, 0, 2])).toEqual({ ok: false, mis: 'order-ops-left-right' });
  });

  it('guess rates and time factors for the mastery model and the clocks', () => {
    expect(guessFor(exprQ('?', 'x'))).toBe(0.01);
    expect(guessFor(widgetQ('?', { w: 'shade', shape: 'bar', parts: 4, n: 1, d: 4 }))).toBeCloseTo(0.2);
    expect(guessFor(orderQ('?', ['a', 'b', 'c']))).toBeCloseTo(1 / 6);
    expect(timeFactor(orderQ('?', ['a', 'b']))).toBe(2);
    expect(timeFactor(exprQ('?', 'x'))).toBe(1.5);
  });
});

describe('every converted concept', () => {
  const SAMPLE = 30;
  const converted = CONCEPTS.filter((c) => {
    const r = new Rng(321);
    useRng(r);
    return Array.from({ length: 60 }, (_, i) => c.gen(r, ((i % 3) + 1) as Level)).some(isDo);
  });

  it('at least 40 concepts use the new kinds, in every grade band', () => {
    expect(converted.length).toBeGreaterThanOrEqual(40);
    for (const [lo, hi] of [
      [0, 2],
      [3, 5],
      [6, 8],
      [9, 12],
    ])
      expect(converted.some((c) => c.grade >= lo && c.grade <= hi), `grades ${lo}–${hi}`).toBe(true);
  });

  it.each(converted.map((c) => c.id))('%s: right answers pass, known wrong answers fail with a linked misconception', (id) => {
    const c = CONCEPTS.find((x) => x.id === id)!;
    for (const L of [1, 2, 3] as Level[]) {
      const r = new Rng(900 + L);
      useRng(r);
      for (let i = 0; i < SAMPLE; i++) {
        const p = c.gen(r, L);
        if (!isDo(p)) continue;
        const d = p as DoProblem;
        expect(grade(d, solution(d)!), d.q).toEqual({ ok: true });
        if (d.kind !== 'expr') expect(grade(d, startInput(d)!), d.q).toMatchObject({ ok: false });
        expect(d.wrong?.length, d.q).toBeGreaterThan(0);
        d.wrong!.forEach((w, k) => {
          const v = grade(d, wrongInput(d, k)!);
          expect(v, `${d.q} wrong ${k}`).toMatchObject({ ok: false });
          expect(misconception(w.mis)?.concepts, w.mis).toContain(id);
        });
      }
    }
  });
});

describe('markup', () => {
  it('bold can wrap math', () => {
    expect(md1('So **$x^2$** is it.')).toMatch(/^So <strong><span class="katex">.*<\/strong> is it\.$/);
    expect(md1('**$a$ groups of $b$**')).toMatch(/^<strong>.*<\/strong>$/);
    expect(md1('Costs \\$5')).toBe('Costs $5');
  });
});
