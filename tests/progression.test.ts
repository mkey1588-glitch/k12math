import { beforeEach, describe, expect, it } from 'vitest';
import { levelInfo, save, stars, xpForLevel } from '../src/core/state';
import { ALL, byGrade, byId } from '../src/graph/graph';
import { THREADS } from '../src/data/threads';
import { DOMAINS } from '../src/data/meta';
import type { DomainId } from '../src/data/types';
import { bossReady, noteLens, noteVisit, recordBoss, recordRun, starsFor, type RunResult } from '../src/game/progression';
import { assume, freshSave, learner, master } from './helpers';

const quest = (over: Partial<RunResult> = {}): RunResult => ({ id: 'k-count', mode: 'quest', correct: 5, total: 5, failed: false, bestCombo: 5, level: 1, ...over });

beforeEach(() => {
  freshSave();
  learner(0);
});

describe('starsFor', () => {
  it.each([
    [1, 3],
    [0.9, 3],
    [0.89, 2],
    [0.75, 2],
    [0.74, 1],
    [0.5, 1],
    [0.49, 0],
    [0, 0],
  ])('accuracy %s earns %s stars', (acc, want) => {
    expect(starsFor(acc, false)).toBe(want);
  });

  it('earns nothing when the hearts run out, whatever the accuracy', () => {
    expect(starsFor(1, true)).toBe(0);
    expect(starsFor(0.8, true)).toBe(0);
  });
});

describe('recordRun: stars', () => {
  it('stores the stars a quest earns', () => {
    const o = recordRun(quest({ correct: 5, total: 6 }));
    expect(o.stars).toBe(2);
    expect(o.prevStars).toBe(0);
    expect(stars('k-count')).toBe(2);
  });

  it('keeps the best result: a weaker replay never removes stars', () => {
    recordRun(quest());
    const o = recordRun(quest({ correct: 3, total: 5 }));
    expect(o.stars).toBe(1);
    expect(o.prevStars).toBe(3);
    expect(stars('k-count')).toBe(3);
  });

  it('gives no stars for a failed quest', () => {
    const o = recordRun(quest({ correct: 4, total: 5, failed: true }));
    expect(o.stars).toBe(0);
    expect(stars('k-count')).toBe(0);
  });

  it('gives no stars for Blitz but records the best Blitz score', () => {
    const o = recordRun(quest({ id: 'k-fluency5', mode: 'blitz', correct: 12, total: 14 }));
    expect(o.stars).toBe(0);
    expect(stars('k-fluency5')).toBe(0);
    expect(save().stats.blitzBest).toBe(12);
    recordRun(quest({ id: 'k-fluency5', mode: 'blitz', correct: 7, total: 9 }));
    expect(save().stats.blitzBest).toBe(12);
  });

  it('tracks plays, best accuracy and answer totals', () => {
    recordRun(quest({ correct: 3, total: 5, bestCombo: 2 }));
    recordRun(quest({ correct: 5, total: 5, bestCombo: 5 }));
    const p = save().progress['k-count'];
    expect(p.plays).toBe(2);
    expect(p.best).toBe(1);
    expect(save().stats.correct).toBe(8);
    expect(save().stats.answered).toBe(10);
    expect(save().stats.bestCombo).toBe(5);
  });

  it('reports newly unlocked concepts only on the first mastery', () => {
    const first = recordRun(quest());
    expect(first.unlocked.map((c) => c.id)).toContain('k-add');
    const again = recordRun(quest());
    expect(again.unlocked).toEqual([]);
  });
});

describe('recordRun: XP', () => {
  it('adds 10 per correct answer, 2 per combo step, 25 per new star and 20 for a first mastery', () => {
    const o = recordRun(quest({ correct: 5, total: 5, bestCombo: 5, level: 1 }));
    expect(o.xp).toBe(5 * 10 + 5 * 2 + 3 * 25 + 20);
    expect(save().xp).toBe(o.xp);
  });

  it('scales answer XP by the starting level (×1, ×1.25, ×1.5)', () => {
    const run = (level: 1 | 2 | 3) => {
      freshSave();
      return recordRun(quest({ correct: 4, total: 8, bestCombo: 0, level })).xp - 25 - 20; // one star + first mastery
    };
    expect(run(1)).toBe(40);
    expect(run(2)).toBe(50);
    expect(run(3)).toBe(60);
  });

  it('gives no star or mastery bonus when a replay earns nothing new', () => {
    recordRun(quest());
    const o = recordRun(quest({ correct: 6, total: 6, bestCombo: 6 }));
    expect(o.xp).toBe(6 * 10 + 6 * 2);
  });

  it('pays for each extra star on a better replay', () => {
    recordRun(quest({ correct: 3, total: 6, bestCombo: 1 })); // 1 star
    const o = recordRun(quest({ correct: 6, total: 6, bestCombo: 6 })); // 3 stars
    expect(o.xp).toBe(6 * 10 + 6 * 2 + 2 * 25);
  });

  it('reports a level-up when the XP crosses a level boundary', () => {
    expect(xpForLevel(2)).toBe(120);
    const o = recordRun(quest());
    expect(o.xp).toBeGreaterThanOrEqual(120);
    expect(o.leveledUp).toBe(true);
    expect(o.level).toBe(2);
    expect(levelInfo().level).toBe(2);
  });
});

