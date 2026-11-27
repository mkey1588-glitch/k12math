/** Shape studio: identify attributes, regular polygons & angle sums, live quadrilateral classifier, lines of symmetry. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, PALETTE, type Widget, keys, hitR, handleR } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];
const regular = (n: number, cx: number, cy: number, r: number, rot = -Math.PI / 2): Pt[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(rot + (i / n) * Math.PI * 2), cy + r * Math.sin(rot + (i / n) * Math.PI * 2)]);
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'identify';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'identify') {
    const kinds = [
      { name: 'triangle', n: 3 },
      { name: 'square', n: 4 },
      { name: 'rectangle', n: 4 },
      { name: 'pentagon', n: 5 },
      { name: 'hexagon', n: 6 },
      { name: 'circle', n: 0 },
    ];
    let sel = -1;
    let selT = 0;
    let spin = 0;
    let spinT = 0;
    const shapePts = (k: number, cx: number, cy: number, r: number, rot: number): Pt[] => {
      const nm = kinds[k].name;
      if (nm === 'rectangle') {
        const pts: Pt[] = [[-1.3, -0.7], [1.3, -0.7], [1.3, 0.7], [-1.3, 0.7]];
        return pts.map(([x, y]) => [cx + r * 0.75 * (x * Math.cos(rot) - y * Math.sin(rot)), cy + r * 0.75 * (x * Math.sin(rot) + y * Math.cos(rot))]);
      }
      if (nm === 'square') return regular(4, cx, cy, r, rot + Math.PI / 4);
      return regular(kinds[k].n, cx, cy, r, rot - Math.PI / 2);
    };
    const pos = (k: number) => [s.w * (0.18 + (k % 3) * 0.32), s.h * (k < 3 ? 0.3 : 0.72)] as Pt;
    s.pointer({
      down: (x, y) => {
        const k = kinds.findIndex((_, i) => dist(pos(i), [x, y]) < Math.min(s.w, s.h) * 0.16);
        if (k >= 0) {
          sel = k;
          selT = 0;
          sfx.select();
        }
      },
    });
    keys(
      s,
      [
        {
          kind: 'point',
          name: 'Chosen shape',
          text: () => (sel < 0 ? 'none yet' : kinds[sel].n ? `${kinds[sel].name}: ${kinds[sel].n} sides, ${kinds[sel].n} corners` : 'circle: round, no sides, no corners'),
          nudge: (dx, dy) => {
            const cur = Math.max(0, sel);
            const col = Math.max(0, Math.min(2, (cur % 3) + (sel < 0 ? 0 : dx)));
            const row = Math.max(0, Math.min(1, Math.floor(cur / 3) - (sel < 0 ? 0 : dy)));
            sel = row * 3 + col;
            selT = 0;
            sfx.select();
          },
          at: () => pos(Math.max(0, sel)),
        },
      ],
      { hint: 'Arrow keys choose a shape.' },
    );
    ui.button(controls, '🔄 Spin them all', () => ((spinT = spin + Math.PI / 3), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      spin = approach(spin, spinT, dt, 3);
      selT += dt;
      const r = Math.min(s.w, s.h) * 0.13;
      kinds.forEach((k, i) => {
        const [cx, cy] = pos(i);
        const color = PALETTE[i % PALETTE.length];
        const on = i === sel;
        if (k.n === 0) s.circle(cx, cy, r, { fill: color + '44', stroke: color, lw: on ? 4 : 2.5, glow: on ? color : undefined });
        else {
          const pts = shapePts(i, cx, cy, r, spin);
          s.poly(pts, { fill: color + '44', stroke: color, lw: on ? 4 : 2.5 });
          if (on) {
            const shown = Math.min(pts.length, Math.floor(selT * 2.2));
            for (let j = 0; j < shown; j++) {
              const a = pts[j];
              const b = pts[(j + 1) % pts.length];
              s.line(a[0], a[1], b[0], b[1], C.gold, 6);
              s.circle(a[0], a[1], 9, { fill: C.white, glow: C.gold });
              s.text(String(j + 1), a[0], a[1] - 18, { size: 14, font: DFONT, color: C.gold });
            }
          }
        }
        s.text(k.name, cx, cy + r + 18, { size: 14, color: on ? C.text : C.dim, font: DFONT });
      });
      if (sel >= 0) {
        const k = kinds[sel];
        readout.set(k.n ? `**${k.name}**: ${k.n} sides, ${k.n} corners` : '**circle**: round, no sides, no corners');
        note.set('Spin the shapes: turning a shape **never** changes its name.');
      } else {
        readout.set('Choose a shape');
        note.set('Tap a shape to count its **sides** and **corners**.');
      }
    };
    return () => s.destroy();
  }

  if (mode === 'polygon') {
    let n: number = p.n ?? 5;
    let tri = true;
    const names: Record<number, string> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 11: 'hendecagon', 12: 'dodecagon' };
    ui.slider(controls, { label: 'Sides', min: 3, max: 12, value: n, onInput: (v) => ((n = v), sfx.tick()) });
    ui.button(controls, '🔺 Triangles', () => (tri = !tri));
    s.draw = () => {
      const r = Math.min(s.w, s.h) * 0.36;
      const pts = regular(n, s.w / 2, s.h / 2 + 8, r);
      if (tri) for (let i = 1; i < n - 1; i++) s.poly([pts[0], pts[i], pts[i + 1]], { fill: PALETTE[i % PALETTE.length] + '40', stroke: 'rgba(255,255,255,.25)', lw: 1 });
      s.poly(pts, { stroke: ctx.color, lw: 3.5 });
      pts.forEach((q) => s.circle(q[0], q[1], 5, { fill: C.white }));
      const interior = ((n - 2) * 180) / n;
      readout.set(`Angle sum $= (n - 2) \\times 180° = ${n - 2} \\times 180° = ${(n - 2) * 180}°$`);
      note.set(`Regular **${names[n]}**: ${n} sides. From one corner, **${n - 2} triangles** fill it. Each angle = **${nfmt(interior, 1)}°**.`);
    };
    return () => s.destroy();
  }

  if (mode === 'quad') {
    let pts: Pt[] = [];
    let drag = -1;
    const reset = (kind: string) => {
      const W = s.w;
      const H = s.h;
      const cx = W / 2;
      const cy = H / 2 + 10;
      const a = Math.min(W, H) * 0.25;
      const sets: Record<string, Pt[]> = {
        square: [[cx - a, cy - a], [cx + a, cy - a], [cx + a, cy + a], [cx - a, cy + a]],
        rectangle: [[cx - a * 1.5, cy - a * 0.8], [cx + a * 1.5, cy - a * 0.8], [cx + a * 1.5, cy + a * 0.8], [cx - a * 1.5, cy + a * 0.8]],
        rhombus: [[cx, cy - a * 1.1], [cx + a * 0.8, cy], [cx, cy + a * 1.1], [cx - a * 0.8, cy]],
        parallelogram: [[cx - a, cy - a * 0.7], [cx + a * 1.4, cy - a * 0.7], [cx + a, cy + a * 0.7], [cx - a * 1.4, cy + a * 0.7]],
        trapezoid: [[cx - a * 0.7, cy - a * 0.7], [cx + a * 0.7, cy - a * 0.7], [cx + a * 1.4, cy + a * 0.7], [cx - a * 1.4, cy + a * 0.7]],
        kite: [[cx, cy - a * 1.1], [cx + a * 0.8, cy - a * 0.3], [cx, cy + a * 1.1], [cx - a * 0.8, cy - a * 0.3]],
      };
      pts = sets[kind].map((q) => [...q] as Pt);
    };
    ui.seg(controls, ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'kite'].map((k) => ({ label: k, value: k })), 'parallelogram', (v) => (reset(v), sfx.pop()));
    const snap = (v: number) => Math.round(v / 10) * 10;
    const keep = (x: number, y: number): Pt => [Math.max(10, Math.min(s.w - 10, snap(x))), Math.max(10, Math.min(s.h - 10, snap(y)))];
    s.pointer({
      down: (x, y) => (drag = pts.findIndex((q) => dist(q, [x, y]) < hitR(22))),
      move: (x, y) => {
        if (drag >= 0 && s.dragging) pts[drag] = keep(x, y);
      },
      up: () => (drag = -1),
    });
    keys(
      s,
      ['A', 'B', 'C', 'D'].map((nm, i) => ({
        kind: 'point' as const,
        name: `Corner ${nm}`,
        text: () => (pts.length ? `now a ${classify().name}` : ''),
        nudge: (dx: number, dy: number, big: boolean) => {
          if (!pts[i]) return;
          const k = big ? 40 : 10;
          pts[i] = keep(pts[i][0] + dx * k, pts[i][1] - dy * k);
        },
        at: () => (pts[i] ? [pts[i][0], pts[i][1]] : null),
      })),
    );
    const classify = () => {
      const side = pts.map((q, i) => dist(q, pts[(i + 1) % 4]));
      const vec = pts.map((q, i) => [pts[(i + 1) % 4][0] - q[0], pts[(i + 1) % 4][1] - q[1]] as Pt);
      const par = (u: Pt, v: Pt) => Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.03 * Math.hypot(...u) * Math.hypot(...v);
      const perp = (u: Pt, v: Pt) => Math.abs(u[0] * v[0] + u[1] * v[1]) < 0.03 * Math.hypot(...u) * Math.hypot(...v);
      const eq = (a: number, b: number) => Math.abs(a - b) < 0.03 * Math.max(a, b);
      const p1 = par(vec[0], vec[2]);
      const p2 = par(vec[1], vec[3]);
      const rightAll = [0, 1, 2, 3].every((i) => perp(vec[i], vec[(i + 1) % 4]));
      const allEq = side.every((x) => eq(x, side[0]));
      const kite = (eq(side[0], side[1]) && eq(side[2], side[3])) || (eq(side[1], side[2]) && eq(side[3], side[0]));
      let name = 'quadrilateral';
      if (p1 && p2) name = rightAll ? (allEq ? 'square' : 'rectangle') : allEq ? 'rhombus' : 'parallelogram';
      else if (p1 || p2) name = 'trapezoid';
      else if (kite) name = 'kite';
      return { name, side, p1, p2, rightAll, allEq, vec, perp };
    };
    let first = true;
    s.draw = (t) => {
      if (first && s.w) {
        reset('parallelogram');
        first = false;
      }
      if (!pts.length) return;
      const k = classify();
      s.poly(pts, { fill: 'rgba(96,165,250,.25)', stroke: ctx.color, lw: 3 });
      // equal-side tick marks
      k.side.forEach((len, i) => {
        const a = pts[i];
        const b = pts[(i + 1) % 4];
        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;
        const same = k.side.filter((o) => Math.abs(o - len) < 0.03 * len).length;
        if (same >= 2) {
          const nx = -(b[1] - a[1]) / len;
          const ny = (b[0] - a[0]) / len;
          s.line(mx - nx * 8, my - ny * 8, mx + nx * 8, my + ny * 8, C.gold, 3);
        }
        s.text(nfmt(len / 20, 1), mx + (-(b[1] - a[1]) / len) * -18, my + ((b[0] - a[0]) / len) * -18, { size: 11, color: C.dim });
      });
      pts.forEach((q, i) => {
        if (k.perp(k.vec[(i + 3) % 4], k.vec[i])) s.rect(q[0] - 7, q[1] - 7, 14, 14, { stroke: C.pink, lw: 2 });
        s.circle(q[0], q[1], handleR(10), { fill: C.white, stroke: ctx.color, lw: 3 });
      });
      const props = [k.p1 && k.p2 ? '2 pairs of parallel sides' : k.p1 || k.p2 ? '1 pair of parallel sides' : 'no parallel sides', k.rightAll ? '4 right angles' : '', k.allEq ? '4 equal sides' : ''].filter(Boolean);
      readout.set(`**${k.name}**`);
      note.set(`Drag the corners. ${props.join(' · ')}`);
    };
    return () => s.destroy();
  }

  // symmetry
  const figs: Record<string, { pts: Pt[]; lines: number }> = {
    square: { pts: regular(4, 0, 0, 1, Math.PI / 4), lines: 4 },
    'equilateral △': { pts: regular(3, 0, 0, 1), lines: 3 },
    rectangle: { pts: [[-1.3, -0.7], [1.3, -0.7], [1.3, 0.7], [-1.3, 0.7]], lines: 2 },
    hexagon: { pts: regular(6, 0, 0, 1, 0), lines: 6 },
    pentagon: { pts: regular(5, 0, 0, 1), lines: 5 },
    parallelogram: { pts: [[-1.2, -0.6], [0.8, -0.6], [1.2, 0.6], [-0.8, 0.6]], lines: 0 },
    heart: { pts: [[0, 0.9], [-0.9, 0.05], [-0.9, -0.45], [-0.5, -0.85], [0, -0.45], [0.5, -0.85], [0.9, -0.45], [0.9, 0.05]], lines: 1 },
  };
  let fig = 'square';
  let ang = 90;
  let fold = 0;
  const found = new Set<number>();
  ui.seg(controls, Object.keys(figs).map((k) => ({ label: k, value: k })), fig, (v) => ((fig = v), found.clear(), sfx.pop()));
  const sl = ui.slider(controls, { label: 'Fold line', min: 0, max: 179, value: ang, fmt: (v) => v + '°', onInput: (v) => (ang = v) });
  void sl;
  s.draw = (t, dt) => {
    const F = figs[fig];
    const S = Math.min(s.w, s.h) * 0.27;
    const cx = s.w / 2;
    const cy = s.h / 2 + 24;
    const pts: Pt[] = F.pts.map(([x, y]) => [cx + x * S, cy + y * S]);
    const th = (ang * Math.PI) / 180;
    const ux = Math.cos(th);
    const uy = -Math.sin(th);
    const refl = (q: Pt): Pt => {
      const dx = q[0] - cx;
      const dy = q[1] - cy;
      const d = dx * ux + dy * uy;
      return [cx + 2 * d * ux - dx, cy + 2 * d * uy - dy];
    };
    const mirrored = pts.map(refl);
    const match = mirrored.every((q) => pts.some((r) => dist(q, r) < S * 0.03));
    if (match) found.add(Math.round(ang) % 180);
    fold = approach(fold, match ? 1 : 0, dt, 4);
    s.poly(pts, { fill: match ? 'rgba(52,211,153,.35)' : 'rgba(96,165,250,.25)', stroke: match ? C.green : ctx.color, lw: 3 });
    s.poly(mirrored, { stroke: 'rgba(244,114,182,.7)', lw: 2, dash: [6, 5] });
    const L = Math.max(s.w, s.h);
    s.line(cx - ux * L, cy - uy * L, cx + ux * L, cy + uy * L, match ? C.gold : C.faint, match ? 3 : 2, [8, 6]);
    readout.set(`Lines of symmetry: **${F.lines}**`);
    note.set(match ? `✨ Symmetric! The mirror image lands exactly on itself. Found **${found.size}** of ${F.lines}.` : 'Turn the fold line. When the pink mirror image matches the shape, it’s a **line of symmetry**.');
  };
  return () => s.destroy();
};

export default widget;
