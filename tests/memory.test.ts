import { describe, expect, it } from 'vitest';
import {
  DAY,
  GLOW_FLOOR,
  INTERVALS,
  R_DUE,
  SLIP,
  afterReview,
  bkt,
  dayKey,
  decayed,
  firstReview,
  glow,
  guessFor,
  isDue,
  retention,
  schedule,
  seedEstimate,
  startEstimate,
} from '../src/game/memory';
import type { MCProblem, NumProblem, PlaceProblem } from '../src/data/types';

const T0 = Date.UTC(2026, 10, 1, 12);

describe('estimate updates (BKT)', () => {
  it('a right answer raises the estimate and a miss lowers it', () => {
    expect(bkt(0.4, true, 0.25, SLIP[2])).toBeGreaterThan(0.4);
    expect(bkt(0.4, false, 0.25, SLIP[2])).toBeLessThan(0.4);
  });

  it('follows the BKT posterior, then the chance to learn', () => {
    // Right: 0.5·0.9 / (0.5·0.9 + 0.5·0.25) = 0.7826…, then + (1 − p)·0.1.
    const post = (0.5 * 0.9) / (0.5 * 0.9 + 0.5 * 0.25);
    expect(bkt(0.5, true, 0.25, 0.1, 0.1)).toBeCloseTo(post + (1 - post) * 0.1, 10);
    // Miss: 0.5·0.1 / (0.5·0.1 + 0.5·0.75).
    const miss = (0.5 * 0.1) / (0.5 * 0.1 + 0.5 * 0.75);
    expect(bkt(0.5, false, 0.25, 0.1, 0.1)).toBeCloseTo(miss + (1 - miss) * 0.1, 10);
  });

  it('counts a typed answer as stronger evidence than a lucky multiple-choice pick', () => {
    const typed = bkt(0.3, true, 0.02, SLIP[2]);
    const mc4 = bkt(0.3, true, 0.25, SLIP[2]);
    const mc2 = bkt(0.3, true, 0.5, SLIP[2]);
    expect(typed).toBeGreaterThan(mc4);
    expect(mc4).toBeGreaterThan(mc2);
  });

  it('a miss on a harder level counts less against the learner (more slips)', () => {
    expect(bkt(0.6, false, 0.25, SLIP[3])).toBeGreaterThan(bkt(0.6, false, 0.25, SLIP[1]));
  });

  it('stays strictly between 0 and 1 however long the streak', () => {
    let up = 0.5;
    let down = 0.5;
    for (let i = 0; i < 200; i++) {
      up = bkt(up, true, 0.02, 0.1);
      down = bkt(down, false, 0.25, 0.1);
    }
    expect(up).toBeLessThan(1);
    expect(down).toBeGreaterThan(0);
    // The learning step keeps a learner who keeps missing from hitting zero.
    expect(down).toBeGreaterThanOrEqual(0.1);
  });

  it('reaches a confident estimate after a perfect quest', () => {
    let k = startEstimate(3, 3);
    for (let i = 0; i < 6; i++) k = bkt(k, true, 0.25, SLIP[1]);
    expect(k).toBeGreaterThan(0.95);
  });
});

describe('guess rates', () => {
  const mc = (n: number): MCProblem => ({ kind: 'mc', q: '?', choices: Array.from({ length: n }, (_, i) => String(i)), answer: 0 });
  it('is 1 in n for multiple choice', () => {
    expect(guessFor(mc(4))).toBe(0.25);
    expect(guessFor(mc(3))).toBeCloseTo(1 / 3);
    expect(guessFor(mc(2))).toBe(0.5);
  });
  it('is low for a typed number', () => {
    const p: NumProblem = { kind: 'num', q: '?', answer: 12 };
    expect(guessFor(p)).toBe(0.02);
  });
  it('is the share of the number line inside the target zone, kept within bounds', () => {
    const p: PlaceProblem = { kind: 'place', q: '?', answer: 0.5, min: 0, max: 1, step: 0.1, tol: 0.05 };
    expect(guessFor(p)).toBeCloseTo(0.1);
    expect(guessFor({ ...p, tol: 0.4 })).toBe(0.3);
    expect(guessFor({ ...p, tol: 0.0001 })).toBe(0.02);
  });
});

