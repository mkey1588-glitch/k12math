/**
 * Big-Idea Threads: the spiral curriculum made visible. Each thread follows
 * one idea as it is revisited at higher levels of abstraction, K → 12
 * (Bruner's spiral curriculum). In the Atlas a thread lights up as a path.
 */
import type { Thread } from './types';

export const THREADS: Thread[] = [
  {
    id: 'quantity',
    name: 'How Many? The Number System',
    color: '#22d3ee',
    icon: '🔢',
    desc: 'From counting apples to complex numbers: each new kind of number answers a question the old ones could not.',
    steps: ['k-count', 'k-teens', 'g1-placevalue', 'g2-placevalue', 'g4-placevalue', 'g5-powers10', 'g6-integers', 'g7-multint', 'g8-irrational', 'a1-radicals', 'a2-complex', 'pc-polar'],
  },
  {
    id: 'equality',
    name: 'Equality & Balance',
    color: '#a78bfa',
    icon: '⚖️',
    desc: 'The equal sign means "same value". That single idea grows into every equation-solving method.',
    steps: ['k-decompose', 'g1-equal', 'g3-unknowns', 'g6-equations', 'g7-equations', 'g8-linear-eq', 'a1-linear-eq', 'a1-systems', 'a1-quad-solve', 'a2-radical-eq', 'pc-matrices'],
  },
  {
    id: 'multiplicative',
    name: 'Multiplicative Thinking',
    color: '#34d399',
    icon: '✖️',
    desc: 'Equal groups become arrays, scaling, ratios, slopes and exponential growth.',
    steps: ['g2-skipcount', 'g3-mult', 'g3-area', 'g4-multcompare', 'g5-fracmult', 'g6-ratios', 'g7-proportional', 'g8-slope', 'a1-exponential', 'a2-logs'],
  },
  {
    id: 'parts',
    name: 'Parts of a Whole',
    color: '#fb923c',
    icon: '🍕',
    desc: 'Fair shares become fractions, decimals, percents, rational numbers and rational functions.',
    steps: ['g1-halves', 'g2-fractions', 'g3-unitfrac', 'g3-fracline', 'g4-fraceq', 'g4-decimals', 'g5-fracadd', 'g6-fracdiv', 'g6-percent', 'g7-multint', 'a2-rational'],
  },
  {
    id: 'patterns',
    name: 'Patterns → Functions',
    color: '#f472b6',
    icon: '🔁',
    desc: 'Spotting "what comes next" turns into rules, variables, functions and their transformations.',
    steps: ['k-patterns', 'g3-patterns', 'g4-patterns', 'g5-patterns', 'g6-depvar', 'g8-functions', 'a1-functions', 'a1-sequences', 'a2-transform', 'pc-parametric'],
  },
  {
    id: 'change',
    name: 'Change & Rate',
    color: '#f43f5e',
    icon: '🚀',
    desc: 'How fast is it changing? Unit rates become slope, then the derivative.',
    steps: ['g6-rates', 'g7-proportional', 'g8-slope', 'g8-linfunc', 'g8-qualgraph', 'a1-quad-graph', 'a1-exponential', 'ca-derivative', 'ca-applications', 'ca-diffeq'],
  },
  {
    id: 'shape',
    name: 'Shape & Space',
    color: '#60a5fa',
    icon: '🔷',
    desc: 'Naming shapes leads to properties, then to proof, similarity and trigonometry (van Hiele levels).',
    steps: ['k-shapes', 'g1-shapes', 'g2-shapes', 'g3-quadrilaterals', 'g4-angles', 'g5-shapes', 'g7-triangles', 'g8-anglefacts', 'ge-congruence', 'ge-similarity', 'ge-trig', 'a2-unitcircle'],
  },
  {
    id: 'measure',
    name: 'Measuring the World',
    color: '#facc15',
    icon: '📏',
    desc: 'Comparing lengths grows into area, volume, π, and finally integrals that measure anything.',
    steps: ['k-measure', 'g1-length', 'g2-measure', 'g3-area', 'g4-areaperim', 'g5-volume', 'g6-area', 'g7-circles', 'g8-volume', 'ge-volume', 'ca-integral', 'ca-volume'],
  },
  {
    id: 'chance',
    name: 'Data & Chance',
    color: '#a3e635',
    icon: '🎲',
    desc: 'Sorting objects becomes graphs, statistics, probability and statistical inference.',
    steps: ['k-sort', 'g1-data', 'g2-graphs', 'g3-graphs', 'g6-center', 'g6-spread', 'g7-probability', 'g8-scatter', 'a1-stats', 'a2-normal', 'a2-inference'],
  },
  {
    id: 'infinity',
    name: 'Infinity & Limits',
    color: '#c084fc',
    icon: '∞',
    desc: 'Between any two numbers there is another. That endless zoom becomes limits and calculus.',
    steps: ['g1-count120', 'g2-numberline', 'g3-fracline', 'g7-multint', 'g8-irrational', 'a1-sequences', 'a2-series', 'ca-limits', 'ca-integral', 'ca-ftc'],
  },
  {
    id: 'symmetry',
    name: 'Transformation & Symmetry',
    color: '#2dd4bf',
    icon: '🦋',
    desc: 'Folding paper becomes reflections, rigid motions, function shifts and matrices.',
    steps: ['g4-symmetry', 'g6-coord4', 'g8-transform', 'g8-dilations', 'ge-congruence', 'a2-transform', 'a2-trigfunc', 'pc-matrices'],
  },
];
