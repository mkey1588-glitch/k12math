/** Grade 8 — Slope Summit. Stage 3 (Strategist), transitioning to formal reasoning. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, tag, tags, steps, widgetQ, exprQ, graphQ, orderQ } from '../../challenges/problem';
import { Frac, round, expr, fmt, num as n2 } from '../../core/frac';
import { P, plus, solveSteps } from './explain';
import type { Concept } from '../types';

/** x raised to e in TeX: "x", "x^{3}". */
const xp = (e: number) => (e === 1 ? 'x' : `x^{${e}}`);

const concepts: Concept[] = [
  def({
    id: 'g8-roots',
    title: 'Square & Cube Roots',
    grade: 8,
    domain: 'number',
    std: ['8.EE.A.2'],
    prereqs: ['g6-exponents'],
    summary: 'A square root undoes squaring; a cube root undoes cubing: $\\sqrt{49} = 7$, $\\sqrt[3]{64} = 4$.',
    bigIdea: '$\\sqrt{A}$ is the **side length** of a square with area $A$; $\\sqrt[3]{V}$ is the edge of a cube with volume $V$.',
    hook: '🧱 A square garden has an area of 144 m². How long is each side? A cube box holds 27 liters. How long is its edge?',
    lenses: [
      visual('Squares Have Sides', 'A square of area 144 has side **12** because $12^2 = 144$. That’s exactly what $\\sqrt{144}$ means.', 0),
      hands('Build Cubes', 'In 3D, stack unit cubes into bigger cubes: 1, 8, 27, 64. Their edges are 1, 2, 3, 4: the cube roots.', 1),
      pattern('Perfect Squares', '1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144… Between perfect squares, roots aren’t whole: $\\sqrt{50}$ is a bit more than 7.'),
      symbol('Solving', '$x^2 = 49 \\Rightarrow x = \\pm 7$. $x^3 = -8 \\Rightarrow x = -2$. Squares have two roots; cubes have one.'),
    ],
    realWorld: ['Side length of a square room from its area', 'Screen sizes and diagonals', 'Box dimensions from volume'],
    explore: [W('area', { mode: 'rect', w: 12, h: 12 }), W('solids', { mode: 'cubes', l: 3, w: 3, h: 3 }, '🧊 Cubes')],
    gen: (r, L) => {
      const n = r.int(2, 15);
      const sq = (v: number) => ({
        hint: 'Which whole number times itself gives this?',
        explain: steps(`$${v} \\times ${v} = ${v * v}$.`, `So $\\sqrt{${v * v}} = ${v}$: a square of area ${v * v} has side ${v}.`),
      });
      if (L === 1) return num(`$\\sqrt{${n * n}} = \\,?$`, n, sq(n));
      if (L === 2) {
        const c = r.int(-6, 6) || 3;
        return num(`$\\sqrt[3]{${c ** 3}} = \\,?$`, c, {
          hint: 'Which number used three times as a factor gives this? A negative number cubed stays negative.',
          explain: steps(`$${P(c)} \\times ${P(c)} \\times ${P(c)} = ${c ** 3}$.`, `So $\\sqrt[3]{${c ** 3}} = ${c}$.`),
        });
      }
      const m = r.int(10, 140);
      const lo = Math.floor(Math.sqrt(m));
      if (lo * lo === m) return num(`$\\sqrt{${m}} = \\,?$`, lo, sq(lo));
      return mc(`$\\sqrt{${m}}$ is between which two whole numbers?`, `${lo} and ${lo + 1}`, [tag(`${lo - 1} and ${lo}`, 'root-bounds'), tag(`${lo + 1} and ${lo + 2}`, 'root-bounds'), tag(`${Math.floor(m / 2)} and ${Math.floor(m / 2) + 1}`, 'root-as-half')], {
        hint: 'Find the perfect squares just below and just above the number.',
        explain: steps(`$${lo}^2 = ${lo * lo}$ and $${lo + 1}^2 = ${(lo + 1) ** 2}$.`, `$${lo * lo} < ${m} < ${(lo + 1) ** 2}$, so $\\sqrt{${m}}$ is between **${lo} and ${lo + 1}**.`),
      });
    },
  }),

  def({
    id: 'g8-irrational',
    title: 'Irrational Numbers',
    grade: 8,
    domain: 'number',
    std: ['8.NS.A.1', '8.NS.A.2'],
    prereqs: ['g7-multint', 'g8-roots'],
    related: ['g7-circles', 'a1-radicals'],
    summary: 'Numbers like $\\sqrt{2}$ and $\\pi$ can’t be written as fractions; their decimals never end or repeat.',
    bigIdea: 'The number line has **gaps** that fractions can’t fill. Irrational numbers fill them: together they make the **real numbers**.',
    hook: '📐 The diagonal of a 1 × 1 square is $\\sqrt{2}$. Ancient Greeks discovered it can never be written as a fraction, and some legends say it caused a scandal!',
    lenses: [
      visual('Zooming Forever', 'Zoom into $\\sqrt{2}$ on the number line: 1.4, 1.41, 1.414, 1.4142… digits never settle into a repeating pattern.', 0),
      proof('Why √2 Is Irrational', 'Suppose $\\sqrt2 = \\tfrac{a}{b}$ in lowest terms. Then $a^2 = 2b^2$, so $a$ is even, say $a = 2k$. Then $4k^2 = 2b^2$, so $b$ is even too. Both even contradicts "lowest terms"!'),
      model('Estimating', '$\\sqrt{30}$: $5^2 = 25$ and $6^2 = 36$, so it’s about 5.5. Check: $5.5^2 = 30.25$. Very close!'),
      symbol('The Number Family', 'Natural ⊂ Whole ⊂ Integers ⊂ Rationals; Rationals ∪ Irrationals = **Reals**. Examples of irrational: $\\sqrt{2}, \\sqrt{3}, \\pi, e$.'),
    ],
    realWorld: ['Diagonal of a square tile', 'π in every circle', 'Paper sizes (A4 uses √2 ratio)'],
    explore: [W('numberline', { mode: 'decimal', min: 1, max: 2, fine: true }), W('pythag', { mode: 'squares', a: 1, b: 1 }, '📐 √2 Diagonal')],
    gen: (r, L) => {
      if (L === 1) {
        const irr = r.pick(['$\\sqrt{2}$', '$\\pi$', '$\\sqrt{7}$', '$\\sqrt{15}$']);
        const pool: [string, string, 'root-always-irrational' | 'rational-definition'][] = [
          ['$\\sqrt{16}$', '$\\sqrt{16} = 4$', 'root-always-irrational'],
          ['$0.75$', '$0.75 = \\frac34$', 'rational-definition'],
          ['$\\frac{2}{3}$', '$\\frac23$ is already a fraction', 'rational-definition'],
          ['$-5$', '$-5 = \\frac{-5}{1}$', 'rational-definition'],
          ['$0.\\overline{3}$', '$0.\\overline{3} = \\frac13$', 'rational-definition'],
          ['$\\sqrt{81}$', '$\\sqrt{81} = 9$', 'root-always-irrational'],
        ];
        const shown = r.sample(pool, 3);
        return mc('Which number is **irrational**?', irr, shown.map(([v, , m]) => tag(v, m)), {
          hint: 'A rational number can be written as a fraction of integers. Check each choice: a perfect square root, a fraction, or a decimal that ends or repeats?',
          explain: steps(`${irr} cannot be written as a fraction of integers: its decimal never ends and never repeats.`, `The others are rational: ${shown.map(([, why]) => why).join('; ')}.`),
        });
      }
      if (L === 2) {
        const m = r.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 17, 20]);
        const lo = Math.floor(Math.sqrt(m));
        const est = round(Math.sqrt(m), 1);
        return num(`Estimate $\\sqrt{${m}}$ to one decimal place.`, est, {
          tol: 0.11,
          hint: 'Find the perfect squares on either side, then test decimals by squaring them.',
          explain: steps(`$${lo}^2 = ${lo * lo}$ and $${lo + 1}^2 = ${(lo + 1) ** 2}$, so $\\sqrt{${m}}$ is between ${lo} and ${lo + 1}.`, `Try $${est}^2 = ${n2(round(est * est, 2))}$, which is close to ${m}.`, `So $\\sqrt{${m}} \\approx ${est}$.`),
        });
      }
      const set = r.pick([
        { ask: 'largest', ans: '$\\frac{19}{6}$', others: ['$\\sqrt{10}$', '$3.1$', '$\\pi$'], dec: '$\\sqrt{10} \\approx 3.162$, $\\pi \\approx 3.142$, $\\frac{19}{6} \\approx 3.167$ and $3.1 = 3.100$' },
        { ask: 'largest', ans: '$\\frac{17}{12}$', others: ['$\\sqrt{2}$', '$1.41$', '$1.4$'], dec: '$\\sqrt{2} \\approx 1.414$, $\\frac{17}{12} \\approx 1.417$, $1.41 = 1.410$ and $1.4 = 1.400$' },
        { ask: 'smallest', ans: '$2.\\overline{2}$', others: ['$\\sqrt{5}$', '$2.24$', '$\\frac{9}{4}$'], dec: '$\\sqrt{5} \\approx 2.236$, $2.24 = 2.240$, $\\frac94 = 2.250$ and $2.\\overline{2} \\approx 2.222$' },
      ]);
      return mc(`Which is the **${set.ask}**?`, set.ans, tags('compare-approximations', ...set.others), {
        hint: 'Write each number as a decimal to three places, then compare.',
        explain: steps(`As decimals: ${set.dec}.`, `Comparing place by place, ${set.ans} is the ${set.ask}.`),
      });
    },
  }),

  def({
    id: 'g8-exponents',
    title: 'Exponent Rules',
    grade: 8,
    domain: 'alg',
    std: ['8.EE.A.1'],
    prereqs: ['g6-exponents', 'g7-multint'],
    related: ['a1-radicals'],
    summary: 'Multiply powers by adding exponents, divide by subtracting; zero and negative exponents follow the pattern.',
    bigIdea: '$a^m \\cdot a^n = a^{m+n}$ because you just **count the factors**. Patterns force $a^0 = 1$ and $a^{-n} = \\tfrac{1}{a^n}$.',
    hook: '🧬 One cell divides into 2, then 4, then 8… What does $2^0$ or $2^{-1}$ mean? Run the movie backwards!',
    lenses: [
      pattern('Run It Backwards', '$2^3 = 8,\\ 2^2 = 4,\\ 2^1 = 2,\\ 2^0 = 1,\\ 2^{-1} = \\tfrac12,\\ 2^{-2} = \\tfrac14$. Each step left divides by 2.'),
      proof('Counting Factors', '$x^3 \\cdot x^4 = (xxx)(xxxx) = x^7$. $\\dfrac{x^5}{x^2} = \\dfrac{xxxxx}{xx} = x^3$. $(x^2)^3 = x^2 x^2 x^2 = x^6$.'),
      model('Cell Division Movie', 'Played backwards, 8 cells → 4 → 2 → 1 (generation 0) → half a cell (generation −1). Negative exponents shrink.', 0),
      symbol('The Rules', '$a^m a^n = a^{m+n} \\quad \\dfrac{a^m}{a^n} = a^{m-n} \\quad (a^m)^n = a^{mn} \\quad a^0 = 1 \\quad a^{-n} = \\dfrac{1}{a^n}$'),
    ],
    realWorld: ['Computer storage (KB, MB, GB)', 'Bacteria growth', 'Scientific measurements'],
    explore: [W('sequence', { mode: 'doubling' })],
    gen: (r, L) => {
      // Answer by doing: simplify and type the power.
      if (r.chance(0.4)) {
        const a2 = r.int(2, 6);
        const b2 = r.int(2, 5);
        const kind = r.int(0, 2);
        if (kind === 0)
          return exprQ(`Simplify $x^{${a2}} \\cdot x^{${b2}}$.`, `x^${a2 + b2}`, {
            form: 'expanded',
            wrong: [[`x^${a2 * b2}`, 'exponent-rule-mixup'], [`2x^${a2 + b2}`, 'exp-coefficient']],
            hint: 'Write out what each power means. How many x’s are multiplied in all?',
            explain: steps(`$x^{${a2}}$ is ${a2} factors of x and $x^{${b2}}$ is ${b2} more.`, `Multiplying powers of the same base adds the exponents: $${a2} + ${b2} = ${a2 + b2}$.`, `So the product is **$x^{${a2 + b2}}$**.`),
          });
        if (kind === 1)
          return exprQ(`Simplify $(x^{${a2}})^{${b2}}$.`, `x^${a2 * b2}`, {
            form: 'expanded',
            wrong: [[`x^${a2 + b2}`, 'exponent-rule-mixup'], [`${b2}x^${a2}`, 'exp-coefficient']],
            hint: `$(x^{${a2}})^{${b2}}$ means ${b2} copies of $x^{${a2}}$ multiplied together.`,
            explain: steps(`$(x^{${a2}})^{${b2}}$ is ${b2} factors of $x^{${a2}}$.`, `A power of a power multiplies the exponents: $${a2} \\times ${b2} = ${a2 * b2}$.`, `So it simplifies to **$x^{${a2 * b2}}$**.`),
          });
        const big = a2 + b2;
        return exprQ(`Simplify $\\dfrac{x^{${big}}}{x^{${b2}}}$.`, `x^${a2}`, {
          form: 'expanded',
          domain: { x: [0.5, 3] },
          wrong: [[`x^${big * b2}`, 'exponent-rule-mixup'], [`x^${big + b2}`, 'exponent-rule-mixup']],
          hint: 'Each x on the bottom cancels one x on the top. How many are left?',
          explain: steps(`$x^{${big}}$ is ${big} factors of x; dividing by $x^{${b2}}$ removes ${b2} of them.`, `Dividing powers of the same base subtracts the exponents: $${big} - ${b2} = ${a2}$.`, `So it simplifies to **$x^{${a2}}$**.`),
        });
      }
      const m = r.int(2, 9);
      const n = r.int(2, 9);
      const b = r.pick([2, 3, 5, 10]);
      if (L === 1)
        return mc(`$x^{${m}} \\cdot x^{${n}} = \\,?$`, `$x^{${m + n}}$`, [tag(`$x^{${m * n}}$`, 'exponent-rule-mixup'), tag(`$${xp(Math.abs(m - n) || 1)}$`, 'exponent-rule-mixup'), tag(`$2x^{${m + n}}$`, 'exp-coefficient')], {
          hint: `Write out the factors: $x^{${m}}$ is ${m} x's multiplied together. How many x's are there in all?`,
          explain: steps(`$x^{${m}} \\cdot x^{${n}}$ has ${m} + ${n} factors of x.`, `So $x^{${m}} \\cdot x^{${n}} = x^{${m + n}}$: multiplying powers of the same base adds the exponents.`),
        });
      if (L === 2)
        return mc(`$(x^{${m}})^{${n}} = \\,?$`, `$x^{${m * n}}$`, [tag(`$x^{${m + n}}$`, 'exponent-rule-mixup'), tag(`$x^{${m}}$`, 'exponent-rule-mixup'), tag(`$${n}x^{${m}}$`, 'exp-coefficient')], {
          hint: `$(x^{${m}})^{${n}}$ means ${n} copies of $x^{${m}}$ multiplied together.`,
          explain: steps(n <= 4 ? `$(x^{${m}})^{${n}} = ${Array(n).fill(`x^{${m}}`).join(' \\cdot ')}$.` : `$(x^{${m}})^{${n}}$ is ${n} copies of $x^{${m}}$ multiplied together.`, `That is ${n} groups of ${m} factors: ${m} × ${n} = ${m * n} factors of x.`, `So $(x^{${m}})^{${n}} = x^{${m * n}}$: a power of a power multiplies the exponents.`),
        });
      const e = r.int(1, 3);
      const dec = b === 3 ? '' : ` = ${n2(1 / b ** e, 6)}`;
      return num(`$${b}^{-${e}} = \\,?$ (fraction or decimal)`, 1 / b ** e, {
        tol: 1e-6,
        hint: 'A negative exponent means one over the positive power: $a^{-n} = \\frac{1}{a^n}$.',
        explain: steps(`$${b}^{-${e}} = \\frac{1}{${b}^{${e}}}$.`, `$${b}^{${e}} = ${b ** e}$, so $${b}^{-${e}} = \\frac{1}{${b ** e}}${dec}$.`),
      });
    },
  }),

  def({
    id: 'g8-scinot',
    title: 'Scientific Notation',
    grade: 8,
    domain: 'number',
    std: ['8.EE.A.3', '8.EE.A.4'],
    prereqs: ['g8-exponents', 'g5-powers10'],
    related: ['a2-logs'],
    summary: 'Write very large and very small numbers as $a \\times 10^n$ with $1 \\le a < 10$, and compute with them.',
    bigIdea: 'Scientific notation separates **"what digits"** from **"how big"**. The exponent is the size.',
    hook: '🌍 Earth is about 150,000,000,000 m from the Sun; a bacterium is 0.000002 m long. How do scientists write these without drowning in zeros?',
    lenses: [
      hands('Powers-of-Ten Zoom', 'Zoom from a bacterium ($10^{-6}$ m) to Earth’s orbit ($10^{11}$ m). Each step is one power of ten.', 0),
      model('Compare Giants', 'The Sun’s mass $2 \\times 10^{30}$ kg vs Earth’s $6 \\times 10^{24}$ kg: the Sun is about $\\tfrac{2}{6} \\times 10^6 \\approx 333{,}000$ Earths!'),
      pattern('Moving the Point', '$150{,}000{,}000{,}000 = 1.5 \\times 10^{11}$ (point moves 11 left). $0.000002 = 2 \\times 10^{-6}$ (6 right).'),
      symbol('Computing', '$(3 \\times 10^4)(2 \\times 10^5) = 6 \\times 10^9$. $\\dfrac{8 \\times 10^7}{4 \\times 10^2} = 2 \\times 10^5$.'),
    ],
    realWorld: ['Astronomy distances', 'Sizes of cells and atoms', 'National budgets and populations'],
    explore: [W('powers10', { mode: 'scinot' })],
    gen: (r, L) => {
      const a10 = r.int(11, 99);
      const a = a10 / 10;
      const e = r.int(3, 9);
      if (L === 1) {
        const N = (a10 * 10 ** (e - 1)).toLocaleString('en-US');
        return mc(`Write ${N} in scientific notation.`, `$${a} \\times 10^{${e}}$`, [tag(`$${a} \\times 10^{${e + 1}}$`, 'sci-exponent-count'), tag(`$${a10} \\times 10^{${e - 1}}$`, 'sci-coefficient-range'), tag(`$${a} \\times 10^{${e - 1}}$`, 'sci-exponent-count')], {
          hint: 'Move the decimal point until the number is between 1 and 10. Count how many places it moves.',
          explain: steps(`Put the point after the first digit: ${a}.`, `From ${N} to ${a} the point moves ${e} places to the left.`, `So ${N} = $${a} \\times 10^{${e}}$.`),
        });
      }
      if (L === 2) {
        const neg = r.int(2, 7);
        const shown = (a10 / 10 ** (neg + 1)).toFixed(a10 % 10 === 0 ? neg : neg + 1);
        return mc(`Write ${shown} in scientific notation.`, `$${a} \\times 10^{-${neg}}$`, [tag(`$${a} \\times 10^{${neg}}$`, 'sci-negative-exponent'), tag(`$${a} \\times 10^{-${neg + 1}}$`, 'sci-exponent-count'), tag(`$${a10} \\times 10^{-${neg}}$`, 'sci-coefficient-range')], {
          hint: 'Move the point right until the number is between 1 and 10. Moving right means a negative exponent.',
          explain: steps(`The first nonzero digit is ${Math.floor(a)}: put the point after it to get ${a}.`, `The point moves ${neg} places to the right, so the exponent is $-${neg}$.`, `${shown} = $${a} \\times 10^{-${neg}}$.`),
        });
      }
      const b = r.int(2, 4);
      const c = r.int(2, 4);
      const e2 = r.int(2, 6);
      const bc = b * c;
      const E = e + e2;
      const big = bc >= 10;
      const ans = big ? `$${bc / 10} \\times 10^{${E + 1}}$` : `$${bc} \\times 10^{${E}}$`;
      const wrong = [tag(`$${bc} \\times 10^{${e * e2}}$`, 'exponent-rule-mixup'), tag(`$${b + c} \\times 10^{${E}}$`, 'sci-add-coefficients')];
      if (big) wrong.push(tag(`$${bc} \\times 10^{${E}}$`, 'sci-coefficient-range'), tag(`$${bc / 10} \\times 10^{${E}}$`, 'sci-normalize'));
      else wrong.push(tag(`$${bc / 10} \\times 10^{${E + 1}}$`, 'sci-coefficient-range'));
      return mc(`$(${b} \\times 10^{${e}}) \\times (${c} \\times 10^{${e2}}) = \\,?$`, ans, wrong, {
        hint: 'Multiply the front numbers and add the exponents. Then make sure the front number is from 1 up to 10.',
        explain: steps(`Front numbers: $${b} \\times ${c} = ${bc}$.`, `Powers of ten: $10^{${e}} \\times 10^{${e2}} = 10^{${E}}$.`, big ? `$${bc} \\times 10^{${E}}$ is not in scientific notation yet: $${bc} = ${bc / 10} \\times 10$, so the answer is $${bc / 10} \\times 10^{${E + 1}}$.` : `The answer is $${bc} \\times 10^{${E}}$.`),
      });
    },
  }),

  def({
    id: 'g8-slope',
    title: 'Slope',
    grade: 8,
    domain: 'func',
    std: ['8.EE.B.5', '8.EE.B.6'],
    prereqs: ['g7-proportional', 'g6-coord4'],
    related: ['ca-derivative', 'g6-rates'],
    summary: 'Slope = rise ÷ run, the rate of change of a line; similar triangles show it is the same everywhere on a line.',
    bigIdea: 'Slope is a **unit rate you can see**: how much $y$ changes for each 1 step in $x$.',
    hook: '♿ Building codes require wheelchair ramps to rise no more than 1 inch per 12 inches of run. How steep is that, and why does it matter?',
    lenses: [
      hands('Slope Triangle', 'Drag the line in the grapher. A slope triangle shows rise and run; their ratio never changes along the line.', 0),
      model('Ramp Rules', 'Rise 1 in per 12 in of run: slope $\\tfrac{1}{12} \\approx 0.083$. A ramp rising 30 in needs 360 in (30 ft) of run!'),
      proof('Why Slope Is Constant', 'Any two slope triangles on the same line are **similar** (same angles), so their rise : run ratios are equal.'),
      symbol('Formula', '$m = \\dfrac{\\text{rise}}{\\text{run}} = \\dfrac{y_2 - y_1}{x_2 - x_1}$. Positive: uphill. Negative: downhill. Zero: flat. Vertical: undefined.'),
    ],
    realWorld: ['Ramp and roof steepness', 'Road grade signs (6% grade)', 'Speed as distance-time slope'],
    explore: [W('graph', { fn: 'slope', m: 0.5, b: 1 })],
    vocab: ['slope', 'rise', 'run', 'rate of change'],
    gen: (r, L) => {
      // Answer by doing: draw a line with a given slope.
      if (r.chance(0.4)) {
        const [m2, tx] = r.pick<[number, string]>([
          [2 / 3, '\\tfrac{2}{3}'], [3 / 2, '\\tfrac{3}{2}'], [1 / 2, '\\tfrac{1}{2}'], [2, '2'], [3, '3'], [-1, '-1'],
          [-2 / 3, '-\\tfrac{2}{3}'], [-1 / 2, '-\\tfrac{1}{2}'], [-2, '-2'], [1 / 3, '\\tfrac{1}{3}'], [-3 / 2, '-\\tfrac{3}{2}'],
        ]);
        const fr = new Frac(Math.round(m2 * 6), 6);
        const rise = fr.n;
        const runn = fr.d;
        return graphQ(`Draw a line with slope $${tx}$.`, { g: 'line', m: m2 }, {
          wrong: [[{ g: 'line', m: 1 / m2 }, 'slope-rise-run-swap'], [{ g: 'line', m: -m2 }, 'slope-sign']],
          hint: 'Slope is rise over run. From one point, how far up or down do you go for each step to the right?',
          explain: steps('Slope = rise ÷ run = change in y ÷ change in x.', `For $${tx}$: from any point, go ${runn} to the right and ${Math.abs(rise)} ${rise < 0 ? 'down' : 'up'}.`, `Any line that does that has slope **$${tx}$**, for example the line through (0, 0) and (${runn}, ${rise}).`),
        });
      }
      const x1 = r.int(-6, 4);
      const y1 = r.int(-6, 6);
      const run = r.nz(-5, 6);
      const rise = r.nz(-8, 8);
      const m = new Frac(rise, run);
      if (L === 1) {
        const s = new Frac(rise, Math.abs(run));
        return num(`A line rises ${Math.abs(rise)} for every ${Math.abs(run)} it runs to the right${rise < 0 ? ' (going **down**)' : ''}. Slope?`, s.val, {
          tol: 0.01,
          hint: `Slope = rise ÷ run.${rise < 0 ? ' Going down means the rise is negative.' : ''}`,
          explain: steps(`Rise = ${rise}, run = ${Math.abs(run)}.`, `$m = \\frac{${rise}}{${Math.abs(run)}}${s.d === Math.abs(run) ? '' : ` = ${s.tex()}`}${s.d === 1 ? '' : ` \\approx ${n2(round(s.val, 2))}`}$.`),
        });
      }
      const X2 = x1 + run;
      const Y2 = y1 + rise;
      const how = steps(`Change in y: $${Y2} - ${P(y1)} = ${rise}$.`, `Change in x: $${X2} - ${P(x1)} = ${run}$.`, `$m = \\frac{${rise}}{${run}}${m.n === rise && m.d === run ? '' : ` = ${m.tex()}`}$.`);
      if (L === 2) {
        const wrong = [tag(`$${new Frac(run, rise).tex()}$`, 'slope-rise-run-swap'), tag(`$${m.mul(-1).tex()}$`, 'slope-sign')];
        if (X2 !== 0) wrong.push(tag(`$${new Frac(Y2, X2).tex()}$`, 'slope-one-point'));
        if (x1 !== 0) wrong.push(tag(`$${new Frac(y1, x1).tex()}$`, 'slope-one-point'));
        return mc(`Slope through $(${x1}, ${y1})$ and $(${X2}, ${Y2})$?`, `$${m.tex()}$`, wrong, { hint: 'Slope = change in y ÷ change in x. Subtract in the same order on top and bottom.', explain: how });
      }
      return num(`Slope through $(${x1}, ${y1})$ and $(${X2}, ${Y2})$? (fraction or decimal)`, rise / run, { tol: 0.01, hint: 'Slope = change in y ÷ change in x. Subtract in the same order on top and bottom.', explain: how });
    },
  }),

  def({
    id: 'g8-linear-eq',
    title: 'Solving Linear Equations',
    grade: 8,
    domain: 'alg',
    std: ['8.EE.C.7'],
    prereqs: ['g7-equations', 'g7-expressions'],
    related: ['a1-linear-eq'],
    summary: 'Solve equations with variables on both sides; equations can have one, none or infinitely many solutions.',
    bigIdea: 'Collect variables on one side by doing the **same move to both sides**. Sometimes $x$ vanishes, revealing $0 = 0$ (always true) or $0 = 5$ (never).',
    hook: '📱 Plan A: \\$20/month + \\$5/GB. Plan B: \\$35/month + \\$2/GB. When do they cost the same? Is one ever always cheaper?',
    lenses: [
      hands('Balance With Both Sides', 'Put $5x + 20$ on one pan and $2x + 35$ on the other. Remove $2x$ from both, then 20 from both: $3x = 15$, $x = 5$ GB.', 0),
      model('Phone Plans', 'At 5 GB both cost \\$45. Use less than 5 GB? Plan A wins. More? Plan B wins.'),
      pattern('Special Cases', '$2(x + 3) = 2x + 6$ → $6 = 6$: **every** $x$ works. $2x + 3 = 2x + 5$ → $3 = 5$: **no** solution. Parallel lines never meet!'),
      symbol('Strategy', '1. Distribute and combine like terms. 2. Move variable terms to one side. 3. Isolate the variable. 4. Check.'),
    ],
    realWorld: ['Comparing phone or gym plans', 'Break-even points for businesses', 'When two runners meet'],
    explore: [W('balance', { mode: 'bothsides', a: 5, b: 20, c: 2, d: 35 })],
    gen: (r, L) => {
      const x = r.int(-8, 10);
      let a = r.nz(-6, 9);
      let c = r.nz(-6, 9);
      if (a === c) c = a + 2;
      const b = r.int(-12, 12);
      const d = a * x + b - c * x;
      if (L <= 2)
        return num(`Solve: $${expr([a, 'x'], [b, ''])} = ${expr([c, 'x'], [d, ''])}$`, x, {
          hint: 'Collect the x-terms on one side by subtracting one of them from both sides. Then solve the two-step equation.',
          explain: steps(`Subtract $${expr([c, 'x'])}$ from both sides: $${expr([a - c, 'x'], [b, ''])} = ${d}$.`, ...solveSteps(a - c, b, d), `Check: both sides equal ${a * x + b} when $x = ${x}$ ✓`),
        });
      const k = r.int(2, 5);
      const m = r.int(1, 6);
      const kind = r.int(0, 2);
      const [q, ans, ex] =
        kind === 0
          ? [`${k}(x + ${m}) = ${k}x + ${k * m}`, 'infinitely many', steps(`Distribute: $${k}x + ${k * m} = ${k}x + ${k * m}$.`, 'Both sides are the same expression, so every x makes it true: **infinitely many** solutions.')]
          : kind === 1
            ? [`${k}(x + ${m}) = ${k}x + ${k * m + 1}`, 'none', steps(`Distribute: $${k}x + ${k * m} = ${k}x + ${k * m + 1}$.`, `Subtract $${k}x$: $${k * m} = ${k * m + 1}$, which is never true: **no** solution.`)]
            : [`${k}x + ${m} = ${k + 1}x - ${m}`, 'one', steps(`Subtract $${k}x$ from both sides: $${m} = x - ${m}$.`, `So $x = ${2 * m}$: exactly **one** solution.`)];
      return mc(`How many solutions: $${q}$?`, ans, ['one', 'none', 'infinitely many'].map((v) => (v === ans ? v : tag(v, 'solution-count'))), {
        keep: true,
        hint: 'Simplify both sides. Do the x-terms match? Do the constants match?',
        explain: ex,
      });
    },
  }),

  def({
    id: 'g8-functions',
    title: 'What Is a Function?',
    grade: 8,
    domain: 'func',
    std: ['8.F.A.1', '8.F.A.2'],
    prereqs: ['g6-depvar', 'g6-coord4'],
    related: ['a1-functions'],
    summary: 'A function assigns exactly one output to each input; compare functions given as tables, graphs, equations and words.',
    bigIdea: 'A function is a **rule machine**: each input gets **exactly one** output. Same input, same output, every time.',
    hook: '🥤 A vending machine: press B3, get chips. If pressing B3 sometimes gave candy instead, you’d say the machine is broken. That’s the idea of a function!',
    lenses: [
      hands('Function Machine', 'Drop inputs into the machine. Each produces exactly one output. Try the "guess my rule" mode!', 0),
      visual('Vertical Line Test', 'On a graph, if any vertical line hits the curve twice, one input has two outputs: **not a function**.'),
      model('Everyday Functions', 'Temperature over a day, postage cost by weight, your height by age: each input (time, weight, age) gives one output.'),
      symbol('Notation', 'Input $x$ → output $y$. A set of pairs is a function if no $x$ repeats with different $y$s: $\\{(1,3), (2,5), (3,7)\\}$ ✓.'),
    ],
    realWorld: ['Vending machines', 'Shipping cost by weight', 'Thermostat schedules'],
    explore: [W('machine', { mode: 'guess' })],
    gen: (r, L) => {
      if (L <= 2) {
        const ok = r.chance(0.5);
        const xs = r.sample([1, 2, 3, 4, 5, 6], 4);
        const pairs = xs.map((x) => [x, r.int(-5, 9)]);
        if (!ok) pairs[3] = [pairs[0][0], pairs[0][1] + r.int(1, 4)];
        const ans = ok ? 'Yes' : 'No';
        const outs = pairs.map((p) => p[1]);
        const shared = ok && new Set(outs).size < outs.length;
        return mc(`Is $\\{${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}$ a function?`, ans, ['Yes', 'No'].map((v) => (v === ans ? v : tag(v, ok ? 'function-output-repeat' : 'function-one-output'))), {
          keep: true,
          hint: 'Look for an input (first number) that appears twice with different outputs.',
          explain: ok
            ? steps(`The inputs are ${pairs.map((p) => p[0]).join(', ')}: no input appears twice.`, `Each input has exactly one output${shared ? ' (two inputs may share an output; that is allowed)' : ''}, so **yes**, it is a function.`)
            : steps(`Input ${pairs[0][0]} appears twice: with output ${pairs[0][1]} and with output ${pairs[3][1]}.`, 'One input with two different outputs means **no**, it is not a function.'),
        });
      }
      const q = r.pick([
        ['Which graph is NOT a function?', 'a circle', tags('vertical-line-test', 'a slanted line', 'a parabola opening up', 'a horizontal line'), 'Imagine sliding a vertical line across each graph. Does it ever hit the graph twice?', 'A vertical line through a circle hits it twice (top and bottom), so one input has two outputs.', 'Slanted and horizontal lines and parabolas opening up pass the vertical line test: they are functions.'],
        ['Which relation is a function?', 'Each student → their birthday', tags('function-one-output', 'Each birthday → students born that day', 'Each city → its streets', 'Each positive number → its square roots'), 'For each relation, ask: can one input have more than one output?', 'Each student has exactly one birthday, so every input has one output.', 'A birthday can match many students, a city has many streets, and a positive number has two square roots.'],
      ] as [string, string, ReturnType<typeof tag>[], string, string, string][]);
      return mc(q[0], q[1], q[2], { hint: q[3], explain: steps(q[4], q[5]) });
    },
  }),

  def({
    id: 'g8-linfunc',
    title: 'Linear Functions',
    grade: 8,
    domain: 'func',
    std: ['8.F.A.3', '8.F.B.4'],
    prereqs: ['g8-functions', 'g8-slope'],
    related: ['a1-linear-models'],
    summary: '$y = mx + b$: slope $m$ is the rate of change, $b$ is the starting value; construct models from tables, graphs or two points.',
    bigIdea: 'A linear function changes by a **constant amount** per step: start at $b$, add $m$ each time.',
    hook: '🚕 A taxi charges \\$3.50 to start and \\$2 per mile. Can you draw every possible fare as one straight line?',
    lenses: [
      hands('Slope & Intercept Sliders', 'Move $m$ and $b$ in the grapher. $b$ slides the line up/down; $m$ tilts it.', 0),
      model('Taxi Fare', 'Fare $= 2m + 3.50$. Initial value \\$3.50 (the $y$-intercept); rate \\$2 per mile (the slope).'),
      visual('Table → Graph → Equation', 'Table: 0 → 3.5, 1 → 5.5, 2 → 7.5. Constant differences of 2 mean linear, with slope 2.'),
      symbol('Forms', 'Slope-intercept: $y = mx + b$. From two points: find $m = \\tfrac{\\Delta y}{\\Delta x}$, then $b = y_1 - m x_1$.'),
    ],
    realWorld: ['Taxi and rental car fares', 'Phone plans', 'Converting °C to °F'],
    explore: [W('graph', { fn: 'linear', m: 2, b: 3 })],
    gen: (r, L) => {
      // Answer by doing: graph a linear function.
      if (r.chance(0.4)) {
        const m2 = r.pick([-3, -2, -1, 1, 2, 3, 0.5, -0.5]);
        let b2 = r.int(-4, 4);
        if (b2 === m2 || b2 === 0) b2 = b2 >= 0 ? b2 + 1 : b2 - 1;
        const mt = Math.abs(m2) === 0.5 ? `${m2 < 0 ? '-' : ''}\\tfrac{1}{2}` : String(m2);
        const eq = `y = ${m2 === 1 ? '' : m2 === -1 ? '-' : mt}x ${b2 < 0 ? '-' : '+'} ${Math.abs(b2)}`;
        return graphQ(`Graph $${eq}$.`, { g: 'line', m: m2, b: b2 }, {
          wrong: [[{ g: 'line', m: b2, b: m2 }, 'slope-intercept-swap'], [{ g: 'line', m: -m2, b: b2 }, 'slope-sign'], [{ g: 'line', m: m2, b: -b2 }, 'sign-slip']],
          hint: 'Start at the y-intercept on the y-axis. Then use the slope to find a second point.',
          explain: steps(`The y-intercept is ${b2}: plot (0, ${b2}).`, `The slope is $${mt}$: from there go ${Math.abs(m2) === 0.5 ? 2 : 1} right and ${Math.abs(m2) === 0.5 ? 1 : Math.abs(m2)} ${m2 < 0 ? 'down' : 'up'}.`, `Draw the line through those points: **$${eq}$**.`),
        });
      }
      const m = r.nz(-5, 6);
      const b = r.int(-8, 8);
      const sl = (s: number, i: number) => `slope $${s}$, intercept $${i}$`;
      if (L === 1)
        return mc(`What is the slope and $y$-intercept of $y = ${expr([m, 'x'], [b, ''])}$?`, sl(m, b), [tag(sl(b, m), 'slope-intercept-swap'), tag(sl(-m, b), 'sign-slip'), tag(sl(m, -b), 'sign-slip')], {
          hint: 'In $y = mx + b$ the number multiplying x is the slope, and the number standing alone is the intercept. Keep their signs.',
          explain: steps(`$y = ${expr([m, 'x'], [b, ''])}$ matches $y = mx + b$ with $m = ${m}$ and $b = ${b}$.`, `So the slope is $${m}$ and the y-intercept is $${b}$.`),
        });
      const x1 = r.int(-3, 3);
      const x2 = x1 + r.int(1, 4);
      const y1 = m * x1 + b;
      const y2 = m * x2 + b;
      const how = [`Slope: $\\frac{${y2} - ${P(y1)}}{${x2} - ${P(x1)}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${m}$.`, `Work back to $x = 0$: $b = y_1 - m x_1 = ${y1} - ${P(m)} \\cdot ${P(x1)} = ${b}$.`];
      if (L === 2)
        return num(`A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is its $y$-intercept?`, b, {
          hint: 'Find the slope first, then use it to work back from one point to x = 0.',
          explain: steps(...how, `The y-intercept is **${b}**.`),
        });
      const [xq, yq] = x1 !== 0 ? [x1, y1] : [x2, y2];
      const wrong = [tag(`$y = ${expr([-m, 'x'], [b, ''])}$`, 'slope-sign'), tag(`$y = ${expr([m, 'x'], [yq, ''])}$`, 'intercept-first-value')];
      if (b !== 0 && b !== m) wrong.push(tag(`$y = ${expr([b, 'x'], [m, ''])}$`, 'slope-intercept-swap'));
      return mc(`Which equation goes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`, `$y = ${expr([m, 'x'], [b, ''])}$`, wrong, {
        hint: 'Find the slope from the two points, then use one point to find the intercept (y when x = 0).',
        explain: steps(...how, `So $y = ${expr([m, 'x'], [b, ''])}$. The point (${xq}, ${yq}) is not where the line crosses the y-axis unless its x is 0.`),
      });
    },
  }),

  def({
    id: 'g8-qualgraph',
    title: 'Telling Stories With Graphs',
    grade: 8,
    domain: 'func',
    std: ['8.F.B.5'],
    prereqs: ['g8-functions'],
    related: ['ca-derivative'],
    summary: 'Describe where a graph increases, decreases, is linear or nonlinear, and sketch graphs from stories.',
    bigIdea: 'A graph is a **story told in shape**: steep means fast change, flat means no change, downhill means decreasing.',
    hook: '🚲 You ride to a friend’s house, stop for a snack, then race home downhill. What would a graph of your distance from home look like?',
    lenses: [
      hands('Story Grapher', 'Pick a story and watch the distance-time graph draw itself, segment by segment.', 0),
      story('Bike Ride Graph', 'Ride out: line goes **up**. Snack stop: line is **flat**. Race home: line goes **down steeply** back to 0.'),
      visual('Shape Vocabulary', 'Increasing ↗, decreasing ↘, constant →, linear (straight), nonlinear (curved), maximum (peak), minimum (valley).'),
      symbol('Rate Reading', 'Steeper segment = faster rate of change. Curving upward = rate increasing (accelerating).'),
    ],
    realWorld: ['Stock market charts', 'Temperature through a day', 'Water level in a bathtub'],
    explore: [W('graph', { fn: 'qualitative' })],
    gen: (r) => {
      const q = r.pick([
        ['On a distance-from-home graph, a flat segment means…', 'you stopped moving', tags('distance-time-reading', 'you went home', 'you sped up', 'you moved fastest'), 'Flat means the distance from home is not changing.', 'If the distance stays the same, you are not moving: you stopped.'],
        ['A bathtub drains steadily. Its water level graph is…', 'a straight line going down', tags('graph-shape-rate', 'a straight line going up', 'a flat line', 'a curve going up'), 'Draining makes the water level go down.', 'A steady rate lowers the level by the same amount each minute, so the graph is a straight line.'],
        ['A steeper upward segment on a distance-time graph means…', 'moving faster away', tags('distance-time-reading', 'moving slower', 'stopped', 'moving back home'), 'Upward means the distance from home is growing: you are moving away.', 'Steeper means more distance each minute: you are moving faster.'],
        ['A ball is thrown up and falls back. Height vs time looks like…', 'an upside-down U', tags('graph-shape-rate', 'a straight line up', 'a U shape', 'a flat line'), 'The height rises, reaches a peak, then falls back down.', 'The ball slows near the top, so the graph curves: an upside-down U.'],
        ['A plant grows quickly at first, then more and more slowly. Its height graph…', 'rises steeply, then levels off', tags('graph-shape-rate', 'rises slowly, then steeply', 'is a straight line going up', 'goes down over time'), 'The height keeps increasing, so the graph goes up.', 'Fast growth first means steep at the start; slower growth later means it flattens out.'],
      ] as [string, string, ReturnType<typeof tag>[], string, string][]);
      return mc(q[0], q[1], q[2], {
        hint: 'Read the story one piece at a time: is the quantity going up, going down or staying the same, and how fast?',
        explain: steps(q[3], q[4]),
      });
    },
  }),

  def({
    id: 'g8-systems',
    title: 'Systems of Equations',
    grade: 8,
    domain: 'alg',
    std: ['8.EE.C.8'],
    prereqs: ['g8-linear-eq', 'g8-linfunc'],
    related: ['a1-systems', 'pc-matrices'],
    summary: 'Solve two linear equations together: their solution is the intersection point of the two lines.',
    bigIdea: 'The solution makes **both** equations true at once: where the two lines **cross**.',
    hook: '🏃 Ava starts 100 m ahead and runs 4 m/s. Ben runs 6 m/s from the start. When does Ben catch Ava, and where?',
    lenses: [
      hands('Find the Crossing', 'Drag the two lines in the grapher. The glowing intersection point is the solution.', 0),
      model('The Race', 'Ava: $d = 4t + 100$. Ben: $d = 6t$. Same distance when $6t = 4t + 100$: $t = 50$ s at $d = 300$ m.'),
      visual('Three Possibilities', 'Lines cross once (one solution), are parallel (none), or are the same line (infinitely many).'),
      symbol('Substitution', '$y = 2x + 1$ and $3x + y = 11$: substitute → $3x + 2x + 1 = 11 \\Rightarrow x = 2,\\ y = 5$.'),
    ],
    realWorld: ['Catch-up and meeting problems', 'Comparing two pricing plans', 'Mixing solutions in chemistry'],
    explore: [W('graph', { fn: 'system', m1: 4, b1: 100, m2: 6, b2: 0 })],
    gen: (r, L) => {
      // Answer by doing: plot the solution of a system.
      if (r.chance(0.4)) {
        const x0 = r.int(-3, 3);
        let y0 = r.int(-3, 3);
        if (y0 === x0) y0 = x0 === 3 ? 2 : x0 + 1; // so writing (y, x) is a different point
        const m1 = r.pick([1, 2, 3, -1]);
        let m2 = r.pick([-1, -2, 1, 2, -3]);
        if (m2 === m1) m2 = -m1 - 1;
        const b1 = y0 - m1 * x0;
        const b2 = y0 - m2 * x0;
        const mx = (m: number) => (m === 1 ? '' : m === -1 ? '-' : String(m));
        const rest = (b: number) => (b === 0 ? '' : b < 0 ? ` - ${-b}` : ` + ${b}`);
        const ln = (m: number, b: number) => `y = ${mx(m)}x${rest(b)}`;
        return graphQ(`Plot the solution of the system $${ln(m1, b1)}$ and $${ln(m2, b2)}$.`, { g: 'points', pts: [[x0, y0]] }, {
          wrong: [[{ g: 'points', pts: [[y0, x0]] }, 'xy-order'], [{ g: 'points', pts: [[0, b1]] }, 'system-one-equation'], [{ g: 'points', pts: [[0, b2]] }, 'system-one-equation']],
          hint: 'The solution is the one point on both lines. Set the two expressions for y equal, or picture both lines.',
          explain: steps(`Set the two right sides equal: $${mx(m1)}x${rest(b1)} = ${mx(m2)}x${rest(b2)}$, so $x = ${x0}$.`, `Then $y = ${m1} \\cdot ${x0 < 0 ? `(${x0})` : x0}${rest(b1)} = ${y0}$; the second equation gives ${y0} too.`, `The solution is the point **(${x0}, ${y0})**.`),
        });
      }
      const x = r.int(-5, 6);
      const y = r.int(-5, 8);
      const m1 = r.nz(-4, 4);
      let m2 = r.nz(-4, 4);
      if (m1 === m2) m2 = -m1 || 2;
      const b1 = y - m1 * x;
      const b2 = y - m2 * x;
      const l1 = expr([m1, 'x'], [b1, '']);
      const l2 = expr([m2, 'x'], [b2, '']);
      const how = [`Both equal y, so set them equal: $${l1} = ${l2}$.`, `Collect terms: $${expr([m1 - m2, 'x'])} = ${b2 - b1}$, so $x = ${x}$.`, `Substitute into the first: $y = ${P(m1)} \\cdot ${P(x)}${plus(b1)} = ${y}$.`];
      if (L === 1)
        return mc(`Where do $y = ${l1}$ and $y = ${l2}$ meet?`, `(${x}, ${y})`, [tag(`(${y}, ${x})`, 'xy-order'), tag(`(${x + 1}, ${y + m1})`, 'system-one-equation'), tag(`(${x + 1}, ${y + m2})`, 'system-one-equation')], {
          hint: 'The meeting point is on both lines. Set the two expressions for y equal, or test each choice in both equations.',
          explain: steps(...how, `The lines meet at **(${x}, ${y})**, which checks in both equations.`),
        });
      if (L === 2)
        return num(`Solve for $x$: $y = ${l1}$ and $y = ${l2}$`, x, {
          hint: 'Both expressions equal y, so they equal each other. Solve that equation for x.',
          explain: steps(how[0], how[1], `So x = **${x}** (and then $y = ${y}$).`),
        });
      const m = r.nz(-4, 4);
      const kind = r.int(0, 2);
      let m2b = m + r.pick([1, 2, -1, -2]);
      if (m2b === 0) m2b = m + 3;
      const [q, ans, ex] =
        kind === 0
          ? [`$y = ${expr([m, 'x'], [2, ''])}$ and $y = ${expr([m, 'x'], [-3, ''])}$`, 'none', steps(`Both lines have slope ${m}, but the intercepts differ (2 and −3).`, 'Parallel lines never meet: **no** solution.')]
          : kind === 1
            ? [`$y = ${expr([m, 'x'], [2, ''])}$ and $2y = ${expr([2 * m, 'x'], [4, ''])}$`, 'infinitely many', steps(`Divide the second equation by 2: $y = ${expr([m, 'x'], [2, ''])}$.`, 'It is the same line, so every point on it works: **infinitely many** solutions.')]
            : [`$y = ${expr([m, 'x'], [2, ''])}$ and $y = ${expr([m2b, 'x'], [-3, ''])}$`, 'one', steps(`The slopes are different (${m} and ${m2b}).`, 'Lines with different slopes cross exactly once: **one** solution.')];
      return mc(`How many solutions: ${q}?`, ans, ['one', 'none', 'infinitely many'].map((v) => (v === ans ? v : tag(v, 'system-count'))), {
        keep: true,
        hint: 'Compare the slopes and the intercepts of the two lines. Rewrite an equation in $y = mx + b$ form first if needed.',
        explain: ex,
      });
    },
  }),

  def({
    id: 'g8-transform',
    title: 'Rigid Transformations',
    grade: 8,
    domain: 'geo',
    std: ['8.G.A.1', '8.G.A.2', '8.G.A.3'],
    prereqs: ['g6-coord4', 'g4-symmetry'],
    related: ['a2-transform'],
    summary: 'Translations, reflections and rotations move figures without changing size or shape; they define congruence.',
    bigIdea: 'Two figures are **congruent** if a sequence of slides, flips and turns maps one exactly onto the other.',
    hook: '🎮 In a video game, sprites slide, flip and spin, yet never get bigger or smaller. What rules does the game engine follow?',
    lenses: [
      hands('Transform Lab', 'Translate, reflect and rotate a shape on the grid. Watch its coordinates change by simple rules.', 0),
      pattern('Coordinate Rules', 'Translate $(x, y) \\to (x + a, y + b)$. Reflect over $x$-axis: $(x, -y)$. Over $y$-axis: $(-x, y)$. Rotate 90° CCW: $(-y, x)$.'),
      model('Game Engine', 'A character walking right: translation. Turning around: reflection. Spinning: rotation. Size never changes: these are **rigid** motions.'),
      symbol('Properties Preserved', 'Rigid transformations preserve lengths, angle measures, parallel lines. Notation: $\\triangle ABC \\cong \\triangle A’B’C’$.'),
    ],
    realWorld: ['Animation and game design', 'Wallpaper and tile patterns', 'Robot arm movements'],
    explore: [W('transform', { mode: 'reflect' }), W('transform', { mode: 'rotate' }, '🔄 Rotate'), W('transform', { mode: 'translate' }, '➡️ Translate')],
    gen: (r, L) => {
      const x = r.nz(-7, 7);
      const y = r.nz(-7, 7);
      if (L === 1) {
        const a = r.nz(-5, 5);
        const b = r.nz(-5, 5);
        return mc(`Translate $(${x}, ${y})$ by $(${a}, ${b})$.`, `(${x + a}, ${y + b})`, [tag(`(${x - a}, ${y - b})`, 'translate-direction'), tag(`(${x + b}, ${y + a})`, 'translate-swap'), tag(`(${x * a}, ${y * b})`, 'translate-multiply')], {
          hint: 'Slide the point: the first number moves it left or right, the second moves it up or down.',
          explain: steps(`x: $${x} + ${P(a)} = ${x + a}$ (${a > 0 ? 'right' : 'left'} ${Math.abs(a)}).`, `y: $${y} + ${P(b)} = ${y + b}$ (${b > 0 ? 'up' : 'down'} ${Math.abs(b)}).`, `The image is **(${x + a}, ${y + b})**.`),
        });
      }
      if (L === 2)
        return mc(`Reflect $(${x}, ${y})$ over the **y-axis**.`, `(${-x}, ${y})`, [tag(`(${x}, ${-y})`, 'reflect-wrong-axis'), tag(`(${-x}, ${-y})`, 'reflect-both-signs'), tag(`(${y}, ${x})`, 'reflect-swap')], {
          hint: 'A reflection over the y-axis flips the point left to right. Which coordinate changes sign?',
          explain: steps('Reflecting over the y-axis keeps the height (y) and moves the point to the other side of the axis.', `So $x = ${x}$ becomes $${-x}$: the image is **(${-x}, ${y})**.`),
        });
      return mc(`Rotate $(${x}, ${y})$ by 90° counterclockwise about the origin.`, `(${-y}, ${x})`, [tag(`(${y}, ${-x})`, 'rotate-direction'), tag(`(${-x}, ${-y})`, 'rotate-180'), tag(`(${x}, ${-y})`, 'rotate-as-reflect')], {
        hint: 'Picture a quarter turn to the left around the origin. Test the rule on (1, 0): it should land on (0, 1).',
        explain: steps('A 90° counterclockwise rotation sends $(x, y)$ to $(-y, x)$.', `For $(${x}, ${y})$: the new x is $-(${y}) = ${-y}$ and the new y is ${x}.`, `The image is **(${-y}, ${x})**.`),
      });
    },
  }),

  def({
    id: 'g8-dilations',
    title: 'Dilations & Similarity',
    grade: 8,
    domain: 'geo',
    std: ['8.G.A.3', '8.G.A.4'],
    prereqs: ['g8-transform', 'g7-scale'],
    related: ['ge-similarity'],
    summary: 'A dilation scales a figure from a center; similar figures have equal angles and proportional sides.',
    bigIdea: 'Similar = **same shape, any size**. A dilation by $k$ multiplies every distance from the center by $k$.',
    hook: '📽️ A projector throws a tiny slide onto a giant screen. Every line gets longer, yet the picture keeps its exact shape. How?',
    lenses: [
      hands('Dilation Lab', 'Slide the scale factor $k$. The image grows ($k > 1$) or shrinks ($0 < k < 1$) from the center, staying the same shape.', 0),
      model('Projector', 'Move the projector twice as far: the image is twice as wide and twice as tall. Light rays are the lines from the center.'),
      visual('Angles Stay, Lengths Scale', 'Dilations keep angles equal and multiply lengths by $k$. Parallel sides stay parallel.'),
      symbol('Coordinates', 'Dilation about the origin by $k$: $(x, y) \\to (kx, ky)$. Similar figures: $\\triangle ABC \\sim \\triangle A’B’C’$.'),
    ],
    realWorld: ['Projectors and zoom', 'Photo enlargement', 'Model airplanes and maps'],
    explore: [W('transform', { mode: 'dilate' }), W('transform', { mode: 'similar' }, '🔺 Similar')],
    gen: (r, L) => {
      const x = r.nz(-6, 6);
      const y = r.nz(-6, 6);
      const k = r.pick([2, 3, 0.5]);
      if (L === 1)
        return mc(`Dilate $(${x}, ${y})$ by scale factor ${k} about the origin.`, `(${x * k}, ${y * k})`, [tag(`(${x + k}, ${y + k})`, 'dilate-multiply'), tag(`(${n2(round(x / k, 2))}, ${n2(round(y / k, 2))})`, 'dilate-multiply'), tag(`(${x * k}, ${y})`, 'dilate-one-coordinate')], {
          hint: 'A dilation about the origin multiplies each distance from the origin by the scale factor, in both directions.',
          explain: steps(`Multiply both coordinates by ${k}.`, `$${x} \\times ${k} = ${n2(x * k)}$ and $${y} \\times ${k} = ${n2(y * k)}$.`, `The image is **(${x * k}, ${y * k})**.`),
        });
      const s = r.int(3, 9);
      const f = r.int(2, 4);
      if (L === 2)
        return num(`Two similar triangles: a side of ${s} cm matches a side of ${s * f} cm. Another side is ${s + 2} cm in the small one. In the big one?`, (s + 2) * f, {
          unit: 'cm',
          hint: 'Find the scale factor: the big side ÷ the matching small side. Every side grows by it.',
          explain: steps(`Scale factor: $${s * f} \\div ${s} = ${f}$.`, `$${s + 2} \\times ${f} = ${(s + 2) * f}$ cm.`),
        });
      if (r.chance(0.5))
        return mc('Which is preserved by a dilation?', 'angle measures', tags('dilation-preserves', 'side lengths', 'area', 'perimeter'), {
          hint: 'A dilation makes a figure bigger or smaller but keeps its shape. What stays the same when only the size changes?',
          explain: steps('A dilation multiplies every length by the scale factor, so side lengths, perimeter and area all change.', 'The shape stays the same, so **angle measures** are preserved.'),
        });
      const kk = r.pick([2, 3, 4]);
      return mc(`A figure is dilated by a scale factor of ${kk}. Its area is multiplied by…`, kk * kk, [tag(kk, 'area-scale-linear'), tag(2 * kk, 'area-scale-linear'), tag(kk ** 3, 'area-scale-linear')], {
        hint: 'Both the length and the width are multiplied by the scale factor.',
        explain: steps(`Length × ${kk} and width × ${kk}.`, `Area × $${kk} \\times ${kk} = ${kk * kk}$.`),
      });
    },
  }),

  def({
    id: 'g8-anglefacts',
    title: 'Angles in Triangles & Parallel Lines',
    grade: 8,
    domain: 'geo',
    std: ['8.G.A.5'],
    prereqs: ['g7-angles', 'g7-triangles'],
    related: ['ge-logic'],
    summary: 'Parallel lines cut by a transversal make equal corresponding and alternate angles; use them to prove the triangle angle sum.',
    bigIdea: 'Parallel lines make **copies** of angles. Those copies prove that every triangle’s angles add to 180°.',
    hook: '🛤️ A road crosses two parallel railroad tracks. The angles at the two crossings look identical. Are they exactly equal? Why?',
    lenses: [
      hands('Transversal Lab', 'Drag the transversal. Corresponding angles (same position at each crossing) stay locked equal.', 0),
      proof('Triangle Sum Proof', 'Draw a line through one vertex parallel to the opposite side. The two alternate angles copy the base angles, and together with the top angle they form a straight line: $180°$.'),
      visual('Exterior Angle', 'An exterior angle equals the sum of the two remote interior angles: $\\angle 4 = \\angle 1 + \\angle 2$.'),
      symbol('Angle Pairs', 'Corresponding: equal. Alternate interior: equal. Same-side interior: supplementary (sum 180°).'),
    ],
    realWorld: ['Road and rail crossings', 'Carpentry and roof framing', 'Parking lot line design'],
    explore: [W('angle', { mode: 'parallel' }), W('angle', { mode: 'triangle' }, '🔺 Triangle Sum')],
    gen: (r, L) => {
      const a = r.int(35, 145);
      if (L === 1)
        return num(`Two parallel lines are cut by a transversal. A corresponding angle is ${a}°. Its partner is?`, a, {
          unit: '°',
          hint: 'Corresponding angles sit in the same position at each crossing. Slide one crossing onto the other.',
          explain: steps('Parallel lines cross the transversal at the same angle, so corresponding angles are equal.', `The partner is also **${a}**°.`),
        });
      if (L === 2)
        return num(`Same-side interior angles: one is ${a}°. The other?`, 180 - a, {
          unit: '°',
          hint: 'Same-side interior angles lie between the parallel lines on the same side of the transversal. They add to 180°.',
          explain: steps('Same-side interior angles are supplementary.', `$180° - ${a}° = ${180 - a}°$.`),
        });
      const p = r.int(30, 80);
      const q = r.int(30, 80);
      return num(`A triangle has interior angles ${p}° and ${q}°. What is the exterior angle at the third vertex?`, p + q, {
        unit: '°',
        hint: 'Find the third interior angle first. The exterior angle makes a straight line with it.',
        explain: steps(`Third interior angle: $180° - ${p}° - ${q}° = ${180 - p - q}°$.`, `Exterior angle: $180° - ${180 - p - q}° = ${p + q}°$.`, `Shortcut: an exterior angle equals the sum of the two remote interior angles, $${p}° + ${q}°$.`),
      });
    },
  }),

  def({
    id: 'g8-pythag',
    title: 'The Pythagorean Theorem',
    grade: 8,
    domain: 'geo',
    std: ['8.G.B.6', '8.G.B.7'],
    prereqs: ['g8-roots', 'g6-area'],
    related: ['ge-trig', 'a2-trigid'],
    summary: 'In a right triangle, $a^2 + b^2 = c^2$; use it to find missing sides in 2D and 3D.',
    bigIdea: 'The **squares on the legs** together have exactly the same area as the **square on the hypotenuse**.',
    hook: '🪜 A 13-ft ladder leans against a wall with its foot 5 ft away. How high up the wall does it reach? A 2,500-year-old theorem knows!',
    lenses: [
      hands('Squares on the Sides', 'Drag the triangle’s corner. The areas of the two small squares always add to the big square’s area.', 0),
      proof('Rearrangement Proof', 'Four copies of the triangle fit inside a big square of side $a + b$ two ways: leaving a $c^2$ hole, or leaving $a^2$ and $b^2$ holes. Same space left over, so $a^2 + b^2 = c^2$.', 1),
      model('The Ladder', '$5^2 + h^2 = 13^2 \\Rightarrow 25 + h^2 = 169 \\Rightarrow h = 12$ ft.'),
      symbol('Theorem & Converse', '$a^2 + b^2 = c^2$ ($c$ = hypotenuse). Converse: if $a^2 + b^2 = c^2$, the triangle **is** right-angled.'),
    ],
    realWorld: ['Ladders and ramps', 'TV screen diagonals', 'Shortest path across a field'],
    explore: [W('pythag', { mode: 'squares', a: 3, b: 4 }), W('pythag', { mode: 'proof', a: 3, b: 4 }, '💡 Proof')],
    gen: (r, L) => {
      const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]];
      const [a, b, c] = r.pick(triples);
      if (L === 1)
        return num(`Legs ${a} and ${b}. Hypotenuse?`, c, {
          hint: 'Square each leg, add, then take the square root.',
          explain: steps(`$${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`, `$c = \\sqrt{${c * c}} = ${c}$.`),
        });
      if (L === 2)
        return num(`Hypotenuse ${c}, one leg ${a}. Other leg?`, b, {
          hint: 'The hypotenuse is the longest side. Subtract the known leg’s square from the hypotenuse’s square.',
          explain: steps(`$b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`, `$b = \\sqrt{${b * b}} = ${b}$.`),
        });
      const x = r.int(2, 9);
      const y = r.int(2, 9);
      const h = round(Math.hypot(x, y), 1);
      return num(`Legs ${x} and ${y}. Hypotenuse to the nearest tenth?`, h, {
        tol: 0.06,
        hint: 'Square the legs and add. The square root may not be whole: estimate it to a tenth.',
        explain: steps(`$${x}^2 + ${y}^2 = ${x * x} + ${y * y} = ${x * x + y * y}$.`, `$c = \\sqrt{${x * x + y * y}} \\approx ${n2(h)}$.`),
      });
    },
  }),

  def({
    id: 'g8-distance',
    title: 'Distance on the Coordinate Plane',
    grade: 8,
    domain: 'geo',
    std: ['8.G.B.8'],
    prereqs: ['g8-pythag', 'g6-coord4'],
    related: ['ge-coordgeo', 'pc-vectors'],
    summary: 'Find the distance between two points by drawing a right triangle and using the Pythagorean theorem.',
    bigIdea: 'Every slanted segment is the **hypotenuse** of a hidden right triangle with horizontal and vertical legs.',
    hook: '🚁 A drone flies from (1, 2) to (7, 10) on a city grid map (units in km). How far does it fly in a straight line?',
    lenses: [
      hands('Hidden Triangle', 'Drag two points. A right triangle appears with legs $\\Delta x$ and $\\Delta y$, and the distance is its hypotenuse.', 0),
      model('Drone Flight', '$\\Delta x = 6$, $\\Delta y = 8$, distance $= \\sqrt{36 + 64} = 10$ km.'),
      visual('Taxi vs. Crow', 'A taxi on a grid drives $6 + 8 = 14$ km; the drone "as the crow flies" only 10 km.'),
      symbol('Distance Formula', '$d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$'),
    ],
    realWorld: ['GPS straight-line distances', 'Video game hit detection', 'Drone and flight paths'],
    explore: [W('coord', { mode: 'distance' })],
    gen: (r, L) => {
      const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [9, 12, 15]];
      const [dx, dy, d] = r.pick(triples);
      const x = r.int(-5, 5);
      const y = r.int(-5, 5);
      const sx = r.sign();
      const sy = r.sign();
      if (L <= 2)
        return num(`Distance between $(${x}, ${y})$ and $(${x + sx * dx}, ${y + sy * dy})$?`, d, {
          hint: 'Draw the right triangle: its legs are the change in x and the change in y.',
          explain: steps(`Change in x: ${dx}; change in y: ${dy} (distances, so no signs).`, `$d = \\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${dx * dx + dy * dy}} = ${d}$.`),
        });
      const a = r.int(1, 7);
      const b = r.int(1, 7);
      const h = round(Math.hypot(a, b), 1);
      return num(`Distance between $(0, 0)$ and $(${a}, ${b})$ to the nearest tenth?`, h, {
        tol: 0.06,
        hint: 'The legs of the hidden right triangle are the two coordinates.',
        explain: steps(`$d = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}}$.`, `$d \\approx ${n2(h)}$.`),
      });
    },
  }),

  def({
    id: 'g8-volume',
    title: 'Cylinders, Cones & Spheres',
    grade: 8,
    domain: 'meas',
    std: ['8.G.C.9'],
    prereqs: ['g7-circles', 'g7-volume'],
    related: ['ge-volume'],
    summary: 'Volume formulas: cylinder $\\pi r^2 h$, cone $\\tfrac13 \\pi r^2 h$, sphere $\\tfrac43 \\pi r^3$.',
    bigIdea: 'A cone holds **exactly one third** of the matching cylinder, and a sphere holds **two thirds** of it.',
    hook: '🍦 An ice cream cone and a cup are the same width and height. Which holds more ice cream, and how much more?',
    lenses: [
      hands('Pour and Compare in 3D', 'Fill the cone with water and pour it into the matching cylinder. It takes **three** cones to fill it!', 0),
      visual('Stack of Circles', 'A cylinder is a stack of identical circles: base area $\\pi r^2$ times height $h$.'),
      model('Ice Cream Math', 'Cone and cup both $r = 3$ cm, $h = 10$ cm. Cup: $90\\pi \\approx 283$ cm³. Cone: $30\\pi \\approx 94$ cm³.'),
      symbol('Formulas', '$V_{\\text{cyl}} = \\pi r^2 h \\qquad V_{\\text{cone}} = \\tfrac13 \\pi r^2 h \\qquad V_{\\text{sphere}} = \\tfrac43 \\pi r^3$'),
    ],
    realWorld: ['Soda cans and water tanks', 'Ice cream cones and funnels', 'Balls and planets'],
    explore: [W('solids', { mode: 'compare' }), W('solids', { mode: 'explore', shapes: ['cylinder', 'cone', 'sphere'] }, '🧊 Solids')],
    gen: (r, L) => {
      const rad = r.int(1, 6);
      const h = r.int(2, 12);
      if (L === 1)
        return num(`Volume of a cylinder with $r = ${rad}$, $h = ${h}$? (leave as a multiple of π: type the number only)`, rad * rad * h, {
          hint: 'A cylinder is a stack of circles: base area $\\pi r^2$ times the height.',
          explain: steps(`$V = \\pi r^2 h = \\pi \\cdot ${rad}^2 \\cdot ${h}$.`, `$V = ${rad * rad * h}\\pi$, so type **${rad * rad * h}**.`),
        });
      if (L === 2)
        return num(`Volume of a cone with $r = ${rad}$, $h = ${3 * h}$, as a multiple of π (type the number only)?`, rad * rad * h, {
          hint: 'A cone holds one third of the cylinder with the same base and height.',
          explain: steps(`$V = \\tfrac13 \\pi r^2 h = \\tfrac13 \\pi \\cdot ${rad}^2 \\cdot ${3 * h}$.`, `$V = \\tfrac13 \\cdot ${3 * rad * rad * h}\\pi = ${rad * rad * h}\\pi$, so type **${rad * rad * h}**.`),
        });
      const s = r.pick([3, 6, 9, 12]);
      if (r.chance(0.5))
        return num(`Volume of a sphere with radius ${s}, as a multiple of π (number only)?`, (4 / 3) * s ** 3, {
          hint: 'Use $V = \\tfrac43 \\pi r^3$. Cube the radius first.',
          explain: steps(`$${s}^3 = ${s ** 3}$.`, `$V = \\tfrac43 \\cdot ${s ** 3}\\pi = ${(4 * s ** 3) / 3}\\pi$, so type **${(4 * s ** 3) / 3}**.`),
        });
      return num(`A hemisphere (half sphere) has radius ${s}. Volume as a multiple of π (number only)?`, (2 / 3) * s ** 3, {
        hint: 'A hemisphere is half a sphere: half of $\\tfrac43 \\pi r^3$.',
        explain: steps(`Whole sphere: $\\tfrac43 \\pi \\cdot ${s}^3 = ${(4 * s ** 3) / 3}\\pi$.`, `Half of it: $${(2 * s ** 3) / 3}\\pi$, so type **${(2 * s ** 3) / 3}**.`),
      });
    },
  }),

  def({
    id: 'g8-scatter',
    title: 'Scatter Plots & Lines of Fit',
    grade: 8,
    domain: 'data',
    std: ['8.SP.A.1', '8.SP.A.2', '8.SP.A.3'],
    prereqs: ['g8-linfunc', 'g6-spread'],
    related: ['a1-regression'],
    summary: 'Plot two-variable data, describe association and outliers, and use a line of fit to make predictions.',
    bigIdea: 'A line of fit summarizes a **trend**; its slope tells how much $y$ tends to change per unit of $x$.',
    hook: '🍦 Do ice cream sales really go up on hotter days? Plot the data and let the dots tell you.',
    lenses: [
      hands('Fit the Line', 'Drag the line through the cloud of points to balance it. Compare with the computer’s best-fit line.', 0),
      visual('Association', 'Positive (rising cloud), negative (falling), none (blob). Clusters and outliers stand out at a glance.'),
      model('Ice Cream Prediction', 'Line: sales $= 12t - 500$. At 35 °C: $12(35) - 500 = -80$?! Lines can break outside the data: be careful extrapolating.'),
      symbol('Interpreting', 'Slope: average change in $y$ per 1 unit of $x$. Intercept: predicted $y$ when $x = 0$ (only if meaningful).'),
    ],
    realWorld: ['Height vs. shoe size', 'Study time vs. test score', 'Temperature vs. electricity use'],
    explore: [W('scatter', { mode: 'fit' })],
    gen: (r, L) => {
      if (L === 1) {
        const q = r.pick([
          ['Hours studied vs. test score', 'positive', 'More study time tends to go with higher scores: both rise together.'],
          ['Car age vs. its value', 'negative', 'Older cars tend to be worth less: as one rises, the other falls.'],
          ['Shoe size vs. favorite color', 'no association', 'Shoe size tells you nothing about someone’s favorite color.'],
          ['Outside temperature vs. heating bill', 'negative', 'Warmer days need less heating: as temperature rises, the bill falls.'],
          ['Height vs. arm span', 'positive', 'Taller people tend to have longer arm spans.'],
        ]);
        return mc(`What association would you expect? **${q[0]}**`, q[1], ['positive', 'negative', 'no association'].map((v) => (v === q[1] ? v : tag(v, 'association-direction'))), {
          keep: true,
          hint: 'As the first quantity gets bigger, what tends to happen to the second?',
          explain: steps(q[2], `So the association is **${q[1]}**.`),
        });
      }
      const m = r.int(2, 9);
      const b = r.int(10, 50);
      const x = r.int(3, 12);
      if (L === 2)
        return num(`A line of fit is $y = ${m}x + ${b}$. Predict $y$ when $x = ${x}$.`, m * x + b, {
          hint: `Substitute x = ${x} into the equation of the line.`,
          explain: steps(`$y = ${m}(${x}) + ${b}$.`, `$y = ${m * x} + ${b} = ${m * x + b}$.`),
        });
      return num(`A line of fit for test scores is $y = ${m}x + ${b}$, where x is hours studied. By how many points does the predicted score rise for each extra hour?`, m, {
        hint: 'Which part of $y = mx + b$ tells how much y changes when x goes up by 1?',
        explain: steps(`Going from x to x + 1 adds ${m} to ${m}x, and the ${b} stays the same.`, `The slope says the predicted score rises **${m}** points per hour.`),
      });
    },
  }),

  def({
    id: 'g8-twoway',
    title: 'Two-Way Tables',
    grade: 8,
    domain: 'data',
    std: ['8.SP.A.4'],
    prereqs: ['g7-probability', 'g6-percent'],
    related: ['ge-probability'],
    summary: 'Organize two categorical variables in a table; compare relative frequencies to look for association.',
    bigIdea: 'Compare **percents within rows (or columns)**, not raw counts, to see if two variables are related.',
    hook: '🎧 Do students who play an instrument also tend to play sports? A two-way table reveals hidden connections.',
    lenses: [
      hands('Table Explorer', 'Click rows and columns of the two-way table to see relative frequencies light up.', 0),
      model('Music & Sports', 'Of 40 musicians, 30 play sports (75%). Of 60 non-musicians, 30 play sports (50%). Musicians are more likely to play sports here.'),
      visual('Joint vs. Marginal', 'Inner cells are **joint** frequencies; totals around the edge are **marginal** frequencies.'),
      symbol('Relative Frequency', 'Row relative frequency $= \\dfrac{\\text{cell}}{\\text{row total}}$. Similar percents across rows → no association.'),
    ],
    realWorld: ['Surveys in school newspapers', 'Medical studies', 'Market research'],
    explore: [W('prob', { mode: 'twoway' })],
    gen: (r, L) => {
      const a = r.int(10, 40);
      const b = r.int(10, 40);
      const c = r.int(10, 40);
      const d = r.int(10, 40);
      const table = `<table class="pv-table"><tr><th></th><th>Sports</th><th>No sports</th><th>Total</th></tr><tr><th>Music</th><td>${a}</td><td>${b}</td><td>${a + b}</td></tr><tr><th>No music</th><td>${c}</td><td>${d}</td><td>${c + d}</td></tr><tr><th>Total</th><td>${a + c}</td><td>${b + d}</td><td>${a + b + c + d}</td></tr></table>`;
      const tot = a + b + c + d;
      if (L === 1)
        return num('How many students were surveyed in total?', tot, {
          visual: table,
          hint: 'The bottom-right cell holds the grand total. You can also add the four inner cells.',
          explain: steps(`Add the inner cells: ${a} + ${b} + ${c} + ${d}.`, `That is **${tot}** students, the same as the grand total.`),
        });
      if (L === 2) {
        const pct = Math.round((a / (a + b)) * 100);
        return num('What percent of music students play sports? (nearest whole %)', pct, {
          visual: table,
          unit: '%',
          tol: 0.6,
          hint: 'Use only the Music row: students who play sports ÷ the row total.',
          explain: steps(`Music row: ${a} of the ${a + b} music students play sports.`, `$\\frac{${a}}{${a + b}} \\approx ${n2(round(a / (a + b), 3))}$, which is about **${pct}**%.`),
        });
      }
      return num('What fraction of all students play both music and sports? (decimal, 2 places)', round(a / tot, 2), {
        visual: table,
        tol: 0.006,
        hint: 'Use the cell for music AND sports, divided by the grand total.',
        explain: steps(`Music and sports: ${a} students out of ${tot}.`, `$\\frac{${a}}{${tot}} \\approx ${n2(round(a / tot, 2))}$.`),
      });
    },
  }),
];

export default concepts;
