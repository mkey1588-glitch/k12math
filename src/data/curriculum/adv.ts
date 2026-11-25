/** Precalculus & Calculus — Infinity Rim. Stage 4 (Theorist). */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num } from '../../challenges/problem';
import { Frac, round, expr } from '../../core/frac';
import type { Concept } from '../types';

const D2R = Math.PI / 180;

const concepts: Concept[] = [
  def({
    id: 'pc-vectors',
    title: 'Vectors',
    grade: 12,
    domain: 'calc',
    std: ['N.VM.A.1', 'N.VM.A.2', 'N.VM.A.3', 'N.VM.B.4', 'N.VM.B.5'],
    prereqs: ['ge-trig', 'g8-distance'],
    related: ['g8-distance'],
    summary: 'Quantities with magnitude and direction: add head-to-tail, scale, and break into components.',
    bigIdea: 'A vector is an **arrow you can slide anywhere**: what matters is its length and direction, captured by components $\\langle x, y \\rangle$.',
    hook: '✈️ A plane heads north at 500 km/h, but a 60 km/h wind blows east. Where does it actually go, and how fast?',
    lenses: [
      symbol('Components & Magnitude', '$\\vec v = \\langle a, b \\rangle$, $|\\vec v| = \\sqrt{a^2 + b^2}$. From magnitude $r$ and angle $\\theta$: $\\langle r\\cos\\theta, r\\sin\\theta \\rangle$.'),
      hands('Head-to-Tail', 'Drag the arrows: place the tail of one at the head of the other. The resultant goes from the first tail to the last head.', 0),
      proof('Why Components Add', 'Moving $\\langle a, b \\rangle$ then $\\langle c, d \\rangle$ means total horizontal travel $a + c$ and vertical $b + d$: $\\langle a + c, b + d \\rangle$.'),
      model('Wind Correction', 'Velocity $\\langle 60, 500 \\rangle$: speed $\\sqrt{60^2 + 500^2} \\approx 504$ km/h, drifting $\\tan^{-1}\\tfrac{60}{500} \\approx 6.8°$ east of north.'),
    ],
    realWorld: ['Navigation with wind or currents', 'Forces in physics and engineering', 'Velocity in video game physics'],
    explore: [W('vector', { mode: 'add' }), W('vector', { mode: 'components' }, '📐 Components')],
    vocab: ['vector', 'magnitude', 'direction', 'component', 'resultant'],
    gen: (r, L) => {
      const a = r.int(-8, 8);
      const b = r.int(-8, 8);
      const c = r.int(-8, 8);
      const d = r.int(-8, 8);
      if (L === 1) return mc(`$\\langle ${a}, ${b} \\rangle + \\langle ${c}, ${d} \\rangle = \\,?$`, `$\\langle ${a + c}, ${b + d} \\rangle$`, [`$\\langle ${a - c}, ${b - d} \\rangle$`, `$\\langle ${a * c}, ${b * d} \\rangle$`, `$\\langle ${a + d}, ${b + c} \\rangle$`].filter((x) => x !== `$\\langle ${a + c}, ${b + d} \\rangle$`));
      const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]];
      const [x, y, m] = r.pick(triples);
      if (L === 2) return num(`Magnitude of $\\langle ${x * r.sign()}, ${y * r.sign()} \\rangle$?`, m);
      const mag = r.int(5, 20);
      const ang = r.pick([30, 45, 60, 120, 150]);
      return num(`A vector has magnitude ${mag} at ${ang}°. Horizontal component (nearest tenth)?`, round(mag * Math.cos(ang * D2R), 1), { tol: 0.06 });
    },
  }),

  def({
    id: 'pc-matrices',
    title: 'Matrices & Transformations',
    grade: 12,
    domain: 'calc',
    std: ['N.VM.C.6', 'N.VM.C.8', 'N.VM.C.10', 'N.VM.C.11', 'N.VM.C.12', 'A.REI.C.8', 'A.REI.C.9'],
    prereqs: ['pc-vectors', 'a1-systems'],
    related: ['g8-systems', 'g8-transform'],
    summary: 'Matrices organize data and represent linear transformations; multiply them, find determinants and inverses, solve systems.',
    bigIdea: 'A 2×2 matrix **is a transformation of the plane**. Its columns show where the unit vectors $\\hat i$ and $\\hat j$ land.',
    hook: '🎮 Every time a game character rotates, scales or skews, the graphics card multiplies millions of points by small matrices. Let’s see the grid warp.',
    lenses: [
      symbol('Matrix Multiplication', '$\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} ax + by \\\\ cx + dy \\end{bmatrix}$. Determinant $ad - bc$ = area scale factor.'),
      hands('Warp the Grid', 'Edit the four matrix entries and watch the whole grid stretch, shear, rotate or flip. The unit square’s new area is the determinant.', 0),
      proof('Columns Tell All', 'Linearity: $M\\langle x, y\\rangle = xM\\hat i + yM\\hat j$. So knowing where $\\hat i$ and $\\hat j$ go (the columns) determines everything.'),
      model('Systems as Matrices', '$\\begin{cases} 2x + y = 5 \\\\ x - y = 1 \\end{cases}$ is $A\\vec x = \\vec b$; if $\\det A \\ne 0$, $\\vec x = A^{-1}\\vec b = \\langle 2, 1 \\rangle$.'),
    ],
    realWorld: ['3D graphics and animation', 'Google’s PageRank', 'Solving large systems in engineering'],
    explore: [W('vector', { mode: 'matrix' })],
    gen: (r, L) => {
      const a = r.int(-5, 5);
      const b = r.int(-5, 5);
      const c = r.int(-5, 5);
      const d = r.int(-5, 5);
      const M = `\\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}`;
      if (L === 1) return num(`$\\det ${M} = \\,?$`, a * d - b * c);
      const x = r.int(-4, 4);
      const y = r.int(-4, 4);
      if (L === 2) return mc(`$${M}\\begin{bmatrix} ${x} \\\\ ${y} \\end{bmatrix} = \\,?$`, `$\\begin{bmatrix} ${a * x + b * y} \\\\ ${c * x + d * y} \\end{bmatrix}$`, [`$\\begin{bmatrix} ${a * x + c * y} \\\\ ${b * x + d * y} \\end{bmatrix}$`, `$\\begin{bmatrix} ${a * x} \\\\ ${d * y} \\end{bmatrix}$`, `$\\begin{bmatrix} ${a + x} \\\\ ${d + y} \\end{bmatrix}$`]);
      return mc('Which matrix rotates the plane 90° counterclockwise?', '$\\begin{bmatrix} 0 & -1 \\\\ 1 & 0 \\end{bmatrix}$', ['$\\begin{bmatrix} 0 & 1 \\\\ -1 & 0 \\end{bmatrix}$', '$\\begin{bmatrix} -1 & 0 \\\\ 0 & 1 \\end{bmatrix}$', '$\\begin{bmatrix} 1 & 1 \\\\ 0 & 1 \\end{bmatrix}$']);
    },
  }),

  def({
    id: 'pc-polar',
    title: 'Polar Coordinates & Complex Polar Form',
    grade: 12,
    domain: 'calc',
    std: ['N.CN.B.4', 'N.CN.B.5', 'N.CN.B.6'],
    prereqs: ['a2-complex', 'a2-unitcircle'],
    related: ['a2-complex'],
    summary: 'Locate points by distance and angle $(r, \\theta)$; write complex numbers as $r(\\cos\\theta + i\\sin\\theta)$; multiplying multiplies lengths and adds angles.',
    bigIdea: 'In polar form, **complex multiplication = scale and rotate**: lengths multiply, angles add.',
    hook: '🌸 A flower with 8 perfect petals can be drawn with one tiny equation, $r = \\cos 4\\theta$. Polar coordinates speak the language of spirals and roses.',
    lenses: [
      symbol('Conversions', '$x = r\\cos\\theta,\\ y = r\\sin\\theta$; $r = \\sqrt{x^2 + y^2}$. Complex: $z = r(\\cos\\theta + i\\sin\\theta)$, and $z_1 z_2 = r_1 r_2(\\cos(\\theta_1 + \\theta_2) + i\\sin(\\theta_1 + \\theta_2))$.'),
      hands('Rose Curves', 'Change $k$ in $r = \\cos(k\\theta)$ and watch roses bloom: odd $k$ gives $k$ petals, even $k$ gives $2k$.', 0),
      proof('Why Angles Add', 'Expand $(\\cos\\alpha + i\\sin\\alpha)(\\cos\\beta + i\\sin\\beta)$ and use the angle-sum identities: the result is $\\cos(\\alpha + \\beta) + i\\sin(\\alpha + \\beta)$.'),
      model('Roots of Unity', 'The 6 solutions of $z^6 = 1$ sit evenly around the unit circle, $60°$ apart: a regular hexagon.', 1),
    ],
    realWorld: ['Radar and sonar displays', 'Antenna radiation patterns', 'Electrical engineering phasors'],
    explore: [W('trig', { mode: 'polar', k: 4 }), W('complex', { mode: 'roots' }, '✳️ Roots of Unity')],
    gen: (r, L) => {
      const triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10]];
      const [x, y, m] = r.pick(triples);
      if (L === 1) return num(`Convert $(${x}, ${y})$ to polar: $r = \\,?$`, m);
      if (L === 2) {
        const k = r.int(2, 7);
        return num(`How many petals does $r = \\cos(${k}\\theta)$ have?`, k % 2 ? k : 2 * k);
      }
      const r1 = r.int(2, 5);
      const r2 = r.int(2, 5);
      const a1 = r.pick([20, 30, 45]);
      const a2 = r.pick([40, 60, 90]);
      return mc(`Multiply $${r1}(\\cos ${a1}° + i \\sin ${a1}°)$ by $${r2}(\\cos ${a2}° + i \\sin ${a2}°)$.`, `$${r1 * r2}(\\cos ${a1 + a2}° + i\\sin ${a1 + a2}°)$`, [`$${r1 + r2}(\\cos ${a1 + a2}° + i\\sin ${a1 + a2}°)$`, `$${r1 * r2}(\\cos ${a1 * a2}° + i\\sin ${a1 * a2}°)$`, `$${r1 * r2}(\\cos ${Math.abs(a2 - a1)}° + i\\sin ${Math.abs(a2 - a1)}°)$`]);
    },
  }),

  def({
    id: 'pc-conics',
    title: 'Conic Sections',
    grade: 12,
    domain: 'geo',
    std: ['G.GPE.A.2', 'G.GPE.A.3'],
    prereqs: ['ge-circle-eq', 'a1-quad-graph'],
    related: ['g7-crosssection', 'a1-quad-graph'],
    summary: 'Slice a double cone with a plane: circle, ellipse, parabola or hyperbola. Each has a focus-directrix definition and equation.',
    bigIdea: 'Four curves, **one cone**: the tilt of the slicing plane decides which conic appears.',
    hook: '🛰️ Planets orbit in ellipses, satellite dishes are parabolas, and a flashlight beam on a wall can trace a hyperbola. They’re all slices of the same ice cream cone!',
    lenses: [
      symbol('Equations', 'Circle $x^2 + y^2 = r^2$. Ellipse $\\tfrac{x^2}{a^2} + \\tfrac{y^2}{b^2} = 1$. Parabola $y = \\tfrac{1}{4p}x^2$. Hyperbola $\\tfrac{x^2}{a^2} - \\tfrac{y^2}{b^2} = 1$.'),
      hands('3D Cone Slicer', 'Tilt the plane through the double cone: flat → circle, slight tilt → ellipse, parallel to the side → parabola, steeper → hyperbola.', 0),
      proof('Focus Definitions', 'Ellipse: sum of distances to two foci is constant. Hyperbola: difference is constant. Parabola: distance to focus equals distance to directrix.'),
      model('Reflective Property', 'A parabolic dish sends every incoming parallel signal to the focus: that’s where the receiver sits. Whispering galleries use ellipses.'),
    ],
    realWorld: ['Planetary orbits', 'Satellite dishes and car headlights', 'Whispering galleries'],
    explore: [W('conics', { mode: 'slice' })],
    gen: (r, L) => {
      if (L === 1) {
        const q = r.pick([
          ['A plane parallel to the base of the cone cuts a…', 'circle', ['parabola', 'hyperbola', 'ellipse']],
          ['A plane parallel to a side of the cone cuts a…', 'parabola', ['circle', 'ellipse', 'hyperbola']],
          ['A plane cutting both halves (nappes) of the double cone makes a…', 'hyperbola', ['circle', 'parabola', 'ellipse']],
          ['A slightly tilted plane cutting one nappe all the way across makes an…', 'ellipse', ['hyperbola', 'parabola', 'circle']],
        ] as [string, string, string[]][]);
        return mc(q[0], q[1], q[2]);
      }
      const a = r.int(2, 9);
      const b = r.int(2, 9);
      if (L === 2) {
        const kind = r.pick(['ellipse', 'hyperbola', 'circle']);
        const eq = kind === 'ellipse' ? `\\frac{x^2}{${a * a}} + \\frac{y^2}{${(b === a ? b + 1 : b) ** 2}} = 1` : kind === 'hyperbola' ? `\\frac{x^2}{${a * a}} - \\frac{y^2}{${b * b}} = 1` : `x^2 + y^2 = ${a * a}`;
        return mc(`Identify: $${eq}$`, kind, ['ellipse', 'hyperbola', 'circle', 'parabola'].filter((x) => x !== kind), { keep: true });
      }
      const A = Math.max(a, b);
      const B = Math.min(a, b) === A ? A - 1 : Math.min(a, b);
      return num(`Ellipse $\\frac{x^2}{${A * A}} + \\frac{y^2}{${B * B}} = 1$: distance from center to each focus (nearest tenth)?`, round(Math.sqrt(A * A - B * B), 1), { tol: 0.06, hint: 'c² = a² − b²' });
    },
  }),

  def({
    id: 'pc-parametric',
    title: 'Parametric Equations',
    grade: 12,
    domain: 'calc',
    std: ['HS precalculus', 'AP CHA-3'],
    prereqs: ['pc-vectors', 'a2-trigfunc'],
    related: ['a1-quad-graph'],
    summary: 'Describe motion with $x(t)$ and $y(t)$ separately: projectiles, circles, and curves that are not functions.',
    bigIdea: 'Parametric equations add **time**: not just where the path goes, but when you’re there.',
    hook: '⚽ A soccer ball is kicked at 20 m/s at 35°. Where is it after 1 second? When does it land? Track $x$ and $y$ as separate stories.',
    lenses: [
      symbol('Projectile Model', '$x(t) = v_0\\cos\\theta \\cdot t$, $\\;y(t) = v_0\\sin\\theta \\cdot t - 4.9t^2$. Circle: $x = r\\cos t$, $y = r\\sin t$.'),
      hands('Launch Lab', 'Set speed and angle, then launch. The velocity vector rides along the path; its horizontal part never changes.', 0),
      proof('Eliminating the Parameter', 'From $x = v\\cos\\theta\\, t$, $t = \\tfrac{x}{v\\cos\\theta}$. Substitute into $y$: a quadratic in $x$. The path is a parabola!'),
      model('Landing Time', '$y = 0 \\Rightarrow t = \\tfrac{2v_0\\sin\\theta}{9.8}$. For 20 m/s at 35°: $t \\approx 2.34$ s, range $\\approx 38$ m. Best range at 45°.'),
    ],
    realWorld: ['Sports trajectories', 'Animation paths in games', 'Robot arm and drone motion'],
    explore: [W('vector', { mode: 'projectile' })],
    gen: (r, L) => {
      const v = r.pick([10, 15, 20, 25]);
      const ang = r.pick([30, 45, 60]);
      if (L === 1) return num(`$x(t) = ${v}\\cos(${ang}°)\\,t$. Find $x$ at $t = 2$ (nearest tenth).`, round(2 * v * Math.cos(ang * D2R), 1), { tol: 0.06 });
      if (L === 2) return num(`Launch at ${v} m/s and ${ang}°. Time of flight (nearest tenth of a second, $g = 9.8$)?`, round((2 * v * Math.sin(ang * D2R)) / 9.8, 1), { tol: 0.06 });
      return mc('Which launch angle gives the maximum range (no air resistance)?', '45°', ['30°', '60°', '90°']);
    },
  }),

  def({
    id: 'pc-expected',
    title: 'Expected Value & Decisions',
    grade: 12,
    domain: 'data',
    std: ['S.MD.A.1', 'S.MD.A.2', 'S.MD.A.3', 'S.MD.A.4', 'S.MD.B.5', 'S.MD.B.6', 'S.MD.B.7'],
    prereqs: ['ge-probability'],
    summary: 'The long-run average of a random variable: $E(X) = \\sum x \\cdot P(x)$; use it to evaluate games, insurance and fair decisions.',
    bigIdea: 'Expected value is the **average outcome per play** over many plays. Casinos and insurers live by it.',
    hook: '🎰 A game costs \\$2: roll a die, win \\$10 on a six. Should you play? In the long run, who wins: you or the house?',
    lenses: [
      symbol('Definition', '$E(X) = \\sum_i x_i P(x_i)$. Game: $E = 10 \\cdot \\tfrac16 + 0 \\cdot \\tfrac56 - 2 = -\\tfrac13$: you lose about 33¢ per play.'),
      hands('Simulate 10,000 Plays', 'Run the game many times. Your average winnings per play converge to the expected value.', 0),
      proof('Why Weighted Average?', 'In $N$ plays, outcome $x_i$ occurs about $NP(x_i)$ times, so the total is about $N\\sum x_i P(x_i)$. Divide by $N$ for the per-play average.'),
      model('Insurance', 'A \\$500 phone with 5% loss risk has expected loss \\$25/year. An insurer charging \\$40 expects \\$15 profit per customer, while you buy peace of mind.'),
    ],
    realWorld: ['Games of chance', 'Insurance pricing', 'Business and medical decisions'],
    explore: [W('prob', { mode: 'expected' })],
    gen: (r, L) => {
      const prize = r.pick([6, 10, 12, 18, 24, 30]);
      const cost = r.pick([1, 2, 3, 5]);
      if (L === 1) return num(`Win \\$${prize} with probability $\\tfrac16$, else nothing. Expected winnings (before cost)?`, prize / 6, { unit: 'dollars', tol: 0.01 });
      if (L === 2) return num(`Same game but it costs \\$${cost} to play. Expected net value per play? (negative = loss)`, round(prize / 6 - cost, 3), { tol: 0.01 });
      const p = r.pick([0.01, 0.02, 0.05]);
      const loss = r.pick([500, 1000, 2000]);
      return num(`A ${p * 100}% chance of losing \\$${loss}. Expected loss per year?`, p * loss, { unit: 'dollars' });
    },
  }),

  def({
    id: 'ca-limits',
    title: 'Limits & Continuity',
    grade: 12,
    domain: 'calc',
    std: ['AP LIM-1', 'AP LIM-2'],
    prereqs: ['a2-rational', 'a2-series'],
    related: ['a2-series'],
    summary: '$\\lim_{x \\to a} f(x) = L$ means $f(x)$ gets arbitrarily close to $L$ as $x$ approaches $a$, even if $f(a)$ is undefined.',
    bigIdea: 'A limit asks **where the function is heading**, not where it is. Zoom in forever and see what value it approaches.',
    hook: '🔬 $f(x) = \\tfrac{x^2 - 1}{x - 1}$ breaks at $x = 1$ (division by zero!). Yet as you sneak up on 1, the outputs close in on a definite value. What is it?',
    lenses: [
      symbol('Notation & Algebra', '$\\lim_{x \\to 1} \\dfrac{x^2 - 1}{x - 1} = \\lim_{x \\to 1} (x + 1) = 2$. Continuous at $a$: $\\lim_{x \\to a} f(x) = f(a)$.'),
      hands('Zoom Into the Hole', 'Slide $x$ toward 1 from both sides and zoom. The graph has a hole at $(1, 2)$, but the values squeeze toward 2.', 0),
      proof('The ε–δ Idea', 'For any tolerance $\\varepsilon > 0$ around $L$, there is a window $\\delta$ around $a$ where every $f(x)$ (with $x \\ne a$) stays within $\\varepsilon$ of $L$. Here $\\delta = \\varepsilon$ works since $|f(x) - 2| = |x - 1|$.'),
      pattern('Numerical Tables', '$x$: 0.9, 0.99, 0.999 → $f(x)$: 1.9, 1.99, 1.999. From the right: 2.1, 2.01, 2.001. Both sides agree: limit 2.'),
    ],
    realWorld: ['Instantaneous speed', 'Approximations in engineering', 'Defining area under curves'],
    explore: [W('calculus', { mode: 'limit' })],
    vocab: ['limit', 'continuous', 'one-sided limit', 'removable discontinuity'],
    gen: (r, L) => {
      const a = r.int(-5, 6);
      if (L === 1) {
        const m = r.int(2, 5);
        const b = r.int(-6, 6);
        return num(`$\\displaystyle\\lim_{x \\to ${a}} (${m}x ${b < 0 ? '-' : '+'} ${Math.abs(b)})$ = ?`, m * a + b);
      }
      if (L === 2) return num(`$\\displaystyle\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}$ = ?`.replace('- -', '+ ').replace('x - -', 'x + '), 2 * a, { hint: 'Factor the numerator and cancel.' });
      const k = r.int(1, 9);
      return mc(`$\\displaystyle\\lim_{x \\to \\infty} \\frac{${k}x^2 + 1}{x^2 - 3}$ = ?`, k, [0, 1, k + 1], { explain: 'Equal degrees: ratio of leading coefficients.' });
    },
  }),

  def({
    id: 'ca-derivative',
    title: 'The Derivative',
    grade: 12,
    domain: 'calc',
    std: ['AP CHA-2'],
    prereqs: ['ca-limits', 'a1-linear-models'],
    related: ['g8-slope', 'g8-qualgraph'],
    summary: 'The derivative $f\'(a)$ is the instantaneous rate of change: the slope of the tangent line, the limit of secant slopes.',
    bigIdea: 'Zoom in far enough on a smooth curve and it looks **straight**. The slope of that straight line is the derivative.',
    hook: '🚗 Your speedometer shows 63 km/h right **now**. But speed is distance ÷ time, and in an instant no time passes. How can instantaneous speed exist?',
    lenses: [
      symbol('Definition', "$f'(a) = \\displaystyle\\lim_{h \\to 0} \\frac{f(a + h) - f(a)}{h}$. For $f(x) = x^2$: $\\frac{(a + h)^2 - a^2}{h} = 2a + h \\to 2a$."),
      hands('Secant → Tangent', 'Shrink $h$ and watch the secant line pivot until it kisses the curve as the tangent. Its slope settles at the derivative.', 0),
      proof('Local Linearity', 'Near $a$, $f(a + h) \\approx f(a) + f\'(a)h$, with an error that shrinks **faster** than $h$. That’s why the zoomed curve becomes a line.'),
      model('Speedometer', 'Position $s(t) = 5t^2$: average speed over $[2, 2 + h]$ is $20 + 5h$. As $h \\to 0$: exactly 20 m/s at $t = 2$.', 1),
    ],
    realWorld: ['Speed and acceleration', 'Marginal cost in economics', 'Growth rates in biology'],
    explore: [W('calculus', { mode: 'secant' }), W('calculus', { mode: 'derivative' }, "📈 f and f'")],
    vocab: ['derivative', 'tangent line', 'secant line', 'instantaneous rate'],
    gen: (r, L) => {
      const a = r.int(-4, 5);
      const c = r.int(1, 4);
      if (L === 1) return num(`Slope of the tangent to $f(x) = x^2$ at $x = ${a}$?`, 2 * a);
      if (L === 2) {
        const h = r.pick([1, 0.5, 0.1]);
        return num(`Average rate of change of $f(x) = ${c}x^2$ on $[${a}, ${a + h}]$?`, round(c * (2 * a + h), 4), { tol: 0.001 });
      }
      return num(`Position $s(t) = ${c}t^2$ meters. Instantaneous velocity at $t = ${Math.abs(a) + 1}$ s?`, 2 * c * (Math.abs(a) + 1), { unit: 'm/s' });
    },
  }),

  def({
    id: 'ca-diffrules',
    title: 'Differentiation Rules',
    grade: 12,
    domain: 'calc',
    std: ['AP FUN-3'],
    prereqs: ['ca-derivative', 'a2-polyfunc'],
    related: ['a2-polyfunc'],
    summary: 'Power, sum, product, quotient and chain rules; derivatives of $\\sin$, $\\cos$, $e^x$ and $\\ln x$.',
    bigIdea: 'A few rules generate the derivative of **every** formula you can write, like grammar for rates of change.',
    hook: '⚙️ Computing limits by hand for every function is slow. Mathematicians found shortcuts that turn derivatives into algebra.',
    lenses: [
      symbol('The Rules', "Power: $(x^n)' = nx^{n-1}$. Product: $(fg)' = f'g + fg'$. Chain: $(f(g(x)))' = f'(g(x))g'(x)$. $(\\sin x)' = \\cos x$, $(e^x)' = e^x$, $(\\ln x)' = \\tfrac1x$."),
      hands('Tangent Tracker', 'Slide along $f$ and watch the derivative graph being drawn point by point from the tangent slopes.', 0),
      proof('Power Rule (n = 3)', "$\\frac{(x + h)^3 - x^3}{h} = \\frac{3x^2h + 3xh^2 + h^3}{h} = 3x^2 + 3xh + h^2 \\to 3x^2$. The binomial theorem gives the general case."),
      model('Chain Rule as Gears', 'If gear A turns 3× as fast as B, and B 2× as fast as C, then A turns $3 \\times 2 = 6$× as fast as C: rates multiply.'),
    ],
    realWorld: ['Physics: velocity and acceleration', 'Economics: marginal analysis', 'Machine learning (backpropagation is the chain rule!)'],
    explore: [W('calculus', { mode: 'derivative' })],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const n = r.int(2, 6);
      const x = r.int(-3, 3);
      if (L === 1) return mc(`$\\dfrac{d}{dx}\\left(${a}x^{${n}}\\right) = \\,?$`, `$${a * n}x^{${n - 1 === 1 ? '' : n - 1}}$`.replace('^{}', ''), [`$${a}x^{${n - 1}}$`, `$${a * n}x^{${n}}$`, `$${a + n}x^{${n - 1}}$`]);
      if (L === 2) {
        const b = r.int(-6, 6);
        return num(`$f(x) = ${expr([a, 'x^3'], [b, 'x^2'], [n, 'x'])}$. Find $f'(${x})$.`, 3 * a * x * x + 2 * b * x + n);
      }
      const k = r.int(2, 5);
      return mc(`$\\dfrac{d}{dx}\\left[(${k}x + 1)^{${n}}\\right] = \\,?$`, `$${k * n}(${k}x + 1)^{${n - 1}}$`, [`$${n}(${k}x + 1)^{${n - 1}}$`, `$${k * n}(${k}x + 1)^{${n}}$`, `$${n}(${k}x)^{${n - 1}}$`], { explain: 'Chain rule: multiply by the inner derivative.' });
    },
  }),

  def({
    id: 'ca-applications',
    title: 'Optimization & Related Rates',
    grade: 12,
    domain: 'calc',
    std: ['AP FUN-4'],
    prereqs: ['ca-diffrules'],
    summary: 'Use derivatives to find maxima and minima, and to relate rates of changing quantities.',
    bigIdea: 'At a smooth peak or valley the tangent is **flat**: solve $f\'(x) = 0$ to find the best possible value.',
    hook: '📦 From a 20 × 20 cm sheet, cut squares from the corners and fold up a box. What cut size gives the biggest volume?',
    lenses: [
      symbol('Optimization Steps', "1. Model $V(x) = x(20 - 2x)^2$. 2. Solve $V'(x) = (20 - 2x)(20 - 6x) = 0$. 3. Valid: $x = \\tfrac{10}{3} \\approx 3.33$ cm. 4. Check endpoints/second derivative."),
      hands('Box Builder', 'Drag the cut size and watch the box fold in the optimizer while the volume graph tracks it. The peak sits where the tangent is flat.', 0),
      proof('Why f′ = 0 at Extremes', "At an interior maximum, slopes just to the left are $\\ge 0$ and just to the right are $\\le 0$. The derivative, being the limit from both sides, must be 0."),
      model('Related Rates', 'A balloon’s radius grows 2 cm/s. At $r = 10$: $\\tfrac{dV}{dt} = 4\\pi r^2 \\tfrac{dr}{dt} = 800\\pi$ cm³/s.'),
    ],
    realWorld: ['Minimizing packaging material', 'Maximizing profit', 'Tracking expanding or draining containers'],
    explore: [W('calculus', { mode: 'optimize' })],
    gen: (r, L) => {
      const a = r.int(1, 5);
      const b = r.int(-12, 12);
      if (L === 1) return num(`$f(x) = ${expr([a, 'x^2'], [b, 'x'])}$ has a minimum at $x = \\,?$ (decimal ok)`, -b / (2 * a), { tol: 0.01 });
      if (L === 2) {
        const P = r.pick([40, 60, 100, 120]);
        return num(`A rectangle has perimeter ${P}. What is its maximum area?`, (P / 4) ** 2);
      }
      const rr = r.int(2, 10);
      const dr = r.int(1, 3);
      return num(`A circle’s radius grows at ${dr} cm/s. How fast is its area growing when $r = ${rr}$, as a multiple of π (number only)?`, 2 * rr * dr);
    },
  }),

  def({
    id: 'ca-integral',
    title: 'The Definite Integral',
    grade: 12,
    domain: 'calc',
    std: ['AP LIM-5', 'AP CHA-4'],
    prereqs: ['ca-limits', 'a2-series'],
    related: ['g6-area', 'a2-series'],
    summary: 'Area under a curve as the limit of Riemann sums: $\\int_a^b f(x)\\,dx$ accumulates a rate over an interval.',
    bigIdea: 'Slice the area into thin rectangles, add them up, and let the slices shrink: the sum **converges** to the exact area.',
    hook: '🚰 Water flows into a tank at a rate that keeps changing. How much water arrived in an hour? Add up tiny pieces of flow, infinitely many of them.',
    lenses: [
      symbol('Definition', '$\\displaystyle\\int_a^b f(x)\\,dx = \\lim_{n \\to \\infty} \\sum_{i=1}^{n} f(x_i^*)\\,\\Delta x$, with $\\Delta x = \\tfrac{b - a}{n}$.'),
      hands('Riemann Rectangles', 'Increase $n$ and switch between left, right and midpoint rectangles. Watch all three sums squeeze toward the true area.', 0),
      proof('Area Under y = x²', 'Right sums on $[0, 1]$: $\\sum \\left(\\tfrac in\\right)^2 \\tfrac1n = \\tfrac{n(n + 1)(2n + 1)}{6n^3} \\to \\tfrac13$. Archimedes found this area 2,000 years ago with a similar idea!'),
      model('Accumulation', 'Rate × time = amount, so ∫(rate) dt = total change. Velocity integrates to distance; flow rate integrates to volume.'),
    ],
    realWorld: ['Total distance from velocity data', 'Water or energy accumulated over time', 'Area of irregular land plots'],
    explore: [W('calculus', { mode: 'riemann' })],
    vocab: ['Riemann sum', 'definite integral', 'accumulation', 'partition'],
    gen: (r, L) => {
      const a = r.int(0, 3);
      const b = a + r.int(1, 4);
      const m = r.int(1, 5);
      if (L === 1) return num(`$\\displaystyle\\int_{${a}}^{${b}} ${m}\\,dx$ = ?`, m * (b - a), { explain: 'A rectangle: height × width.' });
      if (L === 2) return num(`$\\displaystyle\\int_{0}^{${b}} ${m}x\\,dx$ = ? (area of a triangle)`, (m * b * b) / 2);
      const n = r.pick([2, 3, 4]);
      const B = r.pick([2, 3, 4]);
      const side = r.pick(['Right', 'Left'] as const);
      const xs = Array.from({ length: n }, (_, i) => ((side === 'Right' ? i + 1 : i) * B) / n);
      return num(`${side} Riemann sum for $f(x) = x^2$ on $[0, ${B}]$ with ${n} equal rectangles? (decimal ok)`, round(xs.reduce((s, x) => s + x * x * (B / n), 0), 4), { tol: 0.002 });
    },
  }),

  def({
    id: 'ca-ftc',
    title: 'The Fundamental Theorem of Calculus',
    grade: 12,
    domain: 'calc',
    std: ['AP FUN-5', 'AP FUN-6'],
    prereqs: ['ca-integral', 'ca-diffrules'],
    summary: 'Differentiation and integration are inverse processes: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ where $F\' = f$.',
    bigIdea: 'The rate at which area accumulates **equals the height of the curve**. So finding areas reduces to finding antiderivatives.',
    hook: '🌌 Two great ideas, slopes and areas, were studied separately for 2,000 years. In the 1600s, Newton and Leibniz discovered they are two sides of one coin.',
    lenses: [
      symbol('Both Parts', "Part 1: if $A(x) = \\int_a^x f(t)\\,dt$, then $A'(x) = f(x)$. Part 2: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ for any antiderivative $F$."),
      hands('Accumulation Machine', 'Drag $x$ to the right; the shaded area $A(x)$ grows and its graph is drawn. The slope of $A$ always matches the height of $f$.', 0),
      proof('Why A′ = f', 'Adding a thin sliver from $x$ to $x + h$ increases area by about $f(x) \\cdot h$. So $\\frac{A(x + h) - A(x)}{h} \\approx f(x)$, exactly in the limit.'),
      model('Distance From Velocity', '$v(t) = 3t^2$ m/s. Distance from $t = 1$ to $t = 2$: $\\int_1^2 3t^2 dt = [t^3]_1^2 = 8 - 1 = 7$ m.'),
    ],
    realWorld: ['Computing distance from speed', 'Work and energy in physics', 'Total revenue from marginal revenue'],
    explore: [W('calculus', { mode: 'ftc' })],
    gen: (r, L) => {
      const a = r.int(0, 2);
      const b = a + r.int(1, 3);
      const n = r.int(1, 3);
      const c = r.int(1, 4);
      if (L === 1) return mc(`An antiderivative of $${c * (n + 1)}x^{${n}}$ is…`, `$${c}x^{${n + 1}}$`, [`$${c * (n + 1) * n}x^{${n - 1}}$`, `$${c * (n + 1)}x^{${n + 1}}$`, `$${c}x^{${n}}$`].map((s) => s.replace('x^{0}', '').replace('^{1}', '')));
      if (L === 2) return num(`$\\displaystyle\\int_{${a}}^{${b}} ${3 * c}x^2\\,dx$ = ?`, c * (b ** 3 - a ** 3));
      return mc(`If $A(x) = \\displaystyle\\int_{0}^{x} \\sin(t^2)\\,dt$, then $A'(x) = \\,?$`, '$\\sin(x^2)$', ['$\\cos(x^2)$', '$2x\\cos(x^2)$', '$-\\cos(x^2)$'], { explain: 'FTC Part 1: the derivative of accumulated area is the integrand.' });
    },
  }),

  def({
    id: 'ca-diffeq',
    title: 'Differential Equations',
    grade: 12,
    domain: 'calc',
    std: ['AP FUN-7'],
    prereqs: ['ca-ftc', 'a2-exp-models'],
    related: ['a2-exp-models'],
    summary: 'Equations relating a function to its rate of change; slope fields; $\\tfrac{dy}{dt} = ky$ gives exponential growth.',
    bigIdea: '"The rate of growth is proportional to the size" ⇔ $y = Ce^{kt}$. **One sentence about change determines the entire future.**',
    hook: '☕ A hot coffee cools faster when it’s much hotter than the room. That simple rule, written as an equation about rates, predicts its exact temperature at any minute.',
    lenses: [
      symbol('Separable Equations', '$\\frac{dy}{dt} = ky \\Rightarrow \\int \\tfrac{dy}{y} = \\int k\\,dt \\Rightarrow \\ln|y| = kt + C \\Rightarrow y = y_0 e^{kt}$.'),
      hands('Slope Fields', 'Each little segment shows the slope the equation demands at that point. Click to drop a starting point and watch the solution curve flow along the field.', 0),
      proof('Uniqueness of the Exponential', 'If $y\' = ky$, then $\\frac{d}{dt}(ye^{-kt}) = y\'e^{-kt} - kye^{-kt} = 0$, so $ye^{-kt}$ is constant: $y = Ce^{kt}$. No other solutions exist.'),
      model('Newton’s Law of Cooling', '$\\frac{dT}{dt} = -k(T - 20)$: $T = 20 + (T_0 - 20)e^{-kt}$. Coffee at 90 °C approaches room temperature exponentially.'),
    ],
    realWorld: ['Population and epidemic models', 'Cooling and heating', 'Radioactive decay and drug dosing'],
    explore: [W('calculus', { mode: 'slopefield' })],
    gen: (r, L) => {
      const y0 = r.pick([100, 200, 500, 1000]);
      const k = r.pick([0.1, 0.2, 0.05]);
      const t = r.int(1, 10);
      if (L === 1) return mc(`Which function solves $\\dfrac{dy}{dt} = ${k}y$?`, `$y = Ce^{${k}t}$`, [`$y = ${k}t + C$`, `$y = Ct^{${k}}$`, `$y = Ce^{-${k}t}$`]);
      if (L === 2) return num(`$y' = ${k}y$, $y(0) = ${y0}$. Find $y(${t})$ (nearest whole number).`, Math.round(y0 * Math.exp(k * t)), { tol: 1 });
      return num(`Doubling time for $y' = ${k}y$ (nearest tenth)?`, round(Math.log(2) / k, 1), { tol: 0.06 });
    },
  }),

  def({
    id: 'ca-volume',
    title: 'Volumes of Revolution',
    grade: 12,
    domain: 'calc',
    std: ['AP CHA-5'],
    prereqs: ['ca-ftc', 'ge-solids'],
    related: ['ge-volume', 'ge-solids'],
    summary: 'Spin a region around an axis and integrate disk areas: $V = \\int_a^b \\pi [f(x)]^2\\,dx$.',
    bigIdea: 'A solid of revolution is a stack of **infinitely thin coins**. Add their volumes with an integral.',
    hook: '🍷 A glassblower spins molten glass to shape a vase. If you know the curve of its profile, calculus tells you exactly how much water it holds.',
    lenses: [
      symbol('Disk Method', '$V = \\displaystyle\\int_a^b \\pi [f(x)]^2\\,dx$. Washers (with a hole): $\\pi \\int_a^b \\left([R(x)]^2 - [r(x)]^2\\right) dx$.'),
      hands('Spin It in 3D', 'Choose a curve and spin it around the axis. Slice the solid to reveal the disks, then watch the integral sum them up.', 0),
      proof('Recovering the Cone', 'Revolve $y = \\tfrac{r}{h}x$ on $[0, h]$: $V = \\pi\\int_0^h \\tfrac{r^2}{h^2}x^2 dx = \\pi \\tfrac{r^2}{h^2}\\cdot\\tfrac{h^3}{3} = \\tfrac13\\pi r^2 h$. The middle-school formula, proven!'),
      model('Sphere Volume', 'Revolve $y = \\sqrt{r^2 - x^2}$: $\\pi\\int_{-r}^{r} (r^2 - x^2)dx = \\tfrac43\\pi r^3$.'),
    ],
    realWorld: ['Designing vases, bottles and tanks', 'Engine and turbine parts', 'Medical imaging volume estimates'],
    explore: [W('solids', { mode: 'revolve' }), W('calculus', { mode: 'riemann' }, '∫ Riemann')],
    gen: (r, L) => {
      const h = r.int(1, 4);
      const k = r.int(1, 3);
      if (L === 1) return num(`Revolve $y = ${k}$ on $[0, ${h}]$ about the x-axis. Volume as a multiple of π (number only)?`, k * k * h, { explain: 'A cylinder: πr²h.' });
      if (L === 2) return num(`Revolve $y = x$ on $[0, ${h}]$ about the x-axis. Volume as a multiple of π (decimal ok)?`, h ** 3 / 3, { tol: 0.01 });
      return num(`Revolve $y = \\sqrt{x}$ on $[0, ${h * 2}]$ about the x-axis. Volume as a multiple of π (number only)?`, (h * 2) ** 2 / 2);
    },
  }),
];

export default concepts;
