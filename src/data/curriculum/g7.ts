/** Grade 7 — Negative Nebula. Stage 3 (Strategist). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, tag, tags, steps, widgetQ, exprQ, graphQ, orderQ } from '../../challenges/problem';
import { Frac, round, expr, gcd, fmt, num as n2 } from '../../core/frac';
import { P, undo, primeFactors, decimalTex, solveSteps } from './explain';
import type { Concept } from '../types';

/** Money for text outside TeX: 37.5 → "\$37.50", 40 → "\$40". */
const usd = (v: number) => `\\$${Number.isInteger(v) ? v : v.toFixed(2)}`;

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
      if (L === 1)
        return num(`$y$ is proportional to $x$, and $y = ${k * x}$ when $x = ${x}$. Find $k$.`, k, {
          hint: 'In a proportional relationship $y = kx$, so $k = y \\div x$.',
          explain: steps(`$k = \\frac{y}{x} = \\frac{${k * x}}{${x}}$.`, `$k = ${k}$, so the relationship is $y = ${k}x$.`),
        });
      if (L === 2) {
        // Not proportional: same steady change, plus a constant (the line misses the origin).
        const prop = r.chance(0.5);
        const c = r.int(1, 4);
        const xs = [2, 4, 6];
        const ys = xs.map((v) => k * v + (prop ? 0 : c));
        const ratios = ys.map((y, i) => `${y} ÷ ${xs[i]} = ${fmt(round(y / xs[i], 2))}`).join(', ');
        return mc(`Table: x = ${xs.join(', ')} → y = ${ys.join(', ')}. Proportional?`, prop ? 'Yes' : 'No', [prop ? 'Yes' : tag('Yes', 'linear-not-proportional'), prop ? tag('No', 'proportional-ratio-test') : 'No'], {
          keep: true,
          hint: 'Divide y by x in every row. Is the result always the same?',
          explain: prop ? steps(`y ÷ x: ${ratios}.`, `The ratio is always ${k}, so **yes**: $y = ${k}x$.`) : steps(`y ÷ x: ${ratios}.`, `The ratio changes, so **no**. The rule is $y = ${k}x + ${c}$: the added ${c} keeps the line from passing through (0, 0).`),
        });
      }
      return num(`A recipe uses ${k} cups of flour for ${x} cakes. How many cups for ${x * 3} cakes?`, k * 3, {
        hint: `How many times as many cakes is ${x * 3} as ${x}? Scale the flour the same way.`,
        explain: steps(`${x * 3} cakes is 3 times ${x} cakes.`, `The flour is proportional, so it triples too: $3 \\times ${k} = ${3 * k}$ cups.`),
      });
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
      if (L === 1) {
        const off = round((price * p) / 100, 2);
        const sale = round(price - off, 2);
        return num(`A \\$${price} item is ${p}% off. What is the sale price?`, sale, {
          unit: 'dollars',
          hint: `${p}% off means you pay the other ${100 - p}% of the price.`,
          explain: steps(`Discount: $${n2(p / 100)} \\times ${price} = ${n2(off)}$.`, `Sale price: $${price} - ${n2(off)} = ${n2(sale)}$.`, `Or in one step: $${n2(1 - p / 100)} \\times ${price} = ${n2(sale)}$. You pay **${fmt(sale)}** dollars.`),
        });
      }
      if (L === 2) {
        const tip = round((price * p) / 100, 2);
        const total = round(price + tip, 2);
        return num(`A \\$${price} meal plus a ${p}% tip and no tax. Total?`, total, {
          unit: 'dollars',
          hint: `A ${p}% tip adds ${p}% of the bill, so you pay ${100 + p}% of it.`,
          explain: steps(`Tip: $${n2(p / 100)} \\times ${price} = ${n2(tip)}$.`, `Total: $${price} + ${n2(tip)} = ${n2(total)}$.`, `Same as $${n2(1 + p / 100)} \\times ${price}$: **${fmt(total)}** dollars.`),
        });
      }
      const old = r.pick([40, 50, 80, 120, 200]);
      const pc = r.pick([-25, -10, 10, 20, 50]);
      const nw = old + (old * pc) / 100;
      const word = pc > 0 ? 'increase' : 'decrease';
      const ch = Math.abs(nw - old);
      const pct = (v: number) => `${fmt(round(v, 1))}% ${word}`;
      return mc(`A price changes from ${usd(old)} to ${usd(nw)}. What is the percent change?`, pct(Math.abs(pc)), [tag(pct((ch / nw) * 100), 'percent-change-base'), tag(pct(ch), 'percent-change-difference'), tag(pct((nw / old) * 100), 'percent-change-ratio')], {
        hint: 'Percent change compares the change with the original price.',
        explain: steps(`The price ${pc > 0 ? 'went up' : 'went down'} by ${usd(ch)}.`, `Divide by the original price: $\\frac{${n2(ch)}}{${old}} = ${n2(ch / old)}$.`, `That is a **${Math.abs(pc)}% ${word}**.`),
      });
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
      const move = (v: number) => `${Math.abs(v)} to the ${v < 0 ? 'left' : 'right'}`;
      if (L === 1)
        return num(`$${a} + ${B} = \\,?$`, a + b, {
          hint: `Start at ${a} on the number line. Which way does adding ${b} move you?`,
          explain: steps(`Start at ${a}.`, `Adding ${b} moves ${move(b)}${b < 0 ? ' (adding a negative)' : ''}.`, `You land on $${a + b}$, so $${a} + ${B} = ${a + b}$.`),
        });
      if (L === 2)
        return num(`$${a} - ${B} = \\,?$`, a - b, {
          hint: `Subtracting ${b} is the same as adding its opposite, ${-b}.`,
          explain: steps(`Add the opposite: $${a} - ${B} = ${a} + ${P(-b)}$.`, `Start at ${a} and move ${move(-b)}.`, `So $${a} - ${B} = ${a - b}$.`),
        });
      const c = r.nz(-12, 12);
      const mid = a - Math.abs(b);
      const end = mid + Math.abs(c);
      return num(`The temperature was ${a} °C, dropped ${Math.abs(b)} °, then rose ${Math.abs(c)} °. What is it now?`, end, {
        unit: '°C',
        hint: 'A drop means subtract and a rise means add. Do them in order.',
        explain: steps(`After the drop: $${a} - ${Math.abs(b)} = ${mid}$.`, `After the rise: $${mid} + ${Math.abs(c)} = ${end}$.`, `It is now **${end}** °C.`),
      });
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
      const same = a < 0 === b < 0;
      if (L === 1)
        return num(`$(${a}) \\times (${b}) = \\,?$`, a * b, {
          hint: 'Multiply the sizes. Same signs give a positive product; different signs give a negative one.',
          explain: steps(`Sizes: $${Math.abs(a)} \\times ${Math.abs(b)} = ${Math.abs(a * b)}$.`, `The signs are ${same ? 'the same, so the product is positive' : 'different, so the product is negative'}.`, `$(${a}) \\times (${b}) = ${a * b}$.`),
        });
      if (L === 2)
        return num(`$${a * b} \\div (${b}) = \\,?$`, a, {
          hint: 'Divide the sizes, then choose the sign: same signs give a positive, different signs a negative.',
          explain: steps(`Sizes: $${Math.abs(a * b)} \\div ${Math.abs(b)} = ${Math.abs(a)}$.`, `The signs are ${same ? 'the same, so the quotient is positive' : 'different, so the quotient is negative'}.`, `$${a * b} \\div (${b}) = ${a}$. Check: $${P(a)} \\times ${P(b)} = ${a * b}$ ✓`),
        });
      // Mix denominators that give repeating and ending decimals, and judge the fraction in lowest terms.
      const d = r.pick([3, 6, 7, 9, 11, 12, 15, 4, 5, 8, 16, 20, 25]);
      const n = r.int(1, d - 1);
      const g = gcd(n, d);
      const dd = d / g;
      const pf = primeFactors(dd);
      const ends = pf.every((f) => f === 2 || f === 5);
      const ans = ends ? 'terminating' : 'repeating';
      return mc(`Which describes the decimal for $\\tfrac{${n}}{${d}}$?`, ans, ['terminating', 'repeating', 'neither: it never ends or repeats'].map((o) => (o === ans ? o : tag(o, o.startsWith('neither') ? 'rational-repeats' : 'terminating-decimal-rule'))), {
        keep: true,
        hint: 'Write the fraction in lowest terms, then look at the prime factors of the denominator.',
        explain: steps(g > 1 ? `In lowest terms, $\\tfrac{${n}}{${d}} = \\tfrac{${n / g}}{${dd}}$.` : `$\\tfrac{${n}}{${d}}$ is already in lowest terms.`, `$${dd} = ${pf.join(' \\times ')}$: ${ends ? 'only 2s and 5s, so the decimal ends' : 'a prime factor other than 2 or 5, so the decimal repeats'}.`, `Indeed $\\tfrac{${n}}{${d}} = ${decimalTex(n, d)}$: **${ans}**.`),
      });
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
      // Answer by doing: simplify and type the result.
      if (r.chance(0.4)) {
        if (L < 3) {
          const a2 = r.int(3, 9);
          const c2 = r.int(1, a2 - 1);
          const b2 = r.int(1, 9);
          const d2 = r.int(1, 9);
          const ans = expr([a2 - c2, 'x'], [b2 + d2, '']);
          return exprQ(`Simplify $${a2}x + ${b2} - ${c2 === 1 ? '' : c2}x + ${d2}$.`, ans, {
            form: 'expanded',
            wrong: [[expr([a2 + c2, 'x'], [b2 + d2, '']), 'sign-slip'], [`${a2 - c2 + b2 + d2}x`, 'combine-unlike-terms'], [expr([a2 - c2, 'x'], [b2 * d2, '']), 'combine-by-multiplying']],
            hint: 'Group the x-terms and the numbers. Keep each sign with the term after it.',
            explain: steps(`x-terms: $${a2}x - ${c2}x = ${a2 - c2}x$.`, `Numbers: $${b2} + ${d2} = ${b2 + d2}$.`, `So the expression simplifies to **$${ans}$**.`),
          });
        }
        const k2 = r.int(2, 6);
        const m2 = r.int(1, 6);
        const c2 = r.int(5, 15);
        const ans = expr([-k2, 'x'], [c2 + k2 * m2, '']);
        return exprQ(`Simplify $${c2} - ${k2}(x - ${m2})$.`, ans, {
          form: 'expanded',
          wrong: [[expr([-k2, 'x'], [c2 - k2 * m2, '']), 'distribute-negative'], [expr([-k2, 'x'], [c2 - m2, '']), 'distribute-first-term']],
          hint: `Distribute $-${k2}$ to both terms in the brackets. What is $-${k2} \\times (-${m2})$?`,
          explain: steps(`$-${k2}(x - ${m2}) = -${k2}x + ${k2 * m2}$, because a negative times a negative is positive.`, `$${c2} - ${k2}x + ${k2 * m2} = -${k2}x + ${c2 + k2 * m2}$.`, `So the answer is **$${ans}$**.`),
        });
      }
      const a = r.nz(-6, 6);
      const b = r.nz(-9, 9);
      const c = r.nz(-6, 6);
      const d = r.nz(-9, 9);
      if (L === 1)
        return mc(`Simplify $${expr([a, 'x'], [b, ''])} + (${expr([c, 'x'], [d, ''])})$`, `$${expr([a + c, 'x'], [b + d, ''])}$`, [tag(`$${expr([a + c, 'x'], [b - d, ''])}$`, 'sign-slip'), tag(`$${expr([a - c, 'x'], [b + d, ''])}$`, 'sign-slip'), tag(`$${expr([a * c, 'x'], [b + d, ''])}$`, 'combine-by-multiplying')], {
          hint: 'Adding a group: drop the parentheses and keep every sign. Then combine the x-terms and the numbers.',
          explain: steps(`Drop the parentheses: $${expr([a, 'x'], [b, ''], [c, 'x'], [d, ''])}$.`, `x-terms: $${expr([a, 'x'], [c, 'x'])} = ${expr([a + c, 'x'])}$. Numbers: $${expr([b, ''], [d, ''])} = ${b + d}$.`, `So the sum is $${expr([a + c, 'x'], [b + d, ''])}$.`),
        });
      if (L === 2) {
        const wrong = [tag(`$${expr([a, 'x'], [b, ''])}$`, 'distribute-first-term'), tag(`$${expr([a, 'x'], [-a * b, ''])}$`, a < 0 && b > 0 ? 'distribute-negative' : 'sign-rules')];
        if (a + b !== 0) wrong.push(tag(`$${expr([a + b, 'x'])}$`, 'combine-unlike-terms'));
        return mc(`Expand $${a}(x ${b < 0 ? '-' : '+'} ${Math.abs(b)})$`, `$${expr([a, 'x'], [a * b, ''])}$`, wrong, {
          hint: a < 0 ? `Multiply ${a} by both terms inside. A negative times a negative is positive.` : `Multiply ${a} by both terms inside the parentheses, signs included.`,
          explain: steps(`$${a} \\cdot x = ${expr([a, 'x'])}$.`, `$${P(a)} \\cdot ${P(b)} = ${a * b}$ (${(a < 0) === (b < 0) ? 'same signs: positive' : 'different signs: negative'}).`, `So the expansion is $${expr([a, 'x'], [a * b, ''])}$.`),
        });
      }
      return mc(`Subtract: $(${expr([a, 'x'], [b, ''])}) - (${expr([c, 'x'], [d, ''])})$`, `$${expr([a - c, 'x'], [b - d, ''])}$`, [tag(`$${expr([a - c, 'x'], [b + d, ''])}$`, 'distribute-negative'), tag(`$${expr([a + c, 'x'], [b - d, ''])}$`, 'distribute-negative'), tag(`$${expr([a - c, 'x'], [d - b, ''])}$`, 'sign-slip')], {
        hint: 'Subtracting a group subtracts every term in it: change the sign of each term inside, then combine.',
        explain: steps(`$-(${expr([c, 'x'], [d, ''])}) = ${expr([-c, 'x'], [-d, ''])}$.`, `Now add: $${expr([a, 'x'], [b, ''], [-c, 'x'], [-d, ''])}$.`, `Combine like terms: $${expr([a - c, 'x'], [b - d, ''])}$.`),
      });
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
      // Answer by doing: put the solving steps in order.
      if (r.chance(0.4)) {
        const a2 = r.int(2, 9);
        const x2 = r.int(2, 9);
        const b2 = r.int(1, 12);
        if (L < 3) {
          const c2 = a2 * x2 + b2;
          return orderQ(`Put the steps for solving $${a2}x + ${b2} = ${c2}$ in order.`, [`Subtract ${b2} from both sides: $${a2}x = ${a2 * x2}$`, `Divide both sides by ${a2}: $x = ${x2}$`, `Check: $${a2} \\cdot ${x2} + ${b2} = ${c2}$ ✓`], {
            ends: ['first', 'last'],
            wrong: [[[1, 0, 2], 'undo-order']],
            hint: 'Undo the operations in the reverse order they were done to x: the + comes off first.',
            explain: steps(`To get $${a2}x + ${b2}$, x was multiplied by ${a2}, then ${b2} was added.`, `Undo in reverse: subtract ${b2} first, then divide by ${a2}, then check.`, `The solution is **$x = ${x2}$**.`),
          });
        }
        return orderQ(`Put the steps for solving $\\frac{x}{${a2}} - ${b2} = ${x2 - b2}$ in order.`, [`Add ${b2} to both sides: $\\frac{x}{${a2}} = ${x2}$`, `Multiply both sides by ${a2}: $x = ${a2 * x2}$`, `Check: $\\frac{${a2 * x2}}{${a2}} - ${b2} = ${x2 - b2}$ ✓`], {
          ends: ['first', 'last'],
          wrong: [[[1, 0, 2], 'undo-order']],
          hint: 'Undo the subtraction first, then the division.',
          explain: steps(`x was divided by ${a2}, then ${b2} was subtracted.`, `Undo in reverse order: add ${b2}, then multiply by ${a2}, then check.`, `The solution is **$x = ${a2 * x2}$**.`),
        });
      }
      const x = r.int(-9, 12);
      const a = r.nz(-7, 9);
      const b = r.int(-15, 15);
      if (L === 1) {
        const A = Math.abs(a) + 1;
        const B = Math.abs(b) + 1;
        const X = Math.abs(x) + 1;
        return num(`Solve: $${A}x + ${B} = ${A * X + B}$`, X, {
          hint: 'Undo in reverse order: first undo the adding, then the multiplying.',
          explain: steps(...solveSteps(A, B, A * X + B), `Check: $${A}(${X}) + ${B} = ${A * X + B}$ ✓`),
        });
      }
      if (L === 2)
        return num(`Solve: $${expr([a, 'x'], [b, ''])} = ${a * x + b}$`, x, {
          hint: 'Undo the constant term first, then divide by the number in front of x.',
          explain: steps(...solveSteps(a, b, a * x + b), `Check: $${expr([a, `(${x})`], [b, ''])} = ${a * x + b}$ ✓`),
        });
      const p = r.int(2, 6);
      const q = r.nz(-8, 8);
      const inside = `x ${q < 0 ? '-' : '+'} ${Math.abs(q)}`;
      return num(`Solve: $${p}(${inside}) = ${p * (x + q)}$`, x, {
        hint: `Divide both sides by ${p} first. Then undo the ${q < 0 ? 'subtraction' : 'addition'}.`,
        explain: steps(`Divide both sides by ${p}: $${inside} = ${x + q}$.`, `${undo(q)} ${Math.abs(q)}: $x = ${x}$.`, `Check: $${p}(${x} ${q < 0 ? '-' : '+'} ${Math.abs(q)}) = ${p}(${x + q}) = ${p * (x + q)}$ ✓`),
      });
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
      const up = (s: string) => s === '>' || s === '\\ge';
      const why = (s: string) => (up(s) === up(ans) ? 'inequality-endpoint' : neg ? 'inequality-no-flip' : 'inequality-flip-unneeded');
      return mc(`Solve: $${expr([A, 'x'], [b, ''])} ${sym} ${rhs}$`, `$x ${ans} ${x}$`, ['<', '\\le', '>', '\\ge'].map((s) => (s === ans ? `$x ${s} ${x}$` : tag(`$x ${s} ${x}$`, why(s)))), {
        keep: true,
        hint: neg ? 'Undo the constant term, then divide by the coefficient. Watch the sign of the number you divide by.' : 'Undo the constant term, then divide by the coefficient.',
        explain: steps(b === 0 ? 'There is no constant term to undo.' : `${undo(b)} ${Math.abs(b)} on both sides: $${A}x ${sym} ${rhs - b}$.`, neg ? `Divide both sides by ${A}. Dividing by a negative reverses the inequality: $x ${ans} ${x}$.` : `Divide both sides by ${A} (positive, so the sign stays): $x ${ans} ${x}$.`),
      });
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
      if (L === 1)
        return num(`Map scale: 1 cm = ${s} km. A road is ${d} cm on the map. Actual length?`, d * s, {
          unit: 'km',
          hint: `Each centimeter on the map stands for ${s} km.`,
          explain: steps(`${d} cm, with ${s} km for every cm.`, `$${d} \\times ${s} = ${d * s}$, so the road is **${d * s}** km long.`),
        });
      if (L === 2)
        return num(`Blueprint scale 1 in : ${s} ft. A wall is ${d * s} ft long. How long on the blueprint?`, d, {
          unit: 'in',
          hint: `Each inch on the blueprint stands for ${s} ft. How many groups of ${s} ft are in the wall?`,
          explain: steps(`$${d * s} \\div ${s} = ${d}$.`, `The wall is **${d}** in long on the blueprint.`),
        });
      const k = r.int(2, 5);
      const A = r.int(3, 12);
      return num(`A drawing is enlarged by a scale factor of ${k}. A shape had area ${A} cm². New area?`, A * k * k, {
        unit: 'cm²',
        hint: 'Lengths grow by the scale factor. Area grows in two directions at once.',
        explain: steps(`Every length is multiplied by ${k}.`, `Area is multiplied by $${k}^2 = ${k * k}$, because both length and width grow.`, `New area: $${A} \\times ${k * k} = ${A * k * k}$ cm².`),
      });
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
        const [s1, s2, s3] = [a, b, c].sort((u, v) => u - v);
        const ans = ok ? 'Yes' : 'No';
        return mc(`Can sides ${a}, ${b} and ${c} make a triangle?`, ans, ['Yes', 'No'].map((v) => (v === ans ? v : tag(v, 'triangle-inequality'))), {
          keep: true,
          hint: 'Add the two shorter sides. Is the total more than the longest side?',
          explain: steps(`The two shorter sides: ${s1} + ${s2} = ${s1 + s2}. The longest is ${s3}.`, ok ? `${s1 + s2} > ${s3}, so the short sides can reach each other: **yes**.` : s1 + s2 === s3 ? `${s1 + s2} = ${s3}, so the short sides only lie flat along the longest one: **no**.` : `${s1 + s2} < ${s3}, so the short sides cannot reach each other: **no**.`),
        });
      }
      const A = r.int(20, 100);
      const B = r.int(20, 160 - A);
      return num(`A triangle has angles ${A}° and ${B}°. What is the third angle?`, 180 - A - B, {
        unit: '°',
        hint: 'The three angles of any triangle add to 180°.',
        explain: steps(`$${A}° + ${B}° = ${A + B}°$.`, `$180° - ${A + B}° = ${180 - A - B}°$.`),
      });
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
      const dir = 'cross-section-direction';
      const faces = 'cross-section-faces';
      const q = r.pick([
        ['A cube sliced parallel to a face gives a…', 'square', [tag('triangle', dir), tag('circle', faces), tag('pentagon', dir)], 'A cut parallel to a face copies that face.', 'Every face of a cube is a square, so the slice is a square.'],
        ['A cylinder sliced parallel to its base gives a…', 'circle', [tag('rectangle', dir), tag('triangle', faces), tag('square', dir)], 'A cut parallel to the base copies the base.', 'The base of a cylinder is a circle, so the slice is a circle.'],
        ['A cylinder sliced straight down through its axis gives a…', 'rectangle', [tag('circle', dir), tag('triangle', dir), tag('hexagon', faces)], 'A cut straight down through the middle shows the side profile.', 'A cylinder’s profile is its height by its diameter: a rectangle.'],
        ['A square pyramid sliced parallel to its base gives a…', 'square', [tag('triangle', dir), tag('circle', faces), tag('pentagon', faces)], 'A cut parallel to the base copies the base, only smaller.', 'The base is a square, so the slice is a smaller square.'],
        ['A cone sliced straight down through its tip gives a…', 'triangle', [tag('circle', dir), tag('square', faces), tag('rectangle', dir)], 'A cut straight down through the tip shows the side profile.', 'A cone’s profile narrows from the base to a point: a triangle.'],
        ['A sphere sliced by any plane gives a…', 'circle', [tag('square', faces), tag('ellipse only', dir), tag('triangle', faces)], 'Every point on a sphere is the same distance from its center.', 'So every flat cut is a circle, the largest one through the center.'],
        ['Which slice of a cube is possible?', 'regular hexagon', [tag('circle', faces), tag('octagon', faces), tag('heptagon', faces)], 'A flat cut crosses each of the cube’s 6 faces at most once, so a slice has at most 6 straight sides.', 'Tilted through the middle, the cut crosses all 6 faces and makes a regular hexagon.'],
      ] as [string, string, ReturnType<typeof tag>[], string, string][]);
      return mc(q[0], q[1], q[2], {
        hint: 'Picture the knife: which direction does it cut, and which faces or curved surfaces does it pass through?',
        explain: steps(q[3], q[4]),
      });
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
      if (L === 1)
        return num(`Circumference of a circle with diameter ${2 * rad} cm? (use 3.14)`, round(3.14 * 2 * rad, 2), {
          unit: 'cm',
          tol: 0.6,
          hint: 'The circumference is a little more than 3 diameters: π × diameter.',
          explain: steps(`$C = \\pi d \\approx 3.14 \\times ${2 * rad}$.`, `$C \\approx ${n2(round(3.14 * 2 * rad, 2))}$ cm.`),
        });
      if (L === 2)
        return num(`Area of a circle with radius ${rad} m? (use 3.14)`, round(3.14 * rad * rad, 2), {
          unit: 'm²',
          tol: 1,
          hint: 'Area = π × radius × radius. Square the radius first.',
          explain: steps(`$A = \\pi r^2 \\approx 3.14 \\times ${rad}^2 = 3.14 \\times ${rad * rad}$.`, `$A \\approx ${n2(round(3.14 * rad * rad, 2))}$ m².`),
        });
      const small = r.pick([6, 8, 10]);
      const k = r.pick([2, 3]);
      if (r.chance(0.5))
        return mc(`A ${small * k}-inch pizza vs a ${small}-inch pizza: how many times more area?`, k * k, [tag(k, 'area-scale-linear'), tag(2 * k, 'area-scale-linear'), tag(small * k - small, 'additive-scaling')], {
          hint: 'By what factor does the diameter grow? Area grows in two directions.',
          explain: steps(`The diameter is ${k} times as big: ${small * k} ÷ ${small} = ${k}.`, `Area grows by the square of that factor: $${k}^2 = ${k * k}$.`, `The big pizza has **${k * k}** times the area.`),
        });
      const C = r.pick([31.4, 62.8, 94.2, 125.6]);
      return num(`A circle has circumference ${C} cm. What is its radius? (use 3.14)`, round(C / 6.28, 1), {
        unit: 'cm',
        tol: 0.06,
        hint: 'Circumference = 2 × π × radius. Undo it by dividing by 2π.',
        explain: steps(`$C = 2\\pi r$, so $r = \\frac{C}{2\\pi} \\approx \\frac{${C}}{6.28}$.`, `$r \\approx ${n2(round(C / 6.28, 1))}$ cm.`),
      });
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
      if (L === 1) {
        const comp = r.chance(0.5);
        const total = comp ? 90 : 180;
        return num(`The ${comp ? 'complement' : 'supplement'} of ${a}° is?`, total - a, {
          unit: '°',
          hint: comp ? 'Complementary angles add to 90°.' : 'Supplementary angles add to 180°.',
          explain: steps(`$${total}° - ${a}° = ${total - a}°$.`, `Check: $${a}° + ${total - a}° = ${total}°$ ✓`),
        });
      }
      if (L === 2)
        return num(`Two lines cross. One angle is ${a + 40}°. What is its **vertical** angle?`, a + 40, {
          unit: '°',
          hint: 'Vertical angles sit opposite each other where the two lines cross.',
          explain: steps(`Its neighbor along the line is $180° - ${a + 40}° = ${140 - a}°$, and the vertical angle is $180° - ${140 - a}° = ${a + 40}°$.`, `Vertical angles are always equal: **${a + 40}**°.`),
        });
      const k = r.int(2, 4);
      const c = r.int(5, 30);
      const x = (180 - c) / (k + 1);
      if (!Number.isInteger(x))
        return num(`Angles $x$ and $${k}x$ are supplementary. Find $x$. (decimal ok)`, 180 / (k + 1), {
          unit: '°',
          tol: 0.05,
          hint: 'Supplementary angles add to 180°. Write an equation and solve it.',
          explain: steps(`$x + ${k}x = 180$, so $${k + 1}x = 180$.`, `$x = \\frac{180}{${k + 1}} = ${n2(round(180 / (k + 1), 2))}°$.`),
        });
      return num(`Supplementary angles measure $x$ and $${k}x + ${c}$. Find $x$.`, x, {
        unit: '°',
        hint: 'Supplementary angles add to 180°. Write an equation and solve it.',
        explain: steps(`$x + ${k}x + ${c} = 180$, so $${k + 1}x + ${c} = 180$.`, `$${k + 1}x = ${180 - c}$.`, `$x = ${x}°$.`),
      });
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
      if (L === 1)
        return num(`A prism has base area ${b * h} cm² and height ${len} cm. Volume?`, b * h * len, {
          unit: 'cm³',
          hint: 'A prism is a stack of identical slices: volume = base area × height.',
          explain: steps(`$V = Bh = ${b * h} \\times ${len}$.`, `$V = ${b * h * len}$ cm³.`),
        });
      if (L === 2)
        return num(`A triangular prism: triangle base ${b} m, triangle height ${h} m, prism length ${len} m. Volume?`, (b * h * len) / 2, {
          unit: 'm³',
          hint: 'Find the area of the triangle first, then multiply by the length of the prism.',
          explain: steps(`Base area: $\\tfrac12 \\times ${b} \\times ${h} = ${n2((b * h) / 2)}$ m².`, `Volume: $${n2((b * h) / 2)} \\times ${len} = ${n2((b * h * len) / 2)}$ m³.`),
        });
      const sa = b * h + 2 * (b * len + h * len);
      return num(`An open box (no top) has a ${b} × ${h} bottom and is ${len} tall. Surface area?`, sa, {
        hint: 'An open box has 5 faces: the bottom and 4 sides, with no top.',
        explain: steps(`Bottom: $${b} \\times ${h} = ${b * h}$.`, `Sides: $2(${b} \\times ${len}) + 2(${h} \\times ${len}) = ${2 * (b * len + h * len)}$.`, `Total: $${b * h} + ${2 * (b * len + h * len)} = ${sa}$.`),
      });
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
        const q = r.pick([
          ['Which sample best represents all students at a school?', 'Draw 50 names at random from a list of all students', ['Ask the first 50 students in the cafeteria line', 'Ask 50 students in the chess club', 'Ask your 50 friends'], 'Drawing names at random from a list of everyone gives each student the same chance.', 'A line, a club or your friends are not like the whole school, so those samples are biased.'],
          ['Which sample best represents the fish in a lake?', 'Net fish at many randomly chosen spots around the lake', ['Net fish only near the dock', 'Count the fish that bite one kind of bait', 'Ask one angler what they caught'], 'Random spots all over the lake give every part of the lake a chance to be sampled.', 'The dock, one bait or one angler only reaches some kinds of fish, so those samples are biased.'],
        ] as [string, string, string[], string, string][]);
        return mc(q[0], q[1], tags('biased-sample', ...q[2]), {
          hint: 'Which method gives every member of the whole group the same chance of being picked?',
          explain: steps(q[3], q[4]),
        });
      }
      const s = r.pick([40, 50, 60, 80, 100]);
      const p = r.pick([10, 20, 25, 30, 40]);
      const pop = r.pick([500, 800, 1000, 1200, 2000]);
      const k = (s * p) / 100;
      if (L === 2)
        return num(`In a random sample of ${s} students, ${k} like jazz. Estimate how many of ${pop} students like jazz.`, (pop * p) / 100, {
          hint: 'Find what percent of the sample likes jazz. Expect about the same percent of everyone.',
          explain: steps(`Sample: $\\frac{${k}}{${s}} = ${p}\\%$.`, `Whole school: $${p}\\%$ of ${pop} = ${(pop * p) / 100} students.`),
        });
      return num(`In a random sample of ${s} students, ${k} like jazz. Estimate how many of ${pop} students do **not** like jazz.`, (pop * (100 - p)) / 100, {
        hint: 'First find the percent of the sample that does not like jazz.',
        explain: steps(`${s - k} of the ${s} sampled students do not like jazz: $\\frac{${s - k}}{${s}} = ${100 - p}\\%$.`, `$${100 - p}\\%$ of ${pop} = ${(pop * (100 - p)) / 100} students.`),
      });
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
      if (L === 1)
        return num(`Group A has mean ${m1}, and group B has mean ${m1 + gap}. What is the difference between the means?`, gap, {
          hint: 'Subtract the smaller mean from the larger one.',
          explain: steps(`$${m1 + gap} - ${m1} = ${gap}$.`, `The means differ by **${gap}**.`),
        });
      const ratio = gap / mad;
      if (L === 2)
        return num(`Group A mean ${m1}, group B mean ${m1 + gap}. Both have MAD ${mad}. The gap is how many MADs? (decimal ok)`, ratio, {
          tol: 0.06,
          hint: 'Divide the difference in means by the MAD.',
          explain: steps(`Difference in means: $${m1 + gap} - ${m1} = ${gap}$.`, `$${gap} \\div ${mad} \\approx ${n2(round(ratio, 2))}$, so the gap is about **${fmt(round(ratio, 2))}** MADs.`),
        });
      const big = ratio >= 2;
      const ans = big ? 'Yes, 2 or more MADs apart' : 'No, the groups overlap a lot';
      return mc(`Means differ by ${gap}; each MAD is ${mad}. Is the difference large compared to the variability?`, ans, ['Yes, 2 or more MADs apart', 'No, the groups overlap a lot'].map((v) => (v === ans ? v : tag(v, 'gap-vs-spread'))), {
        keep: true,
        hint: 'Divide the difference by the MAD. About 2 MADs or more counts as a big difference.',
        explain: steps(`$${gap} \\div ${mad} \\approx ${n2(round(ratio, 1))}$ MADs.`, big ? 'That is at least 2 MADs, so the difference is large compared to the variability.' : 'That is less than 2 MADs, so the groups overlap a lot.'),
      });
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
      const fr = (n: number, d: number) => `$${new Frac(n, d).tex()}$`;
      if (L === 1) {
        const red = r.int(1, 8);
        const blue = r.int(1, 8);
        const f = new Frac(red, red + blue);
        return mc(`A bag has ${red} red and ${blue} blue marbles. $P(\\text{red})$ = ?`, `$${f.tex()}$`, [tag(fr(blue, red + blue), 'prob-wrong-outcome'), tag(fr(red, blue), 'prob-part-to-part'), tag(fr(1, red + blue), 'prob-one-outcome')], {
          hint: 'Probability = favorable outcomes ÷ all possible outcomes.',
          explain: steps(`There are ${red} + ${blue} = ${red + blue} marbles in all, and ${red} of them are red.`, `$P(\\text{red}) = \\frac{${red}}{${red + blue}}${f.d === red + blue ? '' : ` = ${f.tex()}`}$.`),
        });
      }
      if (L === 2) {
        const k = r.int(1, 5);
        const good = Array.from({ length: 6 - k }, (_, i) => k + 1 + i);
        return mc(`A fair die is rolled. What is P(a number greater than ${k})?`, fr(6 - k, 6), [tag(fr(k, 6), 'prob-complement'), tag(fr(1, 6), 'prob-one-outcome'), tag(fr(7 - k, 6), 'prob-inclusive')], {
          hint: `List the numbers on a die that are greater than ${k}. Does ${k} itself count?`,
          explain: steps(`Greater than ${k}: ${good.join(', ')}. That is ${6 - k} of the 6 equally likely outcomes.`, `$P = \\frac{${6 - k}}{6}${new Frac(6 - k, 6).d === 6 ? '' : ` = ${new Frac(6 - k, 6).tex()}`}$.`),
        });
      }
      const p = r.pick([0.1, 0.2, 0.25, 0.4, 0.5]);
      const n = r.pick([100, 200, 400, 1000]);
      return num(`An event has probability ${p}. About how many times should it happen in ${n} trials?`, p * n, {
        hint: 'Expected count = probability × number of trials.',
        explain: steps(`$${p} \\times ${n} = ${n2(p * n)}$.`, `Expect it about **${fmt(p * n)}** times (the real count will vary a little).`),
      });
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
      const fr = (n: number, d: number) => `$${new Frac(n, d).tex()}$`;
      if (L === 1) {
        const a = r.int(2, 6);
        const b = r.int(2, 6);
        return num(`${a} shirts and ${b} pants. How many outfits?`, a * b, {
          hint: 'Each shirt can go with every pair of pants. Picture a tree or a table.',
          explain: steps(`For each of the ${a} shirts there are ${b} choices of pants.`, `$${a} \\times ${b} = ${a * b}$ outfits.`),
        });
      }
      if (L === 2) {
        const s = r.int(2, 12);
        const pairs: string[] = [];
        for (let d1 = 1; d1 <= 6; d1++) if (s - d1 >= 1 && s - d1 <= 6) pairs.push(`(${d1}, ${s - d1})`);
        const ways = pairs.length;
        const unordered = Math.ceil(ways / 2);
        const f = new Frac(ways, 36);
        return mc(`Two dice are rolled. What is P(sum = ${s})?`, `$${f.tex()}$`, [tag(fr(1, 11), 'sums-equally-likely'), tag(fr(unordered, 36), 'dice-order'), tag(fr(unordered, 21), 'dice-order'), tag(fr(1, 36), 'dice-order')], {
          hint: 'Count the ordered pairs (first die, second die) with this sum. There are 36 equally likely pairs.',
          explain: steps(`Pairs with sum ${s}: ${pairs.join(', ')}.`, `That is ${ways} of the 36 equally likely outcomes.`, `$P = \\frac{${ways}}{36}${f.d === 36 ? '' : ` = ${f.tex()}`}$.`),
        });
      }
      const [ev, fav] = r.pick([
        ['an even number', 3],
        ['a number greater than 4', 2],
        ['a six', 1],
        ['a number less than 5', 4],
        ['a prime number', 3],
      ] as [string, number][]);
      const ans = new Frac(fav, 12);
      return mc(`A coin is flipped and a die is rolled. P(heads and ${ev})?`, `$${ans.tex()}$`, [tag(fr(fav, 6), 'compound-one-event'), tag(fr(3 + fav, 6), 'compound-add'), tag(fr(fav, 8), 'outcomes-added')], {
        hint: 'The coin and the die do not affect each other. Multiply the two probabilities, or count pairs out of 2 × 6 = 12.',
        explain: steps(`P(heads) = $\\frac12$ and P(${ev}) = ${fr(fav, 6)}.`, `Independent events, so multiply: $\\frac12 \\times ${new Frac(fav, 6).tex()} = ${ans.tex()}$.`, `Check: ${fav} of the 12 coin-and-die pairs work.`),
      });
    },
  }),
];

export default concepts;
