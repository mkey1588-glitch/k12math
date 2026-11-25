/**
 * Curriculum QA: validates the dependency graph and the misconception catalog,
 * fuzzes every problem generator at every level, checks feedback depth, and
 * compiles every TeX snippet with KaTeX.
 *   npm run qa            (RUNS=150 problems per level by default)
 *   RUNS=600 npm run qa
 *
 * Feedback rules (enforced for Kindergarten–Grade 5, reported for all grades):
 *   error   a problem without a hint or a worked explanation
 *   warning a multiple-choice distractor without a misconception tag
 *   warning a one-step explanation, or a hint that gives the answer away
 */
import katex from 'katex';
import { CONCEPTS } from '../src/data/curriculum';
import { validateGraph, byId } from '../src/graph/graph';
import { MISCONCEPTIONS, misconception } from '../src/data/misconceptions';
import { Rng } from '../src/core/rng';
import { fmt } from '../src/core/frac';
import { useRng } from '../src/challenges/problem';
import type { Problem, Level, Concept } from '../src/data/types';

declare const process: { env: Record<string, string | undefined>; exit(code: number): never };

const RUNS = Number(process.env.RUNS ?? 150);
/** Highest grade where full feedback (hint + explanation + tagged distractors) is required. */
const FEEDBACK_MAX_GRADE = 5;
let errors = 0;
let warnings = 0;
const err = (m: string) => {
  errors++;
  console.error('  ✗ ' + m);
};
const warn = (m: string) => {
  warnings++;
  console.warn('  ! ' + m);
};

function checkTex(where: string, s: string | undefined, generated = false) {
  if (!s) return;
  s = s.replace(/\\\$/g, '\u0001');
  const parts = s.match(/\$\$[^$]+\$\$|\$[^$]+\$/g) ?? [];
  for (const p of parts) {
    const src = p.startsWith('$$') ? p.slice(2, -2) : p.slice(1, -1);
    try {
      katex.renderToString(src.replace(/\u0001/g, '\\$'), { throwOnError: true, strict: 'ignore' });
    } catch (e: any) {
      err(`${where}: TeX error in ${p.slice(0, 80)} → ${String(e.message).slice(0, 120)}`);
    }
    // English words inside math usually mean an unescaped money "$".
    const bare = src.replace(/\\(text|mathrm|operatorname|textbf|mbox|begin|end)\{[^}]*\}/g, '').replace(/\\[a-zA-Z]+/g, '');
    const words = (bare.match(/\b[a-z]{4,}\b/g) ?? []).filter((w) => !/^(.)\1+$/.test(w));
    if (words.length) err(`${where}: words inside math (unescaped $?) → ${p.slice(0, 70)}`);
  }
  const dollars = (s.replace(/\$\$/g, '').match(/\$/g) ?? []).length;
  if (dollars % 2) err(`${where}: unbalanced $ in "${s.slice(0, 80)}"`);
  if (generated && /undefined|NaN|Infinity|\[object/.test(s.replace(/<[^>]+>/g, ''))) err(`${where}: suspicious text "${s.slice(0, 100)}"`);
}

/** Tag problems, reported once per concept rather than once per problem. */
const badTags = new Set<string>();

function checkProblem(c: Concept, L: Level, p: Problem) {
  const w = `${c.id} L${L}`;
  if (!p || typeof p.q !== 'string' || !p.q.trim()) return err(`${w}: empty question`);
  checkTex(w + ' q', p.q, true);
  checkTex(w + ' explain', p.explain, true);
  checkTex(w + ' hint', p.hint, true);
  if (p.kind === 'mc') {
    if (p.choices.length < 2) err(`${w}: fewer than 2 choices (${p.q.slice(0, 60)})`);
    if (p.answer < 0 || p.answer >= p.choices.length) err(`${w}: answer index out of range`);
    if (new Set(p.choices).size !== p.choices.length) err(`${w}: duplicate choices ${JSON.stringify(p.choices)}`);
    p.choices.forEach((ch) => checkTex(w + ' choice', ch, true));
    if (p.mis) {
      if (p.mis.length !== p.choices.length) err(`${w}: misconception tags do not line up with the choices`);
      if (p.mis[p.answer]) err(`${w}: the correct answer is tagged with misconception ${p.mis[p.answer]}`);
      for (const id of p.mis) {
        if (!id) continue;
        const m = misconception(id);
        if (!m) badTags.add(`${c.id}: unknown misconception "${id}"`);
        else if (!m.concepts.includes(c.id)) badTags.add(`${c.id}: misconception "${id}" is used here but not linked to ${c.id} in src/data/misconceptions.ts`);
      }
    }
  } else if (p.kind === 'num') {
    if (!isFinite(p.answer)) err(`${w}: non-finite answer (${p.q.slice(0, 60)})`);
  } else if (p.kind === 'place') {
    if (!(p.min < p.max)) err(`${w}: bad range`);
    if (p.answer < p.min - 1e-9 || p.answer > p.max + 1e-9) err(`${w}: answer ${p.answer} outside [${p.min}, ${p.max}]`);
    if (!(p.step > 0) || !(p.tol > 0)) err(`${w}: bad step/tol`);
  } else err(`${w}: unknown kind`);
}

