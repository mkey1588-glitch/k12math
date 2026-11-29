/**
 * Curriculum QA: validates the dependency graph and the misconception catalog,
 * fuzzes every problem generator at every level, checks feedback depth, and
 * compiles every TeX snippet with KaTeX.
 *   npm run qa            (RUNS=150 problems per level by default)
 *   RUNS=600 npm run qa
 *
 * Feedback rules (every grade, Kindergarten–Grade 12):
 *   error   a problem without a hint or a worked explanation
 *   error   a multiple-choice distractor without a misconception tag, or with
 *           a tag that is unknown or not linked to the concept
 *   warning a one-step explanation, a hint that gives the answer away, or the
 *           right answer in the same position in more than 80% of a level's
 *           multiple-choice problems
 *
 * Answer by doing (widget, expression, graph and ordering problems), errors:
 *   - the canonical answer does not pass the problem's own checker, or the
 *     starting state already does;
 *   - the target is out of the widget's reach (its controls' limits) or off
 *     the graph's grid; an expression answer is undefined on most of its
 *     sample domain, uses letters the keyboard does not offer, or is not in
 *     the form it asks for;
 *   - a problem has no known wrong answer, a known wrong answer passes the
 *     checker or cannot be made with the widget or grid, or its
 *     misconception tag is unknown or not linked to the concept;
 *   - fewer than 40 concepts use the new kinds, or a grade band (K–2, 3–5,
 *     6–8, 9–12) uses none.
 */
import katex from 'katex';
import { CONCEPTS } from '../src/data/curriculum';
import { validateGraph, byId } from '../src/graph/graph';
import { MISCONCEPTIONS, misconception } from '../src/data/misconceptions';
import { Rng } from '../src/core/rng';
import { fmt } from '../src/core/frac';
import { useRng } from '../src/challenges/problem';
import { DIAGNOSED_ON_LINE } from '../src/challenges/diagnose';
import { gradeExpr, isDo, solution, startInput, checkGraph, checkOrder, solveGraph, showAnswer, type DoProblem, type GraphState } from '../src/challenges/check';
import { checkWidget, solveWidget, startWidget, widgetLimits, SPECS } from '../src/widgets/answers';
import { formProblem, samplePoints, toTex, tryParse, varsOf } from '../src/core/algebra';
import type { Problem, Level, Concept, KnownWrong } from '../src/data/types';

declare const process: { env: Record<string, string | undefined>; exit(code: number): never };

const RUNS = Number(process.env.RUNS ?? 150);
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

function checkTag(c: Concept, id: string) {
  const m = misconception(id);
  if (!m) badTags.add(`${c.id}: unknown misconception "${id}"`);
  else if (!m.concepts.includes(c.id)) badTags.add(`${c.id}: misconception "${id}" is used here but not linked to ${c.id} in src/data/misconceptions.ts`);
}

