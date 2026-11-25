import { beforeEach, describe, expect, it } from 'vitest';
import { ALL, TOPO, ancestors, assumed, byId, descendants, known, mastered, pathTo, recommendations, status } from '../src/graph/graph';
import { PLACEMENT_MAX, PLACEMENT_MIN, Placement, applyPlacement, clearPlacement, type PlacementResult } from '../src/game/placement';
import { guessFor } from '../src/game/memory';
import { Rng } from '../src/core/rng';
import { useRng } from '../src/challenges/problem';
import { save, stars } from '../src/core/state';
import { freshSave, learner, master } from './helpers';

const grade = (id: string) => byId.get(id)!.grade;
const sig = (z: number) => 1 / (1 + Math.exp(-z));

/**
 * Run a whole placement check. `answer` says how the learner answers each
 * concept: right, wrong, or "I don't know yet". Guess rates come from real
 * generated problems.
 */
function place(g: number, answer: (id: string, guess: number) => boolean | 'unsure', o: { mastered?: string[]; seed?: number } = {}) {
  const pl = new Placement(g, { mastered: o.mastered });
  const rng = new Rng(o.seed ?? 11);
  for (let i = 0; i < 40 && !pl.done; i++) {
    const id = pl.next()!;
    useRng(rng);
    const guess = guessFor(byId.get(id)!.gen(rng, 2));
    const a = answer(id, guess);
    pl.answer(id, a === true, guess, a === 'unsure');
  }
  return pl;
}

/** A learner who knows every concept below grade `g`, and nothing else. */
const atGrade = (g: number) => (id: string) => grade(id) < g;

beforeEach(freshSave);

describe('placement questions', () => {
  it.each([1, 3, 5, 8, 10, 12])('asks 10 to 15 questions, never the same concept twice (Grade %i)', (g) => {
    const pl = place(g, atGrade(g));
    expect(pl.answers.length).toBeGreaterThanOrEqual(PLACEMENT_MIN);
    expect(pl.answers.length).toBeLessThanOrEqual(PLACEMENT_MAX);
    expect(new Set(pl.answers.map((a) => a.id)).size).toBe(pl.answers.length);
  });

  it('never asks more than 15, whatever the answers', () => {
    const rng = new Rng(5);
    for (const g of [2, 4, 7, 9, 11]) {
      const pl = place(g, () => rng.chance(0.5), { seed: g });
      expect(pl.answers.length).toBeLessThanOrEqual(PLACEMENT_MAX);
      expect(pl.done).toBe(true);
    }
  });

  it('never asks about a concept that already has stars, and counts it as known', () => {
    const starred = ['g2-evenodd', 'g2-addsub100', 'g2-measure'];
    const pl = place(3, atGrade(3), { mastered: starred });
    for (const a of pl.answers) expect(starred).not.toContain(a.id);
    const r = pl.result();
    for (const id of starred) expect(r.known).not.toContain(id); // earned, not assumed
    for (const a of ancestors('g2-evenodd')) expect(r.known).toContain(a);
  });

  it('asks questions near the learner’s grade', () => {
    const pl = place(6, atGrade(6));
    for (const a of pl.answers) expect(Math.abs(grade(a.id) - 6)).toBeLessThanOrEqual(2);
  });

  it('a learner who misses at their grade is placed lower, and the check moves to easier grades', () => {
    const pl = place(5, atGrade(2));
    expect(pl.level()).toBeLessThan(3);
    expect(pl.answers.some((a) => grade(a.id) <= 2)).toBe(true);
    const r = pl.result();
    expect(r.known.filter((id) => grade(id) === 4)).toEqual([]);
  });

  it('a Kindergartner who misses the very first ideas finishes early, starting at the first stars', () => {
    const pl = place(0, () => 'unsure');
    expect(pl.answers.length).toBeLessThan(PLACEMENT_MIN); // nothing is left uncertain
    const r = pl.result();
    expect(r.known).toEqual([]);
    expect(r.frontier).toEqual(expect.arrayContaining(['k-count', 'k-shapes']));
  });
});

