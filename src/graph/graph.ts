/**
 * The K-12 dependency graph: prerequisites (hard edges), related links
 * (soft edges) and big-idea threads. Provides unlock logic, learning paths
 * and recommendations. Unlocking goes by game progress: concepts with an
 * earned star, and concepts the placement check assumed known. Course mastery
 * (the evidence-based learning state, `game/evidence.ts`) decides what is
 * worth reviewing and what the profile calls mastered.
 */
import { CONCEPTS } from '../data/curriculum';
import { THREADS } from '../data/threads';
import type { Concept, DomainId, Thread } from '../data/types';
import { peekProg, save, stars } from '../core/state';
import { ASSUMED_KNOW, decayed, firstReview, seedEstimate, startEstimate } from '../game/memory';
import { learnState, type LearnState } from '../game/evidence';

export const ALL = CONCEPTS;
export const byId = new Map<string, Concept>(CONCEPTS.map((c) => [c.id, c]));
export const dependents = new Map<string, string[]>();
const relatedMap = new Map<string, Set<string>>();

for (const c of CONCEPTS) {
  dependents.set(c.id, dependents.get(c.id) ?? []);
  for (const p of c.prereqs) {
    if (!dependents.has(p)) dependents.set(p, []);
    dependents.get(p)!.push(c.id);
  }
  for (const r of c.related) {
    if (!relatedMap.has(c.id)) relatedMap.set(c.id, new Set());
    if (!relatedMap.has(r)) relatedMap.set(r, new Set());
    relatedMap.get(c.id)!.add(r);
    relatedMap.get(r)!.add(c.id);
  }
}

export function get(id: string): Concept | undefined {
  return byId.get(id);
}

export function related(id: string): string[] {
  return [...(relatedMap.get(id) ?? [])].filter((x) => byId.has(x));
}

export function ancestors(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [...(byId.get(id)?.prereqs ?? [])];
  while (stack.length) {
    const x = stack.pop()!;
    if (out.has(x) || !byId.has(x)) continue;
    out.add(x);
    stack.push(...byId.get(x)!.prereqs);
  }
  return out;
}

export function descendants(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [...(dependents.get(id) ?? [])];
  while (stack.length) {
    const x = stack.pop()!;
    if (out.has(x)) continue;
    out.add(x);
    stack.push(...(dependents.get(x) ?? []));
  }
  return out;
}

/** Topological order (Kahn), ties broken by grade then domain. */
export const TOPO: string[] = (() => {
  const indeg = new Map<string, number>();
  for (const c of CONCEPTS) indeg.set(c.id, c.prereqs.filter((p) => byId.has(p)).length);
  const ready = CONCEPTS.filter((c) => indeg.get(c.id) === 0);
  const out: string[] = [];
  const key = (c: Concept) => c.grade * 100 + CONCEPTS.indexOf(c) / 1000;
  while (ready.length) {
    ready.sort((a, b) => key(a) - key(b));
    const c = ready.shift()!;
    out.push(c.id);
    for (const d of dependents.get(c.id) ?? []) {
      const n = (indeg.get(d) ?? 0) - 1;
      indeg.set(d, n);
      if (n === 0) ready.push(byId.get(d)!);
    }
  }
  return out;
})();
const topoIndex = new Map(TOPO.map((id, i) => [id, i]));

/** Longest prerequisite chain length below each concept. */
export const DEPTH = new Map<string, number>();
for (const id of TOPO) {
  const c = byId.get(id)!;
  DEPTH.set(id, c.prereqs.length ? 1 + Math.max(...c.prereqs.filter((p) => byId.has(p)).map((p) => DEPTH.get(p) ?? 0)) : 0);
}

/**
 * Earned: at least one star on the concept's quest. This is game progress
 * (it lights the star and unlocks what builds on it), not course mastery:
 * a 4 out of 6 quest earns a star but leaves the concept "learning".
 */
export const earned = (id: string) => stars(id) >= 1;
/** Assumed known: the placement check inferred it, and no star has been earned yet. */
export const assumed = (id: string) => !earned(id) && !!peekProg(id)?.assumed;
/** Known: earned or assumed known. Availability and learning paths go by this. */
export const known = (id: string) => earned(id) || assumed(id);
/** Course mastery: the learning state from the evidence (new, learning, practiced, mastered). */
export const learnStateOf = (id: string): LearnState => learnState(peekProg(id));
/** Mastered for the course: practiced alone and confirmed by a later review. */
export const mastered = (id: string) => learnStateOf(id) === 'mastered';

