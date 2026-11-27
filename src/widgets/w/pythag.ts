/** Pythagoras lab: squares on the sides (drag the triangle) and the rearrangement proof. */
import { Surface, Plot, frame, ui, C, DFONT, approach, nfmt, ease, keys, handleR, snapTo, type Widget } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'squares';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let a: number = p.a ?? 3;
  let b: number = p.b ?? 4;

  if (mode === 'proof') {
    let k = 0;
    let target = 0;
    ui.slider(controls, { label: '$a$', aria: 'Side a', min: 1, max: 6, value: a, onInput: (v) => (a = v) });
    ui.slider(controls, { label: '$b$', aria: 'Side b', min: 1, max: 6, value: b, onInput: (v) => (b = v) });
    ui.button(controls, '🔀 Rearrange', () => ((target = target ? 0 : 1), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      k = approach(k, target, dt, 2);
      const n = a + b;
      const S = Math.min(s.w - 60, s.h - 100) / n;
      const x0 = s.w / 2 - (n * S) / 2;
      const y0 = s.h / 2 - (n * S) / 2 + 22;
      const P = (x: number, y: number): Pt => [x0 + x * S, y0 + (n - y) * S];
      // config A (tilted c-square): four triangles at corners
      const A: Pt[][] = [
        [[0, 0], [a, 0], [0, b]],
        [[a, 0], [n, 0], [n, a]],
        [[n, a], [n, n], [b, n]],
        [[b, n], [0, n], [0, b]],
      ];
      // config B (a² and b² squares): triangles paired into two rectangles
      const B: Pt[][] = [
        [[0, 0], [a, 0], [0, b]],
        [[a, b], [0, b], [a, 0]],
        [[a, b], [n, b], [a, n]],
        [[n, n], [a, n], [n, b]],
      ];
      const u = ease(k);
      s.rect(x0, y0, n * S, n * S, { stroke: C.white, lw: 2.5 });
      if (u < 0.5) {
        s.poly([P(a, 0), P(n, a), P(b, n), P(0, b)], { fill: `rgba(252,211,77,${0.45 * (1 - u * 2)})` });
        s.text('c²', ...P(n / 2, n / 2), { size: 30, font: DFONT, color: C.gold });
      } else {
        s.poly([P(0, b), P(a, b), P(a, n), P(0, n)], { fill: `rgba(34,211,238,${0.45 * (u * 2 - 1)})` });
        s.poly([P(a, 0), P(n, 0), P(n, b), P(a, b)], { fill: `rgba(244,114,182,${0.45 * (u * 2 - 1)})` });
        s.text('a²', ...P(a / 2, b + a / 2), { size: 24, font: DFONT, color: C.cyan });
        s.text('b²', ...P(a + b / 2, b / 2), { size: 24, font: DFONT, color: C.pink });
      }
      for (let i = 0; i < 4; i++) {
        const tri = A[i].map((q, j) => [q[0] + (B[i][j][0] - q[0]) * u, q[1] + (B[i][j][1] - q[1]) * u] as Pt);
        s.poly(tri.map(([x, y]) => P(x, y)), { fill: 'rgba(96,165,250,.55)', stroke: C.blue, lw: 2 });
      }
      readout.set(`$(a + b)^2 = 4 \\cdot \\tfrac12 ab + c^2 = 4 \\cdot \\tfrac12 ab + a^2 + b^2 \\Rightarrow c^2 = a^2 + b^2$`);
      note.set('Same big square, same four triangles. The leftover space is $c^2$ one way and $a^2 + b^2$ the other way, so they must be **equal**.');
    };
    return () => s.destroy();
  }

  // squares on the sides
  const pl = new Plot(s, { x0: -7, x1: 12, y0: -7, y1: 11 }, { equal: true, pad: 16 });
  let drag = -1;
  s.pointer({
    down: (x, y) => {
      if (pl.near(x, y, a, 0, 24)) drag = 0;
      else if (pl.near(x, y, 0, b, 24)) drag = 1;
    },
    move: (x, y) => {
      if (drag < 0 || !s.dragging) return;
      // Half units with a mouse, whole units with a finger.
      if (drag === 0) a = Math.max(1, Math.min(8, snapTo(pl.ix(x), 0.5, 1)));
      else b = Math.max(1, Math.min(8, snapTo(pl.iy(y), 0.5, 1)));
    },
    up: () => (drag = -1),
  });
  const sa = ui.slider(controls, { label: '$a$', aria: 'Side a', min: 1, max: 8, step: 0.5, value: a, onInput: (v) => (a = v) });
  const sb = ui.slider(controls, { label: '$b$', aria: 'Side b', min: 1, max: 8, step: 0.5, value: b, onInput: (v) => (b = v) });
  keys(s, [
    { kind: 'value', name: 'Corner on side a', min: 1, max: 8, value: () => a, text: () => `a = ${nfmt(a)}`, step: (d, big) => (a = Math.max(1, Math.min(8, a + d * (big ? 2 : 0.5)))), at: () => [pl.X(a), pl.Y(0)] },
    { kind: 'value', name: 'Corner on side b', min: 1, max: 8, value: () => b, text: () => `b = ${nfmt(b)}`, step: (d, big) => (b = Math.max(1, Math.min(8, b + d * (big ? 2 : 0.5)))), at: () => [pl.X(0), pl.Y(b)] },
  ]);
  s.draw = () => {
    sa.set(a);
    sb.set(b);
    const c = Math.hypot(a, b);
    pl.setView({ x0: -b - 1.5, x1: a + Math.max(a, b) + 1.5, y0: -a - 1.5, y1: b + Math.max(a, b) + 1 });
    pl.fit();
    // squares
    pl.polygon([[0, 0], [a, 0], [a, -a], [0, -a]], { fill: 'rgba(34,211,238,.35)', stroke: C.cyan, lw: 2 });
    pl.polygon([[0, 0], [0, b], [-b, b], [-b, 0]], { fill: 'rgba(244,114,182,.35)', stroke: C.pink, lw: 2 });
    pl.polygon([[a, 0], [0, b], [b, a + b], [a + b, a]], { fill: 'rgba(252,211,77,.3)', stroke: C.gold, lw: 2 });
    // unit grid inside small squares for integer sides
    if (Number.isInteger(a)) for (let i = 1; i < a; i++) (pl.seg(i, 0, i, -a, 'rgba(34,211,238,.35)', 1), pl.seg(0, -i, a, -i, 'rgba(34,211,238,.35)', 1));
    if (Number.isInteger(b)) for (let i = 1; i < b; i++) (pl.seg(-i, 0, -i, b, 'rgba(244,114,182,.35)', 1), pl.seg(0, i, -b, i, 'rgba(244,114,182,.35)', 1));
    pl.polygon([[0, 0], [a, 0], [0, b]], { fill: 'rgba(255,255,255,.12)', stroke: C.white, lw: 3 });
    s.rect(pl.X(0), pl.Y(0) - 14, 14, 14, { stroke: C.white, lw: 1.5 });
    pl.label(a / 2, -a / 2, `a² = ${nfmt(a * a)}`, { color: C.cyan, size: 15 });
    pl.label(-b / 2, b / 2, `b² = ${nfmt(b * b)}`, { color: C.pink, size: 15 });
    pl.label((a + b) / 2, (a + b) / 2, `c² = ${nfmt(c * c)}`, { color: C.gold, size: 15 });
    pl.pt(a, 0, C.cyan, handleR(8));
    pl.pt(0, b, C.pink, handleR(8));
    readout.set(`$${nfmt(a)}^2 + ${nfmt(b)}^2 = ${nfmt(a * a + b * b)} = c^2 \\Rightarrow c = ${nfmt(c, 3)}$`);
    note.set('Drag the corners. The two smaller squares **always** add up to the biggest one.');
  };
  return () => s.destroy();
};

export default widget;
