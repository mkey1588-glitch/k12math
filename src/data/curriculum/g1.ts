/** Grade 1 — Pebble Path. Stage 1 (Explorer). */
import { def, W, story, hands, visual, symbol, pattern, model } from '../builder';
import { mc, num, place, emo, emoGroups, tenFrame, shapeSvg, clockSvg, fracPie, blocks, tally, rulerSvg, others, tag, tags, countSlips, steps, run, widgetQ, orderQ } from '../../challenges/problem';
import type { Concept } from '../types';

const E = ['🍎', '🐟', '⭐', '🧁', '🐞', '🌸', '🍪', '🎈'];

/** A right triangle (half of a square), for the shape-composition questions. */
const RIGHT_TRIANGLE = '<svg class="pv-svg" viewBox="0 0 64 64" width="64" height="64"><polygon points="6,58 58,58 6,6" fill="#f472b6" fill-opacity=".35" stroke="#f472b6" stroke-width="3" stroke-linejoin="round"/></svg>';

/** "3 + 4" style count-on steps from the bigger number. */
function countOn(a: number, b: number): string {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  return `Start at ${big}. Count on ${small}: ${run(big + 1, big + small)}.`;
}

const concepts: Concept[] = [
  def({
    id: 'g1-addsub20',
    title: 'Add & Subtract Within 20',
    grade: 1,
    domain: 'ops',
    std: ['1.OA.C.5', '1.OA.C.6'],
    prereqs: ['k-fluency5', 'k-decompose'],
    related: ['g1-equal'],
    summary: 'Use counting on, making ten and doubles to add and subtract up to 20.',
    bigIdea: '**Make a ten** first: $8 + 5$ is easier as $8 + 2 + 3 = 10 + 3 = 13$.',
    hook: '🚌 The school bus has 8 kids on it. At the next stop, 5 more climb aboard. How many kids are on the bus? Let’s find a clever, fast way!',
    lenses: [
      story('The Clever Bus Driver', 'The driver fills the first row of 10 seats: 8 kids are there, so 2 of the new kids sit there to make **10**. The other 3 go to the next row. Ten and three is **13**!'),
      hands('Make Ten on the Frames', 'Fill a ten-frame with 8 dots, then add 5 more. Watch how 2 dots finish the first frame. The rest spill into the second.', 0),
      visual('Hop to Ten, Then Beyond', 'On the number line, from 8 take a **hop of 2** to land on 10, then a **hop of 3** to 13. Two short hops beat five tiny ones!', 1),
      pattern('Doubles and Near-Doubles', 'If you know $6 + 6 = 12$, then $6 + 7$ is just one more: **13**. Doubles are stepping stones to their neighbors.'),
      symbol('Fact Families', 'The numbers 8, 5 and 13 make a family:\n\n$8 + 5 = 13 \\quad 5 + 8 = 13 \\quad 13 - 5 = 8 \\quad 13 - 8 = 5$'),
    ],
    realWorld: ['Counting how many cookies are on two plates', 'Keeping score in a board game', 'Figuring out how many more stickers you need'],
    explore: [W('count', { mode: 'teens', n: 13 }, '🔟 Make Ten'), W('numberline', { mode: 'add', min: 0, max: 20, a: 8, b: 5 })],
    vocab: ['sum', 'difference', 'make ten', 'doubles', 'fact family'],
    gen: (r, L) => {
      if (r.chance(0.5)) {
        const a = r.int(L === 1 ? 3 : 6, 9);
        const b = r.int(L === 1 ? 2 : 4, 9);
        const s = a + b;
        const v = s > 10 && L < 3 ? tenFrame(s) : undefined;
        const fill = 10 - a;
        return mc(`$${a} + ${b} = \\,?$`, s, [...tags('off-by-one', s - 1, s + 1, s - 2, s + 2), tag(Math.abs(a - b), 'wrong-operation')], {
          visual: v,
          hint: s > 10 ? `Make ten first: ${a} needs ${fill} more to make 10.` : `Start at the bigger number. Count on the smaller one.`,
          explain:
            s > 10
              ? steps(`Break ${b} into ${fill} and ${s - 10}.`, `$${a} + ${fill} = 10$.`, `$10 + ${s - 10} = ${s}$. So the answer is **${s}**.`)
              : steps(countOn(a, b), `$${a} + ${b} = ${s}$. So the answer is **${s}**.`),
        });
      }
      const s = r.int(11, L === 1 ? 14 : 19);
      const b = r.int(2, 9);
      const d = s - b;
      const ones = s - 10;
      const cross = b > ones;
      const how = cross
        ? steps(`First take away ${ones} to get to 10: $${s} - ${ones} = 10$.`, `Then take away ${b - ones} more: $10 - ${b - ones} = ${d}$.`, `So $${s} - ${b} = ${d}$. The answer is **${d}**.`)
        : steps(`${s} is 10 and ${ones}.`, `Take ${b} from the ${ones}: that leaves ${ones - b}.`, `10 and ${ones - b} make ${d}. The answer is **${d}**.`);
      if (L === 3)
        return num(`$${s} - ${b} = \\,?$`, d, {
          hint: `Think addition: ${b} + what makes ${s}?`,
          explain: cross ? steps(`Count up from ${b} to 10: that is ${10 - b}.`, `Then from 10 to ${s}: that is ${ones}.`, `$${10 - b} + ${ones} = ${d}$. So $${s} - ${b} = ${d}$, and the answer is **${d}**.`) : how,
        });
      return mc(`$${s} - ${b} = \\,?$`, d, [...tags('off-by-one', d - 1, d + 1, d - 2, d + 2), tag(s + b, 'wrong-operation')], {
        hint: cross ? `Take away ${ones} first to get to 10.` : `${s} is 10 and ${ones}. Take ${b} from the ${ones}.`,
        explain: how,
      });
    },
  }),

  def({
    id: 'g1-wordprob',
    title: 'Story Problems',
    grade: 1,
    domain: 'ops',
    std: ['1.OA.A.1', '1.OA.A.2'],
    prereqs: ['g1-addsub20'],
    summary: 'Turn a story into a number sentence: add to, take from, put together, compare.',
    bigIdea: 'Every story problem is a **picture of action**: joining, separating or comparing. Find the action, find the operation.',
    hook: '📚 Leo read 6 books. Ava read 9 books. Who read more, and how many more? Stories hide math puzzles inside them!',
    lenses: [
      story('Act It Out', 'Pretend you are Leo with 6 books and Ava with 9. Line the books up side by side. Ava has **3 extra** books with no partner. So Ava read 3 more.'),
      visual('Bar Model', 'Draw a long bar for Ava (9) and a shorter bar for Leo (6). The **gap** at the end of Leo’s bar is the difference: 3. Bar models work for every kind of story.'),
      symbol('Write the Sentence', 'Comparing means finding the difference: $9 - 6 = 3$. Or think: $6 + \\square = 9$. Both say the same thing!'),
      model('Choose the Action', '- **Add to**: some more arrive → $+$\n- **Take from**: some leave → $-$\n- **Put together**: two groups → $+$\n- **Compare**: how many more → difference'),
    ],
    realWorld: ['How many more points to win a game', 'Sharing snacks at a picnic', 'Counting birds that land and fly away'],
    explore: [W('count', { mode: 'compare', a: 9, b: 6 }), W('count', { mode: 'join', a: 6, b: 3 }, '🤝 Join')],
    gen: (r, L) => {
      const n = r.pick(['Leo', 'Ava', 'Sam', 'Mia', 'Kai', 'Zoe']);
      const m = r.pick(['Ben', 'Lily', 'Omar', 'Rosa', 'Jin', 'Nia']);
      const kind = r.int(0, L === 1 ? 1 : 3);
      const a = r.int(3, 12);
      const b = r.int(2, 8);
      if (kind === 0)
        return num(`${n} has ${a} marbles. ${m} gives ${n} ${b} more. How many marbles does ${n} have now?`, a + b, {
          hint: 'The marbles join together. Should you add or take away?',
          explain: steps(`${n} starts with ${a}. ${m} gives ${b} more.`, `More are added, so add: $${a} + ${b} = ${a + b}$.`, `${n} has **${a + b}** marbles now.`),
        });
      if (kind === 1)
        return num(`There are ${a + b} ducks in a pond. ${b} swim away. How many are left?`, a, {
          hint: 'Some ducks leave. Should you add or take away?',
          explain: steps(`There were ${a + b} ducks. ${b} swam away.`, `Take away: $${a + b} - ${b} = ${a}$.`, `**${a}** ducks are left.`),
        });
      if (kind === 2)
        return num(`${n} has ${a} stickers. ${m} has ${a + b} stickers. How many **more** stickers does ${m} have?`, b, {
          hint: 'Line them up. How many have no partner?',
          explain: steps(`${m} has ${a + b}. ${n} has ${a}.`, `Find the difference: $${a + b} - ${a} = ${b}$.`, `${m} has **${b}** more stickers.`),
        });
      return num(`${n} had some shells. Then ${n} found ${b} more. Now ${n} has ${a + b}. How many shells did ${n} have at first?`, a, {
        hint: `Think: what plus ${b} makes ${a + b}?`,
        explain: steps(`Some shells plus ${b} more make ${a + b}.`, `Take the ${b} new shells away: $${a + b} - ${b} = ${a}$.`, `${n} had **${a}** shells at first.`),
      });
    },
  }),

  def({
    id: 'g1-properties',
    title: 'Order & Grouping Tricks',
    grade: 1,
    domain: 'ops',
    std: ['1.OA.B.3'],
    prereqs: ['g1-addsub20'],
    related: ['g3-multprops'],
    summary: 'You can add numbers in any order or grouping and get the same sum.',
    bigIdea: 'Addition is flexible: $a + b = b + a$, so pick the **easiest order**.',
    hook: '🧺 You are adding 2 + 9 + 8 apples from three baskets. Is there a sneaky order that makes it super easy?',
    lenses: [
      story('Basket Shuffle', 'Swap the baskets around: put 2 and 8 together first. They make **10**! Then 10 + 9 = **19**. The apples did not change, only the order did.'),
      hands('Turn It Around', 'In the join playground, make 3 + 5, then make 5 + 3. Same total! Order does not matter when we add.', 0),
      pattern('Look for Tens', 'In $7 + 6 + 3$, spot the pair that makes 10: $7 + 3$. Then add 6: **16**. Hunting for tens is a superpower.'),
      symbol('The Properties', 'Order (commutative): $4 + 9 = 9 + 4$.\n\nGrouping (associative): $(2 + 8) + 9 = 2 + (8 + 9)$.\n\nBut careful: subtraction is **not** like this! $9 - 4 \\ne 4 - 9$.'),
    ],
    realWorld: ['Adding prices in your head at a store', 'Counting coins by grouping into tens', 'Totaling points from several rounds'],
    explore: [W('count', { mode: 'join', a: 3, b: 5 }), W('numberline', { mode: 'add', min: 0, max: 20, a: 5, b: 3 })],
    gen: (r, L) => {
      if (L === 1) {
        const a = r.int(2, 9);
        const b = r.int(2, 9);
        const s = a + b;
        return mc(`If $${a} + ${b} = ${s}$, what is $${b} + ${a}$?`, s, tags('commutative', s - 1, s + 1, s - 2, s + 2), {
          hint: 'Look closely. The numbers are the same, just switched.',
          explain: steps(`$${b} + ${a}$ uses the same numbers as $${a} + ${b}$, just switched around.`, `Switching the order does not change the sum. So $${b} + ${a} = ${s}$ too. The answer is **${s}**.`),
        });
      }
      const x = r.pick([1, 2, 3, 4, 6, 7, 8, 9]);
      const y = 10 - x;
      const z = r.int(2, 9);
      const arr = r.shuffle([x, y, z]);
      const lo = Math.min(x, y);
      const hi = Math.max(x, y);
      if (L === 2) {
        const pair = (p: number, q: number) => `${Math.min(p, q)} and ${Math.max(p, q)}`;
        return mc(`Which two numbers make **10**?  ${arr.join(' + ')}`, pair(x, y), tags('make-ten-pairs', pair(z, x), pair(z, y)), {
          hint: 'Try each pair. Which two add up to 10?',
          explain: steps(`$${x} + ${y} = 10$.`, `The other pairs make $${z} + ${x} = ${z + x}$ and $${z} + ${y} = ${z + y}$.`, `So **${lo} and ${hi}** make 10.`),
        });
      }
      return num(`$${arr.join(' + ')} = \\,?$`, x + y + z, {
        hint: 'Find two numbers that make 10 first.',
        explain: steps(`Find the two numbers that make 10: $${x} + ${y} = 10$.`, `Then add the last number: $10 + ${z} = ${10 + z}$.`, `The answer is **${10 + z}**.`),
      });
    },
  }),

  def({
    id: 'g1-equal',
    title: 'The Equal Sign Means “Same As”',
    grade: 1,
    domain: 'alg',
    std: ['1.OA.D.7', '1.OA.D.8', '1.OA.B.4'],
    prereqs: ['g1-addsub20'],
    related: ['g3-unknowns'],
    summary: 'The = sign says both sides have the same value, so $7 = 4 + 3$ is true too.',
    bigIdea: '**=** is a balance, not a "the answer is" button. Both sides must weigh the same.',
    hook: '⚖️ On a seesaw, 4 + 3 kids sit on one side and 7 kids sit on the other. Is it balanced? The equal sign is like that seesaw!',
    lenses: [
      story('The Seesaw', 'Put 4 + 3 friends on the left and 7 friends on the right. The seesaw stays **level**: the sides match. That is exactly what $4 + 3 = 7$ says, and also $7 = 4 + 3$!'),
      hands('Balance It', 'On the balance scale, drop blocks so both sides match. What number makes $5 + \\square = 8$ balance?', 0),
      visual('True or False?', '$6 = 6$ ✓ true. $5 + 2 = 2 + 5$ ✓ true. $4 + 1 = 6$ ✗ false: the sides do not match.'),
      symbol('Missing Numbers', 'In $8 = \\square + 5$, ask: what goes with 5 to make 8? It is **3**. This is your very first algebra: finding the unknown!'),
    ],
    realWorld: ['Trading 2 small toys for 2 others: a fair trade', 'Balancing a seesaw at the park', 'Making equal teams'],
    explore: [W('balance', { mode: 'unknown', a: 5, c: 8 })],
    gen: (r, L) => {
      const a = r.int(1, 9);
      const b = r.int(1, 9);
      if (L === 1) {
        const ok = r.chance(0.5);
        const right = ok ? a + b : a + b + r.pick([-1, 1, 2]);
        const ans = ok ? 'True' : 'False';
        return mc(`Is this true or false?  $${a} + ${b} = ${right}$`, ans, ['True', 'False'].map((x) => (x === ans ? x : tag(x, 'equal-sign'))), {
          keep: true,
          hint: `Work out $${a} + ${b}$ first. Is it the same as ${right}?`,
          explain: steps(`$${a} + ${b} = ${a + b}$.`, ok ? `${a + b} is the same as ${right}. Both sides match, so it is **True**.` : `${a + b} is not ${right}. The sides do not match, so it is **False**.`),
        });
      }
      if (L === 2)
        return num(`$${a} + \\square = ${a + b}$\nWhat number goes in the box?`, b, {
          hint: `Start at ${a}. Count up to ${a + b}.`,
          explain: steps(`Start at ${a} and count up to ${a + b}: ${run(a + 1, a + b)}.`, `That is ${b} more. So $${a} + ${b} = ${a + b}$, and the box is **${b}**.`),
        });
      const c = r.int(1, 8);
      const d = a + b - c;
      if (d < 0)
        return num(`$${a + b} = ${a} + \\square$`, b, {
          hint: 'The equal sign means both sides are the same amount.',
          explain: steps(`Both sides must be worth ${a + b}.`, `$${a} + ${b} = ${a + b}$, so the box is **${b}**.`),
        });
      return num(`$${a} + ${b} = ${c} + \\square$`, d, {
        hint: 'Find the value of the left side first.',
        explain: steps(`The left side is $${a} + ${b} = ${a + b}$.`, `The right side must be ${a + b} too: $${c} + ${d} = ${a + b}$.`, `So the box is **${d}**.`),
      });
    },
  }),

  def({
    id: 'g1-count120',
    title: 'Counting to 120',
    grade: 1,
    domain: 'number',
    std: ['1.NBT.A.1'],
    prereqs: ['k-count-20'],
    summary: 'Count, read and write numbers all the way to 120, starting from any number.',
    bigIdea: 'After 100 the pattern repeats: 101, 102… are just "one hundred" plus 1, 2…',
    hook: '🏃 It’s the 100th day of school! Let’s count past 100 and see what comes after: is it a scary new kind of number?',
    lenses: [
      story('The 100th-Day Parade', 'Kids march with numbered flags: 98, 99, **100**! Then 101, 102, 103… The flags after 100 look like small numbers with a **1** in front.'),
      hands('Hop Past 100', 'On the number line, hop by ones from 95 to 110. Then try hops of ten: 60, 70, 80, 90, 100, 110, 120.', 0),
      pattern('The Hundred Chart', 'In a hundred chart, each row is ten numbers. Moving **down** one row adds 10: 23 → 33 → 43. Moving **right** adds 1.'),
      symbol('Reading Big Numbers', '$100$ = one hundred · $110$ = one hundred ten · $120$ = one hundred twenty.'),
    ],
    realWorld: ['Counting days of school', 'Reading page numbers in a chapter book', 'Counting laps around the track'],
    explore: [W('numberline', { mode: 'hop', min: 90, max: 120, a: 95 }), W('numberline', { mode: 'skip', min: 0, max: 120, k: 10 }, '🐸 Skip by 10')],
    gen: (r, L) => {
      // Answer by doing: order numbers across a hundred.
      if (r.chance(0.35)) {
        const base = L === 1 ? r.int(2, 8) * 10 : r.int(9, 11) * 10;
        const vals = r.sample([base - 9, base - 2, base + 1, base + 4, base + 8, base + 13, base + 21].filter((v) => v > 0 && v <= 120), 4).sort((x, y) => x - y);
        // Ordering by the first digit puts 102 before 98.
        const byFirst = vals.map((_, i) => i).sort((a, b) => String(vals[a]).localeCompare(String(vals[b])));
        return orderQ('Put the numbers in order, **smallest** first.', vals.map(String), {
          ends: ['smallest', 'biggest'],
          wrong: [[byFirst, 'more-digits'], [[3, 2, 1, 0], 'before-after']],
          hint: 'Look at the tens first. A number past 100 is more than any number below 100.',
          explain: steps(`Count up from the smallest: ${vals[0]} comes first.`, vals[3] >= 100 && vals[0] < 100 ? 'Numbers past 100 come after every number below 100.' : 'Compare the tens, then the ones.', `In order: **${vals.join(', ')}**.`),
        });
      }
      const n = r.int(L === 1 ? 20 : 60, L === 3 ? 118 : 99);
      const tens = Math.floor(n / 10) * 10;
      const ones = n % 10;
      if (L === 3 && r.chance(0.5))
        return place(`Put **${n}** on the number line.`, n, tens - 10, tens + 20, {
          step: 1,
          labelEvery: 10,
          tol: 1,
          hint: ones ? `Find ${tens} first. Then count on ${ones} small steps.` : `${n} is a ten. Look for its label.`,
          explain: ones ? steps(`${n} is ${tens} and ${ones} more.`, `Find ${tens} on the line. Then count ${ones} small steps to the right: ${run(tens + 1, n)}.`) : steps(`${n} is a ten, so it has a label on the line.`, `Put the marker right on ${n}.`),
        });
      if (r.chance(0.5))
        return mc(`What number comes after **${n}**?`, n + 1, [...tags('before-after', n - 1, n - 2), tag(n + 10, 'one-vs-ten'), tag(n + 2, 'skipped-a-number')], {
          hint: `Say ${n}. Then count one more.`,
          explain: steps(`Count on: ${n}, ${n + 1}.`, `**${n + 1}** comes right after ${n}.`),
        });
      return mc(`What is **10 more** than ${n}?`, n + 10, [...tags('one-vs-ten', n + 1, n + 11), tag(n + 100, 'ten-vs-hundred'), tag(n - 10, 'before-after')], {
        hint: 'Ten more changes the tens digit. What happens to the ones digit?',
        explain: steps('Ten more makes the tens go up by one. The ones stay the same.', `$${n} + 10 = ${n + 10}$. The answer is **${n + 10}**.`),
      });
    },
  }),

  def({
    id: 'g1-placevalue',
    title: 'Tens and Ones',
    grade: 1,
    domain: 'number',
    std: ['1.NBT.B.2', '1.NBT.B.3', '1.NBT.C.5'],
    prereqs: ['k-teens', 'g1-count120'],
    related: ['g2-placevalue'],
    summary: 'A two-digit number is made of tens and ones: 47 = 4 tens and 7 ones.',
    bigIdea: 'A digit’s **place** gives its value: the 4 in 47 means **40**, not 4.',
    hook: '🖍️ The art teacher bundles crayons in packs of 10. She has 4 packs and 7 loose crayons. How many crayons? The answer is hiding in the digits!',
    lenses: [
      story('Crayon Bundles', 'Four packs of ten is **40** crayons. Seven loose ones makes **47**. Notice: the 4 tells the packs (tens) and the 7 tells the loose crayons (ones).'),
      hands('Build It in 3D', 'Use the block builder: rods are tens, small cubes are ones. Build 47. Then try 74: same digits, very different number!', 0),
      visual('Ten Ones Make a Ten', 'When you have 10 loose cubes, snap them into one rod. Trading 10 ones for 1 ten is called **regrouping**.'),
      symbol('Expanded Form & Comparing', '$47 = 40 + 7$.\n\nCompare tens first: $52 > 48$ because 5 tens beats 4 tens. We write $>$ for "greater than" and $<$ for "less than".'),
    ],
    realWorld: ['Egg cartons and loose eggs', 'Dimes (tens of cents) and pennies (ones)', 'Packs of juice boxes'],
    explore: [W('baseten', { value: 47, max: 99 })],
    vocab: ['tens', 'ones', 'digit', 'place value', 'greater than >', 'less than <'],
    gen: (r, L) => {
      // Answer by doing: build the number with base-ten blocks.
      if (L < 3 && r.chance(0.45)) {
        const t2 = r.int(1, 9);
        const o2 = r.int(0, 9);
        const n2 = t2 * 10 + o2;
        return widgetQ(`Build **${n2}** with blocks.`, { w: 'blocks', value: n2, max: 99 }, {
          wrong: [[{ value: o2 * 10 + t2 }, 'place-value-swap'], [{ value: n2 + 10 }, 'count-twice'], [{ value: n2 - 10 }, 'count-skipped'], [{ value: n2 + 1 }, 'count-twice'], [{ value: n2 - 1 }, 'count-skipped']],
          hint: 'Use a ten block for each ten and a one block for each one.',
          explain: steps(`${n2} has ${t2} tens and ${o2} ones.`, `Take ${t2} ten block${t2 > 1 ? 's' : ''} and ${o2} one block${o2 === 1 ? '' : 's'}.`, `${t2} tens and ${o2} ones make **${n2}**.`),
        });
      }
      const t = r.int(1, 9);
      let o = r.int(0, 9);
      if (L === 2 && o === t) o = (t + r.int(1, 8)) % 10; // "the digit 4" in 44 would be ambiguous
      const n = t * 10 + o;
      if (L === 1)
        return mc('What number do these blocks show?', n, [tag(o * 10 + t, 'place-value-swap'), tag(n + 10, 'count-twice'), tag(n - 10, 'count-skipped'), tag(n + 1, 'count-twice'), tag(n - 1, 'count-skipped')].filter((x) => (x.v as number) > 0), {
          visual: blocks(0, t, o),
          hint: 'Count the long rods by tens. Then count the small cubes by ones.',
          explain: steps(`The rods make ${t} tens: ${Array.from({ length: t }, (_, i) => (i + 1) * 10).join(', ')}.`, o ? `The cubes make ${o} ones.` : 'There are no single cubes, so there are 0 ones.', `${t} tens and ${o} ones make **${n}**.`),
        });
      if (L === 2)
        return mc(`In **${n}**, what is the value of the digit ${t}?`, t * 10, [tag(t, 'digit-not-value'), tag(t * 100, 'place-shift'), tag(o, 'place-value-swap')], {
          hint: `Is the ${t} in the tens place or the ones place?`,
          explain: steps(`In ${n}, the ${t} is in the tens place.`, `${t} tens is ${t * 10}. So the digit ${t} is worth **${t * 10}**.`),
        });
      const m = r.int(10, 99);
      const sign = n > m ? '>' : n < m ? '<' : '=';
      const tm = Math.floor(m / 10);
      const om = m % 10;
      const order = ['$<$', '$=$', '$>$'];
      const wrongTag = (x: string) => (sign === '=' || x === '$=$' ? 'compare-biggest-place' : 'sign-direction');
      return mc(`Choose the sign: $${n} \\;\\square\\; ${m}$`, `$${sign}$`, order.map((x) => (x === `$${sign}$` ? x : tag(x, wrongTag(x)))), {
        keep: true,
        hint: 'Compare the tens first. If the tens are the same, compare the ones.',
        explain:
          sign === '='
            ? steps('Both numbers have the same tens and the same ones.', `So $${n} = ${m}$.`)
            : t !== tm
              ? steps(`Compare the tens: ${t} tens and ${tm} tens.`, `${Math.max(t, tm)} tens is more, so ${Math.max(n, m)} is greater.`, `So $${n} ${sign} ${m}$. The open side faces the bigger number.`)
              : steps(`The tens are the same: ${t} tens each.`, `Compare the ones: ${o} and ${om}. ${Math.max(o, om)} is more.`, `So $${n} ${sign} ${m}$. The open side faces the bigger number.`),
      });
    },
  }),

  def({
    id: 'g1-add100',
    title: 'Adding Within 100',
    grade: 1,
    domain: 'ops',
    std: ['1.NBT.C.4', '1.NBT.C.5', '1.NBT.C.6'],
    prereqs: ['g1-placevalue', 'g1-addsub20'],
    summary: 'Add tens to tens and ones to ones, and make a new ten when you need to.',
    bigIdea: 'Add **like with like**: tens with tens, ones with ones.',
    hook: '🪀 Your class collected 34 cans for recycling on Monday and 25 on Tuesday. How many cans in all? Let’s use tens and ones!',
    lenses: [
      story('Recycling Drive', '34 is 3 bags of ten plus 4 cans. 25 is 2 bags plus 5 cans. Bags together: **5 bags = 50**. Cans together: **9**. Total **59**!'),
      hands('Snap the Blocks Together', 'Build 34 and 25 with blocks. Push the rods together and the cubes together. If you get 10 or more cubes, snap them into a new rod!', 0),
      visual('Jumps on the Line', 'Start at 34. Jump **+10, +10** to 54, then **+5** to 59. Big jumps for tens, small jumps for ones.', 1),
      symbol('Tens and Ones Separately', '$34 + 25 = (30 + 20) + (4 + 5) = 50 + 9 = 59$\n\n$10$ more or less: $67 + 10 = 77$, $67 - 10 = 57$.'),
    ],
    realWorld: ['Adding scores from two games', 'Counting cents in two piggy banks', 'Pages read on two days'],
    explore: [W('baseten', { value: 34, max: 99 }), W('numberline', { mode: 'hop', min: 30, max: 70, a: 34 })],
    gen: (r, L) => {
      const a = r.int(11, 60);
      let b = r.int(10, 39);
      if (L === 1) b = r.int(1, 4) * 10;
      if (L === 2 && (a % 10) + (b % 10) >= 10) b -= (a % 10) + (b % 10) - 9;
      if (a + b > 99) b = 99 - a;
      const s = a + b;
      if (L === 1) {
        const k = b / 10;
        return mc(`$${a} + ${b} = \\,?$`, s, [...tags('one-vs-ten', s + 10, s - 10, a + k), ...tags('off-by-one', s + 1, s - 1)], {
          hint: `${b} is ${k} ten${k > 1 ? 's' : ''}. Count on by tens from ${a}.`,
          explain: steps(`${b} is ${k} ten${k > 1 ? 's' : ''}.`, `Count on by tens from ${a}: ${Array.from({ length: k }, (_, i) => a + 10 * (i + 1)).join(', ')}.`, `So $${a} + ${b} = ${s}$. The answer is **${s}**.`),
        });
      }
      const ta = Math.floor(a / 10) * 10;
      const tb = Math.floor(b / 10) * 10;
      return num(`$${a} + ${b} = \\,?$`, s, {
        hint: 'Add the tens. Then add the ones.',
        explain: steps(`Add the tens: $${ta} + ${tb} = ${ta + tb}$.`, `Add the ones: $${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}$.`, `Put them together: $${ta + tb} + ${(a % 10) + (b % 10)} = ${s}$. The answer is **${s}**.`),
      });
    },
  }),

  def({
    id: 'g1-length',
    title: 'Measuring With Units',
    grade: 1,
    domain: 'meas',
    std: ['1.MD.A.1', '1.MD.A.2'],
    prereqs: ['k-measure'],
    summary: 'Measure length by laying same-size units end to end with no gaps or overlaps.',
    bigIdea: 'A length is **how many units** fit end to end. Same-size units, no gaps, no overlaps.',
    hook: '🐛 Caterpillar Cora wants to know how long her leaf is. She lines up paper clips along it. How many clips long is the leaf?',
    lenses: [
      story('Cora’s Paper Clips', 'Cora lays clips end to end from one tip of the leaf to the other. No gaps, no stacking. She counts **6 clips**. The leaf is 6 clips long!'),
      hands('Line Up Units', 'In the measuring lab, drag units along the object. What happens if you leave gaps? The count goes wrong!', 0),
      visual('Bigger Units, Smaller Number', 'A leaf is 6 clips long but only 3 erasers long. Bigger units → **fewer** of them fit. That’s why everyone must use the **same** unit.'),
      symbol('Length = Number of Units', 'Length of the leaf $= 6$ clips. If we use centimeters instead, we might say $= 12$ cm.'),
    ],
    realWorld: ['Measuring a table with your hand spans', 'Counting footsteps across the room', 'How many blocks tall is your tower?'],
    explore: [W('ruler', { mode: 'measure', unit: 'units' }), W('ruler', { mode: 'compare' }, '📏 Compare')],
    gen: (r, L) => {
      // Answer by doing: order ribbons by length. They do not start at the same place.
      if (r.chance(L === 3 ? 0.3 : 0.4)) {
        const k = L === 1 ? 3 : 4;
        const COLS: [string, string][] = [['pink', '#f472b6'], ['blue', '#60a5fa'], ['gold', '#fcd34d'], ['green', '#34d399']];
        for (let tries = 0; tries < 30; tries++) {
          const lens = r.sample([2, 3, 4, 5, 6, 7, 8], k).sort((a, b) => a - b);
          const starts = lens.map(() => r.int(0, 3));
          const ends = lens.map((x, i) => x + starts[i]);
          const byEnd = lens.map((_, i) => i).sort((a, b) => ends[a] - ends[b] || a - b);
          if (byEnd.every((x, i) => x === i) || new Set(ends).size < k) continue;
          const cols = r.sample(COLS, k);
          const bar = (i: number) =>
            `<svg class="pv-svg" viewBox="0 0 240 26" width="240" height="26" role="img" aria-label="${cols[i][0]} ribbon"><rect x="${4 + starts[i] * 22}" y="4" width="${lens[i] * 22}" height="18" rx="9" fill="${cols[i][1]}"/></svg>`;
          return orderQ('Put the ribbons in order from **shortest** to **longest**.', lens.map((_, i) => bar(i)), {
            ends: ['shortest', 'longest'],
            wrong: [[byEnd, 'length-ends']],
            hint: 'The ribbons do not start in the same place. Look at how long each one is, not where it ends.',
            explain: steps('The ribbons start in different places, so their ends do not tell their lengths.', 'Compare each ribbon from its start to its end.', `Shortest to longest: **${cols.map((c) => c[0]).join(', ')}**.`),
          });
        }
      }
      const len = r.int(2, L === 1 ? 6 : 9);
      if (L === 3) {
        const start = r.int(1, 3);
        return num('How long is the pink bar? (It does not start at 0!)', len, {
          visual: rulerSvg(len, 12, 'units', start),
          unit: 'units',
          hint: 'Find where the bar starts and where it ends. Count the spaces in between.',
          explain: steps(`The bar starts at ${start} and ends at ${start + len}.`, `Count the spaces from ${start} to ${start + len}: there are ${len}.`, `Or subtract: $${start + len} - ${start} = ${len}$. It is **${len}** units long.`),
        });
      }
      return mc('How many units long is the pink bar?', len, tags('ruler-count-marks', len + 1, len - 1, len + 2, len - 2).filter((x) => (x.v as number) >= 1), {
        visual: rulerSvg(len, 10, 'units'),
        hint: 'The bar starts at 0. Read the number where it ends.',
        explain: steps(`The bar starts at 0 and ends at ${len}.`, `So it is **${len}** units long.`),
      });
    },
  }),

  def({
    id: 'g1-time',
    title: 'Telling Time',
    grade: 1,
    domain: 'meas',
    std: ['1.MD.B.3'],
    prereqs: ['k-count-20'],
    related: ['g1-halves'],
    summary: 'Read clocks to the hour and half hour.',
    bigIdea: 'The **short hand** tells the hour; the **long hand** tells minutes. Half past means the long hand points to 6.',
    hook: '⏰ Recess starts at 10 o’clock and lunch is at half past 11. How can we read that on a clock with hands?',
    lenses: [
      story('The Clock’s Two Hands', 'The short, chubby hand is the **hour** hand. It moves slowly. The long, thin hand is the **minute** hand, racing all the way around every hour.'),
      hands('Spin the Hands', 'Drag the minute hand around the clock. Watch the hour hand creep forward too!', 0),
      visual('Half Past', 'When the long hand points straight down at **6**, it has gone **half** of the way around: 30 minutes. "Half past 3" is 3:30.'),
      symbol('Digital Time', '3:00 means 3 o’clock. 3:30 means half past 3. The number before the colon is the **hour**; after it, the **minutes**.'),
    ],
    realWorld: ['Knowing when your TV show starts', 'Bedtime at 8 o’clock', 'Waiting for half past for the bus'],
    explore: [W('clock', { mode: 'read', h: 3, m: 30 })],
    gen: (r, L) => {
      // Answer by doing: set the hands.
      if (r.chance(0.45)) {
        const h2 = r.int(1, 12);
        const m2 = L === 1 ? 0 : r.pick([0, 30]);
        const nx = (h2 % 12) + 1;
        const pv = h2 === 1 ? 12 : h2 - 1;
        const say2 = m2 === 0 ? `${h2} o’clock` : `half past ${h2}`;
        return widgetQ(`Set the clock to **${h2}:${m2 ? '30' : '00'}** (${say2}).`, { w: 'clock', h: h2, m: m2, step: 30 }, {
          wrong: [[{ m: m2 ? 0 : 30 }, 'clock-half-past'], [{ h: nx }, 'clock-hour-past'], [{ h: pv }, 'clock-hour-past'], [{ h: m2 ? 6 : 12, m: (h2 * 5) % 60 }, 'clock-hands-swap']],
          hint: m2 === 0 ? 'For o’clock the long hand points straight up. Which way does the short hand point?' : 'For half past, the long hand points straight down. Where is the short hand then?',
          explain:
            m2 === 0
              ? steps('For o’clock, the long hand points straight up to 12.', `Turn it until the short hand points to ${h2}.`, `That shows **${h2}:00**.`)
              : steps('Half past means the long hand points down to 6.', `The short hand is then halfway between ${h2} and ${nx}.`, `That shows **${h2}:30**.`),
        });
      }
      const hh = r.int(1, 12);
      const mm = L === 1 ? 0 : r.pick([0, 30]);
      const label = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
      const ans = label(hh, mm);
      const next = (hh % 12) + 1;
      const prev = hh === 1 ? 12 : hh - 1;
      // Reading the hands the other way round: the long hand as the hour, the short hand as minutes.
      const swapped = label(mm === 0 ? 12 : 6, (hh * 5) % 60);
      const wrong = [tag(label(hh, mm === 0 ? 30 : 0), 'clock-half-past'), tag(label(next, mm), 'clock-hour-past'), tag(label(prev, mm), 'clock-hour-past'), tag(swapped, 'clock-hands-swap')];
      return mc('What time does the clock show?', ans, wrong, {
        visual: clockSvg(hh, mm, 150),
        hint: mm === 0 ? 'The long hand shows the minutes. The short hand shows the hour.' : 'Where is the long hand? Which number has the short hand just passed?',
        explain:
          mm === 0
            ? steps('The long hand points to 12. That means o’clock.', `The short hand points to ${hh}. So it is **${ans}**, ${hh} o’clock.`)
            : steps('The long hand points to 6. That means half past.', `The short hand is between ${hh} and ${next}. It has just passed ${hh}.`, `So it is **${ans}**, half past ${hh}.`),
      });
    },
  }),

  def({
    id: 'g1-data',
    title: 'Tally Marks & Picture Graphs',
    grade: 1,
    domain: 'data',
    std: ['1.MD.C.4'],
    prereqs: ['k-sort'],
    summary: 'Organize data into up to three categories and answer questions about it.',
    bigIdea: 'Data becomes easy to read when we **organize** it with tallies or pictures.',
    hook: '🍦 What is the class’s favorite ice cream: chocolate, vanilla or strawberry? Let’s collect votes and make a graph!',
    lenses: [
      story('The Ice Cream Vote', 'Each kid votes. We make a tally mark for each vote. Every fifth mark crosses the other four 𝍸, so we can count by fives!'),
      hands('Build a Picture Graph', 'Drag pictures into rows in the data lab. The longest row is the favorite.', 0),
      visual('Reading a Graph', 'Each picture is one vote. Line the rows up at the same starting point, then compare lengths.'),
      symbol('Asking Questions', '"How many in all?" → add all rows. "How many more chose chocolate than vanilla?" → subtract.'),
    ],
    realWorld: ['Voting for a class pet', 'Counting sunny vs rainy days', 'Tracking how many books you read each week'],
    explore: [W('stats', { mode: 'picture' })],
    gen: (r, L) => {
      const set = r.pick([
        [['🍫', 'chocolate'], ['🍦', 'ice cream'], ['🍓', 'strawberry']],
        [['🐶', 'dog'], ['🐱', 'cat'], ['🐟', 'fish']],
        [['☀️', 'sunny'], ['🌧️', 'rainy'], ['⛅', 'cloudy']],
      ]);
      const cats = set.map((x) => x[0]);
      const names = set.map((x) => x[1]);
      const v = cats.map(() => r.int(1, L === 1 ? 6 : 9));
      const vis = `<div class="col" style="align-items:flex-start;gap:6px">${cats.map((c, i) => `<div style="display:flex;gap:8px;align-items:center"><span style="width:110px;text-align:right">${L === 3 ? tally(v[i]) : ''}</span>${L === 3 ? `<span style="font-size:1.6rem">${c}</span>` : emo(c, v[i], 10)}</div>`).join('')}</div>`;
      if (L === 1) {
        const i = r.int(0, 2);
        return mc(`How many votes for ${cats[i]}?`, v[i], countSlips(v[i]), {
          visual: vis,
          hint: `Find the ${names[i]} row. Count the pictures in that row.`,
          explain: steps(`Look at the ${names[i]} row.`, `Count: ${run(1, v[i])}.`, `There are **${v[i]}** votes for ${names[i]}.`),
        });
      }
      if (L === 2) {
        const tot = v[0] + v[1] + v[2];
        return num('How many votes **in all**?', tot, {
          visual: vis,
          hint: 'Count each row. Then add the three numbers.',
          explain: steps(`The rows have ${v[0]}, ${v[1]} and ${v[2]} votes.`, `Add them: $${v.join(' + ')} = ${tot}$.`, `There are **${tot}** votes in all.`),
        });
      }
      const [i, j] = r.sample([0, 1, 2], 2);
      const d = Math.abs(v[i] - v[j]);
      const [hi, lo] = v[i] >= v[j] ? [i, j] : [j, i];
      return num(`How many more votes did ${cats[hi]} get than ${cats[lo]}?`, d, {
        visual: vis,
        hint: 'Count the tally marks in both rows. Then find the difference.',
        explain: steps(`${names[hi]} has ${v[hi]} votes. ${names[lo]} has ${v[lo]} votes.`, `$${v[hi]} - ${v[lo]} = ${d}$.`, `${names[hi]} got **${d}** more votes.`),
      });
    },
  }),

  def({
    id: 'g1-shapes',
    title: 'Shape Attributes & Building Shapes',
    grade: 1,
    domain: 'geo',
    std: ['1.G.A.1', '1.G.A.2'],
    prereqs: ['k-shapes'],
    summary: 'Tell defining attributes (sides, corners, closed) from non-defining ones (color, size), and combine shapes to make new ones.',
    bigIdea: 'A triangle is a triangle because of its **3 straight sides**, not because it is blue or big.',
    hook: '🧩 Two triangles can snap together to make a square! What other shapes can you build by putting shapes together?',
    lenses: [
      story('Shape Detective', 'A detective checks the clues that **matter**: Is it closed? How many straight sides? How many corners? Clues like color and size do not change the shape’s name.'),
      hands('Shape Studio', 'Tap shapes to count sides and corners. Then look for shapes hiding inside other shapes.', 0),
      visual('Shapes Inside Shapes', 'Cut a square corner to corner: **two triangles**. Put two squares side by side: a **rectangle**. Six triangles around a point: a **hexagon**!'),
      symbol('Defining Attributes', '**Defining**: number of sides, number of corners, closed, straight sides.\n\n**Not defining**: color, size, which way it faces.'),
    ],
    realWorld: ['Tangram puzzles', 'Floor tiles made of hexagons', 'Building with pattern blocks'],
    explore: [W('shapes', { mode: 'identify' })],
    gen: (r, L) => {
      if (L >= 2 && r.chance(0.5)) {
        const q = r.pick([
          {
            q: 'Two of these right triangles put together make which shape?',
            ans: 'square',
            wrong: ['circle', 'pentagon', 'hexagon'],
            visual: RIGHT_TRIANGLE,
            hint: 'Put the two triangles together along their long sides. Count the sides of the new shape.',
            explain: steps('The two triangles fit together along their long sides.', 'The new shape has 4 equal sides and 4 square corners. It is a **square**.'),
          },
          {
            q: 'Six of these triangles around a point make which shape?',
            ans: 'hexagon',
            wrong: ['square', 'circle', 'rectangle'],
            visual: shapeSvg('triangle', '#f472b6', 60),
            hint: 'The six triangles meet at one point in the middle. Count the edges around the outside.',
            explain: steps('Six triangles around a point make a ring.', 'The outside has 6 sides and 6 corners. It is a **hexagon**.'),
          },
          {
            q: 'Two of these squares side by side make which shape?',
            ans: 'rectangle',
            wrong: ['triangle', 'hexagon', 'circle'],
            visual: shapeSvg('square', '#f472b6', 60),
            hint: 'Picture the two squares touching. Is the new shape longer than it is tall?',
            explain: steps('Two squares side by side make a longer shape.', 'It has 4 sides and 4 square corners, and it is longer than it is tall. It is a **rectangle**.'),
          },
        ]);
        return mc(q.q, shapeSvg(q.ans), q.wrong.map((x) => tag(shapeSvg(x), 'compose-shapes')), { visual: q.visual, hint: q.hint, explain: q.explain });
      }
      const q = r.pick([
        {
          q: 'Which attribute tells you a shape is a triangle?',
          ans: '3 straight sides',
          wrong: tags('non-defining-attribute', 'It is red', 'It is big', 'It points up'),
          hint: 'Would a blue triangle still be a triangle? What never changes?',
          explain: steps('Color, size and the way it points can all change.', 'Every triangle has **3 straight sides**.'),
        },
        {
          q: 'Which shape has **no** corners?',
          ans: 'circle',
          wrong: tags('shape-names', 'square', 'triangle', 'hexagon'),
          hint: 'A corner is where two straight sides meet. Which shape has no straight sides?',
          explain: steps('A circle is round. It has no straight sides.', 'So it has no corners. The answer is **circle**.'),
        },
        {
          q: 'How many corners does a **rectangle** have?',
          ans: 4,
          wrong: tags('side-count', 3, 5, 6),
          hint: 'Picture a door or a book. Count its corners.',
          explain: steps('A rectangle has 4 sides.', 'Each side meets the next one at a corner. So it has **4** corners.'),
        },
        {
          q: 'Which does **not** change a shape’s name?',
          ans: 'Its color',
          wrong: tags('non-defining-attribute', 'Its number of sides', 'Its number of corners', 'Being open or closed'),
          hint: 'Would a red square and a blue square have the same name?',
          explain: steps('A red square and a blue square are both squares.', 'Sides, corners and being closed decide the name. **Its color** does not.'),
        },
      ]);
      return mc(q.q, q.ans, q.wrong, { hint: q.hint, explain: q.explain });
    },
  }),

  def({
    id: 'g1-halves',
    title: 'Halves and Fourths',
    grade: 1,
    domain: 'frac',
    std: ['1.G.A.3'],
    prereqs: ['g1-shapes'],
    related: ['g1-time'],
    summary: 'Split shapes into 2 or 4 equal shares: halves and fourths (quarters).',
    bigIdea: 'Fair shares must be **equal**. More shares means **smaller** pieces.',
    hook: '🍕 You and a friend share a pizza. Then two more friends show up! How do you cut the pizza so everyone gets a fair share?',
    lenses: [
      story('Fair Pizza', 'Two friends: cut once, down the middle. Each gets **one half**. Four friends: cut again across. Each gets **one fourth** (a quarter), and each slice is smaller!'),
      hands('Cut the Pizza', 'In the fraction lab, choose 2 or 4 equal parts. Check that every piece is the same size.', 0),
      visual('Not Equal = Not Fair', 'If one piece is bigger, those are not halves! Halves must be **exactly the same size**.'),
      symbol('Naming Shares', '2 equal shares → **halves**. 4 equal shares → **fourths** or **quarters**. Two halves make **one whole**; four fourths make one whole.'),
    ],
    realWorld: ['Sharing a sandwich in half', 'Quarter past the hour on a clock', 'Cutting a cake for four people'],
    explore: [W('fraction', { mode: 'circle', n: 1, d: 2 })],
    gen: (r, L) => {
      // Answer by doing: shade part of a shape.
      if (r.chance(0.45)) {
        const NAMES: Record<string, string> = { '1/2': 'one half', '1/4': 'one fourth', '2/4': 'two fourths', '3/4': 'three fourths' };
        const [n2, d2]: [number, number] = L === 1 ? r.pick<[number, number]>([[1, 2], [1, 4]]) : r.pick<[number, number]>([[1, 2], [1, 4], [2, 4], [3, 4]]);
        const shape = r.pick(['circle', 'bar'] as const);
        const parts = L === 3 && n2 === 1 && d2 === 2 ? 4 : d2;
        const k = (n2 * parts) / d2;
        const name = NAMES[`${n2}/${d2}`];
        return widgetQ(`Shade **${name}** of the ${shape}.`, { w: 'shade', shape, parts, n: n2, d: d2 }, {
          wrong: [[{ n: d2 - n2 }, 'other-part'], [{ n: 1, d: n2 === 1 && d2 === 2 ? 4 : 2 }, 'fraction-names'], [{ n: d2, d: d2 }, 'whole-count']],
          hint: `Count the equal parts first. ${d2 === 2 ? 'Halves' : 'Fourths'} cut a whole into ${d2} equal parts.`,
          explain: steps(`The ${shape} has ${parts} equal parts.`, parts === d2 ? `${name[0].toUpperCase() + name.slice(1)} means ${n2} of ${d2} equal parts.` : `One half of 4 equal parts is 2 of them.`, `So shade **${k}** part${k > 1 ? 's' : ''}.`),
        });
      }
      if (L === 1) {
        const d = r.pick([2, 4]);
        const name = d === 2 ? 'half' : 'fourth';
        return mc('Each piece is a…', name, tags('fraction-names', ...(d === 2 ? ['fourth', 'third'] : ['half', 'third'])), {
          visual: fracPie(1, d, '#fb923c', 110),
          hint: 'Count the equal pieces in the circle.',
          explain: steps(`The circle has ${d} equal pieces.`, d === 2 ? '2 equal pieces are halves. So each piece is one **half**.' : '4 equal pieces are fourths. So each piece is one **fourth**.'),
        });
      }
      if (L === 2)
        return mc('Which is **bigger**: one half or one fourth of the same pizza?', 'one half', [tag('one fourth', 'bigger-denominator'), tag('the same', 'same-count-equal')], {
          visual: `<div class="pv-row">${fracPie(1, 2)}${fracPie(1, 4)}</div>`,
          hint: 'Look at the two pizzas. Which one is cut into fewer pieces?',
          explain: steps('One pizza is cut into 2 pieces. The other is cut into 4.', 'Fewer pieces means bigger pieces. So **one half** is bigger.'),
        });
      const d = r.pick([2, 4]);
      const nm = d === 2 ? 'halves' : 'fourths';
      if (r.chance(0.5))
        return mc(`How many ${nm} make one whole?`, d, tags('whole-count', ...[2, 3, 4, 8].filter((x) => x !== d)), {
          visual: fracPie(d, d, '#fb923c', 110),
          hint: 'Count all the pieces in the whole pizza.',
          explain: steps(`The whole pizza is cut into ${d} equal pieces.`, `So **${d}** ${nm} make one whole.`),
        });
      const k = r.int(1, d - 1);
      const names = ['', 'one fourth', 'two fourths', 'three fourths'];
      const ans = d === 2 ? 'one half' : names[k];
      // One half and two fourths are the same amount, so never offer one as a wrong answer for the other.
      const pool = ['one half', 'one fourth', 'two fourths', 'three fourths'].filter((x) => x !== ans && !(ans === 'one half' && x === 'two fourths') && !(ans === 'two fourths' && x === 'one half'));
      const unshaded = d === 4 ? names[4 - k] : '';
      return mc(`How much of the pizza is shaded?`, ans, pool.map((x) => tag(x, x === unshaded ? 'other-part' : 'fraction-names')), {
        visual: fracPie(k, d, '#fb923c', 110),
        hint: 'Count the shaded pieces. Then count all the pieces.',
        explain: steps(`The pizza has ${d} equal pieces.`, `${k} ${k === 1 ? 'piece is' : 'pieces are'} shaded.`, `So **${ans}** of the pizza is shaded.`),
      });
    },
  }),
];

export default concepts;
