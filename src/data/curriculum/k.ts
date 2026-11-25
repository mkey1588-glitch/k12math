/** Kindergarten — Seedling Shores. Stage 1 (Explorer): stories, touch, pictures. */
import { def, W, story, hands, visual, symbol, pattern } from '../builder';
import { mc, emo, emoGroups, tenFrame, shapeSvg, others, tag, tags, countSlips, steps, run, widgetQ, orderQ } from '../../challenges/problem';
import type { Concept } from '../types';

const FRUIT = ['🍎', '🍌', '🍓', '🍊', '🍇', '🥕', '🧁', '⭐', '🐞', '🐟', '🌸', '🚗'];
const NUMWORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

const concepts: Concept[] = [
  def({
    id: 'k-count',
    title: 'Counting to 10',
    grade: 0,
    domain: 'number',
    std: ['K.CC.A.1', 'K.CC.B.4', 'K.CC.B.5'],
    prereqs: [],
    related: ['k-sort'],
    summary: 'Say one number for each thing. The last number you say tells how many.',
    bigIdea: 'Counting means matching **one number word to one object**, and the last number tells the total.',
    hook: '🐿️ Squirrel Nutmeg found apples under the big tree! She wants to know how many she has before winter. Can you help her count them, one by one?',
    lenses: [
      story('Nutmeg’s Apple Hunt', 'Nutmeg points to each apple and says a number: **one, two, three…** She never skips an apple and never counts one twice. When she says her last number, "seven!", that is how many apples she has.'),
      hands('Tap and Count', 'Tap each object in the playground. Every tap says the next number out loud. Notice: it does not matter where you start, you always get the same total! Try counting from a different apple.', 0),
      visual('Ten-Frame Quick Look', 'A **ten-frame** has two rows of five boxes. When a frame shows a full top row, you know it is **5** without counting. A full frame is **10**. Your eyes learn to "see" numbers fast!', 1),
      symbol('Numbers Have Names and Shapes', 'Each amount has a **numeral** and a **word**:\n\n- 1 one · 2 two · 3 three · 4 four · 5 five\n- 6 six · 7 seven · 8 eight · 9 nine · 10 ten\n\nThe numeral **7** means the same as seven apples 🍎🍎🍎🍎🍎🍎🍎.'),
    ],
    realWorld: ['Counting stairs as you climb them', 'Setting one plate for each person at dinner', 'Counting down 10…1 for a rocket launch 🚀'],
    explore: [W('count', { mode: 'count', n: 7 }), W('count', { mode: 'tenframe', n: 6 }, '🔟 Ten Frame')],
    vocab: ['count', 'number', 'how many', 'one more'],
    gen: (r, L) => {
      // Answer by doing: fill a ten-frame.
      if (L < 3 && r.chance(0.45)) {
        const n = L === 1 ? r.int(2, 5) : r.int(5, 10);
        return widgetQ(`Put **${n}** dots in the ten-frame.`, { w: 'frame', n, frames: 1 }, {
          wrong: [[{ n: n - 1 }, 'count-skipped'], [{ n: n + 1 }, 'count-twice']],
          hint: 'Say one number for each dot you put in: one, two, three…',
          explain: steps(`Say one number for each dot: ${run(1, n)}.`, `When you say ${n}, stop. There are **${n}** dots.`),
        });
      }
      const e = r.pick(FRUIT);
      if (L === 3 && r.chance(0.5)) {
        const n = r.int(3, 9);
        return mc(`What number comes right **after** ${n}?`, n + 1, [...tags('before-after', n - 1, n - 2), ...tags('skipped-a-number', n + 2, n + 3)], {
          hint: `Say ${n}. What number do you say next?`,
          explain: steps(`Count up: ${n}, ${n + 1}.`, `The number right after ${n} is **${n + 1}**.`),
        });
      }
      const n = L === 1 ? r.int(1, 5) : r.int(4, 10);
      if (L === 3) {
        return mc('How many dots are in the ten-frame?', n, [...countSlips(n, 1).filter((t) => (t.v as number) <= 10), tag(10 - n, 'tenframe-counted-empty')], {
          visual: tenFrame(n),
          hint: n > 5 ? 'A full row is 5. Count on from 5.' : 'Count only the dots, not the empty boxes.',
          explain: n === 10 ? steps('Both rows are full.', '5 and 5 make **10**.') : n > 5 ? steps('The top row is full. That is 5.', `Count on: ${run(6, n)}.`, `There are **${n}** dots.`) : steps(`Count the dots: ${run(1, n)}.`, `There are **${n}** dots.`),
        });
      }
      return mc(`How many ${e} do you see?`, n, countSlips(n), {
        visual: emo(e, n),
        hint: 'Touch each one. Say one number for each.',
        explain: steps(`Count them one by one: ${run(1, n)}.`, `The last number you say is ${n}. So there are **${n}** (${NUMWORDS[n]}).`),
      });
    },
  }),

  def({
    id: 'k-count-20',
    title: 'Counting to 20 and Beyond',
    grade: 0,
    domain: 'number',
    std: ['K.CC.A.1', 'K.CC.A.2', 'K.CC.A.3'],
    prereqs: ['k-count'],
    summary: 'Keep counting past 10, start from any number, and count by tens to 100.',
    bigIdea: 'The counting numbers go on and on, and after ten they follow a **repeating pattern**.',
    hook: '🎈 It is a birthday party! There are lots of balloons, more than 10. Let’s keep counting past ten and see how high we can go!',
    lenses: [
      story('The Balloon Party', 'After **ten** come **eleven, twelve, thirteen…** all the way to **twenty**. When the party has even more balloons, we count big jumps by tens: 10, 20, 30, 40… up to 100!'),
      hands('Hop Along the Line', 'Use the number line. Press **+1** to hop one step at a time. Start at 8 and hop to 15. Then try hops of 10!', 0),
      pattern('Numbers Repeat a Pattern', 'Look at the ones digits: 1**1**, 1**2**, 1**3**… they go 1, 2, 3 again, just like before ten. And 20, 30, 40 all end in **0**. Big numbers follow the same little pattern!'),
      symbol('Counting On', 'You do not always need to start at 1. To count on from **14**, say "14…" then keep going: **15, 16, 17**. Count by tens: $10, 20, 30, 40, 50, 60, 70, 80, 90, 100$.'),
    ],
    realWorld: ['Reading numbers on a calendar (up to 31!)', 'Counting by tens with your fingers', 'Finding page 15 in a picture book'],
    explore: [W('numberline', { mode: 'hop', min: 0, max: 20, a: 8, step: 1 }), W('count', { mode: 'teens', n: 14 }, '🔟 Tens & Ones')],
    gen: (r, L) => {
      // Answer by doing: put number cards in counting order.
      if (L > 1 && r.chance(0.35)) {
        const s = r.int(10, 16);
        const nums = [s, s + 1, s + 2, s + 3];
        return orderQ('Put the numbers in **counting order**.', nums.map(String), {
          ends: ['first', 'last'],
          wrong: [[[3, 2, 1, 0], 'before-after']],
          hint: `Which number do you say first when you count? Start with ${s}.`,
          explain: steps(`Count on from ${s}: ${run(s, s + 3)}.`, `Each number is one more than the one before. The order is **${nums.join(', ')}**.`),
        });
      }
      if (L === 1) {
        const n = r.int(10, 18);
        return mc(`What number comes after **${n}**?`, n + 1, [...tags('before-after', n - 1, n - 2), ...tags('skipped-a-number', n + 2, n + 3), tag(n + 10, 'one-vs-ten')], {
          hint: `Say ${n}, then count one more.`,
          explain: steps(`Count on: ${n}, ${n + 1}.`, `**${n + 1}** comes right after ${n}.`),
        });
      }
      if (L === 2) {
        const s = r.int(11, 16);
        const miss = r.int(1, 2);
        const m = s + miss;
        const seq = [s, s + 1, s + 2, s + 3].map((v, i) => (i === miss ? '__' : String(v)));
        return mc(`Which number is missing?  ${seq.join(', ')}`, m, [tag(m - 1, 'before-after'), tag(m + 1, 'skipped-a-number'), tag(m + 10, 'one-vs-ten'), tag(m - 10, 'one-vs-ten')], {
          hint: 'Say the numbers out loud. Which one did you skip?',
          explain: steps(`Count by ones: ${run(s, s + 3)}.`, `The missing number is **${m}**.`),
        });
      }
      const k = r.int(2, 8);
      const shown = [k - 2, k - 1, k].filter((x) => x > 0).map((x) => x * 10);
      return mc(`Count by tens: ${shown.join(', ')}, __`, (k + 1) * 10, [...tags('skip-by-one', k * 10 + 1, k * 10 + 2), tag((k + 2) * 10, 'skipped-a-number'), tag((k - 1) * 10, 'before-after')], {
        hint: 'Each jump adds ten. What comes after the last number?',
        explain: steps(`Each number is 10 more than the one before.`, `Count by tens: ${[...shown, (k + 1) * 10].join(', ')}.`, `The next number is **${(k + 1) * 10}**.`),
      });
    },
  }),

  def({
    id: 'k-compare',
    title: 'More, Fewer, the Same',
    grade: 0,
    domain: 'number',
    std: ['K.CC.C.6', 'K.CC.C.7'],
    prereqs: ['k-count'],
    related: ['k-measure'],
    summary: 'Match objects one-to-one or count to find which group has more.',
    bigIdea: 'If you pair objects up and some are left over, that group has **more**.',
    hook: '🍪 You and your friend each have some cookies. Is it fair? Who has more? Let’s find out by matching them up!',
    lenses: [
      story('The Cookie Match', 'Put your cookie next to your friend’s cookie, one pair at a time. If your friend still has cookies left with no partner, your friend has **more**. If every cookie has a partner, you have **the same**.'),
      hands('Pair Them Up', 'In the playground, watch the two rows get matched with lines. The leftovers show which group has more. Change the numbers and predict before you look!', 0),
      visual('Taller Towers', 'Stack the groups into towers. The taller tower has more. Numbers work the same way: **8** is more than **5** because counting gets to 8 later.'),
      symbol('Bigger Numbers Come Later', 'When you count, numbers that come **later** are **greater**. $8$ comes after $5$, so 8 is greater than 5. Later we will write this as $8 > 5$.'),
    ],
    realWorld: ['Checking if everyone got the same number of stickers', 'Seeing which line at the slide is longer', 'Comparing who has more toy cars'],
    explore: [W('count', { mode: 'compare', a: 6, b: 4 })],
    gen: (r, L) => {
      // Answer by doing: order number cards from smallest to biggest.
      if (r.chance(L === 1 ? 0.35 : 0.4)) {
        const k = L === 3 ? 4 : 3;
        const vals = r.sample(Array.from({ length: L === 1 ? 6 : 10 }, (_, i) => i + 1), k).sort((x, y) => x - y);
        const dots = (n: number) => (L === 1 ? `  ${'●'.repeat(n)}` : '');
        return orderQ('Put the numbers in order, **smallest** first.', vals.map((n) => `**${n}**${dots(n)}`), {
          ends: ['smallest', 'biggest'],
          wrong: [[vals.map((_, i) => k - 1 - i), 'more-less-mixup']],
          hint: 'When you count, which of these numbers do you say first? That one is smallest.',
          explain: steps(`Count: 1, 2, 3… You say ${vals[0]} first and ${vals[k - 1]} last.`, `Numbers you say first are smaller.`, `Smallest to biggest: **${vals.join(', ')}**.`),
        });
      }
      let a = r.int(1, L === 1 ? 6 : 10);
      let b = r.int(1, L === 1 ? 6 : 10);
      if (a === b && L < 3) b = a === 1 ? 2 : a - 1;
      const e1 = r.pick(FRUIT);
      const e2 = r.pick(FRUIT.filter((f) => f !== e1));
      if (L === 3 && r.chance(0.5)) {
        if (a === b) a = b + 1;
        const hi = Math.max(a, b);
        const lo = Math.min(a, b);
        return mc(`Which number is **greater**?`, String(hi), [tag(String(lo), 'more-less-mixup')], {
          hint: 'Count up from 1. Which number do you say later?',
          explain: steps(`When we count, ${lo} comes first and ${hi} comes later.`, `Later numbers are greater. So **${hi}** is greater.`),
        });
      }
      const same = a === b;
      const ans = a > b ? `More ${e1}` : b > a ? `More ${e2}` : 'The same';
      const order = [`More ${e1}`, `More ${e2}`, 'The same'];
      const wrongTag = (x: string) => (same || x === 'The same' ? 'match-one-to-one' : 'more-less-mixup');
      return mc('Which group has more?', ans, order.map((x) => (x === ans ? x : tag(x, wrongTag(x)))), {
        keep: true,
        visual: `<div class="col" style="gap:14px;align-items:center">${emo(e1, a, 10)}${emo(e2, b, 10)}</div>`,
        hint: 'Match them up, one top with one bottom. Are any left over?',
        explain: same
          ? steps(`The top row has ${a}. The bottom row has ${b} too.`, 'Every one has a partner. So they are **the same**.')
          : steps(`The top row has ${a}. The bottom row has ${b}.`, `${Math.max(a, b)} is more than ${Math.min(a, b)}. So the **${a > b ? 'top' : 'bottom'} row** has more.`),
      });
    },
  }),

  def({
    id: 'k-add',
    title: 'Putting Together: Addition',
    grade: 0,
    domain: 'ops',
    std: ['K.OA.A.1', 'K.OA.A.2'],
    prereqs: ['k-count'],
    related: ['k-decompose'],
    summary: 'Adding means joining groups and counting how many there are in all.',
    bigIdea: 'When we **put groups together**, the total gets bigger. That is addition.',
    hook: '🐸 Three frogs sit on a lily pad. Two more frogs hop on! How many frogs are on the lily pad now?',
    lenses: [
      story('The Lily Pad', 'Three frogs 🐸🐸🐸 are sitting. Two more hop on 🐸🐸. Now count them all: one, two, three, **four, five**. There are **5** frogs in all!'),
      hands('Join the Groups', 'Watch the two groups slide together in the playground. Change how many are in each group and count the total.', 0),
      visual('Hops on a Number Line', 'Start at 3 on the number line. Make **2 hops** forward. You land on **5**. Adding means moving forward.', 1),
      symbol('The Plus Sign', 'We write it like this: $3 + 2 = 5$.\n\nThe **+** means "put together" and **=** means "is the same as". Say it: "three plus two equals five."'),
    ],
    realWorld: ['Two scoops plus one more scoop of ice cream 🍨', 'Adding new crayons to your box', 'Counting all the kids who arrive at a party'],
    explore: [W('count', { mode: 'join', a: 3, b: 2 }), W('numberline', { mode: 'add', min: 0, max: 10, a: 3, b: 2 })],
    gen: (r, L) => {
      const max = L === 1 ? 5 : 10;
      const a = r.int(1, max - 1);
      const b = r.int(1, max - a);
      const s = a + b;
      const e = r.pick(FRUIT);
      const slips = [...tags('off-by-one', s - 1, s + 1), tag(Math.abs(a - b), 'wrong-operation')].filter((t) => (t.v as number) >= 0);
      if (L === 3) {
        const big = Math.max(a, b);
        const small = Math.min(a, b);
        return mc(`$${a} + ${b} = \\,?$`, s, [...slips, tag(s + 2, 'off-by-one')], {
          hint: `Start at the bigger number, ${big}. Count on ${small} more.`,
          explain: steps(`Start at ${big}. Count on ${small}: ${run(big + 1, s)}.`, `$${a} + ${b} = ${s}$, so the answer is **${s}**.`),
        });
      }
      const words = r.pick([`${a} ${e} and ${b} more ${e}. How many in all?`, `You have ${a} ${e}. You get ${b} more. How many now?`]);
      return mc(words, s, [...slips, ...tags('one-part-only', a, b)], {
        visual: emoGroups([[e, a], [e, b]]),
        hint: `Start with ${a}. Then count on ${b} more.`,
        explain: steps(`Start with ${a}.`, `Count on ${b} more: ${run(a + 1, s)}.`, `$${a} + ${b} = ${s}$. There are **${s}** in all.`),
      });
    },
  }),

  def({
    id: 'k-sub',
    title: 'Taking Away: Subtraction',
    grade: 0,
    domain: 'ops',
    std: ['K.OA.A.1', 'K.OA.A.2'],
    prereqs: ['k-count'],
    related: ['k-add'],
    summary: 'Subtracting means taking some away and counting how many are left.',
    bigIdea: 'When we **take some away**, fewer are left. That is subtraction.',
    hook: '🐦 Six birds sit on a fence. Two birds fly away! How many birds are still on the fence?',
    lenses: [
      story('Birds on a Fence', 'Six birds 🐦🐦🐦🐦🐦🐦 are on the fence. Two fly off. Cover them with your hand and count the rest: **four** birds are left.'),
      hands('Fly Away!', 'In the playground, tap **Take away** and watch objects fly off. Count what stays behind.', 0),
      visual('Hops Backward', 'Start at 6 on the number line. Hop **back** 2 times. You land on **4**. Subtracting means moving back.', 1),
      symbol('The Minus Sign', 'We write: $6 - 2 = 4$. The **−** means "take away." Say: "six minus two equals four."'),
    ],
    realWorld: ['Eating 2 of your 5 grapes 🍇', 'Giving a friend some of your blocks', 'Popping bubbles one by one'],
    explore: [W('count', { mode: 'takeaway', a: 6, b: 2 }), W('numberline', { mode: 'sub', min: 0, max: 10, a: 6, b: 2 })],
    gen: (r, L) => {
      const a = r.int(L === 1 ? 2 : 4, L === 1 ? 5 : 10);
      const b = r.int(1, a - 1);
      const d = a - b;
      const e = r.pick(['🐦', '🎈', '🍪', '🐟', '🌸', '🧁']);
      const slips = [...tags('off-by-one', d - 1, d + 1, d + 2, d + 3), tag(a + b, 'wrong-operation'), tag(b, 'other-part')].filter((t) => (t.v as number) >= 0);
      if (L === 3) {
        return mc(`$${a} - ${b} = \\,?$`, d, slips, {
          hint: `Start at ${a}. Count back ${b}.`,
          explain: steps(`Start at ${a}. Count back ${b}: ${run(a - 1, d)}.`, `$${a} - ${b} = ${d}$, so the answer is **${d}**.`),
        });
      }
      return mc(`There are ${a} ${e}. ${b} go away. How many are left?`, d, slips, {
        visual: emo(e, a, 5),
        hint: `Cover ${b} with your hand. Count the ones you can still see.`,
        explain: steps(`There are ${a}. Take away ${b}.`, `Count the ones left: ${run(1, d)}.`, `$${a} - ${b} = ${d}$. **${d}** are left.`),
      });
    },
  }),

  def({
    id: 'k-decompose',
    title: 'Number Bonds & Making 10',
    grade: 0,
    domain: 'ops',
    std: ['K.OA.A.3', 'K.OA.A.4'],
    prereqs: ['k-add', 'k-sub'],
    summary: 'Every number can be broken into parts. Find the partner that makes 10.',
    bigIdea: 'A number is made of **parts**: 7 is 5 and 2, or 4 and 3. The whole stays the same.',
    hook: '🧦 You have 7 socks to put in two drawers. How many ways can you split them? And how many more socks would make a full set of 10?',
    lenses: [
      story('Two Drawers', 'Seven socks can go 5 in one drawer and 2 in the other, or 4 and 3, or 6 and 1. The socks just move around: there are still **7**.'),
      hands('Break It Apart', 'Use the number bond. Slide to split the whole into two parts. Every split is a different way to make the same number.', 0),
      visual('Fill the Ten-Frame', 'A ten-frame has 10 spaces. If 6 are filled, count the **empty** spaces: 4. So **6 and 4 make 10**. These are "ten friends."', 1),
      symbol('Bonds as Sentences', 'The bond 7 → 5 and 2 can be written $5 + 2 = 7$ or $7 = 5 + 2$.\n\nTen friends: $1+9,\\ 2+8,\\ 3+7,\\ 4+6,\\ 5+5$.'),
    ],
    realWorld: ['Sharing 8 crackers between two plates', 'How many more stickers to fill a page of 10', 'Splitting toys between two boxes'],
    explore: [W('count', { mode: 'bonds', n: 7 }), W('count', { mode: 'tenframe', n: 6, make10: true }, '🔟 Make Ten')],
    gen: (r, L) => {
      // Answer by doing: add dots to a ten-frame to make a number.
      if (r.chance(0.4)) {
        const whole = L === 1 ? r.int(4, 7) : 10;
        // At least two dots to add, so "one short" is still a frame the learner can make.
        const part = r.int(1, whole - 2);
        const more = whole - part;
        return widgetQ(`There are **${part}** dots. Add dots to make **${whole}**.`, { w: 'frame', n: whole, frames: 1, given: part }, {
          wrong: [[{ n: whole - 1 }, 'off-by-one'], [{ n: part + part }, 'make10-counted-dots'], [{ n: part + whole }, 'whole-for-part']],
          hint: `Count the dots. Keep adding dots and counting until you say ${whole}.`,
          explain: steps(`There are ${part} dots.`, `Count on as you add: ${run(part + 1, whole)}.`, `${part} and **${more}** make ${whole}. So add ${more} dots.`),
        });
      }
      if (L >= 2 && r.chance(0.6)) {
        const n = r.int(1, 9);
        const m = 10 - n;
        return mc('How many more to make **10**?', m, [tag(n, 'make10-counted-dots'), ...tags('off-by-one', m - 1, m + 1), tag(10, 'whole-for-part')].filter((t) => (t.v as number) >= 0), {
          visual: tenFrame(n),
          hint: 'Count the empty boxes.',
          explain: steps(`The ten-frame has ${n} dots and ${m} empty boxes.`, `${n} and ${m} make 10. So **${m}** more make 10.`),
        });
      }
      const whole = r.int(3, L === 1 ? 6 : 10);
      const part = r.int(1, whole - 1);
      const m = whole - part;
      return mc(`**${whole}** is ${part} and __`, m, [tag(whole, 'whole-for-part'), tag(whole + part, 'wrong-operation'), tag(part, 'other-part'), ...tags('off-by-one', m - 1, m + 1)].filter((t) => (t.v as number) >= 0), {
        visual: emoGroups([['🔵', part], ['⚪', m]], ' '),
        hint: `Start at ${part}. Count up to ${whole}.`,
        explain: steps(`${whole} is ${part} and ${m}.`, `Check: $${part} + ${m} = ${whole}$. The missing part is **${m}**.`),
      });
    },
  }),

  def({
    id: 'k-fluency5',
    title: 'Quick Facts Within 5',
    grade: 0,
    domain: 'ops',
    std: ['K.OA.A.5'],
    prereqs: ['k-add', 'k-sub'],
    blitz: true,
    summary: 'Know small sums and differences by heart, as fast as saying your name.',
    bigIdea: 'Small facts become **automatic** with practice, which frees your brain for bigger puzzles.',
    hook: '⚡ Axi the owl-bot can answer 2 + 2 in a flash! With a little practice you can too. Ready for a speed game?',
    lenses: [
      story('Fingers Are Fast', 'Hold up 2 fingers on one hand and 3 on the other. Without counting one by one, you can **see** 5. Your hands are a built-in calculator!'),
      hands('Five-Frame Flash', 'In the playground ten-frame, watch numbers up to 5 appear. Try to say how many before you count.', 0),
      pattern('Turnaround Facts', 'Notice: $2 + 3 = 5$ and $3 + 2 = 5$. Switching the order gives the same answer! Learn one, get one free.'),
      symbol('The Facts Within 5', '$1+1=2,\\ 1+2=3,\\ 2+2=4,\\ 2+3=5,\\ 1+4=5$\n\n$5-1=4,\\ 5-2=3,\\ 4-2=2,\\ 3-1=2$'),
    ],
    realWorld: ['Quickly knowing you need 2 more chairs', 'Scoring points in a game', 'Counting fingers in a song 🖐️'],
    explore: [W('count', { mode: 'tenframe', n: 4, max: 5 }), W('numberline', { mode: 'add', min: 0, max: 5, a: 2, b: 3 })],
    gen: (r) => {
      if (r.chance(0.5)) {
        const a = r.int(0, 4);
        const b = r.int(0, 5 - a);
        const s = a + b;
        const big = Math.max(a, b);
        const small = Math.min(a, b);
        return mc(`$${a} + ${b} = \\,?$`, s, [...tags('off-by-one', s - 1, s + 1, s + 2), tag(Math.abs(a - b), 'wrong-operation')].filter((t) => (t.v as number) >= 0), {
          hint: small === 0 ? 'Adding 0 adds nothing.' : `Start at ${big}. Count on ${small}.`,
          explain: small === 0 ? steps(`Adding 0 adds nothing. The number stays ${big}.`, `$${a} + ${b} = ${s}$, so the answer is **${s}**.`) : steps(`Start at ${big}. Count on ${small}: ${run(big + 1, s)}.`, `$${a} + ${b} = ${s}$, so the answer is **${s}**.`),
        });
      }
      const a = r.int(1, 5);
      const b = r.int(0, a);
      const d = a - b;
      return mc(`$${a} - ${b} = \\,?$`, d, [...tags('off-by-one', d - 1, d + 1, d + 2), tag(a + b, 'wrong-operation')].filter((t) => (t.v as number) >= 0), {
        hint: b === 0 ? 'Taking away 0 takes nothing away.' : `Start at ${a}. Count back ${b}.`,
        explain: b === 0 ? steps(`Taking away 0 takes nothing away. The number stays ${a}.`, `$${a} - 0 = ${a}$, so the answer is **${a}**.`) : steps(`Start at ${a}. Count back ${b}: ${run(a - 1, d)}.`, `$${a} - ${b} = ${d}$, so the answer is **${d}**.`),
      });
    },
  }),

  def({
    id: 'k-teens',
    title: 'Teen Numbers: Ten and Some More',
    grade: 0,
    domain: 'number',
    std: ['K.NBT.A.1'],
    prereqs: ['k-count-20', 'k-decompose'],
    summary: 'Numbers 11–19 are made of one ten and some ones.',
    bigIdea: '**14** means one full group of ten plus four more ones.',
    hook: '🥚 Farmer Rosa packs eggs in cartons of 10. She has one full carton and 4 extra eggs. How many eggs is that?',
    lenses: [
      story('Egg Cartons', 'One full carton holds **10** eggs. Four more eggs sit beside it. Ten and four is **fourteen**. The "teen" in fourteen is a hint that a ten is hiding inside!'),
      hands('Build With a Ten Rod', 'In the 3D block builder, add one ten-rod and some single cubes. Watch the number change. Can you build 17?', 0),
      visual('Two Ten-Frames', 'Fill one ten-frame completely, then put some dots in a second frame. 10 + 3 = **13**.', 1),
      symbol('Tens and Ones', 'In **16**, the **1** stands for one ten and the **6** stands for six ones:\n\n$16 = 10 + 6$'),
    ],
    realWorld: ['A dozen-plus eggs in a carton', 'Fingers on two people’s hands plus a few toes', 'Bundles of 10 pencils plus some extras'],
    explore: [W('baseten', { value: 14, max: 99 }), W('count', { mode: 'teens', n: 13 }, '🔟 Ten-Frames')],
    gen: (r, L) => {
      // Answer by doing: build the teen number with base-ten blocks.
      if (r.chance(L === 1 ? 0.35 : 0.45)) {
        const o = r.int(1, 9);
        const t = 10 + o;
        return widgetQ(`Build **${t}** with blocks.`, { w: 'blocks', value: t, max: 99 }, {
          wrong: [[{ value: o }, 'teen-tens-ones'], [{ value: 20 + o }, 'teen-tens-ones'], [{ value: t + 1 }, 'count-twice'], [{ value: t - 1 }, 'count-skipped']],
          hint: 'A ten is one long block. How many ones go with it?',
          explain: steps(`${t} is 10 and ${o} more.`, `Take 1 ten block and ${o} one blocks.`, `1 ten and ${o} ones make **${t}**.`),
        });
      }
      const ones = r.int(1, 9);
      const n = 10 + ones;
      const countOn = steps('One full ten-frame is 10.', `Count on ${ones} more: ${run(11, n)}.`, `10 and ${ones} make **${n}**.`);
      if (L === 1)
        return mc(`10 and ${ones} make __`, n, [...tags('teen-tens-ones', ones, 20 + ones), tag(n + 1, 'count-twice'), tag(n - 1, 'count-skipped')], {
          visual: tenFrame(n),
          hint: 'The full ten-frame is 10. Count on from 10.',
          explain: countOn,
        });
      if (L === 2)
        return mc(`How many dots?`, n, [...countSlips(n, 10), tag(ones, 'teen-tens-ones')], {
          visual: tenFrame(n, '#a78bfa'),
          hint: 'The first ten-frame is full. Start at 10 and count on.',
          explain: countOn,
        });
      return mc(`**${n}** is one ten and how many ones?`, ones, [...tags('teen-tens-ones', n, 10, 1), tag(ones + 1, 'count-twice'), tag(ones - 1, 'count-skipped')].filter((t) => (t.v as number) >= 0), {
        hint: `${n} is 10 and some more. How many more than 10?`,
        explain: steps(`$${n} = 10 + ${ones}$.`, `The 1 means one ten. The ${ones} means ${ones} ones.`, `So there are **${ones}** ones.`),
      });
    },
  }),

  def({
    id: 'k-measure',
    title: 'Longer, Taller, Heavier',
    grade: 0,
    domain: 'meas',
    std: ['K.MD.A.1', 'K.MD.A.2'],
    prereqs: ['k-compare'],
    summary: 'Compare two objects to see which is longer, taller or heavier.',
    bigIdea: 'To compare lengths fairly, **line up the ends**. To compare weights, use a balance.',
    hook: '🐍 Two snakes want to know who is longer. And at the zoo, who is heavier: the elephant or the mouse? Let’s compare!',
    lenses: [
      story('The Snake Race', 'The snakes lie side by side, with their tails at the same starting line. The snake whose head reaches further is **longer**. If they started in different places, the race would not be fair!'),
      hands('Line Them Up', 'In the measuring lab, drag the objects so their ends line up. Which one is longer?', 0),
      visual('The Balance', 'On a balance, the **heavier** side goes **down**, and the lighter side goes up. If the sides are level, they weigh the same.', 1),
      symbol('Comparing Words', 'Length: **longer / shorter**. Height: **taller / shorter**. Weight: **heavier / lighter**. Always compare the **same kind** of thing.'),
    ],
    realWorld: ['Seeing who is taller against a door frame', 'Checking which bag of groceries is heavier', 'Picking the longer jump rope'],
    explore: [W('ruler', { mode: 'compare' }), W('ruler', { mode: 'weigh' }, '⚖️ Balance')],
    gen: (r, L) => {
      const pairs: [string, string, string, string, string][] = [
        ['🐘', 'elephant', '🐭', 'mouse', 'heavier'],
        ['🦒', 'giraffe', '🐶', 'dog', 'taller'],
        ['🚌', 'bus', '🚗', 'car', 'longer'],
        ['🍉', 'watermelon', '🍒', 'cherry', 'heavier'],
        ['🌳', 'tree', '🌷', 'tulip', 'taller'],
        ['🐍', 'snake', '🐛', 'caterpillar', 'longer'],
        ['🏠', 'house', '🐕', 'dog', 'taller'],
        ['🐋', 'whale', '🐟', 'fish', 'heavier'],
      ];
      const [big, bigName, small, smallName, word] = r.pick(pairs);
      if (L >= 2) {
        const a = r.int(2, 8);
        const b = r.int(2, 8) === a ? a + 1 : r.int(2, 9);
        const bar = (n: number, c: string) => `<div style="height:22px;width:${n * 28}px;border-radius:8px;background:${c};margin:6px 0"></div>`;
        const visual = `<div>${bar(a, '#f472b6')}${bar(b, '#60a5fa')}</div>`;
        const order = ['Pink', 'Blue', 'Same length'];
        const hint = 'Both ribbons start at the same line. Look where each one ends.';
        if (a === b)
          return mc('Which ribbon is longer?', 'Same length', order.map((x) => (x === 'Same length' ? x : tag(x, 'match-one-to-one'))), {
            keep: true,
            visual,
            hint,
            explain: steps('Both ribbons start at the same line.', 'They also end at the same place. So they are the **same length**.'),
          });
        const ask = r.pick(['longer', 'shorter'] as const);
        const ans = (ask === 'longer') === (a > b) ? 'Pink' : 'Blue';
        return mc(`Which ribbon is **${ask}**?`, ans, order.map((x) => (x === ans ? x : tag(x, x === 'Same length' ? 'match-one-to-one' : 'measure-opposite'))), {
          keep: true,
          visual,
          hint,
          explain: steps('Both ribbons start at the same line.', ask === 'longer' ? `The ${ans.toLowerCase()} ribbon reaches further.` : `The ${ans.toLowerCase()} ribbon stops first.`, `So the **${ans.toLowerCase()}** ribbon is ${ask}.`),
        });
      }
      const flip = r.chance(0.5);
      const opp = word === 'heavier' ? 'lighter' : 'shorter';
      const ask = flip ? opp : word;
      const picture = word === 'heavier' ? 'Imagine holding one in each hand. Which hand feels pulled down?' : word === 'taller' ? 'Imagine them standing side by side. Which one reaches higher?' : 'Imagine them lying side by side. Which one reaches further?';
      return mc(`Which is **${ask}**?`, flip ? small : big, [tag(flip ? big : small, 'measure-opposite')], {
        hint: picture,
        explain: steps(`The ${bigName} is ${word} than the ${smallName}.`, `So the ${flip ? smallName : bigName} is **${ask}**.`),
      });
    },
  }),

  def({
    id: 'k-sort',
    title: 'Sorting & Counting Groups',
    grade: 0,
    domain: 'data',
    std: ['K.MD.B.3'],
    prereqs: ['k-count'],
    summary: 'Sort objects into groups by color, shape or size, then count each group.',
    bigIdea: 'Sorting by a **rule** turns a messy pile into groups we can count and compare.',
    hook: '🧸 The toy box is a mess! Let’s sort the toys into groups so we can see which kind we have the most of.',
    lenses: [
      story('Tidy-Up Time', 'Put all the cars in one bin, all the balls in another, all the blocks in a third. Now count each bin. "We have 5 cars, 3 balls and 4 blocks. Cars win!"'),
      hands('Sort Them!', 'Drag each item into the group where it belongs. Choose a new sorting rule: color or shape.', 0),
      visual('Make a Picture Graph', 'Line up each group in a row. The longest row is the biggest group. This is the beginning of making **graphs**!'),
      symbol('Sorting Rules', 'A **rule** tells where each thing goes: "all red things," "all round things." Things that follow the rule go **in**; the rest go **out**.'),
    ],
    realWorld: ['Sorting laundry by color 👕', 'Putting crayons back by color', 'Sorting recycling: paper, plastic, cans'],
    explore: [W('venn', { mode: 'sort' })],
    gen: (r, L) => {
      const sets: [string, string, string, string][] = [
        ['🍎', 'apples', '🍌', 'bananas'],
        ['⭐', 'stars', '🌙', 'moons'],
        ['🚗', 'cars', '🚲', 'bikes'],
        ['🐶', 'dogs', '🐱', 'cats'],
        ['🔴', 'red dots', '🔵', 'blue dots'],
      ];
      const [a, aName, b, bName] = r.pick(sets);
      const na = r.int(2, L === 1 ? 5 : 8);
      const nb = r.int(1, L === 1 ? 5 : 8);
      const items = r.shuffle([...Array(na).fill(a), ...Array(nb).fill(b)]);
      const vis = `<div class="emo-grid" style="--per:${Math.min(7, items.length)}">${items.map((x) => `<span>${x}</span>`).join('')}</div>`;
      if (L === 3) {
        const [odd, oddName, color] = r.pick([['🍌', 'banana', 'yellow'], ['🥦', 'broccoli', 'green'], ['🫐', 'blueberry', 'blue']] as const);
        return mc('Sort by color. Which one does **not** belong with the red group?', odd, tags('sort-rule', '🍎', '🍓', '🍒'), {
          hint: 'Look at the color of each one. Is it red?',
          explain: steps('The apple, the strawberry and the cherry are red.', `The ${oddName} is ${color}. So the **${oddName}** does not belong.`),
        });
      }
      const askA = r.chance(0.5);
      const [ask, askName, n, other] = askA ? [a, aName, na, nb] : [b, bName, nb, na];
      return mc(`Sort and count. How many ${ask}?`, n, [...countSlips(n), ...tags('sort-rule', other, na + nb)], {
        visual: vis,
        hint: `Count only the ${askName}. Skip all the others.`,
        explain: steps(`Find the ${askName}. Count only them: ${run(1, n)}.`, `There are **${n}** ${askName}.`),
      });
    },
  }),

  def({
    id: 'k-shapes',
    title: 'Flat Shapes',
    grade: 0,
    domain: 'geo',
    std: ['K.G.A.1', 'K.G.A.2', 'K.G.A.3', 'K.G.B.4'],
    prereqs: [],
    summary: 'Name circles, triangles, squares, rectangles and hexagons, and describe their sides and corners.',
    bigIdea: 'A shape’s name depends on its **sides and corners**, not its size, color or which way it is turned.',
    hook: '🪁 A kite, a slice of pizza, a window, a stop sign… Shapes are hiding everywhere! Let’s go on a shape hunt.',
    lenses: [
      story('The Shape Hunt', 'A pizza slice is a **triangle**: 3 sides, 3 corners. A window is a **square** or **rectangle**: 4 sides, 4 corners. A clock face is a **circle**: no corners at all!'),
      hands('Count Sides and Corners', 'Tap a shape in the studio to light up its sides and corners. Turn it. Is it still the same shape?', 0),
      visual('Turned Shapes Are the Same Shape', 'A triangle standing on its point is still a triangle. Shapes keep their names when they turn, flip, grow or shrink.'),
      symbol('Shape Names', '- **Triangle**: 3 sides, 3 corners\n- **Square**: 4 equal sides, 4 square corners\n- **Rectangle**: 4 sides, 4 square corners\n- **Hexagon**: 6 sides, 6 corners\n- **Circle**: round, no sides, no corners'),
    ],
    realWorld: ['Stop signs are octagons 🛑', 'Honeycomb cells are hexagons 🐝', 'Wheels are circles 🚲'],
    explore: [W('shapes', { mode: 'identify' })],
    vocab: ['side', 'corner (vertex)', 'triangle', 'square', 'rectangle', 'circle', 'hexagon'],
    gen: (r, L) => {
      const names = ['circle', 'triangle', 'square', 'rectangle', 'hexagon', 'pentagon'];
      const sides: Record<string, number> = { triangle: 3, square: 4, rectangle: 4, hexagon: 6, pentagon: 5 };
      const looks: Record<string, string> = {
        circle: 'is round, with no sides and no corners',
        triangle: 'has 3 sides and 3 corners',
        square: 'has 4 sides that are all the same length',
        rectangle: 'has 4 sides: two long sides and two short sides',
        hexagon: 'has 6 sides and 6 corners',
      };
      if (L === 1) {
        const n = r.pick(names.slice(0, 5));
        return mc(`Which shape is a **${n}**?`, shapeSvg(n), others(names, n, 3).map((x) => tag(shapeSvg(x), 'shape-names')), {
          hint: n === 'circle' ? 'Look for the shape with no corners.' : `Count the sides of each shape. A ${n} ${looks[n]}.`,
          explain: steps(`A ${n} ${looks[n]}.`, `So the shape that ${looks[n]} is the **${n}**.`),
        });
      }
      const n = r.pick(['triangle', 'square', 'rectangle', 'hexagon', 'pentagon']);
      const s = sides[n];
      const ask = r.chance(0.5) ? 'sides' : 'corners';
      return mc(`How many **${ask}** does this shape have?`, s, tags('side-count', s - 1, s + 1, s + 2, s - 2).filter((t) => (t.v as number) >= 1), {
        visual: shapeSvg(n, '#60a5fa', 110),
        hint: `Start at one corner. Count each ${ask === 'sides' ? 'side' : 'corner'} as you go around.`,
        explain: steps(`Go around the shape and count: ${run(1, s)}.`, `A ${n} has ${s} sides and ${s} corners. The answer is **${s}**.`),
      });
    },
  }),

  def({
    id: 'k-shapes3d',
    title: 'Solid Shapes',
    grade: 0,
    domain: 'geo',
    std: ['K.G.A.2', 'K.G.A.3', 'K.G.B.4', 'K.G.B.5'],
    prereqs: ['k-shapes'],
    summary: 'Cubes, spheres, cylinders and cones are solid shapes you can hold.',
    bigIdea: '**Flat** shapes lie on paper; **solid** shapes take up space. Flat shapes appear on the faces of solids.',
    hook: '⚽ A ball, a dice, a soup can, an ice-cream cone… Can you guess which ones roll and which ones stack?',
    lenses: [
      story('Roll, Stack or Slide?', 'A **sphere** (ball) rolls every way. A **cube** (dice) stacks but cannot roll. A **cylinder** (can) rolls AND stacks. A **cone** rolls in a circle!'),
      hands('Spin the 3D Model', 'Drag to spin each solid in 3D. Count the flat faces. How many squares does a cube have?', 0),
      visual('Flat Faces', 'Look at a cylinder’s ends: **circles**. Look at a cube’s sides: **squares**. Solid shapes are built from flat shapes.'),
      symbol('Solid Shape Names', '- **Cube**: 6 square faces\n- **Sphere**: perfectly round\n- **Cylinder**: 2 circle faces and a curved side\n- **Cone**: 1 circle face and a point'),
    ],
    realWorld: ['Building towers with blocks (cubes)', 'Soup cans on a shelf (cylinders)', 'Party hats (cones) 🎉'],
    explore: [W('solids', { mode: 'explore', shapes: ['cube', 'sphere', 'cylinder', 'cone'] })],
    gen: (r, L) => {
      const items: [string, string, string][] = [
        ['⚽', 'ball', 'sphere'],
        ['🎲', 'dice', 'cube'],
        ['🥫', 'soup can', 'cylinder'],
        ['🍦', 'ice-cream cone', 'cone'],
        ['🌍', 'globe', 'sphere'],
        ['🎁', 'gift box', 'cube'],
        ['🔋', 'battery', 'cylinder'],
      ];
      const clue: Record<string, string> = {
        sphere: 'is round all over, with no flat faces',
        cube: 'has 6 flat square faces',
        cylinder: 'has 2 flat circle faces and a curved side',
        cone: 'has 1 flat circle face and a point',
      };
      const solids = ['sphere', 'cube', 'cylinder', 'cone'];
      const [obj, objName, shape] = r.pick(items);
      if (L === 3) {
        const [q, ans, hint, why] = r.pick([
          ['Which solid can roll **and** stack?', 'cylinder', 'Which solids roll? Which ones stack? Find one that does both.', 'It has a curved side, so it rolls. Its flat circle faces let it stack.'],
          ['Which solid has **6 square faces**?', 'cube', 'Count the flat faces of each solid. Which one has only squares?', 'A cube is shaped like a dice: 6 flat square faces.'],
          ['Which solid has **no flat faces** at all?', 'sphere', 'Which solid is round all over?', 'A sphere is round all over, like a ball. It has no flat faces.'],
        ] as const);
        return mc(q, ans, tags('solid-names', ...solids.filter((s) => s !== ans)), { hint, explain: steps(why, `The answer is **${ans}**.`) });
      }
      return mc(`What solid shape is this? ${obj}`, shape, tags('solid-names', ...others(solids, shape)), {
        hint: 'Does it roll? Does it have flat faces? What shape are the flat faces?',
        explain: steps(`${/^[aeiou]/.test(objName) ? 'An' : 'A'} ${objName} ${clue[shape]}.`, `So it is shaped like a **${shape}**.`),
      });
    },
  }),

  def({
    id: 'k-patterns',
    title: 'Repeating Patterns',
    grade: 0,
    domain: 'alg',
    std: ['K.OA (readiness)', 'MP.7'],
    prereqs: ['k-shapes'],
    summary: 'Find the part that repeats, then predict what comes next.',
    bigIdea: 'A pattern has a **core** that repeats. Knowing the core lets you predict the future: the first step toward algebra!',
    hook: '🎵 Clap, stomp, clap, stomp… what comes next? Patterns are in music, in clothes, and in the beads on a necklace!',
    lenses: [
      story('The Bead Necklace', 'Mia strings beads: 🔴🔵🔴🔵🔴🔵. The part that repeats is **🔴🔵**. So the next bead must be 🔴.'),
      hands('Build a Pattern', 'In the pattern builder, choose a core (like AB or ABC) and watch it repeat. Then guess the next tile before it appears.', 0),
      visual('Circle the Core', 'Draw a circle around the part that repeats: (🔺🟦)(🔺🟦)(🔺🟦). Each circle is the same, like copies with a stamp.'),
      pattern('Letters for Patterns', 'We can name patterns with letters: 🔴🔵🔴🔵 is an **AB** pattern. 🍎🍎🍌🍎🍎🍌 is an **AAB** pattern. The letters show the rule, whatever the pictures are.'),
    ],
    realWorld: ['Stripes on a shirt', 'Day, night, day, night', 'Clap-clap-stomp songs'],
    explore: [W('sequence', { mode: 'repeat', core: 'AB' })],
    gen: (r, L) => {
      const sets: [string, string][][] = [
        [['🔴', 'red'], ['🔵', 'blue'], ['🟢', 'green']],
        [['⭐', 'star'], ['🌙', 'moon'], ['☀️', 'sun']],
        [['🐶', 'dog'], ['🐱', 'cat'], ['🐭', 'mouse']],
        [['🔺', 'triangle'], ['🟦', 'square'], ['🟡', 'circle']],
      ];
      const set = r.pick(sets);
      const [a, b, c] = set.map((x) => x[0]);
      const name = (e: string) => set.find((x) => x[0] === e)![1];
      const cores = L === 1 ? [[a, b]] : L === 2 ? [[a, a, b], [a, b, b], [a, b, c]] : [[a, b, c], [a, a, b, b], [a, b, b, c]];
      const core = r.pick(cores);
      const len = core.length * 2 + r.int(1, core.length - 1);
      const seq = Array.from({ length: len }, (_, i) => core[i % core.length]);
      const ans = core[len % core.length];
      return mc(`What comes next?\n${seq.join(' ')} __`, ans, tags('pattern-core', ...[a, b, c].filter((x) => x !== ans)), {
        hint: 'Find the part that repeats. Say the pattern out loud.',
        explain: steps(`The part that repeats is: ${core.map(name).join(', ')}.`, `The pattern stops at ${name(seq[len - 1])}. Next comes **${name(ans)}** ${ans}.`),
      });
    },
  }),
];

export default concepts;