/** Answer-by-doing problems: canonical answer passes, start and known wrong answers fail, targets are reachable. */
function checkDo(c: Concept, w: string, p: DoProblem) {
  const q = p.q.slice(0, 50).replace(/\n/g, ' ');
  const wrong = (p.wrong ?? []) as KnownWrong<unknown>[];
  if (!wrong.length) err(`${w}: no known wrong answer (${q})`);
  for (const x of wrong) checkTag(c, x.mis);
  checkTex(w + ' answer', p.kind === 'order' ? undefined : showAnswer(p), true);
  switch (p.kind) {
    case 'widget': {
      const t = p.task;
      if (!SPECS[t.w]) return err(`${w}: unknown widget task "${(t as { w: string }).w}"`);
      const lim = widgetLimits(t);
      if (lim) return err(`${w}: target out of the widget's reach: ${lim} (${q})`);
      if (!checkWidget(t, solveWidget(t))) err(`${w}: the canonical ${t.w} state fails its own check (${q})`);
      if (checkWidget(t, startWidget(t))) err(`${w}: the ${t.w} widget starts on the right answer (${q})`);
      for (const x of p.wrong ?? []) {
        if (x.v.w !== t.w) err(`${w}: known wrong answer is a different widget task`);
        else if (widgetLimits(x.v)) err(`${w}: known wrong answer cannot be made with the widget: ${widgetLimits(x.v)}`);
        else if (checkWidget(t, solveWidget(x.v))) err(`${w}: known wrong answer ${JSON.stringify(x.v)} passes the check (${q})`);
      }
      break;
    }
    case 'expr': {
      const ref = tryParse(p.answer);
      if (!('node' in ref)) return err(`${w}: answer "${p.answer}" does not parse: ${ref.error}`);
      const extra = [...varsOf(ref.node)].filter((v) => !p.vars.includes(v));
      if (extra.length) err(`${w}: answer uses letters not on the keyboard: ${extra.join(', ')}`);
      if (samplePoints(ref.node, { vars: p.vars, domain: p.domain, plusC: p.plusC }).length < 8) err(`${w}: answer "${p.answer}" is undefined on most of its sample domain`);
      if (p.form && formProblem(ref.node, p.form)) err(`${w}: answer "${p.answer}" is not itself in ${p.form} form`);
      const self = gradeExpr(p, p.answer);
      if (!('ok' in self) || !self.ok) err(`${w}: answer "${p.answer}" fails its own check`);
      checkTex(w + ' expr', `$${toTex(ref.node)}$`, true);
      for (const x of p.wrong ?? []) {
        const n = tryParse(x.v);
        if (!('node' in n)) err(`${w}: known wrong "${x.v}" does not parse`);
        else {
          const v = gradeExpr(p, x.v);
          if ('retry' in v) err(`${w}: known wrong "${x.v}" is not gradable: ${v.retry}`);
          else if (v.ok) err(`${w}: known wrong "${x.v}" passes the check`);
        }
      }
      break;
    }
    case 'graph': {
      const v = p.view;
      if (!(v.x0 < v.x1 && v.y0 < v.y1 && [v.x0, v.x1, v.y0, v.y1].every(Number.isInteger))) return err(`${w}: bad grid ${JSON.stringify(v)}`);
      const sol = solution(p) as GraphState | null;
      if (!sol) return err(`${w}: target ${JSON.stringify(p.task)} cannot be placed on the grid (${q})`);
      if (!checkGraph(p.task, sol)) err(`${w}: the canonical graph fails its own check`);
      if (checkGraph(p.task, startInput(p) as GraphState)) err(`${w}: the graph starts on the right answer`);
      for (const x of p.wrong ?? []) {
        const ws = solveGraph(x.v, v);
        if (!ws) err(`${w}: known wrong graph ${JSON.stringify(x.v)} cannot be placed on the grid`);
        else if (checkGraph(p.task, ws)) err(`${w}: known wrong graph ${JSON.stringify(x.v)} passes the check`);
      }
      break;
    }
    case 'order': {
      const n = p.items.length;
      if (n < 2) return err(`${w}: fewer than 2 items to order`);
      if (new Set(p.items).size !== n) err(`${w}: duplicate items ${JSON.stringify(p.items)}`);
      if (p.rank && p.rank.length !== n) err(`${w}: rank does not line up with the items`);
      if (p.after && (p.after.length !== n || p.after.some((d, i) => d.some((x) => !(x >= 0 && x < n) || x === i)))) err(`${w}: after does not line up with the items`);
      if (!checkOrder(p, p.items.map((_, i) => i))) err(`${w}: the items as written are not in a right order`);
      if (!isPermutation(p.start, n)) err(`${w}: start is not a permutation`);
      else if (checkOrder(p, p.start)) err(`${w}: the list starts in a right order`);
      for (const x of p.wrong ?? []) {
        if (!isPermutation(x.v, n)) err(`${w}: known wrong order is not a permutation`);
        else if (checkOrder(p, x.v)) err(`${w}: known wrong order passes the check`);
      }
      p.items.forEach((it) => !it.startsWith('<') && checkTex(w + ' item', it, true));
      break;
    }
  }
}

const isPermutation = (o: number[], n: number) => o.length === n && new Set(o).size === n && o.every((i) => Number.isInteger(i) && i >= 0 && i < n);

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
  } else if (isDo(p)) checkDo(c, w, p);
  else err(`${w}: unknown kind`);
}

/** A key that tells problems apart, for the variety check. */
function problemKey(p: Problem): string {
  if (p.kind === 'mc') return p.q + (p.visual ?? '') + p.choices.join();
  if (p.kind === 'widget' || p.kind === 'graph') return p.q + JSON.stringify(p.task);
  if (p.kind === 'order') return p.q + p.items.join('|');
  return p.q + (p.visual ?? '') + String(p.answer);
}