describe('starting estimates', () => {
  it('is high well below the learner’s grade and low above it, within 0.1–0.75', () => {
    expect(startEstimate(0, 6)).toBe(0.75);
    expect(startEstimate(9, 3)).toBe(0.1);
    expect(startEstimate(2, 3)).toBeGreaterThan(startEstimate(3, 3));
    expect(startEstimate(3, 3)).toBeGreaterThan(startEstimate(4, 3));
  });

  it('seeds old saves from their stars and accuracy', () => {
    expect(seedEstimate({ stars: 3, plays: 1 })).toBe(0.95);
    expect(seedEstimate({ stars: 2, plays: 1 })).toBe(0.88);
    expect(seedEstimate({ stars: 1, plays: 1 })).toBe(0.8);
    expect(seedEstimate({ stars: 0, plays: 2, mastery: 0.4 })).toBeCloseTo(0.29);
    expect(seedEstimate({ stars: 0, plays: 0 })).toBeUndefined();
  });
});

describe('forgetting curve', () => {
  it('reviews come after 1, 3, 7, 14 and 30 days', () => {
    expect(INTERVALS).toEqual([1, 3, 7, 14, 30]);
    INTERVALS.forEach((d, n) => expect(schedule(n, T0).due - T0).toBe(d * DAY));
  });

  it('starts a first star at 1, 3 or 7 days by how strong the quest was', () => {
    expect(firstReview(1, T0).due - T0).toBe(1 * DAY);
    expect(firstReview(2, T0).due - T0).toBe(3 * DAY);
    expect(firstReview(3, T0).due - T0).toBe(7 * DAY);
  });

  it('retention is 1 after practice, R_DUE when the review falls due, and keeps falling', () => {
    const rv = schedule(2, T0); // 7 days
    expect(retention(rv, T0)).toBe(1);
    expect(retention(rv, T0 + 3 * DAY)).toBeLessThan(1);
    expect(retention(rv, T0 + 7 * DAY)).toBeCloseTo(R_DUE);
    expect(retention(rv, T0 + 14 * DAY)).toBeCloseTo(R_DUE * R_DUE);
    expect(retention(rv, T0 + 3 * DAY)).toBeGreaterThan(retention(rv, T0 + 5 * DAY));
  });

  it('a star is due once its interval has passed', () => {
    const rv = schedule(0, T0);
    expect(isDue(rv, T0 + DAY - 1)).toBe(false);
    expect(isDue(rv, T0 + DAY)).toBe(true);
  });

  it('a star’s glow dims along the curve but never below the floor', () => {
    const rv = schedule(0, T0);
    expect(glow(rv, T0)).toBe(1);
    expect(glow(rv, T0 + DAY)).toBeCloseTo(R_DUE);
    expect(glow(rv, T0 + 60 * DAY)).toBe(GLOW_FLOOR);
    expect(glow(undefined, T0)).toBe(1);
  });

  it('a successful review on time moves one interval up, to at most 30 days', () => {
    let rv = schedule(0, T0);
    let now = T0;
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      now = rv.due;
      rv = afterReview(rv, true, now);
      seen.push(Math.round((rv.due - now) / DAY));
    }
    expect(seen).toEqual([3, 7, 14, 30, 30, 30]);
  });

  it('an early review restarts the clock without moving up', () => {
    const rv = schedule(2, T0);
    const early = afterReview(rv, true, T0 + DAY);
    expect(early.n).toBe(2);
    expect(early.due).toBe(T0 + DAY + 7 * DAY);
  });

  it('a missed review starts over at one day', () => {
    const rv = schedule(3, T0);
    const miss = afterReview(rv, false, T0 + 20 * DAY);
    expect(miss).toEqual({ n: 0, at: T0 + 20 * DAY, due: T0 + 21 * DAY });
  });

  it('a strong replay never schedules below its step', () => {
    expect(afterReview(schedule(0, T0), true, T0 + 10, 2).n).toBe(2);
  });
});

describe('estimate decay', () => {
  it('leaves an estimate without a review schedule unchanged', () => {
    expect(decayed(0.9, T0, undefined, T0 + 90 * DAY)).toBe(0.9);
  });

  it('decays an earned star’s estimate with time away, to at most half', () => {
    const rv = schedule(0, T0);
    expect(decayed(0.9, T0, rv, T0)).toBe(0.9);
    expect(decayed(0.9, T0, rv, T0 + DAY)).toBeCloseTo(0.9 * R_DUE);
    expect(decayed(0.9, T0, rv, T0 + 30 * DAY)).toBeCloseTo(0.45);
  });

  it('decays more slowly at longer intervals', () => {
    expect(decayed(0.9, T0, schedule(4, T0), T0 + 5 * DAY)).toBeGreaterThan(decayed(0.9, T0, schedule(1, T0), T0 + 5 * DAY));
  });
});

describe('dayKey', () => {
  it('is the local calendar date', () => {
    const d = new Date(2026, 0, 5, 23, 59);
    expect(dayKey(d.getTime())).toBe('2026-01-05');
  });
});
