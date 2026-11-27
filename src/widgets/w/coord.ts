/** Coordinate plane: plot points, quadrants & reflections, treasure hunt, distance (hidden right triangle), midpoint & slope. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, keys, plotKey, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { sparks } from '../../core/fx';
import { Frac } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'plot';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const firstQuad = mode === 'plot' || mode === 'treasure';
  const pl = new Plot(s, firstQuad ? { x0: -0.5, x1: 10.5, y0: -0.5, y1: 10.5 } : { x0: -10.5, x1: 10.5, y0: -10.5, y1: 10.5 }, { equal: true, pad: 24 });
  const snap = (v: number) => Math.round(v);

  if (mode === 'plot' || mode === 'quadrants' || mode === 'treasure') {
    const pts: [number, number][] = [];
    let mirror: [number, number] | null = null;
    let treasure: [number, number] = [Math.floor(Math.random() * 11), Math.floor(Math.random() * 11)];
    let tries = 0;
    let found = false;
    let last: [number, number] | null = null;
    /** Plot a point (or dig, in the treasure hunt) at grid point `q`. */
    const plotAt = (q: [number, number]) => {
        if (Math.abs(q[0]) > 10 || Math.abs(q[1]) > 10 || (firstQuad && (q[0] < 0 || q[1] < 0))) return;
        sfx.pop();
        if (mode === 'treasure') {
          if (found) return;
          tries++;
          last = q;
          if (q[0] === treasure[0] && q[1] === treasure[1]) {
            found = true;
            sfx.correct(5);
            const r = s.canvas.getBoundingClientRect();
            sparks(r.left + pl.X(q[0]), r.top + pl.Y(q[1]), '#fcd34d', 40);
          }
          return;
        }
        pts.push(q);
        if (pts.length > 6) pts.shift();
        mirror = null;
    };
    s.pointer({ down: (x, y) => plotAt([snap(pl.ix(x)), snap(pl.iy(y))]) });
    // Keyboard: a cursor on the grid; Space plots (or digs) where it is.
    const cur: [number, number] = firstQuad ? [5, 5] : [0, 0];
    const lo = firstQuad ? 0 : -10;
    keys(
      s,
      [
        {
          ...plotKey(pl, {
            name: mode === 'treasure' ? 'Dig spot' : 'Cursor',
            get: () => cur,
            set: ([x, y]) => ((cur[0] = Math.max(lo, Math.min(10, Math.round(x)))), (cur[1] = Math.max(lo, Math.min(10, Math.round(y))))),
            step: 1,
            big: 5,
          }),
          text: () => `(${cur[0]}, ${cur[1]}): Space ${mode === 'treasure' ? 'digs' : 'plots a point'} here`,
          press: () => plotAt([cur[0], cur[1]]),
        },
      ],
      { hint: `Arrow keys move the cursor one square (Shift: 5); Space ${mode === 'treasure' ? 'digs there' : 'plots a point there'}.` },
    );
    if (mode === 'quadrants') {
      ui.button(controls, '🪞 Reflect over x-axis', () => {
        const q = pts[pts.length - 1];
        if (q) ((mirror = [q[0], -q[1]]), sfx.whoosh());
      });
      ui.button(controls, '🪞 Reflect over y-axis', () => {
        const q = pts[pts.length - 1];
        if (q) ((mirror = [-q[0], q[1]]), sfx.whoosh());
      });
    }
    if (mode === 'treasure') ui.button(controls, '🗺️ New treasure', () => ((treasure = [Math.floor(Math.random() * 11), Math.floor(Math.random() * 11)]), (tries = 0), (found = false), (last = null)), 'primary');
    ui.button(controls, '🧹 Clear', () => ((pts.length = 0), (mirror = null)));
    s.draw = () => {
      pl.fit();
      if (mode === 'quadrants') {
        const q = [
          ['I (+, +)', 5, 5],
          ['II (−, +)', -5, 5],
          ['III (−, −)', -5, -5],
          ['IV (+, −)', 5, -5],
        ] as [string, number, number][];
        q.forEach(([lab, x, y]) => pl.label(x, y, lab, { color: 'rgba(200,210,255,.25)', size: 18 }));
      }
      pl.grid(1);
      pl.axes({ step: firstQuad ? 1 : 2 });
      if (mode === 'treasure') {
        if (last) {
          pl.pt(last[0], last[1], found ? C.gold : C.pink, 8, `(${last[0]}, ${last[1]})`);
          if (!found) {
            const dx = treasure[0] - last[0];
            const dy = treasure[1] - last[1];
            pl.vec(last[0], last[1], last[0] + Math.sign(dx) * Math.min(1.5, Math.abs(dx)), last[1] + Math.sign(dy) * Math.min(1.5, Math.abs(dy)), C.gold, 2);
          }
        }
        if (found) s.glyph('💎', pl.X(treasure[0]), pl.Y(treasure[1]) - 4, 32);
        const dx = last ? treasure[0] - last[0] : 0;
        const dy = last ? treasure[1] - last[1] : 0;
        readout.set(found ? `💎 Found at **(${treasure[0]}, ${treasure[1]})** in ${tries} tries!` : last ? `Hint: go **${Math.abs(dx)} ${dx >= 0 ? 'right' : 'left'}** and **${Math.abs(dy)} ${dy >= 0 ? 'up' : 'down'}**` : 'Click a point to dig!');
        note.set('A hidden gem is buried at a grid point. Read each hint: first number **across**, second **up**.');
        return;
      }
      pts.forEach((q, i) => pl.pt(q[0], q[1], i === pts.length - 1 ? C.gold : ctx.color, 7, `(${q[0]}, ${q[1]})`));
      if (mirror && pts.length) {
        const q = pts[pts.length - 1];
        pl.seg(q[0], q[1], mirror[0], mirror[1], C.faint, 1.5, [5, 5]);
        pl.pt(mirror[0], mirror[1], C.pink, 7, `(${mirror[0]}, ${mirror[1]})`);
      }
      // crosshair
      if (s.mx >= 0) {
        const x = snap(pl.ix(s.mx));
        const y = snap(pl.iy(s.my));
        s.circle(pl.X(x), pl.Y(y), 5, { stroke: C.white, lw: 1.5 });
        s.text(`(${x}, ${y})`, pl.X(x) + 26, pl.Y(y) - 12, { size: 12, color: C.dim });
      }
      const q = pts[pts.length - 1];
      const quad = q ? (q[0] === 0 || q[1] === 0 ? 'on an axis' : q[0] > 0 ? (q[1] > 0 ? 'Quadrant I' : 'Quadrant IV') : q[1] > 0 ? 'Quadrant II' : 'Quadrant III') : '';
      readout.set(q ? `**(${q[0]}, ${q[1]})** ${mode === 'quadrants' ? '· ' + quad : ''}` : 'Click to plot a point');
      note.set(mode === 'quadrants' ? 'Signs tell direction. Reflecting over an axis **flips one sign**.' : '**Across** first (x), then **up** (y).');
    };
    return () => s.destroy();
  }

  // distance & midpoint: two draggable points
  const P: [number, number][] = [
    [-4, -2],
    [5, 6],
  ];
  let drag = -1;
  s.pointer({
    down: (x, y) => (drag = P.findIndex((q) => pl.near(x, y, q[0], q[1], 22))),
    move: (x, y) => {
      if (drag >= 0 && s.dragging) {
        const nx = Math.max(-10, Math.min(10, snap(pl.ix(x))));
        const ny = Math.max(-10, Math.min(10, snap(pl.iy(y))));
        if (nx !== P[drag][0] || ny !== P[drag][1]) sfx.tick();
        P[drag] = [nx, ny];
      }
    },
    up: () => (drag = -1),
  });
  keys(
    s,
    ['A', 'B'].map((nm, i) =>
      plotKey(pl, {
        name: `Point ${nm}`,
        get: () => P[i],
        set: ([x, y]) => (P[i] = [Math.max(-10, Math.min(10, Math.round(x))), Math.max(-10, Math.min(10, Math.round(y)))]),
        step: 1,
        big: 4,
      }),
    ),
  );
  s.draw = () => {
    pl.fit();
    pl.grid(1);
    pl.axes({ step: 2 });
    const [[x1, y1], [x2, y2]] = P;
    if (mode === 'distance') {
      pl.polygon([[x1, y1], [x2, y1], [x2, y2]], { fill: 'rgba(252,211,77,.12)' });
      pl.seg(x1, y1, x2, y1, C.cyan, 3);
      pl.seg(x2, y1, x2, y2, C.pink, 3);
      pl.label((x1 + x2) / 2, y1, `Δx = ${Math.abs(x2 - x1)}`, { dy: 16, color: C.cyan });
      pl.label(x2, (y1 + y2) / 2, `Δy = ${Math.abs(y2 - y1)}`, { dx: 34, color: C.pink });
    }
    pl.seg(x1, y1, x2, y2, C.gold, 4);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    if (mode === 'midpoint') pl.pt(mx, my, C.green, 8, `M(${nfmt(mx)}, ${nfmt(my)})`);
    pl.pt(x1, y1, ctx.color, 10, `A(${x1}, ${y1})`);
    pl.pt(x2, y2, ctx.color, 10, `B(${x2}, ${y2})`);
    const d = Math.hypot(x2 - x1, y2 - y1);
    const d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (mode === 'distance') {
      readout.set(`$d = \\sqrt{${Math.abs(x2 - x1)}^2 + ${Math.abs(y2 - y1)}^2} = \\sqrt{${d2}} ${Number.isInteger(d) ? '=' : '\\approx'} ${nfmt(d, 2)}$`);
      note.set('Drag A and B. The slanted segment is the **hypotenuse** of a right triangle.');
    } else {
      const m = x2 === x1 ? null : new Frac(y2 - y1, x2 - x1);
      readout.set(`$M = \\left(\\tfrac{${x1} + ${x2}}{2}, \\tfrac{${y1} + ${y2}}{2}\\right) = (${nfmt(mx)}, ${nfmt(my)})$ · slope $${m ? m.tex() : '\\text{undefined}'}$`);
      note.set('The midpoint **averages** the coordinates. Drag the endpoints.');
    }
  };
  return () => s.destroy();
};

export default widget;
