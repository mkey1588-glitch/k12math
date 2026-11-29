import { beforeEach, describe, expect, it } from 'vitest';
import { load, migrate, persist, prog, resetAll, save } from '../src/core/state';
import { BOOK_KEY } from '../src/core/storage';
import { byId, estimate } from '../src/graph/graph';
import { DAY, INTERVALS, dayKey } from '../src/game/memory';
import {
  DAILY_CAP,
  ORBIT_SIZE,
  fadingStars,
  isFading,
  orbitPlan,
  recordAnswer,
  reviewAnswer,
  reviewBudget,
  reviewOf,
  reviewQueue,
  reviewedToday,
  starGlow,
} from '../src/game/mastery';
import { recordRun, type RunResult } from '../src/game/progression';
import { assume, freshSave, learner, masterAt } from './helpers';

const NOW = Date.UTC(2026, 10, 20, 15);
const ago = (days: number) => NOW - days * DAY;
const quest = (over: Partial<RunResult> = {}): RunResult => ({ id: 'g3-mult', mode: 'quest', correct: 6, total: 6, failed: false, bestCombo: 6, level: 1, ...over });

/** Concepts from several strands, for review queues. */
const MIXED = ['k-add', 'g1-length', 'g2-shapes', 'g2-graphs', 'g3-fracline', 'g3-mult', 'g2-money', 'g1-time', 'k-shapes3d', 'g2-measure', 'g1-halves', 'g3-area'];

beforeEach(() => {
  freshSave();
  learner(3);
});

describe('recordAnswer', () => {
  it('raises the estimate on a right answer and lowers it on a miss', () => {
    const start = estimate('g3-mult', NOW);
    const up = recordAnswer('g3-mult', true, { guess: 0.25, level: 1, source: 'quest' }, NOW);
    expect(up).toBeGreaterThan(start);
    const down = recordAnswer('g3-mult', false, { guess: 0.25, level: 1, source: 'quest' }, NOW);
    expect(down).toBeLessThan(up);
    expect(save().progress['g3-mult'].know).toBe(down);
    expect(save().progress['g3-mult'].knowAt).toBe(NOW);
  });

  it('updates for every source: quest, Blitz, boss, review and placement', () => {
    const sources = ['quest', 'blitz', 'boss', 'review', 'placement'] as const;
    sources.forEach((source, i) => {
      const id = MIXED[i];
      const before = estimate(id, NOW);
      recordAnswer(id, true, { guess: 0.25, level: 2, source }, NOW);
      expect(estimate(id, NOW), source).toBeGreaterThan(before);
    });
  });

  it('counts a right answer after a hint as weaker evidence', () => {
    // Two Grade 3 concepts start from the same estimate for a Grade 3 learner.
    expect(estimate('g3-div', NOW)).toBe(estimate('g3-facts', NOW));
    const plain = recordAnswer('g3-div', true, { guess: 0.02, level: 2, source: 'quest' }, NOW);
    const hinted = recordAnswer('g3-facts', true, { guess: 0.02, level: 2, source: 'quest', help: 'hint' }, NOW);
    expect(hinted).toBeLessThan(plain);
    expect(hinted).toBeGreaterThan(estimate('g3-unknowns', NOW));
  });

  it('retires an assumption once misses make it doubtful', () => {
    assume(['g2-skipcount']);
    prog('g2-skipcount').know = 0.85;
    recordAnswer('g2-skipcount', false, { guess: 0.25, level: 2, source: 'boss' }, NOW);
    expect(save().progress['g2-skipcount'].assumed).toBe(true); // one slip is not enough
    recordAnswer('g2-skipcount', false, { guess: 0.25, level: 2, source: 'boss' }, NOW);
    expect(save().progress['g2-skipcount'].assumed).toBe(false);
  });

  it('ignores unknown concepts', () => {
    expect(recordAnswer('nope', true, { guess: 0.25, level: 1, source: 'quest' }, NOW)).toBe(0);
    expect(save().progress['nope']).toBeUndefined();
  });
});