describe('knowledge-space inference', () => {
  it('a right answer is evidence that the concept’s ancestors are known', () => {
    const pl = new Placement(3);
    // g2-shapes is an ancestor of g3-area; g2-money (same grade) is not.
    expect(ancestors('g3-area').has('g2-shapes')).toBe(true);
    expect(ancestors('g3-area').has('g2-money')).toBe(false);
    const a0 = pl.prob('g2-shapes');
    const b0 = pl.prob('g2-money');
    expect(a0).toBeCloseTo(b0);
    pl.answer('g3-area', true, 0.25);
    expect(pl.prob('g3-area')).toBeGreaterThan(0.8);
    expect(pl.prob('g2-shapes') - a0).toBeGreaterThan(pl.prob('g2-money') - b0 + 0.05);
    // Descendants get no evidence from the structure (only the level moves).
    expect(pl.prob('g4-areaperim')).toBeCloseTo(pl.prob('g4-angles'));
  });

  it('a miss is evidence of a gap in the concept and its descendants', () => {
    const pl = new Placement(3);
    expect(descendants('g3-mult').has('g3-area')).toBe(true);
    expect(descendants('g3-mult').has('g3-time')).toBe(false);
    pl.answer('g3-mult', false, 0.25);
    expect(pl.prob('g3-mult')).toBeLessThan(0.15);
    expect(pl.prob('g3-area')).toBeLessThan(pl.prob('g3-time') - 0.1);
    expect(pl.prob('g4-multidigit')).toBeLessThan(pl.prob('g4-angles'));
    // Ancestors get no evidence from the structure.
    expect(pl.prob('g2-skipcount')).toBeCloseTo(pl.prob('g2-money'));
  });

  it('“I don’t know yet” counts as a stronger miss than a wrong pick', () => {
    const a = new Placement(3);
    const b = new Placement(3);
    a.answer('g3-mult', false, 0.25);
    b.answer('g3-mult', false, 0.25, true);
    expect(b.prob('g3-mult')).toBeLessThan(a.prob('g3-mult'));
    expect(b.answers[0]).toEqual({ id: 'g3-mult', ok: false, unsure: true });
  });

  it('places a Grade 3 learner at their grade: the path to Volume starts at Grade 3, not Counting to 10', () => {
    learner(3);
    expect(pathTo('g5-volume')[0]).toBe('k-count');
    expect(pathTo('g5-volume')).toHaveLength(28);
    const pl = place(3, atGrade(3));
    expect(pl.answers.length).toBeLessThanOrEqual(PLACEMENT_MAX);
    applyPlacement(pl.result());
    const path = pathTo('g5-volume');
    expect(path).toEqual(['g3-mult', 'g3-multprops', 'g3-area', 'g3-perimeter', 'g4-areaperim', 'g5-volume']);
    expect(path).not.toContain('k-count');
    // Recommendations start at the frontier, in the learner's own grade.
    const recs = recommendations(5);
    expect(recs.every((c) => !known(c.id))).toBe(true);
    expect(recs[0].grade).toBe(3);
  });

  it.each([2, 5, 8, 11])('places an at-grade learner in Grade %i without assuming anything they do not know', (g) => {
    // Several runs: which problems the generators draw (multiple choice, typed, or hands-on
    // with a much lower guess rate) changes which questions the check asks next.
    for (const seed of [11, 12, 13, 14, 15]) {
      const r = place(g, atGrade(g), { seed }).result();
      for (const id of r.known) expect(grade(id), id).toBeLessThan(g);
      // The roadmap's bar: at least 80% of what the learner knows is found.
      expect(r.known.length, `seed ${seed}`).toBeGreaterThanOrEqual(ALL.filter((c) => c.grade < g).length * 0.8);
    }
  });

  describe('on simulated learners', () => {
    // Learners whose knowledge follows the prerequisite graph: a concept can be
    // known only when all its prerequisites are, and less often in higher grades.
    // They slip on 10% of what they know, say "I don't know yet" to 40% of what
    // they don't, and guess the rest.
    const runs: { g: number; truth: Set<string>; r: PlacementResult }[] = [];
    const rng = new Rng(2026);
    for (let k = 0; k < 72; k++) {
      const g = 1 + (k % 12);
      const theta = g + 0.25 + (rng.next() + rng.next() + rng.next() - 1.5) * 1.6;
      const truth = new Set<string>();
      for (const id of TOPO) {
        const c = byId.get(id)!;
        if (c.prereqs.every((p) => truth.has(p)) && rng.next() < sig(3 * (theta - c.grade - 0.5))) truth.add(id);
      }
      const pl = place(g, (id, guess) => (truth.has(id) ? rng.next() > 0.1 : rng.next() < 0.4 ? 'unsure' : rng.next() < guess), { seed: k });
      runs.push({ g, truth, r: pl.result() });
    }

    it('agrees with what they know on at least 85% of the concepts near their grade', () => {
      let agree = 0;
      let n = 0;
      let assumedN = 0;
      let wrongAssumed = 0;
      for (const { g, truth, r } of runs) {
        const k = new Set(r.known);
        for (const c of ALL) {
          if (c.grade < g - 2 || c.grade > g + 1) continue;
          n++;
          if (truth.has(c.id) === k.has(c.id)) agree++;
          if (k.has(c.id)) {
            assumedN++;
            if (!truth.has(c.id)) wrongAssumed++;
          }
        }
      }
      expect(agree / n).toBeGreaterThanOrEqual(0.85);
      // When unsure the check leaves a concept on the path: wrongly assumed concepts stay rare.
      expect(wrongAssumed / assumedN).toBeLessThanOrEqual(0.1);
    });

    it('finishes every check in at most 15 questions', () => {
      for (const { r } of runs) expect(r.asked).toBeLessThanOrEqual(PLACEMENT_MAX);
    });

    it('assumes a set closed under prerequisites, never resting on a missed question', () => {
      for (const { r } of runs) {
        const k = new Set(r.known);
        for (const id of r.known) for (const a of ancestors(id)) expect(k.has(a), `${a} under ${id}`).toBe(true);
        for (const gap of r.gaps) for (const d of descendants(gap)) expect(k.has(d), `${d} above the gap ${gap}`).toBe(false);
      }
    });

    it('returns the outer fringe as the frontier: not known, every prerequisite known', () => {
      for (const { r } of runs) {
        const k = new Set(r.known);
        expect(r.frontier.length).toBeGreaterThan(0);
        for (const id of r.frontier) {
          expect(k.has(id)).toBe(false);
          for (const p of byId.get(id)!.prereqs) expect(k.has(p), `${p} before ${id}`).toBe(true);
        }
      }
    });
  });
});

