/** Grade 5 — Decimal Dunes. Stage 2 (Builder), bridging to abstraction. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, fracBar, tag, tags, steps, widgetQ, orderQ, orderBy, graphQ } from '../../challenges/problem';
import { Frac, fmt, round, lcm } from '../../core/frac';
import type { Concept } from '../types';

const frac = (n: number, d: number) => `\\frac{${n}}{${d}}`;

/** Rename a/b and c/d over their least common denominator. */
function rename(a: number, b: number, c: number, d: number) {
  const L = lcm(b, d);
  const A = (a * L) / b;
  const C = (c * L) / d;
  return { L, A, C, text: `Use the common denominator ${L}: $${frac(a, b)} = ${frac(A, L)}$ and $${frac(c, d)} = ${frac(C, L)}$.` };
}

const concepts: Concept[] = [
  def({
    id: 'g5-orderops',
    title: 'Order of Operations',
    grade: 5,
    domain: 'alg',
    std: ['5.OA.A.1', '5.OA.A.2'],
    prereqs: ['g4-multidigit', 'g3-twostep'],
    related: ['g6-expressions'],
    summary: 'Evaluate expressions with parentheses, brackets and braces, and write expressions from words.',
    bigIdea: 'Everyone must agree on **which step comes first**, or the same expression would mean different things.',
    hook: '🧮 Two friends calculate $3 + 4 \\times 2$. One gets 14, the other gets 11. They can’t both be right… who is?',
    lenses: [
      story('The Grocery Order', 'You buy 3 apples and 4 bags with 2 oranges each. Fruit = $3 + 4 \\times 2$. The bags must be counted first: $3 + 8 = 11$. Multiplying first matches the real situation!'),
      visual('Parentheses Are Boxes', 'Anything inside ( ) happens first, like opening a box before using what’s inside. $(3 + 4) \\times 2 = 14$: now the 3 and 4 are grouped.'),
      symbol('The Agreement', '1. Grouping symbols $( )\\ [\\ ]\\ \\{\\ \\}$\n2. Multiply and divide (left to right)\n3. Add and subtract (left to right)'),
      model('Words to Expressions', '"Add 8 and 7, then multiply by 2" → $2 \\times (8 + 7)$. "Three times as large as 18932 + 921" → $3 \\times (18932 + 921)$, three times bigger without even calculating!'),
    ],
    realWorld: ['Calculating a bill with tax and discounts', 'Spreadsheet formulas', 'Programming calculators'],
    explore: [W('machine', { mode: 'rule', m: 2, b: 3 })],
    gen: (r, L) => {
      // Answer by doing: put the steps in the right order (a Parsons problem).
      if (r.chance(0.4)) {
        const a2 = r.int(2, 9);
        const b2 = r.int(2, 6);
        const c2 = r.int(2, 6);
        const e2 = r.int(1, 4);
        if (L < 3) {
          const bc = b2 * c2;
          return orderQ(`Put the steps for $${a2} + ${b2} \\times ${c2} - ${e2}$ in order.`, [`Multiply: $${b2} \\times ${c2} = ${bc}$`, `Add: $${a2} + ${bc} = ${a2 + bc}$`, `Subtract: $${a2 + bc} - ${e2} = ${a2 + bc - e2}$`], {
            ends: ['first', 'last'],
            wrong: [[[1, 0, 2], 'order-ops-left-right']],
            hint: 'Multiplication and division come before addition and subtraction.',
            explain: steps('Multiply and divide first, from left to right.', 'Then add and subtract from left to right.', `So: multiply, add, subtract. The value is **${a2 + bc - e2}**.`),
          });
        }
        const s2 = a2 + b2;
        const sq = e2 * e2;
        return orderQ(`Put the steps for $(${a2} + ${b2}) \\times ${c2} - ${e2}^2$ in order. (Two steps can go either way.)`, [`Brackets: $${a2} + ${b2} = ${s2}$`, `Exponent: $${e2}^2 = ${sq}$`, `Multiply: $${s2} \\times ${c2} = ${s2 * c2}$`, `Subtract: $${s2 * c2} - ${sq} = ${s2 * c2 - sq}$`], {
          rank: [0, 0, 1, 2],
          ends: ['first', 'last'],
          wrong: [[[2, 0, 1, 3], 'order-ops-left-right'], [[0, 2, 3, 1], 'order-ops-left-right']],
          hint: 'Brackets and exponents first; then multiply; add and subtract last.',
          explain: steps('Work out brackets and exponents first: they do not depend on each other, so either can go first.', `Then multiply: $${s2} \\times ${c2} = ${s2 * c2}$.`, `Subtract last. The value is **${s2 * c2 - sq}**.`),
        });
      }
      const a = r.int(2, 9);
      const b = r.int(2, 9);
      const c = r.int(2, 9);
      if (L === 1) {
        const ans = a + b * c;
        // Leave out a wrong form that happens to give the same number (for example a + b + c when b = c = 2).
        const wrong = [tag((a + b) * c, 'order-ops-left-right'), tag(a * b + c, 'order-ops-left-right'), tag(a + b + c, 'mult-as-add')].filter((x) => x.v !== ans);
        return mc(`$${a} + ${b} \\times ${c} = \\,?$`, ans, wrong, {
          hint: 'Multiply before you add.',
          explain: steps(`Multiply first: $${b} \\times ${c} = ${b * c}$.`, `Then add: $${a} + ${b * c} = ${ans}$.`, `The answer is **${ans}**.`),
        });
      }
      if (L === 2) {
        const v = (a + b) * c - a;
        return num(`$(${a} + ${b}) \\times ${c} - ${a} = \\,?$`, v, {
          hint: 'Parentheses first, then multiply, then subtract.',
          explain: steps(`Parentheses: $${a} + ${b} = ${a + b}$.`, `Multiply: $${a + b} \\times ${c} = ${(a + b) * c}$.`, `Subtract: $${(a + b) * c} - ${a} = ${v}$. The answer is **${v}**.`),
        });
      }
      const d = r.int(2, 5);
      const v = a + b * (c + 1);
      return num(`$${a * d} \\div ${d} + [${b} \\times (${c} + 1)] = \\,?$`, v, {
        hint: 'Work from the inside out: parentheses, then brackets. Divide before you add.',
        explain: steps(`Parentheses: $${c} + 1 = ${c + 1}$.`, `Brackets: $${b} \\times ${c + 1} = ${b * (c + 1)}$.`, `Divide: $${a * d} \\div ${d} = ${a}$.`, `Add: $${a} + ${b * (c + 1)} = ${v}$. The answer is **${v}**.`),
      });
    },
  }),

  def({
    id: 'g5-patterns',
    title: 'Patterns & Ordered Pairs',
    grade: 5,
    domain: 'func',
    std: ['5.OA.B.3'],
    prereqs: ['g4-patterns', 'g5-coord'],
    related: ['g6-depvar'],
    summary: 'Generate two patterns from two rules, form ordered pairs, and graph them.',
    bigIdea: 'Two patterns side by side create a **relationship**: when one adds 3, the other adds 6, so it is always double.',
    hook: '🐶 Puppy A gains 3 lbs a month, Puppy B gains 6 lbs a month. If you plot their weights, what shape appears?',
    lenses: [
      hands('Function Machine', 'Feed inputs into the machine and watch outputs appear in a table and as points on a graph.', 0),
      pattern('Compare the Columns', 'Rule A: 0, 3, 6, 9… Rule B: 0, 6, 12, 18… Each B term is **twice** the A term. Pairs: (0, 0), (3, 6), (6, 12).'),
      visual('Points Line Up', 'Graph the pairs on a coordinate plane: they fall on a **straight line** through the origin.', 1),
      symbol('Ordered Pairs', 'Write $(x, y)$: first number from rule A, second from rule B. Here $y = 2x$.'),
    ],
    realWorld: ['Comparing savings plans', 'Recipe scaling tables', 'Distance-time tables for two runners'],
    explore: [W('machine', { mode: 'rule', m: 2, b: 0 }), W('coord', { mode: 'plot' }, '📍 Plot Pairs')],
    gen: (r, L) => {
      // Answer by doing: plot the pairs two rules make.
      if (r.chance(0.4)) {
        const a2 = r.int(1, 2);
        const k2 = r.int(2, 3);
        const pts: [number, number][] = [0, 1, 2].map((i) => [i * a2, i * a2 * k2]);
        return graphQ(`Rule A starts at 0 and adds ${a2}. Rule B starts at 0 and adds ${a2 * k2}. Plot the first three pairs (A, B).`, { g: 'points', pts }, {
          view: { x0: 0, x1: 8, y0: 0, y1: 12 },
          wrong: [[{ g: 'points', pts: pts.map(([x, y]) => [y, x] as [number, number]) }, 'coord-swap'], [{ g: 'points', pts: pts.map(([x]) => [x, x + k2] as [number, number]) }, 'add-vs-multiply-rule']],
          hint: 'List both rules side by side: the 1st terms make the 1st pair, the 2nd terms the 2nd pair.',
          explain: steps(`Rule A: 0, ${a2}, ${2 * a2}. Rule B: 0, ${a2 * k2}, ${2 * a2 * k2}.`, `Pair the terms in the same place: ${pts.map(([x, y]) => `(${x}, ${y})`).join(', ')}.`, `Each B term is ${k2} times its A term, so the points line up from (0, 0): **${pts.map(([x, y]) => `(${x}, ${y})`).join(', ')}**.`),
        });
      }
      const a = r.int(2, 5);
      const k = r.int(2, 4);
      const A = [0, a, 2 * a, 3 * a];
      const B = A.map((x) => x * k);
      if (L === 1)
        return num(`Rule A: start 0, add ${a}. Rule B: start 0, add ${a * k}. What is the 5th term of Rule B?`, 4 * a * k, {
          hint: 'The 1st term is 0, so the 5th term is 4 jumps later.',
          explain: steps(`Rule B goes 0, ${a * k}, ${2 * a * k}, ${3 * a * k}, ${4 * a * k}.`, `That is 4 jumps of ${a * k}: $4 \\times ${a * k} = ${4 * a * k}$.`, `The 5th term is **${4 * a * k}**.`),
        });
      if (L === 2)
        return mc(`Rule A: ${A.join(', ')}. Rule B: ${B.join(', ')}. How do B terms relate to A terms?`, `B is ${k} times A`, [...tags('pattern-rule', `B is A + ${k}`, `B is ${k + 1} times A`), tag(`B is A + ${a}`, 'add-vs-multiply-rule')], {
          hint: 'Compare terms in the same position. Try dividing each B term by the A term above it.',
          explain: steps(`Matching terms: ${A.slice(1).map((x, i) => `${x} → ${B[i + 1]}`).join(', ')}.`, `Every B term is ${k} times its A term, for example $${A[1]} \\times ${k} = ${B[1]}$.`, `So **B is ${k} times A**.`),
        });
      return mc(`Which ordered pair fits both rules (A: add ${a}, B: add ${a * k}, both starting at 0)?`, `(${4 * a}, ${4 * a * k})`, [...tags('pattern-rule', `(${4 * a * k}, ${4 * a})`, `(${4 * a}, ${4 * a * k + a})`), tag(`(${4 * a}, ${4 * a + k})`, 'add-vs-multiply-rule')], {
        hint: 'Use terms in the same position: Rule A gives the first number, Rule B the second.',
        explain: steps(`The 5th terms are A: $4 \\times ${a} = ${4 * a}$ and B: $4 \\times ${a * k} = ${4 * a * k}$.`, `Terms in the same position make the pair (${4 * a}, ${4 * a * k}).`, `Check: ${4 * a * k} is ${k} times ${4 * a}, as every B term is.`),
      });
    },
  }),

  def({
    id: 'g5-powers10',
    title: 'Powers of Ten',
    grade: 5,
    domain: 'number',
    std: ['5.NBT.A.1', '5.NBT.A.2'],
    prereqs: ['g4-decimals', 'g4-placevalue'],
    related: ['g8-scinot'],
    summary: 'Each place is 10 times the place to its right and $\\tfrac{1}{10}$ of the place to its left; exponents count the tens.',
    bigIdea: 'Multiplying by 10 shifts digits **one place left**; dividing by 10 shifts them **right**. $10^3 = 1{,}000$.',
    hook: '🔭 From an ant to a city to the galaxy: each zoom-out by ten reveals a new world. How many tens multiply to make a million?',
    lenses: [
      hands('Zoom by Tens', 'In the Powers of Ten viewer, each step zooms ×10. Count the zooms from 1 meter to 1 kilometer: three steps, $10^3$.', 0),
      pattern('Watch the Point', '$3.47 \\times 10 = 34.7$\n\n$3.47 \\times 100 = 347$\n\n$3.47 \\div 10 = 0.347$\n\nThe digits stay; the **decimal point** seems to move.'),
      visual('Place-Value Chart', 'Digits slide left one column when multiplied by 10. Each column is worth 10 times its right-hand neighbor.'),
      symbol('Exponents', '$10^1 = 10,\\ 10^2 = 100,\\ 10^3 = 1{,}000,\\ 10^6 = 1{,}000{,}000$. The exponent counts the zeros.'),
    ],
    realWorld: ['Converting meters to centimeters', 'Big numbers in science', 'Prices per 100 items'],
    explore: [W('powers10', { mode: 'zoom' })],
    gen: (r, L) => {
      const x = r.int(101, 9999) / 100;
      const e = r.int(1, 3);
      const places = `${e} place${e > 1 ? 's' : ''}`;
      if (L === 1)
        return num(`$10^{${e + 1}} = \\,?$`, 10 ** (e + 1), {
          hint: 'The exponent tells how many 10s are multiplied together.',
          explain: steps(`$10^{${e + 1}}$ means ${Array(e + 1).fill(10).join(' × ')}.`, `That is 1 followed by ${e + 1} zeros: **${fmt(10 ** (e + 1))}**.`),
        });
      if (L === 2) {
        const v = round(x * 10 ** e, 4);
        return num(`$${x} \\times ${10 ** e} = \\,?$`, v, {
          hint: `Multiplying by ${fmt(10 ** e)} moves every digit ${places} to the left.`,
          explain: steps(`Multiplying by ${fmt(10 ** e)} makes each digit worth ${fmt(10 ** e)} times as much: every digit moves ${places} left.`, `${x} becomes ${fmt(v)}.`, `The answer is **${fmt(v)}**.`),
        });
      }
      const v = round(x / 10 ** e, 6);
      return num(`$${x} \\div ${10 ** e} = \\,?$`, v, {
        tol: 1e-7,
        hint: `Dividing by ${fmt(10 ** e)} moves every digit ${places} to the right.`,
        explain: steps(`Dividing by ${fmt(10 ** e)} makes each digit worth $\\frac{1}{${10 ** e}}$ as much: every digit moves ${places} right.`, `${x} becomes ${fmt(v, 6)}.`, `The answer is **${fmt(v, 6)}**.`),
      });
    },
  }),

  def({
    id: 'g5-decimals',
    title: 'Decimals to Thousandths',
    grade: 5,
    domain: 'number',
    std: ['5.NBT.A.3', '5.NBT.A.4'],
    prereqs: ['g5-powers10'],
    summary: 'Read, write, compare and round decimals to thousandths.',
    bigIdea: 'Every place to the right is $\\tfrac{1}{10}$ of the one before: tenths, hundredths, **thousandths**.',
    hook: '🏊 In the Olympic final, the swimmers finished in 47.105 s, 47.11 s and 47.1 s. Who won? Thousandths matter!',
    lenses: [
      visual('Zoom the Line', 'Between 47.1 and 47.2 there are 10 hundredths. Zoom again: 10 thousandths between each hundredth.', 0),
      story('Photo Finish', '47.1 = 47.100, 47.105, 47.110. Line up the places: **47.100** is fastest, then 47.105, then 47.110.'),
      symbol('Expanded Form', '$3.452 = 3 + 4 \\times \\tfrac{1}{10} + 5 \\times \\tfrac{1}{100} + 2 \\times \\tfrac{1}{1000}$'),
      hands('Decimal Grid', 'Shade hundredths in the grid and see how thousandths would split each tiny square into 10.', 1),
    ],
    realWorld: ['Race times', 'Science measurements', 'Gas prices like \\$3.459'],
    explore: [W('numberline', { mode: 'decimal', min: 0, max: 1 }), W('decimal', { mode: 'place', value: 3.452 }, '💯 Place Value')],
    gen: (r, L) => {
      // Answer by doing: order decimals to thousandths.
      if (r.chance(0.35)) {
        const pool = [0.305, 0.35, 0.3, 0.053, 0.5, 0.035, 0.42, 0.402, 0.24, 0.204, 0.6, 0.06];
        const digits = (v: number) => +String(v).split('.')[1];
        const places = (v: number) => String(v).split('.')[1].length;
        let vals: number[] = [];
        // Keep a set where reading the digits as whole numbers gives a different order.
        for (let i = 0; i < 40; i++) {
          vals = r.sample(pool, L === 1 ? 3 : 4).sort((x, y) => x - y);
          if (orderBy(vals, digits).some((v, k) => v !== k)) break;
        }
        return orderQ('Order from **least** to **greatest**.', vals.map(String), {
          ends: ['least', 'greatest'],
          wrong: [[orderBy(vals, digits), 'decimal-longer-bigger'], [orderBy(vals, (v) => -places(v) * 10 + v), 'decimal-shorter-bigger']],
          hint: 'Give every decimal three places (0.3 = 0.300). Then compare them like whole numbers.',
          explain: steps(`With three places: ${vals.map((v) => v.toFixed(3)).join(', ')}.`, 'Compare the thousandths like whole numbers.', `Least to greatest: **${vals.map(String).join(', ')}**.`),
        });
      }
      const N = r.int(1000, 9999); // thousandths
      const v = N / 1000;
      const V = v.toFixed(3);
      if (L === 1) {
        const lo = Math.floor(N / 100);
        const next = Math.floor(N / 10) % 10;
        const ans = round(v, 1);
        return num(`Round **${V}** to the nearest tenth.`, ans, {
          hint: 'Look at the hundredths digit. 5 or more rounds up; 4 or less rounds down.',
          explain: steps(`${V} is between ${(lo / 10).toFixed(1)} and ${((lo + 1) / 10).toFixed(1)}.`, `The hundredths digit is ${next}, so round ${next >= 5 ? 'up' : 'down'}.`, `${V} rounds to **${ans.toFixed(1)}**.`),
        });
      }
      if (L === 2) {
        const lo = Math.floor(N / 10);
        const next = N % 10;
        const ans = round(v, 2);
        return num(`Round **${V}** to the nearest hundredth.`, ans, {
          hint: 'Look at the thousandths digit. 5 or more rounds up; 4 or less rounds down.',
          explain: steps(`${V} is between ${(lo / 100).toFixed(2)} and ${((lo + 1) / 100).toFixed(2)}.`, `The thousandths digit is ${next}, so round ${next >= 5 ? 'up' : 'down'}.`, `${V} rounds to **${ans.toFixed(2)}**.`),
        });
      }
      const a = round(v, 1);
      const A = a.toFixed(1);
      const hint = 'Give both numbers three decimal places. Then compare from the left.';
      if (Math.round(a * 1000) === N)
        return mc(`Compare ${A} and ${V}`, 'equal', [tag('first is greater', 'decimal-shorter-bigger'), tag('second is greater', 'decimal-longer-bigger'), 'equal'], {
          keep: true,
          hint,
          explain: steps(`Write ${A} with three places: ${a.toFixed(3)}.`, `${a.toFixed(3)} and ${V} are the same, so they are **equal**.`),
        });
      const big = a > v ? A : V;
      return mc(`Which is greater: **${A}** or **${V}**?`, big, [tag(a > v ? V : A, a > v ? 'decimal-longer-bigger' : 'decimal-shorter-bigger')], {
        hint,
        explain: steps(`Write both with three places: ${a.toFixed(3)} and ${V}.`, `${Math.round(a * 1000)} thousandths ${a > v ? 'is more than' : 'is less than'} ${N} thousandths.`, `So **${big}** is greater.`),
      });
    },
  }),

  def({
    id: 'g5-multdiv',
    title: 'Multi-Digit Multiply & Divide',
    grade: 5,
    domain: 'ops',
    std: ['5.NBT.B.5', '5.NBT.B.6'],
    prereqs: ['g4-longdiv'],
    blitz: false,
    summary: 'Multiply fluently with the standard algorithm and divide by two-digit divisors.',
    bigIdea: 'Long division is repeated **estimate → multiply → subtract → bring down**, place by place.',
    hook: '🎪 The circus sold 1,728 tickets in bundles of 24. How many bundles? Big division is just smart estimation.',
    lenses: [
      symbol('Standard Multiplication', '$\\begin{array}{r} 346 \\\\ \\times\\ 27 \\\\ \\hline 2422 \\\\ 6920 \\\\ \\hline 9342 \\end{array}$'),
      visual('Estimate Quotients', '$1{,}728 \\div 24$: think $24 \\times 70 = 1{,}680$, close! Remainder 48 is two more 24s: **72**.'),
      hands('Area Model for Division', 'Build a rectangle with area 1,728 and one side 24. Find the other side in chunks: 50, then 20, then 2.', 0),
      model('Interpreting Answers', 'If 1,730 people need buses of 24, you need 73 buses (round up), not 72.08!'),
    ],
    realWorld: ['Splitting costs of a big event', 'Calculating miles per gallon', 'Packing products in cases'],
    explore: [W('array', { mode: 'partial', a: 34, b: 27 })],
    gen: (r, L) => {
      if (L <= 2) {
        const a = r.int(100, 999);
        const b = r.int(11, 99);
        const tb = Math.floor(b / 10) * 10;
        const ob = b % 10;
        return num(`$${a} \\times ${b} = \\,?$`, a * b, {
          hint: `Split ${b} into ${tb}${ob ? ` + ${ob}` : ''}. Multiply ${a} by each part, then add.`,
          explain: ob
            ? steps(`$${a} \\times ${tb} = ${a * tb}$.`, `$${a} \\times ${ob} = ${a * ob}$.`, `$${a * tb} + ${a * ob} = ${a * b}$. The answer is **${fmt(a * b)}**.`)
            : steps(`$${a} \\times ${tb / 10} = ${(a * tb) / 10}$.`, `Times ${tb} is ten times that: ${a * tb}. The answer is **${fmt(a * b)}**.`),
        });
      }
      const d = r.int(12, 49);
      const q = r.int(12, 99);
      const tq = Math.floor(q / 10) * 10;
      const oq = q % 10;
      return num(`$${fmt(d * q)} \\div ${d} = \\,?$`, q, {
        hint: `Estimate: ${d} × ${Math.round(q / 10) * 10} ≈ ${d * Math.round(q / 10) * 10}`,
        explain: steps(
          `Take away ${tq} groups of ${d}: $${d} \\times ${tq} = ${d * tq}$, leaving $${d * q} - ${d * tq} = ${d * oq}$.`,
          oq ? `Take away ${oq} more groups: $${d} \\times ${oq} = ${d * oq}$, leaving 0.` : null,
          `That is ${oq ? `$${tq} + ${oq} = ${q}$` : q} groups in all. The answer is **${q}**.`,
        ),
      });
    },
  }),

  def({
    id: 'g5-decops',
    title: 'Operating With Decimals',
    grade: 5,
    domain: 'ops',
    std: ['5.NBT.B.7', '6.NS.B.3'],
    prereqs: ['g5-decimals', 'g5-multdiv'],
    summary: 'Add, subtract, multiply and divide decimals to hundredths, and explain where the decimal point goes.',
    bigIdea: 'Decimals obey place value: **line up places** to add; **count decimal places** (or think fractions) to multiply.',
    hook: '🛒 Lunch costs \\$4.75, a drink \\$1.30. You buy 3 lunches. What’s the bill? Decimals rule the checkout lane!',
    lenses: [
      story('The Lunch Bill', '3 lunches: $3 \\times 4.75 = 14.25$. Add 1 drink: $14.25 + 1.30 = 15.55$. Decimals are money math!'),
      hands('Decimal Grid Multiplication', 'Shade 0.3 of the grid one way and 0.4 the other. The overlap is 12 tiny squares: $0.3 \\times 0.4 = 0.12$.', 0),
      proof('Why Count Decimal Places?', '$0.3 \\times 0.4 = \\tfrac{3}{10} \\times \\tfrac{4}{10} = \\tfrac{12}{100} = 0.12$. Tenths × tenths = **hundredths**.'),
      symbol('Dividing Decimals', '$4.8 \\div 0.6$: scale both by 10 → $48 \\div 6 = 8$. Multiplying both numbers by 10 keeps the quotient the same.'),
    ],
    realWorld: ['Shopping and making change', 'Gas prices × gallons', 'Splitting a restaurant bill'],
    explore: [W('decimal', { mode: 'grid', value: 0.12 }), W('array', { mode: 'fracmult', n1: 3, d1: 10, n2: 4, d2: 10 }, '🔳 Area Model')],
    gen: (r, L) => {
      const a = r.int(105, 999) / 100;
      const b = r.int(105, 999) / 100;
      if (L === 1) {
        const [A, B] = [Math.round(a * 100), Math.round(b * 100)];
        const hint = 'Line up the decimal points. Then work as with whole numbers, place by place.';
        if (r.chance(0.5)) {
          const s = round(a + b, 2);
          return num(`$${a.toFixed(2)} + ${b.toFixed(2)} = \\,?$`, s, {
            hint,
            explain: steps(`Think in hundredths: ${A} + ${B} = ${A + B} hundredths.`, `${A + B} hundredths is ${s.toFixed(2)}.`, `The answer is **${s.toFixed(2)}**.`),
          });
        }
        const [hi, lo] = A >= B ? [A, B] : [B, A];
        const dv = round(Math.abs(a - b), 2);
        return num(`$${(hi / 100).toFixed(2)} - ${(lo / 100).toFixed(2)} = \\,?$`, dv, {
          hint,
          explain: steps(`Think in hundredths: ${hi} − ${lo} = ${hi - lo} hundredths.`, `${hi - lo} hundredths is ${dv.toFixed(2)}.`, `The answer is **${dv.toFixed(2)}**.`),
        });
      }
      if (L === 2) {
        const X = r.int(2, 9);
        const Y = r.int(11, 99);
        const x = X / 10;
        const y = Y / 10;
        const p = round(x * y, 3);
        return num(`$${x} \\times ${y} = \\,?$`, p, {
          hint: 'Multiply as whole numbers. Then count the decimal places in both factors.',
          explain: steps(`Ignore the points: $${X} \\times ${Y} = ${X * Y}$.`, `${x} and ${y} have one decimal place each, so the product has two.`, `$${x} \\times ${y} = ${fmt(p)}$. The answer is **${fmt(p)}**.`),
        });
      }
      const D = r.int(2, 9);
      const d = D / 10;
      const q = r.int(2, 30);
      return num(`$${round(d * q, 2)} \\div ${d} = \\,?$`, q, {
        hint: 'Multiply both numbers by 10 first.',
        explain: steps(`Multiply both numbers by 10. The quotient stays the same: $${round(d * q, 2)} \\div ${d}$ becomes $${D * q} \\div ${D}$.`, `$${D * q} \\div ${D} = ${q}$.`, `The answer is **${q}**.`),
      });
    },
  }),

  def({
    id: 'g5-fracadd',
    title: 'Unlike Denominators',
    grade: 5,
    domain: 'frac',
    std: ['5.NF.A.1', '5.NF.A.2'],
    prereqs: ['g4-fracadd', 'g4-fraceq'],
    summary: 'Add and subtract fractions with unlike denominators by renaming them with a common denominator.',
    bigIdea: 'You can only add pieces of the **same size**: rename fractions so their pieces match.',
    hook: '🎨 You mixed $\\tfrac{1}{2}$ can of blue paint with $\\tfrac{1}{3}$ can of yellow. How much green paint do you have?',
    lenses: [
      hands('Match the Pieces', 'In the fraction lab, try adding halves and thirds. Cut both into sixths: $\\tfrac{3}{6} + \\tfrac{2}{6} = \\tfrac{5}{6}$.', 0),
      visual('Common Grid', 'Draw a rectangle split in halves one way and thirds the other way: the grid makes **sixths**, which both fractions can use.'),
      story('Paint Mixing', 'Your $\\tfrac12$ can is $\\tfrac36$ and your $\\tfrac13$ can is $\\tfrac26$. Together: $\\tfrac56$ of a can of green.'),
      symbol('The Method', '$\\dfrac{a}{b} + \\dfrac{c}{d} = \\dfrac{ad + bc}{bd}$ (or use the least common multiple of $b$ and $d$).\n\nEstimate to check: $\\tfrac12 + \\tfrac13$ is a bit less than 1. ✓'),
    ],
    realWorld: ['Combining ingredients', 'Adding lengths of wood', 'Fractions of a day spent on activities'],
    explore: [W('fraction', { mode: 'add', n: 1, d: 2, n2: 1, d2: 3 })],
    gen: (r, L) => {
      const b = r.pick([2, 3, 4, 5, 6]);
      let d = r.pick([2, 3, 4, 6, 8]);
      if (d === b) d = b === 2 ? 3 : 2;
      const a = r.int(1, b - 1);
      const c = r.int(1, d - 1);
      const s = new Frac(a, b).add(new Frac(c, d));
      const rn = rename(a, b, c, d);
      const simplified = (n: number) => (new Frac(n, rn.L).tex() !== frac(n, rn.L) ? ` = ${new Frac(n, rn.L).tex()}` : '');
      if (L === 1)
        return mc(`$\\dfrac{${a}}{${b}} + \\dfrac{${c}}{${d}} = \\,?$`, `$${s.tex()}$`, [tag(`$${frac(a + c, b + d)}$`, 'add-denominators'), ...tags('common-denominator-tops', `$${frac(a + c, b * d)}$`, `$${frac(a * d + c, b * d)}$`)], {
          hint: `The pieces are different sizes. Rename both fractions with a common denominator, such as ${rn.L}. Then add the tops.`,
          explain: steps(rn.text, `Add the tops: $${frac(rn.A, rn.L)} + ${frac(rn.C, rn.L)} = ${frac(rn.A + rn.C, rn.L)}${simplified(rn.A + rn.C)}$.`, `The sum is $${s.tex()}$.`),
        });
      // Bigger fraction first: fifth graders do not work with negative numbers yet.
      const [p1, q1, p2, q2] = a / b >= c / d ? [a, b, c, d] : [c, d, a, b];
      const diff = new Frac(p1, q1).sub(new Frac(p2, q2));
      const rd = rename(p1, q1, p2, q2);
      if (L === 2)
        return num(`$\\dfrac{${p1}}{${q1}} - \\dfrac{${p2}}{${q2}} = \\,?$ (fraction)`, diff.val, {
          tol: 0.002,
          hint: 'Rename both fractions with a common denominator. Then subtract the tops.',
          explain: steps(rd.text, `Subtract the tops: $${frac(rd.A, rd.L)} - ${frac(rd.C, rd.L)} = ${frac(rd.A - rd.C, rd.L)}$.`, `The difference is $${diff.tex()}$ (about ${fmt(diff.val, 3)}).`),
        });
      const total = s.add(a + 1);
      return num(`A trail is $${a}\\tfrac{${a}}{${b}}$ km to the lake and $1\\tfrac{${c}}{${d}}$ km more to the falls. How far is it in total? (fraction or decimal)`, a + a / b + 1 + c / d, {
        tol: 0.01,
        hint: 'Add the whole numbers. Then add the fractions using a common denominator.',
        explain: steps(`Wholes: $${a} + 1 = ${a + 1}$.`, `Fractions: $${frac(a, b)} + ${frac(c, d)} = ${frac(rn.A, rn.L)} + ${frac(rn.C, rn.L)} = ${s.tex()}$${s.val >= 1 ? ` $= ${s.mixedTex()}$` : ''}.`, `Total: $${total.mixedTex()}$ km, about ${fmt(total.val, 2)} km.`),
      });
    },
  }),

  def({
    id: 'g5-fracdiv-interp',
    title: 'Fractions as Division',
    grade: 5,
    domain: 'frac',
    std: ['5.NF.B.3'],
    prereqs: ['g4-fracmult', 'g4-longdiv'],
    related: ['g7-multint'],
    summary: 'A fraction $\\tfrac{a}{b}$ is the result of dividing $a$ by $b$.',
    bigIdea: '$\\dfrac{3}{4} = 3 \\div 4$. The fraction bar **is** a division sign.',
    hook: '🍕 Three pizzas shared equally by four friends. How much does each friend get? More than half a pizza? Less than one?',
    lenses: [
      hands('Share the Pizzas', 'In the share model, cut each of 3 pizzas into 4 pieces and deal them out. Each friend gets 3 pieces of size $\\tfrac14$: $\\tfrac34$ pizza.', 0),
      story('Fair Shares', '5 cookies for 2 kids: each gets $5 \\div 2 = \\tfrac52 = 2\\tfrac12$ cookies. Remainders become fractions!'),
      visual('On the Number Line', '$3 \\div 4$ lands at $\\tfrac34 = 0.75$: three-quarters of the way from 0 to 1.'),
      symbol('The Connection', '$a \\div b = \\dfrac{a}{b}$, so $\\dfrac{7}{2} = 3.5$ and $\\dfrac{1}{8} = 0.125$.'),
    ],
    realWorld: ['Splitting pizzas among friends', 'Dividing a ribbon into equal pieces', 'Unit prices: \\$3 for 4 items'],
    explore: [W('array', { mode: 'share', total: 3, groups: 4, frac: true }), W('numberline', { mode: 'fraction', min: 0, max: 2, denom: 4 }, '📏 Number Line')],
    gen: (r, L) => {
      let a = r.int(1, 9);
      const b = r.int(2, 8);
      if (L === 1)
        return mc(`${a} pizzas are shared equally by ${b} friends. How much pizza does each get?`, `$${frac(a, b)}$`, [...tags('share-as-fraction', `$${frac(b, a)}$`, `$${frac(1, b)}$`, `$${frac(a, a + b)}$`), tag(`$${a * b}$`, 'operation-choice')], {
          hint: `Sharing ${a} pizzas among ${b} friends is $${a} \\div ${b}$.`,
          explain: steps(`Each friend gets $${a} \\div ${b}$ pizzas.`, `A division can be written as a fraction: $${a} \\div ${b} = ${frac(a, b)}$.`, `Each friend gets $${frac(a, b)}$ of a pizza${a > b ? ', which is more than one whole pizza' : ''}.`),
        });
      if (L === 2)
        return num(`$${a} \\div ${b} = \\,?$ (decimal or fraction)`, a / b, {
          tol: 0.006,
          hint: `A division is a fraction: $${a} \\div ${b} = ${frac(a, b)}$. You can type the fraction.`,
          explain: steps(`$${a} \\div ${b} = ${frac(a, b)}$.`, `As a decimal that is about ${fmt(a / b, 3)}.`, `So the answer is $${frac(a, b)}$ (about ${fmt(a / b, 2)}).`),
        });
      if (a % b === 0) a++; // a whole number does not lie between two whole numbers
      const top = a + 2 * b;
      const W = Math.floor(top / b);
      return mc(`$${frac(top, b)}$ lies between which two whole numbers?`, `${W} and ${W + 1}`, tags('improper-between', `${W - 1} and ${W}`, '0 and 1', `${b} and ${b + 1}`), {
        hint: `Divide the top by the bottom: how many whole ${b}s fit in ${top}?`,
        explain: steps(`$${top} \\div ${b} = ${W}$ R ${top % b}.`, `So $${frac(top, b)} = ${W}\\tfrac{${top % b}}{${b}}$: more than ${W}, but less than ${W + 1}.`, `It lies between **${W} and ${W + 1}**.`),
      });
    },
  }),

  def({
    id: 'g5-fracmult',
    title: 'Multiplying Fractions',
    grade: 5,
    domain: 'frac',
    std: ['5.NF.B.4', '5.NF.B.5', '5.NF.B.6'],
    prereqs: ['g4-fracmult', 'g5-fracdiv-interp'],
    related: ['g7-probability'],
    summary: 'Multiply fractions with an area model and understand multiplication as scaling.',
    bigIdea: '$\\tfrac{2}{3} \\times \\tfrac{3}{4}$ means **$\\tfrac{2}{3}$ of $\\tfrac{3}{4}$**. Multiplying by a fraction less than 1 makes things **smaller**.',
    hook: '🌽 A garden is $\\tfrac34$ of the yard. Corn covers $\\tfrac23$ of the garden. What fraction of the whole yard is corn?',
    lenses: [
      hands('Overlapping Area Model', 'In the area model, shade $\\tfrac34$ of a square one way and $\\tfrac23$ the other way. The overlap is 6 of 12 parts: $\\tfrac{6}{12} = \\tfrac12$.', 0),
      story('Fraction of a Fraction', '$\\tfrac23$ of the $\\tfrac34$-yard garden is corn. "Of" means multiply: $\\tfrac23 \\times \\tfrac34 = \\tfrac12$ of the yard.'),
      pattern('Scaling Predictions', '$5 \\times \\tfrac{3}{4}$ is less than 5. $5 \\times \\tfrac{4}{3}$ is more than 5. Multiplying by more than 1 grows; less than 1 shrinks.'),
      symbol('The Rule', '$\\dfrac{a}{b} \\times \\dfrac{c}{d} = \\dfrac{a \\times c}{b \\times d}$'),
    ],
    realWorld: ['Half of a 3/4 cup recipe', 'Map scales', 'Discounts: 3/4 of the price'],
    explore: [W('array', { mode: 'fracmult', n1: 2, d1: 3, n2: 3, d2: 4 })],
    gen: (r, L) => {
      const a = r.int(1, 4);
      const b = r.int(a + 1, 6);
      const c = r.int(1, 4);
      const d = r.int(c + 1, 6);
      const p = new Frac(a * c, b * d);
      if (L === 1) {
        // Leave out any wrong form that equals the product.
        const forms: [number, number, 'fraction-op-mixup' | 'mult-cross'][] = [
          [a + c, b + d, 'fraction-op-mixup'],
          [a * d, b * c, 'mult-cross'],
          [a * c, b + d, 'fraction-op-mixup'],
        ];
        return mc(`$\\dfrac{${a}}{${b}} \\times \\dfrac{${c}}{${d}} = \\,?$`, `$${p.tex()}$`, forms.filter(([x, y]) => !new Frac(x, y).eq(p)).map(([x, y, m]) => tag(`$${frac(x, y)}$`, m)), {
          hint: 'Multiply the tops together and the bottoms together.',
          explain: steps(`Tops: $${a} \\times ${c} = ${a * c}$. Bottoms: $${b} \\times ${d} = ${b * d}$.`, `So the product is $${frac(a * c, b * d)}${p.tex() !== frac(a * c, b * d) ? ` = ${p.tex()}` : ''}$.`),
        });
      }
      if (L === 2) {
        const n = r.int(2, 30);
        const k = r.pick([[3, 4], [5, 4], [2, 3], [7, 5]]);
        const less = k[0] < k[1];
        const ans = less ? `less than ${n}` : `greater than ${n}`;
        return mc(`Without calculating: $${n} \\times \\frac{${k[0]}}{${k[1]}}$ is…`, ans, [`less than ${n}`, `equal to ${n}`, `greater than ${n}`].map((x) => (x === ans ? x : tag(x, less ? 'mult-makes-bigger' : 'fraction-makes-smaller'))), {
          keep: true,
          hint: `Is $\\frac{${k[0]}}{${k[1]}}$ more than 1 or less than 1?`,
          explain: steps(`$\\frac{${k[0]}}{${k[1]}}$ is ${less ? 'less' : 'more'} than 1.`, less ? `Multiplying by a number less than 1 takes only part of ${n}.` : `Multiplying by a number more than 1 gives more than ${n}.`, `So the product is **${ans}**.`),
        });
      }
      const whole = b * d * 2;
      return num(`What is $\\frac{${a}}{${b}}$ of ${whole}?`, a * d * 2, {
        hint: `Find $\\frac{1}{${b}}$ of ${whole} first by dividing by ${b}.`,
        explain: steps(`$\\frac{1}{${b}}$ of ${whole} is $${whole} \\div ${b} = ${2 * d}$.`, `$\\frac{${a}}{${b}}$ is ${a} of those parts: $${a} \\times ${2 * d} = ${2 * a * d}$.`, `The answer is **${2 * a * d}**.`),
      });
    },
  }),

  def({
    id: 'g5-fracdiv',
    title: 'Dividing Unit Fractions',
    grade: 5,
    domain: 'frac',
    std: ['5.NF.B.7'],
    prereqs: ['g5-fracmult'],
    summary: 'Divide unit fractions by whole numbers and whole numbers by unit fractions.',
    bigIdea: '$4 \\div \\tfrac13$ asks **"how many thirds fit in 4?"**: 12. Dividing by a small piece gives a big answer.',
    hook: '🍫 You have 4 chocolate bars. Each serving is $\\tfrac{1}{3}$ of a bar. How many servings can you make?',
    lenses: [
      hands('How Many Fit?', 'In the fraction lab, fill 4 wholes with $\\tfrac13$ pieces. Count them: **12**.', 0),
      story('Sharing Half a Pizza', '$\\tfrac12$ a pizza shared by 3 friends: $\\tfrac12 \\div 3 = \\tfrac16$ each. Smaller pieces!'),
      visual('Number Line Jumps', 'Jumps of $\\tfrac13$ from 0 to 4: 3 jumps per whole, 4 wholes → 12 jumps.'),
      symbol('Patterns', '$n \\div \\dfrac{1}{b} = n \\times b \\qquad \\dfrac{1}{b} \\div n = \\dfrac{1}{b \\times n}$'),
    ],
    realWorld: ['Servings from a container', 'Pieces of ribbon from a roll', 'Laps in a race'],
    explore: [W('fraction', { mode: 'divide', n: 4, d: 1, n2: 1, d2: 3 })],
    gen: (r, L) => {
      const n = r.int(2, 9);
      const b = r.int(2, 8);
      if (L === 1)
        return num(`How many $\\tfrac{1}{${b}}$s are in ${n}?`, n * b, {
          hint: `Each whole holds ${b} pieces of size $\\tfrac{1}{${b}}$.`,
          explain: steps(`One whole holds ${b} pieces of $\\tfrac{1}{${b}}$.`, `${n} wholes hold $${n} \\times ${b} = ${n * b}$ pieces.`, `So $${n} \\div \\tfrac{1}{${b}} = ${n * b}$. The answer is **${n * b}**.`),
        });
      if (L === 2)
        return mc(`$\\dfrac{1}{${b}} \\div ${n} = \\,?$`, `$${frac(1, b * n)}$`, tags('fraction-div-direction', `$${frac(n, b)}$`, `$${n * b}$`, ...(b + n !== b * n ? [`$${frac(1, b + n)}$`] : [])), {
          hint: `Split one $\\tfrac{1}{${b}}$ piece into ${n} equal parts. Is each part bigger or smaller?`,
          explain: steps(`Dividing $\\tfrac{1}{${b}}$ by ${n} splits it into ${n} equal parts.`, `Each part is ${n} times smaller: a whole would hold $${b} \\times ${n} = ${b * n}$ of them.`, `So $${frac(1, b)} \\div ${n} = ${frac(1, b * n)}$.`),
        });
      return num(`A ${n}-meter rope is cut into pieces $\\tfrac{1}{${b}}$ m long. How many pieces?`, n * b, {
        hint: `How many pieces $\\tfrac{1}{${b}}$ m long fit in one meter?`,
        explain: steps(`Each meter holds ${b} pieces of $\\tfrac{1}{${b}}$ m.`, `${n} meters hold $${n} \\times ${b} = ${n * b}$ pieces.`, `There are **${n * b}** pieces.`),
      });
    },
  }),

  def({
    id: 'g5-volume',
    title: 'Volume',
    grade: 5,
    domain: 'meas',
    std: ['5.MD.C.3', '5.MD.C.4', '5.MD.C.5', '6.G.A.2'],
    prereqs: ['g4-areaperim', 'g3-multprops'],
    related: ['g7-volume'],
    summary: 'Volume counts unit cubes that fill a solid; for a rectangular prism $V = \\ell w h$.',
    bigIdea: 'Volume = **layers × cubes per layer** = $B \\times h$, where $B$ is the base area.',
    hook: '📦 How many sugar cubes fit in a box that is 5 cubes long, 3 wide and 4 tall? Let’s fill it layer by layer in 3D!',
    lenses: [
      hands('Fill the Box in 3D', 'Watch unit cubes fill the box one layer at a time. Each layer holds $5 \\times 3 = 15$ cubes; 4 layers make **60**.', 0),
      visual('Layers', 'Volume is area stacked up: the bottom layer’s area (base $B$) times the number of layers (height $h$).'),
      story('Packing a Moving Truck', 'Movers think in layers: one floor of boxes, then another on top. Total boxes = boxes per layer × layers.'),
      symbol('Formulas', '$V = \\ell \\times w \\times h = B \\times h$ (cubic units).\n\nTwo boxes joined? Add their volumes.'),
    ],
    realWorld: ['Filling a fish tank', 'Packing boxes', 'Measuring a room’s air space'],
    explore: [W('solids', { mode: 'cubes', l: 5, w: 3, h: 4 })],
    vocab: ['volume', 'cubic unit', 'rectangular prism', 'base'],
    gen: (r, L) => {
      const l = r.int(2, 8);
      const w = r.int(2, 6);
      const h = r.int(2, 6);
      const V = l * w * h;
      if (L === 1)
        return num(`A box is ${l} cubes long, ${w} cubes wide and ${h} cubes tall. How many unit cubes fill it?`, V, {
          unit: 'cubes',
          hint: 'Count the cubes in one layer. Then multiply by the number of layers.',
          explain: steps(`One layer: $${l} \\times ${w} = ${l * w}$ cubes.`, `${h} layers: $${l * w} \\times ${h} = ${V}$ cubes.`, `It takes **${V}** unit cubes.`),
        });
      if (L === 2)
        return num(`A prism has base area ${l * w} cm² and height ${h} cm. Volume?`, V, {
          unit: 'cm³',
          hint: 'Volume = base area × height.',
          explain: steps('Volume = base area × height.', `$${l * w} \\times ${h} = ${V}$.`, `The volume is **${V}** cm³.`),
        });
      return num(`A fish tank holds ${V} cubic feet. It is ${l} ft long and ${w} ft wide. How tall is it?`, h, {
        unit: 'ft',
        hint: 'Volume = length × width × height. Divide the volume by the base area.',
        explain: steps(`Base area: $${l} \\times ${w} = ${l * w}$ square feet.`, `Height: $${V} \\div ${l * w} = ${h}$.`, `The tank is **${h}** ft tall.`),
      });
    },
  }),

  def({
    id: 'g5-coord',
    title: 'The Coordinate Plane',
    grade: 5,
    domain: 'geo',
    std: ['5.G.A.1', '5.G.A.2'],
    prereqs: ['g2-numberline', 'g4-lines'],
    related: ['g6-coord4'],
    summary: 'Two perpendicular number lines locate any point with an ordered pair $(x, y)$.',
    bigIdea: '**Across, then up**: $(x, y)$ is a street address for every point on a flat map.',
    hook: '🏴‍☠️ A pirate map says the treasure is at (6, 4). Where do you dig? Coordinates turn a map into math!',
    lenses: [
      hands('Treasure Hunt', 'Click the grid to plant points. The first number tells how far **across**, the second how far **up**.', 0),
      story('City Blocks', 'To meet a friend at (3, 5): walk 3 blocks east along the street, then 5 blocks north. Order matters: (5, 3) is a different corner!'),
      visual('Two Number Lines', 'The $x$-axis runs left–right, the $y$-axis runs up–down, crossing at the **origin** (0, 0).'),
      symbol('Ordered Pairs', 'A point $(x, y)$: $x$ = horizontal distance from the origin, $y$ = vertical distance.'),
    ],
    realWorld: ['Maps and GPS', 'Chess and battleship boards', 'Pixels on a screen'],
    explore: [W('coord', { mode: 'treasure' })],
    vocab: ['origin', 'x-axis', 'y-axis', 'ordered pair', 'coordinate'],
    gen: (r, L) => {
      // Answer by doing: plot a point.
      if (r.chance(0.45)) {
        const x2 = r.int(L === 1 ? 1 : 0, 9);
        let y2 = r.int(L === 1 ? 1 : 0, 9);
        if (y2 === x2) y2 = (y2 + r.int(2, 6)) % 10;
        return graphQ(`Plot the point **(${x2}, ${y2})**.`, { g: 'points', pts: [[x2, y2]] }, {
          view: { x0: 0, x1: 10, y0: 0, y1: 10 },
          wrong: [[{ g: 'points', pts: [[y2, x2]] }, 'coord-swap'], [{ g: 'points', pts: [[x2 + 1, y2]] }, 'grid-count'], [{ g: 'points', pts: [[x2, y2 + 1]] }, 'grid-count']],
          hint: 'Start at (0, 0). The first number says how far across; the second says how far up.',
          explain: steps('Start at the origin, (0, 0).', `Go ${x2} across to the right, then ${y2} up.`, `Plot the point there: **(${x2}, ${y2})**.`),
        });
      }
      const x = r.int(0, 9);
      let y = r.int(0, 9);
      const pt = (p: number, q: number) => `(${p}, ${q})`;
      if (L === 1)
        return mc(`Point P is ${x} units right and ${y} units up from the origin. What are its coordinates?`, pt(x, y), [tag(pt(y, x), 'coord-swap'), ...tags('grid-count', pt(x + 1, y), pt(x, y + 1))], {
          hint: 'The first number tells how far right. The second tells how far up.',
          explain: steps('Start at the origin, (0, 0).', `Go ${x} right and ${y} up.`, `So P is at **${pt(x, y)}**: across first, then up.`),
        });
      if (L === 2)
        return num(`How far apart are $(${x}, ${y})$ and $(${x}, ${y + 4})$?`, 4, {
          unit: 'units',
          hint: 'The first numbers match, so the points are on one up-and-down line. Compare the second numbers.',
          explain: steps(`Both points have first coordinate ${x}, so one is straight above the other.`, `$${y + 4} - ${y} = 4$.`, `They are **4** units apart.`),
        });
      if (y < 2) y += 2; // moving 2 down must stay on the grid (first quadrant)
      const dx = r.int(1, 6);
      // Only offer points that are still on the first-quadrant grid.
      const wrong = [tag(pt(x - dx, y + 2), 'coord-direction'), tag(pt(x + 2, y - dx), 'coord-swap'), tag(pt(x + dx, y + 2), 'coord-direction'), tag(pt(x - dx, y - 2), 'coord-direction')].filter((t) => !String(t.v).includes('-'));
      return mc(`Start at $(${x}, ${y})$. Move ${dx} right and 2 down. Where are you?`, pt(x + dx, y - 2), wrong, {
        hint: 'Moving right adds to the first number. Moving down takes away from the second.',
        explain: steps(`Right ${dx}: $${x} + ${dx} = ${x + dx}$.`, `Down 2: $${y} - 2 = ${y - 2}$.`, `You end at **${pt(x + dx, y - 2)}**.`),
      });
    },
  }),

  def({
    id: 'g5-shapes',
    title: 'Classifying 2D Figures',
    grade: 5,
    domain: 'geo',
    std: ['5.G.B.3', '5.G.B.4'],
    prereqs: ['g4-lines', 'g4-angles'],
    related: ['ge-logic'],
    summary: 'Classify shapes in a hierarchy: properties of a category belong to all its subcategories.',
    bigIdea: 'If all rectangles have 4 right angles, and squares are rectangles, then **squares have 4 right angles too**: logic in action!',
    hook: '🏷️ Is a square a rhombus? Is a rhombus a parallelogram? Let’s build the family tree of shapes and settle the debate.',
    lenses: [
      hands('Family Tree', 'Drag shapes into nested circles: quadrilaterals ⊃ parallelograms ⊃ rectangles and rhombuses ⊃ squares.', 0),
      proof('Inheritance', 'Every parallelogram has opposite sides parallel. A rectangle is a parallelogram, so it has parallel opposite sides, without measuring!'),
      visual('Triangles Too', 'Triangles sort by sides (equilateral, isosceles, scalene) and by angles (acute, right, obtuse). A triangle can be **right isosceles**.'),
      symbol('Definitions', '**Parallelogram**: 2 pairs of parallel sides. **Trapezoid**: at least 1 pair. **Kite**: 2 pairs of adjacent equal sides.'),
    ],
    realWorld: ['Sorting tiles and pattern blocks', 'Animal classification works the same way', 'Engineers choosing shapes for strength'],
    explore: [W('venn', { mode: 'shapes' }), W('shapes', { mode: 'quad' }, '🔷 Shape Shifter')],
    gen: (r) => {
      const q = r.pick([
        { q: 'Every square is also a…', ans: 'rhombus', wrong: [...tags('quad-hierarchy', 'trapezoid only', 'kite only'), tag('pentagon', 'quad-names')], hint: 'A square has 4 equal sides. Which family needs only that?', explain: steps('A rhombus is any quadrilateral with 4 equal sides.', 'A square has 4 equal sides, so every square is also a **rhombus**.') },
        { q: 'Which statement is true?', ans: 'All rectangles are parallelograms', wrong: tags('quad-hierarchy', 'All parallelograms are rectangles', 'All rhombuses are squares', 'No squares are rectangles'), hint: 'A parallelogram has two pairs of parallel sides. Does every rectangle?', explain: steps('A rectangle has two pairs of parallel sides, so it is a parallelogram.', 'A parallelogram does not need right angles, so the reverse is not true. **All rectangles are parallelograms** is the true statement.') },
        { q: 'A triangle with all sides different lengths is…', ans: 'scalene', wrong: tags('triangle-names', 'isosceles', 'equilateral', 'right'), hint: 'Isosceles means two equal sides; equilateral means all three. What about none?', explain: steps('Isosceles triangles have two equal sides, and equilateral triangles have three.', 'A triangle with no equal sides is **scalene**.') },
        { q: 'A triangle with one 90° angle is…', ans: 'right', wrong: tags('triangle-names', 'acute', 'obtuse', 'equilateral'), hint: 'A 90° angle has a special name. The triangle takes that name.', explain: steps('A 90° angle is a right angle.', 'A triangle with a right angle is a **right** triangle.') },
        { q: 'Which shape is a parallelogram with 4 equal sides?', ans: 'rhombus', wrong: tags('quad-names', 'trapezoid', 'kite', 'scalene triangle'), hint: 'Which quadrilateral has all four sides equal, even when its corners are slanted?', explain: steps('A rhombus has 4 equal sides, and its opposite sides are parallel.', 'So the answer is **rhombus**.') },
        { q: 'Can a triangle be both right and isosceles?', ans: 'Yes', wrong: ['Yes', tag('No', 'triangle-names')], keep: true, hint: 'Picture half of a square, cut along its diagonal.', explain: steps('Cut a square along its diagonal. Each half has a 90° angle and two equal sides.', 'So **Yes**: a triangle can be both right and isosceles.') },
      ]);
      return mc(q.q, q.ans, q.wrong, { keep: 'keep' in q, hint: q.hint, explain: q.explain });
    },
  }),
];

export default concepts;
