/** Vector lab: head-to-tail addition, components, 2×2 matrices warping the plane, projectile motion. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, type Widget, keys, plotKey } from '../kit';
import { sfx } from '../../core/audio';

type V = [number, number];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'add';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'projectile') {
    let v0 = 20;
    let ang = 35;
    let t = 0;
    let flying = false;
    const trails: V[][] = [];
    let cur: V[] = [];
    ui.slider(controls, { label: 'Speed', min: 5, max: 30, value: v0, fmt: (x) => x + ' m/s', onInput: (x) => (v0 = x) });
    ui.slider(controls, { label: 'Angle', min: 5, max: 85, value: ang, fmt: (x) => x + '°', onInput: (x) => (ang = x) });
    ui.button(controls, '🚀 Launch', () => {
      t = 0;
      flying = true;
      if (cur.length) trails.push(cur);
      if (trails.length > 3) trails.shift();
      cur = [];
      sfx.whoosh();
    }, 'primary');
    const pl = new Plot(s, { x0: -2, x1: 95, y0: -3, y1: 48 }, { equal: true, pad: 22 });
    s.draw = (tt, dt) => {
      pl.fit();
      pl.grid(10);
      pl.axes({ step: 10, xLabel: 'x (m)', yLabel: 'y (m)' });
      const a = (ang * Math.PI) / 180;
      const vx = v0 * Math.cos(a);
      const vy = v0 * Math.sin(a);
      const T = (2 * vy) / 9.8;
      if (flying) {
        t = Math.min(T, t + dt * 1.2);
        cur.push([vx * t, vy * t - 4.9 * t * t]);
        if (t >= T) {
          flying = false;
          sfx.pop();
        }
      }
      trails.forEach((tr) => pl.polygon(tr, { stroke: 'rgba(200,210,255,.25)', lw: 2, close: false }));
      if (cur.length > 1) pl.polygon(cur, { stroke: ctx.color, lw: 3, close: false });
      const x = vx * t;
      const y = Math.max(0, vy * t - 4.9 * t * t);
      pl.vec(x, y, x + vx * 0.25, y, C.cyan, 2.5);
      pl.vec(x, y, x, y + (vy - 9.8 * t) * 0.25, C.pink, 2.5);
      s.glyph('⚽', pl.X(x), pl.Y(y), 24);
      readout.set(`$x(t) = ${nfmt(vx, 1)}t,\\ y(t) = ${nfmt(vy, 1)}t - 4.9t^2$ · range $${nfmt(vx * T, 1)}$ m, max height $${nfmt((vy * vy) / 19.6, 1)}$ m`);
      note.set('Horizontal velocity (blue) **never changes**; vertical velocity (pink) shrinks, flips and grows. Try 45° for the longest range.');
    };
    return () => s.destroy();
  }

  if (mode === 'matrix') {
    const M = { a: 1, b: 1, c: 0, d: 1 };
    const sl: Record<string, ReturnType<typeof ui.slider>> = {};
    for (const k of ['a', 'b', 'c', 'd'] as const) sl[k] = ui.slider(controls, { label: `$${k}$`, min: -2, max: 2, step: 0.25, value: M[k], onInput: (x) => (M[k] = x) });
    const preset = (a: number, b: number, c: number, d: number) => {
      Object.assign(M, { a, b, c, d });
      for (const k of ['a', 'b', 'c', 'd'] as const) sl[k].set(M[k]);
      sfx.whoosh();
    };
    ui.button(controls, 'rotate 90°', () => preset(0, -1, 1, 0));
    ui.button(controls, 'shear', () => preset(1, 1, 0, 1));
    ui.button(controls, 'reflect', () => preset(1, 0, 0, -1));
    ui.button(controls, 'identity', () => preset(1, 0, 0, 1));
    const pl = new Plot(s, { x0: -5, x1: 5, y0: -4, y1: 4 }, { equal: true, pad: 16 });
    s.draw = () => {
      pl.fit();
      pl.grid(1, 'rgba(150,170,255,.06)');
      const T = (x: number, y: number): V => [M.a * x + M.b * y, M.c * x + M.d * y];
      for (let k = -6; k <= 6; k++) {
        const [x1, y1] = T(k, -6);
        const [x2, y2] = T(k, 6);
        pl.seg(x1, y1, x2, y2, 'rgba(34,211,238,.3)', 1.2);
        const [x3, y3] = T(-6, k);
        const [x4, y4] = T(6, k);
        pl.seg(x3, y3, x4, y4, 'rgba(244,114,182,.3)', 1.2);
      }
      pl.polygon([T(0, 0), T(1, 0), T(1, 1), T(0, 1)], { fill: 'rgba(252,211,77,.35)', stroke: C.gold, lw: 2 });
      pl.vec(0, 0, ...T(1, 0), C.cyan, 3.5);
      pl.vec(0, 0, ...T(0, 1), C.pink, 3.5);
      const det = M.a * M.d - M.b * M.c;
      readout.set(`$\\begin{bmatrix} ${M.a} & ${M.b} \\\\ ${M.c} & ${M.d} \\end{bmatrix}$ · $\\det = ${nfmt(det, 3)}$`);
      note.set(`Columns show where $\\hat\\imath$ (blue) and $\\hat\\jmath$ (pink) land. The unit square’s area scales by the determinant${det < 0 ? ' (negative: the plane is **flipped**)' : det === 0 ? ' (zero: the plane **collapses** to a line)' : ''}.`);
    };
    return () => s.destroy();
  }

  const pl = new Plot(s, { x0: -6, x1: 8, y0: -5, y1: 7 }, { equal: true, pad: 18 });
  const vs: V[] = mode === 'components' ? [[4, 3]] : [[4, 1], [1, 3]];
  let drag = -1;
  s.pointer({
    down: (x, y) => (drag = vs.findIndex((v) => pl.near(x, y, v[0], v[1], 22))),
    move: (x, y) => {
      if (drag >= 0 && s.dragging) vs[drag] = [Math.round(pl.ix(x) * 2) / 2, Math.round(pl.iy(y) * 2) / 2];
    },
    up: () => (drag = -1),
  });
  keys(
    s,
    vs.map((_, i) =>
      plotKey(pl, {
        name: vs.length > 1 ? `Tip of vector ${'uv'[i]}` : 'Tip of the vector',
        get: () => vs[i] as [number, number],
        set: ([x, y]) => (vs[i] = [Math.max(-6, Math.min(8, x)), Math.max(-5, Math.min(7, y))]),
        step: 0.5,
        big: 2,
        text: () => `⟨${vs[i][0]}, ${vs[i][1]}⟩, length ${Math.round(Math.hypot(vs[i][0], vs[i][1]) * 100) / 100}`,
      }),
    ),
  );
  s.draw = () => {
    pl.fit();
    pl.grid(1);
    pl.axes({ step: 1 });
    if (mode === 'components') {
      const [x, y] = vs[0];
      pl.seg(0, 0, x, 0, C.cyan, 3, [6, 4]);
      pl.seg(x, 0, x, y, C.pink, 3, [6, 4]);
      pl.vec(0, 0, x, y, C.gold, 4);
      pl.pt(x, y, C.gold, 9);
      const r = Math.hypot(x, y);
      const th = (Math.atan2(y, x) * 180) / Math.PI;
      readout.set(`$\\vec v = \\langle ${x}, ${y} \\rangle$ · $|\\vec v| = ${nfmt(r, 3)}$ · $\\theta = ${nfmt(th, 1)}°$`);
      note.set(`Components: $x = r\\cos\\theta = ${nfmt(r * Math.cos((th * Math.PI) / 180), 2)}$, $y = r\\sin\\theta = ${nfmt(r * Math.sin((th * Math.PI) / 180), 2)}$. Drag the arrow.`);
      return;
    }
    const [u, v] = vs;
    const sum: V = [u[0] + v[0], u[1] + v[1]];
    pl.polygon([[0, 0], u, sum, v], { fill: 'rgba(252,211,77,.08)' });
    pl.vec(0, 0, u[0], u[1], C.cyan, 3.5);
    pl.vec(u[0], u[1], sum[0], sum[1], 'rgba(244,114,182,.6)', 2.5);
    pl.vec(0, 0, v[0], v[1], C.pink, 3.5);
    pl.vec(0, 0, sum[0], sum[1], C.gold, 4);
    pl.pt(u[0], u[1], C.cyan, 8, 'u');
    pl.pt(v[0], v[1], C.pink, 8, 'v');
    pl.label(sum[0], sum[1], 'u + v', { dx: 22, dy: -10, color: C.gold });
    readout.set(`$\\langle ${u[0]}, ${u[1]} \\rangle + \\langle ${v[0]}, ${v[1]} \\rangle = \\langle ${sum[0]}, ${sum[1]} \\rangle$ · $|u + v| = ${nfmt(Math.hypot(...sum), 2)}$`);
    note.set('**Head to tail**: slide v to start at the tip of u. The resultant goes from the first tail to the last head.');
  };
  return () => s.destroy();
};

export default widget;
