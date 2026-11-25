/** Grade 3 — Array Archipelago. Stage 2 (Builder): concrete → pictorial → abstract. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, place, emo, fracBar, fracPie, clockSvg, barChart, shapeSvg, tag, tags, steps, widgetQ, orderQ } from '../../challenges/problem';
import type { Concept } from '../types';

/** "$\tfrac{n}{d}$" */
const tf = (n: number, d: number) => `$\\tfrac{${n}}{${d}}$`;
/** Skip-counting list: k, 2k, …, n·k. */
const skip = (k: number, n: number) => Array.from({ length: n }, (_, i) => k * (i + 1)).join(', ');

/** Clock time for minutes after midnight (1–12 hour clock). */
const clockTime = (t: number) => `${((Math.floor(t / 60) - 1) % 12) + 1}:${String(t % 60).padStart(2, '0')}`;

/** Elapsed time in friendly jumps: to the next hour, whole hours, then the minutes left. */
function timeJumps(start: number, end: number): { lines: string[]; parts: number[] } {
  const lines: string[] = [];
  const parts: number[] = [];
  let t = start;
  const hop = (to: number) => {
    if (to > t && to <= end) {
      lines.push(`${clockTime(t)} to ${clockTime(to)} is ${to - t} minutes.`);
      parts.push(to - t);
      t = to;
    }
  };
  hop(Math.ceil(t / 60) * 60);
  hop(Math.floor(end / 60) * 60);
  hop(end);
  return { lines, parts };
}

