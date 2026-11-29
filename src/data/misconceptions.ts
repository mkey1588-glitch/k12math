/**
 * Misconception catalog (Kindergarten–Grade 12).
 *
 * Each entry names a common faulty idea, describes it for adults, links it to
 * the concepts where it shows up, and gives a short message for the learner.
 * Multiple-choice generators tag a distractor with the misconception that
 * produces it (see `tag()` in src/challenges/problem.ts), and a learner who
 * picks that distractor sees the message. Messages for K–2 concepts are read
 * aloud to Explorers, so they use very short sentences. Messages for grades
 * 6–8 (Strategists) lean on models and checks; messages for grades 9–12
 * (Theorists) name the rule or definition and may use TeX.
 *
 * `npm run qa` checks that every concept id exists and that every tag a
 * generator uses is linked to that generator's concept here.
 */

interface Entry {
  /** Short name for adults (profile and teacher views). */
  name: string;
  /** What the learner is probably thinking, for adults. */
  desc: string;
  /** Concepts whose problems can surface this misconception. */
  concepts: string[];
  /** Targeted feedback shown (and, for Explorers, read aloud) after the wrong pick. */
  say: string;
}

export interface Misconception extends Entry {
  id: MisconceptionId;
}

const CATALOG = {
  /* ------------------------- counting & sequence ------------------------- */
  'count-skipped': {
    name: 'Skipped one while counting',
    desc: 'Misses an object when counting, so the total comes out too small (one-to-one correspondence slip).',
    concepts: ['k-count', 'k-sort', 'k-teens', 'g1-data', 'g1-placevalue', 'g2-placevalue', 'g2-money', 'g3-graphs'],
    say: 'Oops, one got missed. Touch each one as you count it.',
  },
  'count-twice': {
    name: 'Counted one twice',
    desc: 'Counts an object more than once, so the total comes out too big.',
    concepts: ['k-count', 'k-sort', 'k-teens', 'g1-data', 'g1-placevalue', 'g2-placevalue', 'g2-money', 'g3-graphs'],
    say: 'One got counted twice. Touch each one only once.',
  },
  'tenframe-counted-empty': {
    name: 'Counted the empty boxes',
    desc: 'Counts the empty cells of a ten-frame instead of the dots.',
    concepts: ['k-count'],
    say: 'Count only the dots. The empty boxes have no dots.',
  },
  'make10-counted-dots': {
    name: 'Counted the dots, not the gaps',
    desc: 'Asked how many more make 10, gives the number of dots instead of the empty boxes.',
    concepts: ['k-decompose'],
    say: 'That is how many dots there are. To make 10, count the empty boxes.',
  },
  'before-after': {
    name: 'Counted the wrong way',
    desc: 'Gives the number before when asked for the number after, or ten less when asked for ten more.',
    concepts: ['k-count', 'k-count-20', 'g1-count120', 'g2-skipcount', 'g2-addsub1000'],
    say: 'Check the direction. After and more mean count up. Before and less mean count down.',
  },
  'skipped-a-number': {
    name: 'Skipped a number',
    desc: 'Skips a number in the counting sequence or takes an extra jump, landing one step too far.',
    concepts: ['k-count', 'k-count-20', 'g1-count120', 'g2-skipcount'],
    say: 'That skips one. The next number is just one step more.',
  },
  'one-vs-ten': {
    name: 'Mixed up one more and ten more',
    desc: 'Changes the tens digit when the ones should change, or the ones digit when the tens should.',
    concepts: ['k-count-20', 'g1-count120', 'g1-add100', 'g2-addsub1000'],
    say: 'One more changes the ones digit. Ten more changes the tens digit.',
  },
  'ten-vs-hundred': {
    name: 'Mixed up ten more and a hundred more',
    desc: 'Changes the hundreds digit instead of the tens (or the reverse) when adding or subtracting 10 or 100.',
    concepts: ['g1-count120', 'g2-addsub1000', 'g2-skipcount'],
    say: 'Look at which place changes. Adding 10 changes the tens digit. Adding 100 changes the hundreds digit.',
  },
  'skip-by-one': {
    name: 'Counted by ones while skip counting',
    desc: 'Adds 1 instead of the jump size when continuing a skip-counting pattern.',
    concepts: ['k-count-20', 'g2-skipcount'],
    say: 'Skip counting adds the same jump every time, not just one.',
  },
  'teen-tens-ones': {
    name: 'Mixed up the ten and the ones',
    desc: 'Forgets the ten in a teen number, counts it twice, or gives the whole number when asked for the ones.',
    concepts: ['k-teens'],
    say: 'A teen number is one ten and some ones. 14 is 10 and 4 more.',
  },

  /* ------------------------------ comparing ------------------------------ */
  'more-less-mixup': {
    name: 'Mixed up more and fewer',
    desc: 'Picks the smaller amount when asked which is more or greater (or the reverse).',
    concepts: ['k-compare'],
    say: 'Check the word. More means the bigger group. It comes later when we count.',
  },
  'match-one-to-one': {
    name: 'Judged “the same” without matching',
    desc: 'Calls unequal groups the same, or calls matching groups different, without pairing them one to one.',
    concepts: ['k-compare', 'k-measure'],
    say: 'Match them up, one with one. Leftovers mean one group has more. No leftovers means the same.',
  },
  'measure-opposite': {
    name: 'Answered the opposite comparison',
    desc: 'Answers lighter for heavier, or shorter for longer.',
    concepts: ['k-measure'],
    say: 'Check the word in the question. Heavier sinks down. Longer reaches further.',
  },

  /* ------------------------- adding & subtracting ------------------------ */
  'off-by-one': {
    name: 'Counted one too many or too few',
    desc: 'When counting on or back, counts the starting number or one extra jump, so the answer is off by one.',
    concepts: ['k-add', 'k-sub', 'k-fluency5', 'k-decompose', 'g1-addsub20', 'g1-properties', 'g1-add100', 'g2-fluency20'],
    say: 'So close! Count the jumps again. Start from the next number, and make exactly that many jumps.',
  },
  'wrong-operation': {
    name: 'Added instead of subtracting (or the reverse)',
    desc: 'Uses the wrong operation: adds when things are taken away, or subtracts when groups are joined.',
    concepts: ['k-add', 'k-sub', 'k-fluency5', 'k-decompose', 'g1-addsub20', 'g2-fluency20'],
    say: 'Check the sign. Plus means put together. Minus means take away.',
  },
  'one-part-only': {
    name: 'Counted only one part',
    desc: 'Gives one of the parts instead of the total when joining two groups.',
    concepts: ['k-add'],
    say: 'That is only one group. Count both groups together.',
  },
  'whole-for-part': {
    name: 'Gave the whole instead of the missing part',
    desc: 'Answers with the whole number when asked for the missing part of a number bond.',
    concepts: ['k-decompose'],
    say: 'That is the whole. Find the part that goes with the other part to make it.',
  },
  'make-ten-pairs': {
    name: 'Mixed up the ten pairs',
    desc: 'Pairs numbers that do not add to 10 when looking for “ten friends”.',
    concepts: ['k-decompose', 'g1-properties'],
    say: 'Ten friends add up to 10, like 3 and 7, or 4 and 6. Add the pair to check.',
  },
  commutative: {
    name: 'Thinks order changes the answer',
    desc: 'Recomputes (and slips) when the order of addends or factors is switched, instead of reusing the known answer.',
    concepts: ['g1-properties', 'g3-multprops'],
    say: 'Switching the order does not change the answer. It is the same as the fact you were given.',
  },
  'equal-sign': {
    name: 'Reads = as “the answer comes next”',
    desc: 'Treats the equal sign as an instruction to compute rather than as “both sides have the same value”.',
    concepts: ['g1-equal'],
    say: 'The equal sign means both sides are worth the same. Work out each side and check that they match.',
  },

  /* ----------------------------- place value ----------------------------- */
  'place-value-swap': {
    name: 'Swapped the places',
    desc: 'Writes the digits in the wrong places, for example 3 tens and 5 ones as 53.',
    concepts: ['g1-placevalue', 'g2-placevalue'],
    say: 'Write the digits in place order: hundreds, then tens, then ones.',
  },
  'digit-not-value': {
    name: 'Gave the digit, not its value',
    desc: 'Names the digit instead of what it is worth in its place.',
    concepts: ['g1-placevalue', 'g2-placevalue', 'g4-placevalue'],
    say: 'That is just the digit. Its place tells what it is worth: a 4 in the tens place is worth 40.',
  },
  'place-shift': {
    name: 'Off by a place',
    desc: 'Gives a value ten times too big or too small because the places were counted wrong.',
    concepts: ['g1-placevalue', 'g2-placevalue', 'g4-placevalue'],
    say: 'Count the places from the right: ones, tens, hundreds, thousands. Each place is worth 10 times the place to its right.',
  },
  'sign-direction': {
    name: 'Flipped the comparison sign',
    desc: 'Writes < for “greater than” or > for “less than”.',
    concepts: ['g1-placevalue', 'g4-placevalue'],
    say: 'The open side of the sign faces the bigger number: 8 > 5 and 5 < 8.',
  },
  'compare-biggest-place': {
    name: 'Did not compare from the biggest place',
    desc: 'Compares from the right, or looks at one digit only, and calls different numbers equal.',
    concepts: ['g1-placevalue', 'g4-placevalue'],
    say: 'Start with the biggest place. If those digits match, move to the next place.',
  },

  'more-digits': {
    name: 'Compared the first digits only',
    desc: 'Orders numbers by their first digit, so 102 comes before 98, without noticing that a number with more digits is bigger.',
    concepts: ['g1-count120', 'g2-placevalue', 'g4-placevalue'],
    say: 'Count the digits first. A number with more digits is bigger: 102 is more than 98. If they have the same number of digits, compare from the left.',
  },

  /* ------------------------ measurement, time, money ----------------------- */
  'length-ends': {
    name: 'Compared the ends, not the lengths',
    desc: 'Orders objects by where their ends are, although they do not start at the same place.',
    concepts: ['g1-length'],
    say: 'Look where each ribbon starts too. Line them up at one end in your head. Then the one that reaches farthest is the longest.',
  },
  'ruler-count-marks': {
    name: 'Counted the marks, not the spaces',
    desc: 'Counts tick marks (starting at 1) instead of the spaces between them, so the length is off by one.',
    concepts: ['g1-length', 'g2-measure'],
    say: 'Count the spaces between the marks, starting at 0. Or read the number at the end of the bar.',
  },
  'unit-size': {
    name: 'Picked a unit of the wrong size',
    desc: 'Chooses a unit that is far too big or too small for the object (a pencil 18 meters long).',
    concepts: ['g2-measure'],
    say: 'Picture the unit. A centimeter is about as wide as your finger. A meter is about one big step.',
  },
  'unit-facts': {
    name: 'Mixed up unit facts',
    desc: 'Uses the wrong number of small units in a big unit, such as 10 inches in a foot.',
    concepts: ['g2-measure'],
    say: 'Each unit pair has its own number: 12 inches in a foot, 100 centimeters in a meter.',
  },
  'mass-volume-sense': {
    name: 'Mixed up metric mass or capacity units',
    desc: 'Confuses grams with kilograms, or milliliters with liters.',
    concepts: ['g3-massvol'],
    say: 'A gram is about a paper clip. A kilogram is about a big book. A liter fills a big water bottle. A milliliter is a few drops.',
  },
  'clock-hands-swap': {
    name: 'Swapped the clock hands',
    desc: 'Reads the hour hand as the minutes and the minute hand as the hour.',
    concepts: ['g1-time', 'g2-time'],
    say: 'The short hand tells the hour. The long hand tells the minutes.',
  },
  'clock-hour-past': {
    name: 'Read the next hour',
    desc: 'Names the hour the short hand is moving toward instead of the hour it has just passed.',
    concepts: ['g1-time', 'g2-time'],
    say: 'The short hand moves slowly from number to number. The hour is the number it has just passed.',
  },
  'clock-half-past': {
    name: 'Mixed up o’clock and half past',
    desc: 'Confuses the long hand on 12 (o’clock) with the long hand on 6 (half past).',
    concepts: ['g1-time'],
    say: 'Look at the long hand. On 12 means o’clock. On 6 means half past.',
  },
  'clock-count-fives': {
    name: 'Miscounted the minutes',
    desc: 'Counts the long hand’s numbers by ones instead of fives, or slips by one five.',
    concepts: ['g2-time'],
    say: 'Each number on the clock is 5 more minutes. Count by fives: 5, 10, 15, 20…',
  },
  'am-pm': {
    name: 'Mixed up a.m. and p.m.',
    desc: 'Confuses morning (a.m.) with afternoon and evening (p.m.).',
    concepts: ['g2-time'],
    say: 'a.m. is the morning, before noon. p.m. is after noon: the afternoon and evening.',
  },
  'elapsed-time': {
    name: 'Slipped counting elapsed time',
    desc: 'Miscounts minutes across the hour, adds an extra hour, or treats an hour as 100 minutes.',
    concepts: ['g3-time'],
    say: 'Count on in jumps: first to the next hour, then the extra minutes. An hour has 60 minutes.',
  },
  'coins-as-ones': {
    name: 'Counted coins, not their values',
    desc: 'Counts how many coins there are instead of adding what each coin is worth.',
    concepts: ['g2-money'],
    say: 'Each coin has a value. A quarter is 25¢, a dime is 10¢, a nickel is 5¢ and a penny is 1¢. Add the values.',
  },
  'coin-size-value': {
    name: 'Thought bigger coins are worth more',
    desc: 'Values a nickel more than a dime because the nickel is bigger.',
    concepts: ['g2-money'],
    say: 'Size can trick you! A dime is small but worth 10¢. A nickel is bigger but worth only 5¢.',
  },
  'change-is-price': {
    name: 'Gave the price, not the change',
    desc: 'Answers with what the item costs instead of the money given back.',
    concepts: ['g2-money'],
    say: 'That is the price. Change is what you get back: count up from the price to 100¢.',
  },
  'count-up-slip': {
    name: 'Slipped while counting up',
    desc: 'Miscounts when counting up from the price to the amount paid.',
    concepts: ['g2-money'],
    say: 'Count up in easy jumps: first to the next ten, then by tens to 100¢.',
  },

  /* -------------------------------- shapes ------------------------------- */
  'shape-names': {
    name: 'Mixed up shape names',
    desc: 'Names a shape by guessing instead of counting its sides and corners.',
    concepts: ['k-shapes', 'g1-shapes', 'g2-shapes'],
    say: 'Count the sides. 3 sides is a triangle. 4 sides is a square or rectangle. 5 is a pentagon. 6 is a hexagon.',
  },
  'side-count': {
    name: 'Miscounted sides or corners',
    desc: 'Counts a side or corner twice, or misses one.',
    concepts: ['k-shapes', 'g1-shapes', 'g2-shapes'],
    say: 'Start at one corner. Touch each side as you go around, and stop when you get back.',
  },
  'non-defining-attribute': {
    name: 'Used color or size to name a shape',
    desc: 'Thinks color, size or which way a shape points decides what the shape is.',
    concepts: ['g1-shapes'],
    say: 'Color, size and turning do not change a shape’s name. Only the sides and corners matter.',
  },
  'compose-shapes': {
    name: 'Mixed up what shapes make together',
    desc: 'Predicts the wrong shape when smaller shapes are put together.',
    concepts: ['g1-shapes'],
    say: 'Picture the pieces side by side. Then count the sides of the new outline.',
  },
  'solid-names': {
    name: 'Mixed up solid shapes',
    desc: 'Confuses spheres, cubes, cylinders and cones.',
    concepts: ['k-shapes3d'],
    say: 'Look at the faces. A sphere is round all over. A cube has 6 square faces. A cylinder has 2 circle faces. A cone has 1 circle and a point.',
  },
  'quad-hierarchy': {
    name: 'Thinks shape families do not overlap',
    desc: 'Believes a square is not a rectangle or a rhombus, as if each quadrilateral had only one name.',
    concepts: ['g3-quadrilaterals', 'g5-shapes'],
    say: 'Shape families overlap. A square has 4 right angles, so it is a rectangle. It has 4 equal sides, so it is a rhombus too.',
  },
  'quad-names': {
    name: 'Mixed up quadrilateral names',
    desc: 'Confuses square, rectangle, rhombus, trapezoid and kite.',
    concepts: ['g3-quadrilaterals', 'g5-shapes'],
    say: 'Each name is a set of clues: equal sides? right angles? parallel sides? Check every clue.',
  },
  'triangle-names': {
    name: 'Mixed up triangle names',
    desc: 'Confuses the names by sides (scalene, isosceles, equilateral) and by angles (acute, right, obtuse).',
    concepts: ['g5-shapes'],
    say: 'Sides give one name: all different is scalene, two equal is isosceles, all equal is equilateral. Angles give another: one 90° angle makes a right triangle.',
  },
  'protractor-scale': {
    name: 'Read the other protractor scale',
    desc: 'Reads the inner scale instead of the outer one (or the reverse), so the angle comes out as 180° minus the right size.',
    concepts: ['g4-angles'],
    say: 'Start from the arm on 0°. Follow the scale that starts at 0 on that arm, and count up from there.',
  },
  'angle-types': {
    name: 'Mixed up angle types',
    desc: 'Confuses acute, right, obtuse and straight angles.',
    concepts: ['g4-angles', 'g4-lines'],
    say: 'Compare with a square corner, 90°. Smaller is acute. Exactly 90° is right. Bigger is obtuse. 180° is a straight line.',
  },
  'line-words': {
    name: 'Mixed up line words',
    desc: 'Confuses parallel and perpendicular, or lines, rays and segments.',
    concepts: ['g4-lines'],
    say: 'Parallel lines never meet. Perpendicular lines meet at a square corner. A segment has two endpoints; a ray has one.',
  },
  'count-pairs': {
    name: 'Counted sides instead of pairs',
    desc: 'Counts single sides or corners when the question asks about pairs or right angles.',
    concepts: ['g4-lines'],
    say: 'Count what the question asks for. A pair of parallel sides is two opposite sides that never meet.',
  },
  'symmetry-fold': {
    name: 'Picked halves that do not match',
    desc: 'Chooses a shape or letter whose two halves would not land on each other when folded.',
    concepts: ['g4-symmetry'],
    say: 'Imagine folding it. A line of symmetry makes the two halves land exactly on each other, like a mirror.',
  },
  'rotation-not-reflection': {
    name: 'Turning symmetry is not mirror symmetry',
    desc: 'Thinks a letter that looks the same after a half-turn (S, Z, N) has a line of symmetry.',
    concepts: ['g4-symmetry'],
    say: 'S and Z look the same when you turn them, but no fold makes their halves match. Turning is not folding.',
  },
  'symmetry-count': {
    name: 'Missed or invented lines of symmetry',
    desc: 'Finds only the up-down or left-right fold, or counts diagonals that do not work.',
    concepts: ['g4-symmetry'],
    say: 'Test every fold. A regular shape has one line of symmetry for each side. A rectangle folds evenly only across its middles, not on its diagonals.',
  },

  /* ------------------------------ fractions ------------------------------ */
  'fraction-names': {
    name: 'Mixed up fraction names',
    desc: 'Names equal pieces with the wrong unit fraction, such as calling fourths halves.',
    concepts: ['g1-halves', 'g2-fractions'],
    say: 'Count the equal pieces. 2 pieces are halves. 3 are thirds. 4 are fourths.',
  },
  'bigger-denominator': {
    name: 'Bigger bottom number means a bigger piece',
    desc: 'Thinks 1/4 is more than 1/2 because 4 is more than 2.',
    concepts: ['g1-halves', 'g2-fractions', 'g3-fraceq', 'g4-fraceq'],
    say: 'More pieces means smaller pieces. Cut the same pizza into 4, and each piece is smaller than a half.',
  },
  'same-count-equal': {
    name: 'Same number of pieces means equal',
    desc: 'Thinks fractions with the same numerator are equal (1/2 and 1/4 are “both one piece”).',
    concepts: ['g1-halves', 'g2-fractions', 'g3-fraceq'],
    say: 'Both have the same number of pieces, but the pieces are not the same size. Compare how big the pieces are.',
  },
  'same-size-equal': {
    name: 'Same-size pieces means equal',
    desc: 'Calls fractions with the same denominator equal without comparing how many pieces each has.',
    concepts: ['g3-fraceq'],
    say: 'The pieces are the same size, so count them. More pieces of the same size is more.',
  },
  'whole-count': {
    name: 'Lost track of how many pieces make a whole',
    desc: 'Does not connect the denominator with the number of unit pieces that make one whole.',
    concepts: ['g1-halves', 'g2-fractions', 'g3-fracline'],
    say: 'Count the equal pieces in the whole: 2 halves, 3 thirds or 4 fourths make one whole.',
  },
  'fraction-flip': {
    name: 'Flipped the fraction',
    desc: 'Writes all the parts over the shaded parts (d/n) instead of shaded over all (n/d).',
    concepts: ['g3-unitfrac'],
    say: 'The bottom number counts all the equal parts. The top number counts the shaded parts.',
  },
  'part-to-part': {
    name: 'Compared shaded to unshaded',
    desc: 'Uses the unshaded parts as the denominator (part-to-part) instead of all the parts.',
    concepts: ['g3-unitfrac'],
    say: 'The bottom number is all the parts, shaded and unshaded together.',
  },
  'other-part': {
    name: 'Named the other part',
    desc: 'Gives the shaded fraction when asked for the unshaded part, or the reverse.',
    concepts: ['k-sub', 'k-decompose', 'g1-halves', 'g2-fractions', 'g3-unitfrac', 'g6-percent'],
    say: 'Read the question again. Count only the parts it asks about.',
  },
  'numerator-counts': {
    name: 'Lost track of what the top number counts',
    desc: 'Does not see n/d as n copies of the unit fraction 1/d.',
    concepts: ['g3-unitfrac', 'g3-fracline'],
    say: 'The top number counts the pieces: 3/8 means 3 pieces, each one 1/8.',
  },
  'line-count-marks': {
    name: 'Counted the marks, not the jumps',
    desc: 'Counts the tick marks on a number line (often calling 0 “one”) instead of the equal jumps between them, so a fraction lands one jump off.',
    concepts: ['g3-fracline'],
    say: 'Count the jumps between the marks, starting from 0. Each jump is one equal part, and the mark where you stop is the fraction.',
  },
  'fraction-as-whole': {
    name: 'Read a fraction as a whole number',
    desc: 'Places a/b at the whole number a or b, reading one part of the fraction on its own.',
    concepts: ['g3-fracline'],
    say: 'A fraction is one number. 3/4 means 3 jumps of 1/4 from 0, so it sits between 0 and 1, not at 3.',
  },
  'line-whole-is-line': {
    name: 'Used the whole line as one whole',
    desc: 'On a line from 0 to 2, treats the full line as one whole, so 3/4 lands at 1½.',
    concepts: ['g3-fracline'],
    say: 'One whole is the space from 0 to 1, not the whole line. Cut 0 to 1 into equal jumps and count from 0.',
  },
  'line-from-end': {
    name: 'Counted from the wrong end',
    desc: 'Counts the jumps back from 1 (or from the end of the line) instead of forward from 0.',
    concepts: ['g3-fracline'],
    say: 'Fractions are measured from 0. Start at 0 and jump to the right.',
  },
  'equiv-add': {
    name: 'Added to make an equal fraction',
    desc: 'Thinks adding the same number to the top and bottom keeps a fraction the same (1/2 = 3/4).',
    concepts: ['g3-fraceq', 'g4-fraceq'],
    say: 'To make an equal fraction, multiply the top and the bottom by the same number. Adding changes the size.',
  },
  'equiv-one-part': {
    name: 'Changed only the top or only the bottom',
    desc: 'Scales just one part of a fraction when renaming or simplifying it.',
    concepts: ['g3-fraceq', 'g4-fraceq'],
    say: 'Whatever you do to the bottom, do to the top too. Multiply or divide both by the same number.',
  },
  'numerator-compare': {
    name: 'Compared only the top numbers',
    desc: 'Picks the fraction with the bigger numerator without checking the size of the pieces.',
    concepts: ['g4-fraceq'],
    say: 'Tops can be compared only when the pieces are the same size. Rename to the same bottom number first.',
  },
  'add-denominators': {
    name: 'Added the bottoms too',
    desc: 'Adds numerators and denominators: 1/4 + 2/4 = 3/8.',
    concepts: ['g4-fracadd', 'g5-fracadd'],
    say: 'It looks like you added the bottom numbers too. The bottom tells the size of the pieces, and adding does not change their size. Add only the tops.',
  },
  'fraction-op-mixup': {
    name: 'Used the wrong operation on fractions',
    desc: 'Multiplies when adding fractions, or adds tops and bottoms when multiplying.',
    concepts: ['g4-fracadd', 'g4-fracmult', 'g5-fracmult'],
    say: 'Check the sign. To add same-size pieces, add the tops. To multiply fractions, multiply top × top and bottom × bottom.',
  },
  'mult-whole-both': {
    name: 'Multiplied the top and the bottom by the whole number',
    desc: 'Computes 3 × 2/5 as 6/15, scaling the denominator as well.',
    concepts: ['g4-fracmult'],
    say: '3 × 2/5 means 3 groups of 2 fifths, which is 6 fifths. The pieces are still fifths, so the bottom stays the same.',
  },
  'common-denominator-tops': {
    name: 'Renamed the bottoms but not the tops',
    desc: 'Finds a common denominator but adds the original numerators without renaming them.',
    concepts: ['g5-fracadd'],
    say: 'When you change the bottom number, change the top too. Rename each fraction first, then add the tops.',
  },
  'mult-cross': {
    name: 'Flipped a fraction when multiplying',
    desc: 'Cross-multiplies or inverts a fraction when multiplying, mixing up the rule for dividing.',
    concepts: ['g5-fracmult'],
    say: 'To multiply fractions, multiply top × top and bottom × bottom. Flipping is only for dividing.',
  },
  'mult-makes-bigger': {
    name: 'Multiplying always makes bigger',
    desc: 'Expects n × (a fraction less than 1) to be bigger than n.',
    concepts: ['g5-fracmult'],
    say: 'Multiplying by a fraction less than 1 takes only part of the number, so the answer is smaller.',
  },
  'fraction-makes-smaller': {
    name: 'Multiplying by a fraction always makes smaller',
    desc: 'Expects n × (a fraction greater than 1, such as 5/4) to be smaller than n.',
    concepts: ['g5-fracmult'],
    say: 'Look at the fraction. If it is more than 1, like 5/4, the answer is bigger than the number. If it is less than 1, the answer is smaller.',
  },
  'fraction-div-direction': {
    name: 'Mixed up dividing a fraction by a whole number',
    desc: 'Multiplies the fraction, or adds to the denominator, instead of splitting each piece into n parts.',
    concepts: ['g5-fracdiv'],
    say: 'Dividing 1/4 by 2 splits each fourth into 2 smaller pieces: 1/8. The bottom number gets that many times bigger.',
  },
  'share-as-fraction': {
    name: 'Flipped the sharing fraction',
    desc: 'Writes sharers over things (b/a) when a things are shared by b people.',
    concepts: ['g5-fracdiv-interp'],
    say: 'When a things are shared by b people, each gets a/b: the things go on top, the people go on the bottom.',
  },
  'improper-between': {
    name: 'Misplaced an improper fraction',
    desc: 'Cannot tell which two whole numbers an improper fraction lies between.',
    concepts: ['g5-fracdiv-interp'],
    say: 'Divide the top by the bottom. The whole-number part and the next whole number are the two neighbors.',
  },

  /* ------------------------------- decimals ------------------------------ */
  'decimal-longer-bigger': {
    name: 'Longer decimals are bigger',
    desc: 'Thinks 0.25 > 0.3 because it has more digits.',
    concepts: ['g4-decimals', 'g5-decimals'],
    say: 'More digits does not mean bigger. Compare the tenths first: 0.3 has 3 tenths, but 0.25 has only 2.',
  },
  'decimal-shorter-bigger': {
    name: 'Shorter decimals are bigger',
    desc: 'Thinks a number with fewer decimal places is bigger because tenths are bigger than hundredths.',
    concepts: ['g4-decimals', 'g5-decimals'],
    say: 'Give both numbers the same number of places: 0.4 is 0.40, so compare 0.40 with 0.45.',
  },
  'decimal-place-value': {
    name: 'Put the digits in the wrong decimal place',
    desc: 'Writes 7/100 as 0.7 or 0.007, or drops the decimal point.',
    concepts: ['g4-decimals'],
    say: 'Hundredths use two places after the point: 7/100 is 0.07, and 45/100 is 0.45.',
  },

  /* ------------------------ multiplying & dividing ----------------------- */
  'mult-as-add': {
    name: 'Added instead of multiplying',
    desc: 'Treats a × b as a + b.',
    concepts: ['g3-mult', 'g3-facts', 'g3-area', 'g5-orderops'],
    say: 'Times means equal groups. 4 × 3 is 4 groups of 3: 3 + 3 + 3 + 3.',
  },
  'digits-side-by-side': {
    name: 'Wrote the digits side by side',
    desc: 'Writes the two factors next to each other (4 × 5 → 45).',
    concepts: ['g3-mult'],
    say: 'Putting the digits side by side makes a new number. 4 × 5 means 4 groups of 5.',
  },
  'fact-neighbor': {
    name: 'One group too many or too few',
    desc: 'Lands on a neighboring multiple: the product is one group off.',
    concepts: ['g3-mult', 'g3-facts', 'g3-multprops', 'g3-mult10', 'g3-area'],
    say: 'That is one group off. Count the groups again, or start from a fact you know and add or take away one group.',
  },
  'div-fact-neighbor': {
    name: 'Division slip',
    desc: 'Picks a quotient one away from the answer.',
    concepts: ['g3-div', 'g3-facts'],
    say: 'Check with multiplication: does the number of groups times your answer make the total?',
  },
  'operation-choice': {
    name: 'Chose the wrong operation for the story',
    desc: 'Adds or subtracts when the situation calls for multiplying or dividing (or the reverse).',
    concepts: ['g3-div', 'g3-mult', 'g4-multcompare', 'g5-fracdiv-interp'],
    say: 'Think about the story. Equal groups mean multiply. Sharing equally means divide.',
  },
  'mult10-zeros': {
    name: 'Lost or added a zero',
    desc: 'Multiplies by a multiple of 10 but drops the zero or adds an extra one.',
    concepts: ['g3-mult10'],
    say: 'Use the basic fact, then remember the tens: 3 × 40 is 3 × 4 tens = 12 tens = 120.',
  },
  'distribute-one-part': {
    name: 'Multiplied only one part',
    desc: 'Breaks a factor into parts but multiplies only one of them, for example 6 × (5 + 2) as 6 × 5 + 2.',
    concepts: ['g3-multprops'],
    say: 'When you break a factor into parts, multiply every part: 6 × 7 = 6 × 5 + 6 × 2.',
  },
  'division-steps': {
    name: 'Long-division steps out of order',
    desc: 'Subtracts before multiplying, or brings down a digit before finishing a round of long division.',
    concepts: ['g4-longdiv'],
    say: 'Each round of long division goes: divide, multiply, subtract, then bring down the next digit.',
  },
  'order-ops-left-right': {
    name: 'Worked left to right',
    desc: 'Does the operations in reading order instead of multiplying and dividing first.',
    concepts: ['g5-orderops'],
    say: 'Multiply and divide before you add and subtract, unless parentheses say otherwise.',
  },
  'round-direction': {
    name: 'Rounded the wrong way',
    desc: 'Rounds down when the next digit is 5 or more, or up when it is 4 or less.',
    concepts: ['g3-rounding', 'g3-twostep', 'g4-placevalue', 'g5-decimals'],
    say: 'Look at the digit just to the right. 5 or more rounds up. 4 or less rounds down.',
  },
  'round-place': {
    name: 'Rounded to the wrong place',
    desc: 'Rounds to a different place than asked, or leaves the number unrounded.',
    concepts: ['g3-rounding', 'g3-twostep', 'g4-placevalue', 'g5-decimals'],
    say: 'Round to the place the question asks for. The nearest ten ends in 0; the nearest hundred ends in 00.',
  },
  'estimate-exact': {
    name: 'Did not round before estimating',
    desc: 'Works with the exact numbers when the question asks to round first.',
    concepts: ['g3-twostep'],
    say: 'Round each number first, then add the rounded numbers. That is what makes an estimate quick.',
  },
  'pattern-rule': {
    name: 'Checked the rule on one step only',
    desc: 'Picks a rule that fits the first pair of terms but not the rest.',
    concepts: ['g3-patterns', 'g4-patterns', 'g5-patterns'],
    say: 'Test the rule on every step of the pattern, not just the first one.',
  },
  'add-vs-multiply-rule': {
    name: 'Mixed up adding and multiplying rules',
    desc: 'Calls a pattern with a constant difference a “multiply” rule, or the reverse.',
    concepts: ['g3-patterns', 'g5-patterns'],
    say: 'If the jump is the same every time, the rule adds. A multiplying rule makes the jumps grow.',
  },
  'factor-multiple': {
    name: 'Mixed up factors and multiples',
    desc: 'Picks a multiple when asked for a factor, or the reverse.',
    concepts: ['g4-factors'],
    say: 'A factor divides the number with nothing left over, so it is never bigger than the number. A multiple comes from multiplying it.',
  },
  'odd-is-prime': {
    name: 'Odd means prime',
    desc: 'Thinks every odd number is prime (9, 15, 21…).',
    concepts: ['g4-factors'],
    say: 'Odd is not the same as prime. 9 = 3 × 3, so 9 has more than two factors.',
  },
  'prime-definition': {
    name: 'Fuzzy on what prime means',
    desc: 'Picks a number that has more than two factors.',
    concepts: ['g4-factors'],
    say: 'A prime has exactly two factors: 1 and itself. Try dividing by 2, 3, 5 and 7.',
  },
  'times-as-many-add': {
    name: 'Added for “times as many”',
    desc: 'Treats “k times as many” as “k more”, or divides when it should multiply.',
    concepts: ['g4-multcompare'],
    say: 'Times as many means multiply. 3 times as many as 5 is 3 × 5, not 3 + 5.',
  },
  'parity-rule': {
    name: 'Mixed up odd and even patterns',
    desc: 'Does not see that adding an even number keeps odd or even, and adding an odd number switches it.',
    concepts: ['g4-patterns'],
    say: 'Adding an even number keeps odd as odd and even as even. Adding an odd number switches them.',
  },
  'array-rows-cols': {
    name: 'Rows and columns swapped',
    desc: 'Builds an array turned around: as many rows as there should be in each row.',
    concepts: ['g2-evenodd', 'g4-factors'],
    say: 'Rows go across. Each number you add is one row: 3 + 3 + 3 + 3 is 4 rows with 3 in each row.',
  },
  'even-odd': {
    name: 'Mixed up even and odd',
    desc: 'Calls a number even or odd without pairing objects or checking the ones digit.',
    concepts: ['g2-evenodd'],
    say: 'Pair them up. If one is left over, the number is odd. Or check the ones digit: 0, 2, 4, 6 and 8 are even.',
  },

  /* ---------------------------- data & graphs ---------------------------- */
  'picture-key': {
    name: 'Ignored the graph key',
    desc: 'Counts each picture as one when each picture stands for several.',
    concepts: ['g3-graphs'],
    say: 'Check the key. Each picture stands for more than one, so skip count by the key.',
  },
  'bar-reading': {
    name: 'Misread the bar',
    desc: 'Reads the height from a neighboring gridline instead of following the top of the bar across.',
    concepts: ['g2-graphs'],
    say: 'Put your finger on the top of the bar. Slide it straight across to the numbers on the side.',
  },

  /* ----------------------- geometry & measurement 3–5 --------------------- */
  'perimeter-half': {
    name: 'Added only two sides',
    desc: 'Adds the length and the width once for the perimeter, so it comes out half as big.',
    concepts: ['g3-perimeter', 'g4-areaperim'],
    say: 'Perimeter goes all the way around: two lengths and two widths. Add all four sides.',
  },
  'area-perimeter': {
    name: 'Mixed up area and perimeter',
    desc: 'Finds the distance around when the question asks for the space inside, or the reverse.',
    concepts: ['g3-area', 'g3-perimeter', 'g4-areaperim'],
    say: 'Area counts the squares inside. Perimeter is the distance around the edge.',
  },
  'coord-swap': {
    name: 'Swapped the coordinates',
    desc: 'Writes (up, across) instead of (across, up).',
    concepts: ['g5-coord', 'g5-patterns', 'g6-coord4'],
    say: 'Go across first, then up. The first number tells how far right; the second tells how far up.',
  },
  'coord-direction': {
    name: 'Moved the wrong way on the grid',
    desc: 'Adds when moving left or down, or subtracts when moving right or up.',
    concepts: ['g5-coord'],
    say: 'Moving right adds to the first number. Moving down takes away from the second number.',
  },
  'grid-count': {
    name: 'Miscounted the grid',
    desc: 'Counts grid lines instead of the spaces between them, so a coordinate comes out one too big or too small.',
    concepts: ['g5-coord'],
    say: 'Count the jumps from the origin, not the lines. Each jump to the next line is one unit.',
  },
  'sort-rule': {
    name: 'Did not use the sorting rule',
    desc: 'Picks an item that does follow the sorting rule when asked which one does not.',
    concepts: ['k-sort'],
    say: 'Check the rule for each one. Only things that follow the rule belong in the group.',
  },
  'pattern-core': {
    name: 'Lost track of the repeating part',
    desc: 'Continues a repeating pattern from the wrong place in its core.',
    concepts: ['k-patterns'],
    say: 'Find the part that repeats. Say the pattern out loud, then keep going from where it stops.',
  },

  /* ===================== Grades 6–12 (Strategist, Theorist) ===================== */

  /* ------------------------ ratios, rates & percents ---------------------- */
  'ratio-add-same': {
    name: 'Added the same amount to both parts',
    desc: 'Builds an “equivalent” ratio by adding the same number to both parts instead of multiplying them.',
    concepts: ['g6-ratios'],
    say: 'Equivalent ratios multiply both parts by the same number. Adding changes the mix: 2 : 5 and 4 : 7 taste different, but 2 : 5 and 4 : 10 taste the same.',
  },
  'ratio-order': {
    name: 'Reversed the ratio',
    desc: 'Writes the quantities in the opposite order from the one asked for (girls : boys for boys : girls).',
    concepts: ['g6-ratios'],
    say: 'Order matters in a ratio. “Boys to girls” puts the number of boys first.',
  },
  'ratio-scale-one-part': {
    name: 'Scaled only one part',
    desc: 'Multiplies one part of the ratio but adds to (or leaves) the other.',
    concepts: ['g6-ratios'],
    say: 'Do the same thing to both parts. If one part is multiplied by 3, the other must be multiplied by 3 too.',
  },
  'unit-rate-total': {
    name: 'Compared totals instead of unit rates',
    desc: 'Picks a deal by its total price or pack size without finding the price for one item.',
    concepts: ['g6-rates'],
    say: 'To compare deals, find the price of one item: divide each price by its count. The lower unit price is the better deal.',
  },
  'percent-change-base': {
    name: 'Percent change from the wrong base',
    desc: 'Divides the change by the new amount instead of the original amount.',
    concepts: ['g7-percent'],
    say: 'Percent change compares the change with the original amount. Divide by the old value, not the new one.',
  },
  'percent-change-difference': {
    name: 'Used the amount of change as the percent',
    desc: 'Reports the dollar change itself as a percent (a $10 rise called 10%).',
    concepts: ['g7-percent'],
    say: 'A change of \\$10 is not automatically 10%. Divide the change by the original amount, then multiply by 100.',
  },
  'percent-change-ratio': {
    name: 'Gave the new amount as a percent of the old',
    desc: 'Confuses “the new price is 125% of the old” with “a 125% increase”.',
    concepts: ['g7-percent'],
    say: 'New ÷ old tells what percent of the old price you pay now. The change is that minus 100%: 125% of the old price is a 25% increase, and 75% of it is a 25% decrease.',
  },
  'linear-not-proportional': {
    name: 'Called a constant change proportional',
    desc: 'Sees y growing by the same amount each step and calls it proportional, missing the added constant (the line does not pass through the origin).',
    concepts: ['g7-proportional'],
    say: 'A steady change is not enough. Proportional also means y ÷ x is the same in every row, so the graph passes through (0, 0).',
  },
  'proportional-ratio-test': {
    name: 'Did not test the ratio',
    desc: 'Rejects a proportional table without checking y ÷ x row by row.',
    concepts: ['g7-proportional'],
    say: 'To test a table, divide y by x in every row. If you get the same number each time, the relationship is proportional.',
  },

  /* ------------------- fractions, integers & real numbers ------------------ */
  'frac-div-multiplied': {
    name: 'Multiplied instead of dividing fractions',
    desc: 'Multiplies straight across when the problem divides.',
    concepts: ['g6-fracdiv'],
    say: 'Dividing by a fraction means multiplying by its reciprocal. Flip the second fraction, then multiply.',
  },
  'flip-wrong-fraction': {
    name: 'Flipped the wrong fraction',
    desc: 'Inverts the dividend (or both fractions) instead of only the divisor.',
    concepts: ['g6-fracdiv'],
    say: 'Only the divisor, the second fraction, flips. Keep the first one as it is: $\\frac{a}{b} \\div \\frac{c}{d} = \\frac{a}{b} \\times \\frac{d}{c}$.',
  },
  'negative-magnitude': {
    name: 'Ordered negatives by their size',
    desc: 'Thinks −8 is greater than −3 because 8 is greater than 3, or that a negative with large digits beats a positive.',
    concepts: ['g6-integers', 'g6-inequalities'],
    say: 'On the number line, farther left is smaller. −8 is less than −3 even though 8 is more than 3, and every negative number is less than every positive one.',
  },
  'abs-as-value': {
    name: 'Compared numbers, not distances from 0',
    desc: 'Picks the greatest number rather than the one farthest from zero.',
    concepts: ['g6-absval'],
    say: 'Absolute value is distance from 0, so ignore the signs and compare sizes. A negative number can have the greatest absolute value: $|-20| = 20$.',
  },
  'terminating-decimal-rule': {
    name: 'Misjudged ending vs repeating decimals',
    desc: 'Predicts the wrong kind of decimal, usually by not reducing the fraction or not checking the denominator’s prime factors.',
    concepts: ['g7-multint'],
    say: 'Write the fraction in lowest terms. If the denominator has no prime factors other than 2 and 5, the decimal ends; otherwise it repeats.',
  },
  'rational-repeats': {
    name: 'Thought a fraction’s decimal can wander forever',
    desc: 'Believes a fraction can have a decimal that neither ends nor repeats.',
    concepts: ['g7-multint'],
    say: 'Every fraction’s decimal ends or repeats. In long division only a few remainders are possible, so one must come back, and then the digits repeat.',
  },
  'root-bounds': {
    name: 'Picked the wrong perfect squares',
    desc: 'Brackets a square root between perfect squares that are one step too low or too high.',
    concepts: ['g8-roots'],
    say: 'Find the perfect squares on either side: $7^2 = 49 < 50 < 64 = 8^2$, so $\\sqrt{50}$ is between 7 and 8.',
  },
  'root-as-half': {
    name: 'Halved instead of taking the square root',
    desc: 'Treats the square root of a number as half of it.',
    concepts: ['g8-roots'],
    say: 'A square root asks which number times itself gives the value. $\\sqrt{64} = 8$ because $8 \\times 8 = 64$; half of 64 is 32.',
  },
  'root-always-irrational': {
    name: 'Thought every square root is irrational',
    desc: 'Calls the root of a perfect square irrational.',
    concepts: ['g8-irrational'],
    say: 'The square root of a perfect square is a whole number: $\\sqrt{16} = 4$ is rational. Only roots like $\\sqrt{2}$ that never come out even are irrational.',
  },
  'rational-definition': {
    name: 'Called a rational number irrational',
    desc: 'Thinks negatives, fractions or repeating decimals are irrational.',
    concepts: ['g8-irrational'],
    say: 'Rational means it can be written as a fraction of integers. Integers, fractions and decimals that end or repeat are all rational.',
  },
  'compare-approximations': {
    name: 'Compared close numbers too roughly',
    desc: 'Orders numbers such as √10, π and 19/6 without writing enough decimal places.',
    concepts: ['g8-irrational'],
    say: 'Write each number as a decimal to at least three places, then compare place by place. Estimate a square root by squaring a guess.',
  },

  /* ------------------------- expressions & equations ------------------------ */
  'words-grouping': {
    name: 'Misplaced the grouping',
    desc: 'Leaves out or adds parentheses when translating words such as “the sum of”.',
    concepts: ['g6-expressions'],
    say: 'Phrases like “the sum of” or “the difference of” make one group that needs parentheses: “twice the sum of n and 4” is $2(n + 4)$.',
  },
  'words-swap-numbers': {
    name: 'Swapped the numbers’ jobs',
    desc: 'Attaches each number to the wrong operation when translating words.',
    concepts: ['g6-expressions'],
    say: 'Track which number does what. In “5 more than 3 times n”, the 3 multiplies n and the 5 is added at the end.',
  },
  'words-operation': {
    name: 'Used the wrong operation',
    desc: 'Translates “times”, “quotient” or “sum” into a different operation.',
    concepts: ['g6-expressions'],
    say: 'Match each word to its operation: sum → +, difference and less → −, product and times → ×, quotient → ÷.',
  },
  'less-than-order': {
    name: 'Reversed “less than”',
    desc: 'Writes “5 less than n” as 5 − n.',
    concepts: ['g6-expressions'],
    say: '“5 less than a number” starts with the number and takes 5 away: $n - 5$, not $5 - n$.',
  },
  'power-as-product': {
    name: 'Read a square as doubling',
    desc: 'Treats n² as 2n, or (3x)² as 6x².',
    concepts: ['g6-expressions', 'a1-polynomials'],
    say: '$n^2$ means $n \\times n$, not $2n$. Squaring $3x$ gives $9x^2$, because $3 \\times 3 = 9$.',
  },
  'distribute-first-term': {
    name: 'Multiplied only one term',
    desc: 'Distributes the factor to the first term inside the parentheses and forgets the rest.',
    concepts: ['g6-equivexpr', 'g7-expressions'],
    say: 'The number outside multiplies every term inside the parentheses: $3(x + 4) = 3x + 12$.',
  },
  'distribute-negative': {
    name: 'Lost the minus sign when distributing',
    desc: 'Applies a negative factor or a subtraction sign to the first term in the parentheses only.',
    concepts: ['g7-expressions'],
    say: 'A negative in front of parentheses multiplies every term inside: $-(x - 3) = -x + 3$ and $-2(x + 4) = -2x - 8$.',
  },
  'combine-unlike-terms': {
    name: 'Combined unlike terms',
    desc: 'Adds x-terms and constants together (3x + 5 → 8x).',
    concepts: ['g6-equivexpr', 'g7-expressions'],
    say: 'Only like terms combine. $3x$ and $5$ stay separate: $3x + 5$ is already simplified, not $8x$.',
  },
  'combine-by-multiplying': {
    name: 'Multiplied like terms instead of adding',
    desc: 'Combines like terms by multiplying their coefficients or constants.',
    concepts: ['g6-equivexpr', 'g7-expressions'],
    say: 'Combining like terms adds them: $4x + 2x = 6x$, and $3 + 5 = 8$, not $15$.',
  },
  'sign-slip': {
    name: 'Dropped a sign',
    desc: 'Loses or flips the sign of a term while reading or combining.',
    concepts: ['g7-expressions', 'g8-linfunc', 'a1-structure', 'a1-polynomials', 'a2-complex'],
    say: 'Each term keeps the sign in front of it. In $3x^2 - 5x + 7$ the x-term is $-5x$, and $-3 + 5 = 2$.',
  },
  'sign-rules': {
    name: 'Mixed up the sign rules',
    desc: 'Gets the sign of a product wrong (positive × negative, negative × negative).',
    concepts: ['g7-expressions', 'a1-polynomials'],
    say: 'Same signs multiply to a positive; different signs multiply to a negative: $3 \\times (-4) = -12$ and $(-3) \\times (-4) = 12$.',
  },
  'factor-not-divided': {
    name: 'Took out a factor without dividing every term',
    desc: 'Writes the common factor outside but leaves one or more terms undivided inside.',
    concepts: ['g6-gcf', 'g6-equivexpr'],
    say: 'After taking out a common factor, divide every term by it: $12 + 18 = 6(2 + 3)$. Multiply back out to check.',
  },
  'factor-not-greatest': {
    name: 'Factored out a factor that is not the greatest',
    desc: 'Uses a common factor smaller than the GCF, so the terms inside still share a factor.',
    concepts: ['g6-gcf', 'g6-equivexpr'],
    say: 'That factor works, but a bigger one is still hiding inside the parentheses. Use the greatest common factor so the terms left inside share nothing.',
  },
  'factor-not-common': {
    name: 'Factored out something not in every term',
    desc: 'Pulls x out of an expression whose constant term has no x.',
    concepts: ['g6-equivexpr'],
    say: 'You can only factor out what every term shares. A number term has no $x$, so $x$ cannot come out of $6x + 9$.',
  },
  'undo-operation': {
    name: 'Undid an operation with the wrong inverse',
    desc: 'Multiplies to undo a multiplication, adds to undo an addition, or skips a step when isolating a variable.',
    concepts: ['a1-linear-eq', 'a1-inequalities', 'a2-transform'],
    say: 'Undo each operation with its inverse and do it to both whole sides: subtract to undo adding, divide to undo multiplying.',
  },
  'undo-order': {
    name: 'Undid the operations in the wrong order',
    desc: 'Divides before removing the added term, as in (y − b)/m written as y/m − b.',
    concepts: ['a1-linear-eq', 'a2-transform', 'g7-equations'],
    say: 'Undo in reverse order. The last thing done to the variable comes off first: remove the added term, then divide.',
  },
  'divide-one-term': {
    name: 'Divided only one term',
    desc: 'Divides one term of a side by a number and leaves the others.',
    concepts: ['a1-linear-eq'],
    say: 'When you divide a side by a number, divide every term on that side: $\\frac{P - 2\\ell}{2} = \\frac{P}{2} - \\ell$.',
  },
  'solution-count': {
    name: 'Misjudged how many solutions',
    desc: 'Does not recognize an identity (always true) or a contradiction (never true) when the variable cancels.',
    concepts: ['g8-linear-eq'],
    say: 'Simplify both sides. Different x-terms: one solution. Same x-terms and same constants (like $6 = 6$): every x works. Same x-terms but different constants (like $6 = 7$): no solution.',
  },
  'exponent-rule-mixup': {
    name: 'Used the exponent rule for another operation',
    desc: 'Multiplies exponents when multiplying powers, adds them for a power of a power, or subtracts them.',
    concepts: ['g8-exponents', 'g8-scinot'],
    say: 'Match the rule to the operation. Multiplying powers of the same base adds the exponents, dividing subtracts them, and a power of a power multiplies them.',
  },
  'exp-coefficient': {
    name: 'Turned an exponent into a coefficient',
    desc: 'Writes x³ · x⁴ as 2x⁷ or (x²)³ as 3x².',
    concepts: ['g8-exponents'],
    say: 'Exponents count factors; they do not put a number in front. $x^3 \\cdot x^4 = x^7$ and $(x^2)^3 = x^6$.',
  },

  /* ------------------------------- inequalities ------------------------------ */
  'inequality-direction': {
    name: 'Pointed the inequality the wrong way',
    desc: 'Reads “at least” or “more than” as ≤ or <, or the reverse.',
    concepts: ['g6-inequalities'],
    say: '“At least” and “more than” mean bigger (≥, >). “At most” and “less than” mean smaller (≤, <).',
  },
  'inequality-endpoint': {
    name: 'Mixed up whether the endpoint counts',
    desc: 'Confuses strict and non-strict inequalities: includes the endpoint for > or <, or leaves it out for ≥ or ≤.',
    concepts: ['g6-inequalities', 'g7-inequalities', 'a1-inequalities'],
    say: '“At least” and “at most” include the number itself (≥, ≤). “More than” and “less than” leave it out (>, <). Solving keeps that part of the sign unchanged.',
  },
  'test-point': {
    name: 'Did not check the value in the inequality',
    desc: 'Decides whether a value or point is a solution without substituting it.',
    concepts: ['g6-inequalities', 'a1-inequalities'],
    say: 'Substitute the value, work out both sides, and check whether the statement is true. On a number line, “greater” means to the right.',
  },
  'inequality-no-flip': {
    name: 'Did not flip after dividing by a negative',
    desc: 'Keeps the inequality sign after multiplying or dividing both sides by a negative number.',
    concepts: ['g7-inequalities'],
    say: 'Multiplying or dividing both sides by a negative number reverses the inequality: $-2x > 6$ gives $x < -3$.',
  },
  'inequality-flip-unneeded': {
    name: 'Flipped the sign when it was not needed',
    desc: 'Reverses the inequality after adding, subtracting or dividing by a positive number.',
    concepts: ['g7-inequalities', 'a1-inequalities'],
    say: 'Only multiplying or dividing by a negative number reverses an inequality. Adding, subtracting, or dividing by a positive keeps the direction.',
  },
  'compound-and-or': {
    name: 'Turned “between” into “or”',
    desc: 'Rewrites a three-part (and) inequality as two outside rays.',
    concepts: ['a1-inequalities'],
    say: 'A chain like $-2 < x \\le 5$ is an “and”: x is between the two numbers, not outside them.',
  },
  'compound-all-parts': {
    name: 'Did a step to only some parts',
    desc: 'Subtracts from every part of a compound inequality but divides only the middle (or similar).',
    concepts: ['a1-inequalities'],
    say: 'In a compound inequality every step applies to all three parts: subtract from each part, then divide each part.',
  },

  /* ---------------------- coordinates & transformations --------------------- */
  'coord-sign': {
    name: 'Misread a coordinate’s sign',
    desc: 'Places a negative x to the right or a negative y above the axis.',
    concepts: ['g6-coord4'],
    say: 'Negative x is left of the y-axis, and negative y is below the x-axis.',
  },
  'quadrant-order': {
    name: 'Numbered the quadrants the wrong way',
    desc: 'Counts quadrants clockwise or from the wrong corner.',
    concepts: ['g6-coord4'],
    say: 'Quadrants are numbered counterclockwise starting at the top right: I $(+, +)$, II $(-, +)$, III $(-, -)$, IV $(+, -)$.',
  },
  'reflect-wrong-axis': {
    name: 'Reflected over the other axis',
    desc: 'Changes the sign of x for a reflection over the x-axis, or of y for the y-axis.',
    concepts: ['g6-coord4', 'g8-transform'],
    say: 'Reflecting over the x-axis keeps x and changes the sign of y. Reflecting over the y-axis keeps y and changes the sign of x.',
  },
  'reflect-both-signs': {
    name: 'Changed both signs',
    desc: 'Negates both coordinates for a reflection over one axis (that is a 180° rotation).',
    concepts: ['g6-coord4', 'g8-transform'],
    say: 'Changing both signs turns the point 180° around the origin. A reflection over an axis changes only one coordinate.',
  },
  'reflect-swap': {
    name: 'Swapped the coordinates',
    desc: 'Swaps x and y for a reflection over an axis (that reflects over y = x).',
    concepts: ['g6-coord4', 'g8-transform'],
    say: 'Swapping x and y reflects over the line $y = x$. For a reflection over an axis, the coordinates stay in place and one sign changes.',
  },
  'translate-direction': {
    name: 'Moved the opposite way',
    desc: 'Subtracts the translation instead of adding it.',
    concepts: ['g8-transform'],
    say: 'A translation by $(a, b)$ adds: $(x + a, y + b)$. Positive a moves right; positive b moves up.',
  },
  'translate-swap': {
    name: 'Applied the moves to the wrong coordinates',
    desc: 'Adds the horizontal move to y and the vertical move to x.',
    concepts: ['g8-transform'],
    say: 'The first number of a translation moves x (left or right); the second moves y (up or down).',
  },
  'translate-multiply': {
    name: 'Multiplied instead of sliding',
    desc: 'Multiplies the coordinates by the translation numbers.',
    concepts: ['g8-transform'],
    say: 'A translation slides the point, so it adds to the coordinates. Multiplying would stretch the figure, which is a dilation.',
  },
  'rotate-direction': {
    name: 'Rotated clockwise instead of counterclockwise',
    desc: 'Uses (y, −x), the clockwise quarter turn.',
    concepts: ['g8-transform', 'pc-matrices'],
    say: 'Counterclockwise 90° sends $(x, y)$ to $(-y, x)$: the point $(1, 0)$ goes to $(0, 1)$. The rule $(y, -x)$ turns the other way.',
  },
  'rotate-180': {
    name: 'Rotated 180° instead of 90°',
    desc: 'Negates both coordinates for a quarter turn.',
    concepts: ['g8-transform'],
    say: 'Changing both signs is a half turn (180°). A quarter turn (90°) also swaps the coordinates.',
  },
  'rotate-as-reflect': {
    name: 'Reflected instead of rotating',
    desc: 'Changes one sign without swapping, which is a reflection.',
    concepts: ['g8-transform'],
    say: 'Changing one sign reflects the point over an axis. A 90° rotation swaps the coordinates and changes one sign: $(x, y) \\to (-y, x)$.',
  },
  'dilate-multiply': {
    name: 'Added or divided by the scale factor',
    desc: 'Dilates by adding k to the coordinates or dividing them by k.',
    concepts: ['g8-dilations'],
    say: 'A dilation about the origin multiplies both coordinates by k: $(x, y) \\to (kx, ky)$. Adding k would slide the point instead.',
  },
  'dilate-one-coordinate': {
    name: 'Scaled only one coordinate',
    desc: 'Multiplies x by k but leaves y unchanged.',
    concepts: ['g8-dilations'],
    say: 'Multiply both coordinates by the scale factor. Scaling only one stretches the shape instead of resizing it.',
  },
  'dilation-preserves': {
    name: 'Thought a dilation keeps sizes',
    desc: 'Believes lengths, perimeter or area survive a dilation.',
    concepts: ['g8-dilations'],
    say: 'A dilation keeps the shape, so angles stay the same. Lengths and perimeters are multiplied by k, and areas by $k^2$.',
  },
  'area-scale-linear': {
    name: 'Scaled area by k instead of k²',
    desc: 'Multiplies an area by the length scale factor (or by 2k or k³).',
    concepts: ['g7-circles', 'g8-dilations'],
    say: 'Area grows in two directions. When every length is multiplied by k, the area is multiplied by $k^2$: twice the width means 4 times the area.',
  },
  'additive-scaling': {
    name: 'Compared by subtracting',
    desc: 'Answers “how many times as much” with a difference.',
    concepts: ['g7-circles'],
    say: '“How many times more” asks for a ratio, not a difference. Divide the two amounts; don’t subtract them.',
  },

  /* --------------------------- graphs & functions -------------------------- */
  'dependent-independent': {
    name: 'Mixed up dependent and independent variables',
    desc: 'Swaps the roles of the variables, or thinks both or neither can be independent.',
    concepts: ['g6-depvar'],
    say: 'Ask which quantity depends on the other. The one you choose or change is independent (horizontal axis); the one that responds is dependent (vertical axis).',
  },
  'intercept-first-value': {
    name: 'Used the first value as the starting value',
    desc: 'Takes y at x = 1 (or at a given point) as the y-intercept.',
    concepts: ['g6-depvar', 'g8-linfunc'],
    say: 'The starting value (the intercept) is y when x = 0. If the table starts at x = 1, step back once by subtracting the rate.',
  },
  'linear-one-row': {
    name: 'Fit the rule to one row',
    desc: 'Writes y = (y₁ ÷ x₁)·x from the first row of a table that is not proportional.',
    concepts: ['g6-depvar'],
    say: 'Check a rule in every row of the table, not just the first. A rule must fit all the pairs.',
  },
  'slope-intercept-swap': {
    name: 'Swapped the rate and the starting value',
    desc: 'Puts the starting amount where the rate goes and the rate where the constant goes.',
    concepts: ['g6-depvar', 'g8-linfunc', 'a1-linear-models'],
    say: 'The rate of change multiplies the variable; the starting value stands alone. In $y = mx + b$, m is the rate and b is the start.',
  },
  'slope-rise-run-swap': {
    name: 'Swapped rise and run',
    desc: 'Computes Δx ÷ Δy instead of Δy ÷ Δx.',
    concepts: ['g8-slope'],
    say: 'Slope is rise over run: the change in y on top, the change in x on the bottom.',
  },
  'slope-sign': {
    name: 'Subtracted in opposite orders',
    desc: 'Gets the sign of the slope wrong, usually from (y₂ − y₁)/(x₁ − x₂).',
    concepts: ['g8-slope', 'g8-linfunc'],
    say: 'Subtract in the same order on top and bottom: $\\frac{y_2 - y_1}{x_2 - x_1}$. A line that rises to the right has a positive slope.',
  },
  'slope-one-point': {
    name: 'Used one point’s coordinates',
    desc: 'Divides the y-coordinate of a point by its x-coordinate instead of comparing two points.',
    concepts: ['g8-slope'],
    say: 'Slope compares the change between two points. Find how much y changes and how much x changes, then divide.',
  },
  'function-output-repeat': {
    name: 'Thought outputs cannot repeat',
    desc: 'Rejects a function because two inputs share an output.',
    concepts: ['g8-functions'],
    say: 'Outputs may repeat: two inputs can share an output. A relation fails only if one input has two different outputs.',
  },
  'function-one-output': {
    name: 'Allowed an input two outputs',
    desc: 'Accepts a relation in which one input is paired with different outputs.',
    concepts: ['g8-functions'],
    say: 'A function gives each input exactly one output. If the same input appears with two different outputs, it is not a function.',
  },
  'vertical-line-test': {
    name: 'Misapplied the vertical line test',
    desc: 'Judges whether a graph is a function by its shape rather than by vertical lines.',
    concepts: ['g8-functions'],
    say: 'If any vertical line crosses a graph twice, one input has two outputs, so it is not a function. A circle fails; slanted lines, horizontal lines and parabolas opening up pass.',
  },
  'distance-time-reading': {
    name: 'Misread a distance-time graph',
    desc: 'Reads a distance-from-home graph like a map, or mixes up flat, steep and downhill segments.',
    concepts: ['g8-qualgraph'],
    say: 'On a distance-from-home graph, going up means moving away, going down means coming back, flat means stopped, and steeper means faster.',
  },
  'graph-shape-rate': {
    name: 'Picked the wrong shape for the story',
    desc: 'Chooses a graph shape that does not match the direction or rate of change in a story.',
    concepts: ['g8-qualgraph'],
    say: 'Read the story for direction and rate: increasing goes up, decreasing goes down, a steady rate is a straight line, and a changing rate curves.',
  },
  'system-one-equation': {
    name: 'Checked only one equation',
    desc: 'Picks a point that lies on one line of a system but not the other.',
    concepts: ['g8-systems'],
    say: 'A solution of a system must make both equations true. Substitute the point into each equation.',
  },
  'system-count': {
    name: 'Misjudged how many solutions a system has',
    desc: 'Does not connect equal slopes and intercepts with parallel or identical lines.',
    concepts: ['g8-systems'],
    say: 'Compare slopes and intercepts. Different slopes: the lines cross once. Same slope, different intercepts: parallel, no solution. Same slope and intercept: the same line, infinitely many.',
  },
  'xy-order': {
    name: 'Wrote the point as (y, x)',
    desc: 'Lists the coordinates of a point in the wrong order.',
    concepts: ['g8-systems', 'a1-quad-graph', 'a1-piecewise', 'ge-circle-eq'],
    say: 'In an ordered pair the x-value comes first: $(x, y)$.',
  },
  'shift-sign': {
    name: 'Took a shift with the wrong sign',
    desc: 'Reads (x − 3) as a shift or zero at −3, or flips the sign of a constant added outside.',
    concepts: ['a1-functions', 'a1-quad-graph', 'a1-piecewise', 'ge-circle-eq', 'a2-polyfunc', 'a2-rational', 'a2-transform'],
    say: 'A number inside with x shows up with the opposite sign: $(x - 3)$ is zero at $x = 3$, and $(x + 3)$ at $x = -3$. A number added outside keeps its sign.',
  },
  'inside-outside': {
    name: 'Mixed up horizontal and vertical shifts',
    desc: 'Applies the change inside the function vertically and the outside change horizontally.',
    concepts: ['a2-transform'],
    say: 'Changes inside the function (with x) move the graph left or right. Changes outside move it up or down.',
  },
  'zero-denominator': {
    name: 'Did not exclude the zero of the denominator',
    desc: 'Gives a domain of all reals, or a ray, for a rational function.',
    concepts: ['a1-functions'],
    say: 'A denominator cannot be zero. Find the x that makes it zero and leave out only that value; every other real number works.',
  },
  'fixed-vs-rate': {
    name: 'Treated a one-time fee as a rate',
    desc: 'Multiplies a one-time charge by the number of periods.',
    concepts: ['a1-linear-models'],
    say: 'A one-time fee is added once, so it is the constant term. Only the amount per month is multiplied by the number of months.',
  },

  /* ------------------------------ Algebra I –II ------------------------------ */
  'coefficient-wrong-term': {
    name: 'Took the coefficient of another term',
    desc: 'Gives the coefficient of x² or the constant when asked for the coefficient of x.',
    concepts: ['a1-structure'],
    say: 'The coefficient of x is the number multiplying x itself, not $x^2$, and the constant term has no x at all.',
  },
  'growth-factor-meaning': {
    name: 'Misread the parts of a growth formula',
    desc: 'Mixes up the starting amount, the number of periods and the growth factor in P(1 + r)ᵗ.',
    concepts: ['a1-structure'],
    say: 'In $P(1 + r)^t$, P is the starting amount, t counts the periods, and the base $1 + r$ is the growth factor applied each period.',
  },
  'growth-rate-decimal': {
    name: 'Misread the rate inside a growth factor',
    desc: 'Reads 1.05 as a 50% (or 0.5%) rate.',
    concepts: ['a1-structure'],
    say: 'A growth factor of 1.05 means 105% of the previous amount: the rate is 0.05, which is 5%.',
  },
  'growth-decay-factor': {
    name: 'Used a growth factor for decay',
    desc: 'Writes 1 + r for a decrease of r.',
    concepts: ['a1-exponential'],
    say: 'Decreasing by r each period keeps $1 - r$ of the amount: a 20% decay has factor 0.8. A factor above 1 means growth.',
  },
  'rate-vs-factor': {
    name: 'Gave the rate instead of the factor',
    desc: 'Answers with r (or −r) when the multiplier 1 − r is asked for.',
    concepts: ['a1-exponential'],
    say: 'The rate is how much changes; the factor is what you multiply by. After losing 20%, 80% remains, so the factor is 0.8.',
  },
  'linear-vs-exponential': {
    name: 'Mixed up linear and exponential patterns',
    desc: 'Classifies a table without checking differences and ratios.',
    concepts: ['a1-exponential'],
    say: 'Check differences and ratios. A linear pattern adds the same amount each step; an exponential pattern multiplies by the same factor.',
  },
  'hidden-coefficient-one': {
    name: 'Forgot that x² means 1x²',
    desc: 'Treats a term with no written coefficient as if it had coefficient 0.',
    concepts: ['a1-polynomials'],
    say: 'A term like $x^2$ has coefficient 1, so $x^2 + 2x^2 = 3x^2$.',
  },
  'add-exponents': {
    name: 'Added exponents while adding terms',
    desc: 'Writes x² + 2x² as 3x⁴.',
    concepts: ['a1-polynomials'],
    say: 'Adding like terms adds the coefficients only; the exponent stays: $x^2 + 2x^2 = 3x^2$, not $3x^4$.',
  },
  'foil-swap': {
    name: 'Swapped the sum and the product',
    desc: 'Writes (x + a)(x + b) as x² + abx + (a + b).',
    concepts: ['a1-polynomials'],
    say: 'In $(x + a)(x + b)$ the numbers add to give the middle coefficient and multiply to give the constant: $x^2 + (a + b)x + ab$.',
  },
  'foil-missing-middle': {
    name: 'Multiplied only the firsts and the lasts',
    desc: 'Leaves out the outer and inner products when multiplying binomials.',
    concepts: ['a1-polynomials'],
    say: 'Multiply every term by every term. The outer and inner products make the middle term: $(x + 2)(x + 3) = x^2 + 3x + 2x + 6$.',
  },
  'square-of-sum': {
    name: 'Squared a sum term by term',
    desc: 'Writes (a + b)² as a² + b².',
    concepts: ['a1-polynomials', 'a2-identities'],
    say: '$(a + b)^2 \\ne a^2 + b^2$. Write it as $(a + b)(a + b)$ and multiply: the middle term $2ab$ appears.',
  },
  'square-middle-term': {
    name: 'Counted the middle term once',
    desc: 'Writes (a + b)² as a² + ab + b².',
    concepts: ['a1-polynomials'],
    say: 'In $(a + b)^2 = a^2 + 2ab + b^2$ the cross term appears twice: once as $a \\cdot b$ and once as $b \\cdot a$.',
  },
  'diff-squares-as-square': {
    name: 'Factored a difference of squares as a square',
    desc: 'Writes x² − k² as (x − k)² or (x + k)².',
    concepts: ['a1-structure', 'a1-factoring'],
    say: '$(x - k)^2 = x^2 - 2kx + k^2$ has a middle term. A difference of squares has none: $x^2 - k^2 = (x - k)(x + k)$.',
  },
  'factor-sum-product': {
    name: 'The factors miss the middle term',
    desc: 'Chooses factors whose constants multiply to the constant term but do not add to the middle coefficient.',
    concepts: ['a1-structure', 'a1-factoring'],
    say: 'Check by expanding. The numbers in the two factors must multiply to the constant term and also give the right middle term.',
  },
  'factor-signs': {
    name: 'Chose the wrong signs in the factors',
    desc: 'Gets the product right but the signs wrong when factoring a trinomial.',
    concepts: ['a1-factoring'],
    say: 'The signs decide the middle term. A positive constant means both signs match the sign of the middle term; a negative constant means the signs differ. Expand to check.',
  },
  'discriminant-count': {
    name: 'Misread the discriminant',
    desc: 'Assumes every quadratic has two real roots, or slips on the sign of −4ac.',
    concepts: ['a1-quad-solve'],
    say: 'Count real solutions with the discriminant $b^2 - 4ac$: positive gives two, zero gives one, negative gives none. Watch the sign of $-4ac$ when c is negative.',
  },
  'radical-simplify': {
    name: 'Simplified a radical incorrectly',
    desc: 'Moves the wrong factor out of the root, or forgets to take its square root.',
    concepts: ['a1-radicals'],
    say: 'Split off the largest perfect-square factor and take its root outside: $\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt{2}$. The leftover factor stays inside.',
  },
  'arith-vs-geom': {
    name: 'Used a geometric rule for an arithmetic sequence',
    desc: 'Writes a common difference as a common ratio.',
    concepts: ['a1-sequences'],
    say: 'Adding the same d each time is arithmetic: $a_n = a_1 + (n - 1)d$. Multiplying by the same r is geometric: $a_n = a_1 r^{n-1}$.',
  },
  'sequence-roles': {
    name: 'Swapped the first term and the difference',
    desc: 'Puts d where a₁ belongs in the explicit rule.',
    concepts: ['a1-sequences'],
    say: 'In $a_n = a_1 + (n - 1)d$, $a_1$ is the first term and d is the common difference added at each step.',
  },
  'sequence-off-by-one': {
    name: 'Counted one step too many',
    desc: 'Writes aₙ = a₁ + nd, which is wrong already at n = 1.',
    concepts: ['a1-sequences'],
    say: 'The first term has had no steps added yet, so term n is $n - 1$ steps from the start: $a_n = a_1 + (n - 1)d$. Check n = 1.',
  },
  'abs-one-solution': {
    name: 'Found only one solution of an absolute value equation',
    desc: 'Solves |x − h| = v as x − h = v only.',
    concepts: ['a1-piecewise'],
    say: '$|x - h| = v$ means x is v units from h in either direction: $x - h = v$ or $x - h = -v$. That gives two solutions.',
  },
  'i-powers-cycle': {
    name: 'Lost track of the powers of i',
    desc: 'Does not use the four-step cycle i, −1, −i, 1.',
    concepts: ['a2-complex'],
    say: 'Powers of i repeat every 4: $i^1 = i$, $i^2 = -1$, $i^3 = -i$, $i^4 = 1$. Divide the exponent by 4 and use the remainder.',
  },
  'complex-combine': {
    name: 'Combined the wrong parts',
    desc: 'Subtracts or multiplies parts when adding complex numbers.',
    concepts: ['a2-complex'],
    say: 'Add real parts to real parts and imaginary parts to imaginary parts, keeping each sign.',
  },
  'i-squared': {
    name: 'Treated i² as +1',
    desc: 'Adds the product of the imaginary parts to the real part instead of subtracting it.',
    concepts: ['a2-complex'],
    say: '$i^2 = -1$, so the product of the imaginary parts, $bi \\cdot di = bd\\,i^2 = -bd$, is subtracted from the real part.',
  },
  'complex-foil': {
    name: 'Multiplied only matching parts',
    desc: 'Multiplies real by real and imaginary by imaginary and drops the cross terms.',
    concepts: ['a2-complex'],
    say: 'Multiply every part by every part. The cross terms $a \\cdot di$ and $bi \\cdot c$ make the imaginary part of the product.',
  },
  'intercept-vs-zero': {
    name: 'Mixed up zeros and the y-intercept',
    desc: 'Gives f(0) or 0 as a zero of the polynomial.',
    concepts: ['a2-polyfunc'],
    say: 'A zero is an x that makes $f(x) = 0$. Substituting $x = 0$ gives the y-intercept $f(0)$, which is a different thing.',
  },
  'end-behavior': {
    name: 'Misread the end behavior',
    desc: 'Does not use the degree’s parity and the sign of the leading coefficient.',
    concepts: ['a2-polyfunc'],
    say: 'Look at the leading term. Even degree: both ends point the same way. Odd degree: opposite ways. A positive leading coefficient makes the right end rise.',
  },
  'multiplicity-behavior': {
    name: 'Mixed up crossing and touching',
    desc: 'Does not connect odd multiplicity with crossing and even multiplicity with touching, or expects asymptotes.',
    concepts: ['a2-polyfunc'],
    say: 'At a zero of odd multiplicity the graph crosses the axis; at even multiplicity it touches and turns back. Polynomials never have vertical asymptotes.',
  },
  'factor-theorem': {
    name: 'Misused the factor theorem',
    desc: 'Tests the wrong value or decides without evaluating p(a).',
    concepts: ['a2-polydiv'],
    say: '$(x - a)$ is a factor exactly when $p(a) = 0$. Substitute a, the number that makes the factor zero, and check for 0.',
  },
  'horizontal-asymptote': {
    name: 'Used the wrong horizontal asymptote rule',
    desc: 'Ignores the degree comparison or flips the ratio of the leading coefficients.',
    concepts: ['a2-rational', 'ca-limits'],
    say: 'Compare degrees. Bigger on the bottom: the limit is 0. Equal degrees: divide the leading coefficient on top by the one on the bottom. Bigger on top: no horizontal asymptote.',
  },
  'hole-vs-zero': {
    name: 'Mixed up holes, zeros and asymptotes',
    desc: 'Calls a zero of the numerator a hole, or misses the hole left by a cancelled factor.',
    concepts: ['a2-rational'],
    say: 'A hole comes from a factor that cancels from the top and bottom. A factor left only on top gives a zero; one left only on the bottom gives a vertical asymptote.',
  },
  'cancel-terms': {
    name: 'Cancelled terms instead of factors',
    desc: 'Cancels a number or variable that is added, not multiplied, in a rational expression.',
    concepts: ['a2-rational'],
    say: 'You can cancel only factors that multiply the whole top and the whole bottom. In $\\frac{x + 6}{6}$ the 6 is added, not multiplied, so nothing cancels.',
  },
  'extraneous-root': {
    name: 'Kept an extraneous root',
    desc: 'Accepts a solution of the squared equation without checking it in the original.',
    concepts: ['a2-radical-eq'],
    say: 'Squaring both sides can add a fake solution, because $a^2 = b^2$ also allows $a = -b$. Check every answer in the original equation: a square root is never negative.',
  },
  'inverse-reciprocal': {
    name: 'Took the reciprocal for the inverse',
    desc: 'Reads $f^{-1}$ as 1/f.',
    concepts: ['a2-transform'],
    say: '$f^{-1}$ is the function that undoes f, not $\\frac{1}{f}$. Swap x and y and solve for y.',
  },
  'log-rules': {
    name: 'Slipped on a log rule',
    desc: 'Writes log(M + N) for log M + log N, changes the base, or puts the exponent in the wrong place.',
    concepts: ['a2-logs'],
    say: 'Log rules come from exponent rules: $\\log(MN) = \\log M + \\log N$, $\\log\\frac{M}{N} = \\log M - \\log N$, $\\log M^p = p\\log M$. There is no rule for $\\log(M + N)$, and the base never changes.',
  },
  'sin-cos-swap': {
    name: 'Swapped sine and cosine',
    desc: 'Gives the x-coordinate for sine or the y-coordinate for cosine.',
    concepts: ['a2-unitcircle'],
    say: 'On the unit circle the point is $(\\cos\\theta, \\sin\\theta)$: cosine is the x-coordinate and sine is the y-coordinate.',
  },
  'unit-circle-values': {
    name: 'Misremembered a special value',
    desc: 'Mixes up the special-triangle values 1/2, √2/2 and √3/2, or 0 and 1.',
    concepts: ['a2-unitcircle'],
    say: 'Use the special triangles: at 30° the point is $(\\frac{\\sqrt3}{2}, \\frac12)$, at 45° it is $(\\frac{\\sqrt2}{2}, \\frac{\\sqrt2}{2})$, at 60° it is $(\\frac12, \\frac{\\sqrt3}{2})$. On the axes the values are 0 and ±1.',
  },
  'unit-circle-signs': {
    name: 'Got the signs in a quadrant wrong',
    desc: 'Does not connect the quadrant of the angle with the signs of cos and sin.',
    concepts: ['a2-unitcircle'],
    say: 'Cosine is x and sine is y. Left of the y-axis cosine is negative; below the x-axis sine is negative.',
  },
  'period-formula': {
    name: 'Used the wrong period',
    desc: 'Ignores B, multiplies by it, or divides π instead of 2π by it.',
    concepts: ['a2-trigfunc'],
    say: 'The period of $\\sin(Bx)$ is $\\frac{2\\pi}{B}$. A bigger B squeezes the wave, so the period gets shorter.',
  },
  'angle-sum-formula': {
    name: 'Misused the angle-sum formula',
    desc: 'Adds the sines of the two angles, or uses the wrong sign in the formula.',
    concepts: ['a2-trigid'],
    say: '$\\sin(\\alpha + \\beta) \\ne \\sin\\alpha + \\sin\\beta$. Use $\\sin(\\alpha \\pm \\beta) = \\sin\\alpha\\cos\\beta \\pm \\cos\\alpha\\sin\\beta$ and $\\cos(\\alpha \\pm \\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta$.',
  },

  /* ---------------------------- scientific notation --------------------------- */
  'sci-exponent-count': {
    name: 'Miscounted the places the point moves',
    desc: 'Gets the exponent off by one, often by counting digits instead of places moved.',
    concepts: ['g8-scinot'],
    say: 'The exponent counts how many places the decimal point moves to make a number from 1 to 10: $47{,}000 = 4.7 \\times 10^4$ (4 places).',
  },
  'sci-coefficient-range': {
    name: 'Coefficient outside 1 to 10',
    desc: 'Leaves a coefficient of 10 or more, or less than 1.',
    concepts: ['g8-scinot'],
    say: 'In scientific notation the first number must be at least 1 and less than 10. Move the decimal point and change the exponent to fix it.',
  },
  'sci-negative-exponent': {
    name: 'Gave a small number a positive exponent',
    desc: 'Writes a number less than 1 with a positive power of ten.',
    concepts: ['g8-scinot'],
    say: 'Numbers less than 1 have negative exponents: $0.004 = 4 \\times 10^{-3}$. A positive exponent makes a number big.',
  },
  'sci-add-coefficients': {
    name: 'Added the coefficients',
    desc: 'Adds the front numbers when multiplying numbers in scientific notation.',
    concepts: ['g8-scinot'],
    say: 'When multiplying, multiply the front numbers and add the exponents: $(2 \\times 10^3)(4 \\times 10^5) = 8 \\times 10^8$.',
  },
  'sci-normalize': {
    name: 'Moved the point without fixing the exponent',
    desc: 'Rewrites 12 × 10⁷ as 1.2 × 10⁷.',
    concepts: ['g8-scinot'],
    say: 'When the front number gets 10 times smaller (12 becomes 1.2), the power of ten must get 10 times bigger: add 1 to the exponent.',
  },

  /* ------------------------------ data & statistics ----------------------------- */
  'stat-question': {
    name: 'Picked a question with one answer',
    desc: 'Chooses a question with a single fixed answer as a statistical question.',
    concepts: ['g6-statq'],
    say: 'A statistical question expects answers that vary. “How tall is the Eiffel Tower?” has one answer; “How tall are the trees in this park?” has many.',
  },
  'mean-median-outlier': {
    name: 'Thought an outlier moves the median as much as the mean',
    desc: 'Does not see that every value enters the mean but only the middle position sets the median.',
    concepts: ['g6-center'],
    say: 'An outlier pulls the mean toward it because every value goes into the sum. The median depends only on the middle position, so it barely moves.',
  },
  'biased-sample': {
    name: 'Chose a convenient sample',
    desc: 'Treats friends, a club or the first people in line as representative.',
    concepts: ['g7-sampling'],
    say: 'Friends, a club or the first people in line are easy to ask but not like everyone else. A random sample gives every member the same chance of being picked.',
  },
  'gap-vs-spread': {
    name: 'Judged a difference without the spread',
    desc: 'Decides whether two groups differ from the gap in centers alone.',
    concepts: ['g7-compare'],
    say: 'Compare the gap with the spread: divide the difference in means by the MAD. Two MADs or more is a big difference; less means the groups overlap a lot.',
  },
  'association-direction': {
    name: 'Misjudged the association',
    desc: 'Mixes up positive, negative and no association.',
    concepts: ['g8-scatter'],
    say: 'Ask what happens to the second quantity as the first grows: it tends to rise (positive), fall (negative) or show no pattern (no association).',
  },
  'sd-spread': {
    name: 'Did not look at distance from the mean',
    desc: 'Picks a data set with values close together (or identical) as having the larger standard deviation.',
    concepts: ['a1-stats'],
    say: 'Standard deviation measures how far values typically sit from the mean. Values far from the mean give a large SD; identical values give 0.',
  },
  'sd-size-not-spread': {
    name: 'Thought bigger numbers mean more spread',
    desc: 'Equates large values with a large standard deviation.',
    concepts: ['a1-stats'],
    say: 'Standard deviation measures spread, not size. Large values packed close together have a small SD.',
  },
  'correlation-reading': {
    name: 'Misread the correlation coefficient',
    desc: 'Confuses the sign of r (direction) with its size (strength).',
    concepts: ['a1-regression'],
    say: 'Read r in two parts: the sign gives the direction, and the size $|r|$ gives the strength (near 1 strong, near 0 weak).',
  },
  'correlation-causation': {
    name: 'Took correlation as causation',
    desc: 'Concludes that one variable causes the other from an association alone.',
    concepts: ['a1-regression'],
    say: 'A correlation alone does not show that one thing causes the other. Look for a lurking variable that pushes both up together.',
  },
  'experiment-vs-observational': {
    name: 'Mixed up experiments and observational studies',
    desc: 'Does not use “who assigns the treatment” to tell the designs apart.',
    concepts: ['a2-inference'],
    say: 'An experiment assigns the treatment, ideally at random. An observational study only records what already happens. Only a randomized experiment can show cause and effect.',
  },
  'margin-of-error': {
    name: 'Ignored the margin of error',
    desc: 'Treats a poll estimate as exact.',
    concepts: ['a2-inference'],
    say: 'A poll gives a range: estimate ± margin. If 50% is inside that range, the true value could be on either side of 50%.',
  },

  /* ---------------------------- probability & counting ---------------------------- */
  'prob-part-to-part': {
    name: 'Compared favorable to unfavorable outcomes',
    desc: 'Writes red : blue (part to part) instead of red out of all.',
    concepts: ['g7-probability'],
    say: 'Probability is favorable outcomes over all outcomes: 3 red marbles out of 3 + 5 is $\\frac{3}{8}$, not $\\frac{3}{5}$.',
  },
  'prob-wrong-outcome': {
    name: 'Counted the other outcome',
    desc: 'Uses the count for the opposite event or another group.',
    concepts: ['g7-probability', 'ge-probability'],
    say: 'Count the outcomes the question asks about. The other color or group gives the probability of a different event.',
  },
  'prob-one-outcome': {
    name: 'Counted only one favorable outcome',
    desc: 'Puts 1 on top when several outcomes are favorable.',
    concepts: ['g7-probability'],
    say: 'Count every outcome that works. If 3 marbles are red, there are 3 favorable outcomes, not 1.',
  },
  'prob-complement': {
    name: 'Found the probability of the opposite event',
    desc: 'Counts the outcomes that do not satisfy the condition.',
    concepts: ['g7-probability'],
    say: '“Greater than 4” on a die means 5 or 6. Counting the numbers that are not greater gives the opposite event, $1 - P$.',
  },
  'prob-inclusive': {
    name: 'Included the boundary number',
    desc: 'Counts k itself in “greater than k”.',
    concepts: ['g7-probability'],
    say: '“Greater than 4” does not include 4. List only the outcomes that are strictly greater.',
  },
  'dice-order': {
    name: 'Treated (2, 5) and (5, 2) as the same roll',
    desc: 'Counts unordered pairs, so sums come out too unlikely.',
    concepts: ['g7-compound'],
    say: 'The two dice are different, so (2, 5) and (5, 2) are different outcomes. List the ordered pairs: there are 36 in all.',
  },
  'sums-equally-likely': {
    name: 'Thought every sum is equally likely',
    desc: 'Uses 1/11 because there are 11 possible sums.',
    concepts: ['g7-compound'],
    say: 'There are 11 possible sums, but they are not equally likely: 7 can be rolled 6 ways and 2 only 1 way. Count the ways out of 36.',
  },
  'compound-one-event': {
    name: 'Used only one of the events',
    desc: 'Gives the probability of one event when both must happen.',
    concepts: ['g7-compound'],
    say: 'Both events must happen. For independent events, multiply: $P(A \\text{ and } B) = P(A) \\cdot P(B)$.',
  },
  'compound-add': {
    name: 'Added the probabilities for “and”',
    desc: 'Adds P(A) and P(B) for two events that must both happen.',
    concepts: ['g7-compound'],
    say: '“And” for independent events multiplies the probabilities, so the answer is smaller than either one. Adding can even give more than 1.',
  },
  'outcomes-added': {
    name: 'Added the numbers of outcomes',
    desc: 'Counts 2 + 6 = 8 outcomes for a coin and a die instead of 2 × 6 = 12.',
    concepts: ['g7-compound'],
    say: 'A coin (2 outcomes) and a die (6 outcomes) make $2 \\times 6 = 12$ equally likely pairs, not $2 + 6$.',
  },
  'conditional-given': {
    name: 'Divided by the wrong total',
    desc: 'Uses the grand total or the other variable’s total for P(A | B).',
    concepts: ['ge-probability'],
    say: 'In $P(A \\mid B)$ the group after the bar is your new whole. Divide by the total of that group only.',
  },
  'add-overlap': {
    name: 'Counted the overlap twice',
    desc: 'Uses P(A) + P(B) for P(A or B) when the events overlap.',
    concepts: ['ge-probability'],
    say: 'Adding $P(A)$ and $P(B)$ counts the outcomes in both twice. Subtract the overlap once: $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$.',
  },
  'and-or-mixup': {
    name: 'Multiplied for “or”',
    desc: 'Multiplies the probabilities when the question asks for A or B.',
    concepts: ['ge-probability'],
    say: 'Multiplying gives the chance that both happen (for independent events). “Or” adds the chances and subtracts the overlap.',
  },
  'order-matters': {
    name: 'Misjudged whether order matters',
    desc: 'Uses a permutation for a selection or a combination for an arrangement.',
    concepts: ['ge-counting'],
    say: 'Ask: does rearranging the same choices make something new? If yes (podium places, codes, officers), it is a permutation; if no (a team, toppings), it is a combination.',
  },

  /* ---------------------------------- geometry ---------------------------------- */
  'triangle-inequality': {
    name: 'Misapplied the triangle inequality',
    desc: 'Accepts sides whose two shorter lengths do not add to more than the longest, or rejects ones that do.',
    concepts: ['g7-triangles'],
    say: 'The two shorter sides must add to more than the longest side. If they only equal it, they lie flat; if they add to less, they cannot meet.',
  },
  'cross-section-direction': {
    name: 'Pictured the cut in the wrong direction',
    desc: 'Gives the cross section for a different direction of slicing.',
    concepts: ['g7-crosssection'],
    say: 'Check the direction of the cut. Parallel to the base copies the base; straight down through the middle shows the side profile.',
  },
  'cross-section-faces': {
    name: 'Imagined edges the solid cannot make',
    desc: 'Expects curves from flat faces or more sides than the solid has faces.',
    concepts: ['g7-crosssection'],
    say: 'A flat cut through flat faces gives straight edges, one for each face it crosses. Curves come only from curved surfaces.',
  },
  'conditional-forms': {
    name: 'Mixed up converse, inverse and contrapositive',
    desc: 'Confuses which parts are swapped and which are negated.',
    concepts: ['ge-logic'],
    say: 'For “if p, then q”: the converse swaps the parts (if q, then p), the inverse negates both (if not p, then not q), and the contrapositive does both (if not q, then not p).',
  },
  'converse-equivalent': {
    name: 'Thought the converse is equivalent',
    desc: 'Assumes the converse or inverse has the same truth value as the original.',
    concepts: ['ge-logic'],
    say: 'Only the contrapositive always has the same truth value as the original. The converse and the inverse can be false when the original is true.',
  },
  'counterexample-supports': {
    name: 'Chose an example that agrees with the claim',
    desc: 'Offers a case where the claim is true as a counterexample.',
    concepts: ['ge-logic'],
    say: 'A counterexample must meet the “if” part but break the “then” part. An example where the claim holds does not disprove it.',
  },
  'counterexample-hypothesis': {
    name: 'Chose an example outside the claim',
    desc: 'Offers a case that does not satisfy the hypothesis.',
    concepts: ['ge-logic'],
    say: 'A counterexample has to satisfy the hypothesis first. Something the claim does not talk about cannot disprove it.',
  },
  'congruence-criteria': {
    name: 'Named the wrong congruence criterion',
    desc: 'Mixes up included and non-included parts (SAS vs SSA, ASA vs AAS).',
    concepts: ['ge-congruence'],
    say: 'Read the parts in order around the triangle. SAS has the angle between the two sides; ASA has the side between the two angles; AAS has a side that is not between them.',
  },
  'ssa-aaa': {
    name: 'Trusted SSA or AAA',
    desc: 'Thinks SSA or AAA proves congruence, or doubts a valid criterion.',
    concepts: ['ge-congruence', 'ge-constructions'],
    say: 'SSS, SAS, ASA and AAS always prove congruence. SSA and AAA do not: SSA can fit two different triangles, and AAA fixes only the shape, not the size.',
  },
  'quad-diagonals': {
    name: 'Mixed up the diagonal properties',
    desc: 'Assigns perpendicular, congruent or bisecting diagonals to the wrong quadrilateral.',
    concepts: ['ge-parallelograms'],
    say: 'Parallelogram: diagonals bisect each other. Rectangle: they are also equal in length. Rhombus: they are also perpendicular. A square has all three.',
  },
  'perp-bisector': {
    name: 'Misread the perpendicular bisector',
    desc: 'Does not see that its points are equidistant from the endpoints.',
    concepts: ['ge-constructions'],
    say: 'Every point on the perpendicular bisector of AB is the same distance from A as from B. That is why the construction uses equal arcs from both ends.',
  },
  'hexagon-construction': {
    name: 'Miscounted the compass steps',
    desc: 'Does not see that radius-length chords make equilateral triangles.',
    concepts: ['ge-constructions'],
    say: 'Chords as long as the radius make equilateral triangles with the center: $6 \\times 60° = 360°$, so six steps close a regular hexagon.',
  },
  'construction-tools': {
    name: 'Mixed up the construction tools',
    desc: 'Thinks a compass or unmarked straightedge is not allowed, or that measuring is.',
    concepts: ['ge-constructions'],
    say: 'Classical constructions use only a compass and an unmarked straightedge. Nothing is measured: no ruler markings and no protractor.',
  },
  'construction-why': {
    name: 'Missed why the construction works',
    desc: 'Justifies a compass construction with angles instead of the equal lengths it creates.',
    concepts: ['ge-constructions'],
    say: 'Compass arcs copy lengths, not angles, so the triangles in a construction have three pairs of equal sides: SSS.',
  },
  'similarity-criteria': {
    name: 'Trusted an invalid similarity test',
    desc: 'Rejects AA~, SAS~ or SSS~, or does not see that SSA~ fails.',
    concepts: ['ge-similarity'],
    say: 'AA~, SAS~ (two sides in proportion with the included angle equal) and SSS~ prove similarity. SSA~ does not, because the third side can swing into two positions.',
  },
  'soh-cah-toa': {
    name: 'Used the wrong trig ratio',
    desc: 'Pairs sine, cosine or tangent with the wrong sides.',
    concepts: ['ge-trig'],
    say: 'SOH CAH TOA: $\\sin = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos = \\frac{\\text{adj}}{\\text{hyp}}$, $\\tan = \\frac{\\text{opp}}{\\text{adj}}$. Name the sides from the angle you are using.',
  },
  'trig-reciprocal': {
    name: 'Turned the ratio upside down',
    desc: 'Puts the hypotenuse on top of a sine or cosine ratio.',
    concepts: ['ge-trig'],
    say: 'Hypotenuse over opposite is the reciprocal of sine (cosecant). Sine and cosine always have the hypotenuse on the bottom, so they are never more than 1.',
  },
  'inscribed-half': {
    name: 'Forgot the inscribed angle is half its arc',
    desc: 'Gives the full arc, or guesses, for an inscribed angle.',
    concepts: ['ge-circles'],
    say: 'An inscribed angle is half of its intercepted arc. A semicircle is a 180° arc, so an angle inscribed in it is 90°.',
  },
  'radian-conversion': {
    name: 'Converted to radians with the wrong factor',
    desc: 'Uses π/90 or π/360, or just writes the degrees next to π.',
    concepts: ['ge-arc-sector'],
    say: 'A half turn is 180° and also π radians, so multiply degrees by $\\frac{\\pi}{180}$: $60° = \\frac{\\pi}{3}$.',
  },
  'midpoint-average': {
    name: 'Did not average the coordinates',
    desc: 'Subtracts, forgets to halve, or mixes x with y when finding a midpoint.',
    concepts: ['ge-coordgeo'],
    say: 'The midpoint averages the two x-coordinates and averages the two y-coordinates: add each pair and divide by 2.',
  },
  'perp-slope': {
    name: 'Did not take the negative reciprocal',
    desc: 'Gives the same slope, its opposite, or its reciprocal for a perpendicular line.',
    concepts: ['ge-coordgeo'],
    say: 'Perpendicular slopes are negative reciprocals: flip the fraction and change the sign, so their product is $-1$. Slope 2 pairs with $-\\frac12$.',
  },
  'parallel-perp-slopes': {
    name: 'Misjudged parallel or perpendicular',
    desc: 'Uses the intercepts, or a sign or reciprocal alone, to decide.',
    concepts: ['ge-coordgeo'],
    say: 'Compare slopes only. Equal slopes: parallel. Slopes that multiply to $-1$: perpendicular. Anything else: neither.',
  },
  'cavalieri': {
    name: 'Thought slanting changes the volume',
    desc: 'Believes an oblique solid has a different volume from a right one with the same base and height.',
    concepts: ['ge-volume'],
    say: 'Cavalieri: solids with the same height and the same cross-section area at every level have the same volume, like a straight and a leaning stack of coins.',
  },
  'revolution-shape': {
    name: 'Pictured the wrong solid of revolution',
    desc: 'Does not see the circles traced by each point of a spinning shape.',
    concepts: ['ge-solids'],
    say: 'Each point of a spinning shape traces a circle around the axis. A rectangle sweeps a cylinder, a right triangle a cone, a semicircle a sphere, and a circle away from the axis a torus.',
  },

  /* ---------------------------- precalculus & calculus ---------------------------- */
  'vector-components': {
    name: 'Combined the wrong components',
    desc: 'Subtracts, multiplies or mixes components when adding vectors.',
    concepts: ['pc-vectors'],
    say: 'Add vectors component by component: $\\langle a, b \\rangle + \\langle c, d \\rangle = \\langle a + c, b + d \\rangle$, horizontal with horizontal and vertical with vertical.',
  },
  'matrix-vector-product': {
    name: 'Multiplied the matrix by columns',
    desc: 'Uses columns instead of rows, or only the diagonal entries.',
    concepts: ['pc-matrices'],
    say: 'Each entry of the result is a row of the matrix times the vector: the top is $ax + by$ and the bottom is $cx + dy$.',
  },
  'matrix-columns': {
    name: 'Misread what a matrix does',
    desc: 'Picks a reflection or shear matrix for a rotation.',
    concepts: ['pc-matrices'],
    say: 'Read a matrix by its columns: the first column is where $(1, 0)$ lands and the second is where $(0, 1)$ lands. Check those against the transformation you want.',
  },
  'polar-multiply': {
    name: 'Combined the polar parts the wrong way',
    desc: 'Adds the moduli or multiplies or subtracts the angles.',
    concepts: ['pc-polar'],
    say: 'In polar form, multiplying complex numbers multiplies the lengths and adds the angles: $r_1 r_2$ at angle $\\theta_1 + \\theta_2$.',
  },
  'conic-slice': {
    name: 'Matched the slice to the wrong conic',
    desc: 'Does not connect the tilt of the plane with the conic it cuts.',
    concepts: ['pc-conics'],
    say: 'The tilt of the plane decides the conic. Flat: circle. A little tilted: ellipse. Parallel to the side: parabola. Cutting both halves of the cone: hyperbola.',
  },
  'conic-equation': {
    name: 'Misread a conic’s equation',
    desc: 'Does not use the signs and coefficients of the squared terms.',
    concepts: ['pc-conics'],
    say: 'Look at the squared terms. Both present with the same sign: a circle if the coefficients match, an ellipse if not. Opposite signs: a hyperbola. Only one squared variable: a parabola.',
  },
  'range-angle': {
    name: 'Picked the wrong angle for maximum range',
    desc: 'Chooses a steeper or flatter launch angle than 45° for the longest range.',
    concepts: ['pc-parametric'],
    say: 'The range depends on $\\sin 2\\theta$, which is largest when $2\\theta = 90°$. So 45° goes farthest; 30° and 60° tie, and 90° lands where it started.',
  },
  'power-rule': {
    name: 'Slipped on the power rule',
    desc: 'Forgets to multiply by the exponent, to lower it, or adds the exponent to the coefficient.',
    concepts: ['ca-diffrules', 'ca-derivative'],
    say: 'Power rule: bring the exponent down as a factor, then lower the exponent by 1: $\\frac{d}{dx}(ax^n) = anx^{n-1}$.',
  },
  'chain-rule': {
    name: 'Forgot the inner derivative',
    desc: 'Differentiates the outer function but not the inside (chain rule slip).',
    concepts: ['ca-diffrules'],
    say: 'Chain rule: differentiate the outside, keep the inside as it is, then multiply by the derivative of the inside: $\\frac{d}{dx} f(g(x)) = f\'(g(x))\\,g\'(x)$.',
  },
  'product-rule': {
    name: 'Multiplied the derivatives',
    desc: 'Writes (fg)′ as f′g′, or keeps only one of the two terms.',
    concepts: ['ca-diffrules'],
    say: 'The derivative of a product is not the product of the derivatives. Differentiate one factor at a time and add: $(fg)\' = f\'g + fg\'$.',
  },
  'antiderivative-power': {
    name: 'Went the wrong way on an antiderivative',
    desc: 'Differentiates instead, forgets to divide by the new exponent, or does not raise the exponent.',
    concepts: ['ca-ftc'],
    say: 'To undo the power rule, raise the exponent by 1 and divide by the new exponent: $\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$. Check by differentiating your answer.',
  },
  'ftc-part1': {
    name: 'Misapplied FTC Part 1',
    desc: 'Integrates or differentiates the integrand instead of evaluating it at x.',
    concepts: ['ca-ftc'],
    say: 'FTC Part 1: the rate at which $\\int_a^x f(t)\\,dt$ grows is the height of the curve at x, so the derivative is just $f(x)$.',
  },
  'proportional-growth': {
    name: 'Did not recognize exponential growth',
    desc: 'Solves y′ = ky with a linear or power function, or the wrong sign of k.',
    concepts: ['ca-diffeq'],
    say: 'When the rate is proportional to the amount, $y\' = ky$, the solution is exponential: $y = Ce^{kt}$, growing for $k > 0$. Differentiate to check: $(Ce^{kt})\' = kCe^{kt}$.',
  },
  /* ---------------- answer by doing (roadmap §4): grades 6–12 ---------------- */
  'percent-point-shift': {
    name: 'Moved the point the wrong way for a percent',
    desc: 'Treats 40% as 4 hundredths or 5% as 50 hundredths: the decimal point moves the wrong number of places.',
    concepts: ['g6-percent'],
    say: 'Percent means "per hundred": 40% is 40 out of 100, which is 0.40. On a 100-square grid, shade 40 squares.',
  },
  'compose-outside': {
    name: 'Changed the output instead of the input',
    desc: 'Writes f(x + 3) as f(x) + 3 or f(2x) as 2f(x): changes the output instead of replacing x.',
    concepts: ['a1-functions'],
    say: 'In $f(x + 3)$, every $x$ in the rule is replaced by $(x + 3)$. Adding 3 after using the rule gives $f(x) + 3$, a different function.',
  },
  'proof-circular': {
    name: 'Used the conclusion before proving it',
    desc: 'Puts the statement to be proved (or a fact that follows from it) before the steps that justify it.',
    concepts: ['ge-congruence', 'ge-triangle-thm', 'ge-parallelograms'],
    say: 'A proof can only use what is given or already shown. The statement you are proving comes last, after every step it depends on.',
  },
} satisfies Record<string, Entry>;

export type MisconceptionId = keyof typeof CATALOG;

export const MISCONCEPTIONS: Misconception[] = (Object.entries(CATALOG) as [MisconceptionId, Entry][]).map(([id, m]) => ({ id, ...m }));

const byId = new Map(MISCONCEPTIONS.map((m) => [m.id as string, m]));

/** Look up a misconception by id (undefined for unknown ids). */
export function misconception(id: string): Misconception | undefined {
  return byId.get(id);
}

/** Misconceptions linked to a concept. */
export function misconceptionsFor(conceptId: string): Misconception[] {
  return MISCONCEPTIONS.filter((m) => m.concepts.includes(conceptId));
}
