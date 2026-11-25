// Core data contracts for Axiom Atlas.
// Every concept in the K-12 graph is a `Concept`. Lessons, the 3D atlas,
// challenges and the dependency tools are all driven from this data.

import type { Rng } from '../core/rng';
import type { MisconceptionId } from './misconceptions';

/** The nine strands of mathematics, drawn as spiral arms of the galaxy. */
export type DomainId =
  | 'number' // Number sense, place value, number systems
  | 'ops' // Operations & algebraic thinking (arithmetic)
  | 'frac' // Fractions, decimals, ratios, proportions
  | 'alg' // Expressions, equations, inequalities
  | 'func' // Functions & modeling
  | 'geo' // Geometry
  | 'meas' // Measurement
  | 'data' // Data, statistics & probability
  | 'calc'; // Precalculus & calculus

/** Cognitive stage of the learner (Piaget / Bruner / CPA informed). */
export type StageId = 1 | 2 | 3 | 4;

/**
 * Explanatory approaches ("lenses"). Each concept offers several, and the
 * lesson orders them by the learner's cognitive stage.
 *  story   – a real-life narrative (concrete, imagined action)
 *  hands   – manipulate something (enactive)
 *  visual  – picture / animation / diagram (iconic)
 *  pattern – discover the rule from examples (inductive)
 *  symbol  – notation & procedure (symbolic)
 *  proof   – why it must be true (deductive)
 *  model   – use it to model a real situation (application)
 */
export type LensKind = 'story' | 'hands' | 'visual' | 'pattern' | 'symbol' | 'proof' | 'model';

export type WidgetType =
  | 'count' | 'numberline' | 'baseten' | 'array' | 'tiles' | 'fraction' | 'decimal'
  | 'clock' | 'money' | 'ruler' | 'shapes' | 'angle' | 'area' | 'coord' | 'ratio'
  | 'counters' | 'balance' | 'machine' | 'graph' | 'pythag' | 'transform' | 'trig'
  | 'prob' | 'stats' | 'scatter' | 'normal' | 'sequence' | 'complex' | 'vector'
  | 'calculus' | 'solids' | 'conics' | 'circle' | 'venn' | 'construct' | 'powers10';

export interface WidgetRef {
  type: WidgetType;
  params: Record<string, any>;
  /** Short tab label in the lesson stage, e.g. "3D Model". */
  label?: string;
}

export interface Lens {
  kind: LensKind;
  title: string;
  /** Mini-markup: **bold**, $TeX$, blank line = new paragraph, "- " bullets. */
  text: string;
  /** Index into concept.explore: the interactive that illustrates this lens. */
  w?: number;
}

/* ----------------------------- Problems ----------------------------- */

export interface ProblemBase {
  q: string; // prompt, mini-markup
  visual?: string; // optional HTML (emoji rows, small SVG)
  hint?: string; // a nudge toward a strategy, offered before answering
  explain?: string; // step-by-step worked solution, shown after answering
}
export interface MCProblem extends ProblemBase {
  kind: 'mc';
  choices: string[]; // mini-markup each
  answer: number; // index into choices
  /**
   * The misconception behind each choice, parallel to `choices`: null for the
   * correct answer and for untagged distractors. Picking a tagged distractor
   * shows that misconception's targeted feedback.
   */
  mis?: (MisconceptionId | null)[];
}
export interface NumProblem extends ProblemBase {
  kind: 'num';
  answer: number;
  tol?: number; // absolute tolerance
  unit?: string;
}
export interface PlaceProblem extends ProblemBase {
  kind: 'place';
  answer: number;
  min: number;
  max: number;
  /** Tick spacing drawn on the line. */
  step: number;
  /** How close (in value units) counts as correct. */
  tol: number;
  /** Label every n-th tick. */
  labelEvery?: number;
  /** Render tick labels as fractions with this denominator. */
  denom?: number;
}
/**
 * A known wrong answer and the misconception behind it. When the learner's
 * answer matches it, the feedback shows that misconception's targeted note.
 * QA checks that every known wrong answer fails the problem's checker.
 */
export interface KnownWrong<T> {
  v: T;
  mis: MisconceptionId;
}

/* ---- answer by doing (roadmap §4) ---- */

/**
 * What a widget in answer mode asks for: the setup and the target state.
 * Each task type is rendered by one widget's answer mode and graded by a
 * pure checker in src/widgets/answers.ts.
 *  shade   fraction  shade n/d of a bar or circle cut into `parts` equal parts
 *  grid    decimal   shade n hundredths of a 10 × 10 grid (`pct`: worded as a percent)
 *  clock   clock     set the hands to h:mm, moving in `step`-minute jumps (`from`: an elapsed-time start)
 *  blocks  baseten   build a number with base-ten blocks (3D)
 *  angle   angle     open an angle of `deg` degrees on a protractor (within `tol`; `name` for a range such as "an obtuse angle")
 *  frame   count     put n dots in a ten-frame (`given` dots are already there)
 *  coins   money     make an amount from the coins offered
 *  array   array     build an array of rows × cols (`turn`: either way round)
 *  rect    area      draw a rectangle with this area and/or perimeter (and a side, if given)
 */
