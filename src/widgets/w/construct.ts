/** Compass & straightedge constructions, animated step by step; plus medians and the centroid. */
import { Surface, frame, ui, C, DFONT, nfmt, keys, hitR, handleR, snapTo, type Widget } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];
interface Step {
  text: string;
  draw: (k: number) => void; // k: 0..1 progress of this step
}

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'bisect';
  const note = ui.note(overlay);
  const readout = ui.readout(controls, { silent: true });
  // Screen readers hear the step and what it does, once it settles.
  const say = ui.say(controls);
  let step = 0;
  let prog = 0;
  let auto = false;
  let pts: Pt[] = [];
  let drag = -1;
  const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const arc = (c: Pt, r: number, a0: number, a1: number, k: number, color = C.cyan) => {
    s.g.beginPath();
    s.g.arc(c[0], c[1], r, a0, a0 + (a1 - a0) * k);
    s.g.strokeStyle = color;
    s.g.lineWidth = 2;
    s.g.stroke();
    if (k > 0 && k < 1) {
      const e: Pt = [c[0] + r * Math.cos(a0 + (a1 - a0) * k), c[1] + r * Math.sin(a0 + (a1 - a0) * k)];
      s.line(c[0], c[1], e[0], e[1], 'rgba(252,211,77,.7)', 2);
      s.glyph('✏️', e[0] + 8, e[1] - 10, 18);
    }
  };
  const seg = (a: Pt, b: Pt, k: number, color = C.gold, lw = 3) => s.line(a[0], a[1], a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, color, lw);
  const circInt = (c1: Pt, r1: number, c2: Pt, r2: number): Pt[] => {
    const d = dist(c1, c2);
    if (d > r1 + r2 || d < Math.abs(r1 - r2) || d === 0) return [];
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const mx = c1[0] + (a * (c2[0] - c1[0])) / d;
    const my = c1[1] + (a * (c2[1] - c1[1])) / d;
    return [
      [mx + (h * (c2[1] - c1[1])) / d, my - (h * (c2[0] - c1[0])) / d],
      [mx - (h * (c2[1] - c1[1])) / d, my + (h * (c2[0] - c1[0])) / d],
    ];
  };
  const dot = (q: Pt, label: string, color = C.white) => {
    s.circle(q[0], q[1], pts.includes(q) ? handleR(6) : 6, { fill: color, glow: color });
    s.text(label, q[0] + 12, q[1] - 12, { size: 15, font: DFONT, color });
  };

  const build = (): Step[] => {
    const W = s.w;
    const H = s.h;
    if (!pts.length) {
      if (mode === 'anglebisector') pts = [[W * 0.28, H * 0.72], [W * 0.78, H * 0.72], [W * 0.62, H * 0.2]];
      else if (mode === 'centroid') pts = [[W * 0.22, H * 0.78], [W * 0.8, H * 0.72], [W * 0.45, H * 0.16]];
      else pts = [[W * 0.32, H * 0.6], [W * 0.68, H * 0.6]];
    }
    if (mode === 'bisect' || mode === 'equilateral') {
      const [A, B] = pts;
      const r = mode === 'equilateral' ? dist(A, B) : dist(A, B) * 0.72;
      const I = circInt(A, r, B, r);
      const base = (k: number) => {
        seg(A, B, 1, C.text, 3);
        dot(A, 'A');
        dot(B, 'B');
        void k;
      };
      if (mode === 'equilateral') {
        const Cc = I[0];
        return [
          { text: 'Start with segment AB.', draw: () => base(1) },
          { text: 'Compass at **A**, radius AB: draw an arc.', draw: (k) => (base(1), arc(A, r, -Math.PI * 0.7, -Math.PI * 0.05, k)) },
          { text: 'Compass at **B**, same radius: another arc.', draw: (k) => (base(1), arc(A, r, -Math.PI * 0.7, -Math.PI * 0.05, 1), arc(B, r, -Math.PI * 0.95, -Math.PI * 0.3, k, C.pink)) },
          { text: 'Join A and B to the crossing point **C**.', draw: (k) => (base(1), arc(A, r, -Math.PI * 0.7, -Math.PI * 0.05, 1), arc(B, r, -Math.PI * 0.95, -Math.PI * 0.3, 1, C.pink), Cc && (seg(A, Cc, k), seg(B, Cc, k), dot(Cc, 'C', C.gold))) },
        ];
      }
      const M: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      return [
        { text: 'Start with segment AB.', draw: () => base(1) },
        { text: 'Compass at **A**, radius more than half of AB: draw a big arc.', draw: (k) => (base(1), arc(A, r, -Math.PI / 2.2, Math.PI / 2.2, k)) },
        { text: 'Same radius, compass at **B**: draw another arc.', draw: (k) => (base(1), arc(A, r, -Math.PI / 2.2, Math.PI / 2.2, 1), arc(B, r, Math.PI - Math.PI / 2.2, Math.PI + Math.PI / 2.2, k, C.pink)) },
        {
          text: 'Join the two crossings: the **perpendicular bisector** through midpoint **M**.',
          draw: (k) => {
            base(1);
            arc(A, r, -Math.PI / 2.2, Math.PI / 2.2, 1);
            arc(B, r, Math.PI - Math.PI / 2.2, Math.PI + Math.PI / 2.2, 1, C.pink);
            if (I.length === 2) {
              seg(I[0], I[1], k);
              dot(I[0], 'P', C.gold);
              dot(I[1], 'Q', C.gold);
              if (k > 0.9) dot(M, 'M', C.green);
            }
          },
        },
      ];
    }
    if (mode === 'anglebisector') {
      const [V, A, B] = pts;
      const r = Math.min(dist(V, A), dist(V, B)) * 0.45;
      const ua = Math.atan2(A[1] - V[1], A[0] - V[0]);
      const ub = Math.atan2(B[1] - V[1], B[0] - V[0]);
      const P1: Pt = [V[0] + r * Math.cos(ua), V[1] + r * Math.sin(ua)];
      const Q1: Pt = [V[0] + r * Math.cos(ub), V[1] + r * Math.sin(ub)];
      const r2 = dist(P1, Q1) * 0.8;
      const I = circInt(P1, r2, Q1, r2);
      const R = I.sort((x, y) => dist(y, V) - dist(x, V))[0];
      const base = () => {
        seg(V, A, 1, C.text);
        seg(V, B, 1, C.text);
        dot(V, 'V');
      };
      return [
        { text: 'Start with an angle at vertex V.', draw: base },
        { text: 'Arc from **V** crossing both rays at P and Q.', draw: (k) => (base(), arc(V, r, Math.min(ua, ub) - 0.15, Math.max(ua, ub) + 0.15, k), k > 0.9 && (dot(P1, 'P', C.cyan), dot(Q1, 'Q', C.cyan))) },
        {
          text: 'Equal arcs from **P** and **Q** cross at R.',
          draw: (k) => {
            base();
            arc(V, r, Math.min(ua, ub) - 0.15, Math.max(ua, ub) + 0.15, 1);
            dot(P1, 'P', C.cyan);
            dot(Q1, 'Q', C.cyan);
            const mid = (ua + ub) / 2;
            arc(P1, r2, mid - 0.9, mid + 0.4, k, C.pink);
            arc(Q1, r2, mid - 0.4, mid + 0.9, k, C.pink);
          },
        },
        {
          text: 'Ray **VR** bisects the angle (congruent triangles VPR and VQR by SSS).',
          draw: (k) => {
            base();
            arc(V, r, Math.min(ua, ub) - 0.15, Math.max(ua, ub) + 0.15, 1);
            const mid = (ua + ub) / 2;
            arc(P1, r2, mid - 0.9, mid + 0.4, 1, C.pink);
            arc(Q1, r2, mid - 0.4, mid + 0.9, 1, C.pink);
            if (R) {
              const far: Pt = [V[0] + (R[0] - V[0]) * 2.4, V[1] + (R[1] - V[1]) * 2.4];
              seg(V, far, k);
              dot(R, 'R', C.gold);
            }
          },
        },
      ];
    }
    // centroid: medians
    const [A, B, Cc] = pts;
    const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const Ma = mid(B, Cc);
    const Mb = mid(A, Cc);
    const Mc = mid(A, B);
    const G: Pt = [(A[0] + B[0] + Cc[0]) / 3, (A[1] + B[1] + Cc[1]) / 3];
    const tri = () => {
      s.poly([A, B, Cc], { fill: 'rgba(96,165,250,.18)', stroke: C.text, lw: 2.5 });
      dot(A, 'A');
      dot(B, 'B');
      dot(Cc, 'C');
    };
    return [
      { text: 'A triangle. Drag its corners anytime.', draw: tri },
      { text: 'Mark the **midpoint** of each side.', draw: (k) => (tri(), k > 0.3 && dot(Ma, '', C.cyan), k > 0.6 && dot(Mb, '', C.cyan), k > 0.9 && dot(Mc, '', C.cyan)) },
      { text: 'Draw each **median**: vertex to opposite midpoint.', draw: (k) => (tri(), dot(Ma, '', C.cyan), dot(Mb, '', C.cyan), dot(Mc, '', C.cyan), seg(A, Ma, k, C.pink, 2), seg(B, Mb, k, C.pink, 2), seg(Cc, Mc, k, C.pink, 2)) },
      {
        text: 'All three meet at the **centroid G**, the balance point, ⅔ of the way down each median.',
        draw: () => {
          tri();
          seg(A, Ma, 1, C.pink, 2);
          seg(B, Mb, 1, C.pink, 2);
          seg(Cc, Mc, 1, C.pink, 2);
          dot(G, 'G', C.gold);
          readout.set(`$AG : GM_a = ${nfmt(dist(A, G) / dist(G, Ma), 2)} : 1$`);
        },
      },
    ];
  };

  const keep = (x: number, y: number): Pt => [Math.max(10, Math.min(s.w - 10, x)), Math.max(10, Math.min(s.h - 10, y))];
  s.pointer({
    down: (x, y) => (drag = pts.findIndex((q) => dist(q, [x, y]) < hitR(20))),
    move: (x, y) => {
      // A finger snaps the point to a 10 px grid.
      if (drag >= 0 && s.dragging) pts[drag] = keep(snapTo(x, 1, 10), snapTo(y, 1, 10));
    },
    up: () => (drag = -1),
  });
  const names = mode === 'anglebisector' ? ['V', 'A', 'B'] : mode === 'centroid' ? ['A', 'B', 'C'] : ['A', 'B'];
  keys(
    s,
    names.map((nm, i) => ({
      kind: 'point' as const,
      name: `Point ${nm}`,
      text: () => (pts[i] ? `${Math.round((100 * pts[i][0]) / Math.max(1, s.w))}% across, ${Math.round((100 * pts[i][1]) / Math.max(1, s.h))}% down` : ''),
      nudge: (dx: number, dy: number, big: boolean) => {
        if (!pts[i]) return;
        const k = big ? 30 : 6;
        pts[i] = keep(pts[i][0] + dx * k, pts[i][1] - dy * k);
      },
      at: () => (pts[i] ? [pts[i][0], pts[i][1]] : null),
    })),
  );
  ui.button(controls, '◀', () => ((step = Math.max(0, step - 1)), (prog = 1))).setAttribute('aria-label', 'Previous step');
  ui.button(controls, 'Next step ▶', () => {
    const n = build().length;
    if (step < n - 1) {
      step++;
      prog = 0;
      sfx.pop();
    }
  }, 'primary');
  ui.button(controls, '⏯ Auto', () => ((auto = !auto), (step = auto ? 0 : step), (prog = 0)));
  ui.button(controls, '↺', () => ((pts = []), (step = 0), (prog = 0))).setAttribute('aria-label', 'Start again');
  let autoT = 0;
  s.draw = (t, dt) => {
    const steps = build();
    prog = Math.min(1, prog + dt * 0.8);
    if (auto) {
      autoT += dt;
      if (prog >= 1 && autoT > 1.4) {
        autoT = 0;
        if (step < steps.length - 1) {
          step++;
          prog = 0;
          sfx.pop();
        } else auto = false;
      }
    }
    if (mode !== 'centroid' || step < 3) readout.set(`Step **${step + 1}** of ${steps.length}`);
    steps[Math.min(step, steps.length - 1)].draw(prog);
    note.set(steps[Math.min(step, steps.length - 1)].text);
    say.set(`Step ${step + 1} of ${steps.length}: ${steps[Math.min(step, steps.length - 1)].text}`);
  };
  return () => s.destroy();
};

export default widget;
