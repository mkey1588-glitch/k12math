/**
 * Every Kindergarten–Grade 5 problem teaches: a sample of 20 problems per
 * concept per level must all carry a hint and a step-by-step explanation,
 * and every multiple-choice distractor must name a known misconception that
 * is linked to the concept.
 */
import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '../src/data/curriculum';
import { MISCONCEPTIONS, misconception } from '../src/data/misconceptions';
import { byId } from '../src/graph/graph';
import { Rng } from '../src/core/rng';
import { useRng } from '../src/challenges/problem';
import type { Level, Problem } from '../src/data/types';

const SAMPLE = 20;
const K5 = CONCEPTS.filter((c) => c.grade <= 5);

function sample(id: string, L: Level): Problem[] {
  const c = byId.get(id)!;
  const r = new Rng(9000 + L * 31 + id.length);
  useRng(r);
  return Array.from({ length: SAMPLE }, () => c.gen(r, L));
}

describe('K–5 feedback depth', () => {
  it('covers all 87 K–5 concepts', () => {
    expect(K5.length).toBe(87);
  });

  describe.each(K5.map((c) => c.id))('%s', (id) => {
    it.each([1, 2, 3] as Level[])('level %s: every problem has a hint and a worked explanation', (L) => {
      for (const p of sample(id, L)) {
        expect(p.hint?.trim(), `no hint: ${p.q}`).toBeTruthy();
        expect(p.explain?.trim(), `no explanation: ${p.q}`).toBeTruthy();
        // Step by step: at least two lines or sentences.
        expect(p.explain!.split(/\n|(?<=[.!?])\s+/).filter((s) => s.trim()).length, `one-step explanation: ${p.explain}`).toBeGreaterThanOrEqual(2);
      }
    });

    it.each([1, 2, 3] as Level[])('level %s: every distractor names a linked misconception', (L) => {
      for (const p of sample(id, L)) {
        if (p.kind !== 'mc') continue;
        expect(p.mis, `untagged choices in: ${p.q}`).toBeDefined();
        expect(p.mis!.length).toBe(p.choices.length);
        p.choices.forEach((ch, i) => {
          if (i === p.answer) return expect(p.mis![i]).toBeNull();
          const m = misconception(p.mis![i] ?? '');
          expect(m, `choice "${ch}" in "${p.q}"`).toBeDefined();
          expect(m!.concepts).toContain(id);
        });
      }
    });
  });
});

describe('misconception catalog', () => {
  it('has unique ids, learner messages and existing concepts', () => {
    expect(new Set(MISCONCEPTIONS.map((m) => m.id)).size).toBe(MISCONCEPTIONS.length);
    for (const m of MISCONCEPTIONS) {
      expect(m.name && m.desc && m.say, m.id).toBeTruthy();
      expect(m.concepts.length, m.id).toBeGreaterThan(0);
      for (const c of m.concepts) expect(byId.has(c), `${m.id} → ${c}`).toBe(true);
    }
  });

  it('includes the core K–5 misconceptions from the roadmap', () => {
    for (const id of ['off-by-one', 'place-value-swap', 'add-denominators', 'bigger-denominator', 'area-perimeter']) expect(misconception(id), id).toBeDefined();
  });
});
