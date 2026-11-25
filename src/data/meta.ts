/** Domains, cognitive stages, lens descriptions and realms (grade rings). */
import type { DomainId, LensKind, StageId } from './types';

export interface Domain {
  id: DomainId;
  name: string;
  short: string;
  color: string;
  icon: string;
  desc: string;
}

export const DOMAINS: Record<DomainId, Domain> = {
  number: { id: 'number', name: 'Number Sense & Systems', short: 'Number', color: '#22d3ee', icon: '🔢', desc: 'Counting, place value, integers, rational, irrational and complex numbers.' },
  ops: { id: 'ops', name: 'Operations & Arithmetic', short: 'Operations', color: '#34d399', icon: '➕', desc: 'Adding, subtracting, multiplying, dividing — and the properties that make them work.' },
  frac: { id: 'frac', name: 'Fractions, Ratios & Proportion', short: 'Fractions', color: '#fb923c', icon: '🍕', desc: 'Parts of wholes, decimals, ratios, rates, percents and proportional reasoning.' },
  alg: { id: 'alg', name: 'Expressions & Equations', short: 'Algebra', color: '#a78bfa', icon: '⚖️', desc: 'Patterns, variables, equations, inequalities, polynomials and their structure.' },
  func: { id: 'func', name: 'Functions & Modeling', short: 'Functions', color: '#f472b6', icon: '📈', desc: 'Relationships between quantities: linear, quadratic, exponential, periodic.' },
  geo: { id: 'geo', name: 'Geometry & Space', short: 'Geometry', color: '#60a5fa', icon: '📐', desc: 'Shapes, angles, transformations, congruence, similarity, trigonometry and proof.' },
  meas: { id: 'meas', name: 'Measurement', short: 'Measurement', color: '#facc15', icon: '📏', desc: 'Length, time, money, area, volume and unit conversion.' },
  data: { id: 'data', name: 'Data, Statistics & Probability', short: 'Data & Chance', color: '#a3e635', icon: '🎲', desc: 'Collecting, displaying and reasoning about data and chance.' },
  calc: { id: 'calc', name: 'Precalculus & Calculus', short: 'Calculus', color: '#f43f5e', icon: '∞', desc: 'Vectors, matrices, limits, derivatives and integrals — the mathematics of change.' },
};

export const DOMAIN_ORDER: DomainId[] = ['number', 'ops', 'frac', 'alg', 'func', 'calc', 'data', 'meas', 'geo'];

export interface Stage {
  id: StageId;
  name: string;
  ages: string;
  grades: string;
  icon: string;
  color: string;
  theory: string;
  desc: string;
  how: string;
  lensOrder: LensKind[];
  voice: boolean;
  runLength: number;
  timed: boolean;
}

export const STAGES: Record<StageId, Stage> = {
  1: {
    id: 1,
    name: 'Explorer',
    ages: '5–7',
    grades: 'K–2',
    icon: '🌱',
    color: '#34d399',
    theory: 'Piaget: preoperational → early concrete · Bruner: enactive',
    desc: 'Learns by touching, moving, counting real things and hearing stories.',
    how: 'Stories and tap-to-try play come first. Questions are read aloud, answers are big picture buttons, and there is no timer.',
    lensOrder: ['story', 'hands', 'visual', 'pattern', 'model', 'symbol', 'proof'],
    voice: true,
    runLength: 5,
    timed: false,
  },
  2: {
    id: 2,
    name: 'Builder',
    ages: '8–10',
    grades: '3–5',
    icon: '🧱',
    color: '#22d3ee',
    theory: 'Piaget: concrete operational · Bruner: iconic · Concrete → Pictorial → Abstract',
    desc: 'Reasons logically about concrete objects and pictures; ready to connect them to symbols.',
    how: 'Hands-on models lead to pictures, then to number sentences. Patterns are discovered before rules are named.',
    lensOrder: ['hands', 'visual', 'story', 'pattern', 'symbol', 'model', 'proof'],
    voice: false,
    runLength: 6,
    timed: false,
  },
  3: {
    id: 3,
    name: 'Strategist',
    ages: '11–13',
    grades: '6–8',
    icon: '🧭',
    color: '#a78bfa',
    theory: 'Transition to formal operations · proportional reasoning · generalization',
    desc: 'Generalizes from patterns, reasons proportionally and starts to think about thinking.',
    how: 'Real-world models and patterns motivate the symbols. Multiple representations (table, graph, equation) are linked.',
    lensOrder: ['model', 'visual', 'pattern', 'symbol', 'hands', 'story', 'proof'],
    voice: false,
    runLength: 8,
    timed: true,
  },
  4: {
    id: 4,
    name: 'Theorist',
    ages: '14–18',
    grades: '9–12',
    icon: '🔭',
    color: '#f472b6',
    theory: 'Piaget: formal operational · hypothetico-deductive reasoning · van Hiele levels 3–4',
    desc: 'Reasons abstractly and hypothetically; can follow and build proofs.',
    how: 'Definitions and notation come first, backed by a visual model and a "why it works" argument, then applied to real problems.',
    lensOrder: ['symbol', 'visual', 'proof', 'model', 'pattern', 'hands', 'story'],
    voice: false,
    runLength: 8,
    timed: true,
  },
};

