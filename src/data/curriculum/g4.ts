/** Grade 4 — Fraction Falls. Stage 2 (Builder). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, fracBar, shapeSvg, tag, tags, steps, countUp, widgetQ, orderQ, orderBy } from '../../challenges/problem';
import { Frac, fmt } from '../../core/frac';
import type { Concept } from '../types';

const gcdI = (a: number, b: number): number => (b ? gcdI(b, a % b) : a);

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The standard addition algorithm, one place per line. */
function columnAdd(a: number, b: number): string {
  const lines: string[] = [];
  const n = Math.max(String(a).length, String(b).length);
  let carry = 0;
  for (let i = 0; i < n; i++) {
    const da = Math.floor(a / 10 ** i) % 10;
    const db = Math.floor(b / 10 ** i) % 10;
    const s = da + db + carry;
    lines.push(`${cap(PLACES[i])}: ${da} + ${db}${carry ? ' + 1' : ''} = ${s}${s >= 10 ? `. Write ${s % 10} and carry 1.` : '.'}`);
    carry = s >= 10 ? 1 : 0;
  }
  if (carry) lines.push(`The last carry starts the ${PLACES[n]} place.`);
  return steps(...lines, `So $${a} + ${b} = ${a + b}$. The answer is **${fmt(a + b)}**.`);
}

/** Subtraction as counting up from the smaller number, with an addition check. */
function countUpSub(a: number, b: number): string {
  const c = countUp(b, a);
  return steps(`Count up from ${b} to ${a}: ${c.text}.`, `${c.sum}.`, `Check: $${a - b} + ${b} = ${a}$. The answer is **${fmt(a - b)}**.`);
}

/** Why one whole number is greater: more digits, or the first place where the digits differ. */
function compareWhy(x: number, y: number): string {
  const sx = String(x);
  const sy = String(y);
  if (sx.length !== sy.length) return `${fmt(sx.length > sy.length ? x : y)} has more digits, so it is greater.`;
  for (let i = 0; i < sx.length; i++) {
    if (sx[i] !== sy[i]) {
      const big = +sx[i] > +sy[i] ? x : y;
      return `Compare from the left. The first digits that differ are in the ${PLACES[sx.length - 1 - i]} place: ${sx[i]} and ${sy[i]}. So ${fmt(big)} is greater.`;
    }
  }
  return 'Every digit matches, so the numbers are equal.';
}

