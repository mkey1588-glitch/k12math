/**
 * Problem-building helpers used by every concept's generator.
 * Pure (no DOM) so `npm run qa` can fuzz every generator in Node.
 */
import { Rng } from '../core/rng';
import { fmt } from '../core/frac';
import type { MCProblem, NumProblem, PlaceProblem, WidgetProblem, WidgetTask, ExprProblem, GraphProblem, GraphTask, GraphView, OrderProblem, KnownWrong } from '../data/types';
import type { MisconceptionId } from '../data/misconceptions';
import { checkWidget, solveWidget, widgetLimits } from '../widgets/answers';
import { checkGraph, solveGraph, checkOrder, sameOrder } from './check';
import { equivalent, tryParse } from '../core/algebra';

let R = new Rng();
/** The challenge runner sets the RNG before each generator call. */
export function useRng(r: Rng) {
  R = r;
}

type Opts = { explain?: string; hint?: string; visual?: string };

/** A wrong choice tagged with the misconception that produces it. */
export interface Tagged {
  v: string | number;
  mis: MisconceptionId;
}
export type Distractor = string | number | Tagged;

/** Tag a distractor: picking it shows the misconception's targeted feedback. */
export function tag(v: string | number, mis: MisconceptionId): Tagged {
  return { v, mis };
}

/** Tag several distractors with the same misconception. */
export function tags(mis: MisconceptionId, ...vs: (string | number)[]): Tagged[] {
  return vs.map((v) => tag(v, mis));
}

/** Tag each value with the misconception `rule` names for it (untagged when it returns nothing). */
export function tagBy<T extends string | number>(vs: T[], rule: (v: T) => MisconceptionId | null | undefined): Distractor[] {
  return vs.map((v) => {
    const id = rule(v);
    return id ? tag(v, id) : v;
  });
}

/** Counting slips around n: one or two missed (too small) or counted twice (too big). */
export function countSlips(n: number, min = 0): Tagged[] {
  return [tag(n - 1, 'count-skipped'), tag(n - 2, 'count-skipped'), tag(n + 1, 'count-twice'), tag(n + 2, 'count-twice')].filter((t) => (t.v as number) >= min);
}

/** Join the non-empty steps of a worked explanation, one step per line. */
export function steps(...lines: (string | false | null | undefined)[]): string {
  return lines.filter(Boolean).join('\n');
}

/**
 * Friendly jumps for counting up from `from` to `to` (to the next ten, the
 * next hundred, then by hundreds and tens): countUp(237, 815) gives
 * 237→240→300→800→810→815. Used to explain subtraction as distance.
 */
export function countUp(from: number, to: number): { jumps: [number, number][]; text: string; sum: string } {
  const jumps: [number, number][] = [];
  let x = from;
  const hop = (target: number) => {
    if (target > x && target <= to) {
      jumps.push([x, target]);
      x = target;
    }
  };
  hop(Math.ceil(x / 10) * 10);
  hop(Math.ceil(x / 100) * 100);
  hop(Math.floor(to / 100) * 100);
  hop(Math.floor(to / 10) * 10);
  hop(to);
  return {
    jumps,
    text: jumps.map(([a, b]) => `${a} to ${b} is ${b - a}`).join(', '),
    sum: jumps.length > 1 ? `$${jumps.map(([a, b]) => b - a).join(' + ')} = ${to - from}$` : `$${to} - ${from} = ${to - from}$`,
  };
}

/** The counting words from `a` to `b` in either direction: run(4, 7) = "4, 5, 6, 7". */
export function run(a: number, b: number): string {
  const d = a <= b ? 1 : -1;
  const out: number[] = [];
  for (let v = a; d > 0 ? v <= b : v >= b; v += d) out.push(v);
  return out.join(', ');
}

const asTagged = (w: Distractor): { v: string | number; mis?: MisconceptionId } => (typeof w === 'object' ? w : { v: w });

/**
 * Multiple choice. `correct` and `wrong` may be numbers or markup strings, and
 * wrong choices may be tagged with a misconception (`tag()`). Duplicates are
 * removed; at most 3 distractors are used. When every option is a number,
 * choices are shown in ascending order (friendlier for kids).
 *
 * `keep: true` shows the choices in the order given, for options with a
 * natural order (True/False, a.m./p.m., acute/right/obtuse). The list may
 * include the correct answer to fix its place; otherwise the answer goes at a
 * random place, so it is never always first.
 */
