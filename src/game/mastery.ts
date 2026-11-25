/**
 * The mastery estimate and spaced review, applied to the save.
 *  - `recordAnswer`: every answer in quests, Blitz, bosses, reviews and the
 *    placement check updates the concept's estimate (BKT).
 *  - Earned stars dim along a forgetting curve; the daily Review Orbit asks
 *    about 5 interleaved questions from fading stars (at most 10 a day) and
 *    restores the ones answered right.
 */
import { prog, peekProg, save, persist } from '../core/state';
import { byId, estimate, mastered } from '../graph/graph';
import { afterReview, bkt, dayKey, DOUBT_AT, firstReview, glow, guessFor, isDue, retention, SLIP, type ReviewState } from './memory';
import type { Level, Problem } from '../data/types';

export type AnswerSource = 'quest' | 'blitz' | 'boss' | 'review' | 'placement';

/** Review Orbit size, and the most review questions in one day. */
export const ORBIT_SIZE = 5;
export const DAILY_CAP = 10;

export interface AnswerInfo {
  /** Chance of a right answer by guessing (see `guessFor`). */
  guess: number;
  level: Level;
  source: AnswerSource;
  /** A hint was shown first: a right answer is weaker evidence. */
  hinted?: boolean;
}

/** Update a concept's estimate after one answer. Returns the new estimate. */
export function recordAnswer(id: string, ok: boolean, o: AnswerInfo, now = Date.now()): number {
  if (!byId.has(id)) return 0;
  const before = estimate(id, now);
  const p = prog(id);
  const guess = o.hinted ? Math.max(o.guess, 0.5) : o.guess;
  p.know = bkt(before, ok, guess, SLIP[o.level]);
  p.knowAt = now;
  // Evidence against an assumption retires it: the concept goes back on the learning path.
  if (p.assumed && p.know < DOUBT_AT) p.assumed = false;
  persist();
  return p.know;
}

/** `recordAnswer` for a rendered problem. */
export function recordProblem(id: string, p: Problem, ok: boolean, o: Omit<AnswerInfo, 'guess'>, now = Date.now()): number {
  return recordAnswer(id, ok, { ...o, guess: guessFor(p) }, now);
}

/** The review schedule of a starred concept (seeded from its last play when missing). */
export function reviewOf(id: string, now = Date.now()): ReviewState | undefined {
  const p = peekProg(id);
  if (!p || p.stars < 1) return undefined;
  if (!p.rv) p.rv = firstReview(p.stars, p.last || now);
  return p.rv;
}

/** A quest run just ended: the first star starts the review clock, a replay counts as a review. */
export function noteQuestReview(id: string, prevStars: number, earned: number, now = Date.now()) {
  const p = prog(id);
  if (p.stars < 1) return;
  if (prevStars < 1) p.rv = firstReview(Math.max(1, earned), now);
  else p.rv = afterReview(reviewOf(id, now), earned >= 1, now, earned - 1);
}

/** True when an earned star is due for review. */
export function isFading(id: string, now = Date.now()): boolean {
  const rv = reviewOf(id, now);
  return !!rv && isDue(rv, now);
}

/** Brightness of a concept's star: 1 fresh (or no star), dimming as it fades. */
export function starGlow(id: string, now = Date.now()): number {
  return mastered(id) ? glow(reviewOf(id, now), now) : 1;
}

/** Review Orbit questions answered today. */
export function reviewedToday(now = Date.now()): number {
  const r = save().review;
  return r.day === dayKey(now) ? r.done : 0;
}

/** Review questions left today under the daily cap. */
export function reviewBudget(now = Date.now()): number {
  return Math.max(0, DAILY_CAP - reviewedToday(now));
}

/** Every fading star, most faded first (then lower grade first). */
export function fadingStars(now = Date.now()): string[] {
  return Object.keys(save().progress)
    .filter((id) => byId.has(id) && isFading(id, now))
    .sort((a, b) => retention(reviewOf(a, now)!, now) - retention(reviewOf(b, now)!, now) || byId.get(a)!.grade - byId.get(b)!.grade);
}

/** Today's review queue: fading stars, most faded first, capped by what is left of the daily budget. */
export function reviewQueue(now = Date.now()): string[] {
  return fadingStars(now).slice(0, reviewBudget(now));
}

/**
 * One Review Orbit: about 5 questions from the front of the queue, one
 * concept per question, interleaved so neighbors differ in concept and, when
 * possible, in strand. With fewer than three fading stars each comes up twice.
 */
export function orbitPlan(now = Date.now()): string[] {
  const q = reviewQueue(now);
  if (!q.length) return [];
  const size = Math.min(ORBIT_SIZE, reviewBudget(now), q.length >= 3 ? ORBIT_SIZE : q.length * 2);
  const picks = q.slice(0, Math.min(size, q.length));
  // Spread the chosen concepts across strands, round robin.
  const byDom = new Map<string, string[]>();
  for (const id of picks) {
    const d = byId.get(id)!.domain;
    if (!byDom.has(d)) byDom.set(d, []);
    byDom.get(d)!.push(id);
  }
  const order: string[] = [];
  while (order.length < picks.length) for (const list of byDom.values()) if (list.length) order.push(list.shift()!);
  const plan: string[] = [];
  for (let i = 0; plan.length < size; i++) plan.push(order[i % order.length]);
  return plan;
}

/** A Review Orbit answer: counts toward today's cap, and a right answer restores the star. */
export function reviewAnswer(id: string, ok: boolean, now = Date.now()) {
  const s = save();
  const day = dayKey(now);
  if (s.review.day !== day) s.review = { day, done: 0 };
  s.review.done++;
  const p = peekProg(id);
  if (p && p.stars >= 1) p.rv = afterReview(reviewOf(id, now), ok, now);
  persist();
}
