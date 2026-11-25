/**
 * The K-12 dependency graph: prerequisites (hard edges), related links
 * (soft edges) and big-idea threads. Provides unlock logic, learning paths
 * and recommendations, all driven by what the learner knows: concepts with
 * earned stars, and concepts the placement check assumed known.
 */
import { CONCEPTS } from '../data/curriculum';
import { THREADS } from '../data/threads';
import type { Concept, DomainId, Thread } from '../data/types';
import { peekProg, save, stars } from '../core/state';
import { ASSUMED_KNOW, decayed, firstReview, seedEstimate, startEstimate } from '../game/memory';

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

/** Mastered: at least one star earned on the concept's quest. */
export const mastered = (id: string) => stars(id) >= 1;
/** Assumed known: the placement check inferred it, and no star has been earned yet. */
export const assumed = (id: string) => !mastered(id) && !!peekProg(id)?.assumed;
/** Known: mastered or assumed known. Availability, paths and recommendations go by this. */
export const known = (id: string) => mastered(id) || assumed(id);

/**
 * The mastery estimate: the probability (0–1) that the learner knows `id`
 * right now. Earned stars decay with time away (the forgetting curve); a
 * concept never answered starts from the learner's grade.
 */
export function estimate(id: string, now = Date.now()): number {
  const p = peekProg(id);
  // A star with no stored schedule yet reviews from its last play (as `reviewOf` seeds it).
  const rv = p && p.stars >= 1 ? (p.rv ?? firstReview(p.stars, p.last || now)) : undefined;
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

export type NodeStatus = 'mastered' | 'assumed' | 'available' | 'locked';
export function status(id: string): NodeStatus {
  if (mastered(id)) return 'mastered';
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
 * Recommended next quests. Repair steps come first (the weakest prerequisite
 * of a concept just failed). Then available concepts that are not known yet,
 * ranked by readiness, distance from the learner's grade (slightly worse when
 * ahead), measured gaps below the grade, and how much each one unlocks.
 */
export function recommendations(limit = 8, now = Date.now()): Concept[] {
  const g = save().profile?.grade ?? 0;
  const repair = repairSteps(now).map((r) => byId.get(r.id)!);
  const list = CONCEPTS.filter((c) => !known(c.id) && isAvailable(c.id) && !repair.includes(c));
  const score = (c: Concept) => {
    const readiness = c.prereqs.every((p) => known(p)) ? 0 : 3;
    const dist = Math.abs(c.grade - g) + (c.grade > g ? 0.5 : 0);
    const know = peekProg(c.id)?.know;
    const gap = c.grade < g && know !== undefined && know < 0.5 ? -1 : 0;
    const unlockPower = -(dependents.get(c.id)?.length ?? 0) * 0.15;
    return readiness + dist + gap + unlockPower + (topoIndex.get(c.id) ?? 0) / 10000;
  };
  return [...repair, ...list.sort((a, b) => score(a) - score(b))].slice(0, limit);
}

/** Concepts that just became available because `id` was mastered. */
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
  const done = list.filter((c) => mastered(c.id)).length;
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
