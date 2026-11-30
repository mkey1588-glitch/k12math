/**
 * Review schedules read from saves are checked and repaired (game/memory.ts
 * `repairReview`, applied by `migrate`): a missing or out-of-range step and bad
 * times never reach the game, valid schedules (overdue ones too) come through
 * unchanged, and rewards and learning evidence are kept. A right review on a
 * repaired schedule moves it to a finite date in the future, and it stays
 * there after a reload.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { migrate, peekProg, save } from '../src/core/state';
import { newExplorer } from '../src/core/book';
import { decodeSaveCode, encodeSaveCode } from '../src/core/savecode';
import { freshSave as emptySave, type ConceptProgress, type Save } from '../src/core/save';
import { DAY, INTERVALS, isDue, repairReview, schedule } from '../src/game/memory';
import { learnState } from '../src/game/evidence';
import { orbitPlan, recordAnswer, reviewAnswer, reviewQueue } from '../src/game/mastery';
import { freshSave, learner } from './helpers';

const NOW = Date.now();
const H = 3_600_000;

/** A played concept with stars and a practiced learning record, and the schedule under test. */
const concept = (rv: unknown, stars = 2): ConceptProgress =>
  ({
    stars,
    best: 0.9,
    plays: 2,
    mastery: 0.85,
    last: NOW - 4 * DAY,
    lenses: ['visual'],
    visited: true,
    know: 0.92,
    knowAt: NOW - 4 * DAY,
    ev: { solo: 5, helped: 1, missed: 1, later: 0, practicedAt: NOW - 4 * DAY, at: NOW - 4 * DAY },
    rv,
  }) as ConceptProgress;

const valid = (rv: unknown) => {
  const r = rv as { n: number; at: number; due: number };
  expect(Number.isInteger(r.n)).toBe(true);
  expect(r.n).toBeGreaterThanOrEqual(0);
  expect(r.n).toBeLessThan(INTERVALS.length);
  expect(Number.isFinite(r.at) && r.at > 0).toBe(true);
  expect(Number.isFinite(r.due) && r.due > r.at).toBe(true);
};

describe('repairing a review schedule', () => {
  const o = { stars: 2, last: NOW - 4 * DAY };

  it('a missing step is read from a valid due date (the nearest interval), keeping an overdue review due', () => {
    const r = repairReview({ at: NOW - 4 * DAY, due: NOW - DAY }, o, NOW)!; // 3 days apart: step 1
    expect(r).toEqual({ n: 1, at: NOW - 4 * DAY, due: NOW - DAY });
    expect(isDue(r, NOW)).toBe(true);
  });

  it('a missing step with no usable due date is set as a first review sets it from the stars', () => {
    expect(repairReview({ at: NOW - 4 * DAY, due: null }, o, NOW)).toEqual({ n: 1, at: NOW - 4 * DAY, due: NOW - 4 * DAY + 3 * DAY });
    expect(repairReview({ at: NOW - DAY }, { stars: 3, last: 0 }, NOW)!.n).toBe(2);
    expect(repairReview({ at: NOW - DAY }, { stars: 0, last: 0 }, NOW)!.n).toBe(0);
  });

  it('an out-of-range or fractional step is clamped and rounded, as schedule() does', () => {
    expect(repairReview({ n: 9, at: NOW - DAY, due: 'later' }, o, NOW)).toEqual({ n: 4, at: NOW - DAY, due: NOW - DAY + 30 * DAY });
    expect(repairReview({ n: -2, at: NOW - DAY, due: NOW + 5 * DAY }, o, NOW)!.n).toBe(0);
    expect(repairReview({ n: 1.6, at: NOW - DAY, due: NOW + 5 * DAY }, o, NOW)!.n).toBe(2);
    expect(repairReview({ n: NaN, at: NOW - DAY, due: NOW + 6 * DAY }, o, NOW)!.n).toBe(2); // 7-day gap: read from the dates
  });

  it('bad times: the last practice falls back to the last play, then to now; the due date to the step’s interval', () => {
    for (const at of [null, 'yesterday', -5, 0, NaN, Infinity]) {
      const r = repairReview({ n: 1, at, due: NOW + DAY }, o, NOW)!;
      expect(r.at, String(at)).toBe(NOW - 4 * DAY);
      valid(r);
    }
    expect(repairReview({ n: 1, at: 'x' }, { stars: 2, last: 0 }, NOW)).toEqual({ n: 1, at: NOW, due: NOW + 3 * DAY });
    for (const due of [null, 'soon', NaN, Infinity, NOW - 10 * DAY /* before `at` */]) {
      expect(repairReview({ n: 2, at: NOW - 5 * DAY, due }, o, NOW), String(due)).toEqual({ n: 2, at: NOW - 5 * DAY, due: NOW - 5 * DAY + 7 * DAY });
    }
  });

  it('leaves a valid schedule (an overdue one too) exactly as it was, and drops a non-object', () => {
    for (const rv of [{ n: 1, at: NOW - 5 * DAY, due: NOW - 2 * DAY }, schedule(3, NOW - H)]) expect(repairReview(rv, o, NOW)).toEqual(rv);
    expect(repairReview('soon', o, NOW)).toBeUndefined();
    expect(repairReview(null, o, NOW)).toBeUndefined();
  });

  it('never lets a step that is not a number through schedule()', () => {
    expect(schedule(NaN, NOW)).toEqual({ n: 0, at: NOW, due: NOW + DAY });
  });
});

