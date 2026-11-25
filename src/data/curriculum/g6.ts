/** Grade 6 — Ratio Ridge. Stage 3 (Strategist): model → pattern → symbol. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, tag, tags, steps, widgetQ, exprQ, graphQ, orderQ, orderBy } from '../../challenges/problem';
import { Frac, fmt, round, gcd, lcm, expr, num as n2 } from '../../core/frac';
import { P, coef, divisors, smallestPrime } from './explain';
import type { Concept } from '../types';

/** Median of a list of numbers. */
const median = (xs: number[]) => {
  const s = xs.slice().sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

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
      if (L === 1)
        return mc(`A class has ${a} boys for every ${b} girls. Which ratio of boys to girls is equivalent?`, `${a * k} : ${b * k}`, [tag(`${a + k} : ${b + k}`, 'ratio-add-same'), tag(`${b * k} : ${a * k}`, 'ratio-order'), tag(`${a * k} : ${b + k}`, 'ratio-scale-one-part'), tag(`${a + k} : ${b * k}`, 'ratio-scale-one-part')], {
          hint: 'Equivalent ratios multiply both parts by the same number. Keep the boys first.',
          explain: steps(`Multiply both parts of ${a} : ${b} by the same number, ${k}.`, `${a} × ${k} = ${a * k} boys and ${b} × ${k} = ${b * k} girls.`, `So ${a} : ${b} is equivalent to **${a * k} : ${b * k}**.`),
        });
      if (L === 2)
        return num(`Paint: ${a} parts blue to ${b} parts white. For ${b * k} parts white, how many parts blue?`, a * k, {
          hint: `How many times as much white is ${b * k} as ${b}? Scale the blue by the same factor.`,
          explain: steps(`White goes from ${b} to ${b * k} parts: that is × ${k}.`, `Blue must scale by the same factor: ${a} × ${k} = ${a * k}.`, `You need **${a * k}** parts blue.`),
        });
      const tot = (a + b) * k;
      return num(`Trail mix is nuts : raisins = ${a} : ${b}. A bag has ${tot} cups total. How many cups are nuts?`, a * k, {
        hint: `${a} + ${b} = ${a + b} parts in all. How big is one part?`,
        explain: steps(`The mix has ${a} + ${b} = ${a + b} equal parts.`, `One part is ${tot} ÷ ${a + b} = ${k} cups.`, `Nuts are ${a} parts: ${a} × ${k} = **${a * k}** cups.`),
      });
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
      if (L === 1)
        return num(`A car drives ${u * n} miles in ${n} hours. How many miles per hour?`, u, {
          unit: 'mph',
          hint: 'Miles per hour means miles in one hour. Share the miles equally among the hours.',
          explain: steps(`Divide the distance by the time: ${u * n} ÷ ${n} = ${u}.`, `The car goes **${u}** miles each hour.`),
        });
      if (L === 2) {
        const p = r.int(2, 9);
        return num(`${n} notebooks cost \\$${p * n}. How much do ${n + 3} notebooks cost?`, p * (n + 3), {
          unit: 'dollars',
          hint: 'Find the price of one notebook first.',
          explain: steps(`One notebook: \\$${p * n} ÷ ${n} = \\$${p}.`, `${n + 3} notebooks: ${n + 3} × \\$${p} = \\$${p * (n + 3)}.`, `They cost **${p * (n + 3)}** dollars.`),
        });
      }
      const a1 = r.int(8, 16);
      const p1 = round(a1 * r.float(0.5, 1.2), 2);
      const a2 = r.int(5, 12);
      const p2 = round(a2 * r.float(0.5, 1.2), 2);
      const u1 = p1 / a1;
      const u2 = p2 / a2;
      if (Math.abs(u1 - u2) < 0.005)
        return num(`${a1} pens cost \\$${p1.toFixed(2)}. What is the price per pen? (to the nearest cent)`, round(u1, 2), {
          tol: 0.006,
          hint: 'Divide the total price by the number of pens.',
          explain: steps(`Price per pen = total price ÷ number of pens.`, `\\$${p1.toFixed(2)} ÷ ${a1} ≈ \\$${u1.toFixed(3)}.`, `To the nearest cent: **${round(u1, 2).toFixed(2)}** dollars.`),
        });
      const A = `${a1} for \\$${p1.toFixed(2)}`;
      const B = `${a2} for \\$${p2.toFixed(2)}`;
      const best = u1 < u2 ? A : B;
      return mc(`Which is the better deal: ${a1} pens for \\$${p1.toFixed(2)} or ${a2} pens for \\$${p2.toFixed(2)}?`, best, [best === A ? A : tag(A, 'unit-rate-total'), best === B ? B : tag(B, 'unit-rate-total'), tag('They are the same', 'unit-rate-total')], {
        keep: true,
        hint: 'Find the price of one pen in each offer, then compare.',
        explain: steps(`Offer 1: \\$${p1.toFixed(2)} ÷ ${a1} ≈ \\$${u1.toFixed(3)} per pen.`, `Offer 2: \\$${p2.toFixed(2)} ÷ ${a2} ≈ \\$${u2.toFixed(3)} per pen.`, `The lower price per pen is the better deal: **${best}**.`),
      });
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
      // Answer by doing: shade a percent of a 100-square grid.
      if (r.chance(0.4)) {
        const p2 = L === 1 ? r.int(1, 9) * 10 : r.pick([5, 15, 25, 35, 45, 55, 65, 75, 85, 95, 12, 38, 64]);
        return widgetQ(`Shade **${p2}%** of the grid.`, { w: 'grid', n: p2, pct: true }, {
          wrong: [[{ n: 100 - p2 }, 'other-part'], [{ n: p2 / 10 }, 'percent-point-shift'], [{ n: p2 * 10 }, 'percent-point-shift']],
          hint: 'The grid has 100 squares, and percent means "out of 100".',
          explain: steps(`${p2}% means ${p2} out of 100.`, `The grid has 100 squares, so shade ${p2} of them${p2 >= 10 ? `: ${Math.floor(p2 / 10)} full column${p2 >= 20 ? 's' : ''}${p2 % 10 ? ` and ${p2 % 10} more` : ''}` : ''}.`, `${p2}% = $${(p2 / 100).toFixed(2)}$ = **${p2}** squares.`),
        });
      }
      const p = r.pick([5, 10, 20, 25, 30, 40, 50, 60, 75, 80]);
      const w = r.pick([20, 40, 60, 80, 120, 200, 300, 400]);
      const part = (p * w) / 100;
      if (L === 1)
        return num(`What is ${p}% of ${w}?`, part, {
          hint: `${p}% means ${p} out of every 100. Write it as a decimal and multiply.`,
          explain: steps(`${p}% = $${n2(p / 100)}$.`, `$${n2(p / 100)} \\times ${w} = ${part}$.`, `${p}% of ${w} is **${part}**.`),
        });
      if (L === 2)
        return num(`${part} is what percent of ${w}?`, p, {
          unit: '%',
          hint: 'Divide the part by the whole, then write the result as a percent (× 100).',
          explain: steps(`$\\frac{${part}}{${w}} = ${n2(part / w)}$.`, `$${n2(part / w)} = ${p}\\%$, so ${part} is **${p}**% of ${w}.`),
        });
      return num(`${part} is ${p}% of what number?`, w, {
        hint: `If ${p}% of the number is ${part}, what is 1%? Then build up to 100%.`,
        explain: steps(`${p}% is ${part}, so 1% is ${part} ÷ ${p} = ${n2(part / p)}.`, `100% is ${n2(part / p)} × 100 = ${w}.`, `The number is **${w}**. Check: ${p}% of ${w} is ${part} ✓`),
      });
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
        return num(`How many $\\tfrac{1}{${b * k}}$s are in $\\tfrac{${a}}{${b}}$?`, a * k, {
          hint: `Write $\\tfrac{${a}}{${b}}$ with denominator ${b * k}. Each $\\tfrac{1}{${b * k}}$ is one piece.`,
          explain: steps(`Multiply top and bottom by ${k}: $\\tfrac{${a}}{${b}} = \\tfrac{${a * k}}{${b * k}}$.`, `That is ${a * k} pieces of size $\\tfrac{1}{${b * k}}$.`, `So **${a * k}** of them fit.`),
        });
      }
      if (L === 2) {
        const raw = `\\dfrac{${a * d}}{${b * c}}`;
        const simple = q.d === b * c && q.n === a * d ? '' : ` = ${q.tex()}`;
        return mc(`$\\dfrac{${a}}{${b}} \\div \\dfrac{${c}}{${d}} = \\,?$`, `$${q.tex()}$`, [tag(`$${new Frac(a * c, b * d).tex()}$`, 'frac-div-multiplied'), tag(`$${new Frac(b * c, a * d).tex()}$`, 'flip-wrong-fraction'), tag(`$${new Frac(b * d, a * c).tex()}$`, 'flip-wrong-fraction')], {
          hint: 'Keep the first fraction, flip the second, then multiply.',
          explain: steps(`Dividing by $\\tfrac{${c}}{${d}}$ is the same as multiplying by its reciprocal $\\tfrac{${d}}{${c}}$.`, `$\\dfrac{${a}}{${b}} \\times \\dfrac{${d}}{${c}} = ${raw}${simple}$.`, `So the quotient is $${q.tex()}$.`),
        });
      }
      const servings = new Frac((2 * a + 1) * d, 2 * c);
      return num(`A bag holds $${a}\\tfrac12$ cups of rice. Each serving is $\\tfrac{${c}}{${d}}$ cup. How many servings? (fraction or decimal)`, (a + 0.5) / (c / d), {
        tol: 0.02,
        hint: `Write $${a}\\tfrac12$ as an improper fraction, then divide by $\\tfrac{${c}}{${d}}$: flip it and multiply.`,
        explain: steps(`$${a}\\tfrac12 = \\tfrac{${2 * a + 1}}{2}$.`, `$\\tfrac{${2 * a + 1}}{2} \\div \\tfrac{${c}}{${d}} = \\tfrac{${2 * a + 1}}{2} \\times \\tfrac{${d}}{${c}} = ${servings.tex()}$.`, servings.d === 1 ? `That is exactly **${servings.n}** servings.` : `That is about **${fmt(round(servings.val, 2))}** servings.`),
      });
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
      const G = gcd(a, b);
      if (L === 1) {
        const da = divisors(a);
        const db = divisors(b);
        return num(`What is the GCF of ${a} and ${b}?`, G, {
          hint: 'List the factors of each number. Find the biggest one they share.',
          explain: steps(`Factors of ${a}: ${da.join(', ')}.`, `Factors of ${b}: ${db.join(', ')}.`, `The greatest factor in both lists is **${G}**.`),
        });
      }
      if (L === 2) {
        const x = r.int(3, 12);
        let y = r.int(3, 12);
        if (y === x) y = x + 1;
        const L2 = lcm(x, y);
        const big = Math.max(x, y);
        const small = Math.min(x, y);
        const mults = Array.from({ length: L2 / big }, (_, i) => big * (i + 1));
        return num(`What is the LCM of ${x} and ${y}?`, L2, {
          hint: 'Count by the larger number until you reach a multiple of the smaller one too.',
          explain: steps(`Multiples of ${big}: ${mults.join(', ')}.`, `The first one that ${small} also divides is ${L2}.`, `So the LCM is **${L2}**.`),
        });
      }
      const sp = smallestPrime(G);
      const wrong = [tag(`$${G}(${a} + ${b})$`, 'factor-not-divided'), tag(`$${G}(${a / G} + ${b})$`, 'factor-not-divided')];
      wrong.push(sp < G ? tag(`$${sp}(${a / sp} + ${b / sp})$`, 'factor-not-greatest') : tag(`$${G}(${a} + ${b / G})$`, 'factor-not-divided'));
      return mc(`Factor out the GCF: $${a} + ${b}$`, `$${G}(${a / G} + ${b / G})$`, wrong, {
        hint: 'Find the greatest common factor of the two numbers, then divide each term by it.',
        explain: steps(`The greatest common factor of ${a} and ${b} is ${G}.`, `${a} = ${G} × ${a / G} and ${b} = ${G} × ${b / G}.`, `So $${a} + ${b} = ${G}(${a / G} + ${b / G})$. Check: $${G} \\times ${a / G + b / G} = ${a + b}$ ✓`),
      });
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
      // Answer by doing: order integers.
      if (r.chance(0.4)) {
        let vals: number[] = [];
        for (let i = 0; i < 40; i++) {
          vals = r.sample([-9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7], L === 1 ? 4 : 5).sort((x, y) => x - y);
          if (vals.filter((v) => v < 0).length >= 2) break;
        }
        const txt = vals.map((v) => (v < 0 ? `−${-v}` : String(v)));
        return orderQ('Order from **least** to **greatest**.', txt, {
          ends: ['least', 'greatest'],
          wrong: [[orderBy(vals, (v) => Math.abs(v)), 'negative-magnitude'], [orderBy(vals, (v) => (v < 0 ? -1000 - v : v)), 'negative-magnitude']],
          hint: 'Picture a number line: numbers to the left are less. Which negative is farthest left?',
          explain: steps('On a number line, numbers get greater to the right.', `A negative number farther from 0 is farther left, so it is less: ${txt[0]} is the least.`, `Least to greatest: **${txt.join(', ')}**.`),
        });
      }
      const a = r.int(-15, 15) || -4;
      if (L === 1) {
        const lo = Math.floor(a / 5) * 5;
        return place(`Place **${a}** on the number line.`, a, -15, 15, {
          step: 1,
          labelEvery: 5,
          tol: 0.6,
          hint: a < 0 ? 'Negative numbers are to the left of 0. Count steps left from 0.' : 'Positive numbers are to the right of 0. Count steps right from 0.',
          explain: steps(`${a} is ${Math.abs(a)} units ${a < 0 ? 'left' : 'right'} of 0.`, a % 5 === 0 ? `It sits right on the labeled mark ${a}.` : `The labels go by 5s: ${a} is ${a - lo} step${a - lo > 1 ? 's' : ''} to the right of the mark ${lo}.`),
        });
      }
      if (L === 2) {
        // At least one number is negative, so the comparison is about signs.
        let b = a > 0 ? r.int(-15, -1) : r.int(-15, 15);
        if (b === a) b = a + r.pick([-3, 3]);
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const less = r.chance(0.5);
        const why =
          hi < 0 ? `Both are negative: ${lo} is ${-lo} units below 0 and ${hi} only ${-hi}, so ${lo} is farther left.` : hi === 0 ? 'A negative number is always less than 0.' : `Every negative number is less than every positive number.`;
        return mc(`Which is **${less ? 'less' : 'greater'}**: ${a} or ${b}?`, less ? lo : hi, [tag(less ? hi : lo, 'negative-magnitude')], {
          hint: 'Picture the number line. The number farther to the left is smaller.',
          explain: steps(`On the number line, ${lo} is to the left of ${hi}.`, why, `So **${less ? lo : hi}** is ${less ? 'less' : 'greater'}.`),
        });
      }
      const t1 = r.int(-20, -1);
      const t2 = r.int(1, 30);
      return num(`It is ${t1} °C at night and ${t2} °C at noon. How many degrees warmer is noon?`, t2 - t1, {
        unit: '°C',
        hint: 'Count up from the night temperature to 0, then from 0 to the noon temperature.',
        explain: steps(`From ${t1} °C up to 0 °C is ${-t1} degrees.`, `From 0 °C up to ${t2} °C is ${t2} degrees.`, `In all, noon is ${-t1} + ${t2} = **${t2 - t1}** degrees warmer.`),
      });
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
      if (L === 1)
        return num(`$|${a}| = \\,?$`, Math.abs(a), {
          hint: 'Absolute value is the distance from 0 on the number line. Distance is never negative.',
          explain: steps(`${a} is ${Math.abs(a)} units from 0 on the number line.`, `So $|${a}| = ${Math.abs(a)}$.`),
        });
      if (L === 2) {
        const b = r.int(-25, 25);
        return num(`$|${a}| + |${b}| = \\,?$`, Math.abs(a) + Math.abs(b), {
          hint: 'Find each absolute value first (each distance from 0), then add.',
          explain: steps(`$|${a}| = ${Math.abs(a)}$ and $|${b}| = ${Math.abs(b)}$.`, `$${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(a) + Math.abs(b)}$.`),
        });
      }
      const vals = r.sample([-12, -7, -3, 2, 5, 9, -20, 15], 4);
      const big = vals.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m));
      return mc('Which number has the **greatest** absolute value?', big, tags('abs-as-value', ...vals.filter((v) => v !== big)), {
        hint: 'Find how far each number is from 0. Ignore the signs.',
        explain: steps(`Distances from 0: ${vals.map((v) => `$|${v}| = ${Math.abs(v)}$`).join(', ')}.`, `The greatest distance is ${Math.abs(big)}, so **${big}** has the greatest absolute value.`),
      });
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
      // Answer by doing: plot a point in any quadrant.
      if (r.chance(0.45)) {
        const x2 = r.nz(-6, 6);
        let y2 = r.nz(-6, 6);
        if (Math.abs(y2) === Math.abs(x2)) y2 = y2 > 0 ? (y2 % 6) + 1 : -((-y2 % 6) + 1);
        if (Math.abs(y2) === Math.abs(x2)) y2 = -y2 > 0 ? -1 : 1;
        const quad = x2 > 0 ? (y2 > 0 ? 'I' : 'IV') : y2 > 0 ? 'II' : 'III';
        return graphQ(`Plot the point **(${x2}, ${y2})**.`, { g: 'points', pts: [[x2, y2]] }, {
          wrong: [[{ g: 'points', pts: [[-x2, y2]] }, 'coord-sign'], [{ g: 'points', pts: [[x2, -y2]] }, 'coord-sign'], [{ g: 'points', pts: [[y2, x2]] }, 'coord-swap']],
          hint: 'The first number moves left or right from the origin; the second moves down or up. Negative means left or down.',
          explain: steps('Start at the origin, (0, 0).', `x = ${x2}: move ${Math.abs(x2)} to the ${x2 < 0 ? 'left' : 'right'}. Then y = ${y2}: move ${Math.abs(y2)} ${y2 < 0 ? 'down' : 'up'}.`, `The point **(${x2}, ${y2})** is in Quadrant ${quad}.`),
        });
      }
      const x = r.nz(-9, 9);
      const y = r.nz(-9, 9);
      const quad = (sx: number, sy: number) => (sx > 0 && sy > 0 ? 'I' : sx < 0 && sy > 0 ? 'II' : sx < 0 ? 'III' : 'IV');
      const q = quad(x, y);
      if (L === 1) {
        // Both signs misread → the opposite quadrant (also what counting clockwise gives for II and IV).
        const opp = quad(-x, -y);
        return mc(`Which quadrant contains $(${x}, ${y})$?`, q, ['I', 'II', 'III', 'IV'].map((z) => (z === q ? z : tag(z, z === opp ? 'quadrant-order' : 'coord-sign'))), {
          keep: true,
          hint: 'Look at the signs. Is x positive (right) or negative (left)? Is y positive (up) or negative (down)?',
          explain: steps(`$x = ${x}$ is ${x > 0 ? 'positive: right of' : 'negative: left of'} the y-axis, and $y = ${y}$ is ${y > 0 ? 'positive: above' : 'negative: below'} the x-axis.`, `Signs (${x > 0 ? '+' : '−'}, ${y > 0 ? '+' : '−'}) put the point in quadrant **${q}** (counting counterclockwise from the top right).`),
        });
      }
      if (L === 2)
        return mc(`Reflect $(${x}, ${y})$ over the **x-axis**.`, `(${x}, ${-y})`, [tag(`(${-x}, ${y})`, 'reflect-wrong-axis'), tag(`(${-x}, ${-y})`, 'reflect-both-signs'), tag(`(${y}, ${x})`, 'reflect-swap')], {
          hint: 'A reflection over the x-axis flips the point up and down. Which coordinate changes?',
          explain: steps('Reflecting over the x-axis keeps the same x and moves the point to the other side of the axis.', `So $y = ${y}$ becomes $${-y}$, and x stays $${x}$.`, `The image is **(${x}, ${-y})**.`),
        });
      const x2r = r.nz(-9, 9);
      const x2 = x2r === x ? x + 3 : x2r;
      const dist = Math.abs(x2 - x);
      return num(`Distance from $(${x}, ${y})$ to $(${x2}, ${y})$?`, dist, {
        unit: 'units',
        hint: 'The y-coordinates match, so the points are on a horizontal line. How far apart are the x-coordinates?',
        explain: steps(`Same y, so count along the x-direction from ${x} to ${x2}.`, x * x2 < 0 ? `They are on opposite sides of the y-axis: ${Math.abs(x)} + ${Math.abs(x2)} = ${dist}.` : `$|${x2} - ${P(x)}| = ${dist}$.`, `The distance is **${dist}** units.`),
      });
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
      if (L <= 2) {
        const partial: string[] = [];
        for (let i = 1, acc = b; i < e; i++, acc *= b) partial.push(`${acc} × ${b} = ${acc * b}`);
        return num(`$${b}^{${e}} = \\,?$`, b ** e, {
          hint: `The exponent ${e} tells how many ${b}s to multiply together.`,
          explain: steps(`$${b}^{${e}} = ${Array(e).fill(b).join(' \\times ')}$ (${e} factors of ${b}, not ${b} × ${e}).`, `Multiply step by step: ${partial.join(', then ')}.`, `So $${b}^{${e}}$ = **${b ** e}**.`),
        });
      }
      const a = r.int(2, 5);
      return num(`$${a} + ${b}^2 \\times 2 = \\,?$`, a + b * b * 2, {
        hint: 'Order of operations: exponents first, then multiply, then add.',
        explain: steps(`Exponent first: $${b}^2 = ${b * b}$.`, `Multiply: $${b * b} \\times 2 = ${2 * b * b}$.`, `Add: $${a} + ${2 * b * b} = ${a + 2 * b * b}$.`),
      });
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
      // Answer by doing: write the expression.
      if (r.chance(0.4)) {
        const a2 = r.int(2, 9);
        let b2 = r.int(2, 9);
        if (b2 === a2) b2 = a2 === 9 ? 8 : a2 + 1;
        const forms: [string, string, [string, 'words-grouping' | 'words-swap-numbers' | 'words-operation' | 'less-than-order' | 'power-as-product'][], string][] = [
          [`${b2} more than ${a2} times a number $n$`, `${a2}n+${b2}`, [[`${a2}(n+${b2})`, 'words-grouping'], [`${b2}n+${a2}`, 'words-swap-numbers']], `"${a2} times $n$" is $${a2}n$; "${b2} more than" adds ${b2} after that.`],
          [`${b2} less than ${a2} times a number $n$`, `${a2}n-${b2}`, [[`${b2}-${a2}n`, 'less-than-order'], [`${a2}(n-${b2})`, 'words-grouping']], `"${a2} times $n$" is $${a2}n$; "${b2} less than" takes ${b2} away from it, so $${a2}n$ comes first.`],
          [`${a2} times the sum of a number $n$ and ${b2}`, `${a2}(n+${b2})`, [[`${a2}n+${b2}`, 'words-grouping'], [`${a2}+n+${b2}`, 'words-operation']], `"The sum of $n$ and ${b2}" is $n + ${b2}$, and it is multiplied as a whole, so it needs brackets.`],
          [`twice a number $n$, plus ${b2}`, `2n+${b2}`, [[`n^2+${b2}`, 'power-as-product'], [`2(n+${b2})`, 'words-grouping']], `"Twice $n$" is $2n$ (not $n^2$), and then ${b2} is added.`],
        ];
        const [words, ans, wrongs, why] = r.pick(forms);
        return exprQ(`Write an expression for: **${words}**.`, ans, {
          vars: ['n'],
          wrong: wrongs,
          hint: 'Find the operation that happens first in the words. Does any part need brackets?',
          explain: steps(why, `So the expression is **$${ans}$** (any equivalent form is right).`),
        });
      }
      const a = r.int(2, 9);
      const b = r.int(1, 12);
      const x = r.int(1, 10);
      if (L === 1)
        return num(`Evaluate $${a}x + ${b}$ when $x = ${x}$.`, a * x + b, {
          hint: `Replace x with ${x}. Multiply before you add.`,
          explain: steps(`Substitute: $${a}(${x}) + ${b}$.`, `Multiply: $${a} \\times ${x} = ${a * x}$.`, `Add: $${a * x} + ${b} = ${a * x + b}$.`),
        });
      if (L === 2) {
        const opts: [string, string, ReturnType<typeof tag>[], string, string[]][] = [
          [`${b} more than ${a} times a number`, `$${a}n + ${b}$`, [tag(`$${a}(n + ${b})$`, 'words-grouping'), tag(`$${b}n + ${a}$`, 'words-swap-numbers'), tag(`$${a} + ${b}n$`, 'words-swap-numbers')], `"${b} more than" means add ${b} at the end. What gets multiplied by ${a}?`, [`"${a} times a number" is $${a}n$.`, `"${b} more than" that adds ${b}: $${a}n + ${b}$.`]],
          [`${a} times the sum of a number and ${b}`, `$${a}(n + ${b})$`, [tag(`$${a}n + ${b}$`, 'words-grouping'), tag(`$${a} + n + ${b}$`, 'words-operation'), tag(`$${b}(n + ${a})$`, 'words-swap-numbers')], '"The sum of" makes one group. What happens to that whole group?', [`"The sum of a number and ${b}" is one group: $(n + ${b})$.`, `"${a} times" multiplies the whole group: $${a}(n + ${b})$.`]],
          [`${b} less than a number squared`, `$n^2 - ${b}$`, [tag(`$${b} - n^2$`, 'less-than-order'), tag(`$(n - ${b})^2$`, 'words-grouping'), tag(`$2n - ${b}$`, 'power-as-product')], `"Squared" means times itself. "${b} less than" something starts with that something and takes ${b} away.`, ['"A number squared" is $n^2$, which means $n \\times n$ (not $2n$).', `"${b} less than" it takes ${b} away from $n^2$: $n^2 - ${b}$.`]],
          [`the quotient of a number and ${a}, minus ${b}`, `$\\frac{n}{${a}} - ${b}$`, [tag(`$\\frac{${a}}{n} - ${b}$`, 'words-swap-numbers'), tag(`$\\frac{n - ${b}}{${a}}$`, 'words-grouping'), tag(`$${a}n - ${b}$`, 'words-operation')], `"The quotient of a number and ${a}" is a division. What happens after you divide?`, [`"The quotient of a number and ${a}" is the number divided by ${a}: $\\frac{n}{${a}}$.`, `"Minus ${b}" subtracts after dividing: $\\frac{n}{${a}} - ${b}$.`]],
        ];
        const [w, c, ws, hint, ex] = r.pick(opts);
        return mc(`Which expression means "${w}"?`, c, ws, { hint, explain: steps(...ex) });
      }
      const y = r.int(2, 6);
      return num(`Evaluate $x^2 - ${a}y$ when $x = ${x}$ and $y = ${y}$.`, x * x - a * y, {
        hint: 'Substitute both values. Square x first, then multiply, then subtract.',
        explain: steps(`Substitute: $${x}^2 - ${a}(${y})$.`, `$${x}^2 = ${x * x}$ and $${a} \\times ${y} = ${a * y}$.`, `$${x * x} - ${a * y} = ${x * x - a * y}$.`),
      });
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
      // Answer by doing: write an equivalent expression in a required form.
      if (r.chance(0.4)) {
        if (r.chance(0.5)) {
          const a2 = r.int(2, 9);
          const b2 = r.int(1, 9);
          const ans = `${a2}x+${a2 * b2}`;
          return exprQ(`Write $${a2}(x + ${b2})$ without brackets.`, ans, {
            form: 'expanded',
            wrong: [[`${a2}x+${b2}`, 'distribute-first-term'], [`${a2 + a2 * b2}x`, 'combine-unlike-terms']],
            hint: `Multiply ${a2} by each term inside the brackets.`,
            explain: steps(`Distribute: $${a2} \\cdot x + ${a2} \\cdot ${b2}$.`, `$= ${a2}x + ${a2 * b2}$.`, `So the answer is **$${a2}x + ${a2 * b2}$**.`),
          });
        }
        const g2 = r.int(2, 6);
        let m2 = r.int(2, 7);
        let c2 = r.int(1, 9);
        while (gcd(m2, c2) !== 1) c2 = c2 === 9 ? 1 : c2 + 1;
        if (m2 === 1) m2 = 2;
        return exprQ(`Factor out the greatest common factor: $${g2 * m2}x + ${g2 * c2}$.`, `${g2}(${m2}x+${c2})`, {
          form: 'factored',
          wrong: [[`${g2}(${m2}x+${g2 * c2})`, 'factor-not-divided'], [`${g2}(${g2 * m2}x+${c2})`, 'factor-not-divided']],
          hint: `What is the greatest number that divides both ${g2 * m2} and ${g2 * c2}?`,
          explain: steps(`The GCF of ${g2 * m2} and ${g2 * c2} is ${g2}.`, `Divide each term by ${g2}: $${g2 * m2}x \\div ${g2} = ${m2}x$ and $${g2 * c2} \\div ${g2} = ${c2}$.`, `So $${g2 * m2}x + ${g2 * c2} =$ **$${g2}(${m2}x + ${c2})$**.`),
        });
      }
      const a = r.int(2, 9);
      const b = r.int(1, 9);
      if (L === 1)
        return mc(`Expand $${a}(x + ${b})$`, `$${a}x + ${a * b}$`, [tag(`$${a}x + ${b}$`, 'distribute-first-term'), tag(`$x + ${a * b}$`, 'distribute-first-term'), tag(`$${a + b}x$`, 'combine-unlike-terms')], {
          hint: 'The number outside multiplies every term inside the parentheses.',
          explain: steps(`$${a} \\times x = ${a}x$.`, `$${a} \\times ${b} = ${a * b}$.`, `So $${a}(x + ${b}) = ${a}x + ${a * b}$.`),
        });
      if (L === 2) {
        const c = r.int(2, 9);
        const d = r.int(1, 9);
        return mc(`Simplify $${a}x + ${b} + ${c}x + ${d}$`, `$${expr([a + c, 'x'], [b + d, ''])}$`, [tag(`$${a + b + c + d}x$`, 'combine-unlike-terms'), tag(`$${expr([a + c, 'x'], [b * d, ''])}$`, 'combine-by-multiplying'), tag(`$${expr([a * c, 'x'], [b + d, ''])}$`, 'combine-by-multiplying')], {
          hint: 'Group the x-terms together and the number terms together. Only like terms combine.',
          explain: steps(`x-terms: $${a}x + ${c}x = ${a + c}x$.`, `Numbers: $${b} + ${d} = ${b + d}$.`, `Together: $${a + c}x + ${b + d}$. The x-term and the number stay separate.`),
        });
      }
      const g = r.int(2, 6);
      const p = r.int(2, 7);
      const q = r.int(1, 7);
      const A = g * p;
      const B = g * q;
      const G = gcd(A, B);
      const inner = (f: number) => `${coef(A / f)}x + ${B / f}`;
      const sp = smallestPrime(G);
      const wrong = [tag(`$${G}(${coef(A / G)}x + ${B})$`, 'factor-not-divided'), tag(`$${G}x(${A / G} + ${B / G})$`, 'factor-not-common')];
      wrong.push(sp < G ? tag(`$${sp}(${inner(sp)})$`, 'factor-not-greatest') : tag(`$${G}(${A}x + ${B / G})$`, 'factor-not-divided'));
      return mc(`Factor $${A}x + ${B}$ completely.`, `$${G}(${inner(G)})$`, wrong, {
        hint: 'Find the greatest common factor of the two coefficients. Does every term have an x?',
        explain: steps(`The greatest common factor of ${A} and ${B} is ${G}; only the first term has an x, so x stays inside.`, `Divide each term by ${G}: $${A}x \\div ${G} = ${coef(A / G)}x$ and $${B} \\div ${G} = ${B / G}$.`, `So $${A}x + ${B} = ${G}(${inner(G)})$.`),
      });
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
      if (L === 1)
        return num(`Solve: $x + ${a} = ${x + a}$`, x, {
          hint: `Undo the + ${a}: take ${a} away from both sides to keep the balance.`,
          explain: steps(`Subtract ${a} from both sides: $x = ${x + a} - ${a}$.`, `$x = ${x}$. Check: $${x} + ${a} = ${x + a}$ ✓`),
        });
      if (L === 2)
        return num(`Solve: $${a}x = ${a * x}$`, x, {
          hint: `${a}x means ${a} times x. Undo the multiplying by dividing both sides by ${a}.`,
          explain: steps(`Divide both sides by ${a}: $x = ${a * x} \\div ${a}$.`, `$x = ${x}$. Check: $${a} \\times ${x} = ${a * x}$ ✓`),
        });
      if (r.chance(0.5))
        return num(`Solve: $\\dfrac{x}{${a}} = ${x}$`, a * x, {
          hint: `x is divided by ${a}. Undo it by multiplying both sides by ${a}.`,
          explain: steps(`Multiply both sides by ${a}: $x = ${x} \\times ${a}$.`, `$x = ${a * x}$. Check: $${a * x} \\div ${a} = ${x}$ ✓`),
        });
      return num(`Solve: $x - ${a} = ${x - a}$`, x, {
        hint: `Undo the − ${a} by adding ${a} to both sides.`,
        explain: steps(`Add ${a} to both sides: $x = ${x - a} + ${a}$.`, `$x = ${x}$. Check: $${x} - ${a} = ${x - a}$ ✓`),
      });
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
        const [w, s] = r.pick([
          ['at least', '\\ge'],
          ['at most', '\\le'],
          ['more than', '>'],
          ['less than', '<'],
        ]);
        const up = (t: string) => t === '>' || t === '\\ge';
        const strict = s === '>' || s === '<';
        return mc(`"A number $x$ is ${w} ${c}" is written as…`, `$x ${s} ${c}$`, ['<', '\\le', '>', '\\ge'].map((t) => (t === s ? `$x ${t} ${c}$` : tag(`$x ${t} ${c}$`, up(t) === up(s) ? 'inequality-endpoint' : 'inequality-direction'))), {
          keep: true,
          hint: 'Ask two questions: bigger or smaller than the number? And does the number itself count?',
          explain: steps(`"${w}" means ${up(s) ? 'greater' : 'less'} than ${c}${strict ? `, with ${c} itself left out` : `, and ${c} itself counts`}.`, `So it is written $x ${s} ${c}$.`),
        });
      }
      if (L === 2) {
        const test = c + r.pick([-2, -1, 0, 1, 2]);
        const ok = test > c;
        const why = test === c ? 'inequality-endpoint' : test < 0 && c < 0 ? 'negative-magnitude' : 'test-point';
        return mc(`Is $x = ${test}$ a solution of $x > ${c}$?`, ok ? 'Yes' : 'No', ['Yes', 'No'].map((v) => (v === (ok ? 'Yes' : 'No') ? v : tag(v, why))), {
          keep: true,
          hint: `Substitute ${test} for x. Is the statement true?`,
          explain: steps(`Substitute: is $${test} > ${c}$?`, ok ? `Yes: ${test} is to the right of ${c} on the number line, so it is greater.` : test === c ? `No: ${test} equals ${c}, and "greater than" leaves the number itself out.` : `No: ${test} is to the left of ${c} on the number line, so it is smaller.`),
        });
      }
      return place(`Show where the solutions of $x \\ge ${c}$ **begin** (the endpoint).`, c, -10, 15, {
        step: 1,
        labelEvery: 5,
        tol: 0.6,
        hint: 'The solutions start at the number in the inequality. "Or equal to" means that number is included.',
        explain: steps(`$x \\ge ${c}$ includes ${c} and every number to its right.`, `So the solutions begin at **${c}**, drawn with a closed circle.`),
      });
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
          ['Your pay depends on the hours you work. Which is the **independent** variable?', 'hours worked', ['pay', 'both', 'neither'], 'You choose the hours; the pay responds to them.'],
          ['Plant height changes with days of sunlight. Which is the **dependent** variable?', 'plant height', ['days of sunlight', 'both', 'neither'], 'The height responds to the days of sunlight.'],
          ['The cost of a pizza order depends on the number of pizzas. Which is the **dependent** variable?', 'total cost', ['number of pizzas', 'both', 'neither'], 'The cost responds to how many pizzas you order.'],
          ['A candle gets shorter the longer it burns. Which is the **independent** variable?', 'time burning', ['candle height', 'both', 'neither'], 'Time passes on its own; the height responds to it.'],
          ['Distance traveled depends on driving time. Which goes on the **horizontal** axis?', 'driving time', ['distance traveled', 'either one', 'neither'], 'Driving time is independent, and the independent variable goes on the horizontal axis.'],
        ] as [string, string, string[], string][]);
        return mc(q[0], q[1], tags('dependent-independent', ...q[2]), {
          keep: true,
          hint: 'Ask: which quantity changes because of the other one? That one is dependent.',
          explain: steps(q[3], `So the answer is **${q[1]}**.`),
        });
      }
      if (L === 2)
        return num(`Earnings $e = ${k}h$. How much for $h = 7$ hours?`, 7 * k, {
          unit: 'dollars',
          hint: 'Substitute 7 for h and multiply.',
          explain: steps(`$e = ${k} \\times 7$.`, `$e = ${7 * k}$, so you earn **${7 * k}** dollars.`),
        });
      const b = r.int(1, 20);
      return mc(`Table: x = 1, 2, 3 → y = ${k + b}, ${2 * k + b}, ${3 * k + b}. Which equation fits?`, `$y = ${k}x + ${b}$`, [tag(`$y = ${k}x + ${k + b}$`, 'intercept-first-value'), tag(`$y = ${k + b}x$`, 'linear-one-row'), tag(`$y = ${b}x + ${k}$`, 'slope-intercept-swap')], {
        hint: 'How much does y change each time x goes up by 1? Then find y when x would be 0.',
        explain: steps(`Each step in x adds ${k} to y, so the rate is ${k}.`, `Going back one step from x = 1 gives y = ${k + b} − ${k} = ${b} at x = 0.`, `So $y = ${k}x + ${b}$. Check x = 2: $${k}(2) + ${b} = ${2 * k + b}$ ✓`),
      });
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
      if (L === 1)
        return num(`Area of a parallelogram with base ${b} cm and height ${h} cm?`, b * h, {
          unit: 'cm²',
          hint: 'Cut off a triangle and slide it over: the parallelogram becomes a rectangle with the same base and height.',
          explain: steps('Area of a parallelogram = base × height.', `$${b} \\times ${h} = ${b * h}$, so the area is **${b * h}** cm².`),
        });
      if (L === 2)
        return num(`Area of a triangle with base ${b} m and height ${h} m?`, (b * h) / 2, {
          unit: 'm²',
          hint: 'A triangle is half of a parallelogram with the same base and height.',
          explain: steps('Area of a triangle = ½ × base × height.', `$\\tfrac12 \\times ${b} \\times ${h} = \\tfrac12 \\times ${b * h} = ${n2((b * h) / 2)}$.`, `The area is **${fmt((b * h) / 2)}** m².`),
        });
      const b2 = r.int(2, 14);
      return num(`Area of a trapezoid with bases ${b} and ${b2} ft and height ${h} ft?`, ((b + b2) * h) / 2, {
        unit: 'ft²',
        hint: 'Two copies of a trapezoid make a parallelogram. Average the two bases, then multiply by the height.',
        explain: steps('Area of a trapezoid = ½ × (base 1 + base 2) × height.', `$\\tfrac12 \\times (${b} + ${b2}) \\times ${h} = \\tfrac12 \\times ${b + b2} \\times ${h}$.`, `$= ${n2(((b + b2) * h) / 2)}$, so the area is **${fmt(((b + b2) * h) / 2)}** ft².`),
      });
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
      if (L === 1)
        return num(`Surface area of a cube with edge ${l} cm?`, 6 * l * l, {
          unit: 'cm²',
          hint: 'Unfold the cube: its net has 6 identical squares.',
          explain: steps(`One face: $${l} \\times ${l} = ${l * l}$ cm².`, `Six faces: $6 \\times ${l * l} = ${6 * l * l}$ cm².`),
        });
      if (L === 2)
        return num(`Surface area of a ${l} × ${w} × ${h} box?`, 2 * (l * w + l * h + w * h), {
          unit: 'units²',
          hint: 'A box has 3 pairs of matching faces: top and bottom, front and back, left and right.',
          explain: steps(`Face areas: $${l} \\times ${w} = ${l * w}$, $${l} \\times ${h} = ${l * h}$ and $${w} \\times ${h} = ${w * h}$.`, `Each face has a matching partner: $2(${l * w} + ${l * h} + ${w * h}) = ${2 * (l * w + l * h + w * h)}$.`),
        });
      const s = r.int(3, 10);
      const sl = r.int(4, 12);
      return num(`A square pyramid has base edge ${s} and each triangular face has height ${sl}. Surface area?`, s * s + (4 * (s * sl)) / 2, {
        hint: 'The net is one square base and four identical triangles.',
        explain: steps(`Base: $${s}^2 = ${s * s}$.`, `Each triangle: $\\tfrac12 \\times ${s} \\times ${sl} = ${n2((s * sl) / 2)}$; four of them make $${2 * s * sl}$.`, `Total: $${s * s} + ${2 * s * sl} = ${s * s + 2 * s * sl}$.`),
      });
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
      return mc('Which is a **statistical** question?', yes, tags('stat-question', ...no), {
        hint: 'Would asking different people, or measuring different things, give different answers?',
        explain: steps(`"${yes}" collects many different answers, so it expects variability.`, 'Each of the others has a single answer, so it is not a statistical question.'),
      });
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
      const total = sum + fix;
      const mean = total / n;
      const med = median(d);
      const shown = r.shuffle(d.slice());
      const list = shown.join(', ');
      if (L === 1)
        return num(`Find the **mean** of: ${list}`, mean, {
          hint: 'Add all the values, then share the total equally: divide by how many values there are.',
          explain: steps(`Sum: ${shown.join(' + ')} = ${total}.`, `There are ${n} values: ${total} ÷ ${n} = **${fmt(mean)}**.`),
        });
      if (L === 2)
        return num(`Find the **median** of: ${list}`, med, {
          hint: 'Put the values in order first. The median is the middle one, or halfway between the two middle ones.',
          explain: steps(`In order: ${d.join(', ')}.`, n % 2 ? `With ${n} values the middle one is value number ${(n + 1) / 2}: **${med}**.` : `The two middle values are ${d[n / 2 - 1]} and ${d[n / 2]}; halfway between them is **${fmt(med)}**.`),
        });
      const newMean = (total + 100) / (n + 1);
      const newMed = median([...d, 100]);
      return mc(`Data: ${list}. If you add an outlier of 100, which changes more?`, 'the mean', tags('mean-median-outlier', 'the median', 'neither', 'they change equally'), {
        hint: 'The mean uses every value in its sum. The median only cares about the middle position.',
        explain: steps(`The mean goes from ${fmt(mean)} to $\\frac{${total} + 100}{${n + 1}} \\approx ${n2(round(newMean, 1))}$.`, newMed === med ? `The median stays at ${fmt(med)}: the middle of the ordered list barely moves.` : `The median only moves from ${fmt(med)} to ${fmt(newMed)}: the middle of the ordered list shifts half a place.`, 'So **the mean** changes more.'),
      });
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
      if (L === 1)
        return num(`Find the **range**: ${list}`, d[6] - d[0], {
          hint: 'Range = greatest value − least value.',
          explain: steps(`Greatest value: ${d[6]}. Least value: ${d[0]}.`, `Range: ${d[6]} − ${d[0]} = **${d[6] - d[0]}**.`),
        });
      if (L === 2) {
        // Eight values split cleanly into a lower half and an upper half of four each.
        const e = Array.from({ length: 8 }, () => r.int(1, 30)).sort((a, b) => a - b);
        const q1 = (e[1] + e[2]) / 2;
        const q3 = (e[5] + e[6]) / 2;
        return num(`Eight values in order: ${e.join(', ')}. Q1 (the median of the lower half) is ${fmt(q1)}. What is Q3?`, q3, {
          hint: 'Q3 is the median of the upper half: the four values above the middle.',
          explain: steps(`Upper half: ${e.slice(4).join(', ')}.`, `Its two middle values are ${e[5]} and ${e[6]}, so Q3 = (${e[5]} + ${e[6]}) ÷ 2 = **${fmt(q3)}**.`),
        });
      }
      const e = [r.int(2, 6), r.int(6, 10), r.int(10, 14), r.int(14, 18)];
      const m = e.reduce((a, b) => a + b, 0) / 4;
      const devs = e.map((v) => Math.abs(v - m));
      const mad = devs.reduce((a, b) => a + b, 0) / 4;
      return num(`Data: ${e.join(', ')} (mean ${fmt(m)}). Find the mean absolute deviation.`, mad, {
        tol: 0.01,
        hint: 'Find how far each value is from the mean, then average those distances.',
        explain: steps(`Distances from ${fmt(m)}: ${devs.map((v) => fmt(v)).join(', ')}.`, `Their sum is ${fmt(devs.reduce((a, b) => a + b, 0))}; divide by 4.`, `MAD = **${fmt(mad)}**.`),
      });
    },
  }),
];

export default concepts;