export function mc(q: string, correct: string | number, wrong: Distractor[], o: Opts & { keep?: boolean } = {}): MCProblem {
  const items = wrong.map(asTagged);
  const allNum = typeof correct === 'number' && items.every((w) => typeof w.v === 'number');
  const show = (v: string | number) => (typeof v === 'number' ? fmt(v) : v);
  const c = show(correct);
  const seen = new Set([c]);
  const ws: typeof items = [];
  for (const w of o.keep ? items : R.shuffle(items.slice())) {
    const s = show(w.v);
    if (!seen.has(s) && s !== '' && s !== 'NaN') {
      seen.add(s);
      ws.push(w);
    }
    if (ws.length >= 3) break;
  }
  const right = { v: correct };
  let vals: typeof items;
  if (allNum) vals = [right, ...ws].sort((a, b) => (a.v as number) - (b.v as number));
  else if (o.keep) {
    const at = items.findIndex((w) => show(w.v) === c);
    const pos = at >= 0 ? ws.filter((w) => items.indexOf(w) < at).length : R.int(0, ws.length);
    vals = [...ws.slice(0, pos), right, ...ws.slice(pos)];
  } else vals = R.shuffle([right, ...ws]);
  const choices = vals.map((x) => show(x.v));
  const mis = vals.map((x) => x.mis ?? null);
  return { kind: 'mc', q, choices, answer: choices.indexOf(c), mis: mis.some(Boolean) ? mis : undefined, explain: o.explain, hint: o.hint, visual: o.visual };
}

/** Numeric answer typed on the keypad (accepts fractions, decimals, %, mixed). */
export function num(q: string, answer: number, o: Opts & { tol?: number; unit?: string } = {}): NumProblem {
  return { kind: 'num', q, answer, tol: o.tol, unit: o.unit, explain: o.explain, hint: o.hint, visual: o.visual };
}

/** Tap a position on a number line. */
export function place(
  q: string,
  answer: number,
  min: number,
  max: number,
  o: Opts & { step?: number; tol?: number; labelEvery?: number; denom?: number } = {},
): PlaceProblem {
  const step = o.step ?? (max - min) / 10;
  return {
    kind: 'place',
    q,
    answer,
    min,
    max,
    step,
    tol: o.tol ?? step / 2,
    labelEvery: o.labelEvery,
    denom: o.denom,
    explain: o.explain,
    hint: o.hint,
    visual: o.visual,
  };
}

/** "$\\tfrac{n}{d}$" */
export const tf = (n: number, d: number) => `$\\tfrac{${n}}{${d}}$`;

/** Prompts for placing a fraction, from plain to everyday contexts (`f`: the fraction, `u`: one jump). */
const PLACE_CONTEXTS: ((f: string, u: string) => string)[] = [
  (f) => `Place ${f} on the number line.`,
  (f, u) => `A trail is 1 mile long, with a flag every ${u} mile. Mark ${f} mile from the start.`,
  (f, u) => `A ribbon 1 meter long has a mark every ${u} meter. Show ${f} meter on the line.`,
  (f, u) => `A swimmer swims 1 lap in jumps of ${u} lap. Show where ${f} lap ends.`,
];
export const PLACE_CONTEXT_COUNT = PLACE_CONTEXTS.length;

/**
 * Place n/d on a number line from 0 to `max` (1 or 2) with a mark every 1/d
 * and the whole numbers labeled: the Grade 3 number-line question
 * (3.NF.A.2). `context` picks the prompt: 0 is the plain one.
 */
export function fracPlaceQ(n: number, d: number, max: 1 | 2, context = 0): PlaceProblem {
  return place(PLACE_CONTEXTS[context % PLACE_CONTEXTS.length](tf(n, d), tf(1, d)), n / d, 0, max, {
    step: 1 / d,
    tol: 0.5 / d,
    denom: d,
    labelEvery: d,
    hint: `The space from 0 to 1 is cut into ${d} equal jumps. Each jump is ${tf(1, d)}.`,
    explain:
      n === d
        ? steps(`${tf(d, d)} is ${d} jumps of ${tf(1, d)}: one whole.`, 'Put the marker right on **1**.')
        : n > d
          ? steps(`Each jump is ${tf(1, d)}, and ${d} jumps reach 1.`, `${tf(n, d)} is ${n - d} more jump${n - d > 1 ? 's' : ''} past 1.`, `Count ${n} jumps from 0 in all and put the marker there.`)
          : steps(`Each jump is ${tf(1, d)}.`, `Count ${n} jump${n > 1 ? 's' : ''} from 0 to land on ${tf(n, d)}.`),
  });
}

