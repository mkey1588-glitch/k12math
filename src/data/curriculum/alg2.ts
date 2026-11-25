/** Algebra II — Logarithm Labyrinth. Stage 4 (Theorist). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num } from '../../challenges/problem';
import { Frac, round, expr } from '../../core/frac';
import type { Concept } from '../types';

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
      const z = (x: number, y: number) => `${x}${y < 0 ? ' - ' : ' + '}${Math.abs(y) === 1 ? '' : Math.abs(y)}i`;
      if (L === 1) {
        const k = r.int(2, 40);
        const ans = ['1', 'i', '-1', '-i'][k % 4];
        return mc(`$i^{${k}} = \\,?$`, `$${ans}$`, ['$1$', '$i$', '$-1$', '$-i$'].filter((x) => x !== `$${ans}$`), { explain: `The powers of i cycle every 4: ${k} mod 4 = ${k % 4}.` });
      }
      if (L === 2) return mc(`$(${z(a, b)}) + (${z(c, d)}) = \\,?$`, `$${z(a + c, b + d === 0 ? 0 : b + d).replace(/ \+ 0i| - 0i/, '')}$`, [`$${z(a + c, b - d || 1)}$`, `$${z(a - c, b + d || 1)}$`, `$${z(a * c, b * d)}$`]);
      const re = a * c - b * d;
      const im = a * d + b * c;
      return mc(`$(${z(a, b)})(${z(c, d)}) = \\,?$`, `$${z(re, im || 0).replace(/ \+ 0i| - 0i/, '')}$`, [`$${z(a * c + b * d, im || 1)}$`, `$${z(a * c, b * d)}$`, `$${z(re, -(im || 1))}$`]);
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
      const f = rts.map((v) => `(x ${v < 0 ? '+' : '-'} ${Math.abs(v)})`).join('');
      if (L === 1) return mc(`Which is a zero of $f(x) = ${f}$?`, rts[1], [-rts[1], rts[0] + rts[2], 0].filter((v) => !rts.includes(v)));
      if (L === 2) {
        const n = r.int(3, 6);
        const lead = r.sign();
        const up = lead > 0;
        const ans = n % 2 === 0 ? (up ? 'both ends up' : 'both ends down') : up ? 'falls left, rises right' : 'rises left, falls right';
        return mc(`End behavior of $f(x) = ${lead < 0 ? '-' : ''}x^{${n}} + \\cdots$?`, ans, ['both ends up', 'both ends down', 'falls left, rises right', 'rises left, falls right'].filter((x) => x !== ans), { keep: true });
      }
      const m = r.int(1, 3);
      return mc(`At a zero of multiplicity ${m}, the graph…`, m % 2 ? 'crosses the x-axis' : 'touches and turns around', [m % 2 ? 'touches and turns around' : 'crosses the x-axis', 'has a vertical asymptote'], { keep: true });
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
      if (L <= 2) return num(`Find the remainder when $${ptex}$ is divided by $(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})$.`, p(a), { hint: `Evaluate p(${a}).` });
      const r1 = r.int(-3, 3);
      const r2 = r.int(-3, 3);
      const r3 = r.int(-3, 3);
      const b = -(r1 + r2 + r3);
      const cc = r1 * r2 + r1 * r3 + r2 * r3;
      const d = -(r1 * r2 * r3);
      const test = r.pick([r1, r1 + 1, -r1 || 2]);
      const val = test ** 3 + b * test * test + cc * test + d;
      return mc(`Is $(x ${test < 0 ? '+' : '-'} ${Math.abs(test)})$ a factor of $${expr([1, 'x^3'], [b, 'x^2'], [cc, 'x'], [d, ''])}$?`, val === 0 ? 'Yes' : 'No', [val === 0 ? 'No' : 'Yes'], { keep: true, explain: `p(${test}) = ${val}.` });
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
      const n = r.int(3, 7);
      const k = r.int(1, n - 1);
      const C = (nn: number, kk: number): number => (kk === 0 || kk === nn ? 1 : C(nn - 1, kk - 1) + C(nn - 1, kk));
      if (L === 1) return num(`Row ${n} of Pascal’s triangle (starting row 0): what is entry ${k} (starting entry 0)?`, C(n, k));
      if (L === 2) return num(`Coefficient of $a^{${n - k}}b^{${k}}$ in $(a + b)^{${n}}$?`, C(n, k));
      const x = r.int(2, 5);
      const y = r.int(1, x - 1);
      return num(`Use $(x^2 + y^2)^2 = (x^2 - y^2)^2 + (2xy)^2$ with $x = ${x}, y = ${y}$. The hypotenuse of the triple is?`, x * x + y * y);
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
      const a = r.nz(-6, 6);
      const b = r.int(-6, 6) === a ? a + 1 : r.int(-6, 6);
      if (L === 1) return num(`Vertical asymptote of $f(x) = \\dfrac{1}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}}$: $x = \\,?$`, a);
      const p = r.int(1, 6);
      const q = r.int(1, 6);
      if (L === 2) return mc(`Horizontal asymptote of $f(x) = \\dfrac{${p}x + 1}{${q}x - 5}$?`, `$y = ${new Frac(p, q).tex()}$`, ['$y = 0$', `$y = ${new Frac(q, p).tex()}$`, '$y = 1$'].filter((x) => x !== `$y = ${new Frac(p, q).tex()}$`));
      return mc(`$f(x) = \\dfrac{(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})(x ${b < 0 ? '+' : '-'} ${Math.abs(b)})}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}}$ has a hole at…`, `$x = ${a}$`, [`$x = ${b}$`, `$x = ${-a}$`, 'no hole']);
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
      if (L === 1) return num(`Solve $\\sqrt{x + ${c}} = ${Math.round(Math.sqrt(x + c)) === Math.sqrt(x + c) ? Math.sqrt(x + c) : 3}$`, Math.round(Math.sqrt(x + c)) === Math.sqrt(x + c) ? x : 9 - c);
      if (L === 2) {
        const a = r.int(2, 6);
        const b = r.int(3, 12);
        return num(`Pipes fill a tank in ${a} h and ${b} h. Together, how many hours? (decimal ok)`, round((a * b) / (a + b), 3), { tol: 0.01 });
      }
      return mc('Solve $\\sqrt{x + 6} = x$.', '$x = 3$ only', ['$x = 3$ or $x = -2$', '$x = -2$ only', 'no solution'], { explain: 'x = −2 is extraneous: √4 = 2, not −2.' });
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
      const h = r.nz(-6, 6);
      const k = r.nz(-6, 6);
      if (L === 1) return mc(`$y = (x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2 ${k < 0 ? '-' : '+'} ${Math.abs(k)}$ shifts $y = x^2$…`, `${Math.abs(h)} ${h > 0 ? 'right' : 'left'}, ${Math.abs(k)} ${k > 0 ? 'up' : 'down'}`, [`${Math.abs(h)} ${h > 0 ? 'left' : 'right'}, ${Math.abs(k)} ${k > 0 ? 'up' : 'down'}`, `${Math.abs(h)} ${h > 0 ? 'right' : 'left'}, ${Math.abs(k)} ${k > 0 ? 'down' : 'up'}`, `${Math.abs(k)} ${k > 0 ? 'right' : 'left'}, ${Math.abs(h)} ${h > 0 ? 'up' : 'down'}`]);
      const a = r.int(2, 6);
      const b = r.int(-9, 9);
      if (L === 2) return mc(`Inverse of $f(x) = ${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}$?`, `$f^{-1}(x) = \\frac{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${a}}$`, [`$f^{-1}(x) = ${a}x ${b < 0 ? '+' : '-'} ${Math.abs(b)}$`, `$f^{-1}(x) = \\frac{1}{${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}}$`, `$f^{-1}(x) = \\frac{x}{${a}} ${b < 0 ? '+' : '-'} ${Math.abs(b)}$`]);
      const x = r.int(-4, 4);
      return num(`$f(x) = ${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}$, $g(x) = x^2$. Find $f(g(${x}))$.`, a * x * x + b);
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
      const b = r.pick([2, 3, 5, 10]);
      const e = r.int(1, b === 10 ? 6 : 5);
      if (L === 1) return num(`$\\log_{${b}} ${b ** e} = \\,?$`, e);
      if (L === 2) {
        const m = r.int(2, 9);
        return num(`Solve $${b}^x = ${b ** e}$ using logs: $x = \\,?$`, e + 0 * m);
      }
      const A = r.int(2, 30);
      const B = r.int(2, 30);
      return num(`Solve $${A}^x = ${B}$ (to 3 decimals).`, round(Math.log(B) / Math.log(A), 3), { tol: 0.002, hint: 'x = log B / log A' });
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
      const P = r.pick([500, 1000, 2000, 5000]);
      const rate = r.pick([2, 3, 4, 5, 6]);
      const t = r.int(2, 10);
      if (L === 1) return num(`\\$${P} at ${rate}% compounded yearly for ${t} years. Balance (nearest dollar)?`, Math.round(P * (1 + rate / 100) ** t), { tol: 1 });
      if (L === 2) return num(`\\$${P} at ${rate}% compounded continuously for ${t} years. Balance (nearest dollar)?`, Math.round(P * Math.exp((rate / 100) * t)), { tol: 1 });
      const h = r.pick([2, 5, 8, 12]);
      const k = r.int(2, 4);
      return num(`A substance has a half-life of ${h} days. After how many days is $\\tfrac{1}{${2 ** k}}$ left?`, h * k);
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
        return num(`$1 + 2 + 3 + \\cdots + ${n} = \\,?$`, (n * (n + 1)) / 2);
      }
      if (L === 2) {
        const a = r.int(1, 5);
        const g = r.pick([2, 3]);
        const n = r.int(4, 7);
        return num(`Sum of the first ${n} terms of ${a}, ${a * g}, ${a * g * g}, …?`, (a * (g ** n - 1)) / (g - 1));
      }
      const a = r.int(1, 12);
      const rr = r.pick([new Frac(1, 2), new Frac(1, 3), new Frac(2, 3), new Frac(1, 4), new Frac(3, 4)]);
      return num(`Infinite geometric series: first term ${a}, ratio $${rr.tex()}$. Sum? (decimal ok)`, a / (1 - rr.val), { tol: 0.01 });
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
      if (L === 1) return num(`Convert $${rad}$ radians to degrees.`, deg, { unit: '°' });
      if (L === 2) {
        const useSin = r.chance(0.5);
        const ans = useSin ? s : c;
        return mc(`$\\${useSin ? 'sin' : 'cos'}\\left(${rad}\\right) = \\,?$`, `$${ans}$`, ['$\\frac12$', '$\\frac{\\sqrt2}{2}$', '$\\frac{\\sqrt3}{2}$', '$0$', '$1$', '$-1$'].filter((x) => x !== `$${ans}$`).slice(0, 3));
      }
      const q = r.int(2, 4);
      const angle = r.pick([30, 45, 60]) + (q - 1) * 90;
      const sinPos = Math.sin(angle * D2R) > 0;
      const cosPos = Math.cos(angle * D2R) > 0;
      return mc(`At ${angle}°, the signs of $(\\cos\\theta, \\sin\\theta)$ are…`, `(${cosPos ? '+' : '−'}, ${sinPos ? '+' : '−'})`, ['(+, +)', '(−, +)', '(−, −)', '(+, −)'].filter((x) => x !== `(${cosPos ? '+' : '−'}, ${sinPos ? '+' : '−'})`), { keep: true });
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
      if (L === 1) return num(`Amplitude of $y = ${A}\\sin(${B}x) ${D < 0 ? '-' : '+'} ${Math.abs(D)}$?`, A);
      const PER: Record<number, string> = { 1: '$2\\pi$', 2: '$\\pi$', 3: '$\\frac{2\\pi}{3}$', 4: '$\\frac{\\pi}{2}$' };
      if (L === 2) return mc(`Period of $y = \\sin(${B}x)$?`, PER[B], [...Object.values(PER), '$4\\pi$'].filter((x) => x !== PER[B]), { explain: `Period $= \\frac{2\\pi}{${B}}$.` });
      return num(`Midline of $y = ${A}\\cos(${B}x) ${D < 0 ? '-' : '+'} ${Math.abs(D)}$: $y = \\,?$`, D);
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
      if (L === 1) return num(`If $\\sin\\theta = \\tfrac{${a}}{${c}}$ and θ is in quadrant I, what is $\\cos\\theta$? (decimal)`, b / c, { tol: 0.005 });
      if (L === 2) {
        const deg = r.int(5, 85);
        return num(`$\\sin^2(${deg}°) + \\cos^2(${deg}°) = \\,?$`, 1);
      }
      return mc('$\\sin 75° = \\,?$', '$\\frac{\\sqrt6 + \\sqrt2}{4}$', ['$\\frac{\\sqrt6 - \\sqrt2}{4}$', '$\\frac{\\sqrt3 + 1}{2}$', '$\\frac{\\sqrt2}{2} + \\frac12$']);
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
      if (L === 1) return num(`Mean ${mu}, SD ${sd}. What is the z-score of ${mu + z * sd}?`, z);
      if (L === 2) {
        const k = r.pick([1, 2, 3]);
        return num(`About what percent of a normal distribution lies within ${k} standard deviation${k > 1 ? 's' : ''} of the mean?`, [68, 95, 99.7][k - 1], { unit: '%', tol: 0.5 });
      }
      return num(`Heights: mean ${mu}, SD ${sd}. About what percent are **above** ${mu + sd}?`, 16, { unit: '%', tol: 0.6, explain: '68% within 1 SD leaves 32% outside, split evenly: 16% above.' });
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
          ['Researchers randomly assign patients to drug or placebo. This is…', 'an experiment', ['an observational study', 'a survey', 'a census']],
          ['Researchers record which students eat breakfast and their grades. This is…', 'an observational study', ['an experiment', 'a randomized trial', 'a simulation']],
          ['Which design can establish cause and effect?', 'a randomized experiment', ['an observational study', 'a voluntary survey', 'a case study']],
        ] as [string, string, string[]][]);
        return mc(q[0], q[1], q[2]);
      }
      const n = r.pick([100, 400, 900, 2500]);
      const p = 0.5;
      const moe = 2 * Math.sqrt((p * (1 - p)) / n) * 100;
      if (L === 2) return num(`A poll of ${n} people finds 50% support. Approximate 95% margin of error, in percentage points?`, round(moe, 1), { tol: 0.15 });
      const est = r.int(45, 55);
      return mc(`Poll: ${est}% ± ${round(moe, 1)}%. Is ${est > 50 ? 'support above' : 'support below'} 50% clearly established?`, Math.abs(est - 50) > moe ? 'Yes' : 'No, 50% is within the margin', [Math.abs(est - 50) > moe ? 'No, 50% is within the margin' : 'Yes'], { keep: true });
    },
  }),
];

export default concepts;
