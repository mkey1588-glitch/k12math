/**
 * Course mastery from evidence (game/evidence.ts) and where it is used:
 * the state transitions, a 4 out of 6 quest entering review, help that does
 * not count as mastery, follow-up reviews, legacy saves, merging and save
 * codes, and which state each consumer reads (profile, recommendations,
 * prerequisites, badges).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { migrate, peekProg, prog, save } from '../src/core/state';
import { mergeProgress, newExplorer } from '../src/core/book';
import { decodeSaveCode, encodeSaveCode } from '../src/core/savecode';
import { freshSave as emptySave, type ConceptProgress } from '../src/core/save';
import { DAY, schedule } from '../src/game/memory';
import {
  FOLLOW_UP_GAP,
  PRACTICED_AT,
  SLIPPED_BELOW,
  SOLO_MIN,
  cleanEvidence,
  emptyEvidence,
  learnState,
  legacyEvidence,
  noteAnswer,
  type Evidence,
} from '../src/game/evidence';
import { masteryOf, orbitPlan, recordAnswer, reviewAnswer, reviewQueue } from '../src/game/mastery';
import { BADGES, recordRun } from '../src/game/progression';
import { byId, earned, firstLesson, isAvailable, known, learnStateOf, mastered, prereqsToReview, recommendations, status } from '../src/graph/graph';
import { freshSave, learner } from './helpers';

const NOW = Date.UTC(2026, 10, 20, 15);
const H = 3_600_000;
const ans = (ok: boolean, o: Partial<Parameters<typeof noteAnswer>[1]> = {}) => ({ ok, help: 'none' as const, know: 0.5, due: false, ...o });

beforeEach(() => {
  freshSave();
  learner(3);
});

/* ------------------------------ pure transitions ------------------------------ */

describe('learning states from evidence', () => {
  it('is new with no answers, and learning after the first answer of any kind', () => {
    expect(learnState(undefined)).toBe('new');
    expect(learnState({ stars: 0, best: 0, plays: 0, mastery: 0, last: 0, lenses: [], visited: true })).toBe('new');
    for (const a of [ans(true), ans(false), ans(true, { help: 'hint' }), ans(true, { help: 'guided' })]) {
      const ev = noteAnswer(undefined, a, NOW);
      expect(learnState({ stars: 0, best: 0, plays: 0, mastery: 0, last: 0, lenses: [], visited: true, ev })).toBe('learning');
    }
  });

  it(`becomes practiced only with ${SOLO_MIN} independent right answers and an estimate of ${PRACTICED_AT} or more`, () => {
    let e: Evidence | undefined;
    e = noteAnswer(e, ans(true, { know: 0.95 }), NOW);
    e = noteAnswer(e, ans(true, { know: 0.97 }), NOW);
    expect(e.practicedAt).toBeUndefined(); // two is not enough, however high the estimate
    e = noteAnswer(e, ans(true, { know: 0.8 }), NOW);
    expect(e.practicedAt).toBeUndefined(); // three, but the estimate is too low
    e = noteAnswer(e, ans(true, { know: 0.9 }), NOW + 1);
    expect(e.practicedAt).toBe(NOW + 1);
    expect(e.solo).toBe(4);
  });

  it('counts answers after a hint and in a guided correction as help, never as independent', () => {
    let e: Evidence | undefined;
    for (let i = 0; i < 6; i++) e = noteAnswer(e, ans(true, { help: 'hint', know: 0.99 }), NOW);
    for (let i = 0; i < 3; i++) e = noteAnswer(e, ans(true, { help: 'guided', know: 0.99 }), NOW);
    e = noteAnswer(e, ans(false, { help: 'guided' }), NOW); // guided misses are practice: not a miss
    expect(e).toMatchObject({ solo: 0, helped: 9, missed: 0 });
    expect(e!.practicedAt).toBeUndefined();
  });

  it('turns practiced into mastered with an independent right answer when a review is due, a day or more later', () => {
    let e: Evidence = { ...emptyEvidence(NOW), solo: 3, practicedAt: NOW };
    // In the same sitting, a due review does not confirm it.
    e = noteAnswer(e, ans(true, { due: true, know: 0.95 }), NOW + 2 * H);
    expect(e.confirmedAt).toBeUndefined();
    // With help it does not either.
    e = noteAnswer(e, ans(true, { due: true, help: 'hint', know: 0.95 }), NOW + FOLLOW_UP_GAP);
    expect(e.confirmedAt).toBeUndefined();
    e = noteAnswer(e, ans(true, { due: true, know: 0.95 }), NOW + DAY);
    expect(e.confirmedAt).toBe(NOW + DAY);
    expect(e.later).toBe(2);
    expect(learnState({ stars: 1, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true, ev: e })).toBe('mastered');
  });

  it('sends a missed review back to learning, from practiced or mastered', () => {
    const base = { stars: 1, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true };
    let e: Evidence = { ...emptyEvidence(NOW), solo: 5, practicedAt: NOW, confirmedAt: NOW + DAY };
    expect(learnState({ ...base, ev: e })).toBe('mastered');
    e = noteAnswer(e, ans(false, { due: true, know: 0.7 }), NOW + 4 * DAY);
    expect(e.lapsedAt).toBe(NOW + 4 * DAY);
    expect(learnState({ ...base, ev: e })).toBe('learning');
  });

  it(`keeps practice through a slip, until the estimate falls below ${SLIPPED_BELOW}`, () => {
    let e: Evidence = { ...emptyEvidence(NOW), solo: 3, practicedAt: NOW };
    e = noteAnswer(e, ans(false, { know: 0.7 }), NOW + H);
    expect(e.practicedAt).toBe(NOW);
    e = noteAnswer(e, ans(false, { know: 0.4 }), NOW + 2 * H);
    expect(e.practicedAt).toBeUndefined();
  });

  it('repairs a damaged record and drops one that is not an object', () => {
    expect(cleanEvidence('x', NOW)).toBeUndefined();
    expect(cleanEvidence({ solo: -3, helped: 'many', missed: 2.7, later: Infinity, practicedAt: 'soon', legacy: 'yes' }, NOW)).toEqual({ solo: 0, helped: 0, missed: 2, later: 0, at: NOW });
  });
});

