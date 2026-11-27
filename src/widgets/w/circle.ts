/** Circle lab: unroll π, inscribed vs central angles, tangents, sectors & radians, equation of a circle. */
import { Surface, Plot, frame, ui, C, DFONT, approach, nfmt, type Widget, keys, type KeyHandle } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];
const D = Math.PI / 180;

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'pi';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'pi') {
    let roll = 0;
    let target = 0;
    ui.button(controls, '▶ Roll it out', () => ((roll = 0), (target = 1), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      roll = approach(roll, target, dt, 0.8);
      if (target && roll > 0.995) roll = 1;
      const r = Math.min(s.h * 0.18, s.w / 24);
      const x0 = 40 + r;
      const y = s.h * 0.62;
      const C2 = 2 * Math.PI * r;
      s.line(30, y, s.w - 20, y, C.text, 2);
      for (let k = 0; k <= 3; k++) {
        const x = x0 - r + k * 2 * r;
        s.line(x, y - 6, x, y + 14, C.gold, 2);
        if (k) s.text(`${k}d`, x, y + 28, { size: 13, color: C.gold, font: DFONT });
      }
      s.line(x0 - r + C2, y - 10, x0 - r + C2, y + 20, C.pink, 2.5);
      s.text('π d', x0 - r + C2, y + 44, { size: 14, color: C.pink, font: DFONT });
      const dist = roll * C2;
      const cx = x0 + dist;
      const ang = dist / r;
      s.line(x0 - r, y, x0 - r + dist, y, C.pink, 5);
      s.circle(cx, y - r, r, { stroke: ctx.color, lw: 4, fill: 'rgba(255,255,255,.04)' });
      s.line(cx, y - r, cx + Math.cos(ang + Math.PI / 2) * r, y - r + Math.sin(ang + Math.PI / 2) * r, C.gold, 3);
      s.line(cx - r * Math.cos(ang), y - r - r * Math.sin(ang), cx + r * Math.cos(ang), y - r + r * Math.sin(ang), 'rgba(255,255,255,.35)', 1.5);
      readout.set(`$C = \\pi d \\approx 3.14159 \\times d$`);
      note.set(roll > 0.99 ? 'One full turn covers **a bit more than 3 diameters**: exactly **π** of them.' : 'Roll the circle along the line for exactly one turn. How many diameters long is its trip?');
    };
    return () => s.destroy();
  }

  const pl = new Plot(s, { x0: -1.6, x1: 1.6, y0: -1.3, y1: 1.3 }, { equal: true, pad: 20 });
  const onCircle = (a: number): Pt => [Math.cos(a), Math.sin(a)];
  const angleBetween = (v: Pt, o: Pt, w: Pt) => {
    const a1 = Math.atan2(v[1] - o[1], v[0] - o[0]);
    const a2 = Math.atan2(w[1] - o[1], w[0] - o[0]);
    let d = Math.abs(a1 - a2);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return d / D;
  };

  if (mode === 'inscribed' || mode === 'tangent') {
    const ang: number[] = mode === 'inscribed' ? [200 * D, 340 * D, 100 * D] : [60 * D];
    let ext: Pt = [1.45, -0.7];
    let drag = -1;
    s.pointer({
      down: (x, y) => {
        drag = ang.findIndex((a) => pl.near(x, y, ...onCircle(a), 22));
        if (drag < 0 && mode === 'tangent' && pl.near(x, y, ext[0], ext[1], 22)) drag = 9;
      },
      move: (x, y) => {
        if (drag < 0 || !s.dragging) return;
        if (drag === 9) ext = [pl.ix(x), pl.iy(y)];
        else ang[drag] = Math.atan2(pl.iy(y), pl.ix(x));
      },
      up: () => (drag = -1),
    });
    const names = mode === 'inscribed' ? ['Point A', 'Point B', 'Point P'] : ['Point T'];
    const deg = (a: number) => Math.round(((((a / D) % 360) + 360) % 360));
    const handles: KeyHandle[] = ang.map((_, i) => ({
      kind: 'value' as const,
      name: names[i],
      min: 0,
      max: 359,
      value: () => deg(ang[i]),
      text: () => `${deg(ang[i])} degrees around the circle`,
      step: (d: number, big: boolean) => (ang[i] += d * (big ? 30 : 5) * D),
      at: () => [pl.X(Math.cos(ang[i])), pl.Y(Math.sin(ang[i]))] as [number, number],
    }));
    if (mode === 'tangent')
      handles.push({
        kind: 'point',
        name: 'Outside point E',
        text: () => `(${nfmt(ext[0], 2)}, ${nfmt(ext[1], 2)})`,
        nudge: (dx, dy, big) => {
          const k = big ? 0.25 : 0.05;
          ext = [Math.max(-1.55, Math.min(1.55, ext[0] + dx * k)), Math.max(-1.25, Math.min(1.25, ext[1] + dy * k))];
        },
        at: () => [pl.X(ext[0]), pl.Y(ext[1])],
      });
    keys(s, handles);
    s.draw = () => {
      pl.fit();
      s.circle(pl.X(0), pl.Y(0), pl.unit, { stroke: ctx.color, lw: 3, fill: 'rgba(255,255,255,.03)' });
      pl.pt(0, 0, C.white, 4, 'O');
      if (mode === 'inscribed') {
        const [A, B, P2] = ang.map(onCircle);
        pl.polygon([A, [0, 0], B], { fill: 'rgba(34,211,238,.18)', stroke: C.cyan, lw: 2.5, close: false });
        pl.polygon([A, P2, B], { stroke: C.gold, lw: 2.5, close: false });
        pl.seg(A[0], A[1], B[0], B[1], 'rgba(255,255,255,.3)', 1.5, [5, 5]);
        pl.pt(A[0], A[1], C.white, 8, 'A');
        pl.pt(B[0], B[1], C.white, 8, 'B');
        pl.pt(P2[0], P2[1], C.gold, 9, 'P');
        const central = angleBetween(A, [0, 0], B);
        // central angle measured on the side of the arc not containing P
        const sameSide = Math.sign((B[0] - A[0]) * (P2[1] - A[1]) - (B[1] - A[1]) * (P2[0] - A[0])) === Math.sign((B[0] - A[0]) * (0 - A[1]) - (B[1] - A[1]) * (0 - A[0]));
        const centralArc = sameSide ? central : 360 - central;
        const inscribed = angleBetween(A, P2, B);
        readout.set(`Inscribed $\\angle APB = ${nfmt(inscribed, 1)}°$ · central $\\angle AOB = ${nfmt(centralArc, 1)}°$`);
        note.set('Drag **P** anywhere on the arc: the inscribed angle stays **half** of the central angle.');
      } else {
        const T = onCircle(ang[0]);
        const tx = -T[1];
        const ty = T[0];
        pl.seg(0, 0, T[0], T[1], C.cyan, 2.5);
        pl.seg(T[0] - tx * 2, T[1] - ty * 2, T[0] + tx * 2, T[1] + ty * 2, C.gold, 2.5);
        // right-angle marker
        const m = 0.1;
        pl.polygon([[T[0] - T[0] * m, T[1] - T[1] * m], [T[0] - T[0] * m + tx * m, T[1] - T[1] * m + ty * m], [T[0] + tx * m, T[1] + ty * m]], { stroke: C.pink, lw: 2, close: false });
        pl.pt(T[0], T[1], C.gold, 9, 'T');
        // external point tangents
        const d = Math.hypot(ext[0], ext[1]);
        if (d > 1.05) {
          const base = Math.atan2(ext[1], ext[0]);
          const off = Math.acos(1 / d);
          for (const sgn of [-1, 1]) {
            const Q = onCircle(base + sgn * off);
            pl.seg(ext[0], ext[1], Q[0], Q[1], C.green, 2);
            pl.pt(Q[0], Q[1], C.green, 5);
          }
          readout.set(`Tangent ⟂ radius at T · both tangents from E have length $${nfmt(Math.sqrt(d * d - 1), 3)}$`);
        }
        pl.pt(ext[0], ext[1], C.green, 9, 'E');
        note.set('A tangent touches the circle once and is **perpendicular** to the radius there. Two tangents from an outside point are **equal**.');
      }
    };
    return () => s.destroy();
  }

  if (mode === 'sector') {
    let deg = 60;
    let r = 1;
    ui.slider(controls, { label: 'Angle', min: 5, max: 360, value: deg, fmt: (v) => v + '°', onInput: (v) => (deg = v) });
    ui.slider(controls, { label: 'Radius', min: 1, max: 10, value: 7, onInput: (v) => (r = v / 7) });
    s.draw = () => {
      pl.fit();
      const cx = pl.X(0);
      const cy = pl.Y(0);
      const R = pl.unit * r;
      s.circle(cx, cy, R, { stroke: C.faint, lw: 2 });
      s.g.beginPath();
      s.g.moveTo(cx, cy);
      s.g.arc(cx, cy, R, 0, -deg * D, true);
      s.g.closePath();
      s.g.fillStyle = 'rgba(251,146,60,.45)';
      s.g.fill();
      s.g.beginPath();
      s.g.arc(cx, cy, R, 0, -deg * D, true);
      s.g.strokeStyle = C.gold;
      s.g.lineWidth = 5;
      s.g.stroke();
      const rr = r * 7;
      const rad = deg * D;
      readout.set(`$\\theta = ${deg}° = ${nfmt(rad, 3)}$ rad · arc $s = r\\theta = ${nfmt(rr * rad, 2)}$ · area $\\tfrac12 r^2 \\theta = ${nfmt(0.5 * rr * rr * rad, 2)}$`);
      note.set(`The sector is **${deg}/360** of the circle. In radians, arc length is simply radius × angle.`);
    };
    return () => s.destroy();
  }

  // equation of a circle on a coordinate grid
  const g = new Plot(s, { x0: -10, x1: 10, y0: -8, y1: 8 }, { equal: true, pad: 20 });
  let c: Pt = [2, 1];
  let R = 4;
  let drag = -1;
  s.pointer({
    down: (x, y) => {
      if (g.near(x, y, c[0], c[1], 22)) drag = 0;
      else if (g.near(x, y, c[0] + R, c[1], 22)) drag = 1;
    },
    move: (x, y) => {
      if (drag < 0 || !s.dragging) return;
      if (drag === 0) c = [Math.round(g.ix(x)), Math.round(g.iy(y))];
      else R = Math.max(1, Math.round(Math.abs(g.ix(x) - c[0])));
    },
    up: () => (drag = -1),
  });
  keys(s, [
    {
      kind: 'point',
      name: 'Center',
      text: () => `(${c[0]}, ${c[1]})`,
      nudge: (dx, dy, big) => {
        const k = big ? 3 : 1;
        c = [Math.max(-9, Math.min(9, c[0] + dx * k)), Math.max(-7, Math.min(7, c[1] + dy * k))];
      },
      at: () => [g.X(c[0]), g.Y(c[1])],
    },
    {
      kind: 'value',
      name: 'Radius',
      min: 1,
      max: 12,
      value: () => R,
      text: () => `radius ${R}`,
      step: (d, big) => (R = Math.max(1, Math.min(12, R + d * (big ? 3 : 1)))),
      at: () => [g.X(c[0] + R), g.Y(c[1])],
    },
  ]);
  s.draw = () => {
    g.fit();
    g.grid(1);
    g.axes({ step: 2 });
    s.circle(g.X(c[0]), g.Y(c[1]), R * g.unit, { stroke: ctx.color, lw: 3, glow: ctx.color });
    g.seg(c[0], c[1], c[0] + R, c[1], C.gold, 2.5);
    g.pt(c[0], c[1], C.white, 8, `(${c[0]}, ${c[1]})`);
    g.pt(c[0] + R, c[1], C.gold, 8, `r = ${R}`);
    const sx = (v: number, n: string) => (v === 0 ? `${n}^2` : `(${n} ${v > 0 ? '-' : '+'} ${Math.abs(v)})^2`);
    readout.set(`$${sx(c[0], 'x')} + ${sx(c[1], 'y')} = ${R * R}$`);
    note.set('Drag the center and the radius handle. Every point on the circle is exactly **r** from the center.');
  };
  return () => s.destroy();
};

export default widget;