/** Lines or sentences in a worked explanation. */
const stepCount = (s: string) => s.split(/\n|(?<=[.!?])\s+(?=[A-Z0-9$*(])/).filter((x) => x.trim()).length;

/** The correct answer as it would appear in bold, e.g. "**7**". */
function boldAnswer(p: Problem): string | null {
  if (p.kind === 'mc') return p.choices[p.answer].startsWith('<') ? null : `**${p.choices[p.answer]}**`;
  return `**${fmt(p.answer)}**`;
}

/** Feedback tallies for one concept at one level. */
interface Tally {
  n: number;
  hint: number;
  explain: number;
  oneStep: number;
  giveaway: number;
  distractors: number;
  tagged: number;
  mcN: number;
  pos: number[];
  example: { noHint?: string; noExplain?: string; untagged?: string; oneStep?: string; giveaway?: string };
}

function tally(t: Tally, p: Problem) {
  t.n++;
  if (p.hint) t.hint++;
  else t.example.noHint ??= p.q;
  if (p.explain) t.explain++;
  else t.example.noExplain ??= p.q;
  if (p.explain && stepCount(p.explain) < 2) {
    t.oneStep++;
    t.example.oneStep ??= p.explain;
  }
  const bold = boldAnswer(p);
  if (p.hint && bold && p.hint.includes(bold)) {
    t.giveaway++;
    t.example.giveaway ??= p.hint;
  }
  if (p.kind === 'mc') {
    t.mcN++;
    t.pos[p.answer] = (t.pos[p.answer] ?? 0) + 1;
    p.choices.forEach((ch, i) => {
      if (i === p.answer) return;
      t.distractors++;
      if (p.mis?.[i]) t.tagged++;
      else t.example.untagged ??= `"${ch.slice(0, 40)}" in "${p.q.slice(0, 50).replace(/\n/g, ' ')}"`;
    });
  }
}

function report(c: Concept, L: Level, t: Tally) {
  const w = `${c.id} L${L}`;
  if (c.grade > FEEDBACK_MAX_GRADE) return;
  if (t.hint < t.n) err(`${w}: ${t.n - t.hint} of ${t.n} problems have no hint (e.g. "${t.example.noHint!.slice(0, 60)}")`);
  if (t.explain < t.n) err(`${w}: ${t.n - t.explain} of ${t.n} problems have no worked explanation (e.g. "${t.example.noExplain!.slice(0, 60)}")`);
  if (t.oneStep) warn(`${w}: ${t.oneStep} explanations have a single step (e.g. "${t.example.oneStep!.slice(0, 70)}")`);
  if (t.giveaway) warn(`${w}: ${t.giveaway} hints contain the answer (e.g. "${t.example.giveaway!.slice(0, 70)}")`);
  if (t.tagged < t.distractors) warn(`${w}: ${t.distractors - t.tagged} of ${t.distractors} distractors have no misconception tag (e.g. ${t.example.untagged})`);
  // The right answer should not sit in the same place almost every time.
  if (t.mcN >= 30) {
    const top = Math.max(...t.pos.map((x) => x ?? 0));
    const at = t.pos.indexOf(top);
    if (top / t.mcN > 0.8) warn(`${w}: the answer is choice ${at + 1} in ${Math.round((100 * top) / t.mcN)}% of multiple-choice problems`);
  }
}

console.log(`\nAxiom Atlas QA · ${CONCEPTS.length} concepts · ${RUNS} problems per level\n`);
console.log('Graph:');
const g = validateGraph();
g.forEach(err);
if (!g.length) console.log('  ✓ graph valid (no cycles, all prerequisites, lenses and threads resolve)');

console.log('\nMisconception catalog:');
const before = errors;
const ids = new Set<string>();
for (const m of MISCONCEPTIONS) {
  if (ids.has(m.id)) err(`misconception ${m.id}: duplicate id`);
  ids.add(m.id);
  if (!m.name.trim() || !m.desc.trim() || !m.say.trim()) err(`misconception ${m.id}: empty name, description or message`);
  if (!m.concepts.length) err(`misconception ${m.id}: not linked to any concept`);
  for (const cid of m.concepts) if (!byId.has(cid)) err(`misconception ${m.id}: unknown concept ${cid}`);
  checkTex(`misconception ${m.id} say`, m.say);
}
if (errors === before) console.log(`  ✓ ${MISCONCEPTIONS.length} misconceptions, all linked to existing concepts`);

console.log('\nContent & generators:');
const byGrade = new Map<number, number>();
/** Coverage per band: K–5, 6–8, 9–12. */
const bands = [
  { name: 'K–5', max: 5, t: newTally() },
  { name: '6–8', max: 8, t: newTally() },
  { name: '9–12', max: 12, t: newTally() },
];
function newTally(): Tally {
  return { n: 0, hint: 0, explain: 0, oneStep: 0, giveaway: 0, distractors: 0, tagged: 0, mcN: 0, pos: [], example: {} };
}
const usedTags = new Set<string>();
for (const c of CONCEPTS) {
  byGrade.set(c.grade, (byGrade.get(c.grade) ?? 0) + 1);
  checkTex(c.id + ' summary', c.summary);
  checkTex(c.id + ' bigIdea', c.bigIdea);
  checkTex(c.id + ' hook', c.hook);
  c.lenses.forEach((l) => checkTex(`${c.id} lens ${l.kind}`, l.text));
  c.realWorld.forEach((x) => checkTex(c.id + ' realWorld', x));
  if (c.realWorld.length < 2) warn(`${c.id}: fewer than 2 real-world examples`);
  const kinds = new Set(c.lenses.map((l) => l.kind));
  if (kinds.size < 3) warn(`${c.id}: only ${kinds.size} distinct lens kinds`);
  const band = bands.find((b) => c.grade <= b.max)!.t;
  for (const L of [1, 2, 3] as Level[]) {
    const r = new Rng(1234 + L);
    useRng(r);
    const seen = new Set<string>();
    const t = newTally();
    for (let i = 0; i < RUNS; i++) {
      try {
        const p = c.gen(r, L);
        checkProblem(c, L, p);
        tally(t, p);
        tally(band, p);
        if (p.kind === 'mc') p.mis?.forEach((id) => id && usedTags.add(id));
        seen.add(p.q + (p.visual ?? '') + (p.kind === 'mc' ? p.choices.join() : String(p.answer)));
      } catch (e: any) {
        err(`${c.id} L${L}: generator threw ${e?.message}`);
        break;
      }
    }
    report(c, L, t);
    if (seen.size < 3) warn(`${c.id} L${L}: low variety (${seen.size} distinct problems)`);
  }
}
badTags.forEach(err);
for (const m of MISCONCEPTIONS) if (!usedTags.has(m.id)) warn(`misconception ${m.id}: no generator tags a distractor with it`);

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
console.log('\nFeedback coverage (share of generated problems):');
console.log('  band   problems   hint     explanation   tagged distractors');
for (const b of bands) console.log(`  ${b.name.padEnd(6)} ${String(b.t.n).padStart(8)}   ${pct(b.t.hint, b.t.n).padStart(6)}   ${pct(b.t.explain, b.t.n).padStart(11)}   ${pct(b.t.tagged, b.t.distractors).padStart(8)} of ${b.t.distractors}`);
console.log('\nConcepts per grade: ' + [...byGrade.entries()].map(([k, v]) => `${k === 0 ? 'K' : k}:${v}`).join('  '));
console.log(`\n${errors ? '✗' : '✓'} ${errors} errors, ${warnings} warnings\n`);
process.exit(errors ? 1 : 0);
