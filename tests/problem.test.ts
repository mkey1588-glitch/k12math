/** The multiple-choice builder: tags stay with their choices, and fixed-order options do not leak the answer. */
import { beforeEach, describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { mc, tag, tags, tagBy, countSlips, useRng, steps, run, countUp } from '../src/challenges/problem';
import { misconceptionFor } from '../src/challenges/feedback';

beforeEach(() => useRng(new Rng(42)));

describe('mc() with tagged distractors', () => {
  it('keeps each tag next to its choice after numeric sorting', () => {
    for (let i = 0; i < 50; i++) {
      const p = mc('3 + 4?', 7, [tag(6, 'off-by-one'), tag(8, 'off-by-one'), tag(1, 'wrong-operation'), 9]);
      expect(p.choices).toEqual([...p.choices].sort((a, b) => +a - +b));
      expect(p.choices[p.answer]).toBe('7');
      expect(p.mis![p.answer]).toBeNull();
      p.choices.forEach((ch, k) => {
        if (ch === '6' || ch === '8') expect(p.mis![k]).toBe('off-by-one');
        if (ch === '1') expect(p.mis![k]).toBe('wrong-operation');
        if (ch === '9') expect(p.mis![k]).toBeNull();
      });
    }
  });

  it('keeps tags aligned when text choices are shuffled', () => {
    for (let i = 0; i < 50; i++) {
      const p = mc('Which is a circle?', 'circle', tags('shape-names', 'square', 'triangle', 'hexagon'));
      p.choices.forEach((ch, k) => expect(p.mis![k]).toBe(ch === 'circle' ? null : 'shape-names'));
    }
  });

  it('drops duplicates of the answer and leaves out the mis array when nothing is tagged', () => {
    const p = mc('2 + 2?', 4, [4, 3, 5, 3]);
    expect(p.choices).toEqual(['3', '4', '5']);
    expect(p.mis).toBeUndefined();
  });

  it('uses at most three distractors', () => {
    const p = mc('n?', 10, countSlips(10).concat(tags('count-skipped', 6, 5)));
    expect(p.choices).toHaveLength(4);
  });
});

describe('mc() with keep (fixed order)', () => {
  it('keeps the authored order, including where the answer sits', () => {
    const order = ['acute', 'right', 'obtuse', 'straight'];
    const p = mc('90°?', 'right', order.map((x) => (x === 'right' ? x : tag(x, 'angle-types'))), { keep: true });
    expect(p.choices).toEqual(order);
    expect(p.answer).toBe(1);
  });

  it('places an answer missing from the list at varying positions (the v1 bug put it first every time)', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) seen.add(mc('True?', 'True', ['False'], { keep: true }).answer);
    expect([...seen].sort()).toEqual([0, 1]);
  });
});

describe('tag helpers', () => {
  it('tagBy leaves values untagged when the rule returns nothing', () => {
    expect(tagBy([1, 2, 3], (v) => (v === 2 ? 'off-by-one' : null))).toEqual([1, { v: 2, mis: 'off-by-one' }, 3]);
  });

  it('countSlips gives one or two too few (skipped) and too many (counted twice), never below min', () => {
    expect(countSlips(1)).toEqual([tag(0, 'count-skipped'), tag(2, 'count-twice'), tag(3, 'count-twice')]);
  });

  it('builds explanation steps and counting runs', () => {
    expect(steps('a', null, false, 'b')).toBe('a\nb');
    expect(run(4, 7)).toBe('4, 5, 6, 7');
    expect(run(7, 4)).toBe('7, 6, 5, 4');
  });

  it('countUp jumps to the next ten, the next hundred, then by hundreds and tens', () => {
    const c = countUp(237, 815);
    expect(c.jumps).toEqual([
      [237, 240],
      [240, 300],
      [300, 800],
      [800, 810],
      [810, 815],
    ]);
    expect(c.jumps.reduce((s, [a, b]) => s + b - a, 0)).toBe(815 - 237);
  });
});

describe('misconceptionFor', () => {
  it('finds the misconception behind a tagged wrong pick only', () => {
    const p = mc('3 + 4?', 7, [tag(6, 'off-by-one'), 9]);
    const six = p.choices.indexOf('6');
    const nine = p.choices.indexOf('9');
    expect(misconceptionFor(p, { choice: six })?.id).toBe('off-by-one');
    expect(misconceptionFor(p, { choice: nine })).toBeNull();
    expect(misconceptionFor(p, { choice: p.answer })).toBeNull();
    expect(misconceptionFor(p, {})).toBeNull();
  });
});