/* ------------------------------ a quest, as played ------------------------------ */

const fracQuest = (pattern: boolean[], t: number) => {
  pattern.forEach((ok, i) => recordAnswer('g3-fracline', ok, { guess: 0.25, level: 1, source: 'quest' }, t + i * 1000));
  const correct = pattern.filter(Boolean).length;
  return recordRun({ id: 'g3-fracline', mode: 'quest', correct, total: pattern.length, failed: false, bestCombo: 2, level: 1 });
};

describe('a 4 out of 6 fraction quest', () => {
  it('earns one star and XP but stays learning, and enters review the next day', () => {
    const out = fracQuest([true, true, false, true, false, true], NOW);
    expect(out.stars).toBe(1);
    expect(out.xp).toBeGreaterThan(0);
    expect(earned('g3-fracline')).toBe(true);
    expect(known('g3-fracline')).toBe(true); // it still unlocks what builds on it
    expect(out.state).toBe('learning');
    expect(mastered('g3-fracline')).toBe(false);
    const rv = peekProg('g3-fracline')!.rv!;
    expect(rv.due - Date.now()).toBeGreaterThan(0.9 * DAY);
    // The next day its review is due, and the Review Orbit brings it back.
    expect(reviewQueue(rv.due + H)).toContain('g3-fracline');
    expect(orbitPlan(rv.due + H)).toContain('g3-fracline');
    expect(masteryOf('g3-fracline', rv.due + H)).toMatchObject({ state: 'learning', due: true });
  });

  it('is never mastered the same day, however it ends', () => {
    const out = fracQuest([false, false, true, true, true, true], NOW);
    expect(out.stars).toBe(1);
    expect(['learning', 'practiced']).toContain(out.state);
    expect(mastered('g3-fracline')).toBe(false);
  });

  it('becomes mastered after practice and a right review on a later day, alone', () => {
    const t0 = Date.now();
    fracQuest([true, true, true, true, true, true], t0);
    expect(learnStateOf('g3-fracline')).toBe('practiced');
    const due = peekProg('g3-fracline')!.rv!.due + H;
    recordAnswer('g3-fracline', true, { guess: 0.25, level: 2, source: 'review' }, due);
    reviewAnswer('g3-fracline', true, due);
    expect(learnStateOf('g3-fracline')).toBe('mastered');
    expect(peekProg('g3-fracline')!.ev).toMatchObject({ solo: 7, later: 1 });
  });

  it('counts a review answered after a hint as help: no mastery', () => {
    const t0 = Date.now();
    fracQuest([true, true, true, true, true, true], t0);
    const due = peekProg('g3-fracline')!.rv!.due + H;
    recordAnswer('g3-fracline', true, { guess: 0.25, level: 2, source: 'review', help: 'hint' }, due);
    expect(learnStateOf('g3-fracline')).toBe('practiced');
  });

  it('learns from the placement check through the estimate only, not the learning record', () => {
    recordAnswer('g3-time', false, { guess: 0, level: 2, source: 'placement' }, NOW); // "I don't know yet"
    recordAnswer('g3-mult', true, { guess: 0.25, level: 2, source: 'placement' }, NOW);
    expect(prog('g3-time').ev).toBeUndefined();
    expect(prog('g3-mult').ev).toBeUndefined();
    expect(prog('g3-mult').know).toBeGreaterThan(0.5);
    expect([learnStateOf('g3-time'), learnStateOf('g3-mult')]).toEqual(['new', 'new']);
  });

  it('leaves the estimate alone for guided correction steps', () => {
    recordAnswer('g3-fracline', false, { guess: 0.25, level: 1, source: 'quest' }, NOW);
    const before = prog('g3-fracline').know;
    recordAnswer('g3-fracline', true, { guess: 0.25, level: 1, source: 'quest', help: 'guided' }, NOW + 1000);
    expect(prog('g3-fracline').know).toBe(before);
    expect(prog('g3-fracline').ev).toMatchObject({ solo: 0, helped: 1, missed: 1 });
  });

  it('puts a concept practiced alone in the review flow, even without a star', () => {
    for (let i = 0; i < 4; i++) recordAnswer('g3-unitfrac', true, { guess: 0.02, level: 2, source: 'boss' }, NOW + i);
    expect(stateAndStars('g3-unitfrac')).toEqual(['practiced', 0]);
    expect(peekProg('g3-unitfrac')!.rv).toEqual(schedule(0, peekProg('g3-unitfrac')!.ev!.practicedAt!));
  });
});

