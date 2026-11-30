/**
 * The mastery model, as pure functions with no game state:
 *  - a Bayesian Knowledge Tracing (BKT) estimate of the probability that a
 *    learner knows a concept, updated after every answer;
 *  - a forgetting curve and a Leitner-style review schedule for earned stars
 *    (review after 1, 3, 7, 14 and 30 days).
 * `src/game/mastery.ts` applies these to the save; the placement check
 * (`src/game/placement.ts`) uses the same guess and slip rates.
 */
import type { Level, Problem } from '../data/types';
import { guessDo, isDo } from '../challenges/check';

export const DAY = 86_400_000;

/** Days until the next review: after a first star, then after each successful review. */
export const INTERVALS = [1, 3, 7, 14, 30] as const;
/** Retention on the forgetting curve when a review falls due. */
export const R_DUE = 0.6;
/** A fading star never dims below this brightness (0–1). */
export const GLOW_FLOOR = 0.35;
/** An earned star's estimate decays with time away, but never below this share of its value. */
const DECAY_FLOOR = 0.5;

/** BKT parameters: chance to learn from a practiced question, and slips by problem level. */
export const LEARN = 0.1;
export const SLIP: Record<Level, number> = { 1: 0.08, 2: 0.1, 3: 0.13 };

/** Placement marks a concept "assumed known" at or above this probability. */
export const ASSUME_AT = 0.8;
/**
 * An assumed concept whose estimate falls below this is no longer assumed.
 * One slip from 80% or more never gets this low; two misses do.
 */
export const DOUBT_AT = 0.3;
/** Estimate for an assumed-known concept that has no stored value. */
export const ASSUMED_KNOW = 0.85;

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const logit = (p: number) => {
  const q = clamp(p, 1e-6, 1 - 1e-6);
  return Math.log(q / (1 - q));
};

/**
 * Chance of answering right without knowing the idea: 1 in n for n choices,
 * low for typed answers and expressions; for a widget, the share of states
 * that are right (2 of 5 for "shade half of 4 parts" is high, any clock time
 * is low); for an ordering problem, the share of orders that are right.
 */
export function guessFor(p: Problem): number {
  if (p.kind === 'mc') return 1 / Math.max(2, p.choices.length);
  if (p.kind === 'num') return 0.02;
  if (isDo(p)) return guessDo(p);
  // Number line: the target zone is ±tol on a line of width max − min.
  return clamp((2 * p.tol) / Math.max(1e-9, p.max - p.min), 0.02, 0.3);
}

/**
 * One BKT step: the posterior that the concept is known given the answer,
 * then the chance that practicing it (and seeing the feedback) taught it.
 */
export function bkt(know: number, ok: boolean, guess: number, slip: number, learn = LEARN): number {
  const k = clamp(know, 0.001, 0.999);
  const g = clamp(guess, 0, 0.95);
  const post = ok ? (k * (1 - slip)) / (k * (1 - slip) + (1 - k) * g) : (k * slip) / (k * slip + (1 - k) * (1 - g));
  return clamp(post + (1 - post) * learn, 0.001, 0.999);
}

/** Starting estimate for a concept the learner has never answered: high well below their grade, low above it. */
export function startEstimate(conceptGrade: number, learnerGrade: number): number {
  return clamp(sigmoid(2 * (learnerGrade - conceptGrade - 0.25)), 0.1, 0.75);
}

/** Estimate for a save made before the mastery model existed (stars and accuracy only). */
export function seedEstimate(p: { stars: number; plays: number; mastery?: number }): number | undefined {
  if (p.stars >= 3) return 0.95;
  if (p.stars === 2) return 0.88;
  if (p.stars === 1) return 0.8;
  if (p.plays > 0) return clamp(0.15 + 0.35 * (p.mastery ?? 0), 0.1, 0.5);
  return undefined;
}

/* ------------------------------ forgetting curve ------------------------------ */

/** Review schedule of an earned star: interval step `n`, last practice `at`, next review `due` (ms). */
export interface ReviewState {
  n: number;
  at: number;
  due: number;
}

