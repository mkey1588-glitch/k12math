/**
 * What a wrong number-line placement says about the learner's thinking (pure:
 * no DOM, so `npm run qa` can read it too). The correction loop
 * (correction.ts) shows the misconception's note and a guided line for it.
 */
import type { MisconceptionId } from '../data/misconceptions';
import type { PlaceProblem } from '../data/types';

/** Misconceptions found from where a marker landed, not tagged on a generator's distractors. */
export const DIAGNOSED_ON_LINE: readonly MisconceptionId[] = ['line-count-marks', 'line-whole-is-line', 'fraction-as-whole', 'line-from-end'];

/**
 * The misconception behind a wrong placement of n/d at `v`, or null when it
 * is unclear (then a diagnostic question comes first):
 *  - one jump off either way: counted the marks, not the jumps;
 *  - on a 0–2 line, at n/d of the whole line: used the whole line as one whole;
 *  - at the whole number n (or d): read part of the fraction as a whole number;
 *  - n jumps back from the end: counted from the wrong end.
 */
export function diagnosePlace(p: PlaceProblem, v: number): MisconceptionId | null {
  const d = p.denom!;
  const n = Math.round(p.answer * d);
  const max = p.max;
  const k = Math.round(v * d);
  if (!Number.isFinite(k) || k === n) return null;
  if (Math.abs(k - n) === 1) return 'line-count-marks';
  if (max === 2 && k === 2 * n) return 'line-whole-is-line';
  if ((k === n * d && n <= max) || (k === d * d && d <= max)) return 'fraction-as-whole';
  if (k === max * d - n) return 'line-from-end';
  return null;
}