describe('quests and the review clock', () => {
  it('a first star starts the review clock: 1, 3 or 7 days by the stars earned', () => {
    recordRun(quest({ id: 'g3-mult', correct: 3, total: 6 })); // 50%: 1 star
    recordRun(quest({ id: 'g3-div', correct: 5, total: 6 })); // 83%: 2 stars
    recordRun(quest({ id: 'g3-area', correct: 6, total: 6 })); // 3 stars
    const days = (id: string) => Math.round((reviewOf(id)!.due - reviewOf(id)!.at) / DAY);
    expect([days('g3-mult'), days('g3-div'), days('g3-area')]).toEqual([1, 3, 7]);
  });

  it('a replay that earns stars counts as a review; one that earns none starts over', () => {
    recordRun(quest({ id: 'g3-mult' }));
    const first = reviewOf('g3-mult')!;
    expect(first.n).toBe(2);
    recordRun(quest({ id: 'g3-mult', correct: 0, failed: true }));
    expect(reviewOf('g3-mult')!.n).toBe(0);
    expect(save().progress['g3-mult'].stars).toBe(3); // stars are never taken away
  });

  it('Blitz rounds leave the review clock alone', () => {
    recordRun(quest({ id: 'g3-facts', mode: 'blitz', correct: 20, total: 22 }));
    expect(save().progress['g3-facts'].rv).toBeUndefined();
  });

  it('a first star on an assumed-known concept replaces the assumption and unlocks nothing new', () => {
    assume(['g3-mult']);
    const o = recordRun(quest({ id: 'g3-mult' }));
    expect(save().progress['g3-mult'].assumed).toBeUndefined();
    expect(o.unlocked).toEqual([]);
  });
});

describe('fading stars', () => {
  it('a star fades once its review is due, and its glow dims', () => {
    masterAt(['g2-shapes'], ago(0.5));
    expect(isFading('g2-shapes', NOW)).toBe(false);
    expect(starGlow('g2-shapes', NOW)).toBeGreaterThan(0.6);
    masterAt(['g2-graphs'], ago(2));
    expect(isFading('g2-graphs', NOW)).toBe(true);
    expect(starGlow('g2-graphs', NOW)).toBeLessThan(0.6);
  });

  it('concepts without a star never fade', () => {
    assume(['g2-money']);
    expect(isFading('g2-money', NOW)).toBe(false);
    expect(starGlow('g2-money', NOW)).toBe(1);
  });

  it('an earned star’s estimate drops while it fades', () => {
    masterAt(['g2-shapes'], ago(0));
    prog('g2-shapes').know = 0.95;
    prog('g2-shapes').knowAt = ago(0);
    reviewOf('g2-shapes', ago(0));
    expect(estimate('g2-shapes', ago(0))).toBeCloseTo(0.95);
    expect(estimate('g2-shapes', NOW + 3 * DAY)).toBeLessThan(0.7);
  });
});

