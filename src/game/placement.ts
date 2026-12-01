/**
 * The placement check: 10–15 adaptive questions that find where a learner
 * stands in the prerequisite graph, in the style of knowledge-space theory.
 *
 * Two kinds of evidence are combined for every concept:
 *  - Level: a posterior over the learner's working level θ on the grade scale
 *    (θ ≈ 3.2 means "knows Grade 2, partway into Grade 3"), starting at their
 *    chosen grade. It lets misses pull the check down to easier grades.
 *  - Structure: a correct answer is evidence that the concept and all of its
 *    ancestors are known; a miss is evidence of a gap in the concept and all
 *    of its descendants. Evidence adds in log-odds.
 * Each question goes to the concept whose answer is expected to remove the
 * most uncertainty (entropy) across the whole graph.
 *
 * The result is a knowledge state: the concepts likely known (≥ 80%), closed
 * downward (everything they build on), minus anything that rests on a missed
 * question. Its outer fringe is the starting frontier.
 */
import { ALL, TOPO, ancestors, byId, descendants } from '../graph/graph';
import { prog, save, persist } from '../core/state';
import { ASSUME_AT, clamp, logit, sigmoid } from './memory';

export const PLACEMENT_MIN = 10;
export const PLACEMENT_MAX = 15;

/** θ grid on the grade scale, Kindergarten = 0 … Calculus = 12. */
const THETA = Array.from({ length: 57 }, (_, j) => -1 + j * 0.25);
/** How sharply the chance of knowing a concept falls across one grade. */
const STEEP = 3.2;
/** How far a learner may sit from their chosen grade. */
const PRIOR_SD = 1.3;
/** A learner who knows the concept still misses this often. */
const SLIP = 0.12;
/** "I don't know yet" from a learner who in fact knows it. */
const SLIP_UNSURE = 0.06;
/** Guess rate assumed when choosing questions (most are multiple choice). */
const TYPICAL_GUESS = 0.25;
/** After the minimum, stop once the best question would teach us less than this (nats). */
const STOP_GAIN = 0.25;
/** Evidence from a concept already mastered with stars. */
const STAR_EVIDENCE = 4;
const GRADES = 13;

export interface PlacementAnswer {
  id: string;
  ok: boolean;
  /** "I don't know yet" (or the time ran out). */
  unsure: boolean;
}

export interface PlacementResult {
  grade: number;
  /** Concepts assumed known (earned stars excluded), closed under prerequisites. */
  known: string[];
  /** Concepts asked and missed. */
  gaps: string[];
  /** The starting frontier: not known yet, every prerequisite known. Nearest the learner's level first. */
  frontier: string[];
  /** Probability known for every concept the check learned something about. */
  estimates: Record<string, number>;
  /** Working level on the grade scale. */
  level: number;
  asked: number;
}

const entropy = (p: number) => (p <= 1e-9 || p >= 1 - 1e-9 ? 0 : -p * Math.log(p) - (1 - p) * Math.log(1 - p));

export class Placement {
  readonly grade: number;
  readonly answers: PlacementAnswer[] = [];
  readonly min: number;
  readonly max: number;
  private readonly n = ALL.length;
  private readonly idx = new Map<string, number>();
  private readonly g: Int8Array;
  private readonly anc: Int32Array[];
  private readonly desc: Int32Array[];
  /** base[grade][j]: chance a learner at θ_j knows a concept of that grade. */
  private readonly base: Float64Array[];
  private readonly E: Float64Array;
  private readonly logw: Float64Array;
  private readonly asked: Uint8Array;
  private readonly missed: Uint8Array;
  private readonly mast: Uint8Array;
  private pending: string | null | undefined;
  private lastDomain = '';

  constructor(grade: number, o: { mastered?: Iterable<string>; min?: number; max?: number } = {}) {
    this.grade = clamp(Math.round(grade), 0, 12);
    this.min = o.min ?? PLACEMENT_MIN;
    this.max = o.max ?? PLACEMENT_MAX;
    ALL.forEach((c, i) => this.idx.set(c.id, i));
    this.g = Int8Array.from(ALL, (c) => c.grade);
    const ix = (ids: Set<string>) => Int32Array.from([...ids].map((x) => this.idx.get(x)!));
    this.anc = ALL.map((c) => ix(ancestors(c.id)));
    this.desc = ALL.map((c) => ix(descendants(c.id)));
    this.base = Array.from({ length: GRADES }, (_, gr) => Float64Array.from(THETA, (t) => sigmoid(STEEP * (t - gr - 0.5))));
    this.E = new Float64Array(this.n);
    this.asked = new Uint8Array(this.n);
    this.missed = new Uint8Array(this.n);
    this.mast = new Uint8Array(this.n);
    // Prior: a learner in grade G knows Grade G−1 and is starting on Grade G.
    const mu = this.grade + 0.25;
    this.logw = Float64Array.from(THETA, (t) => -((t - mu) ** 2) / (2 * PRIOR_SD * PRIOR_SD));
    for (const id of o.mastered ?? []) {
      const i = this.idx.get(id);
      if (i === undefined) continue;
      this.mast[i] = 1;
      this.E[i] += STAR_EVIDENCE;
      for (const a of this.anc[i]) this.E[a] += STAR_EVIDENCE;
    }
  }

