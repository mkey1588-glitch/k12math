/** Trig lab: right-triangle ratios, unit circle, wave tracing, radians, polar roses, Pythagorean identity, laws of sines & cosines. */
import { Surface, Plot, frame, ui, C, DFONT, approach, nfmt, type Widget, keys, hitR } from '../kit';
import { sfx } from '../../core/audio';

const D = Math.PI / 180;
type Pt = [number, number];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'unit';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let deg: number = p.deg ?? 35;

  if (mode === 'triangle') {
    let hyp = 6;
    ui.slider(controls, { label: 'θ', aria: 'Angle theta', min: 5, max: 85, value: deg, fmt: (v) => v + '°', onInput: (v) => (deg = v) });
    ui.slider(controls, { label: 'Size', min: 2, max: 9, step: 0.5, value: hyp, onInput: (v) => (hyp = v) });
    const pl = new Plot(s, { x0: -1, x1: 10, y0: -1, y1: 8 }, { equal: true, pad: 20 });
    s.draw = () => {
      pl.fit();
      pl.grid(1);
      const a = deg * D;
      const adj = hyp * Math.cos(a);
      const opp = hyp * Math.sin(a);
      pl.polygon([[0, 0], [adj, 0], [adj, opp]], { fill: 'rgba(96,165,250,.2)', stroke: C.white, lw: 2.5 });
      pl.seg(0, 0, adj, 0, C.cyan, 4);
      pl.seg(adj, 0, adj, opp, C.pink, 4);
      pl.seg(0, 0, adj, opp, C.gold, 4);
      s.rect(pl.X(adj) - 14, pl.Y(0) - 14, 14, 14, { stroke: C.white, lw: 1.5 });
      s.g.beginPath();
      s.g.arc(pl.X(0), pl.Y(0), 36, -a, 0);
      s.g.strokeStyle = C.gold;
      s.g.lineWidth = 2;
      s.g.stroke();
      pl.label(adj / 2, 0, `adj ${nfmt(adj, 2)}`, { dy: 16, color: C.cyan });
      pl.label(adj, opp / 2, `opp ${nfmt(opp, 2)}`, { dx: 48, color: C.pink });
      pl.label(adj / 2, opp / 2, `hyp ${nfmt(hyp, 1)}`, { dx: -40, dy: -12, color: C.gold });
      pl.label(1.1, 0.35, `${deg}°`, { color: C.gold });
      readout.set(`$\\sin ${deg}° = \\tfrac{opp}{hyp} = ${nfmt(Math.sin(a), 3)}$ · $\\cos = ${nfmt(Math.cos(a), 3)}$ · $\\tan = ${nfmt(Math.tan(a), 3)}$`);
      note.set('Change the **size**: every side scales, but the ratios stay fixed. They depend **only on the angle**.');
    };
    return () => s.destroy();
  }

  if (mode === 'unit' || mode === 'identity' || mode === 'radian') {
    const pl = new Plot(s, { x0: -1.5, x1: 1.5, y0: -1.3, y1: 1.3 }, { equal: true, pad: 20 });
    let snapOn = true;
    let wrap = 0;
    let wrapT = 0;
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        let a = Math.atan2(pl.iy(y), pl.ix(x)) / D;
        if (a < 0) a += 360;
        if (snapOn) {
          const specials = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360];
          const near = specials.find((q) => Math.abs(q - a) < 4);
          if (near !== undefined) a = near;
        }
        if (Math.round(a) !== deg) sfx.tick();
        deg = Math.round(a) % 360;
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Angle',
        min: 0,
        max: 359,
        value: () => deg,
        text: () => `${deg} degrees`,
        // Shift jumps to the next special angle (30°, 45°, 60°…).
        step: (d, big) => {
          if (big) {
            const specials = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360];
            const next = d > 0 ? specials.find((q) => q > deg) ?? 360 : [...specials].reverse().find((q) => q < deg) ?? 0;
            deg = ((next % 360) + 360) % 360;
          } else deg = (deg + d + 360) % 360;
          sfx.tick();
        },
        at: () => [pl.X(Math.cos(deg * D)), pl.Y(Math.sin(deg * D))],
      },
    ], { hint: 'Arrow keys turn the angle one degree; Shift jumps to the next special angle.' });
    if (mode === 'radian') ui.button(controls, '🧵 Wrap radii', () => ((wrapT = 6.283), (wrap = 0), sfx.whoosh()), 'primary');
    else ui.button(controls, '🧲 Snap to special angles', () => (snapOn = !snapOn));
    s.draw = (t, dt) => {
      pl.fit();
      pl.grid(0.5);
      pl.axes({ step: 0.5 });
      const R = pl.unit;
      s.circle(pl.X(0), pl.Y(0), R, { stroke: ctx.color, lw: 3 });
      if (mode === 'radian') {
        wrap = approach(wrap, wrapT, dt, 0.9);
        const whole = Math.floor(wrap);
        for (let k = 0; k < Math.ceil(wrap); k++) {
          const a0 = k;
          const a1 = Math.min(wrap, k + 1);
          s.g.beginPath();
          s.g.arc(pl.X(0), pl.Y(0), R, -a0, -a1, true);
          s.g.strokeStyle = k % 2 ? C.pink : C.gold;
          s.g.lineWidth = 7;
          s.g.stroke();
          const m = (a0 + a1) / 2;
          if (a1 - a0 > 0.5) s.text(String(k + 1), pl.X(Math.cos(m) * 1.18), pl.Y(Math.sin(m) * 1.18), { size: 14, font: DFONT, color: k % 2 ? C.pink : C.gold });
        }
        pl.seg(0, 0, 1, 0, C.gold, 3);
        readout.set(`**${nfmt(wrap, 2)}** radians wrapped · full turn $= 2\\pi \\approx 6.283$`);
        note.set(`One **radian** is the angle whose arc is exactly **one radius** long. ${whole >= 6 ? 'Six radii fit, plus a little: 2π.' : ''}`);
        return;
      }
      const a = deg * D;
      const cx = Math.cos(a);
      const sy = Math.sin(a);
      pl.seg(0, 0, cx, sy, C.white, 3);
      pl.seg(0, 0, cx, 0, C.cyan, 5);
      pl.seg(cx, 0, cx, sy, C.pink, 5);
      s.g.beginPath();
      s.g.arc(pl.X(0), pl.Y(0), 30, 0, -a, true);
      s.g.strokeStyle = C.gold;
      s.g.lineWidth = 2.5;
      s.g.stroke();
      pl.pt(cx, sy, C.gold, 9, `(${nfmt(cx, 3)}, ${nfmt(sy, 3)})`);
      const rad = a;
      if (mode === 'identity') {
        const bx = s.w - 70;
        const by = 30;
        const bh = s.h - 70;
        s.rect(bx, by, 36, bh, { stroke: C.faint, lw: 2, r: 6 });
        s.rect(bx, by + bh * (1 - cx * cx - sy * sy), 36, bh * sy * sy, { fill: 'rgba(244,114,182,.8)', r: 6 });
        s.rect(bx, by + bh * (1 - cx * cx), 36, bh * cx * cx, { fill: 'rgba(34,211,238,.8)', r: 6 });
        s.text('1', bx + 18, by - 12, { size: 14, font: DFONT });
        readout.set(`$\\sin^2 ${deg}° + \\cos^2 ${deg}° = ${nfmt(sy * sy, 3)} + ${nfmt(cx * cx, 3)} = 1$`);
        note.set('The pink (sin²) and blue (cos²) bars always fill the bar exactly: **Pythagoras on the unit circle**.');
      } else {
        readout.set(`$\\theta = ${deg}° = ${nfmt(rad, 3)}$ rad · $\\cos\\theta = ${nfmt(cx, 3)}$, $\\sin\\theta = ${nfmt(sy, 3)}$`);
        note.set('Drag the point. **Cosine** is the x-coordinate (blue), **sine** is the y-coordinate (pink).');
      }
    };
    return () => s.destroy();
  }

  if (mode === 'wave') {
    let speed = 0.6;
    let theta = 0;
    let showCos = false;
    const heard = ui.say(controls);
    ui.slider(controls, { label: 'Speed', min: 0, max: 2, step: 0.1, value: speed, onInput: (v) => (speed = v) });
    ui.button(controls, '+ cosine', () => (showCos = !showCos));
    s.draw = (t, dt) => {
      theta = (theta + dt * speed) % (Math.PI * 2 * 2);
      const R = Math.min(s.h * 0.3, s.w * 0.14);
      const cx = R + 30;
      const cy = s.h / 2;
      s.circle(cx, cy, R, { stroke: ctx.color, lw: 3 });
      s.line(cx - R - 10, cy, s.w - 10, cy, C.faint, 1.5);
      const px = cx + R * Math.cos(theta);
      const py = cy - R * Math.sin(theta);
      s.line(cx, cy, px, py, C.white, 2.5);
      s.circle(px, py, 8, { fill: C.gold, glow: C.gold });
      const x0 = cx + R + 40;
      const W = s.w - x0 - 20;
      const scale = W / (Math.PI * 4);
      s.line(px, py, x0 + theta * scale, py, 'rgba(252,211,77,.45)', 1.5, [4, 4]);
      s.g.beginPath();
      for (let u = 0; u <= theta; u += 0.02) {
        const X = x0 + u * scale;
        const Y = cy - R * Math.sin(u);
        u === 0 ? s.g.moveTo(X, Y) : s.g.lineTo(X, Y);
      }
      s.g.strokeStyle = C.pink;
      s.g.lineWidth = 3;
      s.g.stroke();
      if (showCos) {
        s.g.beginPath();
        for (let u = 0; u <= theta; u += 0.02) {
          const X = x0 + u * scale;
          const Y = cy - R * Math.cos(u);
          u === 0 ? s.g.moveTo(X, Y) : s.g.lineTo(X, Y);
        }
        s.g.strokeStyle = C.cyan;
        s.g.lineWidth = 2.5;
        s.g.stroke();
      }
      for (let k = 1; k <= 4; k++) s.text(k % 2 ? `${k}π` : `${k}π`.replace('2π', '2π').replace('4π', '4π'), x0 + k * Math.PI * scale, cy + 18, { size: 12, color: C.dim });
      readout.set(`$\\theta = ${nfmt(theta, 2)}$ · height $= \\sin\\theta = ${nfmt(Math.sin(theta), 3)}$`);
      // The numbers change every frame while it runs; a screen reader hears what is drawn instead.
      heard.set(speed ? `A point goes round the circle; its height traces the sine wave${showCos ? ', and the cosine wave too' : ''}.` : `Stopped at theta ${nfmt(theta, 2)}: height, sine theta, is ${nfmt(Math.sin(theta), 3)}.`);
      note.set('The point’s **height** on the circle, traced over time, draws the **sine wave**. One lap = one period, 2π.');
    };
    return () => s.destroy();
  }

  if (mode === 'polar') {
    let k: number = p.k ?? 4;
    let curve = 'rose';
    let sweep = 0;
    ui.slider(controls, { label: '$k$', min: 1, max: 8, value: k, onInput: (v) => ((k = v), (sweep = 0)) });
    ui.seg(controls, [{ label: 'rose r = cos kθ', value: 'rose' }, { label: 'cardioid', value: 'card' }, { label: 'spiral', value: 'spiral' }], curve, (v) => ((curve = v), (sweep = 0)));
    const pl = new Plot(s, { x0: -1.4, x1: 1.4, y0: -1.25, y1: 1.25 }, { equal: true, pad: 16 });
    s.draw = (t, dt) => {
      sweep = Math.min(Math.PI * 2, sweep + dt * 1.6);
      if (curve === 'card') pl.setView({ x0: -2.6, x1: 2.6, y0: -2.2, y1: 2.2 });
      else if (curve === 'spiral') pl.setView({ x0: -7, x1: 7, y0: -6, y1: 6 });
      else pl.setView({ x0: -1.4, x1: 1.4, y0: -1.25, y1: 1.25 });
      pl.fit();
      for (let r = 0.5; r < 8; r += 0.5) s.circle(pl.X(0), pl.Y(0), r * pl.unit, { stroke: 'rgba(150,170,255,.08)', lw: 1 });
      for (let a = 0; a < 360; a += 30) s.line(pl.X(0), pl.Y(0), pl.X(Math.cos(a * D) * 8), pl.Y(Math.sin(a * D) * 8), 'rgba(150,170,255,.08)', 1);
      const r = (th: number) => (curve === 'rose' ? Math.cos(k * th) : curve === 'card' ? 1 + Math.cos(th) : th);
      pl.param((th) => r(th) * Math.cos(th), (th) => r(th) * Math.sin(th), 0, sweep, ctx.color, 3);
      const rr = r(sweep);
      pl.seg(0, 0, rr * Math.cos(sweep), rr * Math.sin(sweep), C.gold, 2);
      pl.pt(rr * Math.cos(sweep), rr * Math.sin(sweep), C.gold, 6);
      readout.set(curve === 'rose' ? `$r = \\cos(${k}\\theta)$ · **${k % 2 ? k : 2 * k} petals**` : curve === 'card' ? '$r = 1 + \\cos\\theta$' : '$r = \\theta$ (Archimedean spiral)');
      note.set('Polar coordinates use **distance r** and **angle θ**. Watch the curve being drawn as θ sweeps around.');
    };
    return () => s.destroy();
  }

  // laws of sines & cosines with a draggable triangle
  let pts: Pt[] = [];
  let drag = -1;
  const keep = (x: number, y: number): Pt => [Math.max(12, Math.min(s.w - 12, x)), Math.max(12, Math.min(s.h - 12, y))];
  s.pointer({
    down: (x, y) => (drag = pts.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < hitR(22))),
    move: (x, y) => {
      if (drag >= 0 && s.dragging) pts[drag] = keep(x, y);
    },
    up: () => (drag = -1),
  });
  keys(
    s,
    ['A', 'B', 'C'].map((nm, i) => ({
      kind: 'point' as const,
      name: `Corner ${nm}`,
      text: () => {
        if (!pts.length) return '';
        const len = (u: Pt, v: Pt) => Math.hypot(u[0] - v[0], u[1] - v[1]) / 40;
        const [A, B, Cc] = pts;
        return `sides a ${nfmt(len(B, Cc), 1)}, b ${nfmt(len(A, Cc), 1)}, c ${nfmt(len(A, B), 1)}`;
      },
      nudge: (dx: number, dy: number, big: boolean) => {
        if (!pts[i]) return;
        const k = big ? 30 : 6;
        pts[i] = keep(pts[i][0] + dx * k, pts[i][1] - dy * k);
      },
      at: () => (pts[i] ? [pts[i][0], pts[i][1]] : null),
    })),
  );
  s.draw = () => {
    if (!pts.length && s.w) pts = [[s.w * 0.2, s.h * 0.78], [s.w * 0.8, s.h * 0.74], [s.w * 0.42, s.h * 0.18]];
    const [A, B, Cc] = pts;
    const len = (u: Pt, v: Pt) => Math.hypot(u[0] - v[0], u[1] - v[1]) / 40;
    const a = len(B, Cc);
    const b = len(A, Cc);
    const c = len(A, B);
    const ang = (o: Pt, u: Pt, v: Pt) => Math.acos(((u[0] - o[0]) * (v[0] - o[0]) + (u[1] - o[1]) * (v[1] - o[1])) / (Math.hypot(u[0] - o[0], u[1] - o[1]) * Math.hypot(v[0] - o[0], v[1] - o[1])));
    const Aa = ang(A, B, Cc);
    const Bb = ang(B, A, Cc);
    const Cg = ang(Cc, A, B);
    s.poly(pts, { fill: 'rgba(96,165,250,.2)', stroke: ctx.color, lw: 3 });
    const lab = (q: Pt, t: string, col = C.white) => s.text(t, q[0], q[1], { size: 15, font: DFONT, color: col, shadow: true });
    lab([A[0] - 18, A[1] + 8], 'A');
    lab([B[0] + 18, B[1] + 8], 'B');
    lab([Cc[0], Cc[1] - 18], 'C');
    lab([(B[0] + Cc[0]) / 2 + 16, (B[1] + Cc[1]) / 2], `a = ${nfmt(a, 2)}`, C.cyan);
    lab([(A[0] + Cc[0]) / 2 - 30, (A[1] + Cc[1]) / 2], `b = ${nfmt(b, 2)}`, C.pink);
    lab([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 22], `c = ${nfmt(c, 2)}`, C.gold);
    pts.forEach((q) => s.circle(q[0], q[1], 9, { fill: C.white, stroke: ctx.color, lw: 3 }));
    readout.set(`$\\tfrac{a}{\\sin A} = ${nfmt(a / Math.sin(Aa), 2)},\\ \\tfrac{b}{\\sin B} = ${nfmt(b / Math.sin(Bb), 2)},\\ \\tfrac{c}{\\sin C} = ${nfmt(c / Math.sin(Cg), 2)}$`);
    note.set(`Law of cosines: $c^2 = a^2 + b^2 - 2ab\\cos C$ → $${nfmt(c * c, 2)} = ${nfmt(a * a + b * b - 2 * a * b * Math.cos(Cg), 2)}$. Drag any corner!`);
  };
  return () => s.destroy();
};

export default widget;