describe('recordRun: badges', () => {
  it('awards First Steps for the first finished quest, once', () => {
    expect(recordRun(quest({ correct: 1, total: 5, failed: true })).badges).not.toContain('first-steps');
    expect(recordRun(quest({ correct: 1, total: 5 })).badges).toContain('first-steps');
    expect(recordRun(quest()).badges).not.toContain('first-steps');
    expect(save().badges.filter((b) => b === 'first-steps')).toHaveLength(1);
  });

  it('awards Triple Star for three stars', () => {
    expect(recordRun(quest({ correct: 4, total: 5 })).badges).not.toContain('triple');
    expect(recordRun(quest()).badges).toContain('triple');
  });

  it('awards On Fire for a 10× combo', () => {
    expect(recordRun(quest({ bestCombo: 9 })).badges).not.toContain('combo10');
    expect(recordRun(quest({ bestCombo: 10 })).badges).toContain('combo10');
  });

  it('awards Lightning for 20 in a Blitz round', () => {
    expect(recordRun(quest({ id: 'k-fluency5', mode: 'blitz', correct: 19, total: 20 })).badges).not.toContain('blitz20');
    expect(recordRun(quest({ id: 'k-fluency5', mode: 'blitz', correct: 20, total: 21 })).badges).toContain('blitz20');
  });

  it('awards Centurion at 100 correct answers in total', () => {
    save().stats.correct = 95;
    expect(recordRun(quest({ correct: 4 })).badges).not.toContain('centurion');
    expect(recordRun(quest({ correct: 1, total: 1 })).badges).toContain('centurion');
  });

  it('awards Bridge Builder for mastering an idea that builds on another strand', () => {
    const c = byId.get('k-add')!;
    expect(c.prereqs.map((p) => byId.get(p)!.domain)).not.toContain(c.domain);
    master(c.prereqs);
    expect(recordRun(quest({ id: c.id })).badges).toContain('bridge');
  });

  it('awards Summit for mastering a calculus concept', () => {
    const calc = ALL.find((c) => c.domain === 'calc')!;
    expect(recordRun(quest({ id: calc.id })).badges).toContain('summit');
  });

  it('awards Realm Keeper when every concept in a grade is mastered', () => {
    const k = byGrade(0);
    master(k.slice(1).map((c) => c.id));
    expect(recordRun(quest({ id: k[0].id })).badges).toContain('realm');
  });

  it('awards Scholar at 50 mastered concepts', () => {
    master(ALL.slice(0, 48).map((c) => c.id));
    expect(recordRun(quest({ id: ALL[48].id })).badges).not.toContain('scholar');
    expect(recordRun(quest({ id: ALL[49].id })).badges).toContain('scholar');
  });

  it('awards Polymath for a mastered concept in all nine strands', () => {
    const doms = Object.keys(DOMAINS) as DomainId[];
    const pick = doms.map((d) => ALL.find((c) => c.domain === d)!);
    master(pick.slice(0, -1).map((c) => c.id));
    expect(recordRun(quest({ id: pick.at(-1)!.id })).badges).toContain('polymath');
  });

  it('awards Thread Weaver for completing a big-idea thread', () => {
    const t = THREADS[0];
    master(t.steps.slice(0, -1));
    expect(recordRun(quest({ id: t.steps.at(-1)! })).badges).toContain('weaver');
  });

  it('awards Explorer after visiting 25 concepts and Many Ways after every lens', () => {
    ALL.slice(0, 24).forEach((c) => noteVisit(c.id));
    expect(save().badges).not.toContain('explorer');
    noteVisit(ALL[24].id);
    expect(save().badges).toContain('explorer');
    const c = byId.get('k-count')!;
    c.lenses.forEach((l) => noteLens(c.id, l.kind));
    expect(save().badges).toContain('many-ways');
  });
});

describe('bosses', () => {
  it('pays 12 XP per correct answer, 150 for a win and 200 for the first win', () => {
    expect(recordBoss(3, false, false, 4).xp).toBe(48);
    expect(recordBoss(3, true, false, 6).xp).toBe(72 + 150 + 200);
    expect(recordBoss(3, true, false, 6).xp).toBe(72 + 150);
    expect(save().bosses['3']).toEqual({ defeated: true, best: 6 });
  });

  it('awards Boss Breaker for a win and Flawless only without damage', () => {
    expect(recordBoss(2, false, false, 3).badges).toEqual([]);
    expect(recordBoss(2, true, false, 6).badges).toEqual(['boss']);
    expect(recordBoss(4, true, true, 6).badges).toEqual(['flawless']);
  });

  it('opens a realm boss when 60% of the grade\'s concepts have a star', () => {
    const g1 = byGrade(1);
    const need = Math.ceil(g1.length * 0.6);
    master(g1.slice(0, need - 1).map((c) => c.id));
    expect(bossReady(1)).toBe(false);
    master([g1[need - 1].id]);
    expect(bossReady(1)).toBe(true);
  });

  it('counts concepts assumed known by placement toward a boss', () => {
    const g2 = byGrade(2);
    const need = Math.ceil(g2.length * 0.6);
    master(g2.slice(0, 2).map((c) => c.id));
    assume(g2.slice(2, need - 1).map((c) => c.id));
    expect(bossReady(2)).toBe(false);
    assume([g2[need - 1].id]);
    expect(bossReady(2)).toBe(true);
  });
});