  /** The next concept to ask about, or null when the check is done. */
  next(): string | null {
    if (this.pending !== undefined) return this.pending;
    const k = this.answers.length;
    if (k >= this.max) return (this.pending = null);
    const { id, gain } = this.pick();
    if (!id || (k >= this.min && gain < STOP_GAIN)) return (this.pending = null);
    return (this.pending = id);
  }

  get done(): boolean {
    return this.next() === null;
  }

  /**
   * Record an answer. `guess` is the chance of getting that question right
   * without knowing the idea (see `guessFor`); `unsure` means the learner said
   * "I don't know yet" (or ran out of time), which rules a guess out.
   */
  answer(id: string, ok: boolean, guess: number, unsure = false) {
    const x = this.idx.get(id);
    if (x === undefined || this.asked[x]) return;
    this.asked[x] = 1;
    const s = unsure ? SLIP_UNSURE : SLIP;
    const gs = unsure ? 0 : clamp(guess, 0.01, 0.9);
    const right = ok && !unsure;
    const B = this.base[this.g[x]];
    for (let j = 0; j < THETA.length; j++) {
      const pOk = gs + (1 - s - gs) * B[j];
      this.logw[j] += Math.log(right ? pOk : 1 - pOk);
    }
    if (right) {
      const e = Math.log((1 - s) / gs);
      this.E[x] += e;
      for (const a of this.anc[x]) this.E[a] += e;
    } else {
      const e = Math.log(s / (1 - gs));
      this.E[x] += e;
      for (const d of this.desc[x]) this.E[d] += e;
      this.missed[x] = 1;
    }
    this.answers.push({ id, ok: right, unsure });
    this.lastDomain = ALL[x].domain;
    this.pending = undefined;
  }

  /** Current probability that the learner knows `id`. */
  prob(id: string): number {
    const i = this.idx.get(id);
    if (i === undefined) return 0;
    const lb = this.gradeLogits(this.weights());
    return sigmoid(lb[this.g[i]] + this.E[i]);
  }

  /** Working level on the grade scale (posterior mean of θ). */
  level(): number {
    const w = this.weights();
    return THETA.reduce((s, t, j) => s + t * w[j], 0);
  }

  result(): PlacementResult {
    const w = this.weights();
    const lb = this.gradeLogits(w);
    const p = Float64Array.from({ length: this.n }, (_, i) => sigmoid(lb[this.g[i]] + this.E[i]));
    const inK = new Uint8Array(this.n);
    for (let i = 0; i < this.n; i++) if (this.mast[i] || p[i] >= ASSUME_AT) inK[i] = 1;
    // Close downward: whatever a likely-known concept builds on is known too, unless it was missed outright.
    const likely = [...inK.keys()].filter((i) => inK[i]);
    for (const i of likely) for (const a of this.anc[i]) if (!this.missed[a] || this.mast[a]) inK[a] = 1;
    // Nothing can be known on top of a gap.
    for (const id of TOPO) {
      const i = this.idx.get(id)!;
      if (inK[i] && !this.mast[i] && this.anc[i].some((a) => !inK[a])) inK[i] = 0;
    }
    const lvl = THETA.reduce((s, t, j) => s + t * w[j], 0);
    const known: string[] = [];
    const gaps: string[] = [];
    const frontier: string[] = [];
    const estimates: Record<string, number> = {};
    for (const id of TOPO) {
      const i = this.idx.get(id)!;
      const c = ALL[i];
      if (inK[i] && !this.mast[i]) known.push(id);
      if (this.missed[i] && !inK[i]) gaps.push(id);
      if (!inK[i] && c.prereqs.every((q) => !byId.has(q) || inK[this.idx.get(q)!])) frontier.push(id);
      if (inK[i] || this.asked[i] || Math.abs(this.E[i]) > 0.3) estimates[id] = inK[i] ? Math.max(p[i], ASSUME_AT) : p[i];
    }
    // Nearest the working level first; within a grade, keep learning order.
    const near = (id: string) => Math.abs(byId.get(id)!.grade + 0.5 - lvl);
    frontier.sort((a, b) => near(a) - near(b) || TOPO.indexOf(a) - TOPO.indexOf(b));
    return { grade: this.grade, known, gaps, frontier, estimates, level: lvl, asked: this.answers.length };
  }

