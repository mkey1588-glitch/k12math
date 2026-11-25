/**
 * The K-12 dependency graph: prerequisites (hard edges), related links
 * (soft edges) and big-idea threads. Provides unlock logic, learning paths
 * and recommendations.
 */
import { CONCEPTS } from '../data/curriculum';
import { THREADS } from '../data/threads';
import type { Concept, DomainId, Thread } from '../data/types';
import { save, stars } from '../core/state';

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

export const mastered = (id: string) => stars(id) >= 1;

export function isAvailable(id: string): boolean {
  const c = byId.get(id);
  if (!c) return false;
  const s = save();
  if (s.settings.freeRoam) return true;
  if (s.profile && c.grade <= s.profile.grade) return true;
  return c.prereqs.every((p) => !byId.has(p) || mastered(p));
}

export type NodeStatus = 'mastered' | 'available' | 'locked';
export function status(id: string): NodeStatus {
  if (mastered(id)) return 'mastered';
  return isAvailable(id) ? 'available' : 'locked';
}

/** Everything still to learn on the way to `id`, in a valid learning order. */
export function pathTo(id: string): string[] {
  const need = [...ancestors(id)].filter((a) => !mastered(a));
  if (!mastered(id)) need.push(id);
  return need.sort((a, b) => (topoIndex.get(a) ?? 0) - (topoIndex.get(b) ?? 0));
}

/** Prerequisites that are not mastered yet (direct). */
export function missingPrereqs(id: string): string[] {
  return (byId.get(id)?.prereqs ?? []).filter((p) => byId.has(p) && !mastered(p));
}

/** Recommended next quests: available, not mastered, close to the learner's grade. */
export function recommendations(limit = 8): Concept[] {
  const g = save().profile?.grade ?? 0;
  const list = CONCEPTS.filter((c) => !mastered(c.id) && isAvailable(c.id));
  const score = (c: Concept) => {
    const readiness = c.prereqs.every((p) => mastered(p)) ? 0 : 3;
    const dist = Math.abs(c.grade - g) + (c.grade > g ? 0.5 : 0);
    const unlockPower = -(dependents.get(c.id)?.length ?? 0) * 0.15;
    return readiness + dist + unlockPower + (topoIndex.get(c.id) ?? 0) / 10000;
  };
  return list.sort((a, b) => score(a) - score(b)).slice(0, limit);
}

/** Concepts that just became available because `id` was mastered. */
export function newlyUnlockedBy(id: string): Concept[] {
  return (dependents.get(id) ?? [])
    .map((d) => byId.get(d)!)
    .filter((d) => d && !mastered(d.id) && d.prereqs.every((p) => !byId.has(p) || mastered(p)));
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
  const starsSum = list.reduce((s, c) => s + stars(c.id), 0);
  return { total: list.length, done, stars: starsSum, pct: list.length ? done / list.length : 0 };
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
