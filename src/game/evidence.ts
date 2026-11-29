/**
 * Course mastery from evidence, as pure functions with no game state.
 *
 * Stars and XP say how a quest went: they are game performance, and they
 * still unlock what a concept leads to. Mastery is a separate learning record
 * for each concept, built only from answers that show what the learner can do:
 *  - independent answers: right on the first try, with no hint, outside a
 *    correction (`help: 'none'`);
 *  - helped answers: right after a hint (`'hint'`), or while correcting a
 *    mistake with a guided model or a diagnostic question (`'guided'`);
 *  - follow-up evidence: an independent right answer given when the concept's
 *    spaced review was due, at least FOLLOW_UP_GAP after it was practiced.
 * The BKT estimate (`memory.ts`) is still updated by every first-try answer;
 * a hint makes a right answer weaker evidence there, and guided steps leave
 * it alone.
 *
 * States, in order (see docs/MASTERY.md for the transitions):
 *   new        nothing answered yet
 *   learning   started: answers or a finished quest, but not yet enough
 *              independent evidence (a 4 out of 6 quest usually stays here)
 *   practiced  SOLO_MIN or more independent right answers and an estimate of
 *              PRACTICED_AT or more: done alone, waiting for a follow-up review
 *   mastered   practiced, then confirmed by an independent right answer when
 *              its review was due, with no failed review since
 * "Review due" is shown on top of a state when its spaced review falls due.
 */
import type { ConceptProgress } from '../core/save';
import { DAY, seedEstimate } from './memory';

/** How an answer was given: alone, after a hint, or in a guided correction. */
export type Help = 'none' | 'hint' | 'guided';

export interface Evidence {
  /** Right answers on the first try with no help. */
  solo: number;
  /** Right answers after a hint, or in a guided correction. */
  helped: number;
  /** Wrong first tries (guided correction steps are practice and do not count). */
  missed: number;
  /** Independent right answers given while the concept's review was due. */
  later: number;
  /** When the concept last became practiced (0: before evidence was kept). Cleared by a lapse. */
  practicedAt?: number;
  /** The last follow-up review answered right on its own (ms). */
  confirmedAt?: number;
  /** The last follow-up review missed (ms). */
  lapsedAt?: number;
  /** Carried over from a save made before evidence was kept: the state came from its stars and reviews. */
  legacy?: boolean;
  /** When this record last changed (ms), to merge two copies of one explorer. */
  at: number;
}

export type LearnState = 'new' | 'learning' | 'practiced' | 'mastered';

/** Independent right answers needed before a concept counts as practiced. */
export const SOLO_MIN = 3;
/** Estimate needed, after an independent right answer, to count as practiced. */
export const PRACTICED_AT = 0.85;
/** Misses outside a review take practice (and mastery) away once the estimate falls below this. */
export const SLIPPED_BELOW = 0.6;
/** A follow-up review confirms practice only this long after it (so never in the same sitting). */
export const FOLLOW_UP_GAP = 20 * 3_600_000;

export const LEARN_STATES: readonly LearnState[] = ['new', 'learning', 'practiced', 'mastered'];

/** How each state is named for learners and adults. */
export const STATE_INFO: Record<LearnState, { label: string; icon: string; desc: string }> = {
  new: { label: 'Not started', icon: '○', desc: 'No answers yet.' },
  learning: { label: 'Learning', icon: '◔', desc: 'Started. More answers on your own will make it stick.' },
  practiced: { label: 'Practiced', icon: '◑', desc: 'Done on your own. A review on a later day will confirm it.' },
  mastered: { label: 'Mastered', icon: '●', desc: 'Done on your own and remembered in a later review.' },
};

export function emptyEvidence(now: number): Evidence {
  return { solo: 0, helped: 0, missed: 0, later: 0, at: now };
}

export interface AnswerEvidence {
  ok: boolean;
  help: Help;
  /** The concept's estimate after this answer (BKT), or before it for guided steps. */
  know: number;
  /** The concept's spaced review was due when the answer was given. */
  due: boolean;
}

