import { beforeEach, describe, expect, it } from 'vitest';
import { prog, save } from '../src/core/state';
import {
  ALL,
  DEPTH,
  ancestors,
  assumed,
  byId,
  dependents,
  estimate,
  gradeProgress,
  isAvailable,
  known,
  earned,
  missingPrereqs,
  newlyUnlockedBy,
  pathTo,
  recommendations,
  repairSteps,
  status,
  weakestPrereq,
} from '../src/graph/graph';
import { recordRun } from '../src/game/progression';
import { DAY } from '../src/game/memory';
import { assume, freshSave, learner, master, masterAt } from './helpers';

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
      expect(earned(c.id), c.id).toBe(false);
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
    const ready = list.map((c) => c.prereqs.every((p) => earned(p)));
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

describe('assumed known (placement)', () => {
  it('is a status of its own: known, but not mastered', () => {
    assume(['k-add']);
    expect(status('k-add')).toBe('assumed');
    expect(assumed('k-add')).toBe(true);
    expect(known('k-add')).toBe(true);
    expect(earned('k-add')).toBe(false);
    // Earning a star takes over from the assumption.
    master(['k-add']);
    expect(status('k-add')).toBe('earned');
    expect(assumed('k-add')).toBe(false);
  });

  it('counts as a met prerequisite for availability and unlocks', () => {
    expect(isAvailable('k-decompose')).toBe(false);
    assume(['k-add', 'k-sub']);
    expect(isAvailable('k-decompose')).toBe(true);
    expect(missingPrereqs('k-decompose')).toEqual([]);
    master(['k-count']);
    assume(['k-count-20']);
    expect(newlyUnlockedBy('k-count').map((c) => c.id)).not.toContain('k-count-20');
  });

  it('is skipped by learning paths, like mastered concepts', () => {
    const before = pathTo('g5-volume');
    const kg = before.filter((id) => byId.get(id)!.grade === 0);
    assume(kg);
    const after = pathTo('g5-volume');
    for (const id of kg) expect(after).not.toContain(id);
    expect(after.length).toBe(before.length - kg.length);
    assume(['g5-volume']);
    expect(pathTo('g5-volume')).not.toContain('g5-volume');
  });

  it('is never recommended', () => {
    learner(2);
    const first = recommendations(3).map((c) => c.id);
    assume(first);
    const recs = recommendations(40).map((c) => c.id);
    for (const id of first) expect(recs).not.toContain(id);
  });

  it('is counted per grade next to mastery', () => {
    master(['k-count']);
    assume(['k-add', 'k-sub']);
    expect(gradeProgress(0)).toMatchObject({ done: 1, assumed: 2 });
  });
});

describe('estimate', () => {
  it('starts from the learner’s grade for a concept never answered', () => {
    learner(4);
    expect(estimate('k-count')).toBeGreaterThan(estimate('g4-fracadd'));
    expect(estimate('g4-fracadd')).toBeGreaterThan(estimate('g7-volume'));
  });

  it('uses stars for a concept with no estimate stored, and assumes 0.85 for an assumed one', () => {
    master(['k-count'], 3);
    expect(estimate('k-count')).toBe(0.95);
    assume(['k-add']);
    expect(estimate('k-add')).toBe(0.85);
  });

  it('drops while an earned star fades', () => {
    const t = Date.now();
    masterAt(['k-count'], t);
    prog('k-count').know = 0.9;
    prog('k-count').knowAt = t;
    expect(estimate('k-count', t)).toBeCloseTo(0.9);
    expect(estimate('k-count', t + 2 * DAY)).toBeLessThan(0.5);
  });
});

describe('weakest prerequisite', () => {
  it('is the direct prerequisite with the lowest estimate', () => {
    learner(3);
    // g3-area builds on g3-mult and g2-shapes.
    prog('g3-mult').know = 0.4;
    prog('g2-shapes').know = 0.7;
    expect(weakestPrereq('g3-area')!.id).toBe('g3-mult');
    prog('g3-mult').know = 0.95;
    expect(weakestPrereq('g3-area')!.id).toBe('g2-shapes');
  });

  it('is none when every prerequisite is solid, or the concept has none', () => {
    prog('g3-mult').know = 0.95;
    prog('g2-shapes').know = 0.92;
    expect(weakestPrereq('g3-area')).toBeUndefined();
    expect(weakestPrereq('k-count')).toBeUndefined();
  });

  it('comes first in the recommendations after a failed quest', () => {
    learner(3);
    // (Multiplication as Equal Groups is also a new Grade 3 learner's first lesson: it builds only on Grade 2.)
    const before = repairSteps();
    recordRun({ id: 'g3-area', mode: 'quest', correct: 1, total: 6, failed: true, bestCombo: 1, level: 1 });
    const weak = weakestPrereq('g3-area')!;
    expect(weak.id).toBe('g3-mult'); // a Grade 3 learner is least sure of the Grade 3 prerequisite
    expect(repairSteps()).toEqual([{ id: 'g3-mult', for: 'g3-area' }]);
    expect(recommendations(1)[0].id).toBe('g3-mult');
    expect(before).toEqual([]);
    // Once the quest is passed, the repair step goes away.
    recordRun({ id: 'g3-area', mode: 'quest', correct: 6, total: 6, failed: false, bestCombo: 6, level: 1 });
    expect(repairSteps()).toEqual([]);
  });

  it('does not repeat a repair step that two failed quests share', () => {
    learner(3);
    prog('g3-mult').know = 0.2;
    for (const id of ['g3-div', 'g3-multprops']) recordRun({ id, mode: 'quest', correct: 0, total: 6, failed: true, bestCombo: 0, level: 1 });
    expect(repairSteps().map((r) => r.id)).toEqual(['g3-mult']);
  });
});