/**
 * Set the clock to h:mm, to the nearest 5 minutes (2.MD.C.7), with the usual
 * slips as known wrong answers: hands swapped, the minutes off by one five,
 * and the hour on either side.
 */
export function clockSetQ(h: number, m: number): WidgetProblem {
  const t = `${h}:${String(m).padStart(2, '0')}`;
  return widgetQ(`Set the clock to **${t}**.`, { w: 'clock', h, m, step: 5 }, {
    wrong: [[{ h: m / 5, m: (h * 5) % 60 }, 'clock-hands-swap'], [{ m: (m + 5) % 60 }, 'clock-count-fives'], [{ m: (m + 55) % 60 }, 'clock-count-fives'], [{ h: (h % 12) + 1 }, 'clock-hour-past'], [{ h: h === 1 ? 12 : h - 1 }, 'clock-hour-past']],
    hint: 'Move the long hand first: count by fives to the minutes. Then check where the short hand is.',
    explain: steps(`${m} minutes: count by fives (${Array.from({ length: m / 5 }, (_, i) => (i + 1) * 5).join(', ')}), so the long hand points to ${m / 5}.`, `The short hand is just past ${h}, on its way to ${(h % 12) + 1}.`, `That shows **${t}**.`),
  });
}

/* ---------- answer by doing: widget, expression, graph and ordering problems ---------- */

/** A known wrong answer for a "do" problem: the wrong target (or order, or expression) and its misconception. */
export type Slip<T> = [T, MisconceptionId];

/**
 * Answer with a widget (see src/widgets/answers.ts for the task types).
 * Each known wrong answer overrides part of the task's target, e.g.
 * `[{ n: 1 }, 'count-skipped']`. Wrong targets that the widget cannot show,
 * or that would also be right, are dropped (like duplicate choices in `mc()`).
 */
export function widgetQ<T extends WidgetTask>(q: string, task: T, o: Opts & { wrong?: Slip<Partial<Extract<WidgetTask, { w: T['w'] }>>>[] } = {}): WidgetProblem {
  const seen = new Set<string>();
  const wrong: KnownWrong<WidgetTask>[] = [];
  for (const [part, mis] of o.wrong ?? []) {
    const v = { ...task, ...part } as WidgetTask;
    const key = JSON.stringify(v);
    if (seen.has(key) || widgetLimits(v) || checkWidget(task, solveWidget(v))) continue;
    seen.add(key);
    wrong.push({ v, mis });
  }
  return { kind: 'widget', q, task, wrong: wrong.length ? wrong : undefined, hint: o.hint, explain: o.explain, visual: o.visual };
}

/**
 * Type an expression, graded by equivalence (`answer` in typed syntax,
 * e.g. "2x+3"). Known wrong expressions equal to the answer are dropped.
 */
export function exprQ(
  q: string,
  answer: string,
  o: Opts & Partial<Pick<ExprProblem, 'vars' | 'prefix' | 'form' | 'plusC' | 'domain' | 'keys' | 'tex'>> & { wrong?: Slip<string>[] } = {},
): ExprProblem {
  const vars = o.vars ?? ['x'];
  const opts = { vars, domain: o.domain, plusC: o.plusC };
  const ref = tryParse(answer);
  const wrong: KnownWrong<string>[] = [];
  for (const [v, mis] of o.wrong ?? []) {
    const n = tryParse(v);
    if (!('node' in n) || !('node' in ref) || equivalent(n.node, ref.node, opts) || wrong.some((w) => w.v === v)) continue;
    wrong.push({ v, mis });
  }
  return { kind: 'expr', q, answer, vars, prefix: o.prefix, form: o.form, plusC: o.plusC, domain: o.domain, keys: o.keys, tex: o.tex, wrong: wrong.length ? wrong : undefined, hint: o.hint, explain: o.explain, visual: o.visual };
}