const concepts: Concept[] = [
  def({
    id: 'g3-mult',
    title: 'Multiplication: Equal Groups',
    grade: 3,
    domain: 'ops',
    std: ['3.OA.A.1', '3.OA.A.3'],
    prereqs: ['g2-evenodd', 'g2-skipcount'],
    related: ['g3-area'],
    summary: 'Multiplication counts equal groups: 4 × 3 means 4 groups of 3.',
    bigIdea: '$a \\times b$ means **$a$ equal groups of $b$**. It is fast repeated addition.',
    hook: '🧃 Juice boxes come in packs of 3. Your team needs 4 packs. How many juice boxes is that? Counting one by one is slow… is there a shortcut?',
    lenses: [
      hands('Build Arrays', 'Make 4 rows of 3 in the array model. Count by threes: 3, 6, 9, **12**. Now turn the array sideways: 3 rows of 4. Still 12!', 0),
      visual('Equal Groups', 'Draw 4 circles with 3 dots each. Equal groups are the heart of multiplication: **same size**, counted together.'),
      story('The Juice Pack Shortcut', 'The coach doesn’t count each box. She thinks "4 packs of 3": 3 + 3 + 3 + 3 = 12. Multiplication is the shortcut for adding the same number again and again.'),
      symbol('Writing Multiplication', '$4 \\times 3 = 12$\n\n4 is the **number of groups**, 3 is the **size of each group**, 12 is the **product**.'),
    ],
    realWorld: ['Rows of chairs in an auditorium', 'Eggs in a carton (2 × 6)', 'Wheels on 5 cars (5 × 4)'],
    explore: [W('array', { mode: 'array', rows: 4, cols: 3 }), W('numberline', { mode: 'skip', min: 0, max: 30, k: 3 }, '🐸 Skip by 3')],
    vocab: ['factor', 'product', 'array', 'equal groups'],
    gen: (r, L) => {
      // Answer by doing: build an array for a × b.
      if (r.chance(L === 1 ? 0.4 : 0.3)) {
        const a2 = r.int(2, L === 1 ? 5 : 9);
        const b2 = r.int(2, L === 1 ? 5 : 9);
        return widgetQ(`Build an array that shows $${a2} \\times ${b2}$.`, { w: 'array', rows: a2, cols: b2, turn: true }, {
          wrong: [[{ cols: b2 + 1 }, 'fact-neighbor'], [{ rows: a2 + 1 }, 'fact-neighbor'], [{ rows: 1, cols: a2 + b2 }, 'mult-as-add']],
          hint: `$${a2} \\times ${b2}$ means ${a2} equal rows. How many go in each row?`,
          explain: steps(`$${a2} \\times ${b2}$ means ${a2} groups of ${b2}.`, `Make ${a2} rows with ${b2} in each row (or ${b2} rows of ${a2}: turning an array does not change it).`, `The array has **${a2} rows of ${b2}**: $${a2} \\times ${b2} = ${a2 * b2}$.`),
        });
      }
      const a = r.int(2, L === 1 ? 5 : 9);
      const b = r.int(2, L === 1 ? 5 : 9);
      const p = a * b;
      if (L === 1)
        return mc(`How many dots? (${a} rows of ${b})`, p, [...tags('fact-neighbor', p + b, p - b, p + a, p - a), tag(a + b, 'mult-as-add')].filter((x) => (x.v as number) >= 1), {
          visual: emo('🔵', p, b),
          hint: `Count one row of ${b}. Then skip count by ${b} for each row.`,
          explain: steps(`There are ${a} rows with ${b} dots in each row.`, `Skip count by ${b}: ${skip(b, a)}.`, `$${a} \\times ${b} = ${p}$. There are **${p}** dots.`),
        });
      if (L === 2) {
        const sum = Array(a).fill(b).join(' + ');
        return mc(`Which means the same as $${a} \\times ${b}$?`, sum, [tag(`${a} + ${b}`, 'mult-as-add'), tag(`${a}${b}`, 'digits-side-by-side'), tag(Array(a + 1).fill(b).join(' + '), 'fact-neighbor')], {
          hint: `$${a} \\times ${b}$ means ${a} equal groups. How many are in each group?`,
          explain: steps(`$${a} \\times ${b}$ means ${a} groups of ${b}.`, `Add ${b} once for each group: $${sum} = ${p}$.`, `So the answer is **${sum}**.`),
        });
      }
      const item = r.pick([['packs of juice', 'boxes'], ['bags of marbles', 'marbles'], ['teams', 'players'], ['vases', 'flowers']]);
      return num(`There are ${a} ${item[0]} with ${b} ${item[1]} each. How many ${item[1]} in all?`, p, {
        hint: 'These are equal groups. Multiply the number of groups by the number in each group.',
        explain: steps(`There are ${a} groups with ${b} in each.`, `Equal groups means multiply: $${a} \\times ${b} = ${p}$.`, `There are **${p}** ${item[1]} in all.`),
      });
    },
  }),

  def({
    id: 'g3-div',
    title: 'Division: Sharing & Grouping',
    grade: 3,
    domain: 'ops',
    std: ['3.OA.A.2', '3.OA.A.3'],
    prereqs: ['g3-mult'],
    related: ['g3-unitfrac'],
    summary: 'Division splits a total into equal groups: share fairly, or count how many groups fit.',
    bigIdea: 'Division **undoes** multiplication: $12 \\div 3 = 4$ because $3 \\times 4 = 12$.',
    hook: '🍪 Grandma baked 12 cookies for 3 grandkids. How many cookies does each one get? Everyone wants a fair share!',
    lenses: [
      hands('Deal Them Out', 'Watch the share animation: deal cookies one at a time to each plate, like dealing cards. Each plate ends with **4**.', 0),
      story('Two Kinds of Division', '**Sharing:** 12 cookies to 3 kids → how many each? **Grouping:** 12 cookies in bags of 3 → how many bags? Both are $12 \\div 3 = 4$.'),
      visual('Arrays Work Backward', 'An array of 12 with 3 rows must have **4** in each row. Division asks for the missing side of the array.'),
      symbol('Fact Families', '$3 \\times 4 = 12 \\quad 4 \\times 3 = 12 \\quad 12 \\div 3 = 4 \\quad 12 \\div 4 = 3$'),
    ],
    realWorld: ['Splitting a pizza bill among friends', 'Putting 24 students into teams of 4', 'Sharing stickers equally'],
    explore: [W('array', { mode: 'share', total: 12, groups: 3 })],
    gen: (r, L) => {
      const b = r.int(2, L === 1 ? 5 : 9);
      const q = r.int(2, L === 1 ? 5 : 9);
      const tot = b * q;
      if (L === 1)
        return mc(`Share ${tot} 🍪 equally on ${b} plates. How many on each plate?`, q, [...tags('div-fact-neighbor', q - 2, q - 1, q + 1, q + 2), tag(tot - b, 'operation-choice')].filter((x) => (x.v as number) >= 1), {
          visual: emo('🍪', tot, Math.min(10, tot)),
          hint: `Deal the cookies one at a time onto ${b} plates. Or think: ${b} times what makes ${tot}?`,
          explain: steps(`Share ${tot} cookies onto ${b} plates until they run out.`, `Each plate gets ${q}, because $${b} \\times ${q} = ${tot}$.`, `So $${tot} \\div ${b} = ${q}$. Each plate gets **${q}**.`),
        });
      if (L === 2)
        return num(`$${tot} \\div ${b} = \\,?$`, q, {
          hint: `Think: ${b} × ? = ${tot}`,
          explain: steps(`Think multiplication: $${b} \\times ? = ${tot}$.`, `$${b} \\times ${q} = ${tot}$.`, `So $${tot} \\div ${b} = ${q}$. The answer is **${q}**.`),
        });
      return num(`${tot} students line up in teams of ${b}. How many teams?`, q, {
        hint: `How many groups of ${b} fit into ${tot}?`,
        explain: steps(`Make teams of ${b} from ${tot} students.`, `$${b} \\times ${q} = ${tot}$, so exactly ${q} teams fit.`, `$${tot} \\div ${b} = ${q}$. There are **${q}** teams.`),
      });
    },
  }),

  def({
    id: 'g3-multprops',
    title: 'Multiplication Properties',
    grade: 3,
    domain: 'ops',
    std: ['3.OA.B.5'],
    prereqs: ['g3-mult'],
    related: ['g1-properties', 'g6-equivexpr'],
    summary: 'Turn-around (commutative), grouping (associative) and break-apart (distributive) properties make facts easier.',
    bigIdea: 'Break a hard fact into easy pieces: $7 \\times 8 = 7 \\times 5 + 7 \\times 3$.',
    hook: '🧱 You forgot $7 \\times 8$! But you know $7 \\times 5$ and $7 \\times 3$… Can you build the hard fact from easy ones?',
    lenses: [
      hands('Split the Array', 'In the area model, slide the splitter to cut a 7 × 8 array into 7 × 5 and 7 × 3. Add the pieces: 35 + 21 = **56**.', 0),
      visual('Rotate It', 'A 3 × 6 array turned on its side is a 6 × 3 array. Same dots! So $3 \\times 6 = 6 \\times 3$.'),
      pattern('Grouping Tricks', '$2 \\times 5 \\times 7$: group $2 \\times 5 = 10$ first, then $10 \\times 7 = 70$. Smart grouping makes mental math easy.'),
      symbol('The Three Properties', 'Commutative: $a \\times b = b \\times a$\n\nAssociative: $(a \\times b) \\times c = a \\times (b \\times c)$\n\nDistributive: $a \\times (b + c) = a \\times b + a \\times c$'),
    ],
    realWorld: ['Mental math at the store: 4 × \\$19 = 4 × \\$20 − \\$4', 'Counting tiles in an L-shaped room', 'Packing boxes of boxes'],
    explore: [W('array', { mode: 'distributive', a: 7, b: 5, c: 3 })],
    gen: (r, L) => {
      const b = r.int(2, 5);
      const c = r.int(2, 5);
      let a = r.int(3, 9);
      if (a === b + c) a = a === 9 ? 3 : a + 1; // 4 × 4 switched is still 4 × 4: keep the factors different
      const P = a * (b + c);
      if (L === 1)
        return mc(`If $${a} \\times ${b + c} = ${P}$, what is $${b + c} \\times ${a}$?`, P, tags('commutative', P + a, P - a, P + b + c, P - b - c), {
          hint: 'Look at the two factors. Are they the same numbers in a different order?',
          explain: steps(`$${b + c} \\times ${a}$ has the same factors as $${a} \\times ${b + c}$, just switched.`, `Switching the order does not change the product, so it is still ${P}.`, `The answer is **${P}**.`),
        });
      if (L === 2) {
        // Leave out any wrong form that happens to have the same value (for example (a + b) × c when c = a).
        const forms: [string, number][] = [
          [`$${a} \\times ${b} + ${c}$`, a * b + c],
          [`$${a} + ${b} \\times ${c}$`, a + b * c],
          [`$(${a} + ${b}) \\times ${c}$`, (a + b) * c],
          [`$${a} \\times ${b} \\times ${c}$`, a * b * c],
        ];
        return mc(`Which is equal to $${a} \\times ${b + c}$?`, `$${a} \\times ${b} + ${a} \\times ${c}$`, forms.filter(([, v]) => v !== P).map(([s]) => tag(s, 'distribute-one-part')), {
          hint: `Break ${b + c} into ${b} + ${c}. Multiply each part by ${a}.`,
          explain: steps(`$${b + c} = ${b} + ${c}$, so $${a} \\times ${b + c}$ is ${a} groups of ${b} plus ${a} groups of ${c}.`, `$${a} \\times ${b} + ${a} \\times ${c} = ${a * b} + ${a * c} = ${P}$.`, `So the equal expression is $${a} \\times ${b} + ${a} \\times ${c}$.`),
        });
      }
      return num(`$${a} \\times ${b} + ${a} \\times ${c} = ${a} \\times \\square$`, b + c, {
        hint: `Both products multiply ${a}. How many groups of ${a} are there altogether?`,
        explain: steps(`$${a} \\times ${b}$ is ${b} groups of ${a}, and $${a} \\times ${c}$ is ${c} more groups of ${a}.`, `Together that is $${b} + ${c} = ${b + c}$ groups of ${a}: $${a} \\times ${b + c}$.`, `So the box is **${b + c}**.`),
      });
    },
  }),

  def({
    id: 'g3-facts',
    title: 'Times Tables Fluency',
    grade: 3,
    domain: 'ops',
    std: ['3.OA.C.7'],
    prereqs: ['g3-multprops', 'g3-div'],
    blitz: true,
    summary: 'Know all products of one-digit numbers and the matching division facts.',
    bigIdea: 'You only need to learn **about half** the table: turn-arounds and patterns cover the rest.',
    hook: '⚡ 100 facts in the times table sounds like a lot. But with a few patterns, you really need just a handful. Let’s hunt for shortcuts!',
    lenses: [
      pattern('Patterns in the Table', '- ×2: double it\n- ×5: ends in 0 or 5\n- ×9: digits add to 9 ($9 \\times 7 = 63$, $6 + 3 = 9$)\n- ×4: double, then double again\n- ×10: add a zero'),
      hands('Array Explorer', 'Drag the array sliders to see each fact as a rectangle. Squares like 6 × 6 are special!', 0),
      story('Times-Table Superpowers', 'Ninja trick for 9s: hold up 10 fingers, fold down finger 7. Left of it: **6**, right of it: **3** → $9 \\times 7 = 63$!'),
      symbol('Multiplication Chart', 'In the chart, row $a$ and column $b$ meet at $a \\times b$. The chart is symmetric across its diagonal because $a \\times b = b \\times a$.'),
    ],
    realWorld: ['Quickly figuring out cost of 6 items at \\$7', 'Counting legs of 8 spiders (8 × 8)', 'Calculating minutes in hours'],
    explore: [W('array', { mode: 'array', rows: 6, cols: 7 })],
    gen: (r) => {
      const a = r.int(2, 10);
      const b = r.int(2, 10);
      const p = a * b;
      if (r.chance(0.65)) {
        const explain =
          a === 10 || b === 10
            ? steps(`Times 10 puts a zero on the end: $${a === 10 ? b : a} \\times 10 = ${p}$.`, `The answer is **${p}**.`)
            : b > 5
              ? steps(`Split ${b} into 5 and ${b - 5}.`, `$${a} \\times 5 = ${a * 5}$ and $${a} \\times ${b - 5} = ${a * (b - 5)}$.`, `$${a * 5} + ${a * (b - 5)} = ${p}$. The answer is **${p}**.`)
              : steps(`Skip count by ${a}, ${b} times: ${skip(a, b)}.`, `So $${a} \\times ${b} = ${p}$. The answer is **${p}**.`);
        return mc(`$${a} \\times ${b} = \\,?$`, p, [...tags('fact-neighbor', p + a, p - a, p + b, p - b), tag(a + b, 'mult-as-add')], {
          hint: b > 5 && a !== 10 && b !== 10 ? `Split ${b} into 5 and ${b - 5}. Use the times-5 fact.` : `Skip count by ${a}.`,
          explain,
        });
      }
      return mc(`$${p} \\div ${a} = \\,?$`, b, tags('div-fact-neighbor', b - 1, b + 1, b - 2, b + 2).filter((x) => (x.v as number) >= 1), {
        hint: `Think multiplication: ${a} × what = ${p}?`,
        explain: steps(`Think: $${a} \\times ? = ${p}$.`, `$${a} \\times ${b} = ${p}$.`, `So $${p} \\div ${a} = ${b}$. The answer is **${b}**.`),
      });
    },
  }),

  def({
    id: 'g3-unknowns',
    title: 'Finding the Unknown',
    grade: 3,
    domain: 'alg',
    std: ['3.OA.A.4', '3.OA.B.6'],
    prereqs: ['g3-div', 'g1-equal'],
    related: ['g6-equations'],
    summary: 'Find the missing number in multiplication and division equations: $\\square \\times 6 = 48$.',
    bigIdea: 'An unknown is a **mystery number** that makes the equation true. Undo the operation to find it.',
    hook: '🕵️ A secret number times 6 equals 48. Detective, can you crack the code?',
    lenses: [
      hands('Balance the Mystery Box', 'On the balance, a mystery box sits with weights. Find how heavy the box must be to make both sides level.', 0),
      story('Detective Thinking', '"Something times 6 makes 48." Count by 6s until you hit 48: 6, 12, 18, 24, 30, 36, 42, **48**. That took 8 jumps. The secret is **8**!'),
      visual('Missing Side of an Array', 'An array has 48 dots in rows of 6. How many rows? The unknown is the missing side.'),
      symbol('Undo It', '$\\square \\times 6 = 48 \\Rightarrow \\square = 48 \\div 6 = 8$\n\n$56 \\div \\square = 7 \\Rightarrow \\square = 8$, because $7 \\times 8 = 56$.'),
    ],
    realWorld: ['How many packs of 6 make 48 cans?', 'How many weeks is 56 days?', 'Splitting a cost to find the price of each'],
    explore: [W('balance', { mode: 'unknown', a: 6, c: 48, mult: true })],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const x = r.int(2, 9);
      const t = r.int(0, L === 1 ? 0 : 2);
      if (t === 0)
        return num(`$\\square \\times ${a} = ${a * x}$`, x, {
          hint: `Count by ${a}s to ${a * x}. How many jumps?`,
          explain: steps(`Skip count by ${a} until you reach ${a * x}: ${skip(a, x)}.`, `That is ${x} jumps, so $${x} \\times ${a} = ${a * x}$.`, `The box is **${x}**.`),
        });
      if (t === 1)
        return num(`$${a * x} \\div \\square = ${a}$`, x, {
          hint: `Think: ${a} times what makes ${a * x}?`,
          explain: steps(`Dividing ${a * x} into groups gives ${a}, so the box times ${a} must make ${a * x}.`, `$${x} \\times ${a} = ${a * x}$.`, `The box is **${x}**.`),
        });
      return num(`$${a} \\times \\square = ${a * x}$`, x, {
        hint: `Divide to undo the multiplying: ${a * x} ÷ ${a}.`,
        explain: steps(`To undo multiplying by ${a}, divide by ${a}.`, `$${a * x} \\div ${a} = ${x}$, because $${a} \\times ${x} = ${a * x}$.`, `The box is **${x}**.`),
      });
    },
  }),

  def({
    id: 'g3-twostep',
    title: 'Two-Step Problems & Estimation',
    grade: 3,
    domain: 'ops',
    std: ['3.OA.D.8'],
    prereqs: ['g3-facts', 'g2-wordprob'],
    summary: 'Solve two-step problems with all four operations, using a letter for the unknown, and check with estimation.',
    bigIdea: 'Plan the steps, then ask **"Is my answer reasonable?"** using rounding.',
    hook: '🎟️ Five friends buy movie tickets at \\$8 each and share a \\$12 popcorn. How much do they spend? Does your answer make sense?',
    lenses: [
      model('Plan the Steps', 'Step 1: tickets $5 \\times 8 = 40$. Step 2: add popcorn $40 + 12 = 52$. Write it with a letter: $5 \\times 8 + 12 = s$, so $s = 52$.'),
      visual('Tape Diagram', 'Draw 5 equal boxes of 8 for tickets, then a box of 12. The whole tape is the total.', 0),
      story('Estimate First', 'Before calculating, think: 5 tickets at about 10 is about 50, plus popcorn: about 60. Our exact answer, 52, is close, so it is **reasonable**.'),
      symbol('Letters for Unknowns', 'Use a letter for the unknown: $t = 5 \\times 8 + 12 = 52$. The letter is just a placeholder for "the number we want".'),
    ],
    realWorld: ['Budgeting for a party', 'Planning how many buses for a field trip', 'Calculating total points over several games'],
    explore: [W('ratio', { mode: 'tape', a: 5, b: 8 })],
    gen: (r, L) => {
      const n = r.int(3, 9);
      const p = r.int(2, 9);
      const extra = r.int(5, 20);
      const t = r.int(0, 2);
      if (t === 0)
        return num(`${n} friends each buy a toy for \\$${p}. They also buy a game for \\$${extra}. How much do they spend in all?`, n * p + extra, {
          unit: 'dollars',
          hint: 'Two steps: first find what the toys cost together, then add the game.',
          explain: steps(`Toys: $${n} \\times ${p} = ${n * p}$ dollars.`, `Add the game: $${n * p} + ${extra} = ${n * p + extra}$ dollars.`, `They spend **${n * p + extra}** dollars in all.`),
        });
      if (t === 1)
        return num(`A baker makes ${n * p + extra} muffins. She sells ${extra}, then packs the rest in boxes of ${p}. How many boxes?`, n, {
          hint: 'Two steps: first take away the muffins she sold, then split the rest into boxes.',
          explain: steps(`Muffins left: $${n * p + extra} - ${extra} = ${n * p}$.`, `Boxes of ${p}: $${n * p} \\div ${p} = ${n}$.`, `She packs **${n}** boxes.`),
        });
      const a = r.int(110, 480);
      const b = r.int(110, 480);
      const ra = Math.round(a / 100) * 100;
      const rb = Math.round(b / 100) * 100;
      const R = ra + rb;
      const tensDigit = (v: number) => Math.floor(v / 10) % 10;
      return mc(`Estimate by rounding to the nearest hundred: $${a} + ${b}$ is about…`, R, [...tags('round-direction', R + 100, R - 100), tag(a + b, 'estimate-exact'), tag(Math.round(a / 10) * 10 + Math.round(b / 10) * 10, 'round-place')], {
        hint: 'Round each number to the nearest hundred first. Look at the tens digit.',
        explain: steps(`${a} rounds to ${ra} (tens digit ${tensDigit(a)}).`, `${b} rounds to ${rb} (tens digit ${tensDigit(b)}).`, `$${ra} + ${rb} = ${R}$. The sum is about **${R}**.`),
      });
    },
  }),

  def({
    id: 'g3-patterns',
    title: 'Arithmetic Patterns',
    grade: 3,
    domain: 'alg',
    std: ['3.OA.D.9'],
    prereqs: ['g3-facts', 'k-patterns'],
    summary: 'Find and explain patterns in addition and multiplication tables.',
    bigIdea: 'Patterns have **reasons**: 4 × any number is even because it is 2 × (2 × the number).',
    hook: '🔍 Look at the 4s: 4, 8, 12, 16, 20… every one is even. Coincidence? Let’s find out why!',
    lenses: [
      pattern('Explore the Table', 'In a multiplication chart, color all even products. Whole rows and columns light up: any row × an even number is even.'),
      hands('Grow a Pattern', 'In the pattern builder, watch a growing pattern add the same amount each step. Predict step 10!', 0),
      proof('Why 4s Are Even', '$4 \\times n = 2 \\times (2 \\times n)$. Anything doubled is even, so every multiple of 4 is even.'),
      symbol('Describe the Rule', 'In 3, 7, 11, 15, … the rule is **add 4**. Step $n$ is $4n - 1$, so step 10 is $39$.'),
    ],
    realWorld: ['Patterns in calendars (every 7 days)', 'Saving the same amount each week', 'Tiling patterns'],
    explore: [W('sequence', { mode: 'growing', a: 3, d: 4 })],
    gen: (r, L) => {
      const a = r.int(1, 12);
      const d = r.int(2, L === 3 ? 12 : 6);
      const seq = [a, a + d, a + 2 * d, a + 3 * d];
      if (L === 3)
        return num(`Pattern: ${seq.join(', ')}, … What is the **10th** number?`, a + 9 * d, {
          hint: `Start at ${a}. How many jumps of ${d} does it take to reach the 10th number?`,
          explain: steps(`The pattern starts at ${a} and adds ${d} each time.`, `The 10th number is 9 jumps after the first: $${a} + 9 \\times ${d} = ${a} + ${9 * d}$.`, `That is **${a + 9 * d}**.`),
        });
      if (L === 2)
        return mc(`What is the rule? ${seq.join(', ')}, …`, `add ${d}`, [...tags('pattern-rule', `add ${d + 1}`, `add ${d - 1}`, `add ${a}`), tag(`multiply by ${d}`, 'add-vs-multiply-rule')], {
          hint: 'Find how much each number grows. Check every step, not just the first.',
          explain: steps(`${seq[0]} to ${seq[1]} is +${d}, ${seq[1]} to ${seq[2]} is +${d}, and ${seq[2]} to ${seq[3]} is +${d}.`, `The jump is the same every time, so the rule is **add ${d}**.`),
        });
      return num(`What comes next? ${seq.join(', ')}, __`, a + 4 * d, {
        hint: 'Find the jump between the numbers. Add it to the last number.',
        explain: steps(`Each number is ${d} more than the one before.`, `$${seq[3]} + ${d} = ${a + 4 * d}$.`, `The next number is **${a + 4 * d}**.`),
      });
    },
  }),

  def({
    id: 'g3-rounding',
    title: 'Rounding',
    grade: 3,
    domain: 'number',
    std: ['3.NBT.A.1'],
    prereqs: ['g2-placevalue', 'g2-numberline'],
    summary: 'Round numbers to the nearest 10 or 100 by finding which is closer.',
    bigIdea: 'Rounding finds the **nearest friendly number**. Halfway rounds up.',
    hook: '🎢 The ride line has 37 people. Is that "about 30" or "about 40"? Rounding helps you guess quickly!',
    lenses: [
      hands('Roll Down the Hill', 'On the rounding hill, 37 sits past the top at 35, so the ball rolls down to **40**. Drag it and watch.', 0),
      visual('Number Line Neighbors', 'Find the tens on either side: 30 and 40. 37 is 3 away from 40 but 7 from 30. Closer wins!'),
      story('Estimating a Crowd', 'A reporter says "about 400 fans came" when 382 actually came. Rounding gives a quick, useful picture.'),
      symbol('The Rule', 'Look at the digit to the **right** of the place you round to: 5 or more → round up; less than 5 → round down. $382 \\to 400$; $345 \\to 300$ (nearest hundred).'),
    ],
    realWorld: ['Estimating a grocery bill', 'Reporting crowd sizes', 'Telling time "about 3 o’clock"'],
    explore: [W('numberline', { mode: 'round', a: 37 })],
    gen: (r, L) => {
      const tenHint = 'Look at the ones digit. 5 or more rounds up; 4 or less rounds down.';
      const byTen = (n: number) => {
        const lo = Math.floor(n / 10) * 10;
        const ans = Math.round(n / 10) * 10;
        return steps(`${n} is between ${lo} and ${lo + 10}.`, `The ones digit is ${n % 10}, so round ${n % 10 >= 5 ? 'up' : 'down'}.`, `${n} rounds to **${ans}**.`);
      };
      if (L === 1) {
        const n = r.int(11, 99);
        const ans = Math.round(n / 10) * 10;
        const other = ans === Math.floor(n / 10) * 10 ? ans + 10 : ans - 10;
        return mc(`Round **${n}** to the nearest ten.`, ans, [tag(other, 'round-direction'), ...tags('round-place', n, Math.round(n / 100) * 100)], { hint: tenHint, explain: byTen(n) });
      }
      if (L === 2) {
        const n = r.int(101, 999);
        return num(`Round **${n}** to the nearest ten.`, Math.round(n / 10) * 10, { hint: tenHint, explain: byTen(n) });
      }
      const n = r.int(101, 999);
      const lo = Math.floor(n / 100) * 100;
      const ans = Math.round(n / 100) * 100;
      const td = Math.floor(n / 10) % 10;
      return num(`Round **${n}** to the nearest hundred.`, ans, {
        hint: 'Look at the tens digit. 5 or more rounds up; 4 or less rounds down.',
        explain: steps(`${n} is between ${lo} and ${lo + 100}.`, `The tens digit is ${td}, so round ${td >= 5 ? 'up' : 'down'}.`, `${n} rounds to **${ans}**.`),
      });
    },
  }),

  def({
    id: 'g3-mult10',
    title: 'Multiplying by Multiples of 10',
    grade: 3,
    domain: 'ops',
    std: ['3.NBT.A.3'],
    prereqs: ['g3-facts', 'g2-placevalue'],
    summary: 'Use facts and place value: $6 \\times 70 = 6 \\times 7 \\text{ tens} = 42 \\text{ tens} = 420$.',
    bigIdea: 'Multiplying by 10 shifts every digit **one place left**. $6 \\times 7 = 42$, so $6 \\times 70 = 420$.',
    hook: '🚚 A truck carries 6 crates with 70 apples in each. How many apples? You already know the answer hiding inside 6 × 7!',
    lenses: [
      hands('Blocks of Ten', 'Build 6 groups of 7 tens rods in the block builder. 42 rods is 42 tens: **420**.', 0),
      pattern('Watch the Zeros', '$6 \\times 7 = 42$\n\n$6 \\times 70 = 420$\n\n$6 \\times 700 = 4{,}200$\n\nThe fact stays the same; place value does the rest.'),
      story('Counting Crates', 'Each crate has 7 tens of apples. Six crates: 42 tens. Ten tens is a hundred, so 42 tens is 420.'),
      symbol('Why It Works', '$6 \\times 70 = 6 \\times (7 \\times 10) = (6 \\times 7) \\times 10 = 42 \\times 10 = 420$ (associative property).'),
    ],
    realWorld: ['Cost of 4 tickets at \\$30', 'Minutes in 5 hours (5 × 60)', 'Seats in 8 rows of 20'],
    explore: [W('baseten', { value: 420, max: 999 })],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const b = r.int(1, 9) * 10;
      const k = b / 10;
      const how = steps(`$${a} \\times ${k} = ${a * k}$.`, `So $${a} \\times ${b}$ is ${a * k} tens, which is ${a * b}.`);
      if (L === 3)
        return num(`A theater has ${a} sections with ${b} seats each. How many seats?`, a * b, {
          hint: `Use the fact $${a} \\times ${k}$, then think in tens.`,
          explain: steps(how, `There are **${a * b}** seats.`),
        });
      return mc(`$${a} \\times ${b} = \\,?$`, a * b, [...tags('mult10-zeros', (a * b) / 10, a * b * 10), ...tags('fact-neighbor', a * b + b, a * b - b)], {
        hint: `Find $${a} \\times ${k}$ first. The answer is that many tens.`,
        explain: steps(how, `The answer is **${a * b}**.`),
      });
    },
  }),

  def({
    id: 'g3-unitfrac',
    title: 'Unit Fractions',
    grade: 3,
    domain: 'frac',
    std: ['3.NF.A.1', '3.G.A.2'],
    prereqs: ['g2-fractions', 'g3-div'],
    summary: '$\\tfrac{1}{b}$ is one of $b$ equal parts; $\\tfrac{a}{b}$ is $a$ of those parts.',
    bigIdea: 'A fraction is a **number built from unit pieces**: $\\tfrac{3}{4}$ is three $\\tfrac{1}{4}$s.',
    hook: '🍫 A chocolate bar has 4 equal pieces. You eat 3 of them. How much of the bar did you eat? Let’s name it with a fraction!',
    lenses: [
      hands('Fraction Lab', 'Set the bottom number to 4 (pieces in the whole) and the top to 3 (pieces you take). Watch the bar shade $\\tfrac{3}{4}$.', 0),
      visual('Counting Unit Pieces', 'Point and count: one fourth, two fourths, **three fourths**. A fraction counts unit pieces just like we count objects.'),
      story('The Chocolate Bar', 'Each piece is $\\tfrac{1}{4}$ of the bar because 4 equal pieces make the whole. You ate 3 pieces: $\\tfrac{3}{4}$. One piece is left: $\\tfrac{1}{4}$.'),
      symbol('Numerator and Denominator', '$\\dfrac{3}{4} \\leftarrow$ **numerator**: how many pieces\n\n$\\phantom{\\dfrac{3}{4}} \\leftarrow$ **denominator**: how many equal pieces make one whole'),
    ],
    realWorld: ['A quarter of an hour', 'Half a cup of flour', 'One third of the class'],
    explore: [W('fraction', { mode: 'bar', n: 3, d: 4 }), W('fraction', { mode: 'circle', n: 3, d: 4 }, '🍕 Circle')],
    vocab: ['numerator', 'denominator', 'unit fraction', 'equal parts'],
    gen: (r, L) => {
      // Answer by doing: shade a fraction.
      if (r.chance(0.4)) {
        // No halves: shading the other half would look the same as the right answer.
        const d2 = r.int(3, L === 1 ? 6 : 8);
        const n2 = L === 1 ? 1 : r.int(1, d2 - 1);
        const shape = r.pick(['bar', 'circle'] as const);
        return widgetQ(`Shade ${tf(n2, d2)} of the ${shape}.`, { w: 'shade', shape, parts: d2, n: n2, d: d2 }, {
          wrong: [[{ n: d2 - n2 }, 'other-part'], [{ n: 1 }, 'numerator-counts']],
          hint: 'The bottom number tells how many equal parts the whole has. The top number tells how many to shade.',
          explain: steps(`The ${shape} has ${d2} equal parts, so each is ${tf(1, d2)}.`, `${tf(n2, d2)} is ${n2} of those parts.`, `So shade **${n2}** part${n2 > 1 ? 's' : ''}.`),
        });
      }
      const d = r.int(2, L === 1 ? 6 : 8);
      const n = r.int(1, d - 1);
      const f = tf(n, d);
      const vis = r.chance(0.5) ? fracBar(n, d) : fracPie(n, d);
      const u = d - n;
      if (L === 1)
        return mc('What fraction is shaded?', f, [tag(tf(d, n), 'fraction-flip'), tag(tf(u, d), 'other-part'), tag(tf(n, u), 'part-to-part')], {
          visual: vis,
          hint: 'The top number counts the shaded parts. The bottom number counts all the equal parts.',
          explain: steps(`The shape has ${d} equal parts.`, `${n} of them ${n === 1 ? 'is' : 'are'} shaded.`, `So ${f} is shaded: **${n} out of ${d}** equal parts.`),
        });
      if (L === 2)
        return mc(`How many ${tf(1, d)} pieces make ${f}?`, n, tags('numerator-counts', n - 1, n + 1, d).filter((x) => (x.v as number) >= 1), {
          hint: 'The top number counts the pieces.',
          explain: steps(`${f} means ${n} pieces, each of size ${tf(1, d)}.`, `So it takes **${n}** pieces of ${tf(1, d)}.`),
        });
      return mc(`What fraction is **not** shaded?`, tf(u, d), [tag(f, 'other-part'), tag(tf(d, u), 'fraction-flip'), tag(tf(u, n), 'part-to-part'), tag(tf(1, d), 'numerator-counts')], {
        visual: vis,
        hint: 'Count the parts that are NOT shaded. Then count all the parts.',
        explain: steps(`The shape has ${d} equal parts, and ${n} ${n === 1 ? 'is' : 'are'} shaded.`, `So $${d} - ${n} = ${u}$ ${u === 1 ? 'part is' : 'parts are'} not shaded.`, `The unshaded fraction is ${tf(u, d)}: **${u} out of ${d}** parts.`),
      });
    },
  }),

  def({
    id: 'g3-fracline',
    title: 'Fractions on the Number Line',
    grade: 3,
    domain: 'frac',
    std: ['3.NF.A.2'],
    prereqs: ['g3-unitfrac', 'g2-numberline'],
    related: ['g4-decimals'],
    summary: 'Fractions are numbers with places on the number line between the whole numbers.',
    bigIdea: 'Cut the space from 0 to 1 into $b$ equal jumps. $\\tfrac{a}{b}$ is **$a$ jumps** from 0.',
    hook: '🏃 A race track is 1 mile long with flags every quarter mile. You stopped at the third flag. How far did you run?',
    lenses: [
      hands('Jump by Unit Fractions', 'Choose how many parts per whole, then drag the dot. Watch the label count the jumps: $\\tfrac{1}{4}, \\tfrac{2}{4}, \\tfrac{3}{4}$…', 0),
      visual('Between the Whole Numbers', 'Fractions fill the gaps between whole numbers. $\\tfrac{4}{4}$ lands exactly on **1**, and $\\tfrac{5}{4}$ goes past it.'),
      story('Track Flags', 'Four equal laps make a mile, so each flag marks $\\tfrac{1}{4}$ mile. Three flags: $\\tfrac{3}{4}$ mile.'),
      symbol('Fractions Are Numbers', '$\\tfrac{3}{4}$ is a single number, just like 3 is. It has a position: three-fourths of the way from 0 to 1.'),
    ],
    realWorld: ['Rulers marked in quarter inches', 'Measuring cups', 'Progress bars on screens'],
    explore: [W('numberline', { mode: 'fraction', min: 0, max: 2, denom: 4 })],
    gen: (r, L) => {
      const d = r.pick(L === 1 ? [2, 4] : [3, 4, 6, 8]);
      const n = r.int(1, L === 3 ? 2 * d - 1 : d - 1);
      return place(`Place ${tf(n, d)} on the number line.`, n / d, 0, L === 3 ? 2 : 1, {
        step: 1 / d,
        tol: 0.5 / d,
        denom: d,
        labelEvery: d,
        hint: `The space from 0 to 1 is cut into ${d} equal jumps. Each jump is ${tf(1, d)}.`,
        explain:
          n === d
            ? steps(`${tf(d, d)} is ${d} jumps of ${tf(1, d)}: one whole.`, 'Put the marker right on **1**.')
            : n > d
              ? steps(`Each jump is ${tf(1, d)}, and ${d} jumps reach 1.`, `${tf(n, d)} is ${n - d} more jump${n - d > 1 ? 's' : ''} past 1.`, `Count ${n} jumps from 0 in all and put the marker there.`)
              : steps(`Each jump is ${tf(1, d)}.`, `Count ${n} jump${n > 1 ? 's' : ''} from 0 to land on ${tf(n, d)}.`),
      });
    },
  }),

  def({
    id: 'g3-fraceq',
    title: 'Equivalent & Comparing Fractions',
    grade: 3,
    domain: 'frac',
    std: ['3.NF.A.3'],
    prereqs: ['g3-fracline'],
    summary: 'Different fractions can name the same point; compare fractions with the same numerator or denominator.',
    bigIdea: '$\\tfrac{1}{2} = \\tfrac{2}{4} = \\tfrac{4}{8}$: **same amount, different-sized pieces**.',
    hook: '🍕 Would you rather have $\\tfrac{1}{2}$ of a pizza or $\\tfrac{2}{4}$ of the same pizza? Careful… it might be a trick question!',
    lenses: [
      hands('Split the Pieces', 'In the equivalence view, cut each piece in two. $\\tfrac{1}{2}$ becomes $\\tfrac{2}{4}$, then $\\tfrac{4}{8}$. The shaded amount never changes!', 0),
      visual('Same Point on the Line', 'Mark halves, fourths and eighths on three number lines stacked up. $\\tfrac{1}{2}$, $\\tfrac{2}{4}$ and $\\tfrac{4}{8}$ line up perfectly.'),
      story('More Friends, Smaller Slices', 'If 3 friends share a pizza each gets $\\tfrac{1}{3}$; if 8 friends share, each gets $\\tfrac{1}{8}$. More people → **smaller** pieces. So $\\tfrac{1}{8} < \\tfrac{1}{3}$!'),
      symbol('Comparing Rules', 'Same denominator: more pieces wins, $\\tfrac{3}{5} > \\tfrac{2}{5}$.\n\nSame numerator: bigger pieces win, $\\tfrac{2}{3} > \\tfrac{2}{5}$.'),
    ],
    realWorld: ['Half a dollar = two quarters', 'Comparing slices of different pizzas', 'Recipes: 2/4 cup is 1/2 cup'],
    explore: [W('fraction', { mode: 'equiv', n: 1, d: 2 }), W('fraction', { mode: 'compare', n: 2, d: 3, n2: 2, d2: 5 }, '⚖️ Compare')],
    gen: (r, L) => {
      // Answer by doing: shade an equal fraction with smaller pieces, or order fractions.
      if (r.chance(0.4)) {
        if (L === 1 || r.chance(0.5)) {
          const d2 = r.pick([2, 3, 4]);
          const k2 = r.pick(d2 === 4 ? [2, 3] : [2, 3, 4]);
          const n2 = r.int(1, d2 - 1);
          const parts = d2 * k2;
          return widgetQ(`This bar has ${parts} equal parts. Shade a fraction equal to ${tf(n2, d2)}.`, { w: 'shade', shape: 'bar', parts, n: n2, d: d2 }, {
            wrong: [[{ n: n2, d: parts }, 'equiv-one-part'], [{ n: n2 + parts - d2, d: parts }, 'equiv-add']],
            hint: `How many of the small parts fit in one ${tf(1, d2)}?`,
            explain: steps(`Each ${tf(1, d2)} of the bar is ${k2} small parts, because $${d2} \\times ${k2} = ${parts}$.`, `So ${tf(n2, d2)} is $${n2} \\times ${k2} = ${n2 * k2}$ small parts.`, `Shade **${n2 * k2}** parts: ${tf(n2, d2)} = ${tf(n2 * k2, parts)}.`),
          });
        }
        const ds = r.sample([2, 3, 4, 6, 8], 3).sort((x, y) => y - x);
        return orderQ('Order from **least** to **greatest**.', ds.map((x) => tf(1, x)), {
          ends: ['least', 'greatest'],
          wrong: [[[2, 1, 0], 'bigger-denominator']],
          hint: 'All of them are one piece. Which whole is cut into the most pieces?',
          explain: steps('Each fraction is one piece of the same whole.', `The more pieces a whole is cut into, the smaller each piece: ${tf(1, ds[0])} is the smallest.`, `Least to greatest: **${ds.map((x) => `1/${x}`).join(', ')}**.`),
        });
      }
      if (L === 1) {
        const d = r.pick([2, 3, 4]);
        const k = r.pick([2, 3, 4]);
        return mc(`Which fraction is equal to ${tf(1, d)}?`, tf(k, d * k), [tag(tf(k, d + k - 1), 'equiv-add'), tag(tf(1, d * k), 'equiv-one-part'), tag(tf(k, d), 'equiv-one-part')], {
          visual: `<div class="pv-row">${fracBar(1, d)}${fracBar(k, d * k)}</div>`,
          hint: 'An equal fraction covers the same amount. Multiply the top and the bottom by the same number.',
          explain: steps(`Cut each of the ${d} pieces into ${k}: now there are ${d * k} pieces.`, `The one shaded piece becomes ${k} small pieces.`, `So $\\tfrac{1}{${d}} = \\tfrac{${k}}{${d * k}}$: the top and the bottom are both multiplied by ${k}.`),
        });
      }
      const sameDen = r.chance(0.5);
      let a: number, b: number, c: number, d: number;
      if (sameDen) {
        b = d = r.int(3, 8);
        a = r.int(1, b - 1);
        c = r.int(1, b - 1);
        if (a === c) c = a === 1 ? 2 : a - 1;
      } else {
        a = c = r.int(1, 3);
        b = r.int(a + 1, 8);
        d = r.int(a + 1, 9);
        if (b === d) d = b + 1;
      }
      const F1 = tf(a, b);
      const F2 = tf(c, d);
      const big = a / b > c / d ? F1 : F2;
      const order = [F1, F2, 'They are equal'];
      // Same denominators: the miss is ignoring how many pieces. Same numerators: thinking a bigger bottom means bigger pieces.
      const wrongTag = (x: string) => (sameDen ? 'same-size-equal' : x === 'They are equal' ? 'same-count-equal' : 'bigger-denominator');
      return mc(`Which is **greater**: ${F1} or ${F2}?`, big, order.map((x) => (x === big ? x : tag(x, wrongTag(x)))), {
        keep: true,
        hint: sameDen ? 'The pieces are the same size. Which fraction has more of them?' : 'Both have the same number of pieces. Which pieces are bigger?',
        explain: sameDen
          ? steps(`Both fractions use pieces of size ${tf(1, b)}.`, `${Math.max(a, c)} pieces is more than ${Math.min(a, c)} pieces.`, `So ${big} is greater.`)
          : steps(`Both fractions have ${a} piece${a > 1 ? 's' : ''}.`, `${tf(1, Math.min(b, d))} is a bigger piece than ${tf(1, Math.max(b, d))}, because the whole is cut into fewer pieces.`, `So ${big} is greater.`),
      });
    },
  }),

  def({
    id: 'g3-time',
    title: 'Elapsed Time',
    grade: 3,
    domain: 'meas',
    std: ['3.MD.A.1'],
    prereqs: ['g2-time'],
    summary: 'Tell time to the minute and find how much time passes between two times.',
    bigIdea: 'Elapsed time is a **jump on a time line**: hop to the next hour, then add the rest.',
    hook: '🎬 The movie starts at 2:45 and ends at 4:20. How long is the movie? Let’s jump along a time line.',
    lenses: [
      hands('Turn the Clock', 'Spin the clock from the start time to the end time and watch the elapsed minutes add up.', 0),
      visual('Time Line Jumps', '2:45 → 3:00 is **15 min**. 3:00 → 4:00 is **60 min**. 4:00 → 4:20 is **20 min**. Total: 95 minutes = 1 hour 35 minutes.'),
      story('Soccer Practice', 'Practice starts at 3:50 and lasts 40 minutes. 10 minutes gets you to 4:00, then 30 more: **4:30**.'),
      symbol('Minutes and Hours', '$60$ minutes $= 1$ hour. To add time, add minutes and carry 60 minutes as 1 hour.'),
    ],
    realWorld: ['How long until recess?', 'Baking time for cookies', 'Length of a road trip'],
    explore: [W('clock', { mode: 'elapsed', h: 2, m: 45 })],
    gen: (r, L) => {
      // Answer by doing: set the clock to the end time.
      if (r.chance(0.4)) {
        const h2 = r.int(1, 10);
        const m2 = r.int(0, 11) * 5;
        const dur2 = L === 1 ? r.int(1, 5) * 10 : L === 2 ? r.int(3, 11) * 5 : r.int(7, 22) * 5;
        const s2 = h2 * 60 + m2;
        const e2 = s2 + dur2;
        const eh = ((Math.floor(e2 / 60) - 1) % 12) + 1;
        const em = e2 % 60;
        const j2 = timeJumps(s2, e2);
        const back = e2 - 60;
        const fwd = e2 + 60;
        return widgetQ(`A show starts at **${clockTime(s2)}** and lasts **${dur2} minutes**. Set the clock to when it ends.`, { w: 'clock', h: eh, m: em, step: 5, from: [h2, m2] }, {
          wrong: [[{ h: ((Math.floor(fwd / 60) - 1) % 12) + 1, m: fwd % 60 }, 'elapsed-time'], [{ h: ((Math.floor(back / 60) - 1) % 12) + 1, m: back % 60 }, 'elapsed-time'], [{ h: ((Math.floor((e2 + 10) / 60) - 1) % 12) + 1, m: (e2 + 10) % 60 }, 'elapsed-time']],
          hint: 'Start at the start time. Move to the next hour first, then add the minutes that are left.',
          explain: steps(...j2.lines, j2.parts.length > 1 ? `$${j2.parts.join(' + ')} = ${dur2}$ minutes.` : null, `So the show ends at **${clockTime(e2)}**.`),
        });
      }
      const h = r.int(1, 10);
      const m = r.int(0, 11) * 5;
      const dur = L === 1 ? r.int(1, 6) * 10 : L === 2 ? r.int(15, 90) : r.int(35, 150);
      const start = h * 60 + m;
      const end = start + dur;
      const { lines, parts } = timeJumps(start, end);
      const total = parts.length > 1 ? `$${parts.join(' + ')} = ${dur}$ minutes.` : null;
      if (r.chance(0.5))
        return num(`Start: **${clockTime(start)}**. End: **${clockTime(end)}**. How many minutes passed?`, dur, {
          unit: 'minutes',
          hint: 'Count on to the next hour first. Then add the minutes that are left.',
          explain: steps(...lines, total, `**${dur} minutes** passed.`),
        });
      const slips = [end + 10, end - 5, end + 60, end - 60].filter((t) => t >= 60); // stay on the 1–12 clock
      return mc(`It is ${clockTime(start)}. What time will it be in ${dur} minutes?`, clockTime(end), tags('elapsed-time', ...slips.map(clockTime)), {
        visual: clockSvg(h, m, 120),
        hint: 'Jump to the next hour first. Then count on the minutes that are left.',
        explain: steps(`Start at ${clockTime(start)} and count on ${dur} minutes.`, ...lines, `It will be **${clockTime(end)}**.`),
      });
    },
  }),

  def({
    id: 'g3-massvol',
    title: 'Liquid Volume & Mass',
    grade: 3,
    domain: 'meas',
    std: ['3.MD.A.2'],
    prereqs: ['g2-measure'],
    summary: 'Measure and estimate liquid volume in liters and mass in grams and kilograms.',
    bigIdea: 'Mass is **how heavy**; volume is **how much space** a liquid fills. Each has its own units.',
    hook: '🥤 Is a big bottle of water 2 liters or 200 liters? Is a paper clip 1 gram or 1 kilogram? Let’s get a feel for these units.',
    lenses: [
      hands('Pour and Weigh', 'Fill containers in the measuring lab and read the liters. Put objects on the scale and read grams.', 0),
      visual('Benchmarks', 'A paper clip ≈ **1 g**. A pineapple ≈ **1 kg**. A big water bottle ≈ **1 L**. Use these to estimate!'),
      story('The Recipe', 'A soup needs 3 L of water. The pot holds 5 L. After pouring, there’s room for **2 L** more. Volumes add and subtract like any measurement.'),
      symbol('Units', '$1$ kilogram $= 1000$ grams. $1$ liter $= 1000$ milliliters. "Kilo" means **thousand**.'),
    ],
    realWorld: ['Reading juice bottle labels', 'Weighing fruit at the market', 'Filling a fish tank'],
    explore: [W('ruler', { mode: 'liquid' }), W('ruler', { mode: 'weigh' }, '⚖️ Mass')],
    gen: (r, L) => {
      if (L === 1) {
        const q = r.pick([
          { q: 'About how much does a paper clip weigh?', ans: '1 gram', wrong: ['1 kilogram', '100 grams', '10 kilograms'], hint: 'A gram is very light. A kilogram is about as heavy as a big book.', explain: steps('A paper clip is very light.', 'It weighs about **1 gram**.') },
          { q: 'About how much water fits in a big bottle?', ans: '1 liter', wrong: ['1 milliliter', '100 liters', '10 milliliters'], hint: 'A milliliter is a few drops. A liter fills a big water bottle.', explain: steps('A milliliter is only a few drops, and 100 liters would fill a bathtub.', 'A big bottle holds about **1 liter**.') },
          { q: 'Which is heavier?', ans: '1 kilogram', wrong: ['1 gram', '10 grams', '100 grams'], hint: '1 kilogram is the same as 1,000 grams.', explain: steps('1 kilogram = 1,000 grams.', 'That is more than 1, 10 or 100 grams. So **1 kilogram** is heavier.') },
          { q: 'About how much does a bicycle weigh?', ans: '12 kilograms', wrong: ['12 grams', '120 kilograms', '1 gram'], hint: 'Grams are for light things. Kilograms are for heavy things.', explain: steps('A bicycle is heavy, but a grown-up can still lift it.', 'It weighs about **12 kilograms**.') },
        ]);
        return mc(q.q, q.ans, tags('mass-volume-sense', ...q.wrong), { hint: q.hint, explain: q.explain });
      }
      const a = r.int(2, 9);
      const b = r.int(2, 9);
      if (L === 2)
        return num(`A jug has ${a} liters of juice. You pour in ${b} more liters. How many liters now?`, a + b, {
          unit: 'L',
          hint: 'Pouring in more makes more. Add the liters.',
          explain: steps(`The jug has ${a} L, and ${b} L more is poured in.`, `$${a} + ${b} = ${a + b}$.`, `Now it holds **${a + b}** liters.`),
        });
      return num(`${a} bags of rice weigh ${b} kg each. What is the total mass?`, a * b, {
        unit: 'kg',
        hint: 'Every bag has the same mass. Multiply.',
        explain: steps(`There are ${a} bags of ${b} kg each.`, `$${a} \\times ${b} = ${a * b}$.`, `The total mass is **${a * b}** kg.`),
      });
    },
  }),

  def({
    id: 'g3-graphs',
    title: 'Scaled Graphs',
    grade: 3,
    domain: 'data',
    std: ['3.MD.B.3', '3.MD.B.4'],
    prereqs: ['g2-graphs', 'g3-mult'],
    summary: 'Read and draw picture and bar graphs where each symbol or grid line stands for several items.',
    bigIdea: 'In a **scaled** graph, one picture can stand for 2, 5 or 10 things: read the **key**!',
    hook: '📚 The library tracked 120 books borrowed. Drawing 120 little books would take forever. How can a graph show big numbers neatly?',
    lenses: [
      visual('Read the Key', 'If 📘 = 10 books, then 📘📘📘 means 30 books, and half a 📘 means 5.'),
      hands('Data Lab', 'Change the scale of the bar graph and watch the axis numbers jump by 2s, 5s or 10s.', 0),
      story('Library Data', 'Monday: 40, Tuesday: 25, Wednesday: 55 books. With a scale of 5, Tuesday’s bar ends between 20 and 30, exactly at 25.'),
      symbol('Scaled Questions', '"How many more?" → subtract. "How many in all?" → add. Always multiply pictures by the scale.'),
    ],
    realWorld: ['Charts in news articles', 'School fundraising thermometers', 'Sports statistics'],
    explore: [W('stats', { mode: 'bar', scale: 5 })],
    gen: (r, L) => {
      const k = r.pick([2, 5, 10]);
      const icons = r.int(2, 7);
      const v = icons * k;
      if (L === 1)
        return mc(`In a picture graph, each ⭐ = ${k} votes. How many votes does ⭐ × ${icons} show?`, v, [tag(icons, 'picture-key'), tag(icons + k, 'picture-key'), tag(v + k, 'count-twice'), tag(v - k, 'count-skipped')], {
          visual: emo('⭐', icons, 8),
          hint: `Each star stands for ${k}. Skip count by ${k} for each star.`,
          explain: steps(`There are ${icons} stars, and each star is ${k} votes.`, `Skip count by ${k}: ${skip(k, icons)}.`, `The stars show **${v}** votes.`),
        });
      const labs = ['Mon', 'Tue', 'Wed', 'Thu'];
      const data = labs.map((l) => [l, r.int(1, 10) * k] as [string, number]);
      const i = r.int(0, 3);
      const j = (i + 1 + r.int(0, 2)) % 4;
      if (L === 2)
        return num(`How many on **${data[i][0]}**?`, data[i][1], {
          visual: barChart(data),
          hint: 'Find the top of the bar and read across to the scale. Check how much each gridline counts.',
          explain: steps(`The ${data[i][0]} bar reaches ${data[i][1]} on the scale.`, `So there are **${data[i][1]}** on ${data[i][0]}.`),
        });
      const [hi, lo] = data[i][1] >= data[j][1] ? [data[i], data[j]] : [data[j], data[i]];
      return num(`How many more on ${hi[0]} than on ${lo[0]}?`, hi[1] - lo[1], {
        visual: barChart(data),
        hint: 'Read both bars on the scale. Then subtract the smaller from the bigger.',
        explain: steps(`${hi[0]} has ${hi[1]}. ${lo[0]} has ${lo[1]}.`, `$${hi[1]} - ${lo[1]} = ${hi[1] - lo[1]}$.`, `There are **${hi[1] - lo[1]}** more on ${hi[0]}.`),
      });
    },
  }),

  def({
    id: 'g3-area',
    title: 'Area',
    grade: 3,
    domain: 'meas',
    std: ['3.MD.C.5', '3.MD.C.6', '3.MD.C.7'],
    prereqs: ['g3-mult', 'g2-shapes'],
    related: ['g3-perimeter', 'g4-multidigit'],
    summary: 'Area measures how many unit squares cover a shape; for rectangles it is rows × columns.',
    bigIdea: 'Area = **how many unit squares** cover a surface. A rectangle’s area is length × width.',
    hook: '🛏️ You’re getting new carpet squares for your room. How many squares will cover the whole floor? Let’s tile it!',
    lenses: [
      hands('Tile the Floor', 'Drag the corner of the rectangle on the grid. Count the unit squares inside, then notice: rows × columns!', 0),
      visual('Area Is an Array', 'A 4 × 6 rectangle is an array of 24 unit squares. Multiplication counts them instantly.'),
      story('Carpet Squares', 'Each carpet tile is 1 square foot. The room is 8 ft by 10 ft: 8 rows of 10 tiles = **80 square feet**.'),
      symbol('The Formula', '$A = \\ell \\times w$ (square units).\n\nFor an L-shape, **split** it into rectangles and add their areas.'),
    ],
    realWorld: ['Buying carpet or tile', 'Planting a garden bed', 'Covering a wall with paint'],
    explore: [W('area', { mode: 'rect', w: 6, h: 4 }), W('array', { mode: 'area', rows: 4, cols: 6 }, '▦ Unit Squares')],
    vocab: ['area', 'square unit', 'length', 'width'],
    gen: (r, L) => {
      // Answer by doing: draw a rectangle with a given area (many answers are right).
      if (r.chance(L === 1 ? 0.4 : 0.35)) {
        const A2 = r.pick(L === 1 ? [6, 8, 10, 12] : [12, 16, 18, 20, 24, 30, 36]);
        const pairs = Array.from({ length: 10 }, (_, i) => i + 1).filter((w2) => A2 % w2 === 0 && A2 / w2 <= 10 && w2 <= A2 / w2).map((w2) => `${w2} by ${A2 / w2}`);
        return widgetQ(`Make a rectangle with an area of **${A2}** square units.`, { w: 'rect', area: A2, max: 10 }, {
          wrong: [[{ area: undefined, perim: A2 }, 'area-perimeter'], [{ area: undefined, perim: 2 * A2 }, 'mult-as-add']],
          hint: 'Area counts the unit squares inside. Which two side lengths multiply to that number?',
          explain: steps('Area of a rectangle = length × width.', `Side lengths that multiply to ${A2}: ${pairs.join(', ')}.`, `Any of them is right, for example **${pairs[pairs.length - 1]}**.`),
        });
      }
      const w = r.int(2, L === 1 ? 6 : 9);
      const hh = r.int(2, L === 1 ? 5 : 9);
      const A = w * hh;
      if (L === 1)
        return mc('How many unit squares cover this rectangle?', A, [tag(2 * (w + hh), 'area-perimeter'), ...tags('fact-neighbor', A + w, A - w), tag(w + hh, 'mult-as-add')], {
          visual: emo('🟦', A, w),
          hint: 'Count the squares in one row. How many rows are there?',
          explain: steps(`Each row has ${w} squares, and there are ${hh} rows.`, `$${hh} \\times ${w} = ${A}$.`, `**${A}** unit squares cover the rectangle.`),
        });
      if (L === 2)
        return num(`A rectangle is ${w} cm long and ${hh} cm wide. What is its area?`, A, {
          unit: 'sq cm',
          hint: 'The area of a rectangle is its length times its width.',
          explain: steps('Area = length × width.', `$${w} \\times ${hh} = ${A}$.`, `The area is **${A}** square cm.`),
        });
      const w2 = r.int(2, 5);
      const h2 = r.int(1, hh - 1 || 1);
      return num(`An L-shaped room is made of a ${w} × ${hh} rectangle and a ${w2} × ${h2} rectangle. What is the total area?`, A + w2 * h2, {
        unit: 'sq ft',
        hint: 'Find the area of each rectangle. Then add them.',
        explain: steps(`First rectangle: $${w} \\times ${hh} = ${A}$.`, `Second rectangle: $${w2} \\times ${h2} = ${w2 * h2}$.`, `Total: $${A} + ${w2 * h2} = ${A + w2 * h2}$. The area is **${A + w2 * h2}** square feet.`),
      });
    },
  }),

  def({
    id: 'g3-perimeter',
    title: 'Perimeter',
    grade: 3,
    domain: 'meas',
    std: ['3.MD.D.8'],
    prereqs: ['g2-measure', 'g2-addsub100'],
    related: ['g3-area'],
    summary: 'Perimeter is the distance around a shape: add all the side lengths.',
    bigIdea: 'Perimeter is a **length** (around), area is a **cover** (inside). Same area can have different perimeters!',
    hook: '🐕 You’re building a fence around a dog run. How much fencing do you need? Walk all the way around to find out.',
    lenses: [
      hands('Walk the Border', 'In the area lab, an ant walks the edge of the rectangle. Its trip length is the perimeter.', 0),
      visual('Same Area, Different Fence', 'A 1 × 12 rectangle and a 3 × 4 rectangle both have area 12, but perimeters 26 and 14. Long and skinny needs more fence!'),
      story('The Dog Run', 'Sides of 6 m, 4 m, 6 m, 4 m: fencing needed = 6 + 4 + 6 + 4 = **20 m**.'),
      symbol('Formulas', 'Any polygon: add all sides.\n\nRectangle: $P = 2\\ell + 2w$. Square: $P = 4s$.'),
    ],
    realWorld: ['Fencing a garden', 'Putting a frame around a picture', 'Running laps around a field'],
    explore: [W('area', { mode: 'perimeter', w: 6, h: 4 })],
    gen: (r, L) => {
      // Answer by doing: draw a rectangle with a given perimeter (many answers are right).
      if (r.chance(0.4)) {
        // 8–20: small enough that the area-for-perimeter and two-sides slips fit on the 10 × 10 builder.
        const P2 = 2 * r.int(4, 10);
        const half = P2 / 2;
        const pairs = Array.from({ length: 10 }, (_, i) => i + 1).filter((w2) => half - w2 >= w2 && half - w2 <= 10).map((w2) => `${w2} by ${half - w2}`);
        return widgetQ(`Make a rectangle with a perimeter of **${P2}** units.`, { w: 'rect', perim: P2, max: 10 }, {
          wrong: [[{ perim: undefined, area: P2 }, 'area-perimeter'], [{ perim: 2 * P2 }, 'perimeter-half']],
          hint: 'Perimeter is the distance all the way around: all four sides.',
          explain: steps('Perimeter = length + width + length + width.', `So one length and one width must add to $${P2} \\div 2 = ${half}$.`, `Any of these is right: ${pairs.join(', ')}. For example **${pairs[0]}**.`),
        });
      }
      const w = r.int(2, 12);
      const hh = r.int(2, 12);
      if (L === 1)
        return num(`A rectangle is ${w} m by ${hh} m. What is its perimeter?`, 2 * (w + hh), {
          unit: 'm',
          hint: 'Perimeter is the distance all the way around. Add all four sides.',
          explain: steps(`A rectangle has two sides of ${w} m and two sides of ${hh} m.`, `$${w} + ${hh} + ${w} + ${hh} = ${2 * (w + hh)}$.`, `The perimeter is **${2 * (w + hh)}** m.`),
        });
      if (L === 2) {
        const sides = Array.from({ length: r.int(3, 6) }, () => r.int(2, 15));
        const sum = sides.reduce((a, b) => a + b, 0);
        return num(`A polygon has sides ${sides.join(', ')} cm. Find the perimeter.`, sum, {
          unit: 'cm',
          hint: 'Add the lengths of all the sides.',
          explain: steps(`Add every side: $${sides.join(' + ')} = ${sum}$.`, `The perimeter is **${sum}** cm.`),
        });
      }
      const P = 2 * (w + hh);
      return num(`A rectangle has perimeter ${P} cm and one side is ${w} cm. How long is the other side?`, hh, {
        unit: 'cm',
        hint: 'Half the perimeter is one length plus one width.',
        explain: steps(`Half the perimeter: $${P} \\div 2 = ${w + hh}$. That is one side of each length.`, `$${w + hh} - ${w} = ${hh}$.`, `The other side is **${hh}** cm.`),
      });
    },
  }),

  def({
    id: 'g3-quadrilaterals',
    title: 'Quadrilaterals',
    grade: 3,
    domain: 'geo',
    std: ['3.G.A.1'],
    prereqs: ['g2-shapes'],
    summary: 'Rhombuses, rectangles and squares are quadrilaterals that share attributes; categories can overlap.',
    bigIdea: 'A square is a rectangle **and** a rhombus: shapes can belong to more than one family.',
    hook: '🪁 A kite, a door, a diamond and a book are all quadrilaterals. What makes some of them special?',
    lenses: [
      hands('Shape Shifter', 'Drag the corners of a quadrilateral. Watch its name change as sides and angles change.', 0),
      visual('Family Tree', 'Quadrilaterals → parallelograms → rectangles & rhombuses → squares. A square inherits everything!', 1),
      story('Shape Club Rules', 'The Rectangle Club only lets in shapes with 4 square corners. The Rhombus Club only lets in shapes with 4 equal sides. A square gets into **both** clubs.'),
      symbol('Definitions', '- **Quadrilateral**: 4 sides\n- **Rectangle**: 4 right angles\n- **Rhombus**: 4 equal sides\n- **Square**: 4 equal sides **and** 4 right angles'),
    ],
    realWorld: ['Doors and windows', 'Kites and road signs', 'Tiles and game boards'],
    explore: [W('shapes', { mode: 'quad' }), W('venn', { mode: 'shapes' }, '◎ Family Tree')],
    gen: (r, L) => {
      if (L === 1) {
        const nm = r.pick(['square', 'rectangle', 'rhombus', 'trapezoid']);
        const why: Record<string, string> = {
          square: steps('It has 4 equal sides and 4 right angles.', 'A square is also a rectangle and a rhombus, but **square** is its most exact name.'),
          rectangle: steps('It has 4 right angles, but its sides are not all the same length.', 'So it is a **rectangle**.'),
          rhombus: steps('It has 4 equal sides, but its corners are not right angles.', 'So it is a **rhombus**.'),
          trapezoid: steps('It has exactly one pair of parallel sides.', 'So it is a **trapezoid**.'),
        };
        // A square is also a rectangle and a rhombus, so the question asks for the most exact name.
        return mc('What is the **most exact** name for this quadrilateral?', nm, tags('quad-names', ...['square', 'rectangle', 'rhombus', 'trapezoid'].filter((x) => x !== nm)), {
          visual: shapeSvg(nm, '#60a5fa', 110),
          hint: 'Check the clues: Are all the sides equal? Are all the corners right angles? How many pairs of sides are parallel?',
          explain: why[nm],
        });
      }
      const yesNo = (ans: 'Yes' | 'No') => ['Yes', 'No'].map((x) => (x === ans ? x : tag(x, 'quad-hierarchy')));
      const q = r.pick([
        { q: 'Which shape has 4 equal sides AND 4 right angles?', ans: 'square', wrong: tags('quad-names', 'rhombus', 'trapezoid', 'kite'), hint: 'Check both clues: equal sides and square corners.', explain: steps('A rhombus has 4 equal sides. A rectangle has 4 right angles.', 'Only a **square** has both.') },
        { q: 'Is every square a rectangle?', ans: 'Yes', wrong: yesNo('Yes'), keep: true, hint: 'What does a shape need to be a rectangle? Does every square have it?', explain: steps('A rectangle needs 4 right angles.', 'Every square has 4 right angles, so **Yes**: every square is a rectangle.') },
        { q: 'Is every rectangle a square?', ans: 'No', wrong: yesNo('No'), keep: true, hint: 'A square needs 4 equal sides. Does every rectangle have them?', explain: steps('A square needs 4 equal sides.', 'A long, thin rectangle does not have 4 equal sides, so **No**.') },
        { q: 'A shape with 4 equal sides is always a…', ans: 'rhombus', wrong: [tag('square', 'quad-hierarchy'), ...tags('quad-names', 'rectangle', 'trapezoid')], hint: 'Equal sides do not mean square corners. Which name needs only equal sides?', explain: steps('A shape with 4 equal sides can have slanted corners.', 'So it is always a **rhombus**, but only sometimes a square.') },
        { q: 'Which is **not** a quadrilateral?', ans: 'pentagon', wrong: tags('quad-names', 'square', 'rhombus', 'trapezoid'), hint: 'A quadrilateral has 4 sides. Which shape has a different number?', explain: steps('Squares, rhombuses and trapezoids all have 4 sides.', 'A **pentagon** has 5 sides, so it is not a quadrilateral.') },
      ]);
      return mc(q.q, q.ans, q.wrong, { keep: !!q.keep, hint: q.hint, explain: q.explain });
    },
  }),
];

export default concepts;
