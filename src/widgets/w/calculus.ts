/** Calculus lab: limits (zoom into a hole), secant → tangent, f and f′ together, Riemann sums, the FTC accumulator, optimization, slope fields. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, type Widget, keys } from '../kit';
import { sfx } from '../../core/audio';

const FNS: Record<string, { f: (x: number) => number; d: (x: number) => number; tex: string; dtex: string; view: [number, number, number, number] }> = {
  sq: { f: (x) => x * x, d: (x) => 2 * x, tex: 'x^2', dtex: '2x', view: [-3, 3, -2, 7] },
  cubic: { f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, tex: 'x^3 - 3x', dtex: '3x^2 - 3', view: [-3, 3, -5, 5] },
  sin: { f: Math.sin, d: Math.cos, tex: '\\sin x', dtex: '\\cos x', view: [-1, 7, -2, 2] },
  exp: { f: Math.exp, d: Math.exp, tex: 'e^x', dtex: 'e^x', view: [-3, 2.5, -1, 8] },
};

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'secant';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let key = 'sq';
  const pickFn = (keys: string[]) => ui.seg(controls, keys.map((k) => ({ label: `$${FNS[k].tex}$`, value: k })), key, (v) => ((key = v), sfx.click()));

  if (mode === 'limit') {
    let zoom = 1;
    ui.slider(controls, { label: 'Zoom', min: 0, max: 40, value: 0, fmt: (v) => `×${nfmt(1.2 ** v, 0)}`, onInput: (v) => (zoom = 1.2 ** v) });
    const pl = new Plot(s, { x0: -1, x1: 3, y0: 0, y1: 4 }, { pad: 24 });
    s.draw = () => {
      const w = 2 / zoom;
      pl.setView({ x0: 1 - w, x1: 1 + w, y0: 2 - w, y1: 2 + w });
      pl.fit();
      const st = w / 4;
      pl.grid(st);
      pl.axes({ step: st, fmt: (v) => nfmt(v, 4) });
      const f = (x: number) => (Math.abs(x - 1) < 1e-12 ? NaN : (x * x - 1) / (x - 1));
      pl.fn(f, ctx.color);
      s.circle(pl.X(1), pl.Y(2), 8, { fill: '#0a0f2b', stroke: ctx.color, lw: 3 });
      const h = w * 0.6;
      pl.pt(1 - h, f(1 - h), C.cyan, 6, `f(${nfmt(1 - h, 5)}) = ${nfmt(f(1 - h), 5)}`, { below: true });
      pl.pt(1 + h, f(1 + h), C.pink, 6, `f(${nfmt(1 + h, 5)}) = ${nfmt(f(1 + h), 5)}`);
      readout.set(`$\\displaystyle\\lim_{x \\to 1} \\frac{x^2 - 1}{x - 1} = 2$ · $f(1)$ is undefined`);
      note.set('Zoom in: no matter how close you get, the values from **both sides** close in on **2**, even though there’s a hole at x = 1.');
    };
    return () => s.destroy();
  }

  if (mode === 'secant' || mode === 'derivative') {
    let a = 1;
    let h = 1.5;
    pickFn(['sq', 'cubic', 'sin', 'exp']);
    const as = ui.slider(controls, { label: '$a$', min: -2.5, max: 2.5, step: 0.05, value: a, fmt: (v) => nfmt(v, 2), onInput: (v) => (a = v) });
    if (mode === 'secant') ui.slider(controls, { label: '$h$', min: 0.01, max: 2, step: 0.01, value: h, fmt: (v) => nfmt(v, 2), onInput: (v) => (h = v) });
    const pl = new Plot(s, { x0: -3, x1: 3, y0: -2, y1: 7 }, { pad: 24 });
    let trace: [number, number][] = [];
    let lastKey = key;
    const setA = (v: number) => {
      a = Math.max(FNS[key].view[0], Math.min(FNS[key].view[1], Math.round(v * 100) / 100));
      as.set(Math.max(-2.5, Math.min(2.5, a)));
    };
    s.pointer({ move: (x) => s.dragging && setA(pl.ix(x)) });
    keys(s, [
      {
        kind: 'value',
        name: 'Point a',
        min: -3,
        max: 3,
        value: () => a,
        text: () => `a = ${nfmt(a, 2)}, slope ${nfmt(FNS[key].d(a), 3)}`,
        step: (d, big) => setA(a + d * (big ? 0.5 : 0.05)),
        at: () => [pl.X(a), pl.Y(FNS[key].f(a))],
      },
    ]);
    s.draw = () => {
      const F = FNS[key];
      if (key !== lastKey) ((trace = []), (lastKey = key), (a = (F.view[0] + F.view[1]) / 2));
      pl.setView({ x0: F.view[0], x1: F.view[1], y0: F.view[2], y1: F.view[3] });
      pl.fit();
      pl.grid(1);
      pl.axes({ step: 1 });
      pl.fn(F.f, ctx.color);
      const fa = F.f(a);
      if (mode === 'secant') {
        const m = (F.f(a + h) - fa) / h;
        pl.fn((x) => fa + m * (x - a), C.pink, 2);
        pl.fn((x) => fa + F.d(a) * (x - a), 'rgba(252,211,77,.5)', 2, { dash: [6, 5] });
        pl.pt(a + h, F.f(a + h), C.pink, 7, 'a + h');
        pl.pt(a, fa, C.gold, 8, 'a');
        readout.set(`secant slope $\\dfrac{f(a + h) - f(a)}{h} = ${nfmt(m, 4)}$ → tangent $f'(${nfmt(a, 2)}) = ${nfmt(F.d(a), 4)}$`);
        note.set('Shrink **h**: the pink secant pivots toward the dashed gold tangent. The derivative is the **limit** of secant slopes.');
      } else {
        pl.fn(F.d, 'rgba(244,114,182,.35)', 2, { dash: [5, 5], glow: false });
        if (!trace.some(([x]) => Math.abs(x - a) < 0.02)) trace.push([a, F.d(a)]);
        trace.sort((u, v) => u[0] - v[0]);
        trace.forEach(([x, y]) => pl.pt(x, y, C.pink, 3));
        pl.fn((x) => fa + F.d(a) * (x - a), C.gold, 2.5, { from: a - 1.2, to: a + 1.2 });
        pl.pt(a, fa, C.gold, 8);
        pl.pt(a, F.d(a), C.pink, 7, `slope ${nfmt(F.d(a), 2)}`);
        readout.set(`$f(x) = ${F.tex}$ · $f'(x) = ${F.dtex}$ · $f'(${nfmt(a, 2)}) = ${nfmt(F.d(a), 3)}$`);
        note.set('Drag along the curve: the **tangent slope** at each point is plotted in pink, tracing out the derivative $f\'$.');
      }
    };
    return () => s.destroy();
  }

  if (mode === 'riemann') {
    let n = 6;
    let rule = 'left';
    pickFn(['sq', 'sin', 'exp']);
    ui.slider(controls, { label: '$n$', min: 1, max: 80, value: n, onInput: (v) => ((n = v), sfx.tick()) });
    ui.seg(controls, [{ label: 'left', value: 'left' }, { label: 'mid', value: 'mid' }, { label: 'right', value: 'right' }], rule, (v) => (rule = v));
    const pl = new Plot(s, { x0: -0.3, x1: 2.4, y0: -0.5, y1: 4.5 }, { pad: 24 });
    s.draw = () => {
      const F = FNS[key];
      const [A, B] = key === 'sin' ? [0, Math.PI] : key === 'exp' ? [0, 2] : [0, 2];
      pl.setView({ x0: A - 0.3, x1: B + 0.4, y0: -0.4, y1: Math.max(F.f(B), 1.2) * 1.15 });
      pl.fit();
      pl.grid(key === 'exp' ? 1 : 0.5);
      pl.axes({ step: 0.5 });
      const dx = (B - A) / n;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const x = A + i * dx;
        const xs = rule === 'left' ? x : rule === 'right' ? x + dx : x + dx / 2;
        const y = F.f(xs);
        sum += y * dx;
        pl.polygon([[x, 0], [x + dx, 0], [x + dx, y], [x, y]], { fill: 'rgba(252,211,77,.35)', stroke: n < 40 ? C.gold : undefined, lw: 1 });
      }
      pl.fn(F.f, ctx.color, 3);
      const exact = key === 'sq' ? 8 / 3 : key === 'sin' ? 2 : Math.exp(2) - 1;
      readout.set(`$\\sum f(x_i)\\Delta x = ${nfmt(sum, 5)}$ · exact $\\int = ${nfmt(exact, 5)}$ · error $${nfmt(Math.abs(sum - exact), 5)}$`);
      note.set('More, thinner rectangles → the sum approaches the **exact area**. That limit is the **definite integral**.');
    };
    return () => s.destroy();
  }

  if (mode === 'ftc') {
    let x = 1;
    const f = (t: number) => 1 + Math.sin(1.5 * t) * 0.8 + 0.2 * t;
    const A = (t: number) => {
      let s2 = 0;
      const N = 300;
      for (let i = 0; i < N; i++) s2 += f(((i + 0.5) * t) / N) * (t / N);
      return s2;
    };
    ui.slider(controls, { label: '$x$', min: 0, max: 5, step: 0.02, value: x, fmt: (v) => nfmt(v, 2), onInput: (v) => (x = v) });
    const pl = new Plot(s, { x0: -0.3, x1: 5.3, y0: -0.5, y1: 9 }, { pad: 24 });
    s.draw = () => {
      pl.fit();
      pl.grid(1);
      pl.axes({ step: 1 });
      pl.fillUnder(f, 0, x, 'rgba(34,211,238,.3)');
      pl.fn(f, C.cyan, 3);
      pl.fn(A, C.pink, 3, { from: 0, to: x });
      pl.fn(A, 'rgba(244,114,182,.25)', 2, { from: x, glow: false });
      const Ax = A(x);
      pl.fn((t) => Ax + f(x) * (t - x), C.gold, 2, { from: x - 0.8, to: x + 0.8 });
      pl.pt(x, f(x), C.cyan, 7, `f(x) = ${nfmt(f(x), 2)}`);
      pl.pt(x, Ax, C.pink, 7, `A(x) = ${nfmt(Ax, 2)}`);
      readout.set(`$A(x) = \\int_0^x f(t)\\,dt$ · slope of $A$ at $x$ $= ${nfmt(f(x), 3)} = f(x)$`);
      note.set('Blue area accumulates into the pink curve A. Its **slope** (gold) always equals the **height** of f: that is the Fundamental Theorem.');
    };
    return () => s.destroy();
  }

  if (mode === 'optimize') {
    let x = 2;
    const L = 20;
    const V = (c: number) => c * (L - 2 * c) ** 2;
    ui.slider(controls, { label: 'Cut', min: 0.2, max: 9.8, step: 0.1, value: x, fmt: (v) => nfmt(v, 1) + ' cm', onInput: (v) => (x = v) });
    const pl = new Plot(s, { x0: -0.5, x1: 10.5, y0: -60, y1: 650 }, { pad: 24 });
    s.draw = () => {
      // sheet on the left
      const S = Math.min(s.w * 0.36, s.h - 120);
      const sx = 26;
      const sy = (s.h - S) / 2 + 26;
      const k = S / L;
      s.rect(sx, sy, S, S, { fill: 'rgba(96,165,250,.25)', stroke: C.blue, lw: 2 });
      for (const [cx, cy] of [[0, 0], [L - x, 0], [0, L - x], [L - x, L - x]]) s.rect(sx + cx * k, sy + cy * k, x * k, x * k, { fill: 'rgba(251,113,133,.6)', stroke: C.red, lw: 1.5 });
      s.rect(sx + x * k, sy + x * k, (L - 2 * x) * k, (L - 2 * x) * k, { stroke: C.gold, lw: 2 });
      s.text(`${L} × ${L} cm sheet`, sx + S / 2, sy - 12, { size: 12, color: C.dim });
      // graph on the right
      const pane = { x0: sx + S + 40 };
      pl.pad = 24;
      s.g.save();
      s.g.translate(pane.x0, 0);
      const surfW = s.w;
      (s as any).w = s.w - pane.x0;
      pl.fit();
      pl.grid(1, 'rgba(150,170,255,.06)', 100);
      pl.axes({ step: 1, yStep: 100, xLabel: 'cut x', yLabel: 'V' });
      pl.fn(V, ctx.color, 3, { from: 0, to: 10 });
      pl.pt(x, V(x), C.gold, 8, `V = ${nfmt(V(x), 0)}`);
      pl.pt(10 / 3, V(10 / 3), C.green, 6, 'max');
      (s as any).w = surfW;
      s.g.restore();
      readout.set(`$V(x) = x(20 - 2x)^2$ · $V'(x) = 0$ at $x = \\tfrac{10}{3} \\approx 3.33$ → $V_{\\max} \\approx ${nfmt(V(10 / 3), 0)}$ cm³`);
      note.set('Cut squares from the corners and fold up the sides. At the best cut, the volume graph is **flat**: the derivative is zero.');
    };
    return () => s.destroy();
  }

  // slope field for dy/dx = g(x, y)
  let eq = 'ky';
  let k = 0.5;
  const curves: [number, number][][] = [];
  ui.seg(controls, [{ label: "y' = ky", value: 'ky' }, { label: "y' = x − y", value: 'xy' }, { label: "y' = −x/y", value: 'circ' }], eq, (v) => ((eq = v), (curves.length = 0)));
  ui.slider(controls, { label: '$k$', min: -1, max: 1, step: 0.1, value: k, onInput: (v) => ((k = v), (curves.length = 0)) });
  ui.button(controls, '🧹', () => (curves.length = 0)).setAttribute('aria-label', 'Clear the curves');
  const g = (x: number, y: number) => (eq === 'ky' ? k * y : eq === 'xy' ? x - y : -x / (Math.abs(y) < 1e-3 ? 1e-3 : y));
  const pl = new Plot(s, { x0: -5, x1: 5, y0: -4, y1: 4 }, { equal: true, pad: 18 });
  const solve = (x0: number, y0: number) => {
    const out: [number, number][] = [];
    for (const dir of [-1, 1]) {
      let x = x0;
      let y = y0;
      const seg: [number, number][] = [];
      for (let i = 0; i < 600; i++) {
        const h = 0.02 * dir;
        const k1 = g(x, y);
        const k2 = g(x + h / 2, y + (h / 2) * k1);
        y += h * k2;
        x += h;
        if (Math.abs(y) > 8 || !isFinite(y)) break;
        seg.push([x, y]);
      }
      if (dir < 0) out.push(...seg.reverse());
      else out.push([x0, y0], ...seg);
    }
    return out;
  };
  const drop = (x: number, y: number) => {
    curves.push(solve(x, y));
    if (curves.length > 6) curves.shift();
    sfx.pop();
  };
  s.pointer({ down: (x, y) => drop(pl.ix(x), pl.iy(y)) });
  // Keyboard: move a cursor over the field and drop a starting value with Space.
  const cur: [number, number] = [0, 1];
  keys(
    s,
    [
      {
        kind: 'point',
        name: 'Starting point',
        text: () => `(${nfmt(cur[0], 1)}, ${nfmt(cur[1], 1)}): Space drops a solution here`,
        nudge: (dx, dy, big) => {
          const k = big ? 1 : 0.5;
          cur[0] = Math.max(-4.5, Math.min(4.5, cur[0] + dx * k));
          cur[1] = Math.max(-3.5, Math.min(3.5, cur[1] + dy * k));
        },
        press: () => drop(cur[0], cur[1]),
        at: () => [pl.X(cur[0]), pl.Y(cur[1])],
      },
    ],
    { hint: 'Arrow keys move the starting point; Space drops a solution curve there.' },
  );
  s.draw = () => {
    pl.fit();
    pl.axes({ step: 1 });
    for (let x = -4.5; x <= 4.5; x += 0.5)
      for (let y = -3.5; y <= 3.5; y += 0.5) {
        const m = g(x, y);
        const len = 0.18 / Math.sqrt(1 + m * m);
        pl.seg(x - len, y - m * len, x + len, y + m * len, 'rgba(200,210,255,.45)', 1.5);
      }
    curves.forEach((c, i) => pl.polygon(c, { stroke: [C.gold, C.pink, C.cyan, C.green, C.violet, C.orange][i % 6], lw: 3, close: false }));
    readout.set(eq === 'ky' ? `$\\dfrac{dy}{dx} = ${k}y \\Rightarrow y = Ce^{${k}x}$` : eq === 'xy' ? "$y' = x - y$" : "$y' = -\\dfrac{x}{y}$ → circles $x^2 + y^2 = r^2$");
    note.set('Each dash shows the slope the equation demands at that point. **Click** to drop a starting value and watch its solution flow.');
  };
  return () => s.destroy();
};

export default widget;