/** The default graph grid: −6 to 6 both ways. */
export const VIEW6: GraphView = { x0: -6, x1: 6, y0: -6, y1: 6 };

/** Graph input on a grid. Wrong tasks that the view cannot show, or that would also be right, are dropped. */
export function graphQ(q: string, task: GraphTask, o: Opts & { view?: GraphView; wrong?: Slip<GraphTask>[] } = {}): GraphProblem {
  const view = o.view ?? VIEW6;
  const wrong: KnownWrong<GraphTask>[] = [];
  for (const [v, mis] of o.wrong ?? []) {
    const s = solveGraph(v, view);
    if (!s || checkGraph(task, s) || wrong.some((w) => JSON.stringify(w.v) === JSON.stringify(v))) continue;
    wrong.push({ v, mis });
  }
  return { kind: 'graph', q, task, view, wrong: wrong.length ? wrong : undefined, hint: o.hint, explain: o.explain, visual: o.visual };
}

/**
 * Put items in order (`items` listed in the right order, top to bottom).
 * They are shown shuffled, never already right, and if possible not in a
 * known wrong order either. `rank` lets independent items swap places.
 */
export function orderQ(q: string, items: string[], o: Opts & { rank?: number[]; after?: number[][]; ends?: [string, string]; wrong?: Slip<number[]>[] } = {}): OrderProblem {
  const base: OrderProblem = { kind: 'order', q, items, rank: o.rank, after: o.after, start: [], ends: o.ends, hint: o.hint, explain: o.explain, visual: o.visual };
  const wrong: KnownWrong<number[]>[] = [];
  for (const [v, mis] of o.wrong ?? []) if (!checkOrder(base, v) && !wrong.some((w) => sameOrder(base, w.v, v))) wrong.push({ v, mis });
  const idx = items.map((_, i) => i);
  let start = idx.slice().reverse();
  for (let i = 0; i < 30; i++) {
    const s = R.shuffle(idx.slice());
    if (checkOrder(base, s)) continue;
    start = s;
    if (!wrong.some((w) => sameOrder(base, w.v, s))) break;
  }
  return { ...base, start, wrong: wrong.length ? wrong : undefined };
}

/** Indices of `items` sorted by `key` (for writing a known wrong order, e.g. decimals by length). */
export function orderBy<T>(items: T[], key: (x: T) => number): number[] {
  return items.map((_, i) => i).sort((a, b) => key(items[a]) - key(items[b]) || a - b);
}

/** Plausible numeric distractors near `ans`. */
export function near(ans: number, o: { min?: number; max?: number; spread?: number; step?: number } = {}): number[] {
  const step = o.step ?? 1;
  const spread = o.spread ?? Math.max(3, Math.round(Math.abs(ans) * 0.15));
  const min = o.min ?? -Infinity;
  const max = o.max ?? Infinity;
  // Closest values first, so small answers get small, believable distractors.
  const tiers = [
    [ans + step, ans - step],
    [ans + 2 * step, ans - 2 * step],
    [ans + spread * step, ans - spread * step, ans * 2],
    [ans + 3 * step, ans - 3 * step, ans + 10 * step, ans - 10 * step],
  ];
  const key = (v: number) => +(Math.round(v / step) * step).toFixed(6);
  const out: number[] = [];
  const a = key(ans);
  for (const t of tiers) {
    for (const v of R.shuffle(t.map(key))) {
      if (v !== a && v >= min && v <= max && !out.includes(v)) out.push(v);
      if (out.length >= 4) return out;
    }
  }
  return out;
}

/** Pick `k` items from pool, excluding `not`. */
export function others<T>(pool: readonly T[], not: T, k = 3): T[] {
  return R.sample(
    pool.filter((p) => p !== not),
    k,
  );
}

/* ---------- visual snippets for young learners ---------- */

/** A grid of emoji, e.g. emo('🍎', 7). */
export function emo(e: string, n: number, perRow = 5): string {
  let s = '<div class="emo-grid" style="--per:' + Math.min(perRow, Math.max(1, n)) + '">';
  for (let i = 0; i < n; i++) s += `<span>${e}</span>`;
  return s + '</div>';
}

