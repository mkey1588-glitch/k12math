/** Grade 6 — Ratio Ridge. Stage 3 (Strategist): model → pattern → symbol. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, near, others } from '../../challenges/problem';
import { Frac, fmt, round, gcd, lcm, expr } from '../../core/frac';
import type { Concept } from '../types';

const concepts: Concept[] = [
  def({
    id: 'g6-ratios',
    title: 'Ratios',
    grade: 6,
    domain: 'frac',
    std: ['6.RP.A.1', '6.RP.A.3a'],
    prereqs: ['g4-multcompare', 'g4-fraceq'],
    related: ['g7-probability'],
    summary: 'A ratio compares two quantities: 3 cups of flour for every 2 cups of sugar is 3 : 2.',
    bigIdea: 'Equivalent ratios **scale together**: 3 : 2 = 6 : 4 = 9 : 6. Both parts multiply by the same number.',
    hook: '🍹 The perfect lemonade uses 2 cups of lemon juice for every 5 cups of water. You need a giant batch for the school fair. How do you keep it tasting exactly right?',
    lenses: [
      model('Recipes Scale', 'Double the recipe: 4 lemon : 10 water. Triple: 6 : 15. The taste stays the same because the **ratio** stays the same. Change only one part and it tastes off!'),
      hands('Ratio Mixer', 'Mix lemon and water in the ratio mixer. Watch the color: equivalent ratios make exactly the same shade.', 0),
      visual('Ratio Tables & Tape', 'A ratio table lists equivalent pairs. A tape diagram shows 2 lemon boxes and 5 water boxes, each box the same size.', 1),
      symbol('Notation', 'Ratio of $a$ to $b$: $a : b$, "$a$ to $b$", or $\\tfrac{a}{b}$. Equivalent: $a : b = ka : kb$.'),
    ],
    realWorld: ['Paint and juice mixing', 'Gear ratios on bikes 🚲', 'Student-to-teacher ratios'],
    explore: [W('ratio', { mode: 'mix', a: 2, b: 5 }), W('ratio', { mode: 'table', a: 2, b: 5 }, '📋 Ratio Table')],
    vocab: ['ratio', 'equivalent ratios', 'ratio table', 'tape diagram'],
    gen: (r, L) => {
      const a = r.int(1, 7);
      let b = r.int(2, 9);
      if (b === a) b = a + 1;
      const k = r.int(2, 6);
      if (L === 1) return mc(`A class has ${a} boys for every ${b} girls. Which ratio is equivalent?`, `${a * k} : ${b * k}`, [`${a + k} : ${b + k}`, `${b * k} : ${a * k}`, `${a * k} : ${b + k}`]);
      if (L === 2) return num(`Paint: ${a} parts blue to ${b} parts white. For ${b * k} parts white, how many parts blue?`, a * k);
      const tot = (a + b) * k;
      return num(`Trail mix is nuts : raisins = ${a} : ${b}. A bag has ${tot} cups total. How many cups are nuts?`, a * k, { hint: `${a} + ${b} = ${a + b} parts. How big is one part?`, explain: `One part = ${tot} ÷ ${a + b} = ${k}; nuts = ${a} × ${k} = **${a * k}**.` });
    },
  }),

  def({
    id: 'g6-rates',
    title: 'Unit Rates',
    grade: 6,
    domain: 'frac',
    std: ['6.RP.A.2', '6.RP.A.3b', '6.RP.A.3d'],
    prereqs: ['g6-ratios', 'g5-decops'],
    related: ['g8-slope'],
    summary: 'A unit rate tells how much for **one**: 60 miles in 2 hours is 30 miles per hour.',
    bigIdea: 'Divide to find the amount **per 1 unit**. Unit rates make comparisons fair.',
    hook: '🛒 Brand A: 12 granola bars for \\$9. Brand B: 8 bars for \\$7. Which is the better deal? Your wallet wants to know!',
    lenses: [
      model('Best Buy', 'A: $9 \\div 12 = \\$0.75$ per bar. B: $7 \\div 8 \\approx \\$0.88$ per bar. **A** is cheaper per bar, the unit rate settles it.'),
      visual('Double Number Line', 'Line up dollars on top and bars below. Find the mark for **1 bar**: that is the unit rate.', 0),
      story('Speed', 'A cheetah runs 120 m in 4 s: $120 \\div 4 = 30$ m/s. A car going 60 mph travels 1 mile every minute.'),
      symbol('Unit Rate', 'For ratio $a : b$ with $b \\ne 0$, the unit rate is $\\dfrac{a}{b}$ per 1. Use it to convert units: $\\tfrac{12 \\text{ in}}{1 \\text{ ft}}$.'),
    ],
    realWorld: ['Price per ounce at the grocery store', 'Speed in miles per hour', 'Typing words per minute'],
    explore: [W('ratio', { mode: 'doubleline', a: 9, b: 12 })],
    gen: (r, L) => {
      const u = r.int(2, 12);
      const n = r.int(3, 12);
      if (L === 1) return num(`A car drives ${u * n} miles in ${n} hours. How many miles per hour?`, u, { unit: 'mph' });
      if (L === 2) {
        const p = r.int(2, 9);
        return num(`${n} notebooks cost \\$${p * n}. How much do ${n + 3} notebooks cost?`, p * (n + 3), { unit: 'dollars', explain: `Unit price \\$${p}; ${n + 3} × ${p} = **${p * (n + 3)}**.` });
      }
      const a1 = r.int(8, 16);
      const p1 = round(a1 * r.float(0.5, 1.2), 2);
      const a2 = r.int(5, 12);
      const p2 = round(a2 * r.float(0.5, 1.2), 2);
      const u1 = p1 / a1;
      const u2 = p2 / a2;
      if (Math.abs(u1 - u2) < 0.005) return num(`${a1} pens cost \\$${p1.toFixed(2)}. What is the price per pen? (to the nearest cent)`, round(u1, 2), { tol: 0.006 });
      return mc(`Which is the better deal: ${a1} pens for \\$${p1.toFixed(2)} or ${a2} pens for \\$${p2.toFixed(2)}?`, u1 < u2 ? `${a1} for \\$${p1.toFixed(2)}` : `${a2} for \\$${p2.toFixed(2)}`, [u1 < u2 ? `${a2} for \\$${p2.toFixed(2)}` : `${a1} for \\$${p1.toFixed(2)}`, 'They are the same'], { keep: true, explain: `Unit prices: \\$${u1.toFixed(3)} vs \\$${u2.toFixed(3)} per pen.` });
    },
  }),

  def({
    id: 'g6-percent',
    title: 'Percents',
    grade: 6,
    domain: 'frac',
    std: ['6.RP.A.3c'],
    prereqs: ['g6-rates', 'g5-decimals'],
    related: ['g4-decimals'],
    summary: 'A percent is a rate per 100: 35% means 35 out of every 100.',
    bigIdea: 'Percent means **"per hundred"**. Find a percent of a number, the whole from a part, or the percent itself.',
    hook: '📱 Your phone battery says 40%. If a full charge lasts 20 hours, how long do you have left?',
    lenses: [
      hands('Hundredths Grid', 'Shade 40 of 100 squares: that’s 40%. Notice 40% = $\\tfrac{40}{100} = 0.4 = \\tfrac{2}{5}$.', 0),
      model('Battery Life', '40% of 20 hours: $0.4 \\times 20 = 8$ hours left. Percents turn into decimals for easy multiplying.'),
      visual('Percent Bar', 'Draw a bar labeled 0% to 100% above and 0 to 20 hours below. 10% is 2 hours, so 40% is **8 hours**.', 1),
      symbol('Three Problems, One Equation', '$\\text{part} = \\text{percent} \\times \\text{whole}$\n\n- 30% of 60 is 18\n- 18 is what % of 60? → 30%\n- 18 is 30% of what? → 60'),
    ],
    realWorld: ['Battery levels and progress bars', 'Test scores', 'Sale signs: 25% off'],
    explore: [W('decimal', { mode: 'percent', value: 0.4 }), W('ratio', { mode: 'percent', p: 40 }, '📊 Percent Bar')],
    gen: (r, L) => {
      const p = r.pick([5, 10, 20, 25, 30, 40, 50, 60, 75, 80]);
      const w = r.pick([20, 40, 60, 80, 120, 200, 300, 400]);
      const part = (p * w) / 100;
      if (L === 1) return num(`What is ${p}% of ${w}?`, part);
      if (L === 2) return num(`${part} is what percent of ${w}?`, p, { unit: '%' });
      return num(`${part} is ${p}% of what number?`, w, { explain: `${part} ÷ ${p / 100} = **${w}**` });
    },
  }),

  def({
    id: 'g6-fracdiv',
    title: 'Dividing Fractions',
    grade: 6,
    domain: 'frac',
    std: ['6.NS.A.1'],
    prereqs: ['g5-fracdiv'],
    summary: 'Divide fractions by fractions and explain why "multiply by the reciprocal" works.',
    bigIdea: '$\\tfrac{3}{4} \\div \\tfrac{1}{8}$ asks **how many $\\tfrac18$s fit in $\\tfrac34$**: 6. That’s why $\\div \\tfrac{a}{b} = \\times \\tfrac{b}{a}$.',
    hook: '🍰 You have $\\tfrac{3}{4}$ of a cake. Each serving is $\\tfrac{1}{8}$ of a cake. How many servings can you cut?',
    lenses: [
      hands('How Many Fit?', 'In the fraction lab, tile $\\tfrac18$ pieces into $\\tfrac34$. They fit **6** times.', 0),
      visual('Common Denominators', '$\\tfrac34 \\div \\tfrac18 = \\tfrac68 \\div \\tfrac18 = 6 \\div 1 = 6$. Same-size pieces make division easy to see.'),
      proof('Why Flip and Multiply?', 'Dividing by $\\tfrac{a}{b}$ asks: what times $\\tfrac{a}{b}$ gives the dividend? Since $\\tfrac{a}{b} \\times \\tfrac{b}{a} = 1$, multiplying by $\\tfrac{b}{a}$ undoes it: $x \\div \\tfrac{a}{b} = x \\times \\tfrac{b}{a}$.'),
      symbol('The Rule', '$\\dfrac{p}{q} \\div \\dfrac{a}{b} = \\dfrac{p}{q} \\times \\dfrac{b}{a}$'),
    ],
    realWorld: ['Servings from a container', 'How many 3/4-yard pieces from fabric', 'Scaling recipes'],
    explore: [W('fraction', { mode: 'divide', n: 3, d: 4, n2: 1, d2: 8 })],
    gen: (r, L) => {
      const a = r.int(1, 5);
      const b = r.int(a + 1, 8);
      const c = r.int(1, 5);
      const d = r.int(c + 1, 9);
      const q = new Frac(a, b).div(new Frac(c, d));
      if (L === 1) {
        const k = r.int(2, 6);
        return num(`How many $\\tfrac{1}{${b * k}}$s are in $\\tfrac{${a}}{${b}}$?`, a * k);
      }
      if (L === 2) return mc(`$\\dfrac{${a}}{${b}} \\div \\dfrac{${c}}{${d}} = \\,?$`, `$${q.tex()}$`, [`$${new Frac(a * c, b * d).tex()}$`, `$${new Frac(b * c, a * d).tex()}$`, `$${q.add(1).tex()}$`].filter((x) => x !== `$${q.tex()}$`));
      return num(`A bag holds $${a}\\tfrac12$ cups of rice. Each serving is $\\tfrac{${c}}{${d}}$ cup. How many servings? (fraction or decimal)`, (a + 0.5) / (c / d), { tol: 0.02, explain: `$${a}\\tfrac12 \\div \\tfrac{${c}}{${d}} = \\tfrac{${2 * a + 1}}{2} \\times \\tfrac{${d}}{${c}} = ${new Frac((2 * a + 1) * d, 2 * c).tex()}$` });
    },
  }),

  def({
    id: 'g6-gcf',
    title: 'GCF & LCM',
    grade: 6,
    domain: 'ops',
    std: ['6.NS.B.4'],
    prereqs: ['g4-factors'],
    related: ['a1-factoring'],
    summary: 'Find the greatest common factor and least common multiple; use the distributive property to factor out a GCF.',
    bigIdea: 'GCF: the **biggest equal groups** two numbers share. LCM: the **first time two cycles line up**.',
    hook: '🌭 Hot dogs come in packs of 8, buns in packs of 10. What’s the fewest of each you can buy to have no leftovers?',
    lenses: [
      model('Hot Dog Puzzle', 'Multiples of 8: 8, 16, 24, 32, **40**. Multiples of 10: 10, 20, 30, **40**. The LCM is 40: buy 5 packs of hot dogs and 4 packs of buns.'),
      visual('Prime Factor Venn', 'Put prime factors of 24 (2·2·2·3) and 36 (2·2·3·3) in a Venn diagram. Shared middle: $2 \\cdot 2 \\cdot 3 = 12$ = GCF.', 0),
      story('Party Bags', '24 cookies and 36 candies into identical bags with nothing left over: the most bags is GCF(24, 36) = **12**, each with 2 cookies and 3 candies.'),
      symbol('Factoring With GCF', '$24 + 36 = 12(2 + 3)$. This distributive "factoring out" returns in algebra as $12x + 18 = 6(2x + 3)$.'),
    ],
    realWorld: ['Matching packs at a barbecue', 'Dividing items into identical gift bags', 'When two buses arrive together again'],
    explore: [W('venn', { mode: 'sets', a: 24, b: 36 })],
    gen: (r, L) => {
      const g = r.int(2, 9);
      const a = g * r.int(2, 7);
      let b = g * r.int(2, 7);
      if (a === b) b += g;
      if (L === 1) return num(`What is the GCF of ${a} and ${b}?`, gcd(a, b));
      if (L === 2) {
        const x = r.int(3, 12);
        const y = r.int(3, 12) === x ? x + 1 : r.int(3, 12);
        return num(`What is the LCM of ${x} and ${y}?`, lcm(x, y));
      }
      const G = gcd(a, b);
      return mc(`Factor out the GCF: $${a} + ${b}$`, `$${G}(${a / G} + ${b / G})$`, [`$${G}(${a} + ${b})$`, `$2(${a / 2} + ${b / 2})$`, `$${a}(1 + ${b})$`].filter((s) => s !== `$${G}(${a / G} + ${b / G})$`));
    },
  }),

  def({
    id: 'g6-integers',
    title: 'Negative Numbers',
    grade: 6,
    domain: 'number',
    std: ['6.NS.C.5', '6.NS.C.6a', '6.NS.C.7'],
    prereqs: ['g3-fracline', 'g2-numberline'],
    related: ['g7-addint'],
    summary: 'Numbers less than zero describe opposite directions: below sea level, debts, cold temperatures.',
    bigIdea: 'Every number has an **opposite** the same distance from 0 on the other side. $-5$ is the opposite of $5$.',
    hook: '🥶 It’s −8 °C at the North Pole and +25 °C at the beach. How far apart are those temperatures? Welcome to the land below zero!',
    lenses: [
      model('Thermometer', 'A thermometer is a vertical number line: above 0 is positive, below 0 is negative. −8 °C is 8 degrees colder than freezing.'),
      hands('Extend the Number Line', 'Drag the dot left past zero. Numbers keep going: −1, −2, −3… mirror images of the positives.', 0),
      story('Sea Level', 'A diver at −30 m is 30 m below sea level; a bird at +30 m is 30 m above. Same distance, opposite directions.'),
      symbol('Order & Opposites', 'Farther left = smaller: $-8 < -3 < 0 < 2$. The opposite of $a$ is $-a$, and $-(-a) = a$.'),
    ],
    realWorld: ['Winter temperatures', 'Bank account overdrafts', 'Floors below ground in elevators'],
    explore: [W('numberline', { mode: 'integer', min: -10, max: 10, a: -3, b: 5 }), W('counters', { mode: 'thermo' }, '🌡️ Thermometer')],
    gen: (r, L) => {
      const a = r.int(-15, 15) || -4;
      if (L === 1) return place(`Place **${a}** on the number line.`, a, -15, 15, { step: 1, labelEvery: 5, tol: 0.6 });
      if (L === 2) {
        const b = r.int(-15, 15);
        if (a === b) return mc(`What is the opposite of ${a}?`, -a, [a, Math.abs(a) + 1, -a + 1]);
        return mc(`Which is **less**: ${a} or ${b}?`, Math.min(a, b), [Math.max(a, b)], { explain: 'The number farther left is smaller.' });
      }
      const t1 = r.int(-20, -1);
      const t2 = r.int(1, 30);
      return num(`It is ${t1} °C at night and ${t2} °C at noon. How many degrees warmer is noon?`, t2 - t1, { unit: '°C', explain: `From ${t1} up to 0 is ${-t1}, then up to ${t2}: **${t2 - t1}**.` });
    },
  }),

  def({
    id: 'g6-absval',
    title: 'Absolute Value',
    grade: 6,
    domain: 'number',
    std: ['6.NS.C.7c', '6.NS.C.7d'],
    prereqs: ['g6-integers'],
    related: ['a1-piecewise'],
    summary: 'Absolute value is a number’s distance from 0, always non-negative.',
    bigIdea: '$|x|$ is **distance**, and distance is never negative: $|-7| = |7| = 7$.',
    hook: '🏦 You owe \\$30 and your friend owes \\$12. Who has the bigger debt? Absolute value measures the size, ignoring direction.',
    lenses: [
      hands('Distance From Zero', 'Drag the point on the number line. A gold bar shows its distance from 0. Its mirror twin is the same distance away.', 0),
      model('Debt Size', 'A balance of −30 is a **larger debt** than −12 even though −30 < −12, because $|-30| = 30 > 12$.'),
      visual('Elevation', 'Death Valley (−86 m) is farther from sea level than a 50 m hill: $|-86| > |50|$.'),
      symbol('Definition', '$|x| = x$ if $x \\ge 0$, and $|x| = -x$ if $x < 0$. So $|-3| = 3$.'),
    ],
    realWorld: ['Size of a debt', 'Error in a measurement', 'Distance between floors'],
    explore: [W('numberline', { mode: 'absolute', min: -10, max: 10, a: -6 })],
    gen: (r, L) => {
      const a = r.int(-25, 25) || 7;
      if (L === 1) return num(`$|${a}| = \\,?$`, Math.abs(a));
      if (L === 2) {
        const b = r.int(-25, 25);
        return num(`$|${a}| + |${b}| = \\,?$`, Math.abs(a) + Math.abs(b));
      }
      const vals = r.sample([-12, -7, -3, 2, 5, 9, -20, 15], 4);
      const big = vals.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m));
      return mc('Which number has the **greatest** absolute value?', big, vals.filter((v) => v !== big));
    },
  }),

  def({
    id: 'g6-coord4',
    title: 'The Four-Quadrant Plane',
    grade: 6,
    domain: 'geo',
    std: ['6.NS.C.6b', '6.NS.C.6c', '6.NS.C.8', '6.G.A.3'],
    prereqs: ['g5-coord', 'g6-integers'],
    related: ['g8-transform'],
    summary: 'Extend the coordinate plane to negative numbers; reflect points and find distances along grid lines.',
    bigIdea: 'Signs tell **direction**: $(-3, 2)$ is 3 left and 2 up. Flipping a sign reflects across an axis.',
    hook: '🗺️ Your treasure map now extends west and south of the starting tree. How do you describe a spot that’s 3 west and 4 south?',
    lenses: [
      hands('Plot in All Four Quadrants', 'Click to plant points anywhere. The signs of the coordinates tell which quadrant you are in.', 0),
      pattern('Reflections by Sign', '$(4, 3) \\to (4, -3)$: reflect over the $x$-axis. $(4, 3) \\to (-4, 3)$: reflect over the $y$-axis. Changing the sign flips the side.'),
      model('Distance on Grid Lines', 'From $(-3, 2)$ to $(5, 2)$: same $y$, so distance $= |5 - (-3)| = 8$. Absolute value measures the gap.'),
      symbol('Quadrants', 'I $(+,+)$, II $(-,+)$, III $(-,-)$, IV $(+,-)$, counted counterclockwise from the top right.'),
    ],
    realWorld: ['GPS latitude and longitude', 'Video game maps', 'Floor plans with an origin'],
    explore: [W('coord', { mode: 'quadrants' })],
    gen: (r, L) => {
      const x = r.nz(-9, 9);
      const y = r.nz(-9, 9);
      const q = x > 0 && y > 0 ? 'I' : x < 0 && y > 0 ? 'II' : x < 0 ? 'III' : 'IV';
      if (L === 1) return mc(`Which quadrant contains $(${x}, ${y})$?`, q, ['I', 'II', 'III', 'IV'].filter((z) => z !== q), { keep: true });
      if (L === 2) return mc(`Reflect $(${x}, ${y})$ over the **x-axis**.`, `(${x}, ${-y})`, [`(${-x}, ${y})`, `(${-x}, ${-y})`, `(${y}, ${x})`]);
      const x2 = r.nz(-9, 9);
      return num(`Distance from $(${x}, ${y})$ to $(${x2 === x ? x + 3 : x2}, ${y})$?`, Math.abs((x2 === x ? x + 3 : x2) - x), { unit: 'units' });
    },
  }),

  def({
    id: 'g6-exponents',
    title: 'Exponents',
    grade: 6,
    domain: 'alg',
    std: ['6.EE.A.1'],
    prereqs: ['g3-facts', 'g5-powers10'],
    related: ['a1-exponential'],
    summary: 'An exponent counts repeated multiplication: $2^5 = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$.',
    bigIdea: 'Exponents grow **astonishingly fast**: $2^{10}$ is over a thousand, $2^{20}$ over a million.',
    hook: '📨 You send a funny video to 2 friends, and each forwards it to 2 more, and so on. After 10 rounds, how many people got it?',
    lenses: [
      model('Viral Video', 'Round 1: 2 people. Round 2: $2 \\times 2 = 4$. Round 10: $2^{10} = 1{,}024$ people! Exponents model doubling.'),
      visual('Squares and Cubes', '$3^2$ is a 3 × 3 square of tiles (9). $3^3$ is a 3 × 3 × 3 cube of blocks (27). That is why we say "squared" and "cubed".', 0),
      pattern('Powers of 2', '1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024… each is double the last.'),
      symbol('Notation', '$b^n = \\underbrace{b \\times b \\times \\cdots \\times b}_{n \\text{ times}}$. In order of operations, exponents come **before** multiplication: $2 \\cdot 3^2 = 18$.'),
    ],
    realWorld: ['Computer memory (2¹⁰ bytes)', 'Bacteria doubling', 'Area of a square room (s²)'],
    explore: [W('solids', { mode: 'cubes', l: 3, w: 3, h: 3 }), W('sequence', { mode: 'doubling' }, '🧫 Doubling')],
    gen: (r, L) => {
      const b = r.int(2, L === 1 ? 5 : 9);
      const e = r.int(2, L === 1 ? 3 : 4);
      if (L <= 2) return num(`$${b}^{${e}} = \\,?$`, b ** e, { explain: `${Array(e).fill(b).join(' × ')} = **${b ** e}**` });
      const a = r.int(2, 5);
      return num(`$${a} + ${b}^2 \\times 2 = \\,?$`, a + b * b * 2, { explain: `Exponent first: ${b}² = ${b * b}, then × 2, then + ${a}.` });
    },
  }),

  def({
    id: 'g6-expressions',
    title: 'Variables & Expressions',
    grade: 6,
    domain: 'alg',
    std: ['6.EE.A.2'],
    prereqs: ['g5-orderops', 'g6-exponents'],
    related: ['a1-structure'],
    summary: 'Use letters for numbers; write, read and evaluate expressions like $3x + 5$.',
    bigIdea: 'A **variable** is a placeholder for a number that can change. An expression is a recipe for computing.',
    hook: '🚕 A taxi charges \\$3 to start plus \\$2 per mile. How much for 5 miles? 12 miles? Any number of miles? One expression answers them all.',
    lenses: [
      model('Taxi Fare', 'Fare $= 3 + 2m$, where $m$ is miles. For $m = 5$: $3 + 2(5) = 13$. For $m = 12$: $3 + 24 = 27$. The expression is a fare calculator!'),
      hands('Function Machine', 'Feed different values of $x$ into the machine "multiply by 2, add 3" and watch the outputs.', 0),
      visual('Parts of an Expression', 'In $3x + 5$: **terms** are $3x$ and $5$; $3$ is the **coefficient**; $5$ is the **constant**; $x$ is the variable.'),
      symbol('Words to Symbols', '"5 less than a number" → $n - 5$. "Twice the sum of $x$ and 4" → $2(x + 4)$. "The product of 7 and $y$" → $7y$.'),
    ],
    realWorld: ['Phone plan costs', 'Spreadsheet formulas', 'Game score rules'],
    explore: [W('machine', { mode: 'rule', m: 2, b: 3 })],
    vocab: ['variable', 'expression', 'term', 'coefficient', 'constant'],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const b = r.int(1, 12);
      const x = r.int(1, 10);
      if (L === 1) return num(`Evaluate $${a}x + ${b}$ when $x = ${x}$.`, a * x + b);
      if (L === 2) {
        const opts = [
          [`${b} more than ${a} times a number`, `$${a}n + ${b}$`, [`$${a}(n + ${b})$`, `$${b}n + ${a}$`, `$${a} + ${b}n$`]],
          [`${a} times the sum of a number and ${b}`, `$${a}(n + ${b})$`, [`$${a}n + ${b}$`, `$${a} + n + ${b}$`, `$${b}(n + ${a})$`]],
          [`${b} less than a number squared`, `$n^2 - ${b}$`, [`$${b} - n^2$`, `$(n - ${b})^2$`, `$2n - ${b}$`]],
        ] as [string, string, string[]][];
        const [w, c, ws] = r.pick(opts);
        return mc(`Which expression means "${w}"?`, c, ws);
      }
      const y = r.int(2, 6);
      return num(`Evaluate $x^2 - ${a}y$ when $x = ${x}$ and $y = ${y}$.`, x * x - a * y);
    },
  }),

  def({
    id: 'g6-equivexpr',
    title: 'Equivalent Expressions',
    grade: 6,
    domain: 'alg',
    std: ['6.EE.A.3', '6.EE.A.4', '7.EE.A.1'],
    prereqs: ['g6-expressions', 'g6-gcf'],
    related: ['g3-multprops', 'a1-polynomials'],
    summary: 'Use properties to rewrite expressions: expand $3(x + 2)$, combine like terms, and factor.',
    bigIdea: 'Equivalent expressions give **the same value for every** $x$. Properties are the legal moves.',
    hook: '🖼️ Three picture frames each need $x + 2$ feet of trim. Is $3(x + 2)$ the same as $3x + 6$? Let’s prove it with tiles.',
    lenses: [
      hands('Algebra Tiles', 'Model $3(x + 2)$ as 3 rows of one $x$-tile and two unit tiles. Regroup: 3 $x$-tiles and 6 units = $3x + 6$.', 0),
      visual('Area Model', 'A rectangle $3$ by $(x + 2)$ splits into $3x$ and $6$. The distributive property is area!'),
      pattern('Test Values', 'Try $x = 1$: $3(3) = 9$ and $3 + 6 = 9$ ✓. Try $x = 10$: $36 = 36$ ✓. Equivalent for every $x$, not just one.'),
      symbol('Moves', 'Distribute: $a(b + c) = ab + ac$. Combine like terms: $4x + 2x = 6x$ (but $4x + 2$ stays). Factor: $6x + 9 = 3(2x + 3)$.'),
    ],
    realWorld: ['Simplifying price formulas', 'Calculating total trim or fencing', 'Writing efficient spreadsheet formulas'],
    explore: [W('array', { mode: 'distributive', a: 3, b: 4, c: 2, algebra: true })],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const b = r.int(1, 9);
      if (L === 1) return mc(`Expand $${a}(x + ${b})$`, `$${a}x + ${a * b}$`, [`$${a}x + ${b}$`, `$x + ${a * b}$`, `$${a + b}x$`]);
      if (L === 2) {
        const c = r.int(2, 9);
        const d = r.int(1, 9);
        return mc(`Simplify $${a}x + ${b} + ${c}x + ${d}$`, `$${expr([a + c, 'x'], [b + d, ''])}$`, [`$${a + b + c + d}x$`, `$${expr([a + c, 'x'], [b * d, ''])}$`, `$${expr([a * c, 'x'], [b + d, ''])}$`]);
      }
      const g = r.int(2, 6);
      const p = r.int(2, 7);
      const q = r.int(1, 7);
      return mc(`Factor $${g * p}x + ${g * q}$ completely.`, `$${gcd(g * p, g * q)}(${(g * p) / gcd(g * p, g * q)}x + ${(g * q) / gcd(g * p, g * q)})$`.replace('(1x', '(x'), [`$${g}(${p}x + ${g * q})$`, `$${g * p}(x + ${q})$`, `$2(${(g * p) / 2}x + ${(g * q) / 2})$`].filter((s) => !s.includes('.')));
    },
  }),

  def({
    id: 'g6-equations',
    title: 'One-Step Equations',
    grade: 6,
    domain: 'alg',
    std: ['6.EE.B.5', '6.EE.B.6', '6.EE.B.7'],
    prereqs: ['g6-expressions', 'g3-unknowns'],
    related: ['g1-equal'],
    summary: 'Solve $x + p = q$ and $px = q$ by doing the same thing to both sides.',
    bigIdea: 'An equation is a **balance**. Whatever you do to one side, do to the other, and it stays balanced.',
    hook: '⚖️ A mystery bag plus 5 marbles balances 12 marbles. How many marbles are in the bag, without peeking?',
    lenses: [
      hands('Balance Scale', 'Remove 5 marbles from **both** pans. The bag alone balances 7 marbles. Solved!', 0),
      model('Keep It Balanced', 'Each move is fair: take the same amount off both sides, or split both sides into the same number of equal groups.'),
      visual('Inverse Operations', 'Addition is undone by subtraction; multiplication by division. Unwrap $x$ like opening a present.'),
      symbol('Solving', '$x + 5 = 12 \\Rightarrow x = 12 - 5 = 7$\n\n$4x = 28 \\Rightarrow x = 28 \\div 4 = 7$\n\nCheck: substitute back in.'),
    ],
    realWorld: ['Finding the price before tax', 'How many hours to earn a goal', 'Splitting a bill backwards'],
    explore: [W('balance', { mode: 'onestep', a: 5, b: 12 })],
    vocab: ['equation', 'solution', 'inverse operation'],
    gen: (r, L) => {
      const x = r.int(2, 15);
      const a = r.int(2, 12);
      if (L === 1) return num(`Solve: $x + ${a} = ${x + a}$`, x);
      if (L === 2) return num(`Solve: $${a}x = ${a * x}$`, x);
      return r.chance(0.5) ? num(`Solve: $\\dfrac{x}{${a}} = ${x}$`, a * x) : num(`Solve: $x - ${a} = ${x - a}$`, x);
    },
  }),

  def({
    id: 'g6-inequalities',
    title: 'Inequalities',
    grade: 6,
    domain: 'alg',
    std: ['6.EE.B.8'],
    prereqs: ['g6-equations', 'g6-integers'],
    summary: 'Write $x > c$ or $x \\le c$ for real-world limits and graph their infinitely many solutions.',
    bigIdea: 'An inequality has **infinitely many solutions**, shown as a ray on the number line.',
    hook: '🎢 "You must be at least 48 inches tall to ride." Which heights are allowed? Not just one number: a whole range!',
    lenses: [
      model('Ride Rules', 'Height $h \\ge 48$: 48 works (closed circle), 50 works, 61.5 works… every number from 48 up.'),
      hands('Shade the Solutions', 'Drag the circle and switch between $>$, $<$, $\\ge$, $\\le$. Open or closed circle tells whether the endpoint counts.', 0),
      visual('Open vs. Closed', '**Closed** ● includes the number ($\\ge$, $\\le$). **Open** ○ excludes it ($>$, $<$).'),
      symbol('Symbols', '$x > 3$: greater than. $x \\ge 3$: at least. $x < 3$: less than. $x \\le 3$: at most.'),
    ],
    realWorld: ['Height limits on rides', 'Speed limits', 'Age requirements'],
    explore: [W('numberline', { mode: 'inequality', min: -10, max: 10, a: 3 })],
    gen: (r, L) => {
      const c = r.int(-8, 12);
      if (L === 1) {
        const q = r.pick([
          ['at least', '\\ge'],
          ['at most', '\\le'],
          ['more than', '>'],
          ['less than', '<'],
        ]);
        return mc(`"A number $x$ is ${q[0]} ${c}" is written as…`, `$x ${q[1]} ${c}$`, ['\\ge', '\\le', '>', '<'].filter((s) => s !== q[1]).map((s) => `$x ${s} ${c}$`));
      }
      if (L === 2) {
        const test = c + r.pick([-2, -1, 0, 1, 2]);
        const ok = test > c;
        return mc(`Is $x = ${test}$ a solution of $x > ${c}$?`, ok ? 'Yes' : 'No', [ok ? 'No' : 'Yes'], { keep: true });
      }
      return place(`Show where the solutions of $x \\ge ${c}$ **begin** (the endpoint).`, c, -10, 15, { step: 1, labelEvery: 5, tol: 0.6 });
    },
  }),

  def({
    id: 'g6-depvar',
    title: 'Dependent & Independent Variables',
    grade: 6,
    domain: 'func',
    std: ['6.EE.C.9'],
    prereqs: ['g6-equations', 'g5-patterns'],
    related: ['g8-functions'],
    summary: 'One quantity depends on another: relate them with an equation, a table and a graph.',
    bigIdea: 'The **independent** variable is what you choose; the **dependent** variable responds. Table, graph and equation tell the same story.',
    hook: '🚴 You bike at 12 km per hour. The distance you travel depends on the time you ride. Can we predict any distance?',
    lenses: [
      model('Bike Ride', 'Time $t$ (hours) is independent; distance $d$ depends on it: $d = 12t$. After 2.5 hours, $d = 30$ km.'),
      hands('Machine → Table → Graph', 'Feed times into the function machine. Each input-output pair becomes a row in the table and a point on the graph.', 0),
      visual('Three Views', 'Table: $t$ | $d$ → 0|0, 1|12, 2|24. Graph: points on a straight line. Equation: $d = 12t$. All three describe the same relationship.'),
      symbol('Convention', 'Independent variable on the horizontal axis ($x$), dependent on the vertical axis ($y$).'),
    ],
    realWorld: ['Pay depends on hours worked', 'Plant height depends on days', 'Cost depends on number of items'],
    explore: [W('machine', { mode: 'rule', m: 12, b: 0 }), W('graph', { fn: 'proportional', k: 12 }, '📈 Graph')],
    gen: (r, L) => {
      const k = r.int(2, 15);
      if (L === 1) {
        const q = r.pick([
          ['Your pay depends on the hours you work. Which is the **independent** variable?', 'hours worked', ['pay', 'both', 'neither']],
          ['Plant height changes with days of sunlight. Which is the **dependent** variable?', 'plant height', ['days of sunlight', 'both', 'neither']],
          ['The cost of a pizza order depends on the number of pizzas. Which is the **dependent** variable?', 'total cost', ['number of pizzas', 'both', 'neither']],
          ['A candle gets shorter the longer it burns. Which is the **independent** variable?', 'time burning', ['candle height', 'both', 'neither']],
          ['Distance traveled depends on driving time. Which goes on the **horizontal** axis?', 'driving time', ['distance traveled', 'either one', 'neither']],
        ] as [string, string, string[]][]);
        return mc(q[0], q[1], q[2], { keep: true });
      }
      if (L === 2) return num(`Earnings $e = ${k}h$. How much for $h = 7$ hours?`, 7 * k, { unit: 'dollars' });
      const b = r.int(1, 20);
      return mc(`Table: x = 1, 2, 3 → y = ${k + b}, ${2 * k + b}, ${3 * k + b}. Which equation fits?`, `$y = ${k}x + ${b}$`, [`$y = ${k + b}x$`, `$y = x + ${k + b}$`, `$y = ${b}x + ${k}$`]);
    },
  }),

  def({
    id: 'g6-area',
    title: 'Area of Triangles & Polygons',
    grade: 6,
    domain: 'meas',
    std: ['6.G.A.1'],
    prereqs: ['g4-areaperim', 'g5-shapes'],
    related: ['ca-integral'],
    summary: 'Find areas of triangles, parallelograms, trapezoids and polygons by cutting and rearranging into rectangles.',
    bigIdea: 'Cut, slide and rearrange: a **parallelogram becomes a rectangle**, a triangle is **half a parallelogram**.',
    hook: '⛵ You’re sewing a triangular sail. How much fabric do you need? Hint: a triangle is secretly half of something easier.',
    lenses: [
      hands('Cut & Slide', 'Watch the animation: a triangle is cut off one side of the parallelogram and slides to the other side, forming a rectangle with the same base and height.', 0),
      proof('Why Half?', 'Two copies of any triangle form a parallelogram with area $bh$. So one triangle has area $\\tfrac12 bh$.'),
      model('The Sail', 'A sail with base 3 m and height 5 m: $\\tfrac12 \\times 3 \\times 5 = 7.5$ m² of fabric.'),
      symbol('Formulas', 'Parallelogram $A = bh$. Triangle $A = \\tfrac12 bh$. Trapezoid $A = \\tfrac12 (b_1 + b_2) h$. Any polygon: split into triangles and rectangles.'),
    ],
    realWorld: ['Sails and flags', 'Roof sections', 'Land plots shaped like trapezoids'],
    explore: [W('area', { mode: 'parallelogram' }), W('area', { mode: 'triangle' }, '🔺 Triangle'), W('area', { mode: 'trapezoid' }, '⏢ Trapezoid')],
    gen: (r, L) => {
      const b = r.int(2, 14);
      const h = r.int(2, 12);
      if (L === 1) return num(`Area of a parallelogram with base ${b} cm and height ${h} cm?`, b * h, { unit: 'cm²' });
      if (L === 2) return num(`Area of a triangle with base ${b} m and height ${h} m?`, (b * h) / 2, { unit: 'm²' });
      const b2 = r.int(2, 14);
      return num(`Area of a trapezoid with bases ${b} and ${b2} ft and height ${h} ft?`, ((b + b2) * h) / 2, { unit: 'ft²' });
    },
  }),

  def({
    id: 'g6-nets',
    title: 'Nets & Surface Area',
    grade: 6,
    domain: 'geo',
    std: ['6.G.A.4'],
    prereqs: ['g6-area', 'k-shapes3d'],
    summary: 'Unfold 3D solids into flat nets and add the areas of the faces to find surface area.',
    bigIdea: 'Surface area is the area of the **wrapping paper**: unfold the solid into a net and add up every face.',
    hook: '🎁 How much wrapping paper does a gift box need, with no overlap? Let’s unfold the box in 3D and see!',
    lenses: [
      hands('Unfold in 3D', 'Press **Unfold**: the box opens into a flat net of 6 rectangles. Fold it back and watch the faces close up.', 0),
      visual('Matching Faces', 'A rectangular prism has 3 pairs of matching faces: top/bottom, front/back, left/right.'),
      model('Wrapping Paper', 'Box 4 × 3 × 2: faces $12, 12, 8, 8, 6, 6$. Total **52** square units of paper.'),
      symbol('Formula', 'Rectangular prism: $SA = 2(\\ell w + \\ell h + wh)$. Pyramid: base + 4 triangles.'),
    ],
    realWorld: ['Gift wrapping', 'Painting a room’s walls', 'Designing cereal boxes'],
    explore: [W('solids', { mode: 'net', shape: 'prism' }), W('solids', { mode: 'net', shape: 'pyramid' }, '🔺 Pyramid Net')],
    gen: (r, L) => {
      const l = r.int(2, 9);
      const w = r.int(2, 8);
      const h = r.int(2, 8);
      if (L === 1) return num(`Surface area of a cube with edge ${l} cm?`, 6 * l * l, { unit: 'cm²' });
      if (L === 2) return num(`Surface area of a ${l} × ${w} × ${h} box?`, 2 * (l * w + l * h + w * h), { unit: 'units²' });
      const s = r.int(3, 10);
      const sl = r.int(4, 12);
      return num(`A square pyramid has base edge ${s} and each triangular face has height ${sl}. Surface area?`, s * s + 4 * (s * sl) / 2);
    },
  }),

  def({
    id: 'g6-statq',
    title: 'Statistical Questions',
    grade: 6,
    domain: 'data',
    std: ['6.SP.A.1', '6.SP.A.2', '6.SP.B.4'],
    prereqs: ['g4-lineplot'],
    summary: 'A statistical question expects variability in the answers; a distribution has a center, spread and shape.',
    bigIdea: '"How old am I?" has one answer. "How old are students at my school?" **varies**: that’s statistics.',
    hook: '🎒 "How heavy is your backpack?" Ask 30 classmates and you’ll get 30 different answers. How do you make sense of them all?',
    lenses: [
      model('Ask Good Questions', 'Statistical: "How many hours do 6th graders sleep?" Not statistical: "How many hours did I sleep last night?" Variability is the key.'),
      hands('Build a Distribution', 'Add data points to the dot plot and watch the shape form: clusters, gaps, peaks and outliers.', 0),
      visual('Shape, Center, Spread', 'Is it symmetric or skewed? Where is the middle? How spread out are the values?'),
      symbol('Displays', 'Dot plots, histograms (grouped intervals) and box plots each highlight different features of a distribution.'),
    ],
    realWorld: ['Surveys about screen time', 'Weather records', 'Sports statistics'],
    explore: [W('stats', { mode: 'dot' }), W('stats', { mode: 'histogram' }, '📊 Histogram')],
    gen: (r) => {
      const yes = r.pick(['How many pets do students in our class have?', 'How tall are the trees in this park?', 'How long do commutes take in our city?', 'What are the ages of people at the library?']);
      const no = r.sample(['How tall is the Eiffel Tower?', 'How many pets do I have?', 'What year is it?', 'How many days are in March?'], 3);
      return mc('Which is a **statistical** question?', yes, no, { explain: 'A statistical question expects answers that vary.' });
    },
  }),

  def({
    id: 'g6-center',
    title: 'Mean, Median & Mode',
    grade: 6,
    domain: 'data',
    std: ['6.SP.A.3', '6.SP.B.5c'],
    prereqs: ['g6-statq', 'g5-decops'],
    summary: 'Summarize data with one number: the mean (fair share), median (middle) or mode (most common).',
    bigIdea: 'The **mean** is the balance point; the **median** is the middle. Outliers pull the mean but barely move the median.',
    hook: '🍬 Five friends have 2, 3, 3, 5 and 12 candies. If they pooled and shared equally, how many would each get? Is that a "typical" amount?',
    lenses: [
      hands('The Balance Point', 'Drag data points on the dot plot. A seesaw triangle under the axis marks the mean: it always balances the data!', 0),
      model('Fair Share', 'Pool the candies: $2 + 3 + 3 + 5 + 12 = 25$. Share among 5: **5** each. That’s the mean.'),
      visual('Middle Value', 'Line them up: 2, 3, **3**, 5, 12. The median is 3. The 12 is an outlier pulling the mean up to 5.'),
      symbol('Definitions', 'Mean $\\bar{x} = \\dfrac{\\text{sum}}{n}$. Median: middle of ordered data (average the two middles if $n$ is even). Mode: most frequent value.'),
    ],
    realWorld: ['Class average on a test', 'Typical home price (median)', 'Most popular shoe size (mode)'],
    explore: [W('stats', { mode: 'mean' })],
    vocab: ['mean', 'median', 'mode', 'outlier'],
    gen: (r, L) => {
      const n = r.pick([5, 6, 7]);
      const d = Array.from({ length: n }, () => r.int(1, 20)).sort((a, b) => a - b);
      const sum = d.reduce((a, b) => a + b, 0);
      const fix = (sum % n === 0 ? 0 : n - (sum % n));
      d[n - 1] += fix;
      const mean = (sum + fix) / n;
      const med = n % 2 ? d[(n - 1) / 2] : (d[n / 2 - 1] + d[n / 2]) / 2;
      const list = r.shuffle(d.slice()).join(', ');
      if (L === 1) return num(`Find the **mean** of: ${list}`, mean, { explain: `Sum ${sum + fix} ÷ ${n} = **${mean}**` });
      if (L === 2) return num(`Find the **median** of: ${list}`, med, { explain: `Ordered: ${d.join(', ')}.` });
      return mc(`Data: ${list}. If you add an outlier of 100, which changes more?`, 'the mean', ['the median', 'neither', 'they change equally'], { explain: 'Outliers pull the mean strongly but barely move the median.' });
    },
  }),

  def({
    id: 'g6-spread',
    title: 'Spread & Box Plots',
    grade: 6,
    domain: 'data',
    std: ['6.SP.B.4', '6.SP.B.5'],
    prereqs: ['g6-center'],
    summary: 'Describe variability with range, interquartile range (IQR) and mean absolute deviation; draw box plots.',
    bigIdea: 'Two classes can have the same average but very different **spread**. Center alone doesn’t tell the story.',
    hook: '🏀 Two basketball players both average 15 points. One scores 14–16 every game; the other swings from 2 to 30. Which one would you pick for the final?',
    lenses: [
      hands('Box Plot Builder', 'Drag data and watch the five-number summary update: min, Q1, median, Q3, max.', 0),
      model('Consistent vs. Streaky', 'Same mean, different spread: the consistent player has a small IQR and MAD. Spread measures **reliability**.'),
      visual('Reading a Box Plot', 'The box holds the middle 50% of data; whiskers reach the extremes. A long box means lots of variability.'),
      symbol('Measures of Spread', 'Range $= \\max - \\min$. IQR $= Q_3 - Q_1$. MAD = average distance of values from the mean.'),
    ],
    realWorld: ['Comparing test score consistency', 'Weather variability by month', 'Quality control in factories'],
    explore: [W('stats', { mode: 'box' }), W('stats', { mode: 'spread' }, '↔️ MAD')],
    gen: (r, L) => {
      const d = Array.from({ length: 7 }, () => r.int(1, 30)).sort((a, b) => a - b);
      const list = r.shuffle(d.slice()).join(', ');
      if (L === 1) return num(`Find the **range**: ${list}`, d[6] - d[0]);
      if (L === 2) {
        const q1 = (d[1] + d[2]) / 2;
        const q3 = (d[4] + d[5]) / 2;
        return num(`Seven values in order: ${d.join(', ')}. Using medians of the halves, Q1 = ${q1}, Q3 = ?`, q3);
      }
      const e = [r.int(2, 6), r.int(6, 10), r.int(10, 14), r.int(14, 18)];
      const m = e.reduce((a, b) => a + b, 0) / 4;
      const mad = e.reduce((a, b) => a + Math.abs(b - m), 0) / 4;
      return num(`Data: ${e.join(', ')} (mean ${m}). Find the mean absolute deviation.`, mad, { tol: 0.01 });
    },
  }),
];

export default concepts;