export function schedule(step: number, now: number): ReviewState {
  // A step that is not a number (never from a repaired save, see repairReview) starts over at the first interval.
  const n = Number.isFinite(step) ? clamp(Math.round(step), 0, INTERVALS.length - 1) : 0;
  return { n, at: now, due: now + INTERVALS[n] * DAY };
}

/** A finite, positive time in ms. */
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * A review schedule read from a save, made usable with the scheduling rules
 * above. `migrate` (core/save.ts) calls it for every concept, so saves read
 * from this device, from the Claude account and from save codes all pass
 * through it.
 *  - `at` (last practice) must be a positive finite time; otherwise the
 *    concept's last play, otherwise now.
 *  - `n` (interval step) must be a whole number from 0 to 4. A number out of
 *    range is clamped, as `schedule` does. A missing or non-numeric step is
 *    read from a valid `due` (the interval nearest to due − at); otherwise it
 *    is set as a first review sets it from the stars (`firstReview`: 1 star →
 *    step 0, 2 → 1, 3 → 2).
 *  - `due` must be a finite time after `at`, and is then kept as it is (an
 *    overdue review stays due); otherwise it is `at` plus the step's interval.
 * A valid schedule comes back unchanged. Undefined when there is no schedule.
 */
export function repairReview(raw: unknown, o: { stars: number; last: number }, now: number): ReviewState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { n: rawN, at: rawAt, due: rawDue } = raw as Record<string, unknown>;
  const atOk = isTime(rawAt);
  const at: number = isTime(rawAt) ? rawAt : isTime(o.last) ? o.last : now;
  const due: number | null = isTime(rawDue) && rawDue > at ? rawDue : null;
  let n: number;
  if (typeof rawN === 'number' && Number.isFinite(rawN)) n = clamp(Math.round(rawN), 0, INTERVALS.length - 1);
  else if (atOk && due !== null) {
    const days = (due - at) / DAY;
    n = INTERVALS.reduce((best, iv, i) => (Math.abs(iv - days) < Math.abs(INTERVALS[best] - days) ? i : best), 0);
  } else n = clamp(Math.round(o.stars) - 1, 0, INTERVALS.length - 1);
  return { n, at, due: due ?? at + INTERVALS[n] * DAY };
}

/** The first review after a star: a stronger first quest waits longer (1★ 1 day, 2★ 3 days, 3★ 7 days). */
export function firstReview(stars: number, at: number): ReviewState {
  return schedule(stars - 1, at);
}

/** Retention on the forgetting curve: 1 right after practice, R_DUE when the review falls due, then lower. */
export function retention(rv: ReviewState, now: number): number {
  const span = Math.max(1, rv.due - rv.at);
  return Math.pow(R_DUE, Math.max(0, now - rv.at) / span);
}

export const isDue = (rv: ReviewState, now: number) => now >= rv.due;

/** Brightness of an earned star: 1 when fresh, dimming along the curve down to GLOW_FLOOR. */
export function glow(rv: ReviewState | undefined, now: number): number {
  return rv ? Math.max(GLOW_FLOOR, retention(rv, now)) : 1;
}

/**
 * The schedule after a review. A success moves up one interval when the
 * review was due (an early review keeps the step) and never below `minStep`;
 * a miss starts over at one day. Either way the clock restarts now.
 */
export function afterReview(rv: ReviewState | undefined, ok: boolean, now: number, minStep = 0): ReviewState {
  if (!ok) return schedule(0, now);
  if (!rv) return schedule(minStep, now);
  return schedule(Math.max(isDue(rv, now) ? rv.n + 1 : rv.n, minStep), now);
}

/**
 * An estimate after time away. Earned stars (with a review schedule) decay on
 * the forgetting curve of their current interval, to at most half their value;
 * other estimates hold until new evidence arrives.
 */
export function decayed(know: number, knowAt: number, rv: ReviewState | undefined, now: number): number {
  if (!rv) return know;
  const span = INTERVALS[clamp(rv.n, 0, INTERVALS.length - 1)] * DAY;
  const r = Math.pow(R_DUE, Math.max(0, now - knowAt) / span);
  return know * Math.max(DECAY_FLOOR, r);
}

/** Local calendar day, used for the daily review cap. */
export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