describe('applying a placement', () => {
  it('marks assumed-known concepts, keeps earned stars, and records the check', () => {
    learner(4);
    master(['g3-mult'], 2);
    const pl = place(4, atGrade(4), { mastered: ['g3-mult'] });
    const r = pl.result();
    applyPlacement(r, 1_000);
    for (const id of r.known) {
      expect(status(id), id).toBe('assumed');
      expect(assumed(id)).toBe(true);
      expect(known(id)).toBe(true);
      expect(mastered(id)).toBe(false);
      expect(save().progress[id].know).toBeGreaterThanOrEqual(0.8);
    }
    expect(stars('g3-mult')).toBe(2);
    expect(status('g3-mult')).toBe('mastered');
    expect(save().progress['g3-mult'].know).toBeUndefined();
    expect(save().placement).toMatchObject({ at: 1_000, grade: 4, asked: pl.answers.length, assumed: r.known.length });
  });

  it('a retake replaces the earlier assumptions, and clearing removes them', () => {
    learner(6);
    applyPlacement(place(6, atGrade(6)).result());
    const high = ALL.filter((c) => assumed(c.id)).length;
    applyPlacement(place(6, atGrade(3)).result());
    const low = ALL.filter((c) => assumed(c.id));
    expect(low.length).toBeLessThan(high);
    expect(low.every((c) => c.grade < 3)).toBe(true);
    clearPlacement();
    expect(ALL.filter((c) => assumed(c.id))).toEqual([]);
    expect(save().placement).toBeNull();
  });
});
