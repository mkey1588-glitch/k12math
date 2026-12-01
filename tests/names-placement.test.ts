/**
 * Number-line questions are named in words ("Place one over three on the
 * number line"), with the same formatter as read-aloud; a placement check
 * stores its suggested starting lesson (the first concept on its frontier),
 * which onboarding and the Atlas offer until it has a star; and dismissing
 * the Atlas tour is remembered.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { speakable, texToWords } from '../src/core/words';
import { fracPlaceQ } from '../src/challenges/problem';
import { migrate, save, prog } from '../src/core/state';
import { freshSave as emptySave } from '../src/core/save';
import { mergeSaves } from '../src/core/book';
import { Placement, applyPlacement } from '../src/game/placement';
import { guessFor } from '../src/game/memory';
import { Rng } from '../src/core/rng';
import { useRng } from '../src/challenges/problem';
import { byId, firstLesson, placementStart } from '../src/graph/graph';
import { freshSave, learner } from './helpers';

describe('number-line questions in words', () => {
  it('reads whole-number fractions as the slider does, keeping units and the rest of the sentence', () => {
    expect(speakable(fracPlaceQ(1, 3, 1).q, { numberWords: true })).toBe('Place one over three on the number line.');
    expect(speakable(fracPlaceQ(5, 4, 2, 1).q, { numberWords: true })).toBe('A trail is 1 mile long, with a flag every one over four mile. Mark five over four mile from the start.');
    expect(speakable(fracPlaceQ(2, 3, 1, 2).q, { numberWords: true })).toBe('A ribbon 1 meter long has a mark every one over three meter. Show two over three meter on the line.');
    expect(speakable(fracPlaceQ(3, 8, 1, 3).q, { numberWords: true })).toBe('A swimmer swims 1 lap in jumps of one over eight lap. Show where three over eight lap ends.');
  });

  it('leaves everything else as before: digits by default, and fractions that are not two whole numbers', () => {
    expect(speakable(fracPlaceQ(1, 3, 1).q)).toBe('Place 1 over 3 on the number line.');
    expect(texToWords('\\frac{x+1}{2}', { numberWords: true })).toBe(texToWords('\\frac{x+1}{2}'));
    expect(texToWords('\\tfrac{1.5}{3}', { numberWords: true })).toBe(texToWords('\\tfrac{1.5}{3}'));
  });
});

/** A placement check run with a learner who knows everything below `known` and nothing else. */
function runPlacement(grade: number, known: number) {
  const pl = new Placement(grade);
  const rng = new Rng(11);
  for (let i = 0; i < 40 && !pl.done; i++) {
    const id = pl.next()!;
    useRng(rng);
    const guess = guessFor(byId.get(id)!.gen(rng, 2));
    pl.answer(id, byId.get(id)!.grade < known, guess, false);
  }
  return pl.result();
}

describe('the placement check’s starting lesson', () => {
  beforeEach(() => {
    freshSave();
    learner(3);
  });

  it('is the first concept on the frontier, stored with the result, and differs from the selected grade when the check does', () => {
    const r = runPlacement(3, 2); // a Grade 3 learner who knows Grades K–1 only
    applyPlacement(r);
    const pl = save().placement!;
    expect(pl.start).toBe(r.frontier[0]);
    expect(Math.round(pl.level)).toBeLessThan(3);
    expect(byId.get(pl.start!)!.grade).toBeLessThan(3);
    expect(placementStart()?.id).toBe(pl.start);
    // Onboarding features the same lesson, with the placement in its reason.
    expect(firstLesson()!.concept.id).toBe(pl.start);
    expect(firstLesson()!.reason).toMatch(/^Your placement check says you are ready/);
  });

  it('keeps stars, and gives way to the next recommendation once the start has a star', () => {
    prog('g1-time').stars = 2;
    const r = runPlacement(3, 2);
    applyPlacement(r);
    expect(prog('g1-time').stars).toBe(2);
    const start = save().placement!.start!;
    prog(start).stars = 1;
    expect(placementStart()).toBeUndefined();
    expect(firstLesson()!.concept.id).not.toBe(start);
  });

  it('survives a reload (migration) with the rest of the record; a start that is not an id is dropped', () => {
    const rec = { at: 1, grade: 3, asked: 12, assumed: 9, level: 1.6, start: 'g2-time' };
    expect(migrate({ ...emptySave(), placement: rec }).placement).toEqual(rec);
    expect(migrate({ ...emptySave(), placement: { ...rec, start: 42 } }).placement).toEqual({ at: 1, grade: 3, asked: 12, assumed: 9, level: 1.6 });
  });
});

describe('the Atlas tour', () => {
  it('stays dismissed through migration and when two copies are merged', () => {
    expect(emptySave().atlasTour).toBe(false);
    expect(migrate({ ...emptySave(), atlasTour: true }).atlasTour).toBe(true);
    expect(migrate({ v: 2, progress: {} }).atlasTour).toBe(false);
    const a = { ...emptySave(), atlasTour: true };
    const b = { ...emptySave(), atlasTour: false };
    expect(mergeSaves(a, b, false).atlasTour).toBe(true);
    expect(mergeSaves(b, a, true).atlasTour).toBe(true);
  });
});