describe('review queue', () => {
  it('holds only fading stars, most faded first', () => {
    masterAt(['g1-length'], ago(9)); // 1-day interval, 8 days overdue
    masterAt(['g2-shapes'], ago(2)); // 1 day overdue
    masterAt(['k-add'], ago(4), 2); // 3-day interval, 1 day overdue
    masterAt(['g3-mult'], ago(0.2)); // fresh
    assume(['g2-money']);
    expect(reviewQueue(NOW)).toEqual(['g1-length', 'g2-shapes', 'k-add']);
  });

  it('is capped at 10 review questions a day', () => {
    masterAt(MIXED, ago(5));
    expect(fadingStars(NOW).length).toBe(MIXED.length);
    expect(reviewQueue(NOW).length).toBe(DAILY_CAP);
    for (let i = 0; i < 7; i++) reviewAnswer(MIXED[i], true, NOW);
    expect(reviewedToday(NOW)).toBe(7);
    expect(reviewBudget(NOW)).toBe(3);
    expect(reviewQueue(NOW).length).toBe(3);
    for (let i = 7; i < 10; i++) reviewAnswer(MIXED[i], true, NOW);
    expect(reviewQueue(NOW)).toEqual([]);
    expect(orbitPlan(NOW)).toEqual([]);
    // A new day brings a new budget.
    expect(reviewBudget(NOW + DAY)).toBe(DAILY_CAP);
    expect(reviewQueue(NOW + DAY).length).toBeGreaterThan(0);
  });

  it('an orbit asks about 5 interleaved questions, one concept per question', () => {
    masterAt(MIXED, ago(5));
    const plan = orbitPlan(NOW);
    expect(plan).toHaveLength(ORBIT_SIZE);
    expect(new Set(plan).size).toBe(ORBIT_SIZE);
    for (let i = 1; i < plan.length; i++) expect(plan[i]).not.toBe(plan[i - 1]);
  });

  it('spreads neighbors across strands when it can', () => {
    masterAt(['k-add', 'g1-addsub20', 'g2-fluency20', 'g1-length', 'g2-shapes'], ago(5));
    const plan = orbitPlan(NOW);
    const doms = plan.map((id) => byId.get(id)!.domain);
    expect(doms[0]).not.toBe(doms[1]);
  });

  it('with only one or two fading stars, each comes back twice, interleaved', () => {
    masterAt(['g2-shapes', 'g1-length'], ago(5));
    const two = orbitPlan(NOW);
    expect(two).toHaveLength(4);
    for (let i = 1; i < two.length; i++) expect(two[i]).not.toBe(two[i - 1]);
    freshSave();
    learner(3);
    masterAt(['g2-shapes'], ago(5));
    expect(orbitPlan(NOW)).toEqual(['g2-shapes', 'g2-shapes']);
  });

  it('never plans past the daily cap', () => {
    masterAt(MIXED, ago(5));
    for (let i = 0; i < 8; i++) reviewAnswer(MIXED[i], true, NOW);
    expect(orbitPlan(NOW).length).toBe(2);
  });

  it('a right answer restores the star and moves its next review out; a miss brings it back tomorrow', () => {
    masterAt(['g2-shapes', 'g1-length'], ago(5));
    reviewAnswer('g2-shapes', true, NOW);
    expect(isFading('g2-shapes', NOW)).toBe(false);
    expect(starGlow('g2-shapes', NOW)).toBe(1);
    expect(reviewOf('g2-shapes', NOW)).toEqual({ n: 1, at: NOW, due: NOW + INTERVALS[1] * DAY });
    reviewAnswer('g1-length', false, NOW);
    expect(reviewOf('g1-length', NOW)).toEqual({ n: 0, at: NOW, due: NOW + DAY });
    expect(save().progress['g1-length'].stars).toBe(1);
    expect(save().review).toEqual({ day: dayKey(NOW), done: 2 });
  });
});

