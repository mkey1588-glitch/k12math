/** Grade 8 — Slope Summit. Stage 3 (Strategist), transitioning to formal reasoning. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, near } from '../../challenges/problem';
import { Frac, round, expr, gcd } from '../../core/frac';
import type { Concept } from '../types';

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
      if (L === 1) return num(`$\\sqrt{${n * n}} = \\,?$`, n);
      if (L === 2) {
        const c = r.int(-6, 6) || 3;
        return num(`$\\sqrt[3]{${c ** 3}} = \\,?$`, c);
      }
      const m = r.int(10, 140);
      const lo = Math.floor(Math.sqrt(m));
      if (lo * lo === m) return num(`$\\sqrt{${m}} = \\,?$`, lo);
      return mc(`$\\sqrt{${m}}$ is between which two whole numbers?`, `${lo} and ${lo + 1}`, [`${lo - 1} and ${lo}`, `${lo + 1} and ${lo + 2}`, `${Math.floor(m / 2)} and ${Math.floor(m / 2) + 1}`]);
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
        return mc('Which number is **irrational**?', irr, r.sample(['$\\sqrt{16}$', '$0.75$', '$\\frac{2}{3}$', '$-5$', '$0.\\overline{3}$', '$\\sqrt{81}$'], 3));
      }
      if (L === 2) {
        const m = r.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 17, 20]);
        return num(`Estimate $\\sqrt{${m}}$ to one decimal place.`, round(Math.sqrt(m), 1), { tol: 0.11 });
      }
      const opts = ['$\\sqrt{10}$', '$3.1$', '$\\pi$', '$\\frac{19}{6}$'];
      return mc('Which is the **largest**?', '$\\frac{19}{6}$', opts.filter((o) => o !== '$\\frac{19}{6}$'), { explain: '√10 ≈ 3.162, π ≈ 3.1416, 19/6 ≈ 3.1667, 3.1.' });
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
      const m = r.int(2, 9);
      const n = r.int(2, 9);
      const b = r.pick([2, 3, 5, 10]);
      if (L === 1) return mc(`$x^{${m}} \\cdot x^{${n}} = \\,?$`, `$x^{${m + n}}$`, [`$x^{${m * n}}$`, `$x^{${Math.abs(m - n) || 1}}$`, `$${2}x^{${m + n}}$`]);
      if (L === 2) return mc(`$(x^{${m}})^{${n}} = \\,?$`, `$x^{${m * n}}$`, [`$x^{${m + n}}$`, `$x^{${m}}$`, `$${n}x^{${m}}$`]);
      const e = r.int(1, 3);
      return num(`$${b}^{-${e}} = \\,?$ (fraction or decimal)`, 1 / b ** e, { tol: 1e-6 });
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
      const a = r.int(11, 99) / 10;
      const e = r.int(3, 9);
      if (L === 1) return mc(`Write ${Math.round(a * 10 ** e).toLocaleString('en-US')} in scientific notation.`, `$${a} \\times 10^{${e}}$`, [`$${a} \\times 10^{${e + 1}}$`, `$${a * 10} \\times 10^{${e - 1}}$`, `$${a} \\times 10^{${e - 1}}$`]);
      if (L === 2) {
        const neg = r.int(2, 7);
        return mc(`Write ${(a * 10 ** -neg).toFixed(neg + 1)} in scientific notation.`, `$${a} \\times 10^{-${neg}}$`, [`$${a} \\times 10^{${neg}}$`, `$${a} \\times 10^{-${neg + 1}}$`, `$${a * 10} \\times 10^{-${neg}}$`]);
      }
      const b = r.int(2, 4);
      const c = r.int(2, 4);
      const e2 = r.int(2, 6);
      return mc(`$(${b} \\times 10^{${e}}) \\times (${c} \\times 10^{${e2}}) = \\,?$`, `$${b * c >= 10 ? (b * c) / 10 : b * c} \\times 10^{${b * c >= 10 ? e + e2 + 1 : e + e2}}$`, [`$${b * c} \\times 10^{${e * e2}}$`, `$${b + c} \\times 10^{${e + e2}}$`, `$${b * c} \\times 10^{${e + e2 + 2}}$`]);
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
      const x1 = r.int(-6, 4);
      const y1 = r.int(-6, 6);
      const run = r.nz(-5, 6);
      const rise = r.nz(-8, 8);
      const m = new Frac(rise, run);
      if (L === 1) return num(`A line rises ${Math.abs(rise)} for every ${Math.abs(run)} it runs to the right${rise < 0 ? ' (going **down**)' : ''}. Slope?`, (rise < 0 ? -1 : 1) * Math.abs(rise) / Math.abs(run), { tol: 0.01 });
      if (L === 2) return mc(`Slope through $(${x1}, ${y1})$ and $(${x1 + run}, ${y1 + rise})$?`, `$${m.tex()}$`, [`$${new Frac(run, rise).tex()}$`, `$${m.mul(-1).tex()}$`, `$${new Frac(rise + 1, run).tex()}$`].filter((x) => x !== `$${m.tex()}$`));
      return num(`Slope through $(${x1}, ${y1})$ and $(${x1 + run}, ${y1 + rise})$? (fraction or decimal)`, rise / run, { tol: 0.01 });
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
      if (L <= 2) return num(`Solve: $${expr([a, 'x'], [b, ''])} = ${expr([c, 'x'], [d, ''])}$`, x);
      const k = r.int(2, 5);
      const m = r.int(1, 6);
      const kind = r.int(0, 2);
      if (kind === 0) return mc(`How many solutions: $${k}(x + ${m}) = ${k}x + ${k * m}$?`, 'infinitely many', ['one', 'none'], { keep: true, explain: 'Both sides are identical expressions.' });
      if (kind === 1) return mc(`How many solutions: $${k}(x + ${m}) = ${k}x + ${k * m + 1}$?`, 'none', ['one', 'infinitely many'], { keep: true, explain: `Simplifies to ${k * m} = ${k * m + 1}, which is never true.` });
      return mc(`How many solutions: $${k}x + ${m} = ${k + 1}x - ${m}$?`, 'one', ['none', 'infinitely many'], { keep: true });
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
        return mc(`Is $\\{${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}$ a function?`, ok ? 'Yes' : 'No', [ok ? 'No' : 'Yes'], { keep: true, explain: ok ? 'Every input has one output.' : `Input ${pairs[0][0]} has two different outputs.` });
      }
      const q = r.pick([
        ['Which graph is NOT a function?', 'a circle', ['a line', 'a parabola opening up', 'a horizontal line']],
        ['Which relation is a function?', 'Each student → their birthday', ['Each birthday → students born that day', 'Each city → its streets', 'Each number → its square roots']],
      ] as [string, string, string[]][]);
      return mc(q[0], q[1], q[2]);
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
      const m = r.nz(-5, 6);
      const b = r.int(-8, 8);
      if (L === 1) return mc(`What is the slope and $y$-intercept of $y = ${expr([m, 'x'], [b, ''])}$?`, `slope ${m}, intercept ${b}`, [`slope ${b}, intercept ${m}`, `slope ${-m}, intercept ${b}`, `slope ${m}, intercept ${-b}`]);
      const x1 = r.int(-3, 3);
      const x2 = x1 + r.int(1, 4);
      if (L === 2) return num(`A line passes through $(${x1}, ${m * x1 + b})$ and $(${x2}, ${m * x2 + b})$. What is its $y$-intercept?`, b);
      return mc(`Which equation goes through $(${x1}, ${m * x1 + b})$ and $(${x2}, ${m * x2 + b})$?`, `$y = ${expr([m, 'x'], [b, ''])}$`, [`$y = ${expr([-m, 'x'], [b, ''])}$`, `$y = ${expr([m, 'x'], [-b || 1, ''])}$`, `$y = ${expr([b || 1, 'x'], [m, ''])}$`]);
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
        ['On a distance-from-home graph, a flat segment means…', 'you stopped moving', ['you went home', 'you sped up', 'you moved fastest']],
        ['A bathtub drains steadily. Its water level graph is…', 'a straight line going down', ['a straight line going up', 'a flat line', 'a curve going up']],
        ['A steeper upward segment on a distance-time graph means…', 'moving faster away', ['moving slower', 'stopped', 'moving back home']],
        ['A ball is thrown up and falls back. Height vs time looks like…', 'an upside-down U', ['a straight line up', 'a U shape', 'a flat line']],
      ] as [string, string, string[]][]);
      return mc(q[0], q[1], q[2]);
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
      const x = r.int(-5, 6);
      const y = r.int(-5, 8);
      const m1 = r.nz(-4, 4);
      let m2 = r.nz(-4, 4);
      if (m1 === m2) m2 = -m1 || 2;
      const b1 = y - m1 * x;
      const b2 = y - m2 * x;
      if (L === 1) return mc(`Where do $y = ${expr([m1, 'x'], [b1, ''])}$ and $y = ${expr([m2, 'x'], [b2, ''])}$ meet?`, `(${x}, ${y})`, [`(${y}, ${x})`, `(${x + 1}, ${y})`, `(${x}, ${y + 1})`].filter((s) => s !== `(${x}, ${y})`));
      if (L === 2) return num(`Solve for $x$: $y = ${expr([m1, 'x'], [b1, ''])}$ and $y = ${expr([m2, 'x'], [b2, ''])}$`, x);
      const m = r.nz(-4, 4);
      return mc(`How many solutions: $y = ${expr([m, 'x'], [2, ''])}$ and $y = ${expr([m, 'x'], [-3, ''])}$?`, 'none', ['one', 'infinitely many'], { keep: true, explain: 'Same slope, different intercepts: parallel lines.' });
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
        return mc(`Translate $(${x}, ${y})$ by $(${a}, ${b})$.`, `(${x + a}, ${y + b})`, [`(${x - a}, ${y - b})`, `(${x + b}, ${y + a})`, `(${x * a}, ${y * b})`]);
      }
      if (L === 2) return mc(`Reflect $(${x}, ${y})$ over the **y-axis**.`, `(${-x}, ${y})`, [`(${x}, ${-y})`, `(${-x}, ${-y})`, `(${y}, ${x})`]);
      return mc(`Rotate $(${x}, ${y})$ by 90° counterclockwise about the origin.`, `(${-y}, ${x})`, [`(${y}, ${-x})`, `(${-x}, ${-y})`, `(${x}, ${-y})`]);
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
      const x = r.int(-6, 6);
      const y = r.int(-6, 6);
      const k = r.pick([2, 3, 0.5]);
      if (L === 1) return mc(`Dilate $(${x}, ${y})$ by scale factor ${k} about the origin.`, `(${x * k}, ${y * k})`, [`(${x + k}, ${y + k})`, `(${x / k}, ${y / k})`, `(${x * k}, ${y})`].filter((s) => s !== `(${x * k}, ${y * k})`));
      const s = r.int(3, 9);
      const f = r.int(2, 4);
      if (L === 2) return num(`Two similar triangles: a side of ${s} cm matches a side of ${s * f} cm. Another side is ${s + 2} cm in the small one. In the big one?`, (s + 2) * f, { unit: 'cm' });
      return mc('Which is preserved by a dilation?', 'angle measures', ['side lengths', 'area', 'perimeter']);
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
      if (L === 1) return num(`Two parallel lines are cut by a transversal. A corresponding angle is ${a}°. Its partner is?`, a, { unit: '°' });
      if (L === 2) return num(`Same-side interior angles: one is ${a}°. The other?`, 180 - a, { unit: '°' });
      const p = r.int(30, 80);
      const q = r.int(30, 80);
      return num(`A triangle has interior angles ${p}° and ${q}°. What is the exterior angle at the third vertex?`, p + q, { unit: '°' });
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
      if (L === 1) return num(`Legs ${a} and ${b}. Hypotenuse?`, c);
      if (L === 2) return num(`Hypotenuse ${c}, one leg ${a}. Other leg?`, b);
      const x = r.int(2, 9);
      const y = r.int(2, 9);
      return num(`Legs ${x} and ${y}. Hypotenuse to the nearest tenth?`, round(Math.hypot(x, y), 1), { tol: 0.06 });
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
      if (L <= 2) return num(`Distance between $(${x}, ${y})$ and $(${x + sx * dx}, ${y + sy * dy})$?`, d);
      const a = r.int(1, 7);
      const b = r.int(1, 7);
      return num(`Distance between $(0, 0)$ and $(${a}, ${b})$ to the nearest tenth?`, round(Math.hypot(a, b), 1), { tol: 0.06 });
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
      if (L === 1) return num(`Volume of a cylinder with $r = ${rad}$, $h = ${h}$? (leave as a multiple of π: type the number only)`, rad * rad * h, { explain: `$V = \\pi(${rad})^2(${h}) = ${rad * rad * h}\\pi$` });
      if (L === 2) return num(`Volume of a cone with $r = ${rad}$, $h = ${3 * h}$, as a multiple of π (type the number only)?`, rad * rad * h);
      const s = r.pick([3, 6, 9, 12]);
      if (r.chance(0.5)) return num(`Volume of a sphere with radius ${s}, as a multiple of π (number only)?`, (4 / 3) * s ** 3);
      return num(`A hemisphere (half sphere) has radius ${s}. Volume as a multiple of π (number only)?`, (2 / 3) * s ** 3);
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
          ['Hours studied vs. test score', 'positive'],
          ['Car age vs. its value', 'negative'],
          ['Shoe size vs. favorite color', 'no association'],
          ['Outside temperature vs. heating bill', 'negative'],
          ['Height vs. arm span', 'positive'],
        ]);
        return mc(`What association would you expect? **${q[0]}**`, q[1], ['positive', 'negative', 'no association'].filter((x) => x !== q[1]), { keep: true });
      }
      const m = r.int(2, 9);
      const b = r.int(10, 50);
      const x = r.int(3, 12);
      return num(`A line of fit is $y = ${m}x + ${b}$. Predict $y$ when $x = ${x}$.`, m * x + b);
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
      if (L === 1) return num('How many students were surveyed in total?', a + b + c + d, { visual: table });
      if (L === 2) return num('What percent of music students play sports? (nearest whole %)', Math.round((a / (a + b)) * 100), { visual: table, unit: '%', tol: 0.6 });
      return num('What fraction of all students play both music and sports? (decimal, 2 places)', round(a / (a + b + c + d), 2), { visual: table, tol: 0.006 });
    },
  }),
];

export default concepts;
