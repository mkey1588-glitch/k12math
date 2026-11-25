/** Grade 7 — Negative Nebula. Stage 3 (Strategist). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, near } from '../../challenges/problem';
import { Frac, round, expr, num as n2 } from '../../core/frac';
import type { Concept } from '../types';

const concepts: Concept[] = [
  def({
    id: 'g7-proportional',
    title: 'Proportional Relationships',
    grade: 7,
    domain: 'frac',
    std: ['7.RP.A.1', '7.RP.A.2'],
    prereqs: ['g6-rates', 'g6-coord4'],
    related: ['g8-slope', 'g7-scale'],
    summary: 'Two quantities are proportional when their ratio is constant: $y = kx$, a straight line through the origin.',
    bigIdea: 'Proportional means **constant ratio** $k = \\tfrac{y}{x}$. Its graph is a line through $(0, 0)$.',
    hook: '⛽ Gas costs \\$4 per gallon. 0 gallons cost \\$0, 5 gallons cost \\$20. Plot it: what shape do you get, and why must it pass through zero?',
    lenses: [
      model('The Gas Pump', 'Cost $= 4 \\times$ gallons. Every gallon adds the same \\$4, and zero gallons cost nothing. The constant of proportionality is $k = 4$.'),
      hands('Grapher', 'Slide $k$ to change the steepness of $y = kx$. Every line passes through the origin, and through $(1, k)$!', 0),
      pattern('Test the Table', 'Is $\\tfrac{y}{x}$ the same in every row? 2→6, 5→15, 8→24: always 3 → proportional. 2→7, 5→16: not.'),
      symbol('The Equation', '$y = kx$, where $k = \\dfrac{y}{x}$ is the unit rate. The point $(1, k)$ is on the graph.'),
    ],
    realWorld: ['Cost per gallon or per pound', 'Recipes scaled up', 'Wages per hour'],
    explore: [W('graph', { fn: 'proportional', k: 4 }), W('ratio', { mode: 'table', a: 1, b: 4 }, '📋 Table')],
    vocab: ['constant of proportionality', 'unit rate', 'origin'],
    gen: (r, L) => {
      const k = r.int(2, 12);
      const x = r.int(2, 12);
      if (L === 1) return num(`$y$ is proportional to $x$, and $y = ${k * x}$ when $x = ${x}$. Find $k$.`, k);
      if (L === 2) {
        const prop = r.chance(0.5);
        const xs = [2, 4, 6];
        const ys = xs.map((v) => k * v + (prop ? 0 : r.int(1, 4)));
        return mc(`Table: x = ${xs.join(', ')} → y = ${ys.join(', ')}. Proportional?`, prop ? 'Yes' : 'No', [prop ? 'No' : 'Yes'], { keep: true, explain: prop ? `y/x is always ${k}.` : 'y/x changes, so it is not proportional.' });
      }
      return num(`A recipe uses ${k} cups of flour for ${x} cakes. How many cups for ${x * 3} cakes?`, k * 3);
    },
  }),

  def({
    id: 'g7-percent',
    title: 'Percent Problems',
    grade: 7,
    domain: 'frac',
    std: ['7.RP.A.3', '7.EE.B.3'],
    prereqs: ['g6-percent', 'g7-proportional'],
    related: ['a2-exp-models'],
    summary: 'Solve multi-step percent problems: tax, tips, discounts, markups, interest and percent change.',
    bigIdea: 'A percent change multiplies: a 20% discount is $\\times 0.8$; an 8% tax is $\\times 1.08$.',
    hook: '🏷️ A \\$60 jacket is 25% off, then 8% sales tax is added. What do you actually pay? Stores count on you not knowing!',
    lenses: [
      model('Shopping Trip', '25% off: $60 \\times 0.75 = 45$. Tax: $45 \\times 1.08 = 48.60$. You pay \\$48.60.'),
      visual('Percent Bar Model', 'The bar is 100% = \\$60. Shade 25% off (\\$15). The remaining 75% is \\$45.', 0),
      pattern('Multipliers', 'Increase by $p\\%$: multiply by $1 + \\tfrac{p}{100}$. Decrease: multiply by $1 - \\tfrac{p}{100}$. Two changes? Multiply both!'),
      symbol('Percent Change', '$\\text{percent change} = \\dfrac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%$'),
    ],
    realWorld: ['Sales and coupons', 'Restaurant tips', 'Interest on savings'],
    explore: [W('ratio', { mode: 'percent', p: 75 })],
    gen: (r, L) => {
      const price = r.pick([20, 40, 50, 60, 80, 120, 150, 200]);
      const p = r.pick([10, 15, 20, 25, 30, 40]);
      if (L === 1) return num(`A \\$${price} item is ${p}% off. What is the sale price?`, price * (1 - p / 100), { unit: 'dollars' });
      if (L === 2) {
        const t = r.pick([5, 6, 8, 10]);
        return num(`A \\$${price} meal plus a ${p}% tip and no tax. Total?`, round(price * (1 + p / 100), 2), { unit: 'dollars', hint: `Multiply by ${1 + p / 100}.` });
      }
      const old = r.pick([40, 50, 80, 120, 200]);
      const nw = old + (old * r.pick([-25, -10, 10, 20, 50])) / 100;
      return num(`A price changes from \\$${old} to \\$${nw}. What is the percent change? (use − for decrease)`, ((nw - old) / old) * 100, { unit: '%' });
    },
  }),

  def({
    id: 'g7-addint',
    title: 'Adding & Subtracting Integers',
    grade: 7,
    domain: 'number',
    std: ['7.NS.A.1'],
    prereqs: ['g6-integers', 'g6-absval'],
    summary: 'Add and subtract positive and negative numbers using number lines and zero pairs.',
    bigIdea: 'A positive and a negative of the same size make a **zero pair**. Subtracting is adding the opposite: $a - b = a + (-b)$.',
    hook: '🏈 Your team gains 7 yards, loses 10, then gains 4. Are you ahead or behind where you started?',
    lenses: [
      hands('Zero Pairs', 'Drop red (−) and yellow (+) chips. Each +/− pair cancels in a flash. What’s left is the answer!', 0),
      visual('Number Line Moves', 'Adding a negative moves **left**. $7 + (-10)$: start at 7, move 10 left, land on $-3$.', 1),
      story('Football Field', 'Gain 7: +7. Lose 10: −10. Gain 4: +4. Total: $7 - 10 + 4 = 1$. One yard ahead!'),
      symbol('Rules', 'Same signs: add sizes, keep sign. Different signs: subtract sizes, take the sign of the larger.\n\n$a - b = a + (-b)$, so $5 - (-3) = 5 + 3 = 8$.'),
    ],
    realWorld: ['Football yardage', 'Bank deposits and withdrawals', 'Temperature changes'],
    explore: [W('counters', { mode: 'add', a: 7, b: -10 }), W('numberline', { mode: 'integer', min: -12, max: 12, a: 7, b: -10 }, '📏 Number Line')],
    gen: (r, L) => {
      const a = r.int(-15, 15);
      const b = r.nz(-15, 15);
      const B = b < 0 ? `(${b})` : String(b);
      if (L === 1) return num(`$${a} + ${B} = \\,?$`, a + b);
      if (L === 2) return num(`$${a} - ${B} = \\,?$`, a - b, { hint: 'Subtracting is adding the opposite.' });
      const c = r.nz(-12, 12);
      return num(`The temperature was ${a} °C, dropped ${Math.abs(b)} °, then rose ${Math.abs(c)} °. What is it now?`, a - Math.abs(b) + Math.abs(c), { unit: '°C' });
    },
  }),

  def({
    id: 'g7-multint',
    title: 'Multiplying & Dividing Rationals',
    grade: 7,
    domain: 'number',
    std: ['7.NS.A.2', '7.NS.A.3'],
    prereqs: ['g7-addint', 'g6-fracdiv'],
    related: ['g5-fracdiv-interp'],
    summary: 'Multiply and divide signed numbers and fractions; every rational number is a terminating or repeating decimal.',
    bigIdea: 'Negative × negative is **positive**: undoing a reversal. And $\\tfrac{1}{3} = 0.333\\ldots$ repeats forever.',
    hook: '🎥 A video of a car driving backward (−), played in reverse (−), shows it driving forward (+). That’s why −×− is +!',
    lenses: [
      pattern('The Pattern Proof', '$3 \\times (-2) = -6,\\ 2 \\times (-2) = -4,\\ 1 \\times (-2) = -2,\\ 0 \\times (-2) = 0$. Each step goes up by 2… so $-1 \\times (-2) = 2$!'),
      visual('Reversed Video', 'Think of a negative sign as "turn around." Two turns face you the original way.'),
      model('Debts', 'Removing 3 debts of \\$5 each: $-3 \\times (-5) = +15$. Your wealth goes up by \\$15!'),
      symbol('Rules & Decimals', 'Same signs → positive; different signs → negative. Long division of $\\tfrac{p}{q}$ either ends ($\\tfrac38 = 0.375$) or repeats ($\\tfrac{2}{11} = 0.\\overline{18}$).'),
    ],
    realWorld: ['Depreciation of value over time', 'Repeated withdrawals', 'Converting fractions to decimals in measurement'],
    explore: [W('counters', { mode: 'mult', a: -3, b: -2 })],
    gen: (r, L) => {
      const a = r.nz(-12, 12);
      const b = r.nz(-12, 12);
      if (L === 1) return num(`$(${a}) \\times (${b}) = \\,?$`, a * b);
      if (L === 2) return num(`$${a * b} \\div (${b}) = \\,?$`, a);
      const d = r.pick([3, 6, 7, 9, 11]);
      const n = r.int(1, d - 1);
      return mc(`Which describes the decimal for $\\tfrac{${n}}{${d}}$?`, 'repeating', ['terminating', 'neither: it never repeats', 'whole number'], { keep: true, explain: `${d} has a prime factor other than 2 or 5, so the decimal repeats.` });
    },
  }),

  def({
    id: 'g7-expressions',
    title: 'Linear Expressions',
    grade: 7,
    domain: 'alg',
    std: ['7.EE.A.1', '7.EE.A.2'],
    prereqs: ['g6-equivexpr', 'g7-addint'],
    summary: 'Add, subtract, expand and factor linear expressions with rational coefficients; rewrite to reveal meaning.',
    bigIdea: 'Rewriting changes the **look**, not the value: $a + 0.05a = 1.05a$ shows "increase by 5%" at a glance.',
    hook: '💰 A price $p$ goes up 5%. Is the new price $p + 0.05p$ or $1.05p$? Both! Different forms tell different stories.',
    lenses: [
      model('Two Forms, Two Insights', '$p + 0.05p$ says "the price plus 5% of the price." $1.05p$ says "105% of the price." Same value, different insight.'),
      hands('Algebra Tiles', 'Combine $x$-tiles and unit tiles; red tiles are negative. Zero pairs vanish just like integer chips.', 0),
      visual('Distributing Negatives', '$-2(x - 3) = -2x + 6$: the $-2$ multiplies **both** terms, flipping each sign.'),
      symbol('Rules', 'Combine like terms: $3x - 5x = -2x$. Distribute: $a(b + c) = ab + ac$. Factor: $4x - 8 = 4(x - 2)$.'),
    ],
    realWorld: ['Price increases and discounts', 'Perimeter formulas', 'Budget formulas in spreadsheets'],
    explore: [W('tiles', { mode: 'multiply', a: 2, b: -3 })],
    gen: (r, L) => {
      const a = r.nz(-6, 6);
      const b = r.nz(-9, 9);
      const c = r.nz(-6, 6);
      const d = r.nz(-9, 9);
      if (L === 1) return mc(`Simplify $${expr([a, 'x'], [b, ''])} + (${expr([c, 'x'], [d, ''])})$`, `$${expr([a + c, 'x'], [b + d, ''])}$`, [`$${expr([a + c, 'x'], [b - d, ''])}$`, `$${expr([a - c, 'x'], [b + d, ''])}$`, `$${expr([a * c, 'x'], [b + d, ''])}$`]);
      if (L === 2) return mc(`Expand $${a}(x ${b < 0 ? '-' : '+'} ${Math.abs(b)})$`, `$${expr([a, 'x'], [a * b, ''])}$`, [`$${expr([a, 'x'], [b, ''])}$`, `$${expr([a, 'x'], [-a * b, ''])}$`, `$${expr([a + b, 'x'])}$`]);
      return mc(`Subtract: $(${expr([a, 'x'], [b, ''])}) - (${expr([c, 'x'], [d, ''])})$`, `$${expr([a - c, 'x'], [b - d, ''])}$`, [`$${expr([a - c, 'x'], [b + d, ''])}$`, `$${expr([a + c, 'x'], [b - d, ''])}$`, `$${expr([a - c, 'x'], [d - b, ''])}$`]);
    },
  }),

  def({
    id: 'g7-equations',
    title: 'Two-Step Equations',
    grade: 7,
    domain: 'alg',
    std: ['7.EE.B.4a'],
    prereqs: ['g6-equations', 'g7-multint'],
    summary: 'Solve $px + q = r$ and $p(x + q) = r$ by undoing operations in reverse order.',
    bigIdea: 'Undo in **reverse order**: last operation done to $x$ is the first one undone. Like taking off shoes before socks.',
    hook: '🎟️ The fair charges \\$5 to get in plus \\$3 per ride. You spent \\$32. How many rides did you go on?',
    lenses: [
      hands('Balance Scale', 'Model $3x + 5 = 32$ with $x$-boxes and weights. Remove 5 from both sides, then split into 3 equal groups.', 0),
      model('Work Backwards', 'Spent \\$32. Remove the \\$5 entry: \\$27 on rides. Each ride \\$3: $27 \\div 3 = 9$ rides.'),
      visual('Undo Diagram', '$x \\xrightarrow{\\times 3} 3x \\xrightarrow{+5} 32$. Reverse: $32 \\xrightarrow{-5} 27 \\xrightarrow{\\div 3} 9$.'),
      symbol('Solving', '$3x + 5 = 32$\n\n$3x = 27$\n\n$x = 9$\n\nCheck: $3(9) + 5 = 32$ ✓'),
    ],
    realWorld: ['Phone plans with a base fee', 'Fair and arcade costs', 'Saving to reach a goal'],
    explore: [W('balance', { mode: 'solve', a: 3, b: 5, c: 32 })],
    gen: (r, L) => {
      const x = r.int(-9, 12);
      const a = r.nz(-7, 9);
      const b = r.int(-15, 15);
      if (L === 1) {
        const A = Math.abs(a) + 1;
        const B = Math.abs(b) + 1;
        const X = Math.abs(x) + 1;
        return num(`Solve: $${A}x + ${B} = ${A * X + B}$`, X);
      }
      if (L === 2) return num(`Solve: $${expr([a, 'x'], [b, ''])} = ${a * x + b}$`, x);
      const p = r.int(2, 6);
      const q = r.nz(-8, 8);
      return num(`Solve: $${p}(x ${q < 0 ? '-' : '+'} ${Math.abs(q)}) = ${p * (x + q)}$`, x);
    },
  }),

  def({
    id: 'g7-inequalities',
    title: 'Two-Step Inequalities',
    grade: 7,
    domain: 'alg',
    std: ['7.EE.B.4b'],
    prereqs: ['g7-equations', 'g6-inequalities'],
    summary: 'Solve $px + q > r$ and graph the solution; dividing by a negative flips the inequality.',
    bigIdea: 'Multiplying or dividing both sides by a **negative** reverses the order: $2 < 5$ but $-2 > -5$.',
    hook: '🎮 You have \\$50 and games cost \\$12 after a \\$2 shipping fee for the order. How many games can you buy and stay within budget?',
    lenses: [
      model('Budget Limit', '$12g + 2 \\le 50 \\Rightarrow 12g \\le 48 \\Rightarrow g \\le 4$. You can buy **at most 4** games.'),
      hands('Graph the Solutions', 'On the inequality number line, set the endpoint and direction to show $g \\le 4$.', 0),
      pattern('Why the Flip?', '$2 < 5$. Multiply by $-1$: $-2$ and $-5$. On the number line, $-2$ is to the right, so $-2 > -5$. The order reverses!'),
      symbol('Solving', '$-3x + 4 > 19 \\Rightarrow -3x > 15 \\Rightarrow x < -5$ (flipped when dividing by $-3$).'),
    ],
    realWorld: ['Staying within a budget', 'Minimum scores needed', 'Weight limits on elevators'],
    explore: [W('numberline', { mode: 'inequality', min: -10, max: 10, a: 4 })],
    gen: (r, L) => {
      const a = r.int(2, 6);
      const x = r.int(-6, 8);
      const b = r.int(-10, 10);
      const neg = L === 3;
      const A = neg ? -a : a;
      const rhs = A * x + b;
      const sym = r.pick(['<', '>', '\\le', '\\ge']);
      const flip: Record<string, string> = { '<': '>', '>': '<', '\\le': '\\ge', '\\ge': '\\le' };
      const ans = neg ? flip[sym] : sym;
      const choices = ['<', '>', '\\le', '\\ge'].map((s) => `$x ${s} ${x}$`);
      return mc(`Solve: $${expr([A, 'x'], [b, ''])} ${sym} ${rhs}$`, `$x ${ans} ${x}$`, choices.filter((c) => c !== `$x ${ans} ${x}$`), { explain: neg ? 'Dividing by a negative flips the inequality.' : 'Undo the addition, then divide.' });
    },
  }),

  def({
    id: 'g7-scale',
    title: 'Scale Drawings',
    grade: 7,
    domain: 'geo',
    std: ['7.G.A.1'],
    prereqs: ['g7-proportional'],
    related: ['g8-dilations'],
    summary: 'Use a scale to compute actual lengths and areas from drawings and maps, and redraw at a new scale.',
    bigIdea: 'Lengths scale by $k$, but **areas scale by $k^2$**: double a drawing and it covers four times the space.',
    hook: '🗺️ On a map, 1 cm stands for 5 km. Your hike is 7.4 cm on the map. How far will your legs actually walk?',
    lenses: [
      model('Map Math', '$7.4 \\times 5 = 37$ km. The scale is a **unit rate**: km per cm.'),
      hands('Resize a Shape', 'Use the dilation tool: scale a shape by 2 and count the grid squares inside: 4 times as many!', 0),
      visual('Area Scales by the Square', 'A 1 × 1 square scaled by 3 becomes 3 × 3 = 9. Length ×3, area ×9.'),
      symbol('Scale Factor', '$\\text{actual} = \\text{drawing} \\times \\text{scale}$. Areas: $A_{\\text{actual}} = A_{\\text{drawing}} \\times k^2$.'),
    ],
    realWorld: ['Maps and blueprints', 'Model trains and dollhouses', 'Enlarging photos'],
    explore: [W('transform', { mode: 'dilate' })],
    gen: (r, L) => {
      const s = r.pick([2, 5, 10, 20, 25, 50]);
      const d = r.int(2, 15);
      if (L === 1) return num(`Map scale: 1 cm = ${s} km. A road is ${d} cm on the map. Actual length?`, d * s, { unit: 'km' });
      if (L === 2) return num(`Blueprint scale 1 in : ${s} ft. A wall is ${d * s} ft long. How long on the blueprint?`, d, { unit: 'in' });
      const k = r.int(2, 5);
      const A = r.int(3, 12);
      return num(`A drawing is enlarged by a scale factor of ${k}. A shape had area ${A} cm². New area?`, A * k * k, { unit: 'cm²' });
    },
  }),

  def({
    id: 'g7-triangles',
    title: 'Constructing Triangles',
    grade: 7,
    domain: 'geo',
    std: ['7.G.A.2'],
    prereqs: ['g4-angles', 'g5-shapes'],
    related: ['ge-congruence'],
    summary: 'Decide when side lengths or angles make a triangle; the triangle inequality and angle sum of 180°.',
    bigIdea: 'Any two sides must add to **more** than the third, and the three angles always total **180°**.',
    hook: '🥢 Can you make a triangle from sticks of 3, 4 and 9 cm? Try it: something goes wrong. Why?',
    lenses: [
      hands('Stretch a Triangle', 'Drag vertices in the angle lab. The angle sum stays at 180° no matter how you warp it!', 0),
      visual('Tear the Corners', 'Tear off the three corners of a paper triangle and line them up: they form a **straight angle**, 180°.'),
      model('Stick Test', '3 + 4 = 7 < 9: the short sticks can’t reach each other. With 5, 6, 9: 5 + 6 = 11 > 9 ✓ triangle!'),
      symbol('Rules', 'Triangle inequality: $a + b > c$ for every pair. Angles: $\\angle A + \\angle B + \\angle C = 180°$.'),
    ],
    realWorld: ['Bridge trusses use triangles for strength', 'Checking if a ladder can reach', 'Designing tents and roof frames'],
    explore: [W('angle', { mode: 'triangle' })],
    gen: (r, L) => {
      if (L <= 2) {
        const a = r.int(2, 10);
        const b = r.int(2, 10);
        const ok = r.chance(0.5);
        const c = ok ? r.int(Math.abs(a - b) + 1, a + b - 1) : a + b + r.int(0, 4);
        return mc(`Can sides ${a}, ${b} and ${c} make a triangle?`, ok ? 'Yes' : 'No', [ok ? 'No' : 'Yes'], { keep: true, explain: ok ? 'Every pair adds to more than the third side.' : `${a} + ${b} = ${a + b} is not more than ${c}.` });
      }
      const A = r.int(20, 100);
      const B = r.int(20, 160 - A);
      return num(`A triangle has angles ${A}° and ${B}°. What is the third angle?`, 180 - A - B, { unit: '°' });
    },
  }),

  def({
    id: 'g7-crosssection',
    title: 'Cross Sections',
    grade: 7,
    domain: 'geo',
    std: ['7.G.A.3'],
    prereqs: ['g6-nets'],
    related: ['ge-solids', 'pc-conics'],
    summary: 'Slicing a 3D figure with a plane reveals a 2D cross section: squares, rectangles, triangles, even hexagons.',
    bigIdea: 'The same solid can show **different faces** depending on how you slice it. A cube can even reveal a hexagon!',
    hook: '🍞 Slice a loaf of bread straight down and you get a rectangle-ish slice. Slice a cube corner-to-corner… what shape appears?',
    lenses: [
      hands('3D Slicer', 'Tilt and move the cutting plane through the cube and pyramid. The glowing shape is the cross section.', 0),
      visual('Surprising Slices', 'Cube: square, rectangle, triangle, or a **regular hexagon** through the middle at an angle!'),
      story('Deli Slicer', 'A cylinder of salami sliced straight gives circles; sliced at a slant gives ovals (ellipses).'),
      symbol('Vocabulary', 'Plane: a flat surface extending forever. Cross section: the intersection of a plane with a solid.'),
    ],
    realWorld: ['Medical CT scans are cross sections', 'Slicing fruit and bread', 'Geologists reading rock layers'],
    explore: [W('solids', { mode: 'cross', shape: 'cube' }), W('solids', { mode: 'cross', shape: 'pyramid' }, '🔺 Pyramid')],
    gen: (r) => {
      const q = r.pick([
        ['A cube sliced parallel to a face gives a…', 'square', ['triangle', 'circle', 'pentagon']],
        ['A cylinder sliced parallel to its base gives a…', 'circle', ['rectangle', 'triangle', 'square']],
        ['A cylinder sliced straight down through its axis gives a…', 'rectangle', ['circle', 'triangle', 'hexagon']],
        ['A square pyramid sliced parallel to its base gives a…', 'square', ['triangle', 'circle', 'pentagon']],
        ['A cone sliced straight down through its tip gives a…', 'triangle', ['circle', 'square', 'rectangle']],
        ['A sphere sliced by any plane gives a…', 'circle', ['square', 'ellipse only', 'triangle']],
        ['Which slice of a cube is possible?', 'regular hexagon', ['circle', 'octagon', 'heptagon']],
      ] as [string, string, string[]][]);
      return mc(q[0], q[1], q[2]);
    },
  }),

  def({
    id: 'g7-circles',
    title: 'Circles & π',
    grade: 7,
    domain: 'meas',
    std: ['7.G.B.4'],
    prereqs: ['g6-area', 'g7-proportional'],
    related: ['ge-arc-sector', 'g8-irrational'],
    summary: 'Circumference $C = \\pi d$ and area $A = \\pi r^2$; π is the constant ratio of circumference to diameter.',
    bigIdea: 'Every circle’s circumference is **π ≈ 3.14 times** its diameter. Unroll a circle and it measures π diameters!',
    hook: '🍕 Why do bike wheels, pizzas and planets all share the same mysterious number, 3.14159…?',
    lenses: [
      hands('Unroll the Circle', 'Roll the circle along the line. One full turn covers a little more than **3** diameters: exactly π.', 0),
      proof('Area by Rearranging', 'Cut a circle into thin wedges and arrange them alternately: they form a near-parallelogram with base $\\pi r$ (half the circumference) and height $r$. Area $= \\pi r \\cdot r = \\pi r^2$.'),
      model('Bike Wheel', 'A wheel with diameter 26 in travels $26\\pi \\approx 81.7$ in per turn. How many turns to go a mile?'),
      symbol('Formulas', '$C = \\pi d = 2\\pi r \\qquad A = \\pi r^2 \\qquad \\pi = \\dfrac{C}{d} \\approx 3.14159$'),
    ],
    realWorld: ['Bike wheel distances', 'Pizza sizes: a 16-inch has 4× the area of an 8-inch', 'Round garden beds and pools'],
    explore: [W('circle', { mode: 'pi' }), W('area', { mode: 'circle' }, '🍕 Area Proof')],
    vocab: ['radius', 'diameter', 'circumference', 'π (pi)'],
    gen: (r, L) => {
      const rad = r.int(2, 12);
      if (L === 1) return num(`Circumference of a circle with diameter ${2 * rad} cm? (use 3.14)`, round(3.14 * 2 * rad, 2), { unit: 'cm', tol: 0.6 });
      if (L === 2) return num(`Area of a circle with radius ${rad} m? (use 3.14)`, round(3.14 * rad * rad, 2), { unit: 'm²', tol: 1 });
      const small = r.pick([6, 8, 10]);
      const k = r.pick([2, 3]);
      if (r.chance(0.5)) return mc(`A ${small * k}-inch pizza vs a ${small}-inch pizza: how many times more area?`, k * k, [k, 2 * k, k * k + 1], { explain: `Diameter ×${k}, so area ×${k}² = ${k * k}.` });
      const C = r.pick([31.4, 62.8, 94.2, 125.6]);
      return num(`A circle has circumference ${C} cm. What is its radius? (use 3.14)`, round(C / 6.28, 1), { unit: 'cm', tol: 0.06 });
    },
  }),

  def({
    id: 'g7-angles',
    title: 'Angle Relationships',
    grade: 7,
    domain: 'geo',
    std: ['7.G.B.5'],
    prereqs: ['g4-angles', 'g7-equations'],
    summary: 'Use complementary, supplementary, vertical and adjacent angles to write and solve equations.',
    bigIdea: 'Angles on a straight line add to 180°; vertical angles are **equal**. Facts become equations.',
    hook: '✂️ Open a pair of scissors. The blades make four angles. Change one, and the others change in a predictable way. Why?',
    lenses: [
      hands('Angle Pairs', 'Rotate the crossing lines. Opposite (vertical) angles stay equal; neighbors always add to 180°.', 0),
      proof('Why Vertical Angles Are Equal', '$\\angle 1 + \\angle 2 = 180°$ and $\\angle 2 + \\angle 3 = 180°$. Subtract: $\\angle 1 = \\angle 3$.'),
      model('Write the Equation', 'Two supplementary angles are $x$ and $2x + 30$: $x + 2x + 30 = 180$, so $x = 50°$.'),
      symbol('Vocabulary', '**Complementary**: sum 90°. **Supplementary**: sum 180°. **Vertical**: opposite, equal. **Adjacent**: share a side.'),
    ],
    realWorld: ['Scissors and hinges', 'Road intersections', 'Roof trusses and ramps'],
    explore: [W('angle', { mode: 'pairs' })],
    gen: (r, L) => {
      const a = r.int(10, 80);
      if (L === 1) return r.chance(0.5) ? num(`The complement of ${a}° is?`, 90 - a, { unit: '°' }) : num(`The supplement of ${a}° is?`, 180 - a, { unit: '°' });
      if (L === 2) return num(`Two lines cross. One angle is ${a + 40}°. What is its **vertical** angle?`, a + 40, { unit: '°' });
      const k = r.int(2, 4);
      const c = r.int(5, 30);
      const x = (180 - c) / (k + 1);
      if (!Number.isInteger(x)) return num(`Angles $x$ and $${k}x$ are supplementary. Find $x$. (decimal ok)`, 180 / (k + 1), { unit: '°', tol: 0.05 });
      return num(`Supplementary angles measure $x$ and $${k}x + ${c}$. Find $x$.`, x, { unit: '°' });
    },
  }),

  def({
    id: 'g7-volume',
    title: 'Surface Area & Volume of Prisms',
    grade: 7,
    domain: 'meas',
    std: ['7.G.B.6'],
    prereqs: ['g5-volume', 'g6-nets'],
    related: ['g8-volume'],
    summary: 'Solve real problems with area, surface area and volume of prisms made of triangles, rectangles and polygons.',
    bigIdea: 'Any prism: $V = Bh$ where $B$ is the **base area**: a stack of identical slices.',
    hook: '⛺ A tent is a triangular prism. How much air is inside, and how much fabric covers it?',
    lenses: [
      hands('Stack the Slices', 'In 3D, a triangular base slides upward, sweeping out the prism. Volume = base area × height.', 0),
      model('The Tent', 'Triangle base: $\\tfrac12 \\times 2 \\times 1.5 = 1.5$ m². Length 3 m: volume $= 1.5 \\times 3 = 4.5$ m³ of air.'),
      visual('Surface Area From the Net', 'Unfold the tent: 2 triangles + 3 rectangles. Add their areas for the fabric.'),
      symbol('Formulas', 'Prism volume: $V = Bh$. Surface area: $SA = 2B + (\\text{perimeter of base}) \\times h$.'),
    ],
    realWorld: ['Tents and roofs', 'Swimming pool volume', 'Packaging design'],
    explore: [W('solids', { mode: 'explore', shapes: ['triprism', 'prism'] }), W('solids', { mode: 'net', shape: 'triprism' }, '📦 Net')],
    gen: (r, L) => {
      const b = r.int(2, 10);
      const h = r.int(2, 8);
      const len = r.int(3, 12);
      if (L === 1) return num(`A prism has base area ${b * h} cm² and height ${len} cm. Volume?`, b * h * len, { unit: 'cm³' });
      if (L === 2) return num(`A triangular prism: triangle base ${b} m, triangle height ${h} m, prism length ${len} m. Volume?`, (b * h * len) / 2, { unit: 'm³' });
      return num(`A box ${b} × ${h} × ${len} has its top removed. Surface area of the open box?`, b * h + 2 * (b * len + h * len));
    },
  }),

  def({
    id: 'g7-sampling',
    title: 'Random Sampling',
    grade: 7,
    domain: 'data',
    std: ['7.SP.A.1', '7.SP.A.2'],
    prereqs: ['g6-center'],
    related: ['a2-inference'],
    summary: 'A random sample can represent a population; multiple samples show how much estimates vary.',
    bigIdea: 'A **random** sample gives every member an equal chance, so it tends to look like the whole population.',
    hook: '🍲 A chef tastes one spoonful to judge the whole pot of soup. When does that work, and when could it fool her?',
    lenses: [
      model('The Soup Spoon', 'If the soup is **stirred** (random mixing), one spoonful represents the pot. If not, she might taste only the salty top layer: a **biased** sample.'),
      hands('Draw Samples', 'Take repeated random samples from a population. Watch the sample means cluster around the true mean.', 0),
      visual('Biased vs. Random', 'Surveying only basketball players about height is biased. Picking names from a hat is random.'),
      symbol('Inference', 'If 18 of 60 sampled students prefer pizza (30%), estimate 30% of all 900 students: about 270.'),
    ],
    realWorld: ['Election polls', 'Quality checks in factories', 'Wildlife population estimates'],
    explore: [W('stats', { mode: 'sample' })],
    gen: (r, L) => {
      if (L === 1) {
        const good = 'Draw 50 names at random from a list of all students';
        return mc('Which sample best represents all students at a school?', good, ['Ask the first 50 students in the cafeteria line', 'Ask 50 students in the chess club', 'Ask your 50 friends'], { explain: 'Random selection avoids bias.' });
      }
      const s = r.pick([40, 50, 60, 80, 100]);
      const p = r.pick([10, 20, 25, 30, 40]);
      const pop = r.pick([500, 800, 1000, 1200, 2000]);
      return num(`In a random sample of ${s} students, ${(s * p) / 100} like jazz. Estimate how many of ${pop} students like jazz.`, (pop * p) / 100);
    },
  }),

  def({
    id: 'g7-compare',
    title: 'Comparing Populations',
    grade: 7,
    domain: 'data',
    std: ['7.SP.B.3', '7.SP.B.4'],
    prereqs: ['g6-spread', 'g7-sampling'],
    summary: 'Compare two distributions by their centers and spreads; measure overlap in units of variability.',
    bigIdea: 'A difference in centers matters more when the **spreads are small**. Compare the gap to the variability.',
    hook: '🏀 Are basketball players really taller than soccer players? Their height ranges overlap… so how sure can we be?',
    lenses: [
      hands('Two Dot Plots', 'Compare the two distributions. Slide one group up and watch the overlap shrink.', 0),
      model('Gap vs. Spread', 'If means differ by 10 cm and each MAD is 5 cm, the gap is 2 MADs: a meaningful difference.'),
      visual('Side-by-Side Box Plots', 'Stack box plots on one scale. Little overlap → a clear difference between groups.'),
      symbol('Measure', '$\\dfrac{\\text{difference in means}}{\\text{MAD}}$ tells how many "typical spreads" apart the groups are.'),
    ],
    realWorld: ['Comparing test scores of two classes', 'Medicine vs placebo results', 'Prices in two stores'],
    explore: [W('stats', { mode: 'compare' })],
    gen: (r, L) => {
      const m1 = r.int(40, 70);
      const gap = r.int(2, 30);
      const mad = r.int(2, 10);
      if (L <= 2) return num(`Group A mean ${m1}, group B mean ${m1 + gap}. Both have MAD ${mad}. The gap is how many MADs? (decimal ok)`, gap / mad, { tol: 0.06 });
      return mc(`Means differ by ${gap}; each MAD is ${mad}. Is the difference large compared to the variability?`, gap / mad >= 2 ? 'Yes, more than 2 MADs apart' : 'No, the groups overlap a lot', [gap / mad >= 2 ? 'No, the groups overlap a lot' : 'Yes, more than 2 MADs apart'], { keep: true });
    },
  }),

  def({
    id: 'g7-probability',
    title: 'Probability',
    grade: 7,
    domain: 'data',
    std: ['7.SP.C.5', '7.SP.C.6', '7.SP.C.7'],
    prereqs: ['g6-ratios'],
    related: ['g5-fracmult'],
    summary: 'Probability is a number from 0 to 1 measuring chance; compare theoretical and experimental probability.',
    bigIdea: 'Probability = favorable outcomes ÷ possible outcomes (when equally likely). In the long run, experiments **approach** theory.',
    hook: '🎲 Is rolling a 6 really "1 in 6"? Roll a die 6 times and you might get zero sixes! Let’s roll thousands of times and see.',
    lenses: [
      hands('Chance Simulator', 'Roll a virtual die 10, 100, then 10,000 times. Watch each bar settle toward $\\tfrac16$.', 0),
      visual('The Probability Line', '0 = impossible, 0.5 = even chance, 1 = certain. "Likely" lives above 0.5.'),
      model('Experiment vs. Theory', 'In 60 rolls you got 13 sixes: experimental $P = \\tfrac{13}{60} \\approx 0.22$. Theory says $\\tfrac16 \\approx 0.17$. More trials → closer agreement.'),
      symbol('Definition', '$P(E) = \\dfrac{\\text{number of favorable outcomes}}{\\text{number of equally likely outcomes}}$, and $P(\\text{not } E) = 1 - P(E)$.'),
    ],
    realWorld: ['Weather forecasts: 70% chance of rain', 'Board and card games', 'Insurance and risk'],
    explore: [W('prob', { mode: 'dice' }), W('prob', { mode: 'spinner' }, '🎡 Spinner')],
    vocab: ['probability', 'outcome', 'event', 'experimental', 'theoretical'],
    gen: (r, L) => {
      if (L === 1) {
        const red = r.int(1, 8);
        const blue = r.int(1, 8);
        const f = new Frac(red, red + blue);
        return mc(`A bag has ${red} red and ${blue} blue marbles. $P(\\text{red})$ = ?`, `$${f.tex()}$`, [`$\\frac{${blue}}{${red + blue}}$`, `$\\frac{${red}}{${blue}}$`, `$\\frac{1}{${red + blue}}$`].filter((x) => x !== `$${f.tex()}$`));
      }
      if (L === 2) {
        const k = r.int(1, 5);
        return mc(`A fair die is rolled. What is P(a number greater than ${k})?`, `$${new Frac(6 - k, 6).tex()}$`, [`$${new Frac(k, 6).tex()}$`, `$\\frac{1}{6}$`, `$${new Frac(6 - k + 1, 6).tex()}$`].filter((x) => x !== `$${new Frac(6 - k, 6).tex()}$`));
      }
      const p = r.pick([0.1, 0.2, 0.25, 0.4, 0.5]);
      const n = r.pick([100, 200, 400, 1000]);
      return num(`An event has probability ${p}. About how many times should it happen in ${n} trials?`, p * n);
    },
  }),

  def({
    id: 'g7-compound',
    title: 'Compound Events',
    grade: 7,
    domain: 'data',
    std: ['7.SP.C.8'],
    prereqs: ['g7-probability', 'g5-fracmult'],
    related: ['ge-counting'],
    summary: 'Find probabilities of combined events using lists, tables, tree diagrams and simulations.',
    bigIdea: 'For independent events, **multiply**: $P(\\text{heads and 6}) = \\tfrac12 \\times \\tfrac16 = \\tfrac{1}{12}$.',
    hook: '🍔 A meal deal lets you pick a burger (3 kinds) and a drink (4 kinds). How many meals are possible? What’s the chance a random meal has your favorites?',
    lenses: [
      hands('Two Dice Simulator', 'Roll two dice many times. Why is a sum of 7 the most common? Count the ways!', 0),
      visual('Tree Diagrams', 'Branch for the coin (H/T), then for the die (1–6): 12 equally likely paths. Each path has probability $\\tfrac{1}{12}$.'),
      model('Sample Space Table', 'A 6×6 table of two dice has 36 cells. Six of them sum to 7: $P = \\tfrac{6}{36} = \\tfrac16$.'),
      symbol('Rules', 'Number of outcomes = product of choices. Independent events: $P(A \\text{ and } B) = P(A) \\cdot P(B)$.'),
    ],
    realWorld: ['Meal combos and outfits', 'Board games with two dice', 'Genetics: inherited traits'],
    explore: [W('prob', { mode: 'twodice' }), W('prob', { mode: 'tree' }, '🌳 Tree')],
    gen: (r, L) => {
      if (L === 1) {
        const a = r.int(2, 6);
        const b = r.int(2, 6);
        return num(`${a} shirts and ${b} pants. How many outfits?`, a * b);
      }
      if (L === 2) {
        const s = r.int(2, 12);
        const ways = 6 - Math.abs(7 - s);
        return mc(`Two dice are rolled. What is P(sum = ${s})?`, `$${new Frac(ways, 36).tex()}$`, [`$\\frac{1}{11}$`, `$\\frac{1}{36}$`, `$${new Frac(ways + 1, 36).tex()}$`].filter((x) => x !== `$${new Frac(ways, 36).tex()}$`));
      }
      return mc('A coin is flipped and a die is rolled. P(heads and an even number)?', '$\\frac{1}{4}$', ['$\\frac{1}{2}$', '$\\frac{1}{12}$', '$\\frac{1}{3}$']);
    },
  }),
];

export default concepts;
