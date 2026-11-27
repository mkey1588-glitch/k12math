/** Scatter & fit: drag points, fit your own line vs. least squares, see residuals and correlation. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, type Widget, keys, plotKey } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'fit';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const gen = (): Pt[] => Array.from({ length: 14 }, (_, i) => {
    const x = 1 + i * 0.65 + Math.random() * 0.4;
    return [x, 2 + 0.75 * x + (Math.random() - 0.5) * 3];
  });
  let pts = gen();
  let user: [Pt, Pt] = [[1, 3], [10, 8]];
  let showBest = mode === 'residual';
  let showSq = false;
  let drag: { kind: 'pt' | 'h'; i: number } | null = null;
  ui.button(controls, '🎲 New data', () => ((pts = gen()), sfx.pop()));
  ui.button(controls, '✨ Best fit line', () => ((showBest = !showBest), sfx.click()), 'primary');
  ui.button(controls, '◻ Squares', () => (showSq = !showSq));
  const pl = new Plot(s, { x0: 0, x1: 11, y0: 0, y1: 13 }, { pad: 26 });
  s.pointer({
    down: (x, y) => {
      const h = user.findIndex((q) => pl.near(x, y, q[0], q[1], 18));
      if (h >= 0) return (drag = { kind: 'h', i: h });
      const i = pts.findIndex((q) => pl.near(x, y, q[0], q[1], 14));
      if (i >= 0) drag = { kind: 'pt', i };
      else {
        pts.push([pl.ix(x), pl.iy(y)]);
        sfx.pop();
      }
    },
    move: (x, y) => {
      if (!drag || !s.dragging) return;
      const q: Pt = [Math.max(0, Math.min(11, pl.ix(x))), Math.max(0, Math.min(13, pl.iy(y)))];
      if (drag.kind === 'h') user[drag.i] = q;
      else pts[drag.i] = q;
    },
    up: () => (drag = null),
  });
  const keep = ([x, y]: [number, number]): Pt => [Math.max(0, Math.min(11, x)), Math.max(0, Math.min(13, y))];
  const cursor: Pt = [5, 6];
  keys(
    s,
    [
      ...[0, 1].map((i) =>
        plotKey(pl, {
          name: `Your line, end ${i + 1}`,
          get: () => user[i] as [number, number],
          set: (q) => (user[i] = keep(q)),
          step: 0.25,
          big: 1,
        }),
      ),
      {
        ...plotKey(pl, { name: 'New point', get: () => cursor as [number, number], set: (q) => ((cursor[0] = keep(q)[0]), (cursor[1] = keep(q)[1])), step: 0.5, big: 2 }),
        text: () => `(${nfmt(cursor[0])}, ${nfmt(cursor[1])}): Space adds a data point here`,
        press: () => {
          pts.push([cursor[0], cursor[1]]);
          sfx.pop();
        },
      },
    ],
    { hint: 'Arrow keys move it; hold Shift for bigger steps. On the new point, Space adds it to the data.' },
  );
  s.draw = () => {
    pl.fit();
    pl.grid(1);
    pl.axes({ step: 1 });
    const n = pts.length;
    const mx = pts.reduce((a, q) => a + q[0], 0) / n;
    const my = pts.reduce((a, q) => a + q[1], 0) / n;
    const sxy = pts.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0);
    const sxx = pts.reduce((a, q) => a + (q[0] - mx) ** 2, 0);
    const syy = pts.reduce((a, q) => a + (q[1] - my) ** 2, 0);
    const b1 = sxy / sxx;
    const b0 = my - b1 * mx;
    const r = sxy / Math.sqrt(sxx * syy);
    const um = (user[1][1] - user[0][1]) / (user[1][0] - user[0][0] || 1e-9);
    const ub = user[0][1] - um * user[0][0];
    const sse = (m: number, b: number) => pts.reduce((a, q) => a + (q[1] - (m * q[0] + b)) ** 2, 0);
    const [lm, lb] = showBest ? [b1, b0] : [um, ub];
    // residuals
    pts.forEach((q) => {
      const yh = lm * q[0] + lb;
      if (showSq) {
        const d = q[1] - yh;
        pl.polygon([[q[0], yh], [q[0] + Math.abs(d) * 0.75, yh], [q[0] + Math.abs(d) * 0.75, q[1]], [q[0], q[1]]], { fill: 'rgba(244,114,182,.15)', stroke: 'rgba(244,114,182,.4)', lw: 1 });
      }
      pl.seg(q[0], q[1], q[0], yh, 'rgba(244,114,182,.7)', 1.5);
    });
    pl.fn((x) => um * x + ub, showBest ? 'rgba(200,210,255,.3)' : C.gold, showBest ? 2 : 3);
    if (showBest) pl.fn((x) => b1 * x + b0, C.green, 3);
    if (!showBest) user.forEach((q) => pl.pt(q[0], q[1], C.gold, 8));
    pts.forEach((q) => pl.pt(q[0], q[1], ctx.color, 6));
    if (mode === 'residual') {
      // residual plot strip at the bottom
      const y0 = s.h - 60;
      s.rect(30, y0 - 30, s.w - 60, 60, { fill: 'rgba(5,9,28,.75)', stroke: C.faint, lw: 1, r: 8 });
      s.line(30, y0, s.w - 30, y0, C.faint, 1);
      pts.forEach((q) => s.circle(pl.X(q[0]), y0 - (q[1] - (b1 * q[0] + b0)) * 8, 4, { fill: C.pink }));
      s.text('residual plot', 80, y0 - 20, { size: 11, color: C.dim });
    }
    readout.set(`your SSE **${nfmt(sse(um, ub), 2)}** · best $\\hat y = ${nfmt(b1, 2)}x + ${nfmt(b0, 2)}$ (SSE ${nfmt(sse(b1, b0), 2)}) · $r = ${nfmt(r, 3)}$`);
    note.set(showBest ? 'The least-squares line makes the total of the **squared residuals** as small as possible.' : 'Drag the gold handles to fit your own line. Click empty space to add points. Can you beat the computer’s SSE?');
  };
  return () => s.destroy();
};

export default widget;
