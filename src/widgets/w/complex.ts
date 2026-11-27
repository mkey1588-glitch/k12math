/** Complex plane: points & conjugates, multiplication as rotate-and-scale, roots of unity. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, keys, plotKey, type Widget } from '../kit';
import { sfx } from '../../core/audio';

type Z = [number, number];
const mul = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const zs = (z: Z) => `${nfmt(z[0], 2)} ${z[1] < 0 ? '-' : '+'} ${nfmt(Math.abs(z[1]), 2)}i`;
const arg = (z: Z) => {
  const a = (Math.atan2(z[1], z[0]) * 180) / Math.PI;
  return a < 0 ? a + 360 : a;
};

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'plane';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const pl = new Plot(s, { x0: -5, x1: 5, y0: -4.2, y1: 4.2 }, { equal: true, pad: 18 });
  const Zs: Z[] = mode === 'multiply' ? [[2, 1], [0, 1]] : [[3, 2], [1, -2]];
  let drag = -1;
  let n = 6;
  s.pointer({
    down: (x, y) => (drag = mode === 'roots' ? -1 : Zs.findIndex((z) => pl.near(x, y, z[0], z[1], 22))),
    move: (x, y) => {
      if (drag >= 0 && s.dragging) Zs[drag] = [Math.round(pl.ix(x) * 2) / 2, Math.round(pl.iy(y) * 2) / 2];
    },
    up: () => (drag = -1),
  });
  keys(
    s,
    ['z', 'w'].map((nm, i) =>
      plotKey(pl, {
        name: `Point ${nm}`,
        get: () => Zs[i],
        set: ([x, y]) => (Zs[i] = [Math.max(-5, Math.min(5, x)), Math.max(-4, Math.min(4, y))]),
        step: 0.5,
        big: 2,
        text: () => `${nm} = ${zs(Zs[i])}`,
        show: () => mode !== 'roots',
      }),
    ),
  );
  if (mode === 'multiply') {
    ui.button(controls, '× i (rotate 90°)', () => {
      Zs[0] = mul(Zs[0], [0, 1]);
      sfx.whoosh();
    }, 'primary');
    ui.button(controls, 'w = i', () => (Zs[1] = [0, 1]));
  }
  if (mode === 'roots') ui.slider(controls, { label: '$n$', min: 2, max: 12, value: n, onInput: (v) => ((n = v), sfx.tick()) });
  s.draw = () => {
    pl.fit();
    pl.grid(1);
    pl.axes({ step: 1, xLabel: 'Re', yLabel: 'Im' });
    if (mode === 'roots') {
      s.circle(pl.X(0), pl.Y(0), pl.unit * 3, { stroke: C.faint, lw: 1.5 });
      const roots: Z[] = Array.from({ length: n }, (_, k) => [3 * Math.cos((2 * Math.PI * k) / n), 3 * Math.sin((2 * Math.PI * k) / n)]);
      pl.polygon(roots, { fill: 'rgba(167,139,250,.18)', stroke: C.violet, lw: 2 });
      roots.forEach((z, k) => pl.pt(z[0], z[1], k === 0 ? C.gold : ctx.color, 7, k === 0 ? '1' : ''));
      readout.set(`$z^{${n}} = 1$: roots $e^{2\\pi i k/${n}}$, spaced $${nfmt(360 / n, 1)}°$ apart`);
      note.set(`The ${n} solutions sit evenly around the unit circle (drawn ×3) as a regular ${n}-gon. Multiplying any root by itself ${n} times lands on 1.`);
      return;
    }
    const [z, w] = Zs;
    if (mode === 'plane') {
      const sum: Z = [z[0] + w[0], z[1] + w[1]];
      pl.vec(0, 0, z[0], z[1], C.cyan);
      pl.vec(0, 0, w[0], w[1], C.pink);
      pl.seg(z[0], z[1], sum[0], sum[1], 'rgba(244,114,182,.5)', 2, [5, 5]);
      pl.seg(w[0], w[1], sum[0], sum[1], 'rgba(34,211,238,.5)', 2, [5, 5]);
      pl.vec(0, 0, sum[0], sum[1], C.gold);
      pl.pt(z[0], -z[1], 'rgba(34,211,238,.45)', 6, `z̄`);
      pl.pt(z[0], z[1], C.cyan, 9, `z = ${zs(z)}`);
      pl.pt(w[0], w[1], C.pink, 9, `w = ${zs(w)}`);
      pl.pt(sum[0], sum[1], C.gold, 7, 'z + w');
      readout.set(`$|z| = ${nfmt(Math.hypot(...z), 3)}$, $\\arg z = ${nfmt(arg(z), 1)}°$ · $z + w = ${zs(sum)}$`);
      note.set('Complex numbers are **points (vectors)**: real part across, imaginary part up. Adding is head-to-tail; the conjugate is a reflection.');
    } else {
      const pr = mul(z, w);
      for (const [q, c, lab] of [
        [z, C.cyan, 'z'],
        [w, C.pink, 'w'],
        [pr, C.gold, 'zw'],
      ] as [Z, string, string][]) {
        pl.vec(0, 0, q[0], q[1], c);
        pl.label(q[0], q[1], lab, { dx: 14, dy: -10, color: c, size: 15 });
      }
      readout.set(`$|zw| = ${nfmt(Math.hypot(...z), 2)} \\times ${nfmt(Math.hypot(...w), 2)} = ${nfmt(Math.hypot(...pr), 2)}$ · $\\arg = ${nfmt(arg(z), 0)}° + ${nfmt(arg(w), 0)}° \\equiv ${nfmt(arg(pr), 0)}°$`);
      note.set('Multiplying **multiplies lengths** and **adds angles**. Multiplying by i is a pure 90° turn, so $i^2 = -1$ is a half turn.');
    }
  };
  return () => s.destroy();
};

export default widget;