/** Several emoji groups separated by a symbol, e.g. 🍎🍎 + 🍎🍎🍎. */
export function emoGroups(groups: [string, number][], sep = '+'): string {
  return (
    '<div class="emo-groups">' +
    groups.map(([e, n]) => emo(e, n, Math.min(5, n))).join(`<b class="emo-sep">${sep}</b>`) +
    '</div>'
  );
}

/** A ten-frame with n filled dots. */
export function tenFrame(n: number, color = '#22d3ee'): string {
  const frames = Math.max(1, Math.ceil(n / 10));
  // For screen readers: each frame row by row, as a learner sees it ("top row full, bottom row 2").
  const said = Array.from({ length: frames }, (_, f) => {
    const k = Math.max(0, Math.min(10, n - f * 10));
    return `${frames > 1 ? `ten-frame ${f + 1}: ` : 'A ten-frame: '}top row ${Math.min(5, k)} of 5 dots, bottom row ${Math.max(0, k - 5)} of 5 dots`;
  }).join('; ');
  let s = `<div class="tf-wrap" role="img" aria-label="${said}">`;
  for (let f = 0; f < frames; f++) {
    s += '<div class="tf">';
    for (let i = 0; i < 10; i++) {
      const on = f * 10 + i < n;
      s += `<i style="${on ? `background:${color}` : ''}"></i>`;
    }
    s += '</div>';
  }
  return s + '</div>';
}

/** Small inline SVG bar of a fraction (n of d parts shaded). */
export function fracBar(n: number, d: number, color = '#fb923c'): string {
  const w = 240;
  const cw = w / d;
  let rects = '';
  for (let i = 0; i < d; i++) {
    rects += `<rect x="${i * cw + 1}" y="1" width="${cw - 2}" height="34" rx="5" fill="${i < n ? color : 'rgba(255,255,255,.08)'}" stroke="rgba(255,255,255,.35)"/>`;
  }
  return `<svg class="pv-svg" viewBox="0 0 ${w} 36" width="${w}" height="36" role="img" aria-label="A bar cut into ${d} equal parts, ${n} shaded">${rects}</svg>`;
}

/** Small inline SVG pie of a fraction. */
export function fracPie(n: number, d: number, color = '#fb923c', size = 90): string {
  const r = size / 2 - 3;
  const c = size / 2;
  let paths = '';
  for (let i = 0; i < d; i++) {
    const a0 = (i / d) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / d) * 2 * Math.PI - Math.PI / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p =
      d === 1
        ? `<circle cx="${c}" cy="${c}" r="${r}" fill="${n ? color : 'rgba(255,255,255,.08)'}" stroke="rgba(255,255,255,.5)"/>`
        : `<path d="M${c},${c} L${c + r * Math.cos(a0)},${c + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${c + r * Math.cos(a1)},${c + r * Math.sin(a1)} Z" fill="${i < n ? color : 'rgba(255,255,255,.08)'}" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/>`;
    paths += p;
  }
  return `<svg class="pv-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="A circle cut into ${d} equal parts, ${n} shaded">${paths}</svg>`;
}

/**
 * Where a clock's hands point, in words, without saying the time (reading
 * it is the skill): "The short hand is between the 3 and the 4. The long hand
 * points at the 6."
 */
export function clockWords(hh: number, mm: number): string {
  const h = ((hh % 12) + 12) % 12 || 12;
  const next = (h % 12) + 1;
  const hour = mm === 0 ? `points at the ${h}` : mm < 15 ? `is just past the ${h}` : mm >= 45 ? `is nearly at the ${next}` : `is between the ${h} and the ${next}`;
  const mark = mm / 5;
  const minute = Number.isInteger(mark) ? `points at the ${mark || 12}` : `points between the ${Math.floor(mark) || 12} and the ${Math.floor(mark) + 1}`;
  return `A clock. The short hand ${hour}. The long hand ${minute}.`;
}