export type WidgetTask =
  | { w: 'shade'; shape: 'bar' | 'circle'; parts: number; n: number; d: number }
  | { w: 'grid'; n: number; pct?: boolean }
  | { w: 'clock'; h: number; m: number; step: number; from?: [number, number] }
  | { w: 'blocks'; value: number; max: number }
  | { w: 'angle'; deg: number; tol: number; name?: string }
  | { w: 'frame'; n: number; frames: 1 | 2; given?: number }
  | { w: 'coins'; cents: number; coins: number[] }
  | { w: 'array'; rows: number; cols: number; turn?: boolean }
  | { w: 'rect'; area?: number; perim?: number; side?: number; max: number };

export interface WidgetProblem extends ProblemBase {
  kind: 'widget';
  task: WidgetTask;
  /** Known wrong answers, written as tasks of the same type with the wrong target. */
  wrong?: KnownWrong<WidgetTask>[];
}

/** Required form of a typed expression (see `formProblem` in src/core/algebra.ts). */
export type ExprForm = 'expanded' | 'factored' | 'one-log';

export interface ExprProblem extends ProblemBase {
  kind: 'expr';
  /** The answer in typed syntax ("2x+3"). Any equivalent entry is right. */
  answer: string;
  /** TeX for the answer when the typed form reads badly; defaults to the parsed answer. */
  tex?: string;
  /** Letters the learner may use; they also appear on the math keyboard. */
  vars: string[];
  /** Markup before the input box, e.g. "$y =$". */
  prefix?: string;
  /** An equivalent entry must also be in this form (otherwise the learner is asked to rewrite it). */
  form?: ExprForm;
  /** Any answer that differs by a constant is right (antiderivatives, "+ C"). */
  plusC?: boolean;
  /** Sample range per letter for the equivalence check; default [-4, 4]. Positive ranges for logs and roots. */
  domain?: Record<string, [number, number]>;
  /** Extra math-keyboard keys: 'sqrt', 'pi', 'sin', 'cos', 'tan', 'ln', 'log', 'e', 'abs'. */
  keys?: string[];
  /** Known wrong expressions (an equivalent entry shows the note). */
  wrong?: KnownWrong<string>[];
}

/**
 * Graph input on a coordinate grid (integer points).
 *  points    plot these points (any order)
 *  line      place a line by two points; `m` (slope), `b` (y-intercept) and `through` are each optional constraints
 *  parabola  place y = a(x − h)² + k by its vertex and one more point
 *  region    graph y op mx + b: the boundary line, solid or dashed, and the shaded side
 */
export type GraphTask =
  | { g: 'points'; pts: [number, number][] }
  | { g: 'line'; m?: number; b?: number; through?: [number, number] }
  | { g: 'parabola'; a: number; h: number; k: number }
  | { g: 'region'; m: number; b: number; op: '<' | '<=' | '>' | '>=' };

export interface GraphView {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface GraphProblem extends ProblemBase {
  kind: 'graph';
  task: GraphTask;
  view: GraphView;
  wrong?: KnownWrong<GraphTask>[];
}

/** Ordering and Parsons problems: put steps, statements or values in order. */
export interface OrderProblem extends ProblemBase {
  kind: 'order';
  /** The items in the right order, top to bottom (markup, or HTML starting with "<"). */
  items: string[];
  /** Items that share a rank may go in either order (independent steps). Default: 0, 1, 2, … */
  rank?: number[];
  /**
   * For proofs: the items each item depends on (indices). When given, any
   * order that puts every item after the items it depends on is right, and
   * `rank` is not used.
   */
  after?: number[][];
  /** The order shown at the start, as indices into `items`; never already right. */
  start: number[];
  /** Labels for the top and bottom of the list, e.g. ["smallest", "largest"]. */
  ends?: [string, string];
  /** A known wrong order (indices into `items`, top to bottom) and the misconception behind it. */
  wrong?: KnownWrong<number[]>[];
}

export type Problem = MCProblem | NumProblem | PlaceProblem | WidgetProblem | ExprProblem | GraphProblem | OrderProblem;
export type Kind = Problem['kind'];
export type Level = 1 | 2 | 3;
export type Generator = (r: Rng, level: Level) => Problem;

/* ----------------------------- Concepts ----------------------------- */

export interface Concept {
  id: string;
  title: string;
  /** 0 = Kindergarten, 1–8 grades, 9 Algebra I, 10 Geometry, 11 Algebra II, 12 Precalc & Calculus */
  grade: number;
  domain: DomainId;
  /** Common Core (or AP) codes this concept covers. */
  std: string[];
  /** Hard dependencies: master these first. */
  prereqs: string[];
  /** Soft cross-links: "this idea echoes that one". */
  related: string[];
  summary: string;
  bigIdea: string;
  /** Real-life scenario that opens the lesson. */
  hook: string;
  lenses: Lens[];
  realWorld: string[];
  explore: WidgetRef[];
  gen: Generator;
  /** Fact-fluency concept: offers a Blitz speed round. */
  blitz?: boolean;
  vocab?: string[];
}

export interface Thread {
  id: string;
  name: string;
  color: string;
  icon: string;
  desc: string;
  steps: string[]; // concept ids in spiral order, K → 12
}
