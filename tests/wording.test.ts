/**
 * Stars and mastery say what they mean: the boss gate's words match its rule
 * (concepts with a star, or assumed known, out of the grade), and a concept
 * with a star and a "Practiced" record reads as both, never as mastered.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { prog, save } from '../src/core/state';
import { DAY } from '../src/game/memory';
import { emptyEvidence } from '../src/game/evidence';
import { BADGES, BOSS_SHARE, bossGate, bossGateText, bossReady } from '../src/game/progression';
import { byGrade, earned, known, learnStateOf, mastered, status } from '../src/graph/graph';
import { REALMS } from '../src/data/meta';
import { learnLine, learnSentence } from '../src/ui/learning';
import { assume, freshSave, learner, master } from './helpers';

const NOW = Date.now();
const grade3 = REALMS.find((r) => r.grade === 3)!;
const ids3 = byGrade(3).map((c) => c.id);

beforeEach(() => {
  freshSave();
  learner(3);
});

describe('the boss gate', () => {
  it('opens exactly when the existing rule does, at every count in every grade', () => {
    for (const r of REALMS) {
      const list = byGrade(r.grade).map((c) => c.id);
      for (let k = 0; k <= list.length; k++) {
        freshSave();
        learner(r.grade);
        master(list.slice(0, k));
        const g = bossGate(r.grade);
        const rule = list.filter((id) => known(id)).length / list.length >= 0.6;
        expect(g.ready, `${r.name} with ${k}`).toBe(rule);
        expect(bossReady(r.grade)).toBe(rule);
        expect(g.have).toBe(k);
        // `need` is the fewest that pass the rule: one fewer does not.
        expect(g.need / list.length).toBeGreaterThanOrEqual(BOSS_SHARE);
        expect((g.need - 1) / list.length).toBeLessThan(BOSS_SHARE);
      }
    }
  });

  it('one below the threshold: locked, says what counts and how many more', () => {
    expect(ids3).toHaveLength(18);
    master(ids3.slice(0, 10));
    const g = bossGate(3);
    expect(g).toMatchObject({ ready: false, have: 10, need: 11, total: 18 });
    const t = bossGateText(3, grade3);
    expect(t.label).toBe('Boss locked: Gearmaw the Multiplier unlocks when 11 of the 18 concepts in Grade 3 (60%) have a star. You have 10, so 1 more to go.');
    expect(t.detail).toBe('Gearmaw the Multiplier unlocks when 11 of the 18 concepts in Grade 3 (60%) have a star. You have 10, so 1 more to go.');
  });

  it('at the threshold: ready, with the count that opened it', () => {
    master(ids3.slice(0, 11));
    expect(bossGate(3)).toMatchObject({ ready: true, have: 11, need: 11 });
    expect(bossGateText(3, grade3).label).toBe('Boss ready: Gearmaw the Multiplier. 11 of the 18 concepts in Grade 3 have a star: 11 or more (60%) open the gate.');
  });

  it('counts concepts assumed known by the placement check, and says so', () => {
    master(ids3.slice(0, 9));
    assume(ids3.slice(9, 11));
    expect(bossGate(3)).toMatchObject({ ready: true, have: 11, assumed: 2 });
    expect(bossGateText(3, grade3).label).toContain('have a star or are assumed known from your placement check');
  });

  it('with free roam, says that free roam opened it', () => {
    save().settings.freeRoam = true;
    expect(bossGate(3)).toMatchObject({ ready: true, have: 0 });
    expect(bossGateText(3, grade3).label).toBe('Boss ready: Gearmaw the Multiplier. Free roam is on, so every boss is open.');
  });

  it('never calls the gate mastery', () => {
    for (const k of [0, 10, 11, 18]) {
      freshSave();
      learner(3);
      master(ids3.slice(0, k));
      const t = bossGateText(3, grade3);
      expect(`${t.label} ${t.detail}`).not.toMatch(/master/i);
    }
  });
});

describe('a star and a "Practiced" record', () => {
  beforeEach(() => {
    const p = prog('g3-fracline');
    p.stars = 1;
    p.plays = 1;
    p.last = NOW;
    p.know = 0.92;
    p.knowAt = NOW;
    p.ev = { ...emptyEvidence(NOW), solo: 4, missed: 2, practicedAt: NOW };
    p.rv = { n: 0, at: NOW, due: NOW + DAY };
  });

  it('is earned for the game and practiced for learning, not mastered', () => {
    expect(earned('g3-fracline')).toBe(true);
    expect(status('g3-fracline')).toBe('earned');
    expect(learnStateOf('g3-fracline')).toBe('practiced');
    expect(mastered('g3-fracline')).toBe(false);
    expect(learnLine('g3-fracline', NOW)).toBe('Practiced · review tomorrow');
    expect(learnSentence('g3-fracline', NOW)).toMatch(/^Practiced on your own\. A review tomorrow will confirm it as mastered\.$/);
  });

  it('becomes mastered only through the learning record, with its star and the boss gate unchanged', () => {
    const before = bossGate(3);
    prog('g3-fracline').ev = { ...prog('g3-fracline').ev!, confirmedAt: NOW + DAY + 1 };
    expect(learnLine('g3-fracline', NOW + 2)).toBe('Mastered');
    expect(prog('g3-fracline').stars).toBe(1);
    expect(bossGate(3)).toEqual(before);
  });
});

describe('badges', () => {
  it('name the stars they count, not mastery', () => {
    for (const b of BADGES) expect(b.desc, b.id).not.toMatch(/master/i);
  });
});