/** Simple analog clock face SVG. */
export function clockSvg(hh: number, mm: number, size = 130): string {
  const c = size / 2;
  const r = c - 4;
  let ticks = '';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * 2 * Math.PI - Math.PI / 2;
    ticks += `<text x="${c + (r - 14) * Math.cos(a)}" y="${c + (r - 14) * Math.sin(a) + 5}" text-anchor="middle" font-size="13" fill="#e8ecff" font-family="Fredoka Variable, sans-serif">${i}</text>`;
  }
  const ma = (mm / 60) * 2 * Math.PI - Math.PI / 2;
  const ha = (((hh % 12) + mm / 60) / 12) * 2 * Math.PI - Math.PI / 2;
  return `<svg class="pv-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${clockWords(hh, mm)}">
  <circle cx="${c}" cy="${c}" r="${r}" fill="rgba(255,255,255,.06)" stroke="#a78bfa" stroke-width="3"/>${ticks}
  <line x1="${c}" y1="${c}" x2="${c + r * 0.5 * Math.cos(ha)}" y2="${c + r * 0.5 * Math.sin(ha)}" stroke="#fcd34d" stroke-width="5" stroke-linecap="round"/>
  <line x1="${c}" y1="${c}" x2="${c + r * 0.78 * Math.cos(ma)}" y2="${c + r * 0.78 * Math.sin(ma)}" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
  <circle cx="${c}" cy="${c}" r="4" fill="#fff"/></svg>`;
}

/** Inline SVG of a simple shape by name. */
export function shapeSvg(name: string, color = '#60a5fa', size = 70): string {
  const c = size / 2;
  const r = size / 2 - 4;
  const poly = (n: number, rot = -Math.PI / 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = rot + (i / n) * 2 * Math.PI;
      return `${c + r * Math.cos(a)},${c + r * Math.sin(a)}`;
    }).join(' ');
  let body = '';
  switch (name) {
    case 'circle':
      body = `<circle cx="${c}" cy="${c}" r="${r}"/>`;
      break;
    case 'triangle':
      body = `<polygon points="${poly(3)}"/>`;
      break;
    case 'square':
      body = `<rect x="6" y="6" width="${size - 12}" height="${size - 12}" rx="2"/>`;
      break;
    case 'rectangle':
      body = `<rect x="3" y="${size * 0.25}" width="${size - 6}" height="${size * 0.5}" rx="2"/>`;
      break;
    case 'pentagon':
      body = `<polygon points="${poly(5)}"/>`;
      break;
    case 'hexagon':
      body = `<polygon points="${poly(6, 0)}"/>`;
      break;
    case 'octagon':
      body = `<polygon points="${poly(8, Math.PI / 8)}"/>`;
      break;
    case 'rhombus':
      body = `<polygon points="${c},4 ${size - 10},${c} ${c},${size - 4} 10,${c}"/>`;
      break;
    case 'trapezoid':
      body = `<polygon points="${size * 0.28},${size * 0.22} ${size * 0.72},${size * 0.22} ${size - 4},${size * 0.78} 4,${size * 0.78}"/>`;
      break;
    case 'parallelogram':
      body = `<polygon points="${size * 0.3},${size * 0.25} ${size - 4},${size * 0.25} ${size * 0.7},${size * 0.75} 4,${size * 0.75}"/>`;
      break;
    case 'oval':
      body = `<ellipse cx="${c}" cy="${c}" rx="${r}" ry="${r * 0.62}"/>`;
      break;
    case 'star':
      body = `<polygon points="${Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 10) * 2 * Math.PI;
        const rr = i % 2 ? r * 0.45 : r;
        return `${c + rr * Math.cos(a)},${c + rr * Math.sin(a)}`;
      }).join(' ')}"/>`;
      break;
    default:
      body = `<circle cx="${c}" cy="${c}" r="${r}"/>`;
  }
  return `<svg class="pv-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${SHAPE_WORDS[name] ?? SHAPE_WORDS.circle}"><g fill="${color}" fill-opacity=".35" stroke="${color}" stroke-width="3" stroke-linejoin="round">${body}</g></svg>`;
}

