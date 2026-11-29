/**
 * The mastery estimate, the learning record and spaced review, applied to the save.
 *  - `recordAnswer`: every answer in quests, Blitz, bosses, reviews and the
 *    placement check updates the concept's estimate (BKT) and its learning
 *    record (`evidence.ts`): alone, with a hint, or in a guided correction.
 *  - Earned stars dim along a forgetting curve, and so does the review of a
 *    concept practiced alone; the daily Review Orbit asks about 5 interleaved
 *    questions from the reviews that are due (at most 10 a day). A review
 *    answered alone is the follow-up evidence that turns practiced into mastered.
 */
import { prog, peekProg, save, persist } from '../core/state';
import { byId, estimate, earned } from '../graph/graph';
import { afterReview, bkt, dayKey, DOUBT_AT, firstReview, glow, guessFor, isDue, retention, schedule, SLIP, type ReviewState } from './memory';
import { learnState, noteAnswer, type Evidence, type Help, type LearnState } from './evidence';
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
  /**
   * How the answer was given: alone (the default), after a hint (a right
   * answer is weaker evidence), or in a guided correction (practice with the
   * model in front of you: it leaves the estimate alone).
   */
  help?: Help;
}

/** Update a concept's estimate and learning record after one answer. Returns the new estimate. */
export function recordAnswer(id: string, ok: boolean, o: AnswerInfo, now = Date.now()): number {
  if (!byId.has(id)) return 0;
  const help = o.help ?? 'none';
  const rv = reviewOf(id, now);
  const due = !!rv && isDue(rv, now);
  const before = estimate(id, now);
  const p = prog(id);
  if (help !== 'guided') {
    const guess = help === 'hint' ? Math.max(o.guess, 0.5) : o.guess;
    p.know = bkt(before, ok, guess, SLIP[o.level]);
    p.knowAt = now;
    // Evidence against an assumption retires it: the concept goes back on the learning path.
    if (p.assumed && p.know < DOUBT_AT) p.assumed = false;
  }
  // The placement check is a quick probe for a starting point: it sets the estimate and what is
  // assumed known, but adds nothing to the learning record (an "I don't know yet" is not a miss).
  if (o.source !== 'placement') {
    p.ev = noteAnswer(p.ev, { ok, help, know: help === 'guided' ? before : p.know!, due }, now);
    // Practiced alone, even without a star yet: the concept enters the review flow, a day from now.
    if (p.ev.practicedAt !== undefined && !p.rv) p.rv = schedule(0, now);
  }
  persist();
  return help === 'guided' ? before : p.know!;
}

/** `recordAnswer` for a rendered problem. */
export function recordProblem(id: string, p: Problem, ok: boolean, o: Omit<AnswerInfo, 'guess'>, now = Date.now()): number {
  return recordAnswer(id, ok, { ...o, guess: guessFor(p) }, now);
}

/**
 * The review schedule of a concept: of an earned star (seeded from its last
 * play when missing), or of a concept practiced alone. Undefined for a
 * concept with neither: it is not in the review flow yet.
 */
export function reviewOf(id: string, now = Date.now()): ReviewState | undefined {
  const p = peekProg(id);
  if (!p) return undefined;
  if (!p.rv && p.stars >= 1) p.rv = firstReview(p.stars, p.last || now);
  return p.rv;
}

/** A concept's course mastery for the screens: its learning state, whether a review is due, and when. */
export interface MasteryView {
  state: LearnState;
  due: boolean;
  /** When the next review falls due (ms), for a concept in the review flow. */
  dueAt?: number;
  ev?: Evidence;
}

export function masteryOf(id: string, now = Date.now()): MasteryView {
  const p = peekProg(id);
  const rv = reviewOf(id, now);
  return { state: learnState(p), due: !!rv && isDue(rv, now), dueAt: rv?.due, ev: p?.ev };
}

/** A quest run just ended: the first star starts the review clock, a replay counts as a review. */
export function noteQuestReview(id: string, prevStars: number, earned: number, now = Date.now()) {
  const p = prog(id);
  if (p.stars < 1) return;
  if (prevStars < 1) p.rv = firstReview(Math.max(1, earned), now);
  else p.rv = afterReview(reviewOf(id, now), earned >= 1, now, earned - 1);
}

/** True when a concept's review is due (an earned star fading, or a practiced concept to confirm). */
export function isFading(id: string, now = Date.now()): boolean {
  const rv = reviewOf(id, now);
  return !!rv && isDue(rv, now);
}

/** Brightness of a concept's star: 1 fresh (or no star), dimming as it fades. */
export function starGlow(id: string, now = Date.now()): number {
  return earned(id) ? glow(reviewOf(id, now), now) : 1;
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

/** Every concept whose review is due, most faded first (then lower grade first). */
export function fadingStars(now = Date.now()): string[] {
  return Object.keys(save().progress)
    .filter((id) => byId.has(id) && isFading(id, now))
    .sort((a, b) => retention(reviewOf(a, now)!, now) - retention(reviewOf(b, now)!, now) || byId.get(a)!.grade - byId.get(b)!.grade);
}

/** Today's review queue: reviews that are due, most faded first, capped by what is left of the daily budget. */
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

/**
 * A Review Orbit answer: counts toward today's cap and moves the review
 * schedule (a right answer restores the star and spaces the next review out,
 * a miss brings it back tomorrow). Record the answer itself first, with
 * `recordAnswer`, while the review is still due: that is what confirms
 * practice as mastery.
 */
export function reviewAnswer(id: string, ok: boolean, now = Date.now()) {
  const s = save();
  const day = dayKey(now);
  if (s.review.day !== day) s.review = { day, done: 0 };
  s.review.done++;
  const p = peekProg(id);
  if (p && (p.stars >= 1 || p.rv)) p.rv = afterReview(reviewOf(id, now), ok, now);
  persist();
}
