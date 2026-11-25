/** Grade 2 — Tens Thicket. Stage 1 (Explorer). */
import { def, W, story, hands, visual, symbol, pattern, model } from '../builder';
import { fewestCoins, coinList } from '../../widgets/answers';
import { mc, num, place, emo, shapeSvg, clockSvg, fracPie, fracBar, blocks, coins, barChart, rulerSvg, tag, tags, steps, run, countUp, widgetQ, orderQ } from '../../challenges/problem';
import type { Concept } from '../types';

/** Place-by-place sum: "Add the hundreds… tens… ones…", then the total. */
function placeSum(a: number, b: number): string {
  const parts = (n: number) => [Math.floor(n / 100) * 100, Math.floor((n % 100) / 10) * 10, n % 10];
  const [ha, ta, oa] = parts(a);
  const [hb, tb, ob] = parts(b);
  return steps(
    ha + hb ? `Add the hundreds: $${ha} + ${hb} = ${ha + hb}$.` : null,
    `Add the tens: $${ta} + ${tb} = ${ta + tb}$.`,
    `Add the ones: $${oa} + ${ob} = ${oa + ob}$${oa + ob >= 10 ? ' (that is a new ten)' : ''}.`,
    `Put them together: $${[ha + hb, ta + tb, oa + ob].filter((x, i) => x || i > 0).join(' + ')} = ${a + b}$. The answer is **${a + b}**.`,
  );
}

/** Subtraction explained as counting up from the smaller number. */
function countUpSteps(from: number, to: number): string {
  const c = countUp(from, to);
  return steps(`Count up from ${from} to ${to}: ${c.text}.`, `${c.sum}. The answer is **${to - from}**.`);
}