describe('save migration', () => {
  const KEY = 'axiom-atlas-save-v1';
  // Nothing stored on the device: the old save is all there is.
  beforeEach(() => resetAll());
  const v1 = {
    v: 1,
    profile: { name: 'Old Timer', avatar: 3, grade: 4 },
    settings: { sfx: false, music: true, voice: false, freeRoam: false, motion: true },
    xp: 1234,
    progress: {
      'k-add': { stars: 3, best: 1, plays: 2, mastery: 0.95, last: ago(30), lenses: ['story'], visited: true },
      'g3-mult': { stars: 1, best: 0.5, plays: 1, mastery: 0.5, last: ago(0.25), lenses: [], visited: true },
      'g3-div': { stars: 0, best: 0.3, plays: 1, mastery: 0.3, last: ago(1), lenses: [], visited: true },
      'g3-area': { stars: 0, best: 0, plays: 0, mastery: 0, last: 0, lenses: ['visual'], visited: true },
    },
    bosses: { '0': { defeated: true, best: 7 } },
    badges: ['first-steps', 'triple'],
    stats: { correct: 40, answered: 52, bestCombo: 9, blitzBest: 11, days: ['2026-10-01'] },
  };

  it('loads an old save with its stars and everything else intact', () => {
    localStorage.setItem(KEY, JSON.stringify(v1));
    const s = load();
    expect(s.v).toBe(3);
    expect(s.profile).toEqual(v1.profile);
    expect(s.xp).toBe(1234);
    expect(s.bosses).toEqual(v1.bosses);
    expect(s.badges).toEqual(v1.badges);
    expect(s.stats).toEqual(v1.stats);
    // Its settings are kept; the display options (milestone 3) start automatic.
    expect(s.settings).toEqual({ ...v1.settings, graphics: 'auto', readable: false, contrast: 'auto' });
    for (const [id, p] of Object.entries(v1.progress)) {
      expect(s.progress[id]).toMatchObject(p);
    }
  });

  it('seeds the estimate from stars and accuracy, and the review clock from the last play', () => {
    const s = migrate(v1, NOW);
    expect(s.progress['k-add'].know).toBe(0.95);
    expect(s.progress['g3-mult'].know).toBe(0.8);
    expect(s.progress['g3-div'].know).toBeCloseTo(0.255);
    expect(s.progress['g3-area'].know).toBeUndefined();
    // 3 stars a month ago: a 7-day first interval, long overdue.
    expect(s.progress['k-add'].rv).toEqual({ n: 2, at: ago(30), due: ago(30) + 7 * DAY });
    expect(s.progress['g3-mult'].rv).toEqual({ n: 0, at: ago(0.25), due: ago(0.25) + DAY });
    expect(s.progress['g3-div'].rv).toBeUndefined();
    expect(s.review).toEqual({ day: '', done: 0 });
    expect(s.placement).toBeNull();
  });

  it('the old save’s long-unpracticed stars wait in the review queue', () => {
    localStorage.setItem(KEY, JSON.stringify(v1));
    load();
    expect(isFading('k-add', NOW)).toBe(true);
    expect(isFading('g3-mult', NOW)).toBe(false);
    expect(reviewQueue(NOW)).toEqual(['k-add']);
  });

  it('is safe to run again on a current save', () => {
    const once = migrate(v1, NOW);
    const twice = migrate(JSON.parse(JSON.stringify(once)), NOW + 5 * DAY);
    expect(twice).toEqual(once);
  });

  it('survives malformed entries and missing fields', () => {
    const s = migrate({ progress: { 'k-add': { stars: '2' }, 'k-sub': null, 'k-count': { stars: 7, plays: 3 } } }, NOW);
    expect(s.progress['k-add'].stars).toBe(0); // a string is not a star count
    expect(s.progress['k-sub']).toBeUndefined();
    expect(s.progress['k-count'].stars).toBe(3);
    expect(s.progress['k-count'].lenses).toEqual([]);
    expect(s.settings.sfx).toBe(true);
  });

  it('moves the old save into the explorers book and removes it', async () => {
    localStorage.setItem(KEY, JSON.stringify(v1));
    load();
    persist();
    await new Promise((r) => setTimeout(r, 200));
    expect(localStorage.getItem(KEY)).toBeNull();
    const book = JSON.parse(localStorage.getItem(BOOK_KEY)!);
    expect(book.v).toBe(1);
    expect(Object.keys(book.explorers)).toEqual([book.active]);
    const back = book.explorers[book.active].save;
    expect(back.v).toBe(3);
    expect(back.profile).toEqual(v1.profile);
    expect(back.progress['k-add'].stars).toBe(3);
    expect(back.progress['k-add'].rv.n).toBe(2);
  });
});
