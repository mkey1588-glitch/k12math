/**
 * Grading for the "answer by doing" kinds: widget answers, typed
 * expressions, graph input, and ordering (Parsons) problems.
 *
 * Every kind works the same way: a learner's input is graded by a pure
 * checker, a known wrong answer that matches names the misconception for the
 * feedback, and `solution()` gives a canonical right input. QA uses these to
 * check that every generated problem's canonical answer passes, that its
 * known wrong answers fail, and that the target is reachable; the renderer,
 * the dev playtest bot and the e2e tests use the same functions.
 * Pure (no DOM).
 */
import { checkWidget, solveWidget, startWidget, specOf, type WidgetState } from '../widgets/answers';
import { equivalent, formProblem, toTex, tryParse, varsOf, type Node } from '../core/algebra';
import { fmt, Frac } from '../core/frac';
import type { ExprProblem, GraphProblem, GraphTask, GraphView, OrderProblem, Problem, WidgetProblem } from '../data/types';
import type { MisconceptionId } from '../data/misconceptions';

export type DoProblem = WidgetProblem | ExprProblem | GraphProblem | OrderProblem;
export type Pt = [number, number];

/** The state of the graph pad. */
export type GraphState =
  | { g: 'points'; pts: Pt[] }
  | { g: 'line'; a: Pt; b: Pt }
  | { g: 'parabola'; v: Pt; p: Pt }
  | { g: 'region'; a: Pt; b: Pt; solid: boolean; side: 'above' | 'below' | null };

/** What the learner submits for each kind. */
export type InputOf<P extends DoProblem> = P extends WidgetProblem ? WidgetState : P extends ExprProblem ? string : P extends GraphProblem ? GraphState : number[];
export type Input = WidgetState | string | GraphState | number[];

/**
 * A graded answer. `retry` means the input could not be graded yet (an
 * expression that does not parse, or one that is equal to the answer but
 * not in the asked-for form): the learner fixes it and tries again.
 */
export type Verdict = { ok: boolean; mis?: MisconceptionId } | { retry: string };

export const isDo = (p: Problem): p is DoProblem => p.kind === 'widget' || p.kind === 'expr' || p.kind === 'graph' || p.kind === 'order';

/* ------------------------------ expressions ------------------------------ */

const exprOpts = (p: ExprProblem) => ({ vars: p.vars, domain: p.domain, plusC: p.plusC });
const parsed = new Map<string, Node | null>();
function node(src: string): Node | null {
  if (!parsed.has(src)) {
    const r = tryParse(src);
    parsed.set(src, 'node' in r ? r.node : null);
  }
  return parsed.get(src)!;
}

