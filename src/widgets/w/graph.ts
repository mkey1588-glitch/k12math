/** The grapher: linear, quadratic, exponential, log, polynomial, rational, trig, piecewise, inequalities, transformations, inverses and story graphs. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, type Widget, keys, plotKey } from '../kit';
import { sfx } from '../../core/audio';
import { expr, Frac } from '../../core/frac';

type P = Record<string, number>;
interface Family {
  view: [number, number, number, number];
  sliders: [string, number, number, number, number][]; // key, min, max, step, default
  draw: (pl: Plot, v: P, s: Surface, t: number) => void;
  readout: (v: P) => string;
  note: (v: P) => string;
  init?: (v: P) => void;
}

const sgn = (v: number, x = '') => (v < 0 ? `- ${nfmt(-v)}${x}` : `+ ${nfmt(v)}${x}`);
const lin = (m: number, b: number) => `y = ${expr([m, 'x'], [b, ''])}`.replace('y = 0', 'y = 0');

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const fn: string = p.fn ?? 'linear';
  const col = ctx.color;
  let strict = false;
  let dir: 'ge' | 'le' = 'ge';
  let story = 'bike';
  let parent = 'x2';
  let inv = 'linear';
  const pts: [number, number][] = [
    [-2, -1],
    [3, 2],
  ];
  let drag = -1;

  const F: Record<string, Family> = {
    linear: {
      view: [-10, 10, -10, 10],
      sliders: [['m', -5, 5, 0.5, p.m ?? 2], ['b', -8, 8, 0.5, p.b ?? 3]],
      draw: (pl, v) => {
        pl.fn((x) => v.m * x + v.b, col);
        pl.polygon([[0, v.b], [1, v.b], [1, v.b + v.m]], { stroke: C.gold, lw: 2, dash: [5, 4], close: false });
        pl.label(0.5, v.b, '1', { dy: v.m >= 0 ? 14 : -14, color: C.gold });
        pl.label(1, v.b + v.m / 2, `${nfmt(v.m)}`, { dx: 18, color: C.gold });
        pl.pt(0, v.b, C.gold, 7, `(0, ${nfmt(v.b)})`);
      },
      readout: (v) => `$${lin(v.m, v.b)}$`,
      note: (v) => `Start at **${nfmt(v.b)}** on the y-axis; every step right changes y by **${nfmt(v.m)}**.`,
    },
    proportional: {
      view: [-1, 10, -2, 60],
      sliders: [['k', 0.5, 12, 0.5, p.k ?? 4]],
      draw: (pl, v) => {
        pl.fn((x) => v.k * x, col, 3, { from: 0 });
        for (let x = 1; x <= 9; x++) pl.pt(x, v.k * x, x === 1 ? C.gold : C.faint, x === 1 ? 7 : 4);
        pl.label(1, v.k, `(1, ${nfmt(v.k)})`, { dx: 40, color: C.gold });
      },
      readout: (v) => `$y = ${nfmt(v.k)}x$`,
      note: (v) => `A **proportional** line passes through the origin; the point (1, k) shows the unit rate **${nfmt(v.k)}**.`,
    },
    slope: {
      view: [-8, 8, -6, 6],
      sliders: [],
      draw: (pl) => {
        const [[x1, y1], [x2, y2]] = pts;
        const m = x2 === x1 ? Infinity : (y2 - y1) / (x2 - x1);
        if (isFinite(m)) pl.fn((x) => y1 + m * (x - x1), col);
        else pl.seg(x1, -10, x1, 10, col, 3);
        pl.seg(x1, y1, x2, y1, C.cyan, 3);
        pl.seg(x2, y1, x2, y2, C.pink, 3);
        pl.label((x1 + x2) / 2, y1, `run ${x2 - x1}`, { dy: y2 > y1 ? 16 : -16, color: C.cyan });
        pl.label(x2, (y1 + y2) / 2, `rise ${y2 - y1}`, { dx: 40, color: C.pink });
        pts.forEach((q) => pl.pt(q[0], q[1], C.gold, 9));
      },
      readout: () => {
        const [[x1, y1], [x2, y2]] = pts;
        return x2 === x1 ? 'slope **undefined** (vertical)' : `$m = \\dfrac{${y2} - ${y1 < 0 ? `(${y1})` : y1}}{${x2} - ${x1 < 0 ? `(${x1})` : x1}} = ${new Frac(y2 - y1, x2 - x1).tex()}$`;
      },
      note: () => 'Drag the two gold points. **Rise over run** is the same between any two points on a line.',
    },
    system: {
      view: p.b1 > 20 ? [-5, 80, -20, 500] : [-10, 10, -10, 10],
      sliders: p.b1 > 20 ? [['m1', 1, 8, 1, p.m1 ?? 4], ['b1', 0, 200, 10, p.b1 ?? 100], ['m2', 1, 10, 1, p.m2 ?? 6], ['b2', 0, 200, 10, p.b2 ?? 0]] : [['m1', -4, 4, 0.5, p.m1 ?? 1], ['b1', -6, 6, 0.5, p.b1 ?? 2], ['m2', -4, 4, 0.5, p.m2 ?? -1], ['b2', -6, 6, 0.5, p.b2 ?? -2]],
      draw: (pl, v) => {
        pl.fn((x) => v.m1 * x + v.b1, C.cyan);
        pl.fn((x) => v.m2 * x + v.b2, C.pink);
        if (v.m1 !== v.m2) {
          const x = (v.b2 - v.b1) / (v.m1 - v.m2);
          pl.pt(x, v.m1 * x + v.b1, C.gold, 9, `(${nfmt(x, 2)}, ${nfmt(v.m1 * x + v.b1, 2)})`);
        }
      },
      readout: (v) => (v.m1 === v.m2 ? (v.b1 === v.b2 ? 'Same line: **infinitely many** solutions' : 'Parallel lines: **no solution**') : `Solution: $(${nfmt((v.b2 - v.b1) / (v.m1 - v.m2), 2)},\\ ${nfmt((v.m1 * (v.b2 - v.b1)) / (v.m1 - v.m2) + v.b1, 2)})$`),
      note: (v) => `$${lin(v.m1, v.b1)}$ and $${lin(v.m2, v.b2)}$: the crossing point satisfies **both**.`,
    },
    quadratic: {
      view: [-8, 12, -40, 90],
      sliders: [['a', -6, 6, 0.5, p.a ?? -5], ['b', -40, 40, 1, p.b ?? 40], ['c', -80, 40, 1, p.c ?? -60]],
      draw: (pl, v) => {
        pl.fn((x) => v.a * x * x + v.b * x + v.c, col);
        if (v.a) {
          const h = -v.b / (2 * v.a);
          const k = v.a * h * h + v.b * h + v.c;
          pl.seg(h, -200, h, 200, 'rgba(252,211,77,.4)', 1.5, [6, 6]);
          pl.pt(h, k, C.gold, 8, `vertex (${nfmt(h, 2)}, ${nfmt(k, 2)})`);
          const D = v.b * v.b - 4 * v.a * v.c;
          if (D >= 0) for (const r of [(-v.b - Math.sqrt(D)) / (2 * v.a), (-v.b + Math.sqrt(D)) / (2 * v.a)]) pl.pt(r, 0, C.green, 7, nfmt(r, 2), { below: true });
        }
      },
      readout: (v) => `$y = ${expr([v.a, 'x^2'], [v.b, 'x'], [v.c, ''])}$ · $D = ${nfmt(v.b * v.b - 4 * v.a * v.c)}$`,
      note: (v) => {
        const D = v.b * v.b - 4 * v.a * v.c;
        return `Discriminant ${D > 0 ? '> 0: **two** real roots' : D === 0 ? '= 0: **one** root (vertex touches)' : '< 0: **no** real roots'}.`;
      },
    },
    vertex: {
      view: [-8, 8, -8, 8],
      sliders: [['a', -3, 3, 0.25, p.a ?? -1], ['h', -5, 5, 0.5, p.h ?? 2], ['k', -6, 6, 0.5, p.k ?? 4]],
      draw: (pl, v) => {
        pl.fn((x) => x * x, 'rgba(200,210,255,.25)', 2, { glow: false });
        pl.fn((x) => v.a * (x - v.h) ** 2 + v.k, col);
        pl.seg(v.h, -20, v.h, 20, 'rgba(252,211,77,.4)', 1.5, [6, 6]);
        pl.pt(v.h, v.k, C.gold, 8, `(${nfmt(v.h)}, ${nfmt(v.k)})`);
      },
      readout: (v) => `$y = ${nfmt(v.a)}(x ${sgn(-v.h)})^2 ${sgn(v.k)}$`,
      note: (v) => `Vertex **(${nfmt(v.h)}, ${nfmt(v.k)})**; ${v.a < 0 ? 'opens **down** (a maximum)' : 'opens **up** (a minimum)'}. The faint curve is $y = x^2$.`,
    },
    exponential: {
      view: [-4, 6, -1, 20],
      sliders: [['a', 0.5, 5, 0.5, p.a ?? 1], ['b', 0.2, 3, 0.05, p.b ?? 2]],
      draw: (pl, v) => {
        pl.seg(-10, 0, 10, 0, 'rgba(244,114,182,.5)', 1.5, [6, 6]);
        pl.fn((x) => v.a * v.b ** x, col);
        for (let x = 0; x <= 4; x++) pl.pt(x, v.a * v.b ** x, C.gold, 5);
        pl.pt(0, v.a, C.gold, 7, `(0, ${nfmt(v.a)})`);
      },
      readout: (v) => `$y = ${nfmt(v.a)} \\cdot ${nfmt(v.b, 2)}^x$`,
      note: (v) => (Math.abs(v.b - 2.718) < 0.02 ? 'Base **e ≈ 2.718**: the natural growth rate.' : v.b > 1 ? `Each step right **multiplies** y by ${nfmt(v.b, 2)}: growth.` : v.b < 1 ? `Each step multiplies by ${nfmt(v.b, 2)}: **decay** toward 0.` : 'b = 1: constant.'),
    },
    log: {
      view: [-3, 10, -4, 8],
      sliders: [['b', 1.2, 10, 0.1, p.b ?? 2]],
      draw: (pl, v) => {
        pl.fn((x) => x, 'rgba(200,210,255,.3)', 1.5, { dash: [6, 6], glow: false });
        pl.fn((x) => v.b ** x, 'rgba(244,114,182,.6)', 2);
        pl.fn((x) => (x > 0 ? Math.log(x) / Math.log(v.b) : NaN), col, 3, { from: 0.001 });
        pl.pt(1, 0, C.gold, 6, '(1, 0)');
        pl.pt(v.b, 1, C.gold, 6, `(${nfmt(v.b, 1)}, 1)`);
      },
      readout: (v) => `$y = \\log_{${nfmt(v.b, 1)}} x$ (pink: $y = ${nfmt(v.b, 1)}^x$)`,
      note: () => 'The log curve is the exponential **reflected across y = x**: it answers "what exponent?"',
    },
    abs: {
      view: [-8, 8, -6, 8],
      sliders: [['a', -3, 3, 0.5, p.a ?? 1], ['h', -5, 5, 0.5, p.h ?? 2], ['k', -5, 5, 0.5, p.k ?? -1]],
      draw: (pl, v) => {
        pl.fn((x) => Math.abs(x), 'rgba(200,210,255,.25)', 2, { glow: false });
        pl.fn((x) => v.a * Math.abs(x - v.h) + v.k, col);
        pl.pt(v.h, v.k, C.gold, 8, `vertex (${nfmt(v.h)}, ${nfmt(v.k)})`);
      },
      readout: (v) => `$y = ${nfmt(v.a)}|x ${sgn(-v.h)}| ${sgn(v.k)}$`,
      note: () => 'Absolute value makes a **V**: two linear pieces meeting at the vertex.',
    },
    sqrt: {
      view: [-3, 12, -4, 6],
      sliders: [['a', -3, 3, 0.5, p.a ?? 1], ['h', -2, 5, 0.5, p.h ?? 0], ['k', -3, 3, 0.5, p.k ?? 0]],
      draw: (pl, v) => {
        pl.fn((x) => (x >= v.h ? v.a * Math.sqrt(x - v.h) + v.k : NaN), col, 3, { from: v.h });
        pl.pt(v.h, v.k, C.gold, 7, `start (${nfmt(v.h)}, ${nfmt(v.k)})`);
        s.rect(pl.X(-10), 0, pl.X(v.h) - pl.X(-10), s.h, { fill: 'rgba(251,113,133,.06)' });
      },
      readout: (v) => `$y = ${nfmt(v.a)}\\sqrt{x ${sgn(-v.h)}} ${sgn(v.k)}$ · domain $x \\ge ${nfmt(v.h)}$`,
      note: () => 'You can’t take the square root of a negative (in the reals), so the graph **starts** at x = h.',
    },
    poly: {
      view: [-5, 5, -12, 12],
      sliders: [['a', -2, 2, 0.5, 1], ['r1', -4, 4, 0.5, -2], ['r2', -4, 4, 0.5, 1], ['r3', -4, 4, 0.5, 3]],
      draw: (pl, v) => {
        pl.fn((x) => v.a * (x - v.r1) * (x - v.r2) * (x - v.r3), col);
        for (const r of [v.r1, v.r2, v.r3]) pl.pt(r, 0, C.gold, 7);
      },
      readout: (v) => `$y = ${nfmt(v.a)}(x ${sgn(-v.r1)})(x ${sgn(-v.r2)})(x ${sgn(-v.r3)})$`,
      note: (v) => `Each factor plants a zero. Drag two zeros together to make a **double root**: the graph touches and turns. ${v.a > 0 ? 'Leading coefficient > 0: falls left, rises right.' : 'Leading coefficient < 0: rises left, falls right.'}`,
    },
    rational: {
      view: [-8, 8, -8, 8],
      sliders: [['a', -4, 4, 0.5, 2], ['h', -4, 4, 0.5, 1], ['k', -4, 4, 0.5, 1]],
      draw: (pl, v) => {
        pl.seg(v.h, -20, v.h, 20, 'rgba(244,114,182,.6)', 2, [6, 6]);
        pl.seg(-20, v.k, 20, v.k, 'rgba(244,114,182,.6)', 2, [6, 6]);
        pl.fn((x) => v.a / (x - v.h) + v.k, col);
      },
      readout: (v) => `$y = \\dfrac{${nfmt(v.a)}}{x ${sgn(-v.h)}} ${sgn(v.k)}$ · asymptotes $x = ${nfmt(v.h)},\\ y = ${nfmt(v.k)}$`,
      note: () => 'Near the vertical asymptote the outputs **explode**; far away they approach the horizontal asymptote.',
    },
    sin: {
      view: [-1, 13, -5, 5],
      sliders: [['A', 0.5, 4, 0.5, p.A ?? 2], ['B', 0.5, 4, 0.5, p.B ?? 1], ['C', -3, 3, 0.25, p.C ?? 0], ['D', -2, 2, 0.5, p.D ?? 0]],
      draw: (pl, v) => {
        pl.seg(-10, v.D, 20, v.D, 'rgba(252,211,77,.4)', 1.5, [6, 6]);
        pl.fn((x) => Math.sin(x), 'rgba(200,210,255,.22)', 2, { glow: false });
        pl.fn((x) => v.A * Math.sin(v.B * (x - v.C)) + v.D, col);
      },
      readout: (v) => `$y = ${nfmt(v.A)}\\sin(${nfmt(v.B)}(x ${sgn(-v.C)})) ${sgn(v.D)}$ · period $\\tfrac{2\\pi}{${nfmt(v.B)}} \\approx ${nfmt((2 * Math.PI) / v.B, 2)}$`,
      note: (v) => `Amplitude **${nfmt(v.A)}**, midline **y = ${nfmt(v.D)}**, phase shift **${nfmt(v.C)}**.`,
    },
    piecewise: {
      view: [-6, 6, -6, 8],
      sliders: [['c', -3, 3, 0.5, 1]],
      draw: (pl, v) => {
        pl.fn((x) => 2 * x + 1, col, 3, { from: -10, to: v.c });
        pl.fn((x) => 5 - x, C.pink, 3, { from: v.c, to: 10 });
        s.circle(pl.X(v.c), pl.Y(2 * v.c + 1), 7, { fill: '#0a0f2b', stroke: col, lw: 3 });
        s.circle(pl.X(v.c), pl.Y(5 - v.c), 7, { fill: C.pink });
      },
      readout: (v) => `$f(x) = \\begin{cases} 2x + 1 & x < ${nfmt(v.c)} \\\\ 5 - x & x \\ge ${nfmt(v.c)} \\end{cases}$`,
      note: (v) => (Math.abs(2 * v.c + 1 - (5 - v.c)) < 1e-9 ? 'At c = 4/3 the pieces **meet**: the function is continuous.' : 'Open dot: excluded endpoint. Filled dot: included. Slide the breakpoint.'),
    },
    inequality: {
      view: [-8, 8, -8, 8],
      sliders: [['m', -4, 4, 0.5, p.m ?? -1], ['b', -6, 6, 0.5, p.b ?? 2]],
      draw: (pl, v) => {
        const pts2: [number, number][] = [];
        const top = dir === 'ge' ? 50 : -50;
        for (let x = -20; x <= 20; x += 1) pts2.push([x, v.m * x + v.b]);
        pl.polygon([...pts2, [20, top], [-20, top]], { fill: 'rgba(167,139,250,.25)' });
        pl.fn((x) => v.m * x + v.b, col, 3, { dash: strict ? [8, 6] : [] });
        const [tx, ty] = pts[0];
        const ok = dir === 'ge' ? (strict ? ty > v.m * tx + v.b : ty >= v.m * tx + v.b) : strict ? ty < v.m * tx + v.b : ty <= v.m * tx + v.b;
        pl.pt(tx, ty, ok ? C.green : C.red, 9, `(${tx}, ${ty}) ${ok ? '✓' : '✗'}`);
      },
      readout: (v) => `$y ${dir === 'ge' ? (strict ? '>' : '\\ge') : strict ? '<' : '\\le'} ${expr([v.m, 'x'], [v.b, ''])}$`,
      note: () => 'Drag the test point: shaded points are solutions. A **dashed** boundary is not included.',
    },
    transform: {
      view: [-8, 8, -6, 8],
      sliders: [['a', -3, 3, 0.25, 1], ['b', 0.25, 3, 0.25, 1], ['h', -4, 4, 0.5, 0], ['k', -4, 4, 0.5, 0]],
      draw: (pl, v) => {
        const f = parentFn(parent);
        pl.fn(f, 'rgba(200,210,255,.3)', 2, { glow: false });
        pl.fn((x) => v.a * f(v.b * (x - v.h)) + v.k, col);
      },
      readout: (v) => `$g(x) = ${nfmt(v.a)}\\,f(${nfmt(v.b)}(x ${sgn(-v.h)})) ${sgn(v.k)}$`,
      note: (v) => `Outside changes (a, k) act **vertically**; inside changes (b, h) act **horizontally**, and in the opposite direction you might expect.`,
    },
    inverse: {
      view: [-6, 8, -6, 8],
      sliders: [],
      draw: (pl) => {
        const [f, g] = invPair(inv);
        pl.fn((x) => x, 'rgba(200,210,255,.35)', 1.5, { dash: [6, 6], glow: false });
        pl.fn(f, col);
        pl.fn(g, C.pink);
        for (const x of [-1, 0, 1, 2]) {
          const y = f(x);
          if (Math.abs(y) < 8) {
            pl.pt(x, y, col, 5);
            pl.pt(y, x, C.pink, 5);
            pl.seg(x, y, y, x, 'rgba(255,255,255,.2)', 1, [3, 3]);
          }
        }
      },
      readout: () => ({ linear: '$f(x) = 2x + 3,\\ f^{-1}(x) = \\tfrac{x - 3}{2}$', cube: '$f(x) = x^3,\\ f^{-1}(x) = \\sqrt[3]{x}$', exp: '$f(x) = 2^x,\\ f^{-1}(x) = \\log_2 x$' })[inv as 'linear'],
      note: () => 'An inverse **swaps inputs and outputs**: every point (a, b) becomes (b, a), a reflection across y = x.',
    },
    qualitative: {
      view: [0, 10, 0, 10],
      sliders: [],
      draw: (pl, v, sf, t) => {
        const f = storyFn(story);
        const T = (t * 1.2) % 11;
        pl.fn(f, col, 3, { from: 0, to: Math.min(10, T) });
        if (T <= 10) pl.pt(T, f(T), C.gold, 8);
      },
      readout: () => ({ bike: 'Ride out → snack stop → race home', bath: 'Fill the tub → bath time → drain', ball: 'Throw a ball up → it falls back', temp: 'Temperature over a day' })[story as 'bike'],
      note: () => ({ bike: 'Up = moving away, **flat = stopped**, steep down = fast return.', bath: 'Rising, constant, then falling water level.', ball: 'Height rises, peaks (maximum), then falls: a **nonlinear** curve.', temp: 'Cool morning, warm afternoon peak, cooler evening.' })[story as 'bike'],
    },
    compare: {
      view: [0, 12, 0, 1200],
      sliders: [['X', 6, 16, 1, 12]],
      draw: (pl, v) => {
        pl.setView({ x0: 0, x1: v.X, y0: 0, y1: Math.max(1300, 2 ** v.X * 1.1) });
        pl.fit();
        pl.fn((x) => 100 * x, C.cyan, 3, { from: 0 });
        pl.fn((x) => 2 ** x, C.pink, 3, { from: 0 });
        const cross = 9.96;
        if (v.X > cross) pl.pt(cross, 100 * cross, C.gold, 8, 'crossover ≈ 10');
      },
      readout: () => '$\\color{#22d3ee}{y = 100x}$ vs $\\color{#f472b6}{y = 2^x}$',
      note: (v) => (v.X < 10 ? 'Linear is winning… for now. Zoom out!' : '**Exponential growth eventually beats any linear function.**'),
    },
  };
  function parentFn(k: string): (x: number) => number {
    return ({ x2: (x: number) => x * x, abs: Math.abs, sqrt: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN), x3: (x: number) => x ** 3, sin: Math.sin } as Record<string, (x: number) => number>)[k];
  }
  function invPair(k: string): [(x: number) => number, (x: number) => number] {
    if (k === 'cube') return [(x) => x ** 3, (x) => Math.cbrt(x)];
    if (k === 'exp') return [(x) => 2 ** x, (x) => (x > 0 ? Math.log2(x) : NaN)];
    return [(x) => 2 * x + 3, (x) => (x - 3) / 2];
  }
  function storyFn(k: string): (x: number) => number {
    if (k === 'bike') return (x) => (x < 4 ? 2 * x : x < 6 ? 8 : Math.max(0, 8 - 4 * (x - 6)));
    if (k === 'bath') return (x) => (x < 3 ? 2.6 * x : x < 7 ? 7.8 : Math.max(0, 7.8 - 3 * (x - 7)));
    if (k === 'ball') return (x) => Math.max(0, 9 - 0.36 * (x - 5) ** 2);
    return (x) => 5 + 3.5 * Math.sin(((x - 3) / 10) * Math.PI * 1.4);
  }

  const fam = F[fn] ?? F.linear;
  const v: P = {};
  for (const [k, , , , d] of fam.sliders) v[k] = d;
  for (const [k, min, max, step, d] of fam.sliders) {
    const label = k.replace(/(\d)/, '_$1');
    ui.slider(controls, { label: `$${label}$`, min, max, step, value: d, fmt: (x) => nfmt(x, 2), onInput: (x) => (v[k] = x) });
  }
  if (fn === 'inequality') {
    ui.seg(controls, [{ label: 'above (≥ >)', value: 'ge' }, { label: 'below (≤ <)', value: 'le' }], dir, (x) => (dir = x as any));
    ui.button(controls, 'strict ⇄ inclusive', () => (strict = !strict));
    pts[0] = [2, 4];
  }
  if (fn === 'transform') ui.seg(controls, [{ label: 'x²', value: 'x2' }, { label: '|x|', value: 'abs' }, { label: '√x', value: 'sqrt' }, { label: 'x³', value: 'x3' }, { label: 'sin x', value: 'sin' }], parent, (x) => (parent = x));
  if (fn === 'inverse') ui.seg(controls, [{ label: 'linear', value: 'linear' }, { label: 'cube', value: 'cube' }, { label: 'exponential', value: 'exp' }], inv, (x) => (inv = x));
  if (fn === 'qualitative') ui.seg(controls, [{ label: '🚲 bike ride', value: 'bike' }, { label: '🛁 bathtub', value: 'bath' }, { label: '⚾ ball', value: 'ball' }, { label: '🌡️ day', value: 'temp' }], story, (x) => ((story = x), sfx.click()));

  const pl = new Plot(s, { x0: fam.view[0], x1: fam.view[1], y0: fam.view[2], y1: fam.view[3] }, { equal: false, pad: 26 });
  if (fn === 'slope' || fn === 'inequality') {
    s.pointer({
      down: (x, y) => (drag = pts.findIndex((q) => pl.near(x, y, q[0], q[1], 22))),
      move: (x, y) => {
        if (drag >= 0 && s.dragging) {
          const nx = Math.round(pl.ix(x));
          const ny = Math.round(pl.iy(y));
          if (nx !== pts[drag][0] || ny !== pts[drag][1]) sfx.tick();
          pts[drag] = [nx, ny];
        }
      },
      up: () => (drag = -1),
    });
    keys(
      s,
      pts.map((_, i) =>
        plotKey(pl, {
          name: `Point ${'AB'[i] ?? i + 1}`,
          get: () => pts[i],
          set: ([x, y]) => {
            const nx = Math.max(Math.ceil(pl.x0), Math.min(Math.floor(pl.x1), Math.round(x)));
            const ny = Math.max(Math.ceil(pl.y0), Math.min(Math.floor(pl.y1), Math.round(y)));
            if (nx !== pts[i][0] || ny !== pts[i][1]) sfx.tick();
            pts[i] = [nx, ny];
          },
          step: 1,
          big: 3,
        }),
      ),
    );
  }
  s.draw = (t) => {
    if (fn !== 'compare') pl.fit();
    const xs = pl.x1 - pl.x0;
    const ys = pl.y1 - pl.y0;
    const step = (r: number) => (r > 400 ? 100 : r > 150 ? 50 : r > 60 ? 10 : r > 24 ? 5 : r > 12 ? 2 : 1);
    pl.grid(step(xs), 'rgba(150,170,255,.07)', step(ys));
    pl.axes({ step: step(xs), yStep: step(ys) });
    fam.draw(pl, v, s, t);
    readout.set(fam.readout(v));
    note.set(fam.note(v));
  };
  return () => s.destroy();
};

export default widget;