const stateAndStars = (id: string) => [learnStateOf(id), peekProg(id)?.stars ?? 0];

/* ------------------------------ which state each consumer reads ------------------------------ */

describe('who reads which state', () => {
  it('unlocks by earned stars (prerequisite logic), not by mastery', () => {
    learner(1);
    // Grade 2 concepts are above a Grade 1 learner: open only when their prerequisites are known.
    expect(isAvailable('g2-time')).toBe(false);
    for (const id of ['g1-time', 'g2-skipcount']) prog(id).stars = 1;
    expect(isAvailable('g2-time')).toBe(true);
    expect(['g1-time', 'g2-skipcount'].map((id) => learnStateOf(id))).toEqual(['learning', 'learning']);
    expect(status('g1-time')).toBe('earned');
  });

  it('awards star badges by stars, and none of them claims mastery', () => {
    for (const b of BADGES) expect(b.desc, b.id).not.toMatch(/\bmaster/i);
  });

  it('starts a new Grade 3 learner at Grade 3 when the earlier grades are probably known', () => {
    const recs = recommendations(5);
    expect(recs[0].grade).toBe(3);
    const pick = firstLesson()!;
    expect(pick.concept.grade).toBe(3);
    expect(isAvailable(pick.concept.id)).toBe(true);
    // It builds only on earlier grades (probably known), not on Grade 3 ideas not started yet.
    for (const p of pick.concept.prereqs) expect(byId.get(p)!.grade, p).toBeLessThan(3);
    expect(pick.reason).toMatch(/Grade 3 idea, right at your level/);
    expect(pick.reason).toMatch(/which you most likely know/);
    // Its earlier-grade prerequisites are offered as a quick refresh, at most two.
    expect(pick.review.length).toBeLessThanOrEqual(2);
    for (const r of pick.review) expect(r.why).toBe('weak');
  });

  it('names at most two prerequisites worth reviewing, direct ones first, least secure first', () => {
    const picks = prereqsToReview('g3-fracline');
    expect(picks.length).toBeLessThanOrEqual(2);
    expect(picks[0]).toEqual({ id: 'g3-unitfrac', why: 'new' });
    // Practiced prerequisites with no review due are not worth reviewing.
    for (let i = 0; i < 4; i++) recordAnswer('g3-unitfrac', true, { guess: 0.02, level: 2, source: 'quest' }, Date.now());
    expect(prereqsToReview('g3-fracline').map((p) => p.id)).not.toContain('g3-unitfrac');
    // ...until their review falls due.
    const due = peekProg('g3-unitfrac')!.rv!.due + H;
    expect(prereqsToReview('g3-fracline', 2, due)).toContainEqual({ id: 'g3-unitfrac', why: 'due' });
  });
});

/* ------------------------------ legacy saves, merging and save codes ------------------------------ */

