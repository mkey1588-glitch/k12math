/**
 * Every answer teaches, in every grade: a sample of 20 problems per concept
 * per level must all carry a hint and a step-by-step explanation, hints must
 * not give the answer away, and every multiple-choice distractor must name a
 * known misconception that is linked to the concept.
 */
import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '../src/data/curriculum';
import { MISCONCEPTIONS, misconception } from '../src/data/misconceptions';
import { byId } from '../src/graph/graph';
import { Rng } from '../src/core/rng';
import { fmt } from '../src/core/frac';
import { useRng } from '../src/challenges/problem';
import type { Level, Problem } from '../src/data/types';

const SAMPLE = 20;
const BANDS = [
  { name: 'K–5', min: 0, max: 5, count: 87 },
  { name: '6–8', min: 6, max: 8, count: 54 },
  { name: '9–12', min: 9, max: 12, count: 62 },
];

function sample(id: string, L: Level): Problem[] {
  const c = byId.get(id)!;
  const r = new Rng(9000 + L * 31 + id.length);
  useRng(r);
  return Array.from({ length: SAMPLE }, () => c.gen(r, L));
}

/** The answer as it would appear in bold, e.g. "**7**" (null for picture choices and hands-on answers). */
function boldAnswer(p: Problem): string | null {
  if (p.kind === 'mc') return p.choices[p.answer].startsWith('<') ? null : `**${p.choices[p.answer]}**`;
  if (p.kind === 'num' || p.kind === 'place') return `**${fmt(p.answer)}**`;
  return null;
}

describe.each(BANDS)('$name feedback depth', ({ min, max, count }) => {
  const band = CONCEPTS.filter((c) => c.grade >= min && c.grade <= max);

  it(`covers all ${count} concepts in the band`, () => {
    expect(band.length).toBe(count);
  });

  describe.each(band.map((c) => c.id))('%s', (id) => {
    it.each([1, 2, 3] as Level[])('level %s: every problem has a hint and a worked explanation', (L) => {
      for (const p of sample(id, L)) {
        expect(p.hint?.trim(), `no hint: ${p.q}`).toBeTruthy();
        expect(p.explain?.trim(), `no explanation: ${p.q}`).toBeTruthy();
        // Step by step: at least two lines or sentences.
        expect(p.explain!.split(/\n|(?<=[.!?])\s+/).filter((s) => s.trim()).length, `one-step explanation: ${p.explain}`).toBeGreaterThanOrEqual(2);
        // A hint nudges toward a strategy; it never shows the answer in bold.
        const bold = boldAnswer(p);
        if (bold) expect(p.hint!.includes(bold), `hint gives the answer away: ${p.hint}`).toBe(false);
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

  it('includes the core grade 6–12 misconceptions from the roadmap', () => {
    const core = [
      'sign-rules', // sign rules with negatives
      'distribute-negative', // distributing a negative
      'square-of-sum', // (a + b)² = a² + b²
      'cancel-terms', // cancelling terms instead of factors
      'slope-rise-run-swap', // rise and run swapped
      'percent-change-base', // percent change from the wrong base
      'area-scale-linear', // scaling area by k instead of k²
      'mean-median-outlier', // mean vs median
      'add-overlap', // adding probabilities of overlapping events
      'log-rules', // log rule slips
      'exponent-rule-mixup', // exponent rule slips
      'product-rule', // product rule slips
      'chain-rule', // chain rule slips
    ];
    for (const id of core) expect(misconception(id), id).toBeDefined();
  });

  it('links grade 6–12 misconceptions only to grade 6–12 concepts', () => {
    const firstNew = MISCONCEPTIONS.findIndex((m) => m.id === 'ratio-add-same');
    expect(firstNew).toBeGreaterThan(0);
    for (const m of MISCONCEPTIONS.slice(firstNew)) for (const c of m.concepts) expect(byId.get(c)!.grade, `${m.id} → ${c}`).toBeGreaterThanOrEqual(6);
  });
});