/**
 * The mastery estimate: the probability (0–1) that the learner knows `id`
 * right now. Earned stars decay with time away (the forgetting curve); a
 * concept never answered starts from the learner's grade.
 */
export function estimate(id: string, now = Date.now()): number {
  const p = peekProg(id);
  // A star with no stored schedule yet reviews from its last play (as `reviewOf` seeds it);
  // a concept practiced alone has a schedule of its own.
  const rv = p ? (p.rv ?? (p.stars >= 1 ? firstReview(p.stars, p.last || now) : undefined)) : undefined;
  if (p?.know !== undefined) return decayed(p.know, p.knowAt ?? now, rv, now);
  if (p && p.stars >= 1) return seedEstimate(p)!;
  if (p?.assumed) return ASSUMED_KNOW;
  return startEstimate(byId.get(id)?.grade ?? 0, save().profile?.grade ?? 0);
}

export function isAvailable(id: string): boolean {
  const c = byId.get(id);
  if (!c) return false;
  const s = save();
  if (s.settings.freeRoam) return true;
  if (s.profile && c.grade <= s.profile.grade) return true;
  return c.prereqs.every((p) => !byId.has(p) || known(p));
}

export type NodeStatus = 'earned' | 'assumed' | 'available' | 'locked';
export function status(id: string): NodeStatus {
  if (earned(id)) return 'earned';
  if (assumed(id)) return 'assumed';
  return isAvailable(id) ? 'available' : 'locked';
}

/** Everything still to learn on the way to `id`, in a valid learning order (known concepts are skipped). */
export function pathTo(id: string): string[] {
  const need = [...ancestors(id)].filter((a) => !known(a));
  if (!known(id)) need.push(id);
  return need.sort((a, b) => (topoIndex.get(a) ?? 0) - (topoIndex.get(b) ?? 0));
}

/** Prerequisites that are not known yet (direct). */
export function missingPrereqs(id: string): string[] {
  return (byId.get(id)?.prereqs ?? []).filter((p) => byId.has(p) && !known(p));
}

/** Below this estimate a prerequisite is worth strengthening before retrying what builds on it. */
export const WEAK_BELOW = 0.9;

/**
 * The direct prerequisite of `id` the learner is least sure of (lowest
 * estimate, ties to the earlier one), or undefined when every prerequisite
 * is solid. After a failed quest this is where to go first.
 */
export function weakestPrereq(id: string, now = Date.now()): Concept | undefined {
  let best: Concept | undefined;
  let low = WEAK_BELOW;
  for (const p of byId.get(id)?.prereqs ?? []) {
    const c = byId.get(p);
    if (!c) continue;
    const e = estimate(p, now);
    if (e < low || (e === low && best && (topoIndex.get(p) ?? 0) < (topoIndex.get(best.id) ?? 0))) {
      best = c;
      low = e;
    }
  }
  return best;
}

/**
 * Repair steps: for the concepts most recently tried without earning a star
 * (newest first, at most three), their weakest prerequisite.
 */
export function repairSteps(now = Date.now()): { id: string; for: string }[] {
  const s = save();
  const struggling = Object.entries(s.progress)
    .filter(([id, p]) => byId.has(id) && p.plays > 0 && p.stars === 0 && !p.assumed)
    .sort((a, b) => b[1].last - a[1].last)
    .slice(0, 3);
  const out: { id: string; for: string }[] = [];
  for (const [id] of struggling) {
    const w = weakestPrereq(id, now);
    if (w && isAvailable(w.id) && !out.some((r) => r.id === w.id)) out.push({ id: w.id, for: id });
  }
  return out;
}

/**
 * At or above this estimate, a prerequisite the learner has not played yet is
 * probably known: it does not hold back a recommendation the way an unknown
 * one does. A concept from an earlier grade starts at 0.75 (the starting
 * estimate's ceiling, memory.ts), one from the learner's own grade at 0.38.
 */
export const LIKELY_AT = 0.7;

