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

interface ProblemBase {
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
export type Problem = MCProblem | NumProblem | PlaceProblem;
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