/** What a shape looks like, without its name (naming it is often the question). */
const SHAPE_WORDS: Record<string, string> = {
  circle: 'A round shape with no sides and no corners',
  oval: 'A stretched round shape with no sides and no corners',
  triangle: 'A shape with 3 straight sides and 3 corners',
  square: 'A shape with 4 equal straight sides and 4 square corners',
  rectangle: 'A shape with 4 straight sides, 2 long and 2 short, and 4 square corners',
  pentagon: 'A shape with 5 equal straight sides and 5 corners',
  hexagon: 'A shape with 6 equal straight sides and 6 corners',
  octagon: 'A shape with 8 equal straight sides and 8 corners',
  rhombus: 'A slanted shape with 4 equal straight sides and no square corners',
  trapezoid: 'A shape with 4 straight sides: a short top side parallel to a longer bottom side',
  parallelogram: 'A slanted shape with 4 straight sides, opposite sides parallel and equal',
  star: 'A star with 5 points',
};

/** Row of coins, e.g. coins([25, 10, 10, 1]). Values in cents (100 = $1 bill). */
export function coins(values: number[]): string {
  const style: Record<number, [string, string, number]> = {
    1: ['#c97a3d', '1¢', 30],
    5: ['#b8c0cc', '5¢', 36],
    10: ['#cfd6e0', '10¢', 28],
    25: ['#dfe5ee', '25¢', 42],
    100: ['#4ade80', '$1', 0],
  };
  return (
    '<div class="pv-row">' +
    values
      .map((v) => {
        const [c, lab, d] = style[v] ?? ['#ccc', v + '¢', 34];
        if (v === 100) return `<svg class="pv-svg" width="84" height="44" viewBox="0 0 84 44" role="img" aria-label="a dollar bill"><rect x="2" y="2" width="80" height="40" rx="6" fill="#14532d" stroke="${c}" stroke-width="2.5"/><circle cx="42" cy="22" r="11" fill="none" stroke="${c}" stroke-width="2"/><text x="42" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="${c}" font-family="Fredoka Variable,sans-serif">$1</text></svg>`;
        return `<svg class="pv-svg" width="${d + 4}" height="${d + 4}" viewBox="0 0 ${d + 4} ${d + 4}" role="img" aria-label="${COIN_WORDS[v] ?? `${v} cents`}"><circle cx="${d / 2 + 2}" cy="${d / 2 + 2}" r="${d / 2}" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><circle cx="${d / 2 + 2}" cy="${d / 2 + 2}" r="${d / 2 - 4}" fill="none" stroke="rgba(255,255,255,.35)"/><text x="${d / 2 + 2}" y="${d / 2 + 6}" text-anchor="middle" font-size="${Math.max(10, d / 3)}" font-weight="800" fill="#1f2937" font-family="Fredoka Variable,sans-serif">${lab}</text></svg>`;
      })
      .join('') +
    '</div>'
  );
}

/** Base-ten blocks picture: hundreds flats, tens rods, ones cubes. */
export function blocks(hundreds: number, tens: number, ones: number): string {
  const u = 9;
  let x = 4;
  let s = '';
  for (let i = 0; i < hundreds; i++) {
    s += `<rect x="${x}" y="4" width="${u * 10}" height="${u * 10}" fill="#60a5fa" fill-opacity=".35" stroke="#93c5fd"/>`;
    for (let k = 1; k < 10; k++) s += `<line x1="${x + k * u}" y1="4" x2="${x + k * u}" y2="${4 + u * 10}" stroke="#93c5fd" stroke-opacity=".5"/><line x1="${x}" y1="${4 + k * u}" x2="${x + u * 10}" y2="${4 + k * u}" stroke="#93c5fd" stroke-opacity=".5"/>`;
    x += u * 10 + 10;
  }
  for (let i = 0; i < tens; i++) {
    s += `<rect x="${x}" y="4" width="${u}" height="${u * 10}" fill="#34d399" fill-opacity=".45" stroke="#6ee7b7"/>`;
    for (let k = 1; k < 10; k++) s += `<line x1="${x}" y1="${4 + k * u}" x2="${x + u}" y2="${4 + k * u}" stroke="#6ee7b7" stroke-opacity=".6"/>`;
    x += u + 6;
  }
  x += 4;
  for (let i = 0; i < ones; i++) {
    s += `<rect x="${x + (i % 3) * (u + 3)}" y="${4 + u * 10 - (Math.floor(i / 3) + 1) * (u + 3)}" width="${u}" height="${u}" fill="#fcd34d" stroke="#fde68a"/>`;
  }
  x += ones ? 3 * (u + 3) : 0;
  const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return `<svg class="pv-svg" width="${x + 4}" height="${u * 10 + 8}" viewBox="0 0 ${x + 4} ${u * 10 + 8}" role="img" aria-label="Base-ten blocks: ${pl(hundreds, 'flat of a hundred', 'flats of a hundred')}, ${pl(tens, 'rod of ten', 'rods of ten')}, ${pl(ones, 'single cube', 'single cubes')}">${s}</svg>`;
}