/** Lines or sentences in a worked explanation. */
const stepCount = (s: string) => s.split(/\n|(?<=[.!?])\s+(?=[A-Z0-9$*(])/).filter((x) => x.trim()).length;

/** The correct answer as it would appear in bold, e.g. "**7**" (null when a hint cannot show it that way). */
function boldAnswer(p: Problem): string | null {
  if (p.kind === 'mc') return p.choices[p.answer].startsWith('<') ? null : `**${p.choices[p.answer]}**`;
  if (p.kind === 'num' || p.kind === 'place') return `**${fmt(p.answer)}**`;
  return null;
}

/** Does a hint spell out a typed expression's answer? */
function exprGiveaway(p: Problem): boolean {
  if (p.kind !== 'expr' || !p.hint) return false;
  const r = tryParse(p.answer);
  if (!('node' in r)) return false;
  const ans = toTex(r.node).replace(/\s/g, '');
  return ans.length > 3 && p.hint.replace(/\s|\$/g, '').includes(ans);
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
  /** Answer-by-doing problems and their known wrong answers. */
  doN: number;
  knownWrong: number;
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
  if (p.hint && ((bold && p.hint.includes(bold)) || exprGiveaway(p))) {
    t.giveaway++;
    t.example.giveaway ??= p.hint;
  }
  if (isDo(p)) {
    t.doN++;
    t.knownWrong += p.wrong?.length ?? 0;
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
  if (t.hint < t.n) err(`${w}: ${t.n - t.hint} of ${t.n} problems have no hint (e.g. "${t.example.noHint!.slice(0, 60)}")`);
  if (t.explain < t.n) err(`${w}: ${t.n - t.explain} of ${t.n} problems have no worked explanation (e.g. "${t.example.noExplain!.slice(0, 60)}")`);
  if (t.tagged < t.distractors) err(`${w}: ${t.distractors - t.tagged} of ${t.distractors} distractors have no misconception tag (e.g. ${t.example.untagged})`);
  if (t.oneStep) warn(`${w}: ${t.oneStep} explanations have a single step (e.g. "${t.example.oneStep!.slice(0, 70)}")`);
  if (t.giveaway) warn(`${w}: ${t.giveaway} hints contain the answer (e.g. "${t.example.giveaway!.slice(0, 70)}")`);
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
  return { n: 0, hint: 0, explain: 0, oneStep: 0, giveaway: 0, distractors: 0, tagged: 0, mcN: 0, pos: [], doN: 0, knownWrong: 0, example: {} };
}
const usedTags = new Set<string>();
/** Answer by doing: problems per kind and converted concepts, by grade band. */
const DO_BANDS = [
  { name: 'K–2', max: 2 },
  { name: '3–5', max: 5 },
  { name: '6–8', max: 8 },
  { name: '9–12', max: 12 },
].map((b) => ({ ...b, kinds: new Map<string, number>(), concepts: new Set<string>(), n: 0 }));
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
        if (isDo(p)) p.wrong?.forEach((x) => usedTags.add(x.mis));
        const db = DO_BANDS.find((b) => c.grade <= b.max)!;
        db.n++;
        if (isDo(p)) {
          db.kinds.set(p.kind, (db.kinds.get(p.kind) ?? 0) + 1);
          db.concepts.add(c.id);
        }
        seen.add(problemKey(p));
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
// Number-line misconceptions are found from where the marker landed (challenges/diagnose.ts), not from tags.
for (const id of DIAGNOSED_ON_LINE) usedTags.add(id);
for (const m of MISCONCEPTIONS) if (!usedTags.has(m.id)) warn(`misconception ${m.id}: no generator tags a distractor with it`);

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
console.log('\nFeedback coverage (share of generated problems):');
console.log('  band   problems   hint     explanation   tagged distractors');
for (const b of bands) console.log(`  ${b.name.padEnd(6)} ${String(b.t.n).padStart(8)}   ${pct(b.t.hint, b.t.n).padStart(6)}   ${pct(b.t.explain, b.t.n).padStart(11)}   ${pct(b.t.tagged, b.t.distractors).padStart(8)} of ${b.t.distractors}`);
console.log('\nAnswer by doing (share of generated problems; concepts that use a new kind):');
console.log('  band   widget   expr     graph    order    concepts');
for (const b of DO_BANDS) {
  const k = (x: string) => pct(b.kinds.get(x) ?? 0, b.n).padStart(6);
  console.log(`  ${b.name.padEnd(6)} ${k('widget')}   ${k('expr')}   ${k('graph')}   ${k('order')}   ${String(b.concepts.size).padStart(4)}`);
  if (!b.concepts.size) err(`grade band ${b.name}: no concept uses a new answer kind`);
}
const converted = DO_BANDS.reduce((a, b) => a + b.concepts.size, 0);
const doN = bands.reduce((a, b) => a + b.t.doN, 0);
const knownWrong = bands.reduce((a, b) => a + b.t.knownWrong, 0);
console.log(`  ${converted} concepts use a new kind; their ${doN} hands-on problems carry ${knownWrong} known wrong answers (${(knownWrong / Math.max(1, doN)).toFixed(1)} each)`);
if (converted < 40) err(`only ${converted} concepts use the new answer kinds (the roadmap asks for 40)`);
console.log('\nConcepts per grade: ' + [...byGrade.entries()].map(([k, v]) => `${k === 0 ? 'K' : k}:${v}`).join('  '));
console.log(`\n${errors ? '✗' : '✓'} ${errors} errors, ${warnings} warnings\n`);
process.exit(errors ? 1 : 0);