/** A save holding one concept for each kind of damage, and a valid overdue one. */
const damaged = (): Save => ({
  ...emptySave(),
  profile: { name: 'Mended', avatar: 2, grade: 3 },
  xp: 777,
  badges: ['first-steps', 'triple'],
  progress: {
    'g3-fracline': concept({ at: NOW - 4 * DAY, due: NOW - DAY }), // missing step, overdue
    'g3-fraceq': concept({ n: 9, at: NOW - 2 * DAY, due: null }), // out-of-range step, no due date
    'g3-unitfrac': concept({ n: 1, at: 'yesterday', due: 'NaN' }), // invalid times
    'g2-time': concept({ n: 1, at: NOW - 5 * DAY, due: NOW - 2 * DAY }), // valid and overdue
  },
});

describe('migrating a damaged save', () => {
  it('gives every concept a usable schedule and keeps its stars, learning evidence, XP and badges', () => {
    const before = damaged();
    const s = migrate(JSON.parse(JSON.stringify(before)), NOW);
    for (const [id, p] of Object.entries(s.progress)) {
      valid(p.rv);
      expect(p.stars, id).toBe(2);
      expect(p.ev, id).toEqual(before.progress[id].ev);
      expect(learnState(p), id).toBe('practiced');
    }
    expect(s.xp).toBe(777);
    expect(s.badges).toEqual(['first-steps', 'triple']);
    expect(s.progress['g3-fracline'].rv).toEqual({ n: 1, at: NOW - 4 * DAY, due: NOW - DAY });
    expect(s.progress['g3-fraceq'].rv).toEqual({ n: 4, at: NOW - 2 * DAY, due: NOW - 2 * DAY + 30 * DAY });
    expect(s.progress['g3-unitfrac'].rv).toEqual({ n: 1, at: NOW - 4 * DAY, due: NOW - 4 * DAY + 3 * DAY });
    expect(s.progress['g2-time'].rv).toEqual(before.progress['g2-time'].rv);
    // No number turned into null on the way to storage.
    expect(JSON.stringify(s)).not.toContain('null,"due"');
    expect(JSON.parse(JSON.stringify(s.progress['g3-fracline'].rv))).toEqual(s.progress['g3-fracline'].rv);
  });

  it('is repaired the same way when it arrives in a save code', async () => {
    const code = await encodeSaveCode(newExplorer(damaged(), NOW, 'xmended01'), { now: NOW });
    const got = (await decodeSaveCode(code, NOW)).explorer.save;
    for (const p of Object.values(got.progress)) valid(p.rv);
    expect(got.progress['g3-fracline'].rv).toEqual({ n: 1, at: NOW - 4 * DAY, due: NOW - DAY });
    expect(got.progress['g3-fracline'].ev).toEqual(damaged().progress['g3-fracline'].ev);
  });
});

describe('a right review on a repaired schedule', () => {
  beforeEach(() => {
    freshSave();
    learner(3);
    save().progress = migrate(JSON.parse(JSON.stringify(damaged())), NOW).progress;
  });

  it('is due before, then moves to a finite date in the future and stays off the due list after a reload', () => {
    expect(reviewQueue(NOW)).toEqual(expect.arrayContaining(['g3-fracline', 'g2-time']));
    expect(orbitPlan(NOW)).toContain('g3-fracline');
    recordAnswer('g3-fracline', true, { guess: 0.25, level: 2, source: 'review' }, NOW);
    reviewAnswer('g3-fracline', true, NOW);
    const rv = peekProg('g3-fracline')!.rv!;
    expect(Number.isFinite(rv.due)).toBe(true);
    expect(rv.due).toBeGreaterThan(NOW);
    expect(rv.n).toBe(2); // the step after 1, since the review was due
    expect(reviewQueue(NOW)).not.toContain('g3-fracline');
    // A reload: the save goes to storage as JSON and is read back through migrate.
    const reloaded = migrate(JSON.parse(JSON.stringify(save())), NOW + H);
    expect(reloaded.progress['g3-fracline'].rv).toEqual(rv);
    save().progress = reloaded.progress;
    expect(reviewQueue(NOW + H)).not.toContain('g3-fracline');
    // The right answer alone, when due, also confirmed practice as mastered.
    expect(learnState(reloaded.progress['g3-fracline'])).toBe('mastered');
    // The valid overdue concept is still due.
    expect(reviewQueue(NOW + H)).toContain('g2-time');
  });
});
