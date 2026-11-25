import { beforeEach, describe, expect, it } from 'vitest';
import { save } from '../src/core/state';
import { ALL, DEPTH, ancestors, byId, dependents, isAvailable, mastered, newlyUnlockedBy, pathTo, recommendations } from '../src/graph/graph';
import { freshSave, learner, master } from './helpers';

const deepest = [...DEPTH.entries()].sort((a, b) => b[1] - a[1])[0][0];

beforeEach(freshSave);

describe('isAvailable', () => {
  it('is false for an unknown concept', () => {
    expect(isAvailable('no-such-concept')).toBe(false);
  });

  it('opens starting points (no prerequisites) for everyone', () => {
    const roots = ALL.filter((c) => c.prereqs.length === 0);
    expect(roots.length).toBeGreaterThan(0);
    for (const c of roots) expect(isAvailable(c.id)).toBe(true);
  });

  it('locks a concept above the learner’s grade until every prerequisite is mastered', () => {
    // k-decompose builds on both k-add and k-sub.
    expect(byId.get('k-decompose')!.prereqs).toEqual(['k-add', 'k-sub']);
    expect(isAvailable('k-decompose')).toBe(false);
    master(['k-add']);
    expect(isAvailable('k-decompose')).toBe(false);
    master(['k-sub']);
    expect(isAvailable('k-decompose')).toBe(true);
  });

  it('opens everything at or below the learner’s grade, mastered or not', () => {
    learner(3);
    for (const c of ALL.filter((x) => x.grade <= 3)) expect(isAvailable(c.id), c.id).toBe(true);
    const ahead = ALL.find((c) => c.grade === 4 && c.prereqs.length > 0)!;
    expect(isAvailable(ahead.id)).toBe(false);
  });

  it('opens a concept above the learner’s grade once its prerequisites have stars', () => {
    learner(3);
    const ahead = ALL.find((c) => c.grade === 4 && c.prereqs.length > 0)!;
    master(ahead.prereqs);
    expect(isAvailable(ahead.id)).toBe(true);
  });

  it('opens every concept in Free Roam', () => {
    save().settings.freeRoam = true;
    for (const c of ALL) expect(isAvailable(c.id), c.id).toBe(true);
  });
});

describe('pathTo', () => {
  it('lists every unmastered ancestor and then the target', () => {
    const path = pathTo(deepest);
    expect(path.at(-1)).toBe(deepest);
    expect(new Set(path)).toEqual(new Set([...ancestors(deepest), deepest]));
    // The longest prerequisite chain fits inside the path, and nothing repeats.
    expect(path.length).toBeGreaterThanOrEqual(DEPTH.get(deepest)! + 1);
    expect(new Set(path).size).toBe(path.length);
  });

  it('always puts a prerequisite before the concepts that need it', () => {
    for (const c of ALL) {
      const path = pathTo(c.id);
      const at = new Map(path.map((id, i) => [id, i]));
      for (const id of path) {
        for (const p of byId.get(id)!.prereqs) {
          if (at.has(p)) expect(at.get(p)!, `${p} before ${id} on the way to ${c.id}`).toBeLessThan(at.get(id)!);
        }
      }
    }
  });

  it('skips mastered concepts, including a mastered target', () => {
    const before = pathTo(deepest);
    const skip = before.slice(0, 5);
    master(skip);
    const after = pathTo(deepest);
    for (const id of skip) expect(after).not.toContain(id);
    expect(after.length).toBe(before.length - skip.length);
    master([deepest]);
    expect(pathTo(deepest)).not.toContain(deepest);
  });

  it('is just the concept itself for a starting point', () => {
    expect(pathTo('k-count')).toEqual(['k-count']);
    master(['k-count']);
    expect(pathTo('k-count')).toEqual([]);
  });
});

describe('recommendations', () => {
  it('returns at most `limit` concepts, 8 by default', () => {
    learner(5);
    expect(recommendations().length).toBe(8);
    expect(recommendations(3).length).toBe(3);
  });

  it('only recommends available concepts that are not mastered yet', () => {
    learner(2);
    master(['k-count', 'k-add', 'k-sub', 'g1-addsub20']);
    for (const c of recommendations(40)) {
      expect(isAvailable(c.id), c.id).toBe(true);
      expect(mastered(c.id), c.id).toBe(false);
    }
  });

  it('drops a concept from the list once it is mastered', () => {
    learner(0);
    const first = recommendations(1)[0];
    master([first.id]);
    expect(recommendations(40).map((c) => c.id)).not.toContain(first.id);
  });

  it('ranks ready concepts (all prerequisites mastered) above unready ones in the same grade', () => {
    learner(0);
    master(['k-count']);
    const list = recommendations(40).filter((c) => c.grade === 0);
    const ready = list.map((c) => c.prereqs.every((p) => mastered(p)));
    const firstUnready = ready.indexOf(false);
    expect(firstUnready).toBeGreaterThan(0);
    expect(ready.slice(firstUnready)).not.toContain(true);
  });

  it('starts with the learner’s own grade once the earlier grades are mastered', () => {
    learner(3);
    master(ALL.filter((c) => c.grade < 3).map((c) => c.id));
    const recs = recommendations(8);
    expect(recs[0].grade).toBe(3);
    for (const c of recs) expect(c.grade).toBeGreaterThanOrEqual(3);
  });
});

describe('newlyUnlockedBy', () => {
  it('announces dependents whose last missing prerequisite was just mastered', () => {
    master(['k-count']);
    const ids = newlyUnlockedBy('k-count').map((c) => c.id);
    const expected = (dependents.get('k-count') ?? []).filter((d) => byId.get(d)!.prereqs.every((p) => p === 'k-count'));
    expect(ids.sort()).toEqual(expected.sort());
    expect(ids).toContain('k-add');
  });

  it('waits until every prerequisite is mastered', () => {
    master(['k-count', 'k-add']);
    expect(newlyUnlockedBy('k-add').map((c) => c.id)).not.toContain('k-decompose');
    master(['k-sub']);
    expect(newlyUnlockedBy('k-sub').map((c) => c.id)).toContain('k-decompose');
  });

  it('leaves out dependents that are already mastered', () => {
    master(['k-count', 'k-add']);
    expect(newlyUnlockedBy('k-count').map((c) => c.id)).not.toContain('k-add');
  });

  it('is empty for a concept nothing depends on', () => {
    const leaf = ALL.find((c) => (dependents.get(c.id) ?? []).length === 0)!;
    master([leaf.id]);
    expect(newlyUnlockedBy(leaf.id)).toEqual([]);
  });
});
