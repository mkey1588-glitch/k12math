/**
 * The correction loop's pure parts (challenges/correction.ts): what a wrong
 * placement says about the learner's thinking, the diagnostic questions for
 * unclear ones, and follow-ups with the same structure and other numbers;
 * the clock's diagnostic and follow-up; and fractions read as words.
 */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { fractionName, numberWord } from '../src/core/words';
import { clockSetQ, fracPlaceQ } from '../src/challenges/problem';
import { clockDiagnostic, clockFollowUp, diagnosePlace, loopKind, placeDiagnostic, placeFollowUp } from '../src/challenges/correction';
import { misconception } from '../src/data/misconceptions';
import { checkWidget, solveWidget } from '../src/widgets/answers';
import type { PlaceProblem, WidgetProblem } from '../src/data/types';

const q34 = fracPlaceQ(3, 4, 1); // 3/4 on a line from 0 to 1, a mark every 1/4
const q34long = fracPlaceQ(3, 4, 2); // 3/4 on a line from 0 to 2

describe('which questions get the loop', () => {
  it('runs for fractions on the number line and for setting a clock to five minutes', () => {
    expect(loopKind(q34)).toBe('place');
    expect(loopKind(clockSetQ(4, 25))).toBe('clock');
    expect(loopKind({ kind: 'mc', q: '?', choices: ['a', 'b'], answer: 0 })).toBeNull();
    // A whole-number line (no denominator) and an elapsed-time clock do not.
    expect(loopKind({ ...q34, denom: undefined } as PlaceProblem)).toBeNull();
    expect(loopKind({ ...clockSetQ(4, 25), task: { w: 'clock', h: 5, m: 0, step: 5, from: [4, 25] } } as WidgetProblem)).toBeNull();
  });
});

describe('diagnosing a wrong placement of 3/4', () => {
  it('one jump off either way: counted the marks, not the jumps', () => {
    expect(diagnosePlace(q34, 2 / 4)).toBe('line-count-marks');
    expect(diagnosePlace(q34, 4 / 4)).toBe('line-count-marks');
  });
  it('at n/d of a 0–2 line: used the whole line as one whole', () => {
    expect(diagnosePlace(q34long, 6 / 4)).toBe('line-whole-is-line');
  });
  it('at the whole number on top: read the fraction as a whole number', () => {
    expect(diagnosePlace(fracPlaceQ(2, 4, 2), 2)).toBe('fraction-as-whole');
  });
  it('n jumps back from 1: counted from the wrong end', () => {
    expect(diagnosePlace(fracPlaceQ(1, 4, 1), 3 / 4)).toBe('line-from-end');
  });
  it('anywhere else: unclear, so a diagnostic question comes first', () => {
    expect(diagnosePlace(q34, 0)).toBeNull();
    expect(diagnosePlace(fracPlaceQ(1, 8, 1), 5 / 8)).toBeNull();
  });
  it('names every misconception it finds in the catalog, linked to the lesson', () => {
    for (const id of ['line-count-marks', 'line-whole-is-line', 'fraction-as-whole', 'line-from-end', 'whole-count', 'numerator-counts'] as const) {
      expect(misconception(id)?.concepts, id).toContain('g3-fracline');
    }
  });
});

describe('the diagnostic question for an unclear placement', () => {
  it('asks how many jumps make one whole, with the marks and the top number as tagged slips', () => {
    const d = placeDiagnostic(fracPlaceQ(3, 8, 1), new Rng(7));
    expect(d.kind).toBe('mc');
    expect(d.choices[d.answer]).toBe('8');
    const tagged = Object.fromEntries(d.choices.map((c, i) => [c, d.mis?.[i] ?? null]));
    expect(tagged).toMatchObject({ '9': 'line-count-marks', '7': 'line-count-marks', '3': 'whole-count', '8': null });
  });
});

describe('follow-ups for a fraction placement', () => {
  it('keep the structure (the same line, below or past 1 as before) with other numbers and a context', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const [n, d, max] of [
        [3, 4, 1],
        [1, 2, 1],
        [5, 6, 1],
        [7, 4, 2],
        [4, 4, 2],
      ] as const) {
        const p = fracPlaceQ(n, d, max);
        const f = placeFollowUp(p, new Rng(seed));
        const nf = Math.round(f.answer * f.denom!);
        expect(f.max).toBe(max);
        expect(f.min).toBe(0);
        expect(Math.sign(nf - f.denom!), `${n}/${d} → ${nf}/${f.denom}`).toBe(Math.sign(n - d));
        expect(f.answer === p.answer && f.denom === d, 'a different fraction').toBe(false);
        expect(f.step).toBeCloseTo(1 / f.denom!);
        expect(f.tol).toBeCloseTo(0.5 / f.denom!);
        expect(f.q).not.toBe(p.q); // another context than the plain first question
        expect(f.q).toMatch(/\\tfrac/);
        expect(f.explain).toBeTruthy();
      }
    }
  });
});

describe('the clock', () => {
  const p = clockSetQ(4, 25) as WidgetProblem & { task: { w: 'clock'; h: number; m: number; step: number } };
  it('asks about the minutes when the long hand was wrong, and about the hands when the hour was', () => {
    const minutesWrong = clockDiagnostic(p, { t: 4 * 60 + 5 }, new Rng(1));
    expect(minutesWrong.q).toMatch(/long hand points to the 5/);
    expect(minutesWrong.choices[minutesWrong.answer]).toBe('25');
    expect(minutesWrong.mis?.filter(Boolean).every((m) => m === 'clock-count-fives')).toBe(true);
    const hourWrong = clockDiagnostic(p, { t: 5 * 60 + 25 }, new Rng(1));
    expect(hourWrong.q).toMatch(/which hand/);
    expect(hourWrong.choices[hourWrong.answer]).toBe('The short hand');
  });
  it('follows up with another time to five minutes, with the same known slips', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const f = clockFollowUp(p, new Rng(seed));
      expect(f.kind).toBe('widget');
      const t = f.task as { w: 'clock'; h: number; m: number; step: number };
      expect(t.step).toBe(5);
      expect(t.h === 4 || t.m === 25).toBe(false);
      expect(f.wrong?.map((w) => w.mis)).toContain('clock-count-fives');
      expect(checkWidget(f.task, solveWidget(f.task))).toBe(true);
    }
  });
});

describe('fractions as words', () => {
  it('reads a fraction the way it is written', () => {
    expect(fractionName(1, 4)).toBe('one over four');
    expect(fractionName(3, 8)).toBe('three over eight');
    expect(fractionName(4, 4)).toBe('four over four, which is one');
    expect(fractionName(8, 4)).toBe('eight over four, which is two');
    expect(fractionName(0, 4)).toBe('zero');
    expect(fractionName(5, 1)).toBe('five');
  });
  it('spells whole numbers up to 99', () => {
    expect([0, 7, 13, 20, 24, 99, 100].map(numberWord)).toEqual(['zero', 'seven', 'thirteen', 'twenty', 'twenty-four', 'ninety-nine', '100']);
  });
});