const concepts: Concept[] = [
  def({
    id: 'g4-factors',
    title: 'Factors, Multiples & Primes',
    grade: 4,
    domain: 'ops',
    std: ['4.OA.B.4'],
    prereqs: ['g3-facts'],
    related: ['g6-gcf'],
    summary: 'Find factor pairs, list multiples, and tell prime numbers from composite ones.',
    bigIdea: 'A **prime** has exactly two factors (1 and itself). Every whole number is built from primes.',
    hook: '🎨 You have 12 square tiles to make a rectangle. How many different rectangles can you build? And why can 13 tiles only make one?',
    lenses: [
      hands('Rectangle Builder', 'Use the array model to build every rectangle with 12 tiles: 1 × 12, 2 × 6, 3 × 4. Each side length is a **factor**. Try 13 tiles!', 0),
      visual('Factor Rainbows', 'Write factors of 24 in order and connect pairs: 1–24, 2–12, 3–8, 4–6. The arcs nest like a rainbow.'),
      pattern('Prime Sieve', 'Cross out multiples of 2, 3, 5, 7 from 1–100. What survives are the **primes**: 2, 3, 5, 7, 11, 13, …'),
      symbol('Vocabulary', '**Factor** of 12: divides it evenly (1, 2, 3, 4, 6, 12). **Multiple** of 4: 4, 8, 12, 16… **Prime**: exactly 2 factors. **Composite**: more than 2. (1 is neither.)'),
    ],
    realWorld: ['Arranging chairs in equal rows', 'Packing items in equal bags', 'Secret codes on the internet use huge primes 🔐'],
    explore: [W('array', { mode: 'array', rows: 3, cols: 4, factors: true })],
    vocab: ['factor', 'multiple', 'prime', 'composite', 'factor pair'],
    gen: (r, L) => {
      // Answer by doing: build an array (a factor pair) for a number.
      if (r.chance(0.35)) {
        const nn = r.pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48]);
        const fs = Array.from({ length: 9 }, (_, i) => i + 2).filter((f) => nn % f === 0 && nn / f <= 10 && nn / f >= 2 && f !== nn / f);
        const rows = r.pick(fs);
        const cols = nn / rows;
        const byRows = L === 1 || r.chance(0.5);
        return widgetQ(byRows ? `Build an array of **${nn}** squares with **${rows} rows**.` : `Build an array of **${nn}** squares with **${cols} in each row**.`, { w: 'array', rows, cols }, {
          wrong: [[{ rows: cols, cols: rows }, 'array-rows-cols']],
          hint: byRows ? `${nn} squares in ${rows} equal rows: how many in each row?` : `${nn} squares, ${cols} in each row: how many rows?`,
          explain: steps(byRows ? `Share ${nn} into ${rows} equal rows: $${nn} \\div ${rows} = ${cols}$.` : `Make rows of ${cols}: $${nn} \\div ${cols} = ${rows}$ rows.`, `So the array is ${rows} rows of ${cols}: $${rows} \\times ${cols} = ${nn}$.`, `**${rows} rows of ${cols}**: ${rows} and ${cols} are a factor pair of ${nn}.`),
        });
      }
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      const comps = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 21, 22, 25, 27, 33, 35, 39, 49, 51];
      if (L === 1) {
        const n = r.pick([12, 16, 18, 20, 24, 30, 36]);
        // Any factor from 2 to n/2, so the right answer is not always the smallest choice.
        const f = r.pick(Array.from({ length: n / 2 - 1 }, (_, i) => i + 2).filter((x) => n % x === 0));
        const nf = r.sample([3, 5, 6, 7, 8, 9, 10, 11, 13, 14].filter((x) => n % x !== 0), 2);
        return mc(`Which is a factor of **${n}**?`, f, tags('factor-multiple', ...nf, n * 2), {
          hint: `A factor divides ${n} with nothing left over. Try dividing ${n} by each choice.`,
          explain: steps(`$${n} \\div ${f} = ${n / f}$ with nothing left over.`, `So ${f} is a factor of ${n}: $${f} \\times ${n / f} = ${n}$.`, `The answer is **${f}**.`),
        });
      }
      if (L === 2) {
        const p = r.pick(primes);
        const wrong = r.sample(comps, 3);
        const sf = (c: number) => [2, 3, 5, 7].find((x) => c % x === 0)!;
        return mc('Which number is **prime**?', p, wrong.map((c) => tag(c, c % 2 ? 'odd-is-prime' : 'prime-definition')), {
          hint: 'A prime has exactly two factors: 1 and itself. Try dividing each number by 2, 3, 5 and 7.',
          explain: steps(`The others have more than two factors: ${wrong.map((c) => `${c} = ${sf(c)} × ${c / sf(c)}`).join(', ')}.`, `${p} can be divided evenly only by 1 and ${p}.`, `So **${p}** is prime.`),
        });
      }
      const n = r.pick([12, 18, 20, 24, 28, 30, 36, 40, 48]);
      const fs = Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0);
      const pairs = fs.filter((x) => x * x <= n).map((x) => `${x} × ${n / x}`);
      return num(`How many factors does **${n}** have?`, fs.length, {
        hint: `List factor pairs: 1 × ${n}, 2 × …`,
        explain: steps(`Factor pairs: ${pairs.join(', ')}.`, `The factors are ${fs.join(', ')}.`, `That is **${fs.length}** factors.`),
      });
    },
  }),

  def({
    id: 'g4-multcompare',
    title: 'Times as Many',
    grade: 4,
    domain: 'ops',
    std: ['4.OA.A.1', '4.OA.A.2'],
    prereqs: ['g3-facts'],
    related: ['g6-ratios'],
    summary: 'Multiplication can compare: 35 is 5 times as many as 7.',
    bigIdea: '"Times as many" is **scaling**: one amount stretched to make another.',
    hook: '🐘 An elephant eats about 6 times as much as a horse. If the horse eats 25 kg of food, how much does the elephant eat?',
    lenses: [
      visual('Compare With Bars', 'Draw the horse’s bar: 25. The elephant’s bar is **6 of those bars** laid end to end: $6 \\times 25 = 150$ kg.', 0),
      story('Growing Plants', 'Sam’s sunflower is 3 times as tall as Maya’s 40 cm sunflower: $3 \\times 40 = 120$ cm. Multiplying compares by **how many times**, not by how much more.'),
      model('More vs. Times', '"8 **more** than 4" is $4 + 8 = 12$. "3 **times as many** as 4" is $3 \\times 4 = 12$. Additive vs. multiplicative comparison!'),
      symbol('Equations', '$35 = 5 \\times 7$: "35 is 5 times as many as 7" and also "7 times as many as 5".'),
    ],
    realWorld: ['A bike costs 4 times as much as a helmet', 'Population comparisons', 'A cheetah runs 3 times as fast as you'],
    explore: [W('ratio', { mode: 'tape', a: 1, b: 6 })],
    gen: (r, L) => {
      const a = r.int(2, 12);
      const k = r.int(2, 9);
      if (L === 1)
        return num(`Ben has ${a} stickers. Ana has ${k} times as many. How many stickers does Ana have?`, a * k, {
          hint: '“Times as many” means multiply.',
          explain: steps(`Ana has ${k} times as many as Ben’s ${a}.`, `$${k} \\times ${a} = ${a * k}$.`, `Ana has **${a * k}** stickers.`),
        });
      if (L === 2)
        return num(`A rope is ${a * k} m long. That is ${k} times as long as a ribbon. How long is the ribbon?`, a, {
          unit: 'm',
          hint: `The rope is ${k} times the ribbon, so the ribbon is the rope divided by ${k}.`,
          explain: steps(`${k} times the ribbon is ${a * k} m.`, `$${a * k} \\div ${k} = ${a}$.`, `The ribbon is **${a}** m long.`),
        });
      return mc(`Tom has ${a} cards. Kim has ${k} times as many. Which equation shows Kim’s cards $c$?`, `$c = ${k} \\times ${a}$`, tags('times-as-many-add', `$c = ${k} + ${a}$`, `$c = ${a} \\div ${k}$`, `$c = ${a} - ${k}$`), {
        hint: '“Times as many” is a multiplication word.',
        explain: steps(`Kim has ${k} times as many as Tom’s ${a} cards.`, `“Times as many” means multiply: $c = ${k} \\times ${a}$.`, `That is ${k * a} cards.`),
      });
    },
  }),

  def({
    id: 'g4-patterns',
    title: 'Shape & Number Patterns',
    grade: 4,
    domain: 'alg',
    std: ['4.OA.C.5'],
    prereqs: ['g3-patterns'],
    related: ['a1-sequences'],
    summary: 'Generate patterns from a rule and notice features the rule does not say directly.',
    bigIdea: 'A rule like "add 3, start at 1" makes 1, 4, 7, 10… and **hidden features** appear: odd, even, odd, even.',
    hook: '🏰 A castle is built of towers: each new tower needs 3 more blocks than the last. How many blocks will the 20th tower need?',
    lenses: [
      hands('Growing Towers', 'In the pattern builder, watch each step grow by the same amount. Predict before you press next!', 0),
      pattern('Hidden Features', 'Rule "start at 1, add 3": 1, 4, 7, 10, 13… The numbers alternate **odd, even, odd, even**. Why? Adding an odd number flips odd ↔ even.'),
      model('From Pattern to Formula', 'Step $n$ has $1 + 3(n - 1)$ blocks. Step 20: $1 + 3 \\times 19 = 58$. A formula lets you jump ahead without drawing every step.'),
      symbol('Input-Output Tables', 'Step: 1, 2, 3, 4 → Blocks: 1, 4, 7, 10. Each step adds 3.'),
    ],
    realWorld: ['Saving the same amount each week', 'Stacking chairs', 'Patterns in tiled floors'],
    explore: [W('sequence', { mode: 'growing', a: 1, d: 3 })],
    gen: (r, L) => {
      const a = r.int(1, 15);
      const d = r.int(2, 9);
      const seq = [a, a + d, a + 2 * d, a + 3 * d];
      if (L === 1)
        return num(`Rule: start at ${a}, add ${d}. What is the 5th number?`, a + 4 * d, {
          hint: 'Write the numbers in order, adding the same amount each time.',
          explain: steps(`The numbers go ${[...seq, a + 4 * d].join(', ')}.`, `The 5th number is **${a + 4 * d}**.`),
        });
      if (L === 2) {
        const odd = d % 2 === 1;
        const kind = a % 2 ? 'odd' : 'even';
        const all = ['It alternates between odd and even', 'Every number is odd', 'Every number is even'];
        const ans = odd ? all[0] : `Every number is ${kind}`;
        return mc(`Pattern ${seq.join(', ')}… Which is true?`, ans, [...tags('parity-rule', ...all.filter((x) => x !== ans)), tag('Every number is a multiple of 10', 'pattern-rule')], {
          hint: `Is each number odd or even? What does adding ${d} do?`,
          explain: odd
            ? steps(`${d} is odd. Adding an odd number switches odd to even and even to odd.`, `So the pattern goes ${seq.map((x) => (x % 2 ? 'odd' : 'even')).join(', ')}: **it alternates between odd and even**.`)
            : steps(`${d} is even. Adding an even number keeps odd numbers odd and even numbers even.`, `${a} is ${kind}, so **every number is ${kind}**.`),
        });
      }
      return num(`Pattern ${seq.join(', ')}… What is the **20th** number?`, a + 19 * d, {
        hint: 'How many jumps are there from the 1st number to the 20th?',
        explain: steps(`The pattern starts at ${a} and adds ${d} each time.`, `The 20th number is 19 jumps after the first: $${a} + 19 \\times ${d} = ${a} + ${19 * d}$.`, `That is **${a + 19 * d}**.`),
      });
    },
  }),

  def({
    id: 'g4-placevalue',
    title: 'Place Value to a Million',
    grade: 4,
    domain: 'number',
    std: ['4.NBT.A.1', '4.NBT.A.2', '4.NBT.A.3'],
    prereqs: ['g3-rounding'],
    summary: 'Each place is 10 times the place to its right; read, write, compare and round big numbers.',
    bigIdea: 'Every place is **ten times** the one on its right: ones, tens, hundreds, thousands, …',
    hook: '🏟️ A stadium holds 68,452 fans. What does each digit really mean? And is it closer to 68,000 or 69,000?',
    lenses: [
      hands('Block Factory', 'In 3D, 10 cubes make a rod, 10 rods make a flat, 10 flats make a big cube (1,000). The pattern goes on forever!', 0),
      pattern('×10 Each Step Left', 'The 7 in 700 is 10 times the 7 in 70. Move one place left → **10 times** bigger.'),
      story('Counting a Crowd', 'Ushers count fans in sections of 1,000. 68 sections of a thousand, plus 452 more: 68,452.'),
      symbol('Periods and Rounding', 'Read by periods: 68 **thousand**, 452. Expanded: $60{,}000 + 8{,}000 + 400 + 50 + 2$. Rounded to the nearest thousand: **68,000**.'),
    ],
    realWorld: ['Populations of cities', 'Distances to space', 'Prices of houses and cars'],
    explore: [W('baseten', { value: 2345, max: 9999 }), W('numberline', { mode: 'round', a: 37 }, '⚽ Rounding')],
    gen: (r, L) => {
      // Answer by doing: order large numbers.
      if (r.chance(0.35)) {
        const base = r.int(10, 99) * 1000 + r.int(0, 999);
        const s2 = String(base);
        const swapped = +(s2.slice(0, 2) + s2[3] + s2[2] + s2.slice(4));
        // A 6-digit number starting with 1 and a 4-digit one starting with 5–9: ordering by the first digit gets them wrong.
        const vals = [...new Set([base, swapped === base ? base + 90 : swapped, r.int(5000, 9999), r.int(100, 199) * 1000 + r.int(0, 999)])].sort((x, y) => x - y);
        const byFirst = vals.map((_, i) => i).sort((a, b) => String(vals[a]).localeCompare(String(vals[b])));
        return orderQ('Order from **least** to **greatest**.', vals.map((v) => fmt(v)), {
          ends: ['least', 'greatest'],
          wrong: [[byFirst, 'more-digits']],
          hint: 'Count the digits first: more digits means a bigger number. Then compare place by place from the left.',
          explain: steps('A number with more digits is bigger.', 'When two numbers have the same number of digits, compare from the left until a digit differs.', `Least to greatest: **${vals.map((v) => fmt(v)).join(', ')}**.`),
        });
      }
      let n = r.int(10000, 999999);
      if (L === 1) {
        // Ask about a digit that appears only once, so "the 3" points to one place.
        let pos = 0;
        for (let tries = 0; tries < 40 && !pos; tries++) {
          const ds = String(n).split('');
          const ok = [1, 2, 3, 4].filter((p) => {
            const d = Math.floor(n / 10 ** p) % 10;
            return d > 0 && ds.filter((x) => +x === d).length === 1;
          });
          if (ok.length) pos = r.pick(ok);
          else n = r.int(10000, 999999);
        }
        if (!pos) {
          n = 123456;
          pos = 2;
        }
        const digit = Math.floor(n / 10 ** pos) % 10;
        const val = digit * 10 ** pos;
        return mc(`What is the value of the **${digit}** in ${fmt(n)}?`, val, [...tags('place-shift', val / 10, val * 10, val * 100), tag(digit, 'digit-not-value')], {
          hint: `Find the ${digit}. Name the places from the right: ones, tens, hundreds, thousands, ten thousands.`,
          explain: steps(`In ${fmt(n)}, the ${digit} is in the ${PLACES[pos]} place.`, `So it is worth ${digit} × ${fmt(10 ** pos)} = ${fmt(val)}.`, `The answer is **${fmt(val)}**.`),
        });
      }
      if (L === 2) {
        const p = r.pick([1000, 10000]);
        const ans = Math.round(n / p) * p;
        const lo = Math.floor(n / p) * p;
        const next = Math.floor(n / (p / 10)) % 10;
        return num(`Round **${fmt(n)}** to the nearest ${fmt(p)}.`, ans, {
          hint: `Look at the digit just to the right of the ${PLACES[p === 1000 ? 3 : 4]} place. 5 or more rounds up.`,
          explain: steps(`${fmt(n)} is between ${fmt(lo)} and ${fmt(lo + p)}.`, `The next digit to the right is ${next}, so round ${next >= 5 ? 'up' : 'down'}.`, `${fmt(n)} rounds to **${fmt(ans)}**.`),
        });
      }
      const m = n + r.pick([-1, 1]) * r.pick([10, 100, 1000]);
      const sign = n > m ? '>' : '<';
      return mc(`Choose the sign: ${fmt(n)} __ ${fmt(m)}`, `$${sign}$`, ['$<$', '$=$', '$>$'].map((x) => (x === `$${sign}$` ? x : tag(x, x === '$=$' ? 'compare-biggest-place' : 'sign-direction'))), {
        keep: true,
        hint: 'Line up the places. Compare from the biggest place until two digits are different.',
        explain: steps(compareWhy(n, m), `So ${fmt(n)} ${sign} ${fmt(m)}. The open side of the sign faces the bigger number.`),
      });
    },
  }),

  def({
    id: 'g4-addsub',
    title: 'The Standard Algorithm',
    grade: 4,
    domain: 'ops',
    std: ['4.NBT.B.4'],
    prereqs: ['g2-addsub1000', 'g4-placevalue'],
    summary: 'Add and subtract multi-digit whole numbers fluently with the standard column algorithm.',
    bigIdea: 'The algorithm is **place value on autopilot**: line up places, work right to left, regroup as needed.',
    hook: '✈️ A plane flies 3,478 km on Monday and 2,965 km on Tuesday. How far in total? Let’s master the method pilots and accountants use.',
    lenses: [
      symbol('Column Addition', '$\\begin{array}{r} \\overset{1}{3}\\overset{1}{4}\\overset{1}{7}8 \\\\ +\\,2\\,9\\,6\\,5 \\\\ \\hline 6\\,4\\,4\\,3 \\end{array}$\n\nEach small 1 is a regrouped ten, hundred or thousand.'),
      hands('Regroup With Blocks', 'Build both numbers with 3D blocks. Trade 10 cubes for a rod, 10 rods for a flat. The algorithm records these trades.', 0),
      visual('Subtracting Across Zeros', '$4{,}000 - 1{,}236$: break 1 thousand into 9 hundreds, 9 tens and 10 ones in one move.'),
      model('Check With Estimation', '$3{,}478 + 2{,}965 \\approx 3{,}500 + 3{,}000 = 6{,}500$. Our answer 6,443 is close. ✓'),
    ],
    realWorld: ['Tracking miles on a road trip', 'Balancing a budget', 'Adding up big scores'],
    explore: [W('baseten', { value: 1478, max: 9999 })],
    gen: (r, L) => {
      const a = r.int(1000, L === 3 ? 90000 : 9000);
      const b = r.int(1000, a);
      const subHint = 'Line up the places and regroup when a top digit is too small. Or count up from the smaller number.';
      if (L === 3 && r.chance(0.5)) {
        const big = r.int(2, 9) * 1000;
        const s = r.int(101, big - 1);
        return num(`$${fmt(big)} - ${fmt(s)} = \\,?$`, big - s, { hint: subHint, explain: countUpSub(big, s) });
      }
      return r.chance(0.5)
        ? num(`$${fmt(a)} + ${fmt(b)} = \\,?$`, a + b, { hint: 'Line up the places. Add from the ones, and carry when a place makes 10 or more.', explain: columnAdd(a, b) })
        : num(`$${fmt(a)} - ${fmt(b)} = \\,?$`, a - b, { hint: subHint, explain: countUpSub(a, b) });
    },
  }),

  def({
    id: 'g4-multidigit',
    title: 'Multi-Digit Multiplication',
    grade: 4,
    domain: 'ops',
    std: ['4.NBT.B.5'],
    prereqs: ['g3-mult10', 'g3-multprops'],
    related: ['g3-area', 'a1-polynomials'],
    summary: 'Multiply up to 4-digit by 1-digit and 2-digit by 2-digit numbers with area models and partial products.',
    bigIdea: 'Split numbers by place value and multiply the parts: **area model = distributive property**.',
    hook: '🌻 A field has 23 rows of sunflowers with 14 in each row. How many sunflowers? Break the field into easy rectangles!',
    lenses: [
      hands('Area Model', 'Split 23 × 14 into $(20 + 3) \\times (10 + 4)$. The rectangle breaks into four parts: 200, 80, 30, 12. Add them: **322**.', 0),
      visual('Partial Products', '$\\begin{array}{r} 23 \\\\ \\times 14 \\\\ \\hline 12 \\\\ 80 \\\\ 30 \\\\ 200 \\\\ \\hline 322 \\end{array}$'),
      story('Planting Rows', 'The farmer counts 20 rows of 14 (280) and 3 more rows of 14 (42). 280 + 42 = 322. Same answer, different split!'),
      proof('Why It Works', '$(20 + 3)(10 + 4) = 20 \\cdot 10 + 20 \\cdot 4 + 3 \\cdot 10 + 3 \\cdot 4$. This exact idea becomes multiplying polynomials in algebra!'),
    ],
    realWorld: ['Seats in a stadium section', 'Cost of 24 tickets at \\$15', 'Number of hours in 3 weeks'],
    explore: [W('array', { mode: 'partial', a: 23, b: 14 })],
    gen: (r, L) => {
      if (L === 1) {
        const a = r.int(12, 99);
        const b = r.int(2, 9);
        const t = Math.floor(a / 10) * 10;
        const o = a % 10;
        return num(`$${a} \\times ${b} = \\,?$`, a * b, {
          hint: o ? `Split ${a} into ${t} + ${o}. Multiply each part by ${b}.` : `${a} is ${t / 10} tens. Multiply ${t / 10} by ${b}, then think in tens.`,
          explain: o
            ? steps(`Split ${a} into ${t} and ${o}.`, `$${t} \\times ${b} = ${t * b}$ and $${o} \\times ${b} = ${o * b}$.`, `$${t * b} + ${o * b} = ${a * b}$. The answer is **${a * b}**.`)
            : steps(`$${t / 10} \\times ${b} = ${(t / 10) * b}$.`, `So $${a} \\times ${b}$ is ${(t / 10) * b} tens: ${a * b}. The answer is **${a * b}**.`),
        });
      }
      if (L === 2) {
        const a = r.int(11, 99);
        const b = r.int(11, 99);
        const [ta, oa, tb, ob] = [Math.floor(a / 10) * 10, a % 10, Math.floor(b / 10) * 10, b % 10];
        const parts = [
          [ta, tb],
          [ta, ob],
          [oa, tb],
          [oa, ob],
        ].filter(([x, y]) => x && y);
        return num(`$${a} \\times ${b} = \\,?$`, a * b, {
          hint: `Split: (${ta} + ${oa}) × (${tb} + ${ob}). Multiply every part by every part.`,
          explain: steps(
            `Split both numbers: ${a} = ${ta} + ${oa} and ${b} = ${tb} + ${ob}.`,
            `Multiply each pair: ${parts.map(([x, y]) => `$${x} \\times ${y} = ${x * y}$`).join(', ')}.`,
            `Add them: $${parts.map(([x, y]) => x * y).join(' + ')} = ${a * b}$. The answer is **${fmt(a * b)}**.`,
          ),
        });
      }
      const a = r.int(1000, 4999);
      const b = r.int(3, 9);
      const bits = [1000, 100, 10, 1].map((p) => Math.floor(a / p) % 10 * p).filter(Boolean);
      return num(`$${fmt(a)} \\times ${b} = \\,?$`, a * b, {
        hint: `Split ${fmt(a)} into thousands, hundreds, tens and ones. Multiply each part by ${b}.`,
        explain: steps(`Split ${a} = ${bits.join(' + ')}.`, `Multiply each part by ${b}: ${bits.map((p) => `$${p} \\times ${b} = ${p * b}$`).join(', ')}.`, `Add them: $${bits.map((p) => p * b).join(' + ')} = ${a * b}$. The answer is **${fmt(a * b)}**.`),
      });
    },
  }),

  def({
    id: 'g4-longdiv',
    title: 'Division With Remainders',
    grade: 4,
    domain: 'ops',
    std: ['4.NBT.B.6', '4.OA.A.3'],
    prereqs: ['g4-multidigit', 'g3-div'],
    summary: 'Divide up to 4-digit numbers by 1-digit numbers and interpret remainders in context.',
    bigIdea: 'Divide **place by place**, from the biggest place down. What’s left over is the **remainder**.',
    hook: '🚐 154 students are going on a trip. Each van holds 8 students. How many vans do you need? (Hint: nobody gets left behind!)',
    lenses: [
      hands('Share the Blocks', 'Split 154 into 8 equal groups with blocks: share the hundreds, break leftovers into tens, then ones. 19 each, 2 left over.', 0),
      model('What Do Remainders Mean?', '$154 \\div 8 = 19$ R 2. Vans: you need **20** (round up). Equal bags of candy: 19 each with 2 extra. **Context decides!**'),
      visual('Partial Quotients', 'Take away easy chunks: $8 \\times 10 = 80$ (74 left), $8 \\times 9 = 72$ (2 left). Quotient: $10 + 9 = 19$, remainder 2.'),
      symbol('Check Your Work', '$\\text{divisor} \\times \\text{quotient} + \\text{remainder} = \\text{dividend}$\n\n$8 \\times 19 + 2 = 154$ ✓'),
    ],
    realWorld: ['Splitting a bill among friends', 'Packing eggs into cartons', 'Planning vans or tables for an event'],
    explore: [W('array', { mode: 'share', total: 22, groups: 4 })],
    gen: (r, L) => {
      // Answer by doing: put the steps of a round of long division in order (a Parsons problem).
      if (r.chance(0.35)) {
        const d2 = r.int(3, 9);
        const a2 = r.int(d2, 9);
        const b2 = r.int(0, 9);
        const q1 = Math.floor(a2 / d2);
        const r1 = a2 - q1 * d2;
        const next = r1 * 10 + b2;
        const c2 = r.int(0, 9);
        const n2 = a2 * 100 + b2 * 10 + c2;
        const items = [
          `**Divide:** ${a2} ÷ ${d2} is ${q1}, so write ${q1} on top.`,
          `**Multiply:** $${q1} \\times ${d2} = ${q1 * d2}$.`,
          `**Subtract:** $${a2} - ${q1 * d2} = ${r1}$.`,
          `**Bring down** the ${b2} to make ${next}.`,
        ];
        if (L === 3) items.push(`**Divide again:** ${next} ÷ ${d2} is ${Math.floor(next / d2)}.`);
        return orderQ(`Put the first steps of $${n2} \\div ${d2}$ in order.`, items, {
          ends: ['first', 'last'],
          wrong: [[[0, 2, 1, 3, 4].slice(0, items.length), 'division-steps'], [[3, 0, 1, 2, 4].slice(0, items.length), 'division-steps']],
          hint: 'Each round of long division has four steps. What do you need before you can subtract?',
          explain: steps('Each round goes: divide, multiply, subtract, bring down.', `Divide ${a2} by ${d2}, multiply ${q1} × ${d2} to see how much is used, subtract to find what is left, then bring down the next digit.`, `So the order is **divide, multiply, subtract, bring down**${L === 3 ? ', then divide again' : ''}.`),
        });
      }
      const d = r.int(3, 9);
      const q = r.int(L === 1 ? 5 : 12, L === 1 ? 12 : 250);
      const rem = r.int(0, d - 1);
      const n = d * q + rem;
      if (L === 1)
        return num(`$${n} \\div ${d}$ = ? (whole number part)`, q, {
          hint: `How many groups of ${d} fit in ${n}? Use multiplication facts to check.`,
          explain: steps(`$${d} \\times ${q} = ${d * q}$, and $${d} \\times ${q + 1} = ${d * (q + 1)}$ is too big.`, `So ${q} groups of ${d} fit, with ${rem} left over.`, `The whole-number part is **${q}**.`),
        });
      if (L === 2)
        return num(`What is the **remainder** of $${n} \\div ${d}$?`, rem, {
          hint: `Find the biggest multiple of ${d} that fits in ${n}. What is left over?`,
          explain: steps(`$${d} \\times ${q} = ${d * q}$ is the biggest multiple of ${d} that fits in ${n}.`, `$${n} - ${d * q} = ${rem}$.`, `The remainder is **${rem}**.`),
        });
      const need = rem ? q + 1 : q;
      return num(`${n} people need rides. Each car holds ${d}. How many cars are needed?`, need, {
        hint: 'Divide, then think about anyone left over. Do they need a car too?',
        explain: steps(
          `$${n} \\div ${d} = ${q}$ R ${rem}.`,
          rem ? `${q} cars carry ${d * q} people. ${rem} ${rem === 1 ? 'person is' : 'people are'} left over and need one more car.` : `${q} cars carry everyone, with no one left over.`,
          `So **${need}** cars are needed.`,
        ),
      });
    },
  }),

  def({
    id: 'g4-fraceq',
    title: 'Equivalent Fractions',
    grade: 4,
    domain: 'frac',
    std: ['4.NF.A.1', '4.NF.A.2'],
    prereqs: ['g3-fraceq', 'g4-factors'],
    summary: 'Multiply top and bottom by the same number to get an equivalent fraction; compare using common denominators or benchmarks.',
    bigIdea: '$\\dfrac{a}{b} = \\dfrac{n \\times a}{n \\times b}$: cutting every piece into $n$ parts multiplies **both** counts by $n$.',
    hook: '🍰 Is $\\tfrac{3}{4}$ of a cake more or less than $\\tfrac{5}{8}$? Different-sized pieces make it tricky… unless you cut them to match!',
    lenses: [
      hands('Slice Again', 'In the fraction lab, multiply the pieces: every fourth splits into 2 eighths. $\\tfrac{3}{4}$ becomes $\\tfrac{6}{8}$, and now you can compare with $\\tfrac{5}{8}$.', 0),
      proof('Why Multiplying Works', 'Cutting each of the $b$ pieces into $n$ smaller pieces makes $n \\times b$ pieces in the whole, and the $a$ shaded pieces become $n \\times a$. The shaded **amount** doesn’t change.'),
      visual('Benchmark: One Half', '$\\tfrac{3}{8}$ is less than $\\tfrac{1}{2}$ (since $\\tfrac{4}{8} = \\tfrac12$), and $\\tfrac{3}{5}$ is more. So $\\tfrac{3}{8} < \\tfrac{3}{5}$.'),
      symbol('Common Denominators', 'Compare $\\tfrac{3}{4}$ and $\\tfrac{5}{8}$: $\\tfrac{3}{4} = \\tfrac{6}{8} > \\tfrac{5}{8}$. Or simplify: $\\tfrac{6}{8} = \\tfrac{3}{4}$ by dividing by the common factor 2.'),
    ],
    realWorld: ['Comparing test scores out of different totals', 'Doubling recipes', 'Reading inch rulers (4/8 = 1/2)'],
    explore: [W('fraction', { mode: 'equiv', n: 3, d: 4 }), W('fraction', { mode: 'compare', n: 3, d: 4, n2: 5, d2: 8 }, '⚖️ Compare')],
    gen: (r, L) => {
      // Answer by doing: order fractions with different denominators.
      if (L > 1 && r.chance(0.4)) {
        const POOL: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [3, 8], [5, 8], [5, 6], [2, 5], [3, 5], [7, 10], [1, 6], [5, 12], [7, 12]];
        let pick: [number, number][] = [];
        // Distinct values, and comparing only tops or only bottoms must give a different order.
        const misleads = (ps: [number, number][]) => orderBy(ps, ([a]) => a).some((v, i) => v !== i) || orderBy(ps, ([, b]) => b).some((v, i) => v !== i);
        for (let i = 0; i < 40; i++) {
          pick = r.sample(POOL, L === 2 ? 3 : 4).sort((x, y) => x[0] / x[1] - y[0] / y[1]);
          if (new Set(pick.map(([a, b]) => a / b)).size === pick.length && misleads(pick)) break;
        }
        const L2 = pick.map(([, b]) => b).reduce((a, b) => (a * b) / gcdI(a, b));
        const items = pick.map(([a, b]) => `$\\tfrac{${a}}{${b}}$`);
        return orderQ('Order from **least** to **greatest**.', items, {
          ends: ['least', 'greatest'],
          wrong: [[orderBy(pick, ([a]) => a), 'numerator-compare'], [orderBy(pick, ([, b]) => b), 'bigger-denominator']],
          hint: 'Rename the fractions with a common denominator, or compare each one with 1/2.',
          explain: steps(`Use the common denominator ${L2}: ${pick.map(([a, b]) => `$\\tfrac{${a}}{${b}} = \\tfrac{${(a * L2) / b}}{${L2}}$`).join(', ')}.`, 'With the same size pieces, compare the tops.', `Least to greatest: **${pick.map(([a, b]) => `${a}/${b}`).join(', ')}**.`),
        });
      }
      const d = r.int(2, 6);
      const n = r.int(1, d - 1);
      const k = r.int(2, 5);
      if (L === 1)
        return num(`$\\dfrac{${n}}{${d}} = \\dfrac{\\square}{${d * k}}$`, n * k, {
          hint: `What was ${d} multiplied by to make ${d * k}? Do the same to the top.`,
          explain: steps(`$${d} \\times ${k} = ${d * k}$, so the bottom was multiplied by ${k}.`, `Multiply the top by ${k} too: $${n} \\times ${k} = ${n * k}$.`, `The missing number is **${n * k}**.`),
        });
      if (L === 2) {
        const f = new Frac(n * k, d * k);
        const g = (n * k) / f.n;
        const frac = (x: number, y: number) => `$\\frac{${x}}{${y}}$`;
        // Wrong ways to simplify: change only one part, or subtract the same number from both.
        const wrong = [tag(frac(f.n, d * k), 'equiv-one-part'), tag(frac(n * k, f.d), 'equiv-one-part'), tag(frac(f.n, d * k - (n * k - f.n)), 'equiv-add')];
        return mc(`Simplify $\\dfrac{${n * k}}{${d * k}}$`, `$${f.tex()}$`, wrong, {
          hint: `Find a number that divides both ${n * k} and ${d * k}. Divide the top and the bottom by it.`,
          explain: steps(`${n * k} and ${d * k} can both be divided by ${g}.`, `$${n * k} \\div ${g} = ${f.n}$ and $${d * k} \\div ${g} = ${f.d}$.`, `So $\\frac{${n * k}}{${d * k}} = ${f.tex()}$.`),
        });
      }
      const a = new Frac(r.int(1, 7), 8, false);
      const b = new Frac(r.int(1, 3), 4, false);
      const A = `$\\frac{${a.n}}{${a.d}}$`;
      const B = `$\\frac{${b.n}}{${b.d}}$`;
      const hint = 'Rename the fourths as eighths: multiply the top and the bottom by 2. Then compare the tops.';
      const rename = `$\\frac{${b.n}}{4} = \\frac{${2 * b.n}}{8}$.`;
      if (a.eq(b))
        return mc(`Compare ${A} and ${B}`, 'They are equal', [...tags('numerator-compare', 'the first is greater', 'the second is greater'), 'They are equal'], {
          keep: true,
          hint,
          explain: steps(rename, `$\\frac{${a.n}}{8}$ and $\\frac{${2 * b.n}}{8}$ have the same top, so **they are equal**.`),
        });
      const big = a.val > b.val ? A : B;
      const small = a.val > b.val ? B : A;
      // Picking the fraction with the bigger bottom number is the "bigger denominator" idea; otherwise the tops were compared without renaming.
      const smallTag = (a.val > b.val ? b.d > a.d : a.d > b.d) ? 'bigger-denominator' : 'numerator-compare';
      return mc(`Which is greater: ${A} or ${B}?`, big, [A, B, 'They are equal'].map((x) => (x === big ? x : tag(x, x === small ? smallTag : 'numerator-compare'))), {
        keep: true,
        hint,
        explain: steps(rename, `Compare $\\frac{${a.n}}{8}$ with $\\frac{${2 * b.n}}{8}$: ${a.n} eighths ${a.n > 2 * b.n ? 'is more than' : 'is less than'} ${2 * b.n} eighths.`, `So ${big} is greater.`),
      });
    },
  }),

  def({
    id: 'g4-fracadd',
    title: 'Adding & Subtracting Fractions',
    grade: 4,
    domain: 'frac',
    std: ['4.NF.B.3'],
    prereqs: ['g4-fraceq'],
    summary: 'Add and subtract fractions and mixed numbers with like denominators.',
    bigIdea: 'Same-size pieces add like objects: **3 eighths + 2 eighths = 5 eighths**. The denominator names the piece; it does not change.',
    hook: '🧗 You climbed $\\tfrac{3}{8}$ of a wall before lunch and $\\tfrac{4}{8}$ after. How much of the wall have you climbed? How much is left?',
    lenses: [
      hands('Combine the Pieces', 'In the fraction lab, add two fractions with the same denominator. The shaded pieces slide together.', 0),
      story('Pizza Pieces', '3 slices of an 8-slice pizza plus 4 more slices: 7 slices, or $\\tfrac{7}{8}$ of the pizza. You don’t get “sixteenths”: the slices are still eighths!'),
      visual('Mixed Numbers', '$\\tfrac{11}{4}$ is 2 whole pizzas and 3 more fourths: $2\\tfrac{3}{4}$. Group every 4 fourths into a whole.', 1),
      symbol('The Rule', '$\\dfrac{a}{d} + \\dfrac{b}{d} = \\dfrac{a + b}{d}$\n\n$3\\tfrac{1}{4} - 1\\tfrac{3}{4} = 2\\tfrac{5}{4} - 1\\tfrac{3}{4} = 1\\tfrac{2}{4}$'),
    ],
    realWorld: ['Combining recipe amounts', 'Adding lengths in inches', 'Tracking how much of a book you read'],
    explore: [W('fraction', { mode: 'add', n: 3, d: 8, n2: 4, d2: 8 }), W('fraction', { mode: 'mixed', n: 11, d: 4 }, '🔢 Mixed Numbers')],
    gen: (r, L) => {
      const d = r.pick([3, 4, 5, 6, 8, 10, 12]);
      const a = r.int(1, d - 1);
      const b = r.int(1, d - 1);
      if (L === 1) {
        const s = Math.min(a + b, d);
        const bb = s - a || 1;
        const frac = (x: number, y: number) => `$\\frac{${x}}{${y}}$`;
        return mc(`$\\dfrac{${a}}{${d}} + \\dfrac{${bb}}{${d}} = \\,?$`, frac(a + bb, d), [tag(frac(a + bb, 2 * d), 'add-denominators'), ...tags('fraction-op-mixup', frac(a * bb, d), frac(a * bb, d * d))], {
          hint: 'The pieces are the same size. Add the tops; the bottom tells the size of the pieces.',
          explain: steps(`Both fractions count pieces of size $\\frac{1}{${d}}$.`, `${a} pieces + ${bb} pieces = ${a + bb} pieces.`, `So the sum is $\\frac{${a + bb}}{${d}}$: add the tops and keep the bottom.`),
        });
      }
      if (L === 2) {
        const hi = Math.max(a, b);
        const lo = Math.min(a, b);
        return num(`$\\dfrac{${hi}}{${d}} - \\dfrac{${lo}}{${d}} = \\dfrac{\\square}{${d}}$`, hi - lo, {
          hint: 'The pieces are the same size. Subtract the tops; the bottom stays the same.',
          explain: steps(`Both fractions count pieces of size $\\frac{1}{${d}}$.`, `${hi} pieces − ${lo} pieces = ${hi - lo} pieces.`, `So the box is **${hi - lo}**.`),
        });
      }
      const w1 = r.int(2, 5);
      const w2 = r.int(1, w1 - 1);
      const tot = (w1 * d + a + w2 * d + b) / d;
      const parts = a + b;
      return num(`$${w1}\\tfrac{${a}}{${d}} + ${w2}\\tfrac{${b}}{${d}} = \\,?$ (decimal or fraction)`, tot, {
        tol: 0.011,
        hint: 'Add the whole numbers. Add the fractions. If the fractions make a whole or more, regroup.',
        explain: steps(
          `Wholes: $${w1} + ${w2} = ${w1 + w2}$.`,
          `Parts: $\\frac{${a}}{${d}} + \\frac{${b}}{${d}} = \\frac{${parts}}{${d}}$${parts === d ? ', which is 1 whole' : parts > d ? `, which is $1\\tfrac{${parts - d}}{${d}}$` : ''}.`,
          `Total: $${new Frac(w1 * d + a + w2 * d + b, d).mixedTex()}$, about ${fmt(tot, 2)}.`,
        ),
      });
    },
  }),

  def({
    id: 'g4-fracmult',
    title: 'Whole Number × Fraction',
    grade: 4,
    domain: 'frac',
    std: ['4.NF.B.4'],
    prereqs: ['g4-fracadd', 'g3-mult'],
    summary: 'Multiply a fraction by a whole number as repeated addition of unit fractions.',
    bigIdea: '$3 \\times \\tfrac{2}{5}$ means **3 groups of $\\tfrac{2}{5}$**: $\\tfrac{6}{5}$.',
    hook: '🥤 Each smoothie needs $\\tfrac{3}{4}$ cup of yogurt. You’re making 5 smoothies. How much yogurt do you need?',
    lenses: [
      hands('Groups of Fractions', 'Set 5 groups of $\\tfrac{3}{4}$ in the fraction lab. Count the fourths: 15 of them!', 0),
      story('Smoothie Shop', '5 smoothies × $\\tfrac{3}{4}$ cup = 15 fourths of a cup = $3\\tfrac{3}{4}$ cups. You’ll need almost 4 cups.'),
      visual('Jumps on a Line', 'Five jumps of $\\tfrac{3}{4}$ on a number line land at $\\tfrac{15}{4}$.'),
      symbol('The Rule', '$n \\times \\dfrac{a}{b} = \\dfrac{n \\times a}{b}$, since $\\dfrac{a}{b} = a \\times \\dfrac{1}{b}$.'),
    ],
    realWorld: ['Scaling a recipe', 'Total distance of several short walks', 'Paint needed for several walls'],
    explore: [W('fraction', { mode: 'times', n: 3, d: 4, w: 5 })],
    gen: (r, L) => {
      const w = r.int(2, 9);
      const d = r.pick([2, 3, 4, 5, 6, 8]);
      const n = r.int(1, d - 1);
      const how = steps(`$${w} \\times \\frac{${n}}{${d}}$ means ${w} groups of ${n} piece${n > 1 ? 's' : ''}, each $\\frac{1}{${d}}$.`, `That is $${w} \\times ${n} = ${w * n}$ pieces of size $\\frac{1}{${d}}$.`);
      if (L <= 2)
        return mc(`$${w} \\times \\dfrac{${n}}{${d}} = \\,?$`, `$\\frac{${w * n}}{${d}}$`, [...tags('mult-whole-both', `$\\frac{${w * n}}{${w * d}}$`, `$\\frac{${n}}{${w * d}}$`), tag(`$\\frac{${w + n}}{${d}}$`, 'fraction-op-mixup')], {
          hint: `$${w} \\times \\frac{${n}}{${d}}$ is ${w} groups of $\\frac{${n}}{${d}}$. What size are the pieces?`,
          explain: steps(how, `So the product is $\\frac{${w * n}}{${d}}$: the pieces are still size $\\frac{1}{${d}}$.`),
        });
      return num(`Each lap is $\\tfrac{${n}}{${d}}$ mile. How many miles is ${w} laps? (fraction or decimal)`, (w * n) / d, {
        tol: 0.011,
        hint: 'Every lap is the same distance. Multiply the number of laps by the length of one lap.',
        explain: steps(how, `$\\frac{${w * n}}{${d}} = ${new Frac(w * n, d).mixedTex()}$ miles, about ${fmt((w * n) / d, 2)}.`),
      });
    },
  }),

  def({
    id: 'g4-decimals',
    title: 'Tenths & Hundredths',
    grade: 4,
    domain: 'frac',
    std: ['4.NF.C.5', '4.NF.C.6', '4.NF.C.7'],
    prereqs: ['g4-fraceq', 'g4-placevalue'],
    related: ['g2-money', 'g5-powers10'],
    summary: 'Write fractions with denominators 10 and 100 as decimals, and compare decimals.',
    bigIdea: 'Decimals are fractions in disguise: $0.7 = \\tfrac{7}{10}$ and $0.07 = \\tfrac{7}{100}$. Place value continues **past the ones**.',
    hook: '💵 A dollar is 100 cents. If a gum ball costs 7 cents, what part of a dollar is that? And why do prices have a little dot in them?',
    lenses: [
      hands('Shade the Grid', 'A 10 × 10 grid is one whole. Shade a column: $\\tfrac{1}{10} = 0.1$. Shade one tiny square: $\\tfrac{1}{100} = 0.01$.', 0),
      story('Money Is Decimals', '$\\$0.75$ means 75 cents = $\\tfrac{75}{100}$ of a dollar. Seven dimes is 0.7 of a dollar, and so is 70 pennies: $0.7 = 0.70$!'),
      visual('Decimal Number Line', 'Between 0 and 1 there are 10 tenths. Zoom into one tenth and you find 10 hundredths.', 1),
      symbol('Comparing Decimals', 'Compare place by place: $0.6 > 0.58$ because 6 tenths beat 5 tenths. Adding a zero doesn’t change value: $0.6 = 0.60$.'),
    ],
    realWorld: ['Prices in stores', 'Race times like 9.58 seconds', 'Batting averages and scores'],
    explore: [W('decimal', { mode: 'grid', value: 0.37 }), W('numberline', { mode: 'decimal', min: 0, max: 1 }, '📏 Decimal Line')],
    vocab: ['decimal point', 'tenths', 'hundredths'],
    gen: (r, L) => {
      // Answer by doing: shade hundredths, or order decimals.
      if (r.chance(0.4)) {
        if (L < 3 && r.chance(0.6)) {
          let t2 = r.int(1, 9);
          let o2 = r.int(1, 9);
          if (t2 === o2) o2 = o2 === 9 ? 1 : o2 + 1;
          const n2 = 10 * t2 + o2;
          const dec = (n2 / 100).toFixed(2);
          return widgetQ(`Shade **${dec}** of the grid.`, { w: 'grid', n: n2 }, {
            wrong: [[{ n: 10 * o2 + t2 }, 'decimal-place-value'], [{ n: t2 }, 'decimal-place-value']],
            hint: 'The whole grid is 1. One column is a tenth; one small square is a hundredth.',
            explain: steps(`${dec} is ${t2} tenths and ${o2} hundredths.`, `Shade ${t2} full column${t2 > 1 ? 's' : ''} (${t2} tenths) and ${o2} more square${o2 > 1 ? 's' : ''}.`, `That is **${n2}** of the 100 squares: $\\frac{${n2}}{100} = ${dec}$.`),
          });
        }
        const pool = [0.4, 0.35, 0.09, 0.5, 0.25, 0.7, 0.62, 0.3, 0.05, 0.8, 0.45, 0.12];
        const digits = (v: number) => +String(v).split('.')[1];
        const places = (v: number) => String(v).split('.')[1].length;
        let vals: number[] = [];
        // Keep a set where reading the digits as whole numbers gives a different order.
        for (let i = 0; i < 40; i++) {
          vals = r.sample(pool, 4).sort((x, y) => x - y);
          if (orderBy(vals, digits).some((v, k) => v !== k)) break;
        }
        const txt = vals.map((v) => String(v));
        return orderQ('Order from **least** to **greatest**.', txt, {
          ends: ['least', 'greatest'],
          wrong: [[orderBy(vals, digits), 'decimal-longer-bigger'], [orderBy(vals, (v) => -places(v) * 10 + v), 'decimal-shorter-bigger']],
          hint: 'Write every decimal with two places (0.4 = 0.40). Then compare the hundredths.',
          explain: steps(`With two places: ${vals.map((v) => v.toFixed(2)).join(', ')}.`, 'Now compare them like whole numbers of hundredths.', `Least to greatest: **${txt.join(', ')}**.`),
        });
      }
      if (L === 1) {
        const n = r.int(1, 99);
        const ans = (n / 100).toFixed(2);
        return mc(`Write $\\dfrac{${n}}{100}$ as a decimal.`, ans, tags('decimal-place-value', (n / 10).toFixed(1), String(n), (n / 1000).toFixed(3)), {
          hint: 'Hundredths take two places after the decimal point.',
          explain: steps(`$\\frac{${n}}{100}$ is ${n} hundredth${n > 1 ? 's' : ''}.`, `Hundredths fill two places after the point: ${ans}.`, `So the answer is **${ans}**.`),
        });
      }
      if (L === 2) {
        const h = r.int(1, 99);
        const v = h / 100;
        const lo = Math.floor(h / 10);
        const left = (lo / 10).toFixed(1);
        const right = ((lo + 1) / 10).toFixed(1);
        const extra = h % 10;
        return place(`Place **${v.toFixed(2)}** on the number line.`, v, 0, 1, {
          step: 0.1,
          tol: 0.03,
          labelEvery: 1,
          hint: `Each tick is one tenth. Which two tenths is ${v.toFixed(2)} between?`,
          explain: extra
            ? steps(`${v.toFixed(2)} is ${lo} tenths and ${extra} hundredths, so it is between ${left} and ${right}.`, `It is ${extra === 5 ? 'halfway between them' : `closer to ${extra < 5 ? left : right}`}.`)
            : steps(`${v.toFixed(2)} is exactly ${lo} tenths.`, `Put the marker right on ${left}.`),
        });
      }
      const a = r.int(1, 9) / 10;
      const b = r.int(10, 99) / 100;
      const A = a.toFixed(1);
      const B = b.toFixed(2);
      const hint = 'Write both numbers with two decimal places. Then compare.';
      if (Math.abs(a - b) < 1e-9)
        return mc(`Compare ${A} and ${B}`, 'equal', [tag('first is greater', 'decimal-shorter-bigger'), tag('second is greater', 'decimal-longer-bigger'), 'equal'], {
          keep: true,
          hint,
          explain: steps(`Write ${A} with two places: ${a.toFixed(2)}.`, `${a.toFixed(2)} and ${B} are the same, so they are **equal**.`),
        });
      const big = a > b ? A : B;
      return mc(`Which is greater: **${A}** or **${B}**?`, big, [tag(a > b ? B : A, a > b ? 'decimal-longer-bigger' : 'decimal-shorter-bigger')], {
        hint,
        explain: steps(`Write both with two places: ${a.toFixed(2)} and ${B}.`, `${Math.round(a * 100)} hundredths ${a > b ? 'is more than' : 'is less than'} ${Math.round(b * 100)} hundredths.`, `So **${big}** is greater.`),
      });
    },
  }),

  def({
    id: 'g4-convert',
    title: 'Converting Measurements',
    grade: 4,
    domain: 'meas',
    std: ['4.MD.A.1', '4.MD.A.2', '5.MD.A.1'],
    prereqs: ['g3-massvol', 'g4-multcompare'],
    summary: 'Convert larger units to smaller ones within one system (km → m, lb → oz, hr → min).',
    bigIdea: 'Bigger unit → **multiply** to get more of the smaller unit. 3 km = 3 × 1,000 m.',
    hook: '🏃 A marathon is about 42 kilometers. How many meters is that? Your running app needs to know!',
    lenses: [
      hands('Unit Ladder', 'In the measuring lab, climb the unit ladder: each step down multiplies by 10 (metric) or by 12, 3, 16 (customary).', 0),
      model('Conversion Tables', 'feet | inches: 1 | 12, 2 | 24, 3 | 36. The table is a times table in disguise!'),
      story('Recipe Rescue', 'A recipe needs 2 pounds of flour but your scale shows ounces. 1 lb = 16 oz, so 2 lb = **32 oz**.'),
      symbol('Key Facts', '$1$ km $= 1{,}000$ m · $1$ m $= 100$ cm · $1$ kg $= 1{,}000$ g · $1$ L $= 1{,}000$ mL\n\n$1$ ft $= 12$ in · $1$ yd $= 3$ ft · $1$ lb $= 16$ oz · $1$ hr $= 60$ min'),
    ],
    realWorld: ['Running distances', 'Cooking with different units', 'Time zones and travel times'],
    explore: [W('ruler', { mode: 'convert', system: 'metric' })],
    gen: (r, L) => {
      const pairs: [string, string, number][] = [
        ['km', 'm', 1000],
        ['m', 'cm', 100],
        ['kg', 'g', 1000],
        ['L', 'mL', 1000],
        ['ft', 'in', 12],
        ['yd', 'ft', 3],
        ['lb', 'oz', 16],
        ['hr', 'min', 60],
        ['min', 'sec', 60],
      ];
      const [big, small, k] = r.pick(pairs);
      const n = r.int(2, L === 3 ? 25 : 9);
      if (L === 3) {
        const extra = r.int(1, k - 1);
        return num(`$${n}$ ${big} $${extra}$ ${small} = how many ${small}?`, n * k + extra, {
          unit: small,
          hint: `Change the ${big} into ${small} first (1 ${big} = ${k} ${small}). Then add the extra ${small}.`,
          explain: steps(`${n} ${big} = $${n} \\times ${k} = ${n * k}$ ${small}.`, `Add the extra: $${n * k} + ${extra} = ${n * k + extra}$ ${small}.`, `The answer is **${n * k + extra}** ${small}.`),
        });
      }
      return num(`$${n}$ ${big} = how many ${small}?`, n * k, {
        unit: small,
        hint: `1 ${big} = ${k} ${small}. A bigger unit becomes more of the smaller unit, so multiply.`,
        explain: steps(`1 ${big} = ${k} ${small}.`, `So ${n} ${big} = $${n} \\times ${k} = ${n * k}$ ${small}.`, `The answer is **${n * k}** ${small}.`),
      });
    },
  }),

  def({
    id: 'g4-areaperim',
    title: 'Area & Perimeter Formulas',
    grade: 4,
    domain: 'meas',
    std: ['4.MD.A.3'],
    prereqs: ['g3-area', 'g3-perimeter'],
    summary: 'Use $A = \\ell w$ and $P = 2\\ell + 2w$ to solve real-world problems, including missing sides.',
    bigIdea: 'Formulas are **shortcuts for counting**: area counts squares, perimeter walks the border.',
    hook: '🌱 You have 24 meters of fence for a rectangular garden. What shape gives your veggies the most room?',
    lenses: [
      hands('Fence Explorer', 'Keep the perimeter at 24 and stretch the rectangle. Watch the area change: 1 × 11 = 11, 3 × 9 = 27, 6 × 6 = **36**!', 0),
      model('Best Garden', 'For a fixed perimeter, the closer to a square, the more area. Farmers and architects use this idea!'),
      visual('Missing Side', 'Area 48, length 8: the width must be $48 \\div 8 = 6$. Formulas work forwards and backwards.'),
      symbol('Formulas', '$A = \\ell \\times w \\qquad P = 2\\ell + 2w$'),
    ],
    realWorld: ['Designing a garden or patio', 'Buying baseboards (perimeter) vs carpet (area)', 'Planning a playground'],
    explore: [W('area', { mode: 'perimeter', w: 6, h: 6, fixP: true })],
    gen: (r, L) => {
      // Answer by doing: find the rectangle with this area and perimeter.
      if (r.chance(0.35)) {
        // Length + width at most 10, so the two-sides and area-for-perimeter slips fit on the builder.
        const w2 = r.int(2, 4);
        let h2 = r.int(2, 10 - w2);
        if (h2 === w2) h2 = w2 + 1;
        const A2 = w2 * h2;
        const P2 = 2 * (w2 + h2);
        return widgetQ(`Make a rectangle with an area of **${A2}** square units and a perimeter of **${P2}** units.`, { w: 'rect', area: A2, perim: P2, max: 10 }, {
          wrong: [[{ area: undefined, perim: 2 * P2 }, 'perimeter-half'], [{ area: P2, perim: undefined }, 'area-perimeter']],
          hint: 'List side lengths that multiply to the area. Which pair also adds to half the perimeter?',
          explain: steps(`Length × width = ${A2} and length + width = $${P2} \\div 2 = ${P2 / 2}$.`, `$${w2} \\times ${h2} = ${A2}$ and $${w2} + ${h2} = ${P2 / 2}$.`, `So the rectangle is **${Math.min(w2, h2)} by ${Math.max(w2, h2)}**.`),
        });
      }
      const l = r.int(3, 15);
      const w = r.int(2, 12);
      if (L === 1)
        return r.chance(0.5)
          ? num(`Area of a ${l} m × ${w} m rectangle?`, l * w, {
              unit: 'm²',
              hint: 'Area is the space inside: length × width.',
              explain: steps('Area = length × width.', `$${l} \\times ${w} = ${l * w}$.`, `The area is **${l * w}** m².`),
            })
          : num(`Perimeter of a ${l} m × ${w} m rectangle?`, 2 * (l + w), {
              unit: 'm',
              hint: 'Perimeter is the distance around: add all four sides.',
              explain: steps('Perimeter = 2 × (length + width).', `$2 \\times (${l} + ${w}) = 2 \\times ${l + w} = ${2 * (l + w)}$.`, `The perimeter is **${2 * (l + w)}** m.`),
            });
      if (L === 2)
        return num(`A rectangle has area ${l * w} cm² and length ${l} cm. What is its width?`, w, {
          unit: 'cm',
          hint: 'Area = length × width, so the width is the area divided by the length.',
          explain: steps(`Area = length × width, so ${l} × width = ${l * w}.`, `Width = $${l * w} \\div ${l} = ${w}$.`, `The width is **${w}** cm.`),
        });
      const P = 2 * (l + w);
      return num(`A rectangle has perimeter ${P} m and width ${w} m. What is its **area**?`, l * w, {
        unit: 'm²',
        hint: 'First use the perimeter to find the length. Then multiply length × width.',
        explain: steps(`Half the perimeter is one length plus one width: $${P} \\div 2 = ${l + w}$.`, `Length: $${l + w} - ${w} = ${l}$.`, `Area: $${l} \\times ${w} = ${l * w}$. The area is **${l * w}** m².`),
      });
    },
  }),

  def({
    id: 'g4-lineplot',
    title: 'Line Plots With Fractions',
    grade: 4,
    domain: 'data',
    std: ['4.MD.B.4', '5.MD.B.2'],
    prereqs: ['g3-graphs', 'g4-fracadd'],
    summary: 'Show measurements in fractions of a unit on a line plot and solve problems with the data.',
    bigIdea: 'A line plot shows **every** measurement and how often it happens, even fractional ones.',
    hook: '🐛 Your class measured caterpillars: $\\tfrac{3}{4}$ in, $1\\tfrac{1}{4}$ in, $\\tfrac{3}{4}$ in… How can we see them all at once?',
    lenses: [
      hands('Stack the X’s', 'In the data lab’s dot plot, add measurements and watch columns of dots grow above a fraction number line.', 0),
      visual('Read the Plot', 'The tallest stack is the most common length. The spread from left to right shows smallest to largest.'),
      story('Caterpillar Contest', 'If three caterpillars are $\\tfrac{3}{4}$ in, together they are $\\tfrac{9}{4} = 2\\tfrac{1}{4}$ in long, nose to tail!'),
      symbol('Questions to Ask', 'Difference between longest and shortest: subtract. Total length: add all values. Count: number of X’s.'),
    ],
    realWorld: ['Recording plant growth', 'Measuring rainfall', 'Tracking times in a race'],
    explore: [W('stats', { mode: 'dot', frac: true })],
    gen: (r, L) => {
      const vals = Array.from({ length: 6 }, () => r.pick([1, 2, 3, 4, 5, 6]) / 4);
      const lab = (v: number) => new Frac(Math.round(v * 4), 4).mixedTex();
      const max = Math.max(...vals);
      const min = Math.min(...vals);
      const list = vals.map((v) => `$${lab(v)}$`).join(', ');
      if (L === 1) {
        const longer = vals.filter((v) => v > 1);
        return num(`Measurements (in): ${list}. How many are longer than 1 inch?`, longer.length, {
          hint: 'Look for measurements bigger than 1. A mixed number like 1¼ is more than 1; exactly 1 is not longer.',
          explain: longer.length
            ? steps(`Longer than 1 inch: ${longer.map((v) => `$${lab(v)}$`).join(', ')}.`, `That is **${longer.length}** measurement${longer.length > 1 ? 's' : ''}.`)
            : steps('Every measurement is 1 inch or less.', 'So the answer is **0**.'),
        });
      }
      if (L === 2)
        return num(`Measurements (in): ${list}. Difference between longest and shortest? (fraction or decimal)`, max - min, {
          tol: 0.01,
          hint: 'Find the longest and the shortest. Write both in quarters, then subtract.',
          explain: steps(`Longest: $${lab(max)}$ in. Shortest: $${lab(min)}$ in.`, `In quarters: $\\frac{${4 * max}}{4} - \\frac{${4 * min}}{4} = \\frac{${4 * (max - min)}}{4}$.`, `The difference is $${lab(max - min)}$ inch (${fmt(max - min)}).`),
        });
      const sum = vals.reduce((a, b) => a + b, 0);
      return num(`Measurements (in): ${list}. What is the total? (fraction or decimal)`, sum, {
        tol: 0.01,
        hint: 'Write every measurement in quarters, add the tops, then change back to a mixed number.',
        explain: steps(`In quarters: ${vals.map((v) => 4 * v).join(' + ')} = ${4 * sum} quarters.`, `$\\frac{${4 * sum}}{4} = ${lab(sum)}$.`, `The total is $${lab(sum)}$ inches (${fmt(sum)}).`),
      });
    },
  }),

  def({
    id: 'g4-angles',
    title: 'Angles & Protractors',
    grade: 4,
    domain: 'geo',
    std: ['4.MD.C.5', '4.MD.C.6', '4.MD.C.7', '4.G.A.1'],
    prereqs: ['g3-quadrilaterals'],
    related: ['g1-time', 'a2-unitcircle'],
    summary: 'An angle measures turning; a full turn is 360°. Measure and draw angles and add adjacent angles.',
    bigIdea: 'An angle is an amount of **turn**. One degree is $\\tfrac{1}{360}$ of a full circle.',
    hook: '🛹 Skaters talk about doing a "360" or a "180". What are they measuring? Angles are all about turning!',
    lenses: [
      hands('Turn the Ray', 'Drag the ray around the protractor. Watch the degrees grow and the name change: acute, right, obtuse, straight.', 0),
      story('Skater Spins', 'A full spin is **360°**, half a spin is **180°** (you face backwards), a quarter spin is **90°**: a right angle, like the corner of a book.'),
      visual('Angles Add Up', 'Two angles side by side combine: 30° + 60° = 90°. A straight line splits into angles that add to 180°.'),
      symbol('Types of Angles', '- **acute**: less than 90°\n- **right**: exactly 90°\n- **obtuse**: between 90° and 180°\n- **straight**: 180°'),
    ],
    realWorld: ['Skateboard and snowboard tricks', 'Clock hands at 3:00 make 90°', 'Ramps and roof pitches'],
    explore: [W('angle', { mode: 'measure', deg: 50 }), W('angle', { mode: 'turn' }, '🔄 Turns')],
    vocab: ['ray', 'vertex', 'degree', 'acute', 'right', 'obtuse'],
    gen: (r, L) => {
      // Answer by doing: open an angle on the protractor.
      if (r.chance(L === 1 ? 0.3 : 0.45)) {
        if (L === 1) {
          const [name, deg2, tol2, other] = r.pick<[string, number, number, [number, number]]>([
            ['an acute angle', 45, 44, [135, 44]],
            ['an obtuse angle', 135, 44, [45, 44]],
            ['a right angle', 90, 1, [135, 44]],
          ]);
          return widgetQ(`Make **${name}**.`, { w: 'angle', deg: deg2, tol: tol2, name }, {
            wrong: [[{ deg: other[0], tol: other[1], name: undefined }, 'angle-types']],
            hint: 'A right angle is a square corner: 90°. Acute is smaller than that; obtuse is bigger, but less than a straight line.',
            explain: steps('A right angle is exactly 90°, a square corner.', 'An acute angle is less than 90°. An obtuse angle is more than 90° and less than 180°.', `So ${name} measures **${deg2 === 90 ? 'exactly 90°' : deg2 < 90 ? 'less than 90°' : 'between 90° and 180°'}**.`),
          });
        }
        let deg2 = r.int(L === 2 ? 2 : 1, L === 2 ? 17 : 35) * (L === 2 ? 10 : 5);
        if (deg2 === 90) deg2 += L === 2 ? 10 : 5; // 180° − 90° is 90°: the other scale would agree
        return widgetQ(`Make a **${deg2}°** angle.`, { w: 'angle', deg: deg2, tol: 2 }, {
          wrong: [[{ deg: 180 - deg2 }, 'protractor-scale']],
          hint: `Start on the arm at 0°. Is ${deg2}° smaller or bigger than a right angle? Use the scale that starts at 0 on that arm.`,
          explain: steps('Put the fixed arm on 0° and count up from there.', deg2 < 90 ? `${deg2}° is less than 90°, so the angle is acute.` : deg2 === 90 ? '90° is a right angle: a square corner.' : `${deg2}° is more than 90°, so the angle is obtuse.`, `Open the moving arm to the **${deg2}°** mark.`),
        });
      }
      if (L === 1) {
        const deg = r.pick([25, 40, 60, 90, 110, 135, 150, 180]);
        const t = deg < 90 ? 'acute' : deg === 90 ? 'right' : deg < 180 ? 'obtuse' : 'straight';
        const why = deg < 90 ? `${deg}° is less than 90°, a square corner.` : deg === 90 ? `${deg}° is exactly a square corner.` : deg < 180 ? `${deg}° is more than 90° but less than 180°.` : `${deg}° makes a straight line.`;
        return mc(`An angle measures ${deg}°. What type is it?`, t, ['acute', 'right', 'obtuse', 'straight'].map((x) => (x === t ? x : tag(x, 'angle-types'))), {
          keep: true,
          hint: 'Compare the angle with a square corner, which is 90°. A straight line is 180°.',
          explain: steps(why, `So it is **${t}**.`),
        });
      }
      if (L === 2) {
        const f = r.pick([2, 4, 6, 8, 3]);
        return num(`What angle is $\\tfrac{1}{${f}}$ of a full turn?`, 360 / f, {
          unit: '°',
          hint: 'A full turn is 360°. Split it into equal parts.',
          explain: steps('A full turn is 360°.', `$360 \\div ${f} = ${360 / f}$.`, `So $\\tfrac{1}{${f}}$ of a turn is **${360 / f}**°.`),
        });
      }
      const a = r.int(15, 80);
      const b = r.int(15, 90);
      return r.chance(0.5)
        ? num(`Two angles of ${a}° and ${b}° sit side by side. What is the whole angle?`, a + b, {
            unit: '°',
            hint: 'The whole angle is the two parts put together. Add them.',
            explain: steps('The two angles sit side by side with no gap between them.', `$${a} + ${b} = ${a + b}$.`, `The whole angle is **${a + b}**°.`),
          })
        : num(`A straight angle is split into two parts. One is ${a + 20}°. What is the other?`, 160 - a, {
            unit: '°',
            hint: 'A straight angle is 180°. Take away the part you know.',
            explain: steps('A straight angle is 180°.', `$180 - ${a + 20} = ${160 - a}$.`, `The other part is **${160 - a}**°.`),
          });
    },
  }),

  def({
    id: 'g4-lines',
    title: 'Lines, Rays & Parallel Lines',
    grade: 4,
    domain: 'geo',
    std: ['4.G.A.1', '4.G.A.2'],
    prereqs: ['g3-quadrilaterals'],
    summary: 'Draw and identify points, lines, segments, rays, parallel and perpendicular lines; classify shapes by them.',
    bigIdea: '**Parallel** lines never meet; **perpendicular** lines meet at a right angle.',
    hook: '🚆 Train tracks run side by side forever without touching. A crosswalk crosses the road at a perfect square corner. Geometry is everywhere!',
    lenses: [
      visual('The Building Blocks', '- **line**: goes on forever both ways ↔\n- **segment**: has two endpoints\n- **ray**: one endpoint, goes on forever one way →'),
      hands('Make Them Meet', 'In the angle lab, rotate two lines. Find the angle where they become perpendicular (90°), then make them parallel.', 0),
      story('City Streets', 'In many cities, avenues run parallel and streets run perpendicular to them, making a grid of rectangles.'),
      symbol('Notation', 'Parallel: $\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}$. Perpendicular: $\\overleftrightarrow{AB} \\perp \\overleftrightarrow{CD}$.'),
    ],
    realWorld: ['Railroad tracks', 'Street grids on maps', 'Lines on notebook paper'],
    explore: [W('angle', { mode: 'parallel' })],
    gen: (r) => {
      const q = r.pick([
        { q: 'Lines that never meet are…', ans: 'parallel', wrong: tags('line-words', 'perpendicular', 'intersecting', 'rays'), hint: 'Think of train tracks.', explain: steps('Parallel lines stay the same distance apart, like train tracks.', 'They never meet, so the answer is **parallel**.') },
        { q: 'Lines that meet at a right angle are…', ans: 'perpendicular', wrong: tags('line-words', 'parallel', 'acute', 'segments'), hint: 'Think of the corner of a page, where two edges meet at a square corner.', explain: steps('Perpendicular lines meet or cross at a right angle, a square corner.', 'The answer is **perpendicular**.') },
        { q: 'A part of a line with two endpoints is a…', ans: 'segment', wrong: tags('line-words', 'ray', 'line', 'angle'), hint: 'A line goes on forever both ways. Which part stops at both ends?', explain: steps('A line goes on forever. A ray has one endpoint and goes on forever in one direction.', 'A part with two endpoints is a **segment**.') },
        { q: 'A part of a line with one endpoint is a…', ans: 'ray', wrong: tags('line-words', 'segment', 'line', 'point'), hint: 'Think of a sunbeam: it starts at the sun and keeps going.', explain: steps('A ray starts at one endpoint and goes on forever in one direction.', 'The answer is **ray**.') },
        { q: 'How many pairs of parallel sides does a rectangle have?', ans: 2, wrong: [...tags('line-words', 1, 0), tag(4, 'count-pairs')], hint: 'Look at the top and bottom sides, then at the left and right sides.', explain: steps('The top and bottom sides are parallel. The left and right sides are parallel too.', 'That makes **2** pairs.') },
        { q: 'How many right angles does a square have?', ans: 4, wrong: tags('angle-types', 2, 0, 1), hint: 'Every corner of a square is a square corner.', explain: steps('Each corner of a square is a right angle.', 'A square has 4 corners, so it has **4** right angles.') },
        { q: 'A trapezoid has at least how many pairs of parallel sides?', ans: 1, wrong: [...tags('line-words', 2, 0), tag(4, 'count-pairs')], hint: 'A trapezoid has two opposite sides that never meet. How many pairs is that?', explain: steps('A trapezoid has at least one pair of opposite sides that are parallel.', 'So the answer is **1**.') },
      ]);
      return mc(q.q, q.ans, q.wrong, { hint: q.hint, explain: q.explain });
    },
  }),

  def({
    id: 'g4-symmetry',
    title: 'Line Symmetry',
    grade: 4,
    domain: 'geo',
    std: ['4.G.A.3'],
    prereqs: ['g4-lines'],
    related: ['g8-transform'],
    summary: 'A line of symmetry folds a figure into two matching halves.',
    bigIdea: 'Symmetry means a figure is its **own mirror image** across a line.',
    hook: '🦋 Fold a butterfly picture down the middle: both wings match perfectly! Which letters and shapes can do this trick?',
    lenses: [
      hands('Fold and Check', 'In the shape studio, try different fold lines. A glowing line means the halves match!', 0),
      story('Butterflies and Faces', 'Nature loves symmetry: butterflies, leaves, snowflakes. A snowflake has **6** lines of symmetry!'),
      pattern('Regular Polygons', 'An equilateral triangle has 3 lines of symmetry, a square 4, a regular pentagon 5… a regular $n$-gon has $n$!'),
      symbol('Reflection', 'Every point on one side has a partner the **same distance** from the line on the other side. Later this becomes a **reflection** transformation.'),
    ],
    realWorld: ['Butterfly wings', 'Logos and flags', 'Architecture like bridges and arches'],
    explore: [W('shapes', { mode: 'symmetry' })],
    gen: (r, L) => {
      if (L === 1) {
        const yes = r.pick(['A', 'H', 'M', 'O', 'T', 'X', 'W']);
        const no = r.sample(['F', 'G', 'J', 'L', 'P', 'R', 'S', 'Z'], 3);
        return mc('Which letter has a line of symmetry?', yes, no.map((x) => tag(x, x === 'S' || x === 'Z' ? 'rotation-not-reflection' : 'symmetry-fold')), {
          hint: 'Imagine folding each letter along a line through its middle. Do the two halves land on each other?',
          explain: steps(`Fold ${yes} ${'HOX'.includes(yes) ? 'down the middle or across the middle' : 'down the middle'}: the two halves match exactly.`, `The other letters have no fold like that. So **${yes}** has a line of symmetry.`),
        });
      }
      const shapes: [string, number, string, string][] = [
        ['square', 4, 'square', steps('A square folds evenly up and down, left and right, and along both diagonals.', 'That is **4** lines of symmetry.')],
        ['rectangle', 2, 'rectangle', steps('A rectangle folds evenly up and down, and left and right.', 'Its diagonals do not work: the halves do not match. So it has **2** lines of symmetry.')],
        ['equilateral triangle', 3, 'triangle', steps('An equilateral triangle folds evenly from each corner to the middle of the opposite side.', 'It has 3 corners, so it has **3** lines of symmetry.')],
        ['regular hexagon', 6, 'hexagon', steps('A regular hexagon has a fold through each pair of opposite corners (3) and through each pair of opposite sides (3).', 'That is **6** lines of symmetry.')],
        ['regular pentagon', 5, 'pentagon', steps('A regular pentagon folds evenly from each corner to the middle of the opposite side.', 'It has 5 corners, so it has **5** lines of symmetry.')],
      ];
      const [nm, k, pic, why] = r.pick(shapes);
      return mc(`How many lines of symmetry does a **${nm}** have?`, k, tags('symmetry-count', k - 1, k + 1, k - 2, k + 2, 2 * k).filter((x) => (x.v as number) >= 0), {
        visual: shapeSvg(pic, '#60a5fa', 100),
        hint: 'Try folds through the corners and through the middles of the sides. Count the folds where both halves match.',
        explain: why,
      });
    },
  }),
];

export default concepts;