/** How far the learner is from ready for `c`: 0 when every prerequisite is known, a little for each one that is only probably known, 3 when one is probably not known. */
function readinessCost(c: Concept, now: number): number {
  let soft = 0;
  for (const p of c.prereqs) {
    if (!byId.has(p) || known(p)) continue;
    if (estimate(p, now) < LIKELY_AT) return 3;
    soft++;
  }
  return 0.4 * soft;
}

/**
 * Recommended next quests. Repair steps come first (the weakest prerequisite
 * of a concept just failed). Then available concepts that are not known yet,
 * ranked by readiness (a prerequisite from an earlier grade that a new
 * learner has probably seen counts as nearly ready), distance from the
 * learner's grade (slightly worse when ahead), measured gaps below the grade,
 * and how much each one unlocks.
 */
export function recommendations(limit = 8, now = Date.now()): Concept[] {
  const g = save().profile?.grade ?? 0;
  const repair = repairSteps(now).map((r) => byId.get(r.id)!);
  const list = CONCEPTS.filter((c) => !known(c.id) && isAvailable(c.id) && !repair.includes(c));
  const score = (c: Concept) => {
    const readiness = readinessCost(c, now);
    const dist = Math.abs(c.grade - g) + (c.grade > g ? 0.5 : 0);
    const know = peekProg(c.id)?.know;
    const gap = c.grade < g && know !== undefined && know < 0.5 ? -1 : 0;
    const unlockPower = -(dependents.get(c.id)?.length ?? 0) * 0.15;
    return readiness + dist + gap + unlockPower + (topoIndex.get(c.id) ?? 0) / 10000;
  };
  return [...repair, ...list.sort((a, b) => score(a) - score(b))].slice(0, limit);
}

/** Why a prerequisite is worth reviewing before a lesson. */
export type ReviewWhy = 'due' | 'new' | 'learning' | 'weak';
export interface ReviewPick {
  id: string;
  why: ReviewWhy;
}

/** How a prerequisite pick is described next to its name. */
export const REVIEW_WHY: Record<ReviewWhy, string> = {
  due: 'its review is due',
  new: 'not started yet',
  learning: 'still learning it',
  weak: 'worth a quick refresh',
};

/**
 * The one or two prerequisites of `id` most worth reviewing first. Direct
 * prerequisites come before older ones (their own prerequisites are used only
 * when the direct ones leave room), and among them the least secure first
 * (lowest estimate, ties in learning order). A prerequisite is left out when
 * the learner very probably knows it: an estimate of WEAK_BELOW or more, or
 * practiced or mastered, with no review due.
 */
export function prereqsToReview(id: string, limit = 2, now = Date.now()): ReviewPick[] {
  const rvDue = (p: string) => {
    const pr = peekProg(p);
    return !!pr?.rv && now >= pr.rv.due;
  };
  const why = (p: string): ReviewWhy | null => {
    const st = learnStateOf(p);
    const e = estimate(p, now);
    if (rvDue(p)) return 'due';
    if (st === 'practiced' || st === 'mastered' || e >= WEAK_BELOW) return null;
    if (st === 'learning') return 'learning';
    // Known, or probably known from an earlier grade: a quick refresh. Otherwise: not started yet.
    return known(p) || e >= LIKELY_AT ? 'weak' : 'new';
  };
  const rank = (ids: string[]) =>
    ids
      .map((p) => ({ id: p, why: why(p), e: estimate(p, now) }))
      .filter((x): x is { id: string; why: ReviewWhy; e: number } => x.why !== null)
      .sort((a, b) => a.e - b.e || (topoIndex.get(a.id) ?? 0) - (topoIndex.get(b.id) ?? 0));
  const direct = (byId.get(id)?.prereqs ?? []).filter((p) => byId.has(p));
  const older = [...new Set(direct.flatMap((p) => byId.get(p)!.prereqs))].filter((p) => byId.has(p) && !direct.includes(p));
  return [...rank(direct), ...rank(older)].slice(0, limit).map(({ id: p, why: w }) => ({ id: p, why: w }));
}

/**
 * The placement check's suggested starting lesson (the first concept on its
 * frontier), while it has no star yet. Undefined without a placement check.
 */
export function placementStart(): Concept | undefined {
  const id = save().placement?.start;
  return id && byId.has(id) && !earned(id) ? byId.get(id) : undefined;
}

/**
 * The lesson to feature for a learner who has just chosen a grade (and taken
 * or skipped the placement check): the placement check's starting lesson when
 * there is one, otherwise the top recommendation; a short reason in plain
 * words; and the prerequisites worth reviewing first.
 */
