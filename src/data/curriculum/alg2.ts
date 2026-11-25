/** Algebra II — Logarithm Labyrinth. Stage 4 (Theorist). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, tag, tags, steps, widgetQ, exprQ, graphQ, orderQ, orderBy } from '../../challenges/problem';
import { Frac, round, expr, fmt, num as n2 } from '../../core/frac';
import { P, xm, xmi, plus } from './explain';
import type { Concept } from '../types';

/** A complex number a + bi in TeX: "3 - 2i", "-i", "4", "5i". */
const cx = (re: number, im: number): string => {
  const imPart = Math.abs(im) === 1 ? 'i' : `${Math.abs(im)}i`;
  if (im === 0) return `${re}`;
  if (re === 0) return `${im < 0 ? '-' : ''}${imPart}`;
  return `${re} ${im < 0 ? '-' : '+'} ${imPart}`;
};

const D2R = Math.PI / 180;

const concepts: Concept[] = [
  def({
    id: 'a2-complex',
    title: 'Complex Numbers',
    grade: 11,
    domain: 'number',
    std: ['N.CN.A.1', 'N.CN.A.2', 'N.CN.A.3', 'N.CN.C.7'],
    prereqs: ['a1-quad-solve', 'a1-radicals'],
    related: ['pc-polar'],
    summary: 'Define $i$ with $i^2 = -1$; add, multiply and divide $a + bi$; every quadratic now has solutions.',
    bigIdea: 'Multiplying by $i$ is a **90° rotation** in the complex plane: do it twice and you face backwards, which is why $i^2 = -1$.',
    hook: '⚡ Engineers designing your phone’s circuits use "imaginary" numbers every day. How can a number that seemed impossible be so useful?',
    lenses: [
      symbol('Arithmetic', '$(3 + 2i) + (1 - 5i) = 4 - 3i$. $(3 + 2i)(1 - 5i) = 3 - 15i + 2i - 10i^2 = 13 - 13i$. Conjugate of $a + bi$ is $a - bi$; $(a + bi)(a - bi) = a^2 + b^2$.'),
      hands('Rotate by i', 'In the complex plane, multiply a point by $i$ repeatedly: it spins 90° each time and returns after four turns.', 0),
      proof('Why i² = −1 Is Rotation', 'Multiplying by $-1$ is a 180° turn. If multiplying by $i$ is a 90° turn, two of them make 180°: $i \\cdot i = -1$. Rotation gives the "impossible" number a geometric home.'),
      model('Solving Any Quadratic', '$x^2 + 2x + 5 = 0 \\Rightarrow x = \\tfrac{-2 \\pm \\sqrt{-16}}{2} = -1 \\pm 2i$. Negative discriminants now give complex conjugate pairs.'),
    ],
    realWorld: ['AC electrical circuits', 'Signal processing (audio, Wi-Fi)', 'Fractals like the Mandelbrot set'],
    explore: [W('complex', { mode: 'multiply' }), W('complex', { mode: 'plane' }, '🌐 Complex Plane')],
    vocab: ['imaginary unit', 'complex number', 'conjugate', 'complex plane'],
    gen: (r, L) => {
      const a = r.int(-6, 6);
      const b = r.nz(-6, 6);
      const c = r.int(-6, 6);
      const d = r.nz(-6, 6);
      if (L === 1) {
        const k = r.int(2, 40);
        const ans = ['1', 'i', '-1', '-i'][k % 4];
        return mc(`$i^{${k}} = \\,?$`, `$${ans}$`, ['$i$', '$-1$', '$-i$', '$1$'].map((x) => (x === `$${ans}$` ? x : tag(x, 'i-powers-cycle'))), {
          keep: true,
          hint: 'The powers of i repeat every 4 steps: $i, -1, -i, 1$. Divide the exponent by 4.',
          explain: steps(`$${k} = 4 \\cdot ${Math.floor(k / 4)} + ${k % 4}$, and $i^4 = 1$.`, `So $i^{${k}} = i^{${k % 4}} = ${ans}$.`),
        });
      }
      if (L === 2)
        return mc(`$(${cx(a, b)}) + (${cx(c, d)}) = \\,?$`, `$${cx(a + c, b + d)}$`, [tag(`$${cx(a + c, b - d)}$`, 'complex-combine'), tag(`$${cx(a - c, b + d)}$`, 'complex-combine'), tag(`$${cx(a * c, b * d)}$`, 'complex-combine')], {
          hint: 'Add the real parts together and the imaginary parts together.',
          explain: steps(`Real parts: $${a} + ${P(c)} = ${a + c}$.`, `Imaginary parts: $${b} + ${P(d)} = ${b + d}$.`, `Sum: $${cx(a + c, b + d)}$.`),
        });
      const re = a * c - b * d;
      const im = a * d + b * c;
      return mc(`$(${cx(a, b)})(${cx(c, d)}) = \\,?$`, `$${cx(re, im)}$`, [tag(`$${cx(a * c + b * d, im)}$`, 'i-squared'), tag(`$${cx(a * c, b * d)}$`, 'complex-foil'), tag(`$${cx(re, a * d - b * c)}$`, 'sign-slip')], {
        hint: 'Multiply every part by every part, then use $i^2 = -1$.',
        explain: steps(`Real part: $${P(a)} \\cdot ${P(c)} + ${P(b)} \\cdot ${P(d)} \\cdot i^2 = ${a * c} - ${P(b * d)} = ${re}$.`, `Imaginary part: $${P(a)} \\cdot ${P(d)} + ${P(b)} \\cdot ${P(c)} = ${im}$.`, `Product: $${cx(re, im)}$.`),
      });
    },
  }),

  def({
    id: 'a2-polyfunc',
    title: 'Polynomial Functions',
    grade: 11,
    domain: 'func',
    std: ['F.IF.C.7c', 'A.APR.B.3'],
    prereqs: ['a1-quad-graph', 'a1-factoring'],
    related: ['ca-diffrules'],
    summary: 'Graph polynomials from their zeros, multiplicities and end behavior; degree $n$ means at most $n$ zeros and $n - 1$ turns.',
    bigIdea: 'Factored form is a **blueprint**: each factor $(x - r)$ plants a zero at $r$; the leading term decides where the arms point.',
    hook: '🎢 Roller coaster designers sketch tracks that dip below and rise above ground at planned points. Polynomials let them place every crossing exactly.',
    lenses: [
      symbol('Reading the Blueprint', '$f(x) = 2(x + 1)(x - 2)^2(x - 4)$: zeros $-1, 2, 4$; at $x = 2$ (multiplicity 2) the graph **touches and turns**; degree 4 with positive lead → both ends up.'),
      hands('Place the Zeros', 'Drag the roots along the axis and watch the curve rebuild through them. Double a root to make the graph bounce.', 0),
      proof('Why End Behavior Is the Leading Term', 'For large $|x|$, $\\dfrac{a_n x^n + \\cdots + a_0}{a_n x^n} \\to 1$ because the lower terms become negligible: the leading term dominates.'),
      model('Box Volume', 'Cut squares of side $x$ from a 20 × 30 sheet and fold: $V(x) = x(20 - 2x)(30 - 2x)$, a cubic with zeros 0, 10, 15. Only $0 < x < 10$ makes physical sense.'),
    ],
    realWorld: ['Roller coaster and road design', 'Volume optimization in packaging', 'Approximating complicated curves'],
    explore: [W('graph', { fn: 'poly' })],
    gen: (r, L) => {
      const rts = r.sample([-4, -3, -2, -1, 1, 2, 3, 4], 3).sort((a, b) => a - b);
      const f = rts.map((v) => xm(v)).join('');
      if (L === 1) {
        const f0 = -rts[0] * rts[1] * rts[2];
        return mc(`Which is a zero of $f(x) = ${f}$?`, rts[1], [tag(-rts[1], 'shift-sign'), tag(f0, 'intercept-vs-zero'), tag(0, 'intercept-vs-zero')].filter((t) => !rts.includes(t.v as number)), {
          hint: 'A product is zero when one of its factors is zero. Which x makes a factor zero?',
          explain: steps(`$f(x) = 0$ when $${xmi(rts[0])} = 0$, $${xmi(rts[1])} = 0$ or $${xmi(rts[2])} = 0$.`, `The zeros are ${rts.join(', ')}, so **${rts[1]}** is a zero.`),
        });
      }
      if (L === 2) {
        const n = r.int(3, 6);
        const lead = r.sign();
        const up = lead > 0;
        const ans = n % 2 === 0 ? (up ? 'both ends up' : 'both ends down') : up ? 'falls left, rises right' : 'rises left, falls right';
        return mc(`End behavior of $f(x) = ${lead < 0 ? '-' : ''}x^{${n}} + \\cdots$?`, ans, ['both ends up', 'both ends down', 'falls left, rises right', 'rises left, falls right'].map((x) => (x === ans ? x : tag(x, 'end-behavior'))), {
          keep: true,
          hint: 'Only the leading term matters for large |x|. Is the degree even or odd? Is the leading coefficient positive or negative?',
          explain: steps(`Degree ${n} is ${n % 2 ? 'odd, so the two ends point opposite ways' : 'even, so both ends point the same way'}.`, `The leading coefficient is ${up ? 'positive, so the right end rises' : 'negative, so the right end falls'}: **${ans}**.`),
        });
      }
      const m = r.int(1, 3);
      const ans = m % 2 ? 'crosses the x-axis' : 'touches and turns around';
      return mc(`At a zero of multiplicity ${m}, the graph…`, ans, [m % 2 ? 'touches and turns around' : 'crosses the x-axis', 'has a vertical asymptote'].map((x) => tag(x, 'multiplicity-behavior')), {
        keep: true,
        hint: 'Near the zero, the graph looks like $(x - r)^m$. Does that change sign at r?',
        explain: steps(`$(x - r)^{${m}}$ ${m % 2 ? 'changes sign at r, because an odd power keeps the sign of $x - r$' : 'never changes sign, because an even power is never negative'}.`, `So the graph **${ans}**. (Polynomials never have vertical asymptotes.)`),
      });
    },
  }),

  def({
    id: 'a2-polydiv',
    title: 'Polynomial Division & the Remainder Theorem',
    grade: 11,
    domain: 'alg',
    std: ['A.APR.B.2', 'A.APR.D.6'],
    prereqs: ['a1-polynomials', 'g4-longdiv'],
    summary: 'Divide polynomials (long division, synthetic division); $p(a)$ equals the remainder of $p(x) \\div (x - a)$.',
    bigIdea: '**Remainder Theorem:** $p(a)$ is the remainder when dividing by $(x - a)$. So $p(a) = 0$ means $(x - a)$ is a factor.',
    hook: '🔦 You suspect $x = 2$ is a root of $x^3 - 6x^2 + 11x - 6$. Instead of factoring blindly, one quick test confirms it, and finds the rest!',
    lenses: [
      symbol('Long Division Mirrors Numbers', '$(x^3 - 6x^2 + 11x - 6) \\div (x - 2) = x^2 - 4x + 3$ with remainder 0, exactly like $156 \\div 12 = 13$.'),
      visual('Synthetic Division', 'Bring down, multiply by 2, add, repeat: coefficients 1, −6, 11, −6 become 1, −4, 3 | 0. A compact algorithm for dividing by $(x - a)$.', 0),
      proof('The Remainder Theorem', 'Division gives $p(x) = (x - a)q(x) + R$. Substitute $x = a$: $p(a) = 0 \\cdot q(a) + R = R$. ∎'),
      model('Finding All Roots', '$p(2) = 0$, so divide: $x^2 - 4x + 3 = (x - 1)(x - 3)$. Roots: 1, 2, 3.'),
    ],
    realWorld: ['Error-correcting codes (QR codes, CDs)', 'Simplifying rational expressions', 'Root finding in engineering'],
    explore: [W('graph', { fn: 'poly' })],
    gen: (r, L) => {
      const a = r.int(-4, 4);
      const c = [1, r.int(-5, 5), r.int(-8, 8), r.int(-9, 9)];
      const p = (x: number) => c[0] * x ** 3 + c[1] * x * x + c[2] * x + c[3];
      const ptex = expr([c[0], 'x^3'], [c[1], 'x^2'], [c[2], 'x'], [c[3], '']);
      if (L <= 2)
        return num(`Find the remainder when $${ptex}$ is divided by $${xm(a)}$.`, p(a), {
          hint: `Remainder Theorem: the remainder when dividing by $(x - a)$ is $p(a)$. Which a makes $${xmi(a)}$ zero?`,
          explain: steps(`$${xmi(a)}$ is zero at $x = ${a}$, so the remainder is $p(${a})$.`, `$p(${a}) = ${P(a)}^3${c[1] ? ` ${c[1] < 0 ? '-' : '+'} ${Math.abs(c[1])} \\cdot ${P(a)}^2` : ''}${c[2] ? ` ${c[2] < 0 ? '-' : '+'} ${Math.abs(c[2])} \\cdot ${P(a)}` : ''}${plus(c[3])} = ${p(a)}$.`),
        });
      const r1 = r.int(-3, 3);
      const r2 = r.int(-3, 3);
      const r3 = r.int(-3, 3);
      const b = -(r1 + r2 + r3);
      const cc = r1 * r2 + r1 * r3 + r2 * r3;
      const d = -(r1 * r2 * r3);
      const test = r.pick([r1, r1 + 1, -r1 || 2]);
      const val = test ** 3 + b * test * test + cc * test + d;
      const ans = val === 0 ? 'Yes' : 'No';
      return mc(`Is $${xm(test)}$ a factor of $${expr([1, 'x^3'], [b, 'x^2'], [cc, 'x'], [d, ''])}$?`, ans, ['Yes', 'No'].map((v) => (v === ans ? v : tag(v, 'factor-theorem'))), {
        keep: true,
        hint: `Factor Theorem: $(x - a)$ is a factor exactly when $p(a) = 0$. Substitute the x that makes $${xmi(test)}$ zero.`,
        explain: steps(`$${xmi(test)}$ is zero at $x = ${test}$, so compute $p(${test})$.`, `$p(${test}) = ${val}$, so ${val === 0 ? `**yes**, $${xm(test)}$ is a factor` : `**no**, it is not a factor (the remainder is ${val})`}.`),
      });
    },
  }),

  def({
    id: 'a2-identities',
    title: 'Polynomial Identities & the Binomial Theorem',
    grade: 11,
    domain: 'alg',
    std: ['A.APR.C.4', 'A.APR.C.5'],
    prereqs: ['a1-polynomials', 'ge-counting'],
    summary: 'Prove identities like $(x^2 + y^2)^2 = (x^2 - y^2)^2 + (2xy)^2$; expand $(a + b)^n$ with Pascal’s triangle.',
    bigIdea: 'The coefficients of $(a + b)^n$ **count combinations**: $\\binom{n}{k}$ ways to choose $k$ of the $b$’s.',
    hook: '🔺 Pascal’s triangle hides powers of 2, Fibonacci numbers and fractal patterns. It also expands $(a + b)^{10}$ in seconds.',
    lenses: [
      symbol('Binomial Theorem', '$(a + b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^k$. Example: $(a + b)^4 = a^4 + 4a^3b + 6a^2b^2 + 4ab^3 + b^4$.'),
      pattern('Pascal’s Triangle', 'Each entry is the sum of the two above: 1; 1 1; 1 2 1; 1 3 3 1; 1 4 6 4 1… Row sums are $2^n$.', 0),
      proof('Why Combinations Appear', 'Expanding $(a + b)^n$ means choosing $a$ or $b$ from each of $n$ factors. The term $a^{n-k}b^k$ arises once for each way to choose which $k$ factors give $b$: $\\binom{n}{k}$ ways.'),
      model('Pythagorean Triples Generator', 'The identity $(x^2 + y^2)^2 = (x^2 - y^2)^2 + (2xy)^2$ generates triples: $x = 2, y = 1$ gives $5^2 = 3^2 + 4^2$.'),
    ],
    realWorld: ['Probability of k successes in n trials', 'Generating Pythagorean triples', 'Approximations like 1.01^10'],
    explore: [W('sequence', { mode: 'pascal' })],
    gen: (r, L) => {
      // Answer by doing: expand a cube of a binomial.
      if (r.chance(0.35)) {
        const a2 = r.nz(-3, 3);
        const sgn = a2 < 0 ? '-' : '+';
        const ans = expr([1, 'x^3'], [3 * a2, 'x^2'], [3 * a2 * a2, 'x'], [a2 ** 3, '']);
        return exprQ(`Expand $(x ${sgn} ${Math.abs(a2)})^3$.`, ans, {
          form: 'expanded',
          wrong: [[expr([1, 'x^3'], [a2 ** 3, '']), 'square-of-sum']],
          hint: 'Use the binomial theorem: the coefficients come from row 3 of Pascal’s triangle, 1 3 3 1.',
          explain: steps(`$(x + b)^3 = x^3 + 3bx^2 + 3b^2x + b^3$ with $b = ${a2}$.`, `$3b = ${3 * a2}$, $3b^2 = ${3 * a2 * a2}$, $b^3 = ${a2 ** 3}$.`, `So the expansion is **$${ans}$**.`),
        });
      }
      const n = r.int(3, 7);
      const k = r.int(1, n - 1);
      const C = (nn: number, kk: number): number => (kk === 0 || kk === nn ? 1 : C(nn - 1, kk - 1) + C(nn - 1, kk));
      const row = Array.from({ length: n + 1 }, (_, i) => C(n, i));
      if (L === 1)
        return num(`Row ${n} of Pascal’s triangle (starting row 0): what is entry ${k} (starting entry 0)?`, C(n, k), {
          hint: 'Each entry is the sum of the two entries above it. Or use $\\binom{n}{k}$.',
          explain: steps(`Row ${n - 1} is ${Array.from({ length: n }, (_, i) => C(n - 1, i)).join(', ')}; adding neighbors gives row ${n}: ${row.join(', ')}.`, `Counting from entry 0, entry ${k} is **${C(n, k)}** $= \\binom{${n}}{${k}}$.`),
        });
      if (L === 2)
        return num(`Coefficient of $a^{${n - k}}b^{${k}}$ in $(a + b)^{${n}}$?`, C(n, k), {
          hint: 'Binomial Theorem: the term with $b^k$ has coefficient $\\binom{n}{k}$, the number of ways to choose which k factors give b.',
          explain: steps(`The coefficient is $\\binom{${n}}{${k}}$.`, `$\\binom{${n}}{${k}} = ${C(n, k)}$ (row ${n} of Pascal’s triangle: ${row.join(', ')}).`),
        });
      const x = r.int(2, 5);
      const y = r.int(1, x - 1);
      return num(`Use $(x^2 + y^2)^2 = (x^2 - y^2)^2 + (2xy)^2$ with $x = ${x}, y = ${y}$. The hypotenuse of the triple is?`, x * x + y * y, {
        hint: 'The hypotenuse is the side whose square stands alone on the left: $x^2 + y^2$.',
        explain: steps(`Legs: $x^2 - y^2 = ${x * x - y * y}$ and $2xy = ${2 * x * y}$. Hypotenuse: $x^2 + y^2 = ${x * x + y * y}$.`, `Check: $${x * x - y * y}^2 + ${2 * x * y}^2 = ${(x * x - y * y) ** 2 + (2 * x * y) ** 2} = ${x * x + y * y}^2$ ✓`),
      });
    },
  }),

  def({
    id: 'a2-rational',
    title: 'Rational Functions',
    grade: 11,
    domain: 'func',
    std: ['A.APR.D.6', 'A.APR.D.7', 'F.IF.C.7d'],
    prereqs: ['a2-polydiv', 'g6-fracdiv'],
    related: ['ca-limits'],
    summary: 'Ratios of polynomials: simplify, find vertical and horizontal asymptotes, holes and intercepts.',
    bigIdea: 'Where the denominator hits zero, the function **explodes** (vertical asymptote) unless a common factor cancels (a hole).',
    hook: '🎧 Splitting a \\$120 concert-bus cost among $x$ friends: $f(x) = \\tfrac{120}{x}$. What happens as friends join? What if nobody shares?',
    lenses: [
      symbol('Features', '$f(x) = \\dfrac{(x - 1)(x + 2)}{(x - 1)(x - 3)}$: hole at $x = 1$, vertical asymptote $x = 3$, horizontal asymptote $y = 1$ (equal degrees: ratio of leading coefficients).'),
      hands('Asymptote Explorer', 'Move the zeros of the numerator and denominator; watch the graph shoot to infinity near vertical asymptotes.', 0),
      proof('Horizontal Asymptotes', 'Divide top and bottom by the highest power of $x$. As $|x| \\to \\infty$, every term with $x$ in its denominator vanishes, leaving the ratio of leading terms (or 0).'),
      model('Sharing Costs', '$f(x) = \\tfrac{120}{x}$: more friends → cost approaches 0 (horizontal asymptote) but never reaches it; $x \\to 0$ is impossible.'),
    ],
    realWorld: ['Average cost per item', 'Lens equations in optics', 'Concentration after dilution'],
    explore: [W('graph', { fn: 'rational' })],
    gen: (r, L) => {
      // Answer by doing: simplify a rational expression and type it.
      if (r.chance(0.35)) {
        const k2 = r.int(2, 7);
        if (r.chance(0.5))
          return exprQ(`Simplify $\\dfrac{x^2 + ${k2}x}{x}$ (for $x \\ne 0$).`, `x+${k2}`, {
            form: 'expanded',
            wrong: [[`x^2+${k2}`, 'cancel-terms']],
            hint: 'Factor the top first. Only a factor of the whole top can cancel with the bottom.',
            explain: steps(`Factor the numerator: $x^2 + ${k2}x = x(x + ${k2})$.`, `Cancel the common factor x: $\\dfrac{x(x + ${k2})}{x} = x + ${k2}$.`, `So it simplifies to **$x + ${k2}$**.`),
          });
        return exprQ(`Simplify $\\dfrac{x^2 - ${k2 * k2}}{x - ${k2}}$ (for $x \\ne ${k2}$).`, `x+${k2}`, {
          form: 'expanded',
          wrong: [[`x-${k2}`, 'cancel-terms']],
          hint: 'Factor the top. Which factor matches the bottom?',
          explain: steps(`Factor the numerator: $x^2 - ${k2 * k2} = (x - ${k2})(x + ${k2})$.`, `Cancel the common factor $(x - ${k2})$.`, `So it simplifies to **$x + ${k2}$**.`),
        });
      }
      const a = r.nz(-6, 6);
      let b = r.nz(-6, 6);
      if (b === a) b = a === 6 ? 5 : a + 1;
      if (L === 1)
        return num(`Vertical asymptote of $f(x) = \\dfrac{1}{${xmi(a)}}$: $x = \\,?$`, a, {
          hint: 'A vertical asymptote sits where the denominator is zero (and the numerator is not).',
          explain: steps(`$${xmi(a)} = 0$ when $x = ${a}$.`, `The numerator is 1, never zero, so the graph shoots off to infinity there: the asymptote is $x = ${a}$.`),
        });
      const p = r.int(1, 6);
      const q = r.int(1, 6);
      if (L === 2) {
        const ha = new Frac(p, q);
        return mc(`Horizontal asymptote of $f(x) = \\dfrac{${p === 1 ? '' : p}x + 1}{${q === 1 ? '' : q}x - 5}$?`, `$y = ${ha.tex()}$`, tags('horizontal-asymptote', '$y = 0$', `$y = ${new Frac(q, p).tex()}$`, '$y = 1$'), {
          hint: 'Compare the degrees of the top and bottom. When they are equal, look at the leading coefficients.',
          explain: steps('Top and bottom both have degree 1.', `For large |x| the constants hardly matter: $f(x) \\approx \\frac{${p}x}{${q}x} = ${ha.tex()}$.`, `So the horizontal asymptote is $y = ${ha.tex()}$.`),
        });
      }
      if (r.chance(0.5))
        return mc(`$f(x) = \\dfrac{${xm(a)}${xm(b)}}{${xmi(a)}}$ has a hole at…`, `$x = ${a}$`, [tag(`$x = ${b}$`, 'hole-vs-zero'), tag(`$x = ${-a}$`, 'shift-sign'), tag('no hole', 'hole-vs-zero')], {
          hint: 'A hole appears where a factor cancels from the top and the bottom.',
          explain: steps(`The factor $${xm(a)}$ cancels, leaving $f(x) = ${xmi(b)}$ for $x \\ne ${a}$.`, `The original is not defined at $x = ${a}$, so there is a hole at $x = ${a}$. (At $x = ${b}$ the graph just crosses the x-axis.)`),
        });
      // Cancelling terms instead of factors.
      const k = r.int(2, 6);
      const m = r.int(2, 9);
      const n = m + r.int(1, 4);
      return mc('Which simplification is correct?', `$\\frac{${k}x + ${k * m}}{${k}} = x + ${m}$`, tags('cancel-terms', `$\\frac{x + ${m}}{${m}} = x$`, `$\\frac{x^2 + ${m}}{x} = x + ${m}$`, `$\\frac{x + ${m}}{x + ${n}} = \\frac{${m}}{${n}}$`), {
        hint: 'You may cancel only a factor that multiplies the whole numerator and the whole denominator.',
        explain: steps(`$${k}x + ${k * m} = ${k}(x + ${m})$, so ${k} is a factor of the whole top: $\\frac{${k}(x + ${m})}{${k}} = x + ${m}$.`, 'In the others a term that is added (not multiplied) was cancelled, which changes the value. Try $x = 1$ to see it.'),
      });
    },
  }),

  def({
    id: 'a2-radical-eq',
    title: 'Radical & Rational Equations',
    grade: 11,
    domain: 'alg',
    std: ['A.REI.A.2'],
    prereqs: ['a1-radicals', 'a2-rational'],
    summary: 'Solve equations with radicals or fractions; check for extraneous solutions introduced by squaring or multiplying.',
    bigIdea: 'Squaring both sides can **create fake solutions** ($-3 \\ne 3$ but $9 = 9$). Always check in the original equation.',
    hook: '🕵️ You solve $\\sqrt{x + 6} = x$ and get $x = 3$ and $x = -2$. One of them is an impostor. Which one, and why did it sneak in?',
    lenses: [
      symbol('Procedure', 'Isolate the radical, raise both sides to the power, solve, then **check**: $\\sqrt{x + 6} = x \\Rightarrow x + 6 = x^2 \\Rightarrow x = 3$ or $-2$; check: $\\sqrt{4} = 2 \\ne -2$ ✗.'),
      visual('Graphical Check', 'Graph $y = \\sqrt{x + 6}$ and $y = x$: they cross only once, at $x = 3$. The squared equation also meets the mirror branch.', 0),
      proof('Why Extraneous Roots Appear', 'Squaring is not reversible: $a = b \\Rightarrow a^2 = b^2$, but $a^2 = b^2$ also allows $a = -b$. The new equation has more solutions than the original.'),
      model('Work Problems', 'Two pipes fill a tank in 6 h and 3 h: $\\tfrac{t}{6} + \\tfrac{t}{3} = 1 \\Rightarrow t = 2$ h together. Multiply by the LCD to clear fractions.'),
    ],
    realWorld: ['Combined work rates', 'Pendulum period formulas', 'Physics formulas with square roots'],
    explore: [W('graph', { fn: 'sqrt' })],
    gen: (r, L) => {
      const x = r.int(1, 12);
      const c = r.int(1, 8);
      if (L === 1) {
        const perfect = Math.round(Math.sqrt(x + c)) === Math.sqrt(x + c);
        const s = perfect ? Math.sqrt(x + c) : 3;
        const sol = perfect ? x : 9 - c;
        return num(`Solve $\\sqrt{x + ${c}} = ${s}$`, sol, {
          hint: 'Square both sides to remove the root, then solve. Check your answer in the original.',
          explain: steps(`Square both sides: $x + ${c} = ${s * s}$.`, `$x = ${s * s} - ${c} = ${sol}$.`, `Check: $\\sqrt{${sol} + ${c}} = \\sqrt{${s * s}} = ${s}$ ✓`),
        });
      }
      if (L === 2) {
        const a = r.int(2, 6);
        const b = r.int(3, 12);
        const t = round((a * b) / (a + b), 3);
        return num(`Pipes fill a tank in ${a} h and ${b} h. Together, how many hours? (decimal ok)`, t, {
          tol: 0.01,
          hint: 'Each pipe fills a fraction of the tank per hour. Together they fill the sum of those fractions; set the total equal to 1 tank.',
          explain: steps(`Per hour: $\\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{${a + b}}{${a * b}}$ of the tank.`, `Time for 1 tank: $t = \\frac{${a * b}}{${a + b}} \\approx ${n2(t)}$ hours.`),
        });
      }
      const [p, q0, cc] = r.pick([
        [2, -1, 2],
        [3, -2, 6],
        [4, -3, 12],
        [5, -4, 20],
      ]);
      return mc(`Solve $\\sqrt{x + ${cc}} = x$.`, `$x = ${p}$ only`, tags('extraneous-root', `$x = ${p}$ or $x = ${q0}$`, `$x = ${q0}$ only`, 'no solution'), {
        hint: 'Square both sides, solve the quadratic, then check every answer in the original equation.',
        explain: steps(`Square: $x + ${cc} = x^2$, so $x^2 - x - ${cc} = 0 = ${xm(p)}${xm(q0)}$, giving $x = ${p}$ or $x = ${q0}$.`, `Check: $\\sqrt{${p} + ${cc}} = ${p}$ ✓, but $\\sqrt{${q0} + ${cc}} = ${-q0} \\ne ${q0}$.`, `So $x = ${q0}$ is extraneous: the only solution is $x = ${p}$.`),
      });
    },
  }),

  def({
    id: 'a2-transform',
    title: 'Transformations, Composition & Inverses',
    grade: 11,
    domain: 'func',
    std: ['F.BF.B.3', 'F.BF.B.4', 'F.BF.A.1c'],
    prereqs: ['a1-quad-graph', 'a1-piecewise'],
    related: ['g8-transform'],
    summary: 'Transform any graph with $a f(b(x - h)) + k$; compose functions; find inverses by swapping inputs and outputs.',
    bigIdea: 'Changes **outside** $f$ move the graph vertically (as expected); changes **inside** move it horizontally (opposite to what you’d guess).',
    hook: '🎛️ A sound engineer shifts, stretches and flips audio waves. One master formula, $a f(b(x - h)) + k$, does it all.',
    lenses: [
      symbol('The Master Formula', '$g(x) = a\\,f(b(x - h)) + k$: shift right $h$, up $k$; vertical stretch $a$ (flip if $a < 0$); horizontal compression by $b$.'),
      hands('Transform Any Function', 'Pick a parent function and slide $a, b, h, k$. Watch the copy move, stretch and flip relative to the ghost parent.', 0),
      proof('Why Inside Is Opposite', '$f(x - 3)$ reaches the value $f(0)$ when $x - 3 = 0$, i.e., at $x = 3$. Every point arrives 3 units **later**: a shift right.'),
      model('Inverses Undo', '$f(x) = 2x + 3$, $f^{-1}(x) = \\tfrac{x - 3}{2}$. The graphs are mirror images across $y = x$. Composition: $f(f^{-1}(x)) = x$.', 1),
    ],
    realWorld: ['Audio and image editing', 'Unit conversions and their inverses', 'Encryption and decryption'],
    explore: [W('graph', { fn: 'transform' }), W('graph', { fn: 'inverse' }, '🪞 Inverse')],
    gen: (r, L) => {
      // Answer by doing: graph a transformed parabola.
      if (r.chance(0.35)) {
        const h2 = r.nz(-3, 3);
        let k2 = r.nz(-3, 3);
        if (k2 === h2) k2 = -k2;
        const inside = `x ${h2 > 0 ? '-' : '+'} ${Math.abs(h2)}`;
        return graphQ(`$f(x) = x^2$. Graph $g(x) = f(${inside}) ${k2 > 0 ? '+' : '-'} ${Math.abs(k2)}$.`, { g: 'parabola', a: 1, h: h2, k: k2 }, {
          wrong: [[{ g: 'parabola', a: 1, h: -h2, k: k2 }, 'shift-sign'], [{ g: 'parabola', a: 1, h: k2, k: h2 }, 'inside-outside']],
          hint: 'A change inside the brackets moves the graph sideways (the opposite way to its sign); a change outside moves it up or down.',
          explain: steps(`$f(${inside})$ moves the graph of $x^2$ ${Math.abs(h2)} unit${Math.abs(h2) > 1 ? 's' : ''} ${h2 > 0 ? 'right' : 'left'}.`, `${k2 > 0 ? 'Adding' : 'Subtracting'} ${Math.abs(k2)} outside moves it ${Math.abs(k2)} ${k2 > 0 ? 'up' : 'down'}.`, `So the vertex moves from (0, 0) to **(${h2}, ${k2})**, and the shape is unchanged.`),
        });
      }
      const h = r.nz(-6, 6);
      const k = r.nz(-6, 6);
      if (L === 1) {
        const H = Math.abs(h);
        const K = Math.abs(k);
        const hor = h > 0 ? 'right' : 'left';
        const ver = k > 0 ? 'up' : 'down';
        return mc(`$y = ${xm(h)}^2${plus(k)}$ shifts $y = x^2$…`, `${H} ${hor}, ${K} ${ver}`, [tag(`${H} ${h > 0 ? 'left' : 'right'}, ${K} ${ver}`, 'shift-sign'), tag(`${H} ${hor}, ${K} ${k > 0 ? 'down' : 'up'}`, 'shift-sign'), tag(`${K} ${k > 0 ? 'right' : 'left'}, ${H} ${h > 0 ? 'up' : 'down'}`, 'inside-outside')], {
          hint: 'A change inside the parentheses moves the graph sideways, opposite to its sign. A change outside moves it up or down, with its sign.',
          explain: steps(`$${xm(h)}^2$ is zero at $x = ${h}$, so the vertex moves from 0 to ${h}: ${H} ${hor}.`, `The ${k > 0 ? '+' : '−'} ${K} outside moves every point ${K} ${ver}.`, `So the shift is **${H} ${hor}, ${K} ${ver}**.`),
        });
      }
      const a = r.int(2, 6);
      const b = r.nz(-9, 9);
      const fx = `${a}x${plus(b)}`;
      if (L === 2)
        return mc(`Inverse of $f(x) = ${fx}$?`, `$f^{-1}(x) = \\frac{${xmi(b)}}{${a}}$`, [tag(`$f^{-1}(x) = ${a}x${plus(-b)}$`, 'undo-operation'), tag(`$f^{-1}(x) = \\frac{1}{${fx}}$`, 'inverse-reciprocal'), tag(`$f^{-1}(x) = \\frac{x}{${a}}${plus(-b)}$`, 'undo-order')], {
          hint: 'Write $y = ' + fx + '$, swap x and y, and solve for y. The inverse undoes the steps of f in reverse order.',
          explain: steps(`Swap x and y: $x = ${a}y${plus(b)}$.`, `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: $${xmi(b)} = ${a}y$. Divide by ${a}: $y = \\frac{${xmi(b)}}{${a}}$.`, `So $f^{-1}(x) = \\frac{${xmi(b)}}{${a}}$ (not $\\frac{1}{f(x)}$).`),
        });
      const x = r.int(-4, 4);
      return num(`$f(x) = ${fx}$, $g(x) = x^2$. Find $f(g(${x}))$.`, a * x * x + b, {
        hint: 'Work from the inside out: find $g(' + x + ')$ first, then put that into f.',
        explain: steps(`$g(${x}) = ${P(x)}^2 = ${x * x}$.`, `$f(${x * x}) = ${a} \\cdot ${x * x}${plus(b)} = ${a * x * x + b}$.`),
      });
    },
  }),

  def({
    id: 'a2-logs',
    title: 'Logarithms',
    grade: 11,
    domain: 'func',
    std: ['F.LE.A.4', 'F.BF.B.5', 'F.IF.C.7e'],
    prereqs: ['a1-exponential', 'a2-transform'],
    related: ['g8-scinot'],
    summary: '$\\log_b x$ is the exponent you put on $b$ to get $x$; logs turn multiplication into addition and solve exponential equations.',
    bigIdea: 'A logarithm **is an exponent**: $\\log_2 8 = 3$ because $2^3 = 8$. Logs are the inverse of exponentials.',
    hook: '🌋 An earthquake of magnitude 7 isn’t "a bit stronger" than a 6: it’s 10 times stronger in amplitude. Log scales tame enormous ranges.',
    lenses: [
      symbol('Definition & Rules', '$\\log_b x = y \\iff b^y = x$. Rules: $\\log(MN) = \\log M + \\log N$, $\\log\\tfrac{M}{N} = \\log M - \\log N$, $\\log M^p = p\\log M$.'),
      visual('Mirror of Exponentials', 'The graph of $y = \\log_2 x$ is $y = 2^x$ reflected across $y = x$: slow, steady growth with a vertical asymptote at $x = 0$.', 0),
      proof('Product Rule From Exponent Rules', 'Let $\\log_b M = p$, $\\log_b N = q$. Then $MN = b^p b^q = b^{p+q}$, so $\\log_b(MN) = p + q$. Logs inherit their rules from exponents.'),
      model('Log Scales', 'Richter, decibels, pH and the Powers-of-Ten zoom are log scales: each step multiplies by 10.', 1),
    ],
    realWorld: ['Earthquake magnitudes', 'Sound in decibels', 'pH of acids and bases'],
    explore: [W('graph', { fn: 'log' }), W('powers10', { mode: 'logscale' }, '🔭 Log Scale')],
    gen: (r, L) => {
      // Answer by doing: write a single logarithm.
      if (r.chance(0.4)) {
        const forms: [string, string, string, [string, 'log-rules'][], string][] = [
          ['\\log x + \\log y', 'log(x*y)', '\\log(xy)', [['log(x+y)', 'log-rules']], 'The product rule: $\\log a + \\log b = \\log(ab)$.'],
          ['\\log x - \\log y', 'log(x/y)', '\\log\\left(\\frac{x}{y}\\right)', [['log(x-y)', 'log-rules'], ['log(x)/log(y)', 'log-rules']], 'The quotient rule: $\\log a - \\log b = \\log\\frac{a}{b}$.'],
          ['2\\log x + \\log y', 'log(x^2*y)', '\\log(x^2 y)', [['log(2*x*y)', 'log-rules'], ['log(x^2+y)', 'log-rules']], 'The power rule first ($2\\log x = \\log x^2$), then the product rule.'],
          ['3\\log x - 2\\log y', 'log(x^3/y^2)', '\\log\\left(\\frac{x^3}{y^2}\\right)', [['log(3*x/(2*y))', 'log-rules'], ['log(x^3-y^2)', 'log-rules']], 'The power rule turns the coefficients into exponents; then the quotient rule.'],
        ];
        const [q, ans, tx, wrongs, why] = forms[Math.min(forms.length - 1, r.int(0, L))];
        return exprQ(`Write $${q}$ as a single logarithm.`, ans, {
          vars: ['x', 'y'],
          domain: { x: [0.5, 6], y: [0.5, 6] },
          form: 'one-log',
          tex: tx,
          wrong: wrongs,
          hint: 'Use the log rules: a sum of logs is the log of a product, a difference is the log of a quotient, and a coefficient becomes an exponent.',
          explain: steps(why, `$${q} = ${tx}$.`, `So the answer is **$${tx}$** (for positive x and y).`),
        });
      }
      const b = r.pick([2, 3, 5, 10]);
      const e = r.int(1, b === 10 ? 6 : 5);
      if (L === 1)
        return num(`$\\log_{${b}} ${b ** e} = \\,?$`, e, {
          hint: `A logarithm is an exponent: which power of ${b} gives ${b ** e}?`,
          explain: steps(`$${b}^{${e}} = ${b ** e}$.`, `So $\\log_{${b}} ${b ** e} = ${e}$.`),
        });
      if (L === 2) {
        // Log rules, with the classic slips as distractors.
        const M = r.int(2, 9);
        let N = r.int(2, 9);
        if (N === M) N = M + 1;
        const p = r.int(2, 4);
        const lg = (x: string) => `\\log_{${b}} ${x}`;
        const kind = r.int(0, 2);
        const [q, ans, wrong, why] =
          kind === 0
            ? [`${lg(String(M))} + ${lg(String(N))}`, lg(String(M * N)), [lg(String(M + N)), `\\log_{${2 * b}} ${M * N}`, lg(`${M}^{${N}}`)], `Product rule: $\\log_b M + \\log_b N = \\log_b(MN)$, so the inputs multiply: $${M} \\cdot ${N} = ${M * N}$.`]
            : kind === 1
              ? [`${lg(String(M * N))} - ${lg(String(N))}`, lg(String(M)), [lg(String(M * N - N)), `\\frac{${lg(String(M * N))}}{${lg(String(N))}}`, `\\log_{${b}} ${M * N} \\cdot \\log_{${b}} ${N}`], `Quotient rule: $\\log_b X - \\log_b Y = \\log_b\\frac{X}{Y}$, so the inputs divide: $${M * N} \\div ${N} = ${M}$.`]
              : [`${p}${lg(String(M))}`, lg(`${M}^{${p}}`), [lg(String(p * M)), `(${lg(String(M))})^{${p}}`, `\\log_{${b}} ${M} + ${p}`], `Power rule: $p\\log_b M = \\log_b M^p$, so the ${p} becomes an exponent on ${M}.`];
        return mc(`Which is equal to $${q}$?`, `$${ans}$`, wrong.map((w) => tag(`$${w}$`, 'log-rules')), {
          hint: 'Log rules come from exponent rules: adding logs multiplies the inputs, subtracting divides them, and a coefficient becomes an exponent.',
          explain: steps(why, `So $${q} = ${ans}$.`),
        });
      }
      const A = r.int(2, 30);
      let B = r.int(2, 30);
      if (B === A) B = A + 1;
      const x = round(Math.log(B) / Math.log(A), 3);
      return num(`Solve $${A}^x = ${B}$ (to 3 decimals).`, x, {
        tol: 0.002,
        hint: 'Take the log of both sides; the power rule brings x down: $x \\log A = \\log B$.',
        explain: steps(`$\\log(${A}^x) = \\log ${B}$, so $x \\log ${A} = \\log ${B}$.`, `$x = \\frac{\\log ${B}}{\\log ${A}} \\approx \\frac{${n2(round(Math.log10(B), 4))}}{${n2(round(Math.log10(A), 4))}} \\approx ${n2(x)}$.`),
      });
    },
  }),

  def({
    id: 'a2-exp-models',
    title: 'Exponential Models & the Number e',
    grade: 11,
    domain: 'func',
    std: ['F.IF.C.8b', 'F.LE.B.5', 'A.SSE.B.3c'],
    prereqs: ['a2-logs'],
    related: ['g7-percent', 'ca-diffeq'],
    summary: 'Compound interest, continuous growth $Pe^{rt}$, half-life and doubling time; solve for time with logarithms.',
    bigIdea: 'Compounding more and more often approaches a limit: $\\left(1 + \\tfrac1n\\right)^n \\to e \\approx 2.71828$.',
    hook: '🏦 A bank offers 100% interest per year. Compounded yearly, \\$1 becomes \\$2. Monthly? Daily? Every instant? There’s a ceiling, and it’s a famous number.',
    lenses: [
      symbol('Models', 'Compound: $A = P\\left(1 + \\tfrac{r}{n}\\right)^{nt}$. Continuous: $A = Pe^{rt}$. Half-life: $A = A_0 \\left(\\tfrac12\\right)^{t/h}$.'),
      pattern('Discovering e', '$n = 1$: 2. $n = 12$: 2.613. $n = 365$: 2.7146. $n = 10^6$: 2.71828… The values approach $e$.', 0),
      proof('Solving for Time', '$2P = Pe^{rt} \\Rightarrow 2 = e^{rt} \\Rightarrow t = \\tfrac{\\ln 2}{r}$. That’s the doubling-time formula (the "rule of 70": $t \\approx \\tfrac{70}{\\%}$).'),
      model('Carbon Dating', 'Carbon-14 half-life is 5,730 years. A bone with 25% of its original C-14 is two half-lives old: about 11,460 years.'),
    ],
    realWorld: ['Savings and loans', 'Carbon dating', 'Medicine leaving the bloodstream'],
    explore: [W('graph', { fn: 'exponential', a: 1, b: 2.718 }), W('sequence', { mode: 'e' }, '🧮 Discover e')],
    gen: (r, L) => {
      const P0 = r.pick([500, 1000, 2000, 5000]);
      const rate = r.pick([2, 3, 4, 5, 6]);
      const t = r.int(2, 10);
      if (L === 1) {
        const A = Math.round(P0 * (1 + rate / 100) ** t);
        return num(`\\$${P0} at ${rate}% compounded yearly for ${t} years. Balance (nearest dollar)?`, A, {
          tol: 1,
          hint: `Each year multiplies the balance by $1 + ${n2(rate / 100)}$. Use $A = P(1 + r)^t$.`,
          explain: steps(`$A = ${P0}(1 + ${n2(rate / 100)})^{${t}} = ${P0} \\cdot ${n2(1 + rate / 100)}^{${t}}$.`, `$${n2(1 + rate / 100)}^{${t}} \\approx ${n2(round((1 + rate / 100) ** t, 4))}$, so $A \\approx ${A}$ dollars.`),
        });
      }
      if (L === 2) {
        const A = Math.round(P0 * Math.exp((rate / 100) * t));
        return num(`\\$${P0} at ${rate}% compounded continuously for ${t} years. Balance (nearest dollar)?`, A, {
          tol: 1,
          hint: 'Continuous compounding uses $A = Pe^{rt}$ with r as a decimal.',
          explain: steps(`$A = ${P0} e^{${n2(rate / 100)} \\cdot ${t}} = ${P0} e^{${n2((rate * t) / 100)}}$.`, `$e^{${n2((rate * t) / 100)}} \\approx ${n2(round(Math.exp((rate * t) / 100), 4))}$, so $A \\approx ${A}$ dollars.`),
        });
      }
      const h = r.pick([2, 5, 8, 12]);
      const k = r.int(2, 4);
      return num(`A substance has a half-life of ${h} days. After how many days is $\\tfrac{1}{${2 ** k}}$ left?`, h * k, {
        hint: `How many halvings turn 1 into $\\tfrac{1}{${2 ** k}}$? Each halving takes one half-life.`,
        explain: steps(`$\\tfrac{1}{${2 ** k}} = \\left(\\tfrac12\\right)^{${k}}$: that is ${k} halvings.`, `$${k} \\times ${h} = ${h * k}$ days.`),
      });
    },
  }),

  def({
    id: 'a2-series',
    title: 'Series',
    grade: 11,
    domain: 'func',
    std: ['A.SSE.B.4'],
    prereqs: ['a1-sequences'],
    related: ['ca-integral', 'ca-limits'],
    summary: 'Sum arithmetic and geometric sequences; infinite geometric series converge when $|r| < 1$.',
    bigIdea: 'Infinitely many pieces can add to a **finite** total: $\\tfrac12 + \\tfrac14 + \\tfrac18 + \\cdots = 1$.',
    hook: '🐢 To cross a room you must first go halfway, then half the remaining distance, then half again… forever. Can you ever arrive? Zeno’s ancient paradox has a mathematical answer.',
    lenses: [
      symbol('Sum Formulas', 'Arithmetic: $S_n = \\tfrac{n}{2}(a_1 + a_n)$. Geometric: $S_n = a_1\\tfrac{1 - r^n}{1 - r}$. Infinite ($|r| < 1$): $S = \\tfrac{a_1}{1 - r}$.'),
      hands('Fill the Square', 'Shade half a square, then half of what’s left, again and again. The shaded area creeps toward the whole square: 1.', 0),
      proof('Gauss’s Trick', '$S = 1 + 2 + \\cdots + 100$. Write it backwards and add: each pair sums to 101, and there are 100 pairs: $2S = 10{,}100$, so $S = 5{,}050$.'),
      model('Loan Payments', 'Monthly payments on a car loan are computed with a geometric series of discounted payments.'),
    ],
    realWorld: ['Loan and mortgage payments', 'Repeating decimals as series', 'Total distance of a bouncing ball'],
    explore: [W('sequence', { mode: 'series' })],
    gen: (r, L) => {
      if (L === 1) {
        const n = r.pick([10, 20, 50, 100]);
        return num(`$1 + 2 + 3 + \\cdots + ${n} = \\,?$`, (n * (n + 1)) / 2, {
          hint: 'Gauss’s trick: pair the first and last terms, the second and second-to-last, and so on.',
          explain: steps(`Each pair adds to $1 + ${n} = ${n + 1}$, and there are $\\frac{${n}}{2} = ${n / 2}$ pairs.`, `$S = \\frac{${n}}{2}(1 + ${n}) = ${n / 2} \\cdot ${n + 1} = ${(n * (n + 1)) / 2}$.`),
        });
      }
      if (L === 2) {
        const a = r.int(1, 5);
        const g = r.pick([2, 3]);
        const n = r.int(4, 7);
        const S = (a * (g ** n - 1)) / (g - 1);
        return num(`Sum of the first ${n} terms of ${a}, ${a * g}, ${a * g * g}, …?`, S, {
          hint: 'Geometric sum: $S_n = a_1\\frac{r^n - 1}{r - 1}$.',
          explain: steps(`$a_1 = ${a}$, $r = ${g}$, $n = ${n}$.`, `$S_{${n}} = ${a} \\cdot \\frac{${g}^{${n}} - 1}{${g} - 1} = ${a} \\cdot \\frac{${g ** n - 1}}{${g - 1}} = ${S}$.`),
        });
      }
      const a = r.int(1, 12);
      const rr = r.pick([new Frac(1, 2), new Frac(1, 3), new Frac(2, 3), new Frac(1, 4), new Frac(3, 4)]);
      const S = new Frac(a).div(new Frac(1).sub(rr));
      return num(`Infinite geometric series: first term ${a}, ratio $${rr.tex()}$. Sum? (decimal ok)`, a / (1 - rr.val), {
        tol: 0.01,
        hint: 'Since $|r| < 1$ the series converges: $S = \\frac{a_1}{1 - r}$.',
        explain: steps(`$S = \\frac{${a}}{1 - ${rr.tex()}} = \\frac{${a}}{${new Frac(1).sub(rr).tex()}}$.`, `$S = ${S.tex()}${S.d === 1 ? '' : ` \\approx ${n2(round(S.val, 3))}`}$.`),
      });
    },
  }),

  def({
    id: 'a2-unitcircle',
    title: 'Radians & the Unit Circle',
    grade: 11,
    domain: 'func',
    std: ['F.TF.A.1', 'F.TF.A.2', 'F.TF.A.3'],
    prereqs: ['ge-trig', 'ge-arc-sector'],
    related: ['g4-angles', 'pc-polar'],
    summary: 'Extend sine and cosine to every angle: the point at angle $\\theta$ on the unit circle is $(\\cos\\theta, \\sin\\theta)$.',
    bigIdea: 'On the unit circle, **cosine is the x-coordinate and sine is the y-coordinate**. That definition works for any angle, even negative ones or ones bigger than 360°.',
    hook: '🎡 A Ferris wheel car goes round and round. Its height above the center at any moment is… a sine! Let’s ride the unit circle.',
    lenses: [
      symbol('Definition', 'For angle $\\theta$ (radians), the terminal point on $x^2 + y^2 = 1$ is $(\\cos\\theta, \\sin\\theta)$. Key values: $\\cos\\tfrac{\\pi}{3} = \\tfrac12$, $\\sin\\tfrac{\\pi}{3} = \\tfrac{\\sqrt3}{2}$, $\\sin\\tfrac{\\pi}{4} = \\tfrac{\\sqrt2}{2}$.'),
      hands('Spin the Point', 'Drag the point around the unit circle. Its shadows on the axes are cosine (x) and sine (y), with signs changing by quadrant.', 0),
      proof('Pythagorean Identity', 'The point $(\\cos\\theta, \\sin\\theta)$ lies on $x^2 + y^2 = 1$, so $\\cos^2\\theta + \\sin^2\\theta = 1$ for **every** angle.'),
      model('Ferris Wheel Height', 'Radius 20 m, center 25 m up: height $= 25 + 20\\sin\\theta$. At $\\theta = \\tfrac{\\pi}{2}$ (top): 45 m.'),
    ],
    realWorld: ['Ferris wheels and rotating machines', 'Sound and light waves', 'GPS and satellite positioning'],
    explore: [W('trig', { mode: 'unit', deg: 60 }), W('trig', { mode: 'radian' }, '🌀 Radians')],
    vocab: ['radian', 'unit circle', 'terminal side', 'reference angle'],
    gen: (r, L) => {
      const table: [string, number, string, string][] = [
        ['\\frac{\\pi}{6}', 30, '\\frac{\\sqrt3}{2}', '\\frac12'],
        ['\\frac{\\pi}{4}', 45, '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt2}{2}'],
        ['\\frac{\\pi}{3}', 60, '\\frac12', '\\frac{\\sqrt3}{2}'],
        ['\\frac{\\pi}{2}', 90, '0', '1'],
        ['\\pi', 180, '-1', '0'],
      ];
      const [rad, deg, c, s] = r.pick(table);
      if (L === 1)
        return num(`Convert $${rad}$ radians to degrees.`, deg, {
          unit: '°',
          hint: 'π radians is 180°, so multiply by $\\frac{180°}{\\pi}$.',
          explain: steps(`$${rad} \\times \\frac{180°}{\\pi}$.`, `$= ${deg}°$.`),
        });
      if (L === 2) {
        const useSin = r.chance(0.5);
        const ans = useSin ? s : c;
        const other = useSin ? c : s;
        const pool = ['\\frac12', '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt3}{2}', '0', '1', '-1'].filter((x) => x !== ans && x !== other);
        const wrong = [...(other !== ans ? [tag(`$${other}$`, 'sin-cos-swap')] : []), ...r.sample(pool, 3).map((x) => tag(`$${x}$`, 'unit-circle-values'))];
        return mc(`$\\${useSin ? 'sin' : 'cos'}\\left(${rad}\\right) = \\,?$`, `$${ans}$`, wrong, {
          hint: `The point at angle $${rad}$ on the unit circle is $(\\cos\\theta, \\sin\\theta)$. Which coordinate do you need?`,
          explain: steps(`$${rad}$ radians is ${deg}°, and the point there is $\\left(${c}, ${s}\\right)$.`, `${useSin ? 'Sine is the y-coordinate' : 'Cosine is the x-coordinate'}: $\\${useSin ? 'sin' : 'cos'}\\left(${rad}\\right) = ${ans}$.`),
        });
      }
      const q = r.int(2, 4);
      const angle = r.pick([30, 45, 60]) + (q - 1) * 90;
      const sinPos = Math.sin(angle * D2R) > 0;
      const cosPos = Math.cos(angle * D2R) > 0;
      const ans = `(${cosPos ? '+' : '−'}, ${sinPos ? '+' : '−'})`;
      return mc(`At ${angle}°, the signs of $(\\cos\\theta, \\sin\\theta)$ are…`, ans, ['(+, +)', '(−, +)', '(−, −)', '(+, −)'].map((x) => (x === ans ? x : tag(x, 'unit-circle-signs'))), {
        keep: true,
        hint: 'Find the quadrant first. Cosine is the x-coordinate and sine is the y-coordinate.',
        explain: steps(`${angle}° is in quadrant ${['', 'I', 'II', 'III', 'IV'][q]}.`, `There x is ${cosPos ? 'positive' : 'negative'} and y is ${sinPos ? 'positive' : 'negative'}, so the signs are **${ans}**.`),
      });
    },
  }),

  def({
    id: 'a2-trigfunc',
    title: 'Graphs of Sine & Cosine',
    grade: 11,
    domain: 'func',
    std: ['F.TF.B.5', 'F.IF.C.7e'],
    prereqs: ['a2-unitcircle', 'a2-transform'],
    summary: 'Model periodic phenomena with $y = A\\sin(B(x - C)) + D$: amplitude, period $\\tfrac{2\\pi}{B}$, phase shift, midline.',
    bigIdea: 'Unroll the unit circle in time and the height traces a **wave**: everything that repeats can be modeled with sines.',
    hook: '🌊 Tides rise and fall twice a day. Daylight hours swell and shrink over the year. Your heartbeat pulses. They’re all sine waves in disguise.',
    lenses: [
      symbol('Parameters', '$y = A\\sin(B(x - C)) + D$: amplitude $|A|$, period $\\tfrac{2\\pi}{B}$, phase shift $C$, midline $y = D$.'),
      hands('Unroll the Circle', 'Watch the point travel around the unit circle while its height is traced to the right, drawing the sine wave in real time.', 0),
      proof('Why the Period Is 2π/B', '$\\sin$ repeats every $2\\pi$ of its input. The input $Bx$ completes $2\\pi$ when $x$ advances $\\tfrac{2\\pi}{B}$.'),
      model('Tide Model', 'High tide 3 m, low tide 1 m, every 12.4 h: $h(t) = \\sin\\left(\\tfrac{2\\pi}{12.4}t\\right) + 2$. Amplitude 1, midline 2.'),
    ],
    realWorld: ['Tides and daylight hours', 'Sound and music synthesis', 'Alternating current electricity'],
    explore: [W('trig', { mode: 'wave' }), W('graph', { fn: 'sin', A: 2, B: 1, C: 0, D: 0 }, '📈 Sliders')],
    gen: (r, L) => {
      const A = r.int(1, 6);
      const B = r.pick([1, 2, 3, 4]);
      const D = r.int(-4, 4);
      const coefA = A === 1 ? '' : A;
      const bx = B === 1 ? 'x' : `${B}x`;
      if (L === 1)
        return num(`Amplitude of $y = ${coefA}\\sin(${bx})${plus(D)}$?`, A, {
          hint: 'The amplitude is the number multiplying the sine: how far the wave rises above its midline.',
          explain: steps(`In $y = A\\sin(Bx) + D$ the amplitude is $|A|$.`, `Here $A = ${A}$, so the amplitude is **${A}**.`),
        });
      const piTex = (n: number, d: number) => {
        const f = new Frac(n, d);
        return f.d === 1 ? `${f.n === 1 ? '' : f.n}\\pi` : `\\frac{${f.n === 1 ? '' : f.n}\\pi}{${f.d}}`;
      };
      const piOver = (n: number, d: number) => `$${piTex(n, d)}$`;
      if (L === 2)
        return mc(`Period of $y = \\sin(${bx})$?`, piOver(2, B), [...(B === 1 ? [] : [tag(piOver(2, 1), 'period-formula')]), tag(piOver(2 * B, 1), 'period-formula'), tag(piOver(1, B), 'period-formula'), tag(piOver(4, B), 'period-formula')], {
          hint: 'Sine repeats every $2\\pi$ of its input. How far must x move for $' + bx + '$ to grow by $2\\pi$?',
          explain: steps(B === 1 ? 'Sine repeats every time its input grows by $2\\pi$, and here the input is just x.' : `The input $${bx}$ completes a full cycle when it grows by $2\\pi$, that is when x grows by $\\frac{2\\pi}{${B}}$.`, `Period $= ${B === 1 ? '2\\pi' : `\\frac{2\\pi}{${B}} = ${piTex(2, B)}`}$.`),
        });
      return num(`Midline of $y = ${coefA}\\cos(${bx})${plus(D)}$: $y = \\,?$`, D, {
        hint: 'The midline is the horizontal line the wave rises above and dips below: the constant added at the end.',
        explain: steps(`The cosine part swings between $-${A}$ and $${A}$; adding ${D} shifts that whole swing.`, `So the midline is $y = ${D}$.`),
      });
    },
  }),

  def({
    id: 'a2-trigid',
    title: 'Trigonometric Identities',
    grade: 11,
    domain: 'func',
    std: ['F.TF.C.8', 'F.TF.C.9'],
    prereqs: ['a2-unitcircle'],
    related: ['g8-pythag'],
    summary: 'Prove and use $\\sin^2\\theta + \\cos^2\\theta = 1$ and the angle-sum formulas.',
    bigIdea: 'The Pythagorean identity is the **Pythagorean theorem** living on the unit circle.',
    hook: '🎼 When two notes play together, their waves add. Trig identities predict the "beats" you hear when two guitar strings are slightly out of tune.',
    lenses: [
      symbol('Core Identities', '$\\sin^2\\theta + \\cos^2\\theta = 1$. $\\sin(\\alpha \\pm \\beta) = \\sin\\alpha\\cos\\beta \\pm \\cos\\alpha\\sin\\beta$. $\\cos(\\alpha \\pm \\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta$.'),
      visual('Right Triangle in the Circle', 'The point $(\\cos\\theta, \\sin\\theta)$ forms a right triangle with legs $|\\cos\\theta|$, $|\\sin\\theta|$ and hypotenuse 1.', 0),
      proof('Pythagorean Identity', 'Legs $\\cos\\theta$ and $\\sin\\theta$, hypotenuse 1: by Pythagoras, $\\cos^2\\theta + \\sin^2\\theta = 1^2$. ∎'),
      model('Finding Exact Values', '$\\sin 75° = \\sin(45° + 30°) = \\tfrac{\\sqrt2}{2}\\cdot\\tfrac{\\sqrt3}{2} + \\tfrac{\\sqrt2}{2}\\cdot\\tfrac12 = \\tfrac{\\sqrt6 + \\sqrt2}{4}$.'),
    ],
    realWorld: ['Tuning instruments by listening for beats', 'Physics of waves', 'Computer graphics rotations'],
    explore: [W('trig', { mode: 'identity' })],
    gen: (r, L) => {
      const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
      const [a, b, c] = r.pick(triples);
      if (L === 1)
        return num(`If $\\sin\\theta = \\tfrac{${a}}{${c}}$ and θ is in quadrant I, what is $\\cos\\theta$? (decimal)`, b / c, {
          tol: 0.005,
          hint: 'Use $\\sin^2\\theta + \\cos^2\\theta = 1$. In quadrant I, cosine is positive.',
          explain: steps(`$\\cos^2\\theta = 1 - \\left(\\tfrac{${a}}{${c}}\\right)^2 = 1 - \\tfrac{${a * a}}{${c * c}} = \\tfrac{${b * b}}{${c * c}}$.`, `$\\cos\\theta = \\tfrac{${b}}{${c}} \\approx ${n2(round(b / c, 3))}$ (positive in quadrant I).`),
        });
      if (L === 2) {
        const deg = r.int(5, 85);
        return num(`$\\sin^2(${deg}°) + \\cos^2(${deg}°) = \\,?$`, 1, {
          hint: 'The point $(\\cos\\theta, \\sin\\theta)$ lies on the unit circle $x^2 + y^2 = 1$.',
          explain: steps('The Pythagorean identity $\\sin^2\\theta + \\cos^2\\theta = 1$ holds for every angle.', 'So the value is **1**, whatever the angle.'),
        });
      }
      const [ang, ans, other, sumLabel] = r.pick([
        ['\\sin 75°', '\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt6 - \\sqrt2}{4}', '\\sin(45° + 30°) = \\sin 45°\\cos 30° + \\cos 45°\\sin 30°'],
        ['\\cos 75°', '\\frac{\\sqrt6 - \\sqrt2}{4}', '\\frac{\\sqrt6 + \\sqrt2}{4}', '\\cos(45° + 30°) = \\cos 45°\\cos 30° - \\sin 45°\\sin 30°'],
        ['\\sin 15°', '\\frac{\\sqrt6 - \\sqrt2}{4}', '\\frac{\\sqrt6 + \\sqrt2}{4}', '\\sin(45° - 30°) = \\sin 45°\\cos 30° - \\cos 45°\\sin 30°'],
        ['\\cos 15°', '\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt6 - \\sqrt2}{4}', '\\cos(45° - 30°) = \\cos 45°\\cos 30° + \\sin 45°\\sin 30°'],
      ]);
      return mc(`$${ang} = \\,?$`, `$${ans}$`, tags('angle-sum-formula', `$${other}$`, '$\\frac{\\sqrt3 + 1}{2}$', '$\\frac{\\sqrt2}{2} + \\frac12$'), {
        hint: 'Write the angle as a sum or difference of 45° and 30°, then use the angle-sum formula. Do not just add sines.',
        explain: steps(`$${sumLabel}$.`, `$= \\frac{\\sqrt2}{2} \\cdot \\frac{\\sqrt3}{2} ${ans.includes('+') ? '+' : '-'} \\frac{\\sqrt2}{2} \\cdot \\frac12 = ${ans}$.`),
      });
    },
  }),

  def({
    id: 'a2-normal',
    title: 'The Normal Distribution',
    grade: 11,
    domain: 'data',
    std: ['S.ID.A.4'],
    prereqs: ['a1-stats'],
    related: ['a1-stats'],
    summary: 'Use the bell curve and z-scores to estimate population percentages: the 68–95–99.7 rule.',
    bigIdea: 'Many measurements pile up in a **bell shape**. Knowing just the mean and standard deviation tells you where almost everything lies.',
    hook: '🎯 Drop thousands of balls through a board of pegs. Each bounces randomly left or right, yet together they build a perfect bell. How does chaos create order?',
    lenses: [
      symbol('z-Scores & the Rule', '$z = \\dfrac{x - \\mu}{\\sigma}$. About 68% of data within $1\\sigma$, 95% within $2\\sigma$, 99.7% within $3\\sigma$.'),
      hands('Galton Board', 'Release balls into the peg board. Watch the bins fill into a bell curve, the mathematics of many small random nudges.', 0),
      proof('Why Bells Appear', 'Each ball’s final position is a **sum** of many independent ±1 bounces. Sums of many independent effects tend toward a normal distribution (the Central Limit idea).'),
      model('Test Scores', 'Mean 500, SD 100: a score of 700 has $z = 2$, beating about 97.5% of test-takers.', 1),
    ],
    realWorld: ['Standardized test scores', 'Heights and measurement errors', 'Manufacturing quality control'],
    explore: [W('normal', { mode: 'galton' }), W('normal', { mode: 'curve', mu: 0, sigma: 1 }, '🔔 Bell Curve')],
    gen: (r, L) => {
      const mu = r.pick([50, 100, 500, 70]);
      const sd = r.pick([5, 10, 15, 100]);
      const z = r.int(-3, 3);
      if (L === 1)
        return num(`Mean ${mu}, SD ${sd}. What is the z-score of ${mu + z * sd}?`, z, {
          hint: 'A z-score counts standard deviations from the mean: $z = \\frac{x - \\mu}{\\sigma}$.',
          explain: steps(`$z = \\frac{${mu + z * sd} - ${mu}}{${sd}} = \\frac{${z * sd}}{${sd}}$.`, `$z = ${z}$: the value is ${Math.abs(z)} SD ${z < 0 ? 'below' : z > 0 ? 'above' : 'from'} the mean.`),
        });
      if (L === 2) {
        const k = r.pick([1, 2, 3]);
        const pct = [68, 95, 99.7][k - 1];
        return num(`About what percent of a normal distribution lies within ${k} standard deviation${k > 1 ? 's' : ''} of the mean?`, pct, {
          unit: '%',
          tol: 0.5,
          hint: 'Use the 68–95–99.7 rule for 1, 2 and 3 standard deviations.',
          explain: steps('The 68–95–99.7 rule: about 68% within 1 SD, 95% within 2 SD and 99.7% within 3 SD.', `So about **${pct}**% lies within ${k} SD of the mean.`),
        });
      }
      return num(`Heights: mean ${mu}, SD ${sd}. About what percent are **above** ${mu + sd}?`, 16, {
        unit: '%',
        tol: 0.6,
        hint: `${mu + sd} is 1 SD above the mean. How much of the distribution lies outside 1 SD, and on which side?`,
        explain: steps('About 68% lies within 1 SD of the mean, so 32% lies outside.', 'The bell curve is symmetric, so half of that, about **16**%, is above.'),
      });
    },
  }),

  def({
    id: 'a2-inference',
    title: 'Sampling, Experiments & Inference',
    grade: 11,
    domain: 'data',
    std: ['S.IC.A.1', 'S.IC.A.2', 'S.IC.B.3', 'S.IC.B.4', 'S.IC.B.5', 'S.IC.B.6'],
    prereqs: ['a2-normal', 'g7-sampling'],
    related: ['g7-sampling'],
    summary: 'Surveys, experiments and observational studies; margin of error from simulation; judging whether a difference is significant.',
    bigIdea: 'Only **randomized experiments** can show cause and effect. And every estimate has a **margin of error**.',
    hook: '🗳️ A poll says 52% support a proposal "±3%". Is the proposal really winning? What does that ± mean?',
    lenses: [
      symbol('Margin of Error', 'For a sample proportion $\\hat p$ from $n$ people: $\\text{MOE} \\approx 2\\sqrt{\\tfrac{\\hat p (1 - \\hat p)}{n}}$ (95% confidence).'),
      hands('Simulate Samples', 'Draw many random samples and watch the sample proportions spread around the truth. About 95% land within the margin of error.', 0),
      proof('Why Randomize?', 'Random assignment balances hidden variables between groups on average, so any large difference in outcomes is likely caused by the treatment, not by lurking factors.'),
      model('Reading Polls', '52% ± 3% means the truth is plausibly between 49% and 55%: the race is too close to call.'),
    ],
    realWorld: ['Election polling', 'Medical trials', 'A/B testing on websites'],
    explore: [W('normal', { mode: 'sampling' })],
    gen: (r, L) => {
      if (L === 1) {
        const q = r.pick([
          ['Researchers randomly assign patients to drug or placebo. This is…', 'an experiment', ['an observational study', 'a survey', 'a census'], 'The researchers decide who gets the treatment, at random.'],
          ['Researchers record which students eat breakfast and their grades. This is…', 'an observational study', ['an experiment', 'a randomized trial', 'a simulation'], 'Nobody is assigned to eat breakfast: the researchers only record what already happens.'],
          ['Which design can establish cause and effect?', 'a randomized experiment', ['an observational study', 'a voluntary survey', 'a case study'], 'Random assignment balances hidden variables between the groups.'],
        ] as [string, string, string[], string][]);
        return mc(q[0], q[1], tags('experiment-vs-observational', ...q[2]), {
          hint: 'Ask who decides the treatment. If the researchers assign it, it is an experiment.',
          explain: steps(q[3], `So the answer is **${q[1]}**.`),
        });
      }
      const n = r.pick([100, 400, 900, 2500]);
      const p = 0.5;
      const moe = 2 * Math.sqrt((p * (1 - p)) / n) * 100;
      if (L === 2)
        return num(`A poll of ${n} people finds 50% support. Approximate 95% margin of error, in percentage points?`, round(moe, 1), {
          tol: 0.15,
          hint: 'Use $\\text{MOE} \\approx 2\\sqrt{\\frac{\\hat p(1 - \\hat p)}{n}}$, then turn it into percentage points.',
          explain: steps(`$2\\sqrt{\\frac{0.5 \\cdot 0.5}{${n}}} = 2 \\cdot \\frac{0.5}{${Math.sqrt(n)}} = ${n2(round(moe / 100, 4))}$.`, `That is about **${fmt(round(moe, 1))}** percentage points.`),
        });
      const est = r.int(45, 55);
      const clear = Math.abs(est - 50) > moe;
      const ans = clear ? 'Yes' : 'No, 50% is within the margin';
      const lo = round(est - moe, 1);
      const hi = round(est + moe, 1);
      return mc(`Poll: ${est}% ± ${round(moe, 1)}%. Is ${est > 50 ? 'support above' : 'support below'} 50% clearly established?`, ans, ['Yes', 'No, 50% is within the margin'].map((v) => (v === ans ? v : tag(v, 'margin-of-error'))), {
        keep: true,
        hint: 'Write the plausible range: estimate − margin to estimate + margin. Is 50% inside it?',
        explain: steps(`The plausible range is ${fmt(lo)}% to ${fmt(hi)}%.`, clear ? `50% is outside that range, so **yes**, the result is clear.` : `50% is inside that range, so **no**: the true value could be on either side of 50%.`),
      });
    },
  }),
];

export default concepts;