const concepts: Concept[] = [
  def({
    id: 'g2-fluency20',
    title: 'Mental Math Within 20',
    grade: 2,
    domain: 'ops',
    std: ['2.OA.B.2'],
    prereqs: ['g1-addsub20'],
    blitz: true,
    summary: 'Know all sums of two one-digit numbers from memory.',
    bigIdea: 'Fluency comes from **strategies**, not just memorizing: doubles, make ten, and fact families.',
    hook: '⚡ Axi is challenging you to a mental-math race! The secret weapon is not speed: it’s clever strategies.',
    lenses: [
      hands('Ten-Frame Flash', 'Flash two ten-frames and name the total before counting. Train your eyes to see "10 and 4".', 0),
      pattern('Strategy Toolbox', '- **Doubles**: $7 + 7 = 14$\n- **Near doubles**: $7 + 8 = 15$\n- **Make ten**: $9 + 6 = 10 + 5$\n- **Think addition**: $15 - 8$? $8 + 7 = 15$, so 7.'),
      story('The Race Car Brain', 'Race car drivers don’t think about every pedal. Practicing facts makes them automatic, so your brain can zoom ahead to harder problems.'),
      symbol('Fact Families', '$6 + 9 = 15,\\ 9 + 6 = 15,\\ 15 - 9 = 6,\\ 15 - 6 = 9$'),
    ],
    realWorld: ['Counting change at a lemonade stand', 'Adding dice in board games 🎲', 'Quick scoring in sports'],
    explore: [W('count', { mode: 'teens', n: 15 }), W('numberline', { mode: 'add', min: 0, max: 20, a: 9, b: 6 })],
    gen: (r) => {
      const a = r.int(2, 9);
      const b = r.int(2, 9);
      const s = a + b;
      if (r.chance(0.55)) {
        const big = Math.max(a, b);
        const small = Math.min(a, b);
        return mc(`$${a} + ${b} = \\,?$`, s, [...tags('off-by-one', s - 1, s + 1, s - 2, s + 2), tag(Math.abs(a - b), 'wrong-operation')], {
          hint: s > 10 ? `Make ten first: ${big} needs ${10 - big} more to make 10.` : `Start at ${big}. Count on ${small}.`,
          explain:
            s > 10
              ? steps(`Break ${small} into ${10 - big} and ${s - 10}.`, `$${big} + ${10 - big} = 10$, then $10 + ${s - 10} = ${s}$.`, `So $${a} + ${b} = ${s}$. The answer is **${s}**.`)
              : steps(`Start at ${big}. Count on ${small}: ${run(big + 1, s)}.`, `So $${a} + ${b} = ${s}$. The answer is **${s}**.`),
        });
      }
      return mc(`$${s} - ${b} = \\,?$`, a, [...tags('off-by-one', a - 1, a + 1, a - 2, a + 2), tag(s + b, 'wrong-operation')], {
        hint: `Think addition: ${b} + what makes ${s}?`,
        explain: steps(`Think addition: $${b} + ? = ${s}$.`, `$${b} + ${a} = ${s}$.`, `So $${s} - ${b} = ${a}$. The answer is **${a}**.`),
      });
    },
  }),

  def({
    id: 'g2-addsub100',
    title: 'Add & Subtract Within 100',
    grade: 2,
    domain: 'ops',
    std: ['2.NBT.B.5', '2.NBT.B.6', '2.NBT.B.9'],
    prereqs: ['g1-add100'],
    summary: 'Add and subtract two-digit numbers using place value, including regrouping.',
    bigIdea: 'When the ones overflow, **trade 10 ones for a ten**. When you run short, **break a ten into 10 ones**.',
    hook: '🛹 A skateboard costs 63 dollars and you have saved 28. How much more do you need? Let’s break numbers apart to find out.',
    lenses: [
      hands('Regroup With Blocks', 'Build 63. Try to take away 28. You can’t take 8 ones from 3 ones… so break one ten into 10 ones! Now there are 13 ones.', 0),
      visual('Open Number Line', 'From 28, jump +2 to 30, +30 to 60, +3 to 63. The jumps add to **35**. Counting up is a powerful way to subtract!', 1),
      story('The Ten-Bag Trade', 'At a shop, you can trade one bag of 10 marbles for 10 loose marbles. Regrouping is just a fair trade: the value never changes.'),
      symbol('Column Method', '$\\begin{array}{r} \\overset{5}{\\cancel{6}}\\overset{13}{\\cancel{3}} \\\\ -\\ 28 \\\\ \\hline 35 \\end{array}$'),
    ],
    realWorld: ['Saving up for a toy', 'Finding how many pages are left in a book', 'Adding up points in a game'],
    explore: [W('baseten', { value: 63, max: 99 }), W('numberline', { mode: 'hop', min: 20, max: 70, a: 28 })],
    gen: (r, L) => {
      if (r.chance(0.5)) {
        const a = r.int(15, 69);
        const b = r.int(12, 99 - a);
        return num(`$${a} + ${b} = \\,?$`, a + b, { hint: 'Add the tens. Then add the ones. Ten ones make a new ten.', explain: placeSum(a, b) });
      }
      const a = r.int(L === 1 ? 40 : 31, 99);
      const b = L === 1 ? r.int(1, 4) * 10 + r.int(0, a % 10) : r.int(12, a - 5);
      return num(`$${a} - ${b} = \\,?$`, a - b, { hint: `Count up from ${b} to ${a}.`, explain: countUpSteps(b, a) });
    },
  }),

  def({
    id: 'g2-wordprob',
    title: 'Two-Step Story Problems',
    grade: 2,
    domain: 'ops',
    std: ['2.OA.A.1'],
    prereqs: ['g1-wordprob', 'g2-addsub100'],
    summary: 'Solve story problems that need two steps, using drawings and equations.',
    bigIdea: 'Break a big problem into **small questions**: What do I know? What happens first? Then what?',
    hook: '🚌 A bus had 26 riders. At the first stop 9 got off, and at the next stop 14 got on. How many riders now?',
    lenses: [
      story('Ride the Bus', 'Picture the bus. First stop: 26 − 9 = **17** riders. Second stop: 17 + 14 = **31**. One step at a time!'),
      visual('Bar Models', 'Draw the whole and the parts as bars. A bar model shows which number is missing, so you know whether to add or subtract.'),
      model('Plan → Solve → Check', '1. What do I know? 2. What is the question? 3. What happens first? 4. Does my answer make sense? (More riders got on than off, so the answer should be more than 26.)'),
      symbol('Write Both Steps', '$26 - 9 = 17$\n\n$17 + 14 = 31$\n\nOr in one line: $26 - 9 + 14 = 31$'),
    ],
    realWorld: ['Shopping with a budget', 'Tracking score changes', 'Collecting and giving away cards'],
    explore: [W('numberline', { mode: 'hop', min: 0, max: 50, a: 26 }), W('count', { mode: 'compare', a: 9, b: 6 }, '⚖️ Compare')],
    gen: (r) => {
      const a = r.int(20, 45);
      const b = r.int(5, 15);
      const c = r.int(5, 20);
      const name = r.pick(['Maya', 'Leo', 'Ana', 'Raj', 'Eli']);
      const t = r.int(0, 2);
      if (t === 0)
        return num(`${name} had ${a} cards. ${name} gave away ${b}, then got ${c} more. How many cards now?`, a - b + c, {
          hint: 'Do it in two steps: first the cards given away, then the cards that came in.',
          explain: steps(`Start with ${a}. Give away ${b}: $${a} - ${b} = ${a - b}$.`, `Then get ${c} more: $${a - b} + ${c} = ${a - b + c}$.`, `${name} has **${a - b + c}** cards now.`),
        });
      if (t === 1)
        return num(`A shelf has ${a} books. ${b} more are added, then ${c} are borrowed. How many books are on the shelf?`, a + b - c, {
          hint: 'Do it in two steps: first the books added, then the books taken away.',
          explain: steps(`Start with ${a}. Add ${b}: $${a} + ${b} = ${a + b}$.`, `${c} are borrowed: $${a + b} - ${c} = ${a + b - c}$.`, `There are **${a + b - c}** books on the shelf.`),
        });
      const k = (a % 10) + 3;
      const need = b + c + k;
      return num(`${name} picked ${b} red apples and ${c} green apples. ${name} needs ${need} apples. How many more are needed?`, k, {
        hint: 'First find how many apples there are now. Then count up to the number needed.',
        explain: steps(`Apples now: $${b} + ${c} = ${b + c}$.`, `From ${b + c} up to ${need}: $${need} - ${b + c} = ${k}$.`, `${name} needs **${k}** more apples.`),
      });
    },
  }),

  def({
    id: 'g2-evenodd',
    title: 'Even, Odd & Arrays',
    grade: 2,
    domain: 'ops',
    std: ['2.OA.C.3', '2.OA.C.4'],
    prereqs: ['g2-fluency20', 'g2-skipcount'],
    related: ['g3-mult'],
    summary: 'Even numbers pair up perfectly; arrays of rows and columns are a first step toward multiplication.',
    bigIdea: 'A number is **even** if it splits into two equal groups (or pairs) with none left over.',
    hook: '🧦 Socks come in pairs. If you have 7 socks, will one be lonely? And how are chairs set up in rows for a show?',
    lenses: [
      story('Partner Socks', 'Pair up the socks. With 8 socks, every sock has a partner: **even**. With 7, one sock is left alone: **odd**.'),
      hands('Build Arrays', 'In the array model, make 3 rows of 4. Count by rows: 4, 8, 12. This is how multiplication begins!', 0),
      pattern('Ones Digit Clue', 'Even numbers end in **0, 2, 4, 6, 8**. Odd numbers end in **1, 3, 5, 7, 9**. Even + even is even; odd + odd is also even!'),
      symbol('Doubles Are Even', 'Every even number is a double: $8 = 4 + 4$, $12 = 6 + 6$. An array with 3 rows of 4 is $4 + 4 + 4 = 12$.'),
    ],
    realWorld: ['Pairing up partners in class', 'Rows of seats in a theater', 'Egg cartons: 2 rows of 6'],
    explore: [W('array', { mode: 'array', rows: 3, cols: 4 })],
    gen: (r, L) => {
      // Answer by doing: build an array for a repeated addition.
      if (L > 1 && r.chance(L === 2 ? 0.3 : 0.5)) {
        const rows = r.int(2, 5);
        let cols = r.int(2, 5);
        if (cols === rows) cols = rows === 5 ? 4 : rows + 1;
        const sum = Array(rows).fill(cols).join(' + ');
        return widgetQ(`Build an array for $${sum}$. Make each row one ${cols}.`, { w: 'array', rows, cols }, {
          wrong: [[{ rows: cols, cols: rows }, 'array-rows-cols']],
          hint: 'Each number you add is one row. How many rows is that? How many go in each row?',
          explain: steps(`There are ${rows} numbers to add, so make ${rows} rows.`, `Each row has ${cols}.`, `That is **${rows} rows of ${cols}**, and $${sum} = ${rows * cols}$.`),
        });
      }
      if (L <= 2) {
        const n = r.int(L === 1 ? 2 : 11, L === 1 ? 12 : 49);
        const even = n % 2 === 0;
        const ans = even ? 'Even' : 'Odd';
        return mc(`Is **${n}** even or odd?`, ans, ['Even', 'Odd'].map((x) => (x === ans ? x : tag(x, 'even-odd'))), {
          keep: true,
          visual: L === 1 ? emo('🧦', n, 6) : undefined,
          hint: L === 1 ? 'Make pairs of socks. Is one left over?' : 'Look at the ones digit.',
          explain:
            L === 1
              ? steps(`Make pairs: ${Math.floor(n / 2)} pairs${even ? ', with none left over' : ' and 1 left over'}.`, even ? `Nothing is left over, so ${n} is **even**.` : `One is left over, so ${n} is **odd**.`)
              : steps(`The ones digit of ${n} is ${n % 10}.`, even ? `${n % 10} is even, so ${n} is **even**.` : `${n % 10} is odd, so ${n} is **odd**.`),
        });
      }
      const rows = r.int(2, 5);
      const cols = r.int(2, 5);
      return num(`An array has ${rows} rows with ${cols} in each row. How many in all?`, rows * cols, {
        visual: emo('🟣', rows * cols, cols),
        hint: 'Count one row. Then add that number once for each row.',
        explain: steps(`Each row has ${cols}.`, `Add ${rows} rows: $${Array(rows).fill(cols).join(' + ')} = ${rows * cols}$.`, `There are **${rows * cols}** in all.`),
      });
    },
  }),

  def({
    id: 'g2-placevalue',
    title: 'Hundreds, Tens & Ones',
    grade: 2,
    domain: 'number',
    std: ['2.NBT.A.1', '2.NBT.A.3', '2.NBT.A.4'],
    prereqs: ['g1-placevalue'],
    summary: 'Three-digit numbers are hundreds, tens and ones: 352 = 300 + 50 + 2.',
    bigIdea: '**10 tens make a hundred** just like 10 ones make a ten. The same pattern repeats at every place.',
    hook: '📦 A factory packs pencils: 10 pencils in a box, 10 boxes in a crate. A truck holds 3 crates, 5 boxes and 2 pencils. How many pencils?',
    lenses: [
      story('Crates, Boxes and Pencils', 'A crate holds 10 boxes × 10 pencils = **100** pencils. 3 crates = 300, 5 boxes = 50, plus 2 loose = **352**.'),
      hands('3D Base-Ten Builder', 'Build 352 with flats (hundreds), rods (tens) and cubes (ones). Click to add 10 rods… they snap into a flat!', 0),
      visual('Expanded Form', 'See the number stretch apart: $352 \\to 300 + 50 + 2$. Each digit stands for a different amount.'),
      symbol('Compare Big Numbers', 'Compare hundreds first, then tens, then ones: $352 > 325$ because 5 tens beat 2 tens. Write: $<$, $=$, $>$.'),
    ],
    realWorld: ['Reading house numbers', 'Counting pages in a long book', 'Prices up to \\$999'],
    explore: [W('baseten', { value: 352, max: 999 })],
    vocab: ['hundreds', 'expanded form', 'digit', 'compare'],
    gen: (r, L) => {
      // Answer by doing: build a three-digit number with base-ten blocks.
      if (L !== 2 && r.chance(L === 1 ? 0.45 : 0.4)) {
        const h2 = r.int(1, 9);
        const t2 = r.int(0, 9);
        const o2 = r.int(0, 9);
        const n2 = h2 * 100 + t2 * 10 + o2;
        return widgetQ(`Build **${n2}** with blocks.`, { w: 'blocks', value: n2, max: 999 }, {
          wrong: [[{ value: h2 * 100 + o2 * 10 + t2 }, 'place-value-swap'], [{ value: t2 * 100 + h2 * 10 + o2 }, 'place-value-swap'], [{ value: n2 + 100 }, 'count-twice'], [{ value: n2 - 10 }, 'count-skipped'], [{ value: h2 * 10 + t2 * 10 + o2 }, 'place-shift']],
          hint: 'A flat is a hundred, a rod is a ten and a cube is a one. How many of each does the number need?',
          explain: steps(`${n2} has ${h2} hundred${h2 > 1 ? 's' : ''}, ${t2} ten${t2 === 1 ? '' : 's'} and ${o2} one${o2 === 1 ? '' : 's'}.`, `Take ${h2} flat${h2 > 1 ? 's' : ''}, ${t2} rod${t2 === 1 ? '' : 's'} and ${o2} cube${o2 === 1 ? '' : 's'}.`, `$${h2 * 100} + ${t2 * 10} + ${o2} = ${n2}$, so the blocks show **${n2}**.`),
        });
      }
      const h = r.int(1, 9);
      let t = r.int(0, 9);
      let o = r.int(0, 9);
      if (L === 2) {
        // Keep the digits different so "the digit 3" points to one place only.
        while (t === h) t = (t + 1) % 10;
        while (o === h || o === t) o = (o + 1) % 10;
      }
      const n = h * 100 + t * 10 + o;
      if (L === 1)
        return mc('What number do the blocks show?', n, [tag(h * 100 + o * 10 + t, 'place-value-swap'), tag(t * 100 + h * 10 + o, 'place-value-swap'), tag(n + 100, 'count-twice'), tag(n + 10, 'count-twice'), tag(n - 10, 'count-skipped')].filter((x) => (x.v as number) > 0), {
          visual: blocks(h, t, o),
          hint: 'Count the big flats by hundreds, the rods by tens and the small cubes by ones.',
          explain: steps(`${h} flat${h > 1 ? 's are' : ' is'} ${h} hundred${h > 1 ? 's' : ''}: ${h * 100}.`, `${t} rod${t === 1 ? ' is' : 's are'} ${t * 10}. ${o} cube${o === 1 ? ' is' : 's are'} ${o}.`, `$${h * 100} + ${t * 10} + ${o} = ${n}$. The blocks show **${n}**.`),
        });
      if (L === 2) {
        const d = t === 0 ? 'h' : r.pick(['h', 't'] as const);
        const digit = d === 'h' ? h : t;
        const place = d === 'h' ? 'hundreds' : 'tens';
        const value = d === 'h' ? h * 100 : t * 10;
        return mc(`What is the value of the digit **${digit}** in ${n}?`, value, [tag(digit, 'digit-not-value'), ...tags('place-shift', ...(d === 'h' ? [h * 10, h * 1000] : [t * 100, t * 1000]))], {
          hint: `Find the ${digit} in ${n}. Is it in the hundreds, tens or ones place?`,
          explain: steps(`In ${n}, the ${digit} is in the ${place} place.`, `${digit} ${place} is ${value}. So the digit is worth **${value}**.`),
        });
      }
      return num(`$${h * 100} + ${t * 10} + ${o} = \\,?$`, n, {
        hint: 'Each part fills one place: hundreds, tens, then ones.',
        explain: steps(`${h * 100} is ${h} hundreds, ${t * 10} is ${t} tens and ${o} is ${o} ones.`, `Write the digits in place order: **${n}**.`),
      });
    },
  }),

  def({
    id: 'g2-skipcount',
    title: 'Skip Counting',
    grade: 2,
    domain: 'ops',
    std: ['2.NBT.A.2'],
    prereqs: ['g1-count120'],
    related: ['g3-mult'],
    summary: 'Count by 2s, 5s, 10s and 100s to count quickly.',
    bigIdea: 'Skip counting is **adding the same amount again and again**: the gateway to multiplication.',
    hook: '🖐️ How many fingers are in the room? Counting one by one takes forever. Let’s count by fives: 5, 10, 15, 20…',
    lenses: [
      story('Hands Up!', 'Each friend holds up one hand: 5 fingers. Count the hands by fives: **5, 10, 15, 20, 25**. Five friends means 25 fingers!'),
      hands('Frog Jumps', 'Make the frog skip by 5 on the number line. Then try 2s and 10s. Which lands on 30?', 0),
      pattern('Patterns in the Digits', 'Counting by 5: the ones digits go **5, 0, 5, 0**. Counting by 10: the ones digit is always **0**. By 2: **2, 4, 6, 8, 0**.'),
      symbol('Equal Jumps', '$5 + 5 + 5 + 5 = 20$ is four jumps of 5. Soon you will write it as $4 \\times 5 = 20$.'),
    ],
    realWorld: ['Counting nickels (5¢ each)', 'Counting pairs of shoes by 2s', 'Counting hundreds of pennies'],
    explore: [W('numberline', { mode: 'skip', min: 0, max: 50, k: 5 })],
    gen: (r, L) => {
      const k = r.pick(L === 1 ? [2, 10] : L === 2 ? [5, 10, 2] : [5, 100, 10]);
      const start = k === 100 ? r.int(1, 5) * 100 : r.int(1, 6) * k;
      const seq = [start, start + k, start + 2 * k];
      const last = start + 2 * k;
      const ans = last + k;
      const place = k === 10 ? [tag(last + 100, 'ten-vs-hundred')] : k === 100 ? [tag(last + 10, 'ten-vs-hundred')] : [tag(last + 2, 'skip-by-one')];
      return mc(`Skip count: ${seq.join(', ')}, __`, ans, [tag(last + 1, 'skip-by-one'), tag(last + 2 * k, 'skipped-a-number'), tag(last - k, 'before-after'), ...place], {
        hint: 'How much bigger is each number than the one before? Add that jump one more time.',
        explain: steps(`Each number is ${k} more than the one before.`, `$${last} + ${k} = ${ans}$.`, `The next number is **${ans}**.`),
      });
    },
  }),

  def({
    id: 'g2-addsub1000',
    title: 'Add & Subtract Within 1000',
    grade: 2,
    domain: 'ops',
    std: ['2.NBT.B.7', '2.NBT.B.8'],
    prereqs: ['g2-addsub100', 'g2-placevalue'],
    related: ['g4-addsub'],
    summary: 'Add and subtract three-digit numbers by place value, regrouping across tens and hundreds.',
    bigIdea: 'The same trade works everywhere: **10 of any place = 1 of the next place**.',
    hook: '🏟️ A stadium sold 458 tickets on Friday and 367 on Saturday. How many tickets in all? Let’s go place by place.',
    lenses: [
      hands('Big Block Trades', 'Add 458 + 367 with blocks. Ones: 15 → trade 10 ones for a rod. Tens: 12 → trade 10 rods for a flat!', 0),
      visual('Place-Value Columns', 'Line up hundreds, tens and ones in columns. Work right to left, carrying a 1 whenever a column reaches 10.'),
      story('Ticket Counting', 'The ticket office bundles tickets in 10s and 100s. When there are 10 loose bundles, they rubber-band them into a hundred-pack. That is regrouping!'),
      symbol('Mental Shortcuts', '$\\pm 10$ changes the tens digit: $458 + 10 = 468$. $\\pm 100$ changes the hundreds: $458 + 100 = 558$.'),
    ],
    realWorld: ['Counting tickets or votes', 'Adding distances on a road trip', 'Comparing book page counts'],
    explore: [W('baseten', { value: 458, max: 999 })],
    gen: (r, L) => {
      if (L === 1) {
        const a = r.int(120, 880);
        const k = r.pick([10, 100]);
        const sgn = r.chance(0.5) ? 1 : -1;
        const op = sgn > 0 ? '+' : '-';
        const ans = a + sgn * k;
        const place = k === 10 ? 'tens' : 'hundreds';
        return mc(`$${a} ${op} ${k} = \\,?$`, ans, [tag(a + sgn * (k === 10 ? 100 : 10), 'ten-vs-hundred'), tag(a + sgn, 'one-vs-ten'), tag(a - sgn * k, 'before-after')], {
          hint: `${sgn > 0 ? 'Adding' : 'Taking away'} ${k} changes the ${place} digit. Which way does it go?`,
          explain: steps(`${sgn > 0 ? 'Adding' : 'Taking away'} ${k} changes the ${place} by one, ${sgn > 0 ? 'up' : 'down'}.`, `$${a} ${op} ${k} = ${ans}$. The answer is **${ans}**.`),
        });
      }
      const a = r.int(150, 700);
      const b = r.int(110, 999 - a);
      return r.chance(0.5)
        ? num(`$${a} + ${b} = \\,?$`, a + b, { hint: 'Add the hundreds, then the tens, then the ones. Ten of one place make one of the next place.', explain: placeSum(a, b) })
        : num(`$${a + b} - ${b} = \\,?$`, a, { hint: `Count up from ${b} to ${a + b}, or regroup when a place is too small.`, explain: countUpSteps(b, a + b) });
    },
  }),

  def({
    id: 'g2-measure',
    title: 'Inches, Feet, Centimeters, Meters',
    grade: 2,
    domain: 'meas',
    std: ['2.MD.A.1', '2.MD.A.2', '2.MD.A.3', '2.MD.A.4'],
    prereqs: ['g1-length'],
    summary: 'Measure with rulers in standard units, estimate lengths, and compare.',
    bigIdea: 'Standard units let **everyone** get the same measurement. Smaller unit → bigger number.',
    hook: '🦖 The museum says the baby dinosaur was 2 meters long. Your foot says it was 9 feet… wait, who is right? Both!',
    lenses: [
      story('Same Length, Different Numbers', 'A pencil is about **7 inches** or **18 centimeters**. Centimeters are smaller, so more of them fit. The pencil didn’t change!'),
      hands('Use a Ruler', 'Line the object up with **0** on the ruler and read where it ends.', 0),
      visual('Benchmarks', 'Your finger is about **1 cm** wide. A paper clip is about **1 inch**. A big step is about **1 meter**. Use them to estimate!'),
      symbol('Unit Facts', '$12$ inches $= 1$ foot · $3$ feet $= 1$ yard · $100$ centimeters $= 1$ meter.'),
    ],
    realWorld: ['Measuring how tall you are growing', 'Checking if a couch fits through a door', 'Cutting ribbon for a gift'],
    explore: [W('ruler', { mode: 'measure', unit: 'cm' }), W('ruler', { mode: 'compare' }, '📏 Compare')],
    gen: (r, L) => {
      if (L === 1) {
        const len = r.int(3, 10);
        return mc('How long is the bar?', `${len} cm`, tags('ruler-count-marks', `${len + 1} cm`, `${len - 1} cm`, `${len + 2} cm`), {
          visual: rulerSvg(len, 12, 'cm'),
          hint: 'The bar starts at 0. Read the number where it ends.',
          explain: steps(`The bar starts at 0 and ends at ${len}.`, `So it is **${len} cm** long.`),
        });
      }
      const q = r.pick([
        { q: 'About how long is a pencil?', ans: '18 cm', wrong: tags('unit-size', '18 m', '2 cm', '180 m'), hint: 'A centimeter is about as wide as your finger. A meter is one big step.', explain: steps('A pencil is a bit shorter than a 30 cm ruler.', 'So a pencil is about **18 cm** long.') },
        { q: 'About how tall is a door?', ans: '2 meters', wrong: tags('unit-size', '2 cm', '20 meters', '2 inches'), hint: 'A meter is about one big step. How tall is a door next to a grown-up?', explain: steps('A door is a little taller than a grown-up.', 'That is about **2 meters**.') },
        { q: 'Which unit is best for measuring a soccer field?', ans: 'meters', wrong: tags('unit-size', 'centimeters', 'inches', 'millimeters'), hint: 'A soccer field is very long. Pick the biggest unit.', explain: steps('A field is about 100 big steps long.', 'Small units would need huge numbers, so use **meters**.') },
        { q: 'How many inches are in 1 foot?', ans: 12, wrong: tags('unit-facts', 10, 100, 3), hint: 'Picture a 1-foot ruler. What number is at the end?', explain: steps('A 1-foot ruler is marked from 0 to 12 inches.', 'So there are **12** inches in 1 foot.') },
        { q: 'How many centimeters are in 1 meter?', ans: 100, wrong: tags('unit-facts', 10, 12, 1000), hint: 'Centi means one hundredth.', explain: steps('A meter stick is marked from 0 to 100 centimeters.', 'So there are **100** centimeters in 1 meter.') },
      ]);
      if (L === 3 && r.chance(0.5)) {
        const a = r.int(20, 60);
        const b = r.int(5, a - 5);
        return num(`A ribbon is ${a} cm long. Mia cuts off ${b} cm. How long is it now?`, a - b, {
          unit: 'cm',
          hint: 'Cutting some off makes the ribbon shorter. Take away.',
          explain: steps(`The ribbon is ${a} cm. ${b} cm is cut off.`, `$${a} - ${b} = ${a - b}$.`, `It is **${a - b} cm** long now.`),
        });
      }
      return mc(q.q, q.ans, q.wrong, { hint: q.hint, explain: q.explain });
    },
  }),

  def({
    id: 'g2-numberline',
    title: 'The Number Line',
    grade: 2,
    domain: 'number',
    std: ['2.MD.B.5', '2.MD.B.6'],
    prereqs: ['g2-measure', 'g2-addsub100'],
    related: ['g3-fracline', 'g6-integers'],
    summary: 'Numbers are points on a line, equally spaced like a ruler. Sums and differences become jumps.',
    bigIdea: 'A number line is a **ruler for numbers**: each number has a place, and distance shows difference.',
    hook: '🗺️ A treasure map has a straight path with stones every 10 steps. The treasure is at stone 70. You’re at 35. How far must you walk?',
    lenses: [
      story('The Treasure Path', 'Walk from 35 to 40 (5 steps), then 40 to 70 (30 steps). Total: **35 steps**. The number line turned a subtraction into a walk!'),
      hands('Place and Jump', 'Drag the dot to any number. Then jump forward and back. The spaces are always equal, like a ruler.', 0),
      visual('Distance = Difference', 'The distance between 35 and 70 is $70 - 35 = 35$. On the line, it is the length of the gap.'),
      symbol('Equations as Jumps', '$35 + \\square = 70$ means: how long is the jump from 35 to 70? Answer: 35.'),
    ],
    realWorld: ['Rulers and measuring tapes', 'Thermometers', 'Timelines in history class'],
    explore: [W('numberline', { mode: 'hop', min: 0, max: 100, a: 35, step: 5 })],
    gen: (r, L) => {
      const lo = r.int(0, 5) * 10;
      const v = lo + r.int(1, 19) * (L === 1 ? 5 : 1);
      const tens = Math.floor(v / 10) * 10;
      if (L <= 2)
        return place(`Put **${v}** on the number line.`, v, lo, lo + 100, {
          step: L === 1 ? 5 : 1,
          labelEvery: L === 1 ? 2 : 10,
          tol: L === 1 ? 2.5 : 2,
          hint: L === 1 ? 'The labels count by tens. Each small tick is 5 more.' : `Find ${tens} first. Then count the small steps.`,
          explain:
            v === tens
              ? steps(`${v} is a ten, so it has a label on the line.`, `Put the marker right on ${v}.`)
              : L === 1
                ? steps(`${v} is halfway between ${tens} and ${tens + 10}.`, `Put the marker on the tick in the middle.`)
                : steps(`${v} is ${tens} and ${v - tens} more.`, `Find ${tens}, then count ${v - tens} small steps to the right.`),
        });
      const a = r.int(10, 50);
      const b = a + r.int(12, 45);
      return num(`How far is it from **${a}** to **${b}** on the number line?`, b - a, { hint: `Count up from ${a} to ${b}. Jump to the next ten first.`, explain: countUpSteps(a, b) });
    },
  }),

  def({
    id: 'g2-money',
    title: 'Coins & Dollars',
    grade: 2,
    domain: 'meas',
    std: ['2.MD.C.8'],
    prereqs: ['g2-skipcount'],
    related: ['g4-decimals'],
    summary: 'Count pennies, nickels, dimes, quarters and dollars, and solve money problems.',
    bigIdea: 'Coins are a **place-value system** in your pocket: count the biggest coins first.',
    hook: '🍋 You’re running a lemonade stand! A cup costs 35¢ and someone pays with a quarter and two nickels. Is that enough?',
    lenses: [
      story('Lemonade Stand', 'A quarter is 25¢. Two nickels are 5¢ + 5¢ = 10¢. Count on from the biggest: 25… 30… **35¢**. Exactly enough!'),
      hands('Coin Shop', 'Drag coins onto the tray to make exactly the price. Can you find two different ways?', 0),
      visual('Skip Count by Coin', 'Dimes → count by 10s. Nickels → by 5s. Pennies → by 1s. Start with the biggest value!'),
      symbol('Coin Values', 'penny $= 1$¢ · nickel $= 5$¢ · dime $= 10$¢ · quarter $= 25$¢ · dollar $= 100$¢ $= \\$1$'),
    ],
    realWorld: ['Buying a snack', 'Saving in a piggy bank', 'Getting change at a store'],
    explore: [W('money', { mode: 'make', target: 35 })],
    gen: (r, L) => {
      // Answer by doing: make an amount with coins.
      if (r.chance(L === 3 ? 0.35 : 0.45)) {
        const offer = L === 1 ? [1, 5, 10] : [1, 5, 10, 25];
        const amt = L === 1 ? r.int(11, 49) : r.int(26, 99);
        const greedy = fewestCoins(amt, offer)!;
        const small = greedy[greedy.length - 1];
        const run2 = greedy.map((_, i) => greedy.slice(0, i + 1).reduce((a, b) => a + b, 0));
        return widgetQ(`Make **${amt}¢** with coins.`, { w: 'coins', cents: amt, coins: offer }, {
          wrong: [[{ cents: amt - small }, 'count-skipped'], [{ cents: amt + small }, 'count-twice'], [{ cents: amt - 10 }, 'count-skipped']],
          hint: 'Start with the coin worth the most that still fits. Count on as you add each coin.',
          explain: steps(`Take the biggest coins first and count on: ${run2.map((c) => c + '¢').join(', ')}.`, `So ${coinList(greedy)} make ${amt}¢.`, `Any coins that add up to **${amt}¢** are right.`),
        });
      }
      const pool = L === 1 ? [1, 5, 10] : L === 2 ? [1, 5, 10, 25] : [5, 10, 25, 25, 100];
      const cs = Array.from({ length: r.int(3, L === 3 ? 6 : 5) }, () => r.pick(pool)).sort((a, b) => b - a);
      const tot = cs.reduce((a, b) => a + b, 0);
      const fmtc = (c: number) => (c >= 100 ? `\\$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}` : `${c}¢`);
      if (L === 3 && r.chance(0.4)) {
        const price = r.int(2, 9) * 5 + 25;
        const change = 100 - price;
        const ten = Math.ceil(price / 10) * 10;
        return mc(`You pay **\\$1** for a toy that costs ${price}¢. How much change do you get?`, `${change}¢`, [tag(`${change + 10}¢`, 'count-up-slip'), tag(`${price}¢`, 'change-is-price'), tag(`${change - 5}¢`, 'count-up-slip')], {
          hint: `Count up from ${price}¢ to 100¢.`,
          explain: steps(
            ten > price ? `Count up from ${price}¢ to ${ten}¢: that is ${ten - price}¢.` : null,
            `From ${ten}¢ to 100¢ is ${100 - ten}¢.`,
            ten > price ? `$${ten - price} + ${100 - ten} = ${change}$. The change is **${change}¢**.` : `The change is **${change}¢**.`,
          ),
        });
      }
      const running = cs.map((_, i) => cs.slice(0, i + 1).reduce((a, b) => a + b, 0));
      const nickels = cs.filter((c) => c === 5).length;
      const dimes = cs.filter((c) => c === 10).length;
      const wrong = [tag(fmtc(cs.length), 'coins-as-ones'), tag(fmtc(tot + cs[cs.length - 1]), 'count-twice'), tag(fmtc(tot - cs[0]), 'count-skipped')];
      if (nickels !== dimes) wrong.push(tag(fmtc(tot + 5 * (nickels - dimes)), 'coin-size-value'));
      return mc('How much money is this?', fmtc(tot), wrong, {
        visual: coins(cs),
        hint: 'Start with the coin worth the most. Count on by each coin’s value.',
        explain: steps(`Start with the biggest coin and count on: ${running.map(fmtc).join(', ')}.`, `The money adds up to **${fmtc(tot)}**.`),
      });
    },
  }),

  def({
    id: 'g2-time',
    title: 'Time to Five Minutes',
    grade: 2,
    domain: 'meas',
    std: ['2.MD.C.7'],
    prereqs: ['g1-time', 'g2-skipcount'],
    summary: 'Read analog clocks to the nearest five minutes, using a.m. and p.m.',
    bigIdea: 'Each number on a clock is **5 minutes** for the minute hand: skip count by 5s around the face.',
    hook: '🦕 The dinosaur movie starts when the long hand points at 4 and the short hand is just past 2. What time is that?',
    lenses: [
      hands('Spin to the Minute', 'Drag the minute hand to each number and count by 5s: 5, 10, 15, 20…', 0),
      pattern('Skip Count Around', '1 → 5 min, 2 → 10, 3 → 15 (quarter past), 6 → 30 (half past), 9 → 45 (quarter to).'),
      story('Morning or Night?', '**a.m.** is from midnight to noon: breakfast time. **p.m.** is from noon to midnight: afternoon and evening. 7:00 a.m. is wake-up; 7:00 p.m. might be dinner.'),
      symbol('Writing Time', 'Short hand past 2, long hand on 4 → $2{:}20$.'),
    ],
    realWorld: ['Catching the school bus at 7:45', 'Timing cookies in the oven', 'Planning a playdate at 3:15 p.m.'],
    explore: [W('clock', { mode: 'read', h: 2, m: 20 })],
    gen: (r, L) => {
      // Answer by doing: set the hands to the nearest five minutes.
      if (r.chance(L === 3 ? 0.35 : 0.45)) {
        const h2 = r.int(1, 12);
        const m2 = r.int(1, 11) * 5;
        const t2 = `${h2}:${String(m2).padStart(2, '0')}`;
        return widgetQ(`Set the clock to **${t2}**.`, { w: 'clock', h: h2, m: m2, step: 5 }, {
          wrong: [[{ h: m2 / 5, m: (h2 * 5) % 60 }, 'clock-hands-swap'], [{ m: (m2 + 5) % 60 }, 'clock-count-fives'], [{ m: (m2 + 55) % 60 }, 'clock-count-fives'], [{ h: (h2 % 12) + 1 }, 'clock-hour-past'], [{ h: h2 === 1 ? 12 : h2 - 1 }, 'clock-hour-past']],
          hint: 'Move the long hand first: count by fives to the minutes. Then check where the short hand is.',
          explain: steps(`${m2} minutes: count by fives (${Array.from({ length: m2 / 5 }, (_, i) => (i + 1) * 5).join(', ')}), so the long hand points to ${m2 / 5}.`, `The short hand is just past ${h2}, on its way to ${(h2 % 12) + 1}.`, `That shows **${t2}**.`),
        });
      }
      const hh = r.int(1, 12);
      const mm = r.int(0, 11) * 5;
      const lab = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
      if (L === 3 && r.chance(0.5)) {
        const [q, ans, why] = r.pick([
          ['You eat breakfast at 7:30…', 'a.m.', 'Breakfast is in the morning.'],
          ['You watch the sunset at 7:30…', 'p.m.', 'The sun sets in the evening.'],
          ['School starts at 8:15…', 'a.m.', 'School starts in the morning.'],
        ] as const);
        return mc(q, ans, ['a.m.', 'p.m.'].map((x) => (x === ans ? x : tag(x, 'am-pm'))), {
          keep: true,
          hint: 'Is it in the morning, or in the afternoon and evening?',
          explain: steps(why, ans === 'a.m.' ? 'Morning times, before noon, are **a.m.**' : 'Times after noon, in the afternoon and evening, are **p.m.**'),
        });
      }
      const ans = lab(hh, mm);
      const swapped = lab(mm === 0 ? 12 : mm / 5, (hh * 5) % 60);
      return mc('What time is it?', ans, [...tags('clock-count-fives', lab(hh, (mm + 5) % 60), lab(hh, (mm + 55) % 60)), tag(lab((hh % 12) + 1, mm), 'clock-hour-past'), tag(swapped, 'clock-hands-swap')], {
        visual: clockSvg(hh, mm, 150),
        hint: 'The short hand shows the hour. For the long hand, count by fives.',
        explain: steps(
          mm === 0 ? `The short hand points to ${hh}, so the hour is ${hh}.` : `The short hand has just passed ${hh}, so the hour is ${hh}.`,
          mm === 0 ? 'The long hand points to 12. That is 0 minutes.' : `The long hand points to ${mm / 5}. Count by fives: ${Array.from({ length: mm / 5 }, (_, i) => (i + 1) * 5).join(', ')}. That is ${mm} minutes.`,
          `So the time is **${ans}**.`,
        ),
      });
    },
  }),

  def({
    id: 'g2-graphs',
    title: 'Bar Graphs & Line Plots',
    grade: 2,
    domain: 'data',
    std: ['2.MD.D.9', '2.MD.D.10'],
    prereqs: ['g1-data'],
    summary: 'Draw and read bar graphs (single-unit scale) and line plots of measurements.',
    bigIdea: 'The **height** of a bar shows how many. Read across to the scale.',
    hook: '🌱 Your class planted seeds and measured the sprouts. How can we show all the heights in one picture?',
    lenses: [
      hands('Build a Bar Graph', 'In the data lab, drag bars up and down. Read the value at the top of each bar.', 0),
      visual('Line Plots', 'A line plot puts an **X** above a number line for each measurement. Tall stacks show common values.'),
      story('The Sprout Show', 'Sprouts of 3, 4, 4, 5, 4 cm. On a line plot, 4 cm gets three X’s: it is the most common height!'),
      symbol('Comparing Bars', 'How many more? **Subtract** the bar heights: $9 - 5 = 4$.'),
    ],
    realWorld: ['Weather charts', 'Class surveys', 'Tracking plant growth'],
    explore: [W('stats', { mode: 'bar' })],
    gen: (r, L) => {
      const labs = r.pick([
        ['Cats', 'Dogs', 'Fish', 'Birds'],
        ['Red', 'Blue', 'Green', 'Pink'],
        ['Mon', 'Tue', 'Wed', 'Thu'],
      ]);
      const data = labs.map((l) => [l, r.int(1, 10)] as [string, number]);
      const vis = barChart(data, { max: 10 });
      const i = r.int(0, 3);
      const [li, vi] = data[i];
      if (L === 1)
        return mc(`How many for **${li}**?`, vi, tags('bar-reading', vi - 1, vi + 1, vi - 2, vi + 2).filter((x) => (x.v as number) >= 0), {
          visual: vis,
          hint: 'Put your finger on the top of the bar. Slide it across to the numbers.',
          explain: steps(`The ${li} bar stops at ${vi}.`, `So there are **${vi}** for ${li}.`),
        });
      const j = (i + 1 + r.int(0, 2)) % 4;
      const [hi, lo] = vi >= data[j][1] ? [data[i], data[j]] : [data[j], data[i]];
      if (L === 2)
        return num(`How many more for ${hi[0]} than ${lo[0]}?`, hi[1] - lo[1], {
          visual: vis,
          hint: 'Read both bars. Then subtract the smaller number from the bigger one.',
          explain: steps(`${hi[0]} has ${hi[1]}. ${lo[0]} has ${lo[1]}.`, `$${hi[1]} - ${lo[1]} = ${hi[1] - lo[1]}$.`, `${hi[0]} has **${hi[1] - lo[1]}** more.`),
        });
      const tot = data.reduce((a, d) => a + d[1], 0);
      return num('What is the total of all four bars?', tot, {
        visual: vis,
        hint: 'Read each bar. Then add the four numbers.',
        explain: steps(`The bars show ${data.map((d) => d[1]).join(', ')}.`, `$${data.map((d) => d[1]).join(' + ')} = ${tot}$.`, `The total is **${tot}**.`),
      });
    },
  }),

  def({
    id: 'g2-shapes',
    title: 'Polygons & Partitions',
    grade: 2,
    domain: 'geo',
    std: ['2.G.A.1', '2.G.A.2'],
    prereqs: ['g1-shapes'],
    related: ['g3-area'],
    summary: 'Recognize triangles, quadrilaterals, pentagons, hexagons and cubes; split rectangles into rows and columns of squares.',
    bigIdea: 'Polygons are named by their number of **angles/sides**. A rectangle split into equal squares is the start of **area**.',
    hook: '🍫 A chocolate bar is a rectangle split into little squares. How many squares are there? Count smart with rows and columns!',
    lenses: [
      story('The Chocolate Bar', '3 rows of 5 squares. Count by rows: 5, 10, **15** squares. Breaking a rectangle into equal squares lets us count its size.'),
      hands('Shape Studio', 'Count corners and sides of polygons. Change the number of sides and watch the name change.', 0),
      visual('Grid a Rectangle', 'Draw lines across and down: rows × columns of equal squares fill the rectangle with no gaps.', 1),
      symbol('Polygon Names', 'tri-angle (3) · quadri-lateral (4) · penta-gon (5) · hexa-gon (6) · octa-gon (8). The prefix counts the sides!'),
    ],
    realWorld: ['Tiles on a floor', 'Windows split into panes', 'Ice cube trays'],
    explore: [W('shapes', { mode: 'polygon', n: 5 }), W('array', { mode: 'area', rows: 3, cols: 5 }, '▦ Rows & Columns')],
    gen: (r, L) => {
      if (L === 3) {
        const rows = r.int(2, 5);
        const cols = r.int(2, 6);
        return num(`A rectangle is split into ${rows} rows and ${cols} columns of equal squares. How many squares?`, rows * cols, {
          visual: emo('🟦', rows * cols, cols),
          hint: 'Count the squares in one row. Then add one row at a time.',
          explain: steps(`Each row has ${cols} squares.`, `${rows} rows: $${Array(rows).fill(cols).join(' + ')} = ${rows * cols}$.`, `There are **${rows * cols}** squares.`),
        });
      }
      const opts: [string, number, string, string][] = [
        ['triangle', 3, 'triangle', 'Tri'],
        ['quadrilateral', 4, 'square', 'Quad'],
        ['pentagon', 5, 'pentagon', 'Penta'],
        ['hexagon', 6, 'hexagon', 'Hexa'],
        ['octagon', 8, 'octagon', 'Octa'],
      ];
      const [name, n, pic, prefix] = r.pick(opts);
      if (L === 1)
        return mc(`What is this shape called?`, name, tags('shape-names', ...opts.filter((o) => o[0] !== name).map((o) => o[0])), {
          visual: shapeSvg(pic, '#60a5fa', 110),
          hint: 'Count the sides. The number of sides tells the name.',
          explain: steps(`Count the sides: ${run(1, n)}.`, `A shape with ${n} sides is a **${name}**.`),
        });
      return mc(`How many sides does a **${name}** have?`, n, tags('side-count', n + 1, n - 1, n + 2, n - 2), {
        hint: `Picture a ${name} and count its sides. The start of the word is a clue.`,
        explain: steps(`“${prefix}” means ${n}.`, `A ${name} has **${n}** sides.`),
      });
    },
  }),

  def({
    id: 'g2-fractions',
    title: 'Halves, Thirds & Fourths',
    grade: 2,
    domain: 'frac',
    std: ['2.G.A.3'],
    prereqs: ['g1-halves'],
    related: ['g3-unitfrac'],
    summary: 'Split shapes into 2, 3 or 4 equal shares; equal shares of the same whole can look different.',
    bigIdea: 'Shares are fair if they are equal in **size**, even if they look different in **shape**.',
    hook: '🥪 Three friends share a sandwich. You can cut it into strips or into triangles. Are both ways fair?',
    lenses: [
      story('Three Ways to Share', 'Cut a square sandwich into 3 equal strips: each is **one third**. Three thirds make the whole sandwich again.'),
      hands('Fraction Lab', 'Choose 2, 3 or 4 parts for a bar and for a circle. Each part is one half, third or fourth.', 0),
      visual('Same Size, Different Shape', 'A square cut corner-to-corner gives 2 triangles; cut down the middle gives 2 rectangles. Both are **halves**: each covers half the square.'),
      symbol('Words for Shares', '2 shares: **halves** · 3 shares: **thirds** · 4 shares: **fourths**. The whole is 2 halves, 3 thirds or 4 fourths.'),
    ],
    realWorld: ['Sharing a pizza among three', 'Folding paper into fourths', 'Cutting a cake fairly'],
    explore: [W('fraction', { mode: 'bar', n: 1, d: 3 })],
    gen: (r, L) => {
      // Answer by doing: shade a fraction of a bar or circle.
      if (r.chance(0.45)) {
        const d2 = r.pick([2, 3, 4]);
        const n2 = L === 1 ? 1 : r.int(1, d2 - 1);
        const WORDS = ['', 'one', 'two', 'three'];
        const UNIT = ['', '', 'half', 'third', 'fourth'];
        const PL = ['', '', 'halves', 'thirds', 'fourths'];
        const name = `${WORDS[n2]} ${n2 === 1 ? UNIT[d2] : PL[d2]}`;
        const shape = r.pick(['bar', 'circle'] as const);
        return widgetQ(`Shade **${name}** of the ${shape}.`, { w: 'shade', shape, parts: d2, n: n2, d: d2 }, {
          wrong: [[{ n: d2 - n2 }, 'other-part'], [{ n: d2 }, 'whole-count']],
          hint: `${PL[d2][0].toUpperCase() + PL[d2].slice(1)} cut a whole into ${d2} equal parts. How many of those parts does the question ask for?`,
          explain: steps(`The ${shape} has ${d2} equal parts, so each part is one ${UNIT[d2]}.`, `${name[0].toUpperCase() + name.slice(1)} means ${n2} of those ${d2} parts.`, `So shade **${n2}** part${n2 > 1 ? 's' : ''}.`),
        });
      }
      const d = r.pick([2, 3, 4]);
      const name = ['', '', 'half', 'third', 'fourth'][d];
      const plural = ['', '', 'halves', 'thirds', 'fourths'][d];
      if (L === 1)
        return mc('Each piece is one…', name, tags('fraction-names', ...['half', 'third', 'fourth'].filter((x) => x !== name)), {
          visual: fracBar(1, d),
          hint: 'Count the equal pieces in the bar.',
          explain: steps(`The bar has ${d} equal pieces.`, `${d} equal pieces are ${plural}. So each piece is one **${name}**.`),
        });
      if (L === 2)
        return mc(`How many ${plural} make one whole?`, d, tags('whole-count', ...[2, 3, 4, 6].filter((x) => x !== d)), {
          visual: fracPie(d, d, '#fb923c', 100),
          hint: 'Count all the equal pieces in the whole circle.',
          explain: steps(`The whole circle has ${d} equal pieces.`, `So **${d}** ${plural} make one whole.`),
        });
      return mc('Which is the **biggest** piece of the same pizza?', 'one half', tags('bigger-denominator', 'one third', 'one fourth'), {
        visual: `<div class="pv-row">${fracPie(1, 2, '#fb923c', 80)}${fracPie(1, 3, '#fb923c', 80)}${fracPie(1, 4, '#fb923c', 80)}</div>`,
        hint: 'Which pizza is cut into the fewest pieces?',
        explain: steps('The pizzas are cut into 2, 3 and 4 equal pieces.', 'Fewer pieces means bigger pieces. So **one half** is the biggest.'),
      });
    },
  }),
];

export default concepts;