export function firstLesson(now = Date.now()): { concept: Concept; reason: string; review: ReviewPick[] } | undefined {
  const c = placementStart() ?? recommendations(1, now)[0];
  if (!c) return undefined;
  return { concept: c, reason: lessonReason(c, now), review: prereqsToReview(c.id, 2, now) };
}

const listWords = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** One or two sentences on why `c` is a good next lesson. */
export function lessonReason(c: Concept, now = Date.now()): string {
  const s = save();
  const g = s.profile?.grade ?? 0;
  const gradeName = c.grade === 0 ? 'Kindergarten' : c.grade <= 8 ? `Grade ${c.grade}` : 'high school';
  const level = c.grade === g ? `a ${gradeName} idea, right at your level` : c.grade < g ? `a ${gradeName} idea that the rest of your grade builds on` : `a ${gradeName} idea, one step ahead`;
  const pre = c.prereqs.filter((p) => byId.has(p));
  const sure = pre.filter((p) => known(p) || estimate(p, now) >= LIKELY_AT).map((p) => `“${byId.get(p)!.title}”`);
  const opens = dependents.get(c.id)?.length ?? 0;
  const first = `${s.placement ? 'Your placement check says you are ready: it is' : 'It is'} ${level}.`;
  const second = !pre.length
    ? 'It needs nothing before it.'
    : sure.length === pre.length
      ? `It builds on ${listWords(sure)}, which you most likely know${opens ? `, and opens the way to ${opens} more` : ''}.`
      : `It builds on ideas worth a quick look first${opens ? `, and opens the way to ${opens} more` : ''}.`;
  return `${first} ${second}`;
}

/** Concepts that just became available because `id` was earned. */
export function newlyUnlockedBy(id: string): Concept[] {
  return (dependents.get(id) ?? [])
    .map((d) => byId.get(d)!)
    .filter((d) => d && !known(d.id) && d.prereqs.every((p) => !byId.has(p) || known(p)));
}

export function threadsOf(id: string): Thread[] {
  return THREADS.filter((t) => t.steps.includes(id));
}

export function byGrade(g: number): Concept[] {
  return CONCEPTS.filter((c) => c.grade === g);
}
export function byDomain(d: DomainId): Concept[] {
  return CONCEPTS.filter((c) => c.domain === d);
}

export function gradeProgress(g: number) {
  const list = byGrade(g);
  const done = list.filter((c) => earned(c.id)).length;
  const assumedN = list.filter((c) => assumed(c.id)).length;
  const starsSum = list.reduce((s, c) => s + stars(c.id), 0);
  return { total: list.length, done, assumed: assumedN, stars: starsSum, pct: list.length ? done / list.length : 0 };
}

export function domainProgress(d: DomainId) {
  const list = byDomain(d);
  const starsSum = list.reduce((s, c) => s + stars(c.id), 0);
  return { total: list.length, stars: starsSum, pct: list.length ? starsSum / (list.length * 3) : 0 };
}

/** Integrity checks used by `npm run qa` and the dev console. */
export function validateGraph(): string[] {
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const c of CONCEPTS) {
    if (seen.has(c.id)) errs.push(`duplicate id ${c.id}`);
    seen.add(c.id);
    for (const p of c.prereqs) {
      if (!byId.has(p)) errs.push(`${c.id}: missing prereq ${p}`);
      else if (byId.get(p)!.grade > c.grade) errs.push(`${c.id}: prereq ${p} is in a later grade`);
    }
    for (const r of c.related) if (!byId.has(r)) errs.push(`${c.id}: missing related ${r}`);
    c.lenses.forEach((l, i) => {
      if (l.w !== undefined && !c.explore[l.w]) errs.push(`${c.id}: lens ${i} points to missing widget ${l.w}`);
    });
    if (c.lenses.length < 3) errs.push(`${c.id}: fewer than 3 explanatory lenses`);
    if (!c.explore.length) errs.push(`${c.id}: no interactive`);
  }
  if (TOPO.length !== CONCEPTS.length) errs.push(`cycle detected: topo ${TOPO.length} of ${CONCEPTS.length}`);
  for (const t of THREADS) for (const s of t.steps) if (!byId.has(s)) errs.push(`thread ${t.id}: missing step ${s}`);
  return errs;
}
