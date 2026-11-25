/**
 * Misconception catalog (v1: Kindergarten–Grade 5).
 *
 * Each entry names a common faulty idea, describes it for adults, links it to
 * the concepts where it shows up, and gives a short message for the learner.
 * Multiple-choice generators tag a distractor with the misconception that
 * produces it (see `tag()` in src/challenges/problem.ts), and a learner who
 * picks that distractor sees the message. Messages for K–2 concepts are read
 * aloud to Explorers, so they use very short sentences.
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

  /* ------------------------ measurement, time, money ----------------------- */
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
    concepts: ['g1-halves', 'g2-fractions'],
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
    concepts: ['k-sub', 'k-decompose', 'g1-halves', 'g3-unitfrac'],
    say: 'Read the question again. Count only the parts it asks about.',
  },
  'numerator-counts': {
    name: 'Lost track of what the top number counts',
    desc: 'Does not see n/d as n copies of the unit fraction 1/d.',
    concepts: ['g3-unitfrac'],
    say: 'The top number counts the pieces: 3/8 means 3 pieces, each one 1/8.',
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
  'area-perimeter': {
    name: 'Mixed up area and perimeter',
    desc: 'Finds the distance around when the question asks for the space inside, or the reverse.',
    concepts: ['g3-area'],
    say: 'Area counts the squares inside. Perimeter is the distance around the edge.',
  },
  'coord-swap': {
    name: 'Swapped the coordinates',
    desc: 'Writes (up, across) instead of (across, up).',
    concepts: ['g5-coord'],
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