  /* ------------------------------ internals ------------------------------ */

  private weights(logw: ArrayLike<number> = this.logw): Float64Array {
    let m = -Infinity;
    for (let j = 0; j < THETA.length; j++) m = Math.max(m, logw[j]);
    const w = Float64Array.from(THETA, (_, j) => Math.exp(logw[j] - m));
    const sum = w.reduce((a, b) => a + b, 0);
    for (let j = 0; j < w.length; j++) w[j] /= sum;
    return w;
  }

  /** Log-odds of the level-only chance of knowing a concept of each grade. */
  private gradeLogits(w: Float64Array): Float64Array {
    const out = new Float64Array(GRADES);
    for (let gr = 0; gr < GRADES; gr++) {
      const B = this.base[gr];
      let b = 0;
      for (let j = 0; j < w.length; j++) b += w[j] * B[j];
      out[gr] = logit(b);
    }
    return out;
  }

  /** Total uncertainty across the graph if the evidence `delta` were added to the concepts in `mark`. */
  private spread(lb: Float64Array, mark: Uint8Array, delta: number): number {
    let h = 0;
    for (let i = 0; i < this.n; i++) h += entropy(sigmoid(lb[this.g[i]] + this.E[i] + (mark[i] ? delta : 0)));
    return h;
  }

  /** The question with the largest expected information gain. */
  private pick(): { id: string | null; gain: number } {
    const w = this.weights();
    const lb = this.gradeLogits(w);
    const none = new Uint8Array(this.n);
    const h0 = this.spread(lb, none, 0);
    const s = SLIP;
    const gs = TYPICAL_GUESS;
    const eOk = Math.log((1 - s) / gs);
    const eMiss = Math.log(s / (1 - gs));
    const mark = new Uint8Array(this.n);
    const wTry = new Float64Array(THETA.length);
    let best: string | null = null;
    let bestGain = -Infinity;
    for (let x = 0; x < this.n; x++) {
      if (this.asked[x] || this.mast[x]) continue;
      const px = sigmoid(lb[this.g[x]] + this.E[x]);
      if (px < 0.03 || px > 0.97) continue;
      const q = gs + (1 - s - gs) * px;
      const B = this.base[this.g[x]];
      // If right: the level moves up and the concept and its ancestors gain evidence.
      for (let j = 0; j < THETA.length; j++) wTry[j] = this.logw[j] + Math.log(gs + (1 - s - gs) * B[j]);
      const lbOk = this.gradeLogits(this.weights(wTry));
      mark.fill(0);
      mark[x] = 1;
      for (const a of this.anc[x]) mark[a] = 1;
      const hOk = this.spread(lbOk, mark, eOk);
      // If missed: the level moves down and the concept and its descendants lose evidence.
      for (let j = 0; j < THETA.length; j++) wTry[j] = this.logw[j] + Math.log(1 - gs - (1 - s - gs) * B[j]);
      const lbMiss = this.gradeLogits(this.weights(wTry));
      mark.fill(0);
      mark[x] = 1;
      for (const d of this.desc[x]) mark[d] = 1;
      const hMiss = this.spread(lbMiss, mark, eMiss);
      let gain = h0 - (q * hOk + (1 - q) * hMiss);
      // Interleave strands: a small nudge away from the strand just asked.
      if (ALL[x].domain === this.lastDomain) gain *= 0.85;
      if (gain > bestGain) {
        bestGain = gain;
        best = ALL[x].id;
      }
    }
    return { id: best, gain: bestGain };
  }
}

/**
 * Save a finished placement: assumed-known flags (replacing any from an
 * earlier check), estimates for concepts with no play history, and a record
 * for the profile. Earned stars are never touched.
 */
export function applyPlacement(r: PlacementResult, now = Date.now()) {
  const s = save();
  for (const p of Object.values(s.progress)) delete p.assumed;
  for (const [id, e] of Object.entries(r.estimates)) {
    const p = prog(id);
    if (p.stars >= 1) continue;
    // Quest history counts as evidence too: blend it with the placement's view.
    p.know = p.plays > 0 && p.know !== undefined ? (p.know + e) / 2 : e;
    p.knowAt = now;
  }
  let n = 0;
  for (const id of r.known) {
    const p = prog(id);
    if (p.stars >= 1) continue;
    p.assumed = true;
    n++;
  }
  s.placement = { at: now, grade: r.grade, asked: r.asked, assumed: n, level: Math.round(r.level * 100) / 100 };
  // The suggested starting lesson: the first concept on the frontier, nearest the learner's level.
  if (r.frontier.length) s.placement.start = r.frontier[0];
  persist();
}

/** Remove every assumption made by placement (earned stars stay). */
export function clearPlacement() {
  const s = save();
  for (const p of Object.values(s.progress)) delete p.assumed;
  s.placement = null;
  persist();
}