export function stageForGrade(grade: number): StageId {
  if (grade <= 2) return 1;
  if (grade <= 5) return 2;
  if (grade <= 8) return 3;
  return 4;
}

export const LENS_INFO: Record<LensKind, { label: string; icon: string; desc: string }> = {
  story: { label: 'Story', icon: '📖', desc: 'A real-life story that makes the idea concrete' },
  hands: { label: 'Try It', icon: '✋', desc: 'Move, build and play to feel the idea' },
  visual: { label: 'See It', icon: '👁️', desc: 'A picture or animation that shows the idea' },
  pattern: { label: 'Spot the Pattern', icon: '🔍', desc: 'Discover the rule from examples' },
  symbol: { label: 'Math Talk', icon: '∑', desc: 'The symbols, vocabulary and procedure' },
  proof: { label: 'Why It Works', icon: '💡', desc: 'The reasoning that makes it always true' },
  model: { label: 'Model It', icon: '🌍', desc: 'Use the idea to model a real situation' },
};

export type BossShape = 'icosa' | 'octa' | 'dodeca' | 'tetra' | 'torus' | 'knot' | 'cube' | 'sphere';

export interface Realm {
  grade: number;
  short: string;
  name: string;
  title: string;
  boss: { name: string; shape: BossShape; color: string; taunts: string[] };
}

export const REALMS: Realm[] = [
  { grade: 0, short: 'K', name: 'Kindergarten', title: 'Seedling Shores', boss: { name: 'Mumble the Muddler', shape: 'sphere', color: '#34d399', taunts: ['I mixed up all your numbers!', 'Can you count past me?'] } },
  { grade: 1, short: '1', name: 'Grade 1', title: 'Pebble Path', boss: { name: 'Count Scramble', shape: 'cube', color: '#22d3ee', taunts: ['Tens? Ones? I swap them!', 'Make ten if you can!'] } },
  { grade: 2, short: '2', name: 'Grade 2', title: 'Tens Thicket', boss: { name: 'The Regroup Golem', shape: 'octa', color: '#60a5fa', taunts: ['My stones never regroup!', 'Hundreds crumble before me!'] } },
  { grade: 3, short: '3', name: 'Grade 3', title: 'Array Archipelago', boss: { name: 'Gearmaw the Multiplier', shape: 'dodeca', color: '#fb923c', taunts: ['My gears multiply chaos!', 'Arrays bend to my will!'] } },
  { grade: 4, short: '4', name: 'Grade 4', title: 'Fraction Falls', boss: { name: 'Shardwing', shape: 'tetra', color: '#f472b6', taunts: ['I shatter wholes into pieces!', 'Which piece is bigger? Ha!'] } },
  { grade: 5, short: '5', name: 'Grade 5', title: 'Decimal Dunes', boss: { name: 'The Decimal Drake', shape: 'icosa', color: '#facc15', taunts: ['I slide the decimal point!', 'Volume? I fill it with sand!'] } },
  { grade: 6, short: '6', name: 'Grade 6', title: 'Ratio Ridge', boss: { name: 'The Ratio Wraith', shape: 'torus', color: '#a3e635', taunts: ['Every recipe I touch goes wrong!', 'Rates? I scramble them!'] } },
  { grade: 7, short: '7', name: 'Grade 7', title: 'Negative Nebula', boss: { name: 'Negaton', shape: 'knot', color: '#a78bfa', taunts: ['Minus times minus? Never!', 'I flip every sign!'] } },
  { grade: 8, short: '8', name: 'Grade 8', title: 'Slope Summit', boss: { name: 'The Hypotenuse Hydra', shape: 'octa', color: '#f43f5e', taunts: ['Three heads, a² + b² problems!', 'My slope is undefined!'] } },
  { grade: 9, short: 'A1', name: 'Algebra I', title: 'Variable Vale', boss: { name: 'Quadrix', shape: 'dodeca', color: '#f472b6', taunts: ['My roots run deep!', 'Factor THIS!'] } },
  { grade: 10, short: 'Geo', name: 'Geometry', title: 'Theorem Spires', boss: { name: 'The Polyhedral Sentinel', shape: 'icosa', color: '#60a5fa', taunts: ['Prove it!', 'Congruent? Only if you can show why.'] } },
  { grade: 11, short: 'A2', name: 'Algebra II', title: 'Logarithm Labyrinth', boss: { name: 'The Logarithmancer', shape: 'knot', color: '#a78bfa', taunts: ['Exponents hide inside my logs!', 'Imaginary? I am very real.'] } },
  { grade: 12, short: 'Calc', name: 'Precalculus & Calculus', title: 'Infinity Rim', boss: { name: 'Ouroboros of Infinity', shape: 'torus', color: '#f43f5e', taunts: ['Approach me… but never arrive.', 'I change at every instant!'] } },
];

export function gradeLabel(g: number): string {
  if (g === 0) return 'Kindergarten';
  if (g <= 8) return `Grade ${g}`;
  return REALMS[g].name;
}
export function gradeShort(g: number): string {
  return REALMS[g]?.short ?? String(g);
}