/** Map typed letters onto the problem's letters (X → x) and drop a typed "y =" that the prefix already shows. */
export function normalizeEntry(p: ExprProblem, raw: string): string {
  let s = raw.trim();
  // The prefix's left side, such as "y", "a_n", "f'(x)" or "f(x + 3)".
  const lhs = /^\s*\$?\s*([a-zA-Z](?:_[a-z])?['′]?(?:\([^)]*\))?)\s*=\s*\$?\s*$/.exec(p.prefix ?? '');
  if (lhs) {
    // Match the typed left side loosely: any spacing, ′ for ', and a_n typed as an.
    const pattern = [...lhs[1].replace(/\s+/g, '')]
      .map((c) => (/[()+*^.\-]/.test(c) ? `\\${c}` : /['′]/.test(c) ? "['′]" : c === '_' ? '_?' : c))
      .join('\\s*');
    s = s.replace(new RegExp(`^\\s*${pattern}\\s*=`, 'i'), '');
  }
  return s.replace(/[A-Z]/g, (ch) => (p.vars.includes(ch) || (p.plusC && ch === 'C') ? ch : p.vars.includes(ch.toLowerCase()) ? ch.toLowerCase() : ch));
}

export function gradeExpr(p: ExprProblem, raw: string): Verdict {
  const r = tryParse(normalizeEntry(p, raw));
  if ('error' in r) return { retry: r.error };
  const allowed = new Set([...p.vars, ...(p.plusC ? ['C'] : [])]);
  const extra = [...varsOf(r.node)].filter((v) => !allowed.has(v));
  if (extra.length) return { retry: `Use only ${p.vars.join(' and ')} as letters (not ${extra.join(', ')}).` };
  const ref = node(p.answer);
  if (!ref) return { ok: false };
  if (equivalent(r.node, ref, exprOpts(p))) {
    const why = p.form ? formProblem(r.node, p.form) : null;
    return why ? { retry: why } : { ok: true };
  }
  const hit = p.wrong?.find((w) => {
    const n = node(w.v);
    return n && equivalent(r.node, n, exprOpts(p));
  });
  return { ok: false, mis: hit?.mis };
}

/* ------------------------------ graphs ------------------------------ */

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const samePt = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
/** Slope of the line through two points (Infinity when vertical). */
export const slope = (a: Pt, b: Pt) => (b[0] === a[0] ? Infinity : (b[1] - a[1]) / (b[0] - a[0]));

function lineMeets(t: { m?: number; b?: number; through?: Pt }, a: Pt, b: Pt): boolean {
  if (samePt(a, b)) return false;
  const m = slope(a, b);
  if (t.m !== undefined && !(Number.isFinite(m) && close(m, t.m))) return false;
  if (t.b !== undefined && !(Number.isFinite(m) && close(a[1] - m * a[0], t.b))) return false;
  if (t.through) {
    const [x, y] = t.through;
    if (!close((y - a[1]) * (b[0] - a[0]), (b[1] - a[1]) * (x - a[0]))) return false;
  }
  return true;
}

export function checkGraph(t: GraphTask, s: GraphState): boolean {
  if (t.g !== s.g) return false;
  switch (t.g) {
    case 'points': {
      const pts = (s as Extract<GraphState, { g: 'points' }>).pts;
      const key = (p: Pt) => `${p[0]},${p[1]}`;
      const want = new Set(t.pts.map(key));
      const got = new Set(pts.map(key));
      return want.size === got.size && [...want].every((k) => got.has(k));
    }
    case 'line': {
      const st = s as Extract<GraphState, { g: 'line' }>;
      return lineMeets(t, st.a, st.b);
    }
    case 'parabola': {
      const st = s as Extract<GraphState, { g: 'parabola' }>;
      if (st.v[0] === st.p[0]) return false;
      const a = (st.p[1] - st.v[1]) / (st.p[0] - st.v[0]) ** 2;
      return close(a, t.a) && st.v[0] === t.h && st.v[1] === t.k;
    }
    case 'region': {
      const st = s as Extract<GraphState, { g: 'region' }>;
      return lineMeets({ m: t.m, b: t.b }, st.a, st.b) && st.solid === t.op.endsWith('=') && st.side === (t.op.startsWith('>') ? 'above' : 'below');
    }
  }
}

const inView = (v: GraphView, p: Pt) => p[0] >= v.x0 && p[0] <= v.x1 && p[1] >= v.y0 && p[1] <= v.y1;
const center = (v: GraphView): Pt => [Math.round((v.x0 + v.x1) / 2), Math.round((v.y0 + v.y1) / 2)];

/** Grid points of the view on y = mx + b, ordered from the middle of the view outward. */
function gridPointsOn(m: number, b: number, v: GraphView): Pt[] {
  const out: Pt[] = [];
  for (let x = v.x0; x <= v.x1; x++) {
    const y = m * x + b;
    const ry = Math.round(y);
    if (Math.abs(y - ry) < 1e-9 && ry >= v.y0 && ry <= v.y1) out.push([x, ry]);
  }
  const [cx, cy] = center(v);
  return out.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
}

/** Two grid points of the view that meet a line task, or null when none fit. */
function linePair(t: { m?: number; b?: number; through?: Pt }, v: GraphView): [Pt, Pt] | null {
  const m = t.m ?? 1;
  const bs = t.through ? [t.through[1] - m * t.through[0]] : t.b !== undefined ? [t.b] : [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
  for (const b of bs) {
    const pts = gridPointsOn(m, b, v);
    if (pts.length < 2) continue;
    // The two points nearest the middle, left to right.
    const [p, q] = [pts[0], pts.find((x) => !samePt(x, pts[0]))!].sort((a, c) => a[0] - c[0]);
    if (lineMeets(t, p, q)) return [p, q];
  }
  return null;
}

/** A state that meets a graph task within the view, or null when the view cannot show it. */
export function solveGraph(t: GraphTask, v: GraphView): GraphState | null {
  switch (t.g) {
    case 'points':
      return t.pts.every((p) => inView(v, p)) ? { g: 'points', pts: t.pts.map((p) => [p[0], p[1]] as Pt) } : null;
    case 'line': {
      const pr = linePair(t, v);
      return pr ? { g: 'line', a: pr[0], b: pr[1] } : null;
    }
    case 'parabola': {
      if (!inView(v, [t.h, t.k])) return null;
      for (const dx of [1, -1, 2, -2, 3, -3, 4, -4]) {
        const p: Pt = [t.h + dx, t.k + t.a * dx * dx];
        if (Number.isInteger(p[1]) && inView(v, p)) return { g: 'parabola', v: [t.h, t.k], p };
      }
      return null;
    }
    case 'region': {
      const pr = linePair({ m: t.m, b: t.b }, v);
      return pr ? { g: 'region', a: pr[0], b: pr[1], solid: t.op.endsWith('='), side: t.op.startsWith('>') ? 'above' : 'below' } : null;
    }
  }
}

/** The pad's starting state: visible handles that do not already answer the task. */
export function startGraph(t: GraphTask, v: GraphView): GraphState {
  const [cx, cy] = center(v);
  const lo = Math.max(v.y0 + 1, cy - 2);
  const lines: [Pt, Pt][] = [
    [[cx - 2, lo], [cx + 2, lo]],
    [[cx - 2, lo], [cx + 1, lo + 3]],
    [[cx - 1, cy + 2], [cx + 2, cy - 1]],
  ];
  switch (t.g) {
    case 'points':
      return { g: 'points', pts: [] };
    case 'line': {
      const [a, b] = lines.find(([a, b]) => !lineMeets(t, a, b)) ?? lines[0];
      return { g: 'line', a, b };
    }
    case 'parabola': {
      const opts: [Pt, Pt][] = [
        [[cx, lo], [cx + 2, lo + 2]],
        [[cx, cy], [cx + 1, cy + 2]],
      ];
      const [vv, p] = opts.find(([vv, p]) => !checkGraph(t, { g: 'parabola', v: vv, p })) ?? opts[0];
      return { g: 'parabola', v: vv, p };
    }
    case 'region':
      return { g: 'region', a: lines[0][0], b: lines[0][1], solid: true, side: null };
  }
}

/* ------------------------------ ordering ------------------------------ */

const ranks = (p: OrderProblem) => p.rank ?? p.items.map((_, i) => i);
const isPerm = (o: number[], n: number) => o.length === n && new Set(o).size === n && o.every((i) => Number.isInteger(i) && i >= 0 && i < n);

/**
 * Right when the order is a permutation that puts every item after the items
 * it depends on (`after`), or whose ranks never go down (`rank`, default: the
 * written order).
 */
export function checkOrder(p: OrderProblem, order: number[]): boolean {
  if (!isPerm(order, p.items.length)) return false;
  if (p.after) {
    const pos = new Map(order.map((it, i) => [it, i]));
    return p.after.every((deps, it) => deps.every((d) => pos.get(d)! < pos.get(it)!));
  }
  const r = ranks(p);
  return order.every((it, i) => i === 0 || r[order[i - 1]] <= r[it]);
}

/** Two orders count as the same when they only swap items of equal rank (exact match with `after`). */
export function sameOrder(p: OrderProblem, a: number[], b: number[]): boolean {
  if (p.after) return a.length === b.length && a.every((it, i) => it === b[i]);
  const r = ranks(p);
  return a.length === b.length && a.every((it, i) => r[it] === r[b[i]]);
}

/** Which positions hold an item that is in a right place. */
export function rightPlaces(p: OrderProblem, order: number[]): boolean[] {
  if (p.after) {
    const pos = new Map(order.map((it, i) => [it, i]));
    // Right when everything it depends on is above it and nothing that depends on it is.
    return order.map((it, i) => p.after![it].every((d) => pos.get(d)! < i) && p.after!.every((deps, other) => !deps.includes(it) || pos.get(other)! > i));
  }
  const r = ranks(p);
  const sorted = [...r].sort((a, b) => a - b);
  return order.map((it, i) => r[it] === sorted[i]);
}

/** Share of all orders that are right (for the guess rate). */
export function orderGuess(p: OrderProblem): number {
  const n = p.items.length;
  const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
  if (p.after) {
    // Count the orders that respect the dependencies (n is small).
    let right = 0;
    const perm = (pre: number[], rest: number[]): void => {
      if (!rest.length) {
        if (checkOrder(p, pre)) right++;
        return;
      }
      rest.forEach((x, i) => perm([...pre, x], [...rest.slice(0, i), ...rest.slice(i + 1)]));
    };
    perm([], p.items.map((_, i) => i));
    return right / fact(n);
  }
  const r = ranks(p);
  const groups = new Map<number, number>();
  for (const x of r) groups.set(x, (groups.get(x) ?? 0) + 1);
  return [...groups.values()].reduce((a, k) => a * fact(k), 1) / fact(r.length);
}

/* ------------------------------ every kind ------------------------------ */

/** Grade a learner's input. */
export function grade(p: DoProblem, input: Input): Verdict {
  switch (p.kind) {
    case 'expr':
      return gradeExpr(p, input as string);
    case 'widget': {
      const s = input as WidgetState;
      if (checkWidget(p.task, s)) return { ok: true };
      return { ok: false, mis: p.wrong?.find((w) => checkWidget(w.v, s))?.mis };
    }
    case 'graph': {
      const s = input as GraphState;
      if (checkGraph(p.task, s)) return { ok: true };
      return { ok: false, mis: p.wrong?.find((w) => checkGraph(w.v, s))?.mis };
    }
    case 'order': {
      const o = input as number[];
      if (checkOrder(p, o)) return { ok: true };
      return { ok: false, mis: p.wrong?.find((w) => sameOrder(p, o, w.v))?.mis };
    }
  }
}

/** A right input (QA, the playtest bot and e2e tests). */
export function solution(p: DoProblem): Input | null {
  switch (p.kind) {
    case 'expr':
      return p.answer;
    case 'widget':
      return solveWidget(p.task);
    case 'graph':
      return solveGraph(p.task, p.view);
    case 'order':
      return p.items.map((_, i) => i);
  }
}

/** An input that gives known wrong answer `i` (QA, the playtest bot and e2e tests). */
export function wrongInput(p: DoProblem, i = 0): Input | null {
  const w = p.wrong?.[i];
  if (!w) return null;
  switch (p.kind) {
    case 'expr':
      return w.v as string;
    case 'widget':
      return solveWidget(w.v as WidgetProblem['task']);
    case 'graph':
      return solveGraph(w.v as GraphTask, p.view);
    case 'order':
      return w.v as number[];
  }
}

/** The input the learner starts from (null for expressions, which start empty). */
export function startInput(p: DoProblem): Input | null {
  switch (p.kind) {
    case 'expr':
      return null;
    case 'widget':
      return startWidget(p.task);
    case 'graph':
      return startGraph(p.task, p.view);
    case 'order':
      return p.start;
  }
}

/* ------------------------------ answer text ------------------------------ */

const texNum = (v: number) => {
  if (Number.isInteger(v)) return String(v);
  for (let d = 2; d <= 12; d++) if (Math.abs(Math.round(v * d) - v * d) < 1e-9) return new Frac(Math.round(v * d), d).tex();
  return fmt(v, 3);
};
const coefX = (m: number) => (m === 1 ? 'x' : m === -1 ? '-x' : `${texNum(m)}x`);
/** TeX for y = mx + b with tidy signs. */
export function lineTex(m: number, b: number, op = '='): string {
  const sym = { '=': '=', '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge' }[op] ?? op;
  const rhs = m === 0 ? texNum(b) : `${coefX(m)}${b === 0 ? '' : b < 0 ? ` - ${texNum(-b)}` : ` + ${texNum(b)}`}`;
  return `y ${sym} ${rhs}`;
}
const ptTex = (p: Pt) => `(${p[0]}, ${p[1]})`;

/** The answer to a graph task, as markup. */
export function showGraph(t: GraphTask): string {
  switch (t.g) {
    case 'points':
      return t.pts.length === 1 ? `the point $${ptTex(t.pts[0])}$` : `the points ${t.pts.map((p) => `$${ptTex(p)}$`).join(', ')}`;
    case 'line':
      if (t.m !== undefined && t.b !== undefined) return `the line $${lineTex(t.m, t.b)}$`;
      if (t.m !== undefined && t.through) return `the line through $${ptTex(t.through)}$ with slope $${texNum(t.m)}$`;
      return `any line with slope $${texNum(t.m ?? 1)}$, such as $${lineTex(t.m ?? 1, 0)}$`;
    case 'parabola': {
      const inner = t.h === 0 ? 'x' : `(x ${t.h < 0 ? '+' : '-'} ${Math.abs(t.h)})`;
      const a = t.a === 1 ? '' : t.a === -1 ? '-' : texNum(t.a);
      return `$y = ${a}${t.h === 0 ? 'x' : inner}^2${t.k === 0 ? '' : t.k < 0 ? ` - ${-t.k}` : ` + ${t.k}`}$: vertex $${ptTex([t.h, t.k])}$`;
    }
    case 'region':
      return `$${lineTex(t.m, t.b, t.op)}$: a ${t.op.endsWith('=') ? 'solid' : 'dashed'} line, shaded ${t.op.startsWith('>') ? 'above' : 'below'}`;
  }
}

/** The answer to a "do" problem as markup or HTML (for the feedback panel). */
export function showAnswer(p: DoProblem): string {
  switch (p.kind) {
    case 'expr': {
      const n = node(p.answer);
      return `$${p.prefix ? p.prefix.replace(/\$/g, '') + ' ' : ''}${p.tex ?? (n ? toTex(n) : p.answer)}${p.plusC ? ' + C' : ''}$`;
    }
    case 'widget':
      return specOf(p.task).show(p.task);
    case 'graph':
      return showGraph(p.task);
    case 'order':
      return p.items.join(' → ');
  }
}

/** Chance of a right answer without knowing the idea, by kind (mastery model). */
export function guessDo(p: DoProblem): number {
  switch (p.kind) {
    case 'expr':
      return 0.01;
    case 'widget':
      return Math.min(0.5, specOf(p.task).guess(p.task));
    case 'graph':
      return 0.02;
    case 'order':
      return Math.max(0.01, orderGuess(p));
  }
}

/** How much longer than a multiple-choice question an answer takes (clocks and speed bonuses scale by it). */
export function timeFactor(p: Problem): number {
  switch (p.kind) {
    case 'widget':
    case 'expr':
      return 1.5;
    case 'graph':
    case 'order':
      return 2;
    default:
      return 1;
  }
}