/** The evidence after one answer. Returns a new record; `ev` is not changed. */
export function noteAnswer(ev: Evidence | undefined, a: AnswerEvidence, now: number): Evidence {
  const e: Evidence = { ...(ev ?? emptyEvidence(now)), at: now };
  if (a.help === 'guided') {
    // Practice with the model in front of you: it counts as help, never as a miss or as mastery.
    if (a.ok) e.helped++;
    return e;
  }
  if (!a.ok) e.missed++;
  else if (a.help === 'hint') e.helped++;
  else {
    e.solo++;
    if (a.due) e.later++;
  }
  if (a.due) {
    if (a.ok && a.help === 'none') {
      // A follow-up review answered alone, a sitting (or more) after the concept was practiced.
      if (e.practicedAt !== undefined && now - e.practicedAt >= FOLLOW_UP_GAP) e.confirmedAt = now;
    } else if (!a.ok) {
      // A missed review: practice and mastery go, and the concept is learning again.
      e.lapsedAt = now;
      delete e.practicedAt;
      delete e.confirmedAt;
    }
  } else if (!a.ok && a.know < SLIPPED_BELOW) {
    delete e.practicedAt;
    delete e.confirmedAt;
  }
  if (a.ok && a.help === 'none' && e.practicedAt === undefined && e.solo >= SOLO_MIN && a.know >= PRACTICED_AT) e.practicedAt = now;
  return e;
}

/** A concept's learning state from its progress entry. */
export function learnState(p: ConceptProgress | undefined): LearnState {
  const e = p?.ev;
  if (e?.practicedAt !== undefined) return e.confirmedAt !== undefined && e.confirmedAt > e.practicedAt ? 'mastered' : 'practiced';
  if (!p) return 'new';
  if (e && e.solo + e.helped + e.missed > 0) return 'learning';
  return p.plays > 0 || p.stars > 0 ? 'learning' : 'new';
}

/**
 * Evidence for a concept from a save made before evidence was kept (save
 * version 1 or 2), so that earned stars keep their meaning without being
 * read as mastery:
 *  - stars with an estimate of PRACTICED_AT or more → practiced (2 and 3 stars
 *    from version 1 saves are seeded at 0.88 and 0.95; 1 star at 0.8 stays learning);
 *  - and a review schedule that went past the interval its stars started at
 *    (a review was passed when due) → mastered, confirmed at that review;
 *  - any other play → learning.
 * Stars, XP and badges are not touched. Returns undefined when nothing was played.
 */
export function legacyEvidence(p: ConceptProgress, now: number): Evidence | undefined {
  if (!(p.plays > 0 || p.stars > 0)) return undefined;
  const e: Evidence = { ...emptyEvidence(p.knowAt ?? (p.last || now)), legacy: true };
  const know = p.know ?? seedEstimate(p) ?? 0;
  if (p.stars >= 1 && know >= PRACTICED_AT) {
    e.practicedAt = 0;
    if (p.rv && p.rv.n > p.stars - 1) e.confirmedAt = Math.max(1, p.rv.at);
  }
  return e;
}

/** A progress entry's evidence counts are plausible (a damaged save cannot break the state). */
export function cleanEvidence(x: unknown, now: number): Evidence | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const r = x as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const t = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
  const e: Evidence = { solo: n(r.solo), helped: n(r.helped), missed: n(r.missed), later: n(r.later), at: t(r.at) ?? now };
  const practicedAt = t(r.practicedAt);
  const confirmedAt = t(r.confirmedAt);
  const lapsedAt = t(r.lapsedAt);
  if (practicedAt !== undefined) e.practicedAt = practicedAt;
  if (confirmedAt !== undefined) e.confirmedAt = confirmedAt;
  if (lapsedAt !== undefined) e.lapsedAt = lapsedAt;
  if (r.legacy === true) e.legacy = true;
  return e;
}

/** "in 2 days", "tomorrow", "today": when a review falls due, for the learning record. */
export function dueText(due: number, now: number): string {
  const days = Math.ceil((due - now) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