const v2Progress = (o: Partial<ConceptProgress>): ConceptProgress => ({ stars: 0, best: 0.9, plays: 1, mastery: 0.9, last: NOW - 10 * DAY, lenses: [], visited: true, ...o });

describe('saves from before the learning record', () => {
  it('keep their stars, XP, badges and boss wins, and get a legacy record', () => {
    const v1 = {
      v: 1,
      profile: { name: 'Old', avatar: 2, grade: 3 },
      xp: 1234,
      badges: ['first-steps', 'scholar'],
      bosses: { '2': { defeated: true, best: 9 } },
      progress: { 'g2-time': { stars: 3, best: 1, plays: 2, mastery: 1, last: NOW - 5 * DAY, lenses: [], visited: true }, 'g3-fracline': { stars: 1, best: 0.67, plays: 1, mastery: 0.67, last: NOW - 2 * DAY, lenses: [], visited: true } },
    };
    const s = migrate(v1, NOW);
    expect(s.v).toBe(3);
    expect(s.xp).toBe(1234);
    expect(s.badges).toEqual(['first-steps', 'scholar']);
    expect(s.bosses).toEqual({ '2': { defeated: true, best: 9 } });
    expect(s.progress['g2-time'].stars).toBe(3);
    expect(s.progress['g2-time'].ev).toMatchObject({ legacy: true, practicedAt: 0, solo: 0 });
    expect(learnState(s.progress['g2-time'])).toBe('practiced'); // 3 stars: practiced, a review confirms it
    expect(learnState(s.progress['g3-fracline'])).toBe('learning'); // 1 star (seeded at 0.8): learning
    expect(s.progress['g3-fracline'].rv!.due).toBe(NOW - 2 * DAY + DAY); // its review was due yesterday: it is in the queue
  });

  it('count a review passed under the old schedule as the follow-up', () => {
    const passed = v2Progress({ stars: 1, know: 0.92, knowAt: NOW - 3 * DAY, rv: { n: 1, at: NOW - 3 * DAY, due: NOW } });
    const notYet = v2Progress({ stars: 2, know: 0.9, knowAt: NOW - 3 * DAY, rv: { n: 1, at: NOW - 3 * DAY, due: NOW } });
    expect(legacyEvidence(passed, NOW)).toMatchObject({ practicedAt: 0, confirmedAt: NOW - 3 * DAY });
    expect(learnState({ ...passed, ev: legacyEvidence(passed, NOW) })).toBe('mastered');
    // Two stars start at step 1: step 1 is no review yet.
    expect(learnState({ ...notYet, ev: legacyEvidence(notYet, NOW) })).toBe('practiced');
    expect(legacyEvidence(v2Progress({ plays: 0 }), NOW)).toBeUndefined();
  });

  it('keep a current record as it is (migration fills gaps only)', () => {
    const ev: Evidence = { solo: 4, helped: 1, missed: 2, later: 1, practicedAt: NOW - 2 * DAY, confirmedAt: NOW - DAY, at: NOW - DAY };
    const s = migrate({ ...emptySave(), progress: { 'g3-fracline': v2Progress({ stars: 2, ev }) } }, NOW);
    expect(s.progress['g3-fracline'].ev).toEqual(ev);
  });

  it('merge two copies by the later record, and keep the newer lesson to resume', () => {
    const a = v2Progress({ stars: 2, ev: { ...emptyEvidence(NOW - DAY), solo: 3 } });
    const b = v2Progress({ stars: 1, ev: { ...emptyEvidence(NOW), solo: 5, practicedAt: NOW } });
    const m = mergeProgress(a, b);
    expect(m.stars).toBe(2);
    expect(m.ev).toEqual(b.ev);
  });

  it('travel in save codes', async () => {
    const s = save();
    s.profile = { name: 'Coder', avatar: 1, grade: 3 };
    const p = prog('g3-fracline');
    p.stars = 1;
    p.plays = 1;
    p.ev = { solo: 4, helped: 2, missed: 2, later: 0, practicedAt: NOW, at: NOW };
    s.recent = { id: 'g3-fracline', at: NOW, kind: 'quest' };
    const code = await encodeSaveCode(newExplorer(structuredClone(s), NOW, 'xaaaaaaaa'), { now: NOW });
    const back = await decodeSaveCode(code, NOW);
    expect(back.explorer.save.progress['g3-fracline'].ev).toEqual(p.ev);
    expect(back.explorer.save.recent).toEqual({ id: 'g3-fracline', at: NOW, kind: 'quest' });
    expect(learnState(back.explorer.save.progress['g3-fracline'])).toBe('practiced');
  });
});