const COIN_WORDS: Record<number, string> = { 1: 'a penny, 1 cent', 5: 'a nickel, 5 cents', 10: 'a dime, 10 cents', 25: 'a quarter, 25 cents' };

/** Simple bar chart SVG from [label, value] pairs. */
export function barChart(data: [string, number][], o: { max?: number; color?: string; unit?: string } = {}): string {
  const W = 320;
  const H = 170;
  const max = o.max ?? Math.max(...data.map((d) => d[1]), 1);
  const bw = (W - 40) / data.length;
  let s = `<line x1="30" y1="${H - 24}" x2="${W}" y2="${H - 24}" stroke="#aab4de"/><line x1="30" y1="6" x2="30" y2="${H - 24}" stroke="#aab4de"/>`;
  const step = max > 10 ? Math.ceil(max / 5) : 1;
  for (let v = 0; v <= max; v += step) {
    const y = H - 24 - (v / max) * (H - 36);
    s += `<line x1="30" y1="${y}" x2="${W}" y2="${y}" stroke="rgba(170,180,222,.15)"/><text x="24" y="${y + 4}" text-anchor="end" font-size="10" fill="#aab4de">${v}</text>`;
  }
  data.forEach(([lab, v], i) => {
    const h = (v / max) * (H - 36);
    const x = 36 + i * bw;
    s += `<rect x="${x}" y="${H - 24 - h}" width="${bw - 12}" height="${h}" rx="4" fill="${o.color ?? '#a3e635'}" fill-opacity=".8"/>`;
    s += `<text x="${x + (bw - 12) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="#eef1ff">${lab}</text>`;
  });
  const said = `Bar chart: ${data.map(([lab, v]) => `${lab} ${v}${o.unit ? ' ' + o.unit : ''}`).join(', ')}`;
  return `<svg class="pv-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${said.replace(/"/g, '&quot;')}">${s}</svg>`;
}

/** An object (colored bar) lying on a ruler marked 0..len units. */
export function rulerSvg(objLen: number, len = 10, unit = 'cm', start = 0, color = '#f472b6'): string {
  const u = Math.min(30, 300 / len);
  const W = len * u + 30;
  let s = `<rect x="10" y="40" width="${len * u + 10}" height="34" rx="4" fill="#fde68a" fill-opacity=".9"/>`;
  for (let i = 0; i <= len; i++) {
    s += `<line x1="${15 + i * u}" y1="40" x2="${15 + i * u}" y2="${52}" stroke="#78350f" stroke-width="1.5"/><text x="${15 + i * u}" y="66" text-anchor="middle" font-size="10" fill="#78350f" font-weight="700">${i}</text>`;
  }
  s += `<rect x="${15 + start * u}" y="14" width="${objLen * u}" height="20" rx="8" fill="${color}"/>`;
  s += `<text x="${W - 4}" y="88" text-anchor="end" font-size="10" fill="#aab4de">${unit}</text>`;
  return `<svg class="pv-svg" width="${W}" height="92" viewBox="0 0 ${W} 92" role="img" aria-label="A ruler marked 0 to ${len} ${unit}. The object starts at the ${start} mark and ends at the ${start + objLen} mark.">${s}</svg>`;
}

/** Tally marks for n. */
export function tally(n: number): string {
  let s = '';
  for (let g = 0; g < Math.floor(n / 5); g++) s += '𝍸 ';
  s += '|'.repeat(n % 5);
  const g = Math.floor(n / 5);
  const said = n ? `Tally marks: ${g ? `${g} bundle${g === 1 ? '' : 's'} of five` : ''}${g && n % 5 ? ' and ' : ''}${n % 5 ? `${n % 5} single mark${n % 5 === 1 ? '' : 's'}` : ''}` : 'No tally marks';
  return `<span role="img" aria-label="${said}" style="font-size:1.8rem;letter-spacing:2px">${s.trim() || '0'}</span>`;
}
