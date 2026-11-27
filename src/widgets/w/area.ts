/** Area & perimeter lab: resize rectangles, walk the perimeter, and cut-and-rearrange proofs for triangles, parallelograms, trapezoids and circles. */
import { Surface, Plot, frame, ui, C, DFONT, approach, nfmt, answer, gridSizer, SPECS, type Widget, type AnswerCtx, type AnswerHandle, keys, handleR } from '../kit';
import { sfx } from '../../core/audio';
import { type States, type TaskOf } from '../answers';

/** Answer mode `build`: draw a rectangle of unit squares (drag the corner, tap a square, the buttons or the arrow keys). Side lengths are labelled; area and perimeter are not shown. */
function buildMode(host: HTMLElement, a: AnswerCtx, color: string): AnswerHandle<States['rect']> {
  const t = a.task as TaskOf<'rect'>;
  const spec = SPECS.rect;
  const root = answer.root(host, a.big, 'aw-rect');
  const st0 = spec.start(t);
  const live = answer.live(root);
  let locked = () => false;
  const report = (rows: number, cols: number) => {
    sfx.tick();
    live.set(spec.say(t, { w: cols, h: rows }));
    a.change({ w: cols, h: rows });
  };
  const unit = (n: number) => `${n} unit${n === 1 ? '' : 's'}`;
  const g = gridSizer(root, { max: t.max, rows: st0.h, cols: st0.w, cell: 'square', color, big: a.big, labels: (r, c) => [unit(c), unit(r)], change: report, locked: () => locked() });
  const h = answer.handle<States['rect']>({ get: () => ({ w: g.get()[1], h: g.get()[0] }), set: (s) => g.set(s.h, s.w), destroy: () => root.remove(), onLock: () => root.classList.add('locked') });
  locked = h.locked;
  const step = (dr: number, dc: number) => () => !locked() && g.set(g.get()[0] + dr, g.get()[1] + dc);
  answer.buttons(root, [
    { label: '− width', aria: 'Make it 1 unit narrower', on: step(0, -1) },
    { label: '+ width', aria: 'Make it 1 unit wider', on: step(0, 1) },
    { label: '− height', aria: 'Make it 1 unit shorter', on: step(-1, 0) },
    { label: '+ height', aria: 'Make it 1 unit taller', on: step(1, 0) },
  ]);
  answer.help(root, spec.help(t, a.big));
  live.set(spec.say(t, st0));
  return h.handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return buildMode(host, ctx.answer, ctx.color);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'rect';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'rect' || mode === 'perimeter') {
    let w: number = p.w ?? 6;
    let hh: number = p.h ?? 4;
    const fixP = !!p.fixP;
    const P0 = 2 * (w + hh);
    let ant = 0;
    let fill = 0;
    const history: [number, number][] = [];
    const ws = ui.slider(controls, { label: 'Width', min: 1, max: fixP ? P0 / 2 - 1 : 14, value: w, onInput: (v) => ((w = v), fixP && (hh = P0 / 2 - v), sfx.tick()) });
    const hs = fixP ? null : ui.slider(controls, { label: 'Height', min: 1, max: 10, value: hh, onInput: (v) => ((hh = v), sfx.tick()) });
    let geo = { x0: 0, y0: 0, c: 1 };
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        const nw = Math.max(1, Math.min(fixP ? P0 / 2 - 1 : 14, Math.round((x - geo.x0) / geo.c)));
        const nh = Math.max(1, Math.min(10, Math.round((y - geo.y0) / geo.c)));
        if (nw !== w || (!fixP && nh !== hh)) {
          w = nw;
          if (fixP) hh = P0 / 2 - nw;
          else hh = nh;
          ws.set(w);
          hs?.set(hh);
          sfx.tick();
        }
      },
    });
    const maxW0 = fixP ? P0 / 2 - 1 : 14;
    keys(s, [
      {
        kind: 'point',
        name: 'Gold corner',
        text: () => `${w} wide and ${hh} tall: area ${w * hh}, perimeter ${2 * (w + hh)}`,
        nudge: (dx, dy, big) => {
          const k = big ? 3 : 1;
          w = Math.max(1, Math.min(maxW0, w + dx * k));
          if (fixP) hh = P0 / 2 - w;
          else hh = Math.max(1, Math.min(10, hh - dy * k));
          ws.set(w);
          hs?.set(hh);
          sfx.tick();
        },
        at: () => [geo.x0 + w * geo.c, geo.y0 + hh * geo.c],
      },
    ]);
    s.draw = (t, dt) => {
      const maxW = fixP ? P0 / 2 : 14;
      const c = Math.min((s.w - (fixP ? 260 : 100)) / maxW, (s.h - 90) / Math.max(10, hh), 44);
      const x0 = 50;
      const y0 = 50;
      geo = { x0, y0, c };
      // background grid
      for (let i = 0; i <= maxW; i++) s.line(x0 + i * c, y0, x0 + i * c, y0 + 10 * c, 'rgba(150,170,255,.08)', 1);
      for (let j = 0; j <= 10; j++) s.line(x0, y0 + j * c, x0 + maxW * c, y0 + j * c, 'rgba(150,170,255,.08)', 1);
      fill = approach(fill, w * hh, dt, 5);
      for (let k = 0; k < w * hh; k++) {
        const a = Math.max(0, Math.min(1, fill - k));
        s.rect(x0 + (k % w) * c + 2, y0 + Math.floor(k / w) * c + 2, c - 4, c - 4, { fill: `rgba(96,165,250,${0.15 + 0.4 * a})`, r: 3 });
      }
      s.rect(x0, y0, w * c, hh * c, { stroke: C.white, lw: 3 });
      s.circle(x0 + w * c, y0 + hh * c, handleR(9), { fill: C.gold, glow: C.gold });
      if (mode === 'perimeter') {
        const P = 2 * (w + hh);
        ant = (ant + dt * 2.2) % P;
        const pts: [number, number][] = [
          [0, 0],
          [w, 0],
          [w, hh],
          [0, hh],
        ];
        let d = ant;
        let pos: [number, number] = [0, 0];
        const lens = [w, hh, w, hh];
        for (let i = 0; i < 4; i++) {
          if (d <= lens[i]) {
            const a = pts[i];
            const b = pts[(i + 1) % 4];
            pos = [a[0] + ((b[0] - a[0]) * d) / lens[i], a[1] + ((b[1] - a[1]) * d) / lens[i]];
            break;
          }
          d -= lens[i];
        }
        s.glyph('🐜', x0 + pos[0] * c, y0 + pos[1] * c, 24);
        s.text(`${w}`, x0 + (w * c) / 2, y0 - 14, { size: 15, font: DFONT, color: C.gold });
        s.text(`${hh}`, x0 + w * c + 18, y0 + (hh * c) / 2, { size: 15, font: DFONT, color: C.gold });
      }
      if (fixP) {
        const key = `${w}`;
        if (!history.some(([a]) => String(a) === key)) history.push([w, w * hh]);
        const gx = s.w - 190;
        const gy = s.h - 40;
        s.text('area vs width', gx + 75, 40, { size: 12, color: C.dim });
        const maxA = (P0 / 4) ** 2;
        for (const [ww, A] of history) {
          const bx = gx + ((ww - 1) / (P0 / 2 - 2)) * 150;
          const bh = (A / maxA) * (s.h - 120);
          s.rect(bx - 5, gy - bh, 10, bh, { fill: ww === w ? C.gold : 'rgba(252,211,77,.35)', r: 3 });
        }
      }
      readout.set(`Area $= ${w} \\times ${hh} = ${w * hh}$ · Perimeter $= 2(${w} + ${hh}) = ${2 * (w + hh)}$`);
      note.set(fixP ? `Same fence (perimeter **${P0}**), different gardens. The squarest one has the **most** area!` : mode === 'perimeter' ? 'The ant walks the **perimeter** (distance around). The blue squares are the **area** (space inside).' : 'Drag the gold corner. Area counts the unit squares inside: rows × columns.');
    };
    return () => s.destroy();
  }

  if (mode === 'circle') {
    let n = 12;
    let k = 0;
    let target = 0;
    const R = 1;
    ui.slider(controls, { label: 'Slices', min: 4, max: 48, step: 2, value: n, onInput: (v) => (n = v) });
    ui.button(controls, '🍕 Rearrange', () => ((target = target ? 0 : 1), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      k = approach(k, target, dt, 2.5);
      const scale = Math.min(s.w / 8, s.h / 3.4);
      const ox = s.w / 2;
      const oy = s.h / 2 + 10;
      const ang = (Math.PI * 2) / n;
      const arc = (2 * Math.PI * R) / n; // arc length of one slice
      for (let i = 0; i < n; i++) {
        const a0 = i * ang - Math.PI / 2; // start angle in the whole circle
        // rearranged strip of length πR: even slices point their tip down, odd slices point up
        const kk = Math.floor(i / 2);
        const tipDown = i % 2 === 0;
        const ax = -Math.PI * R * 0.5 + (tipDown ? kk + 0.5 : kk + 1) * arc;
        const cxR = ox + ax * scale;
        const cyR = tipDown ? oy + R * scale * 0.5 : oy - R * scale * 0.5;
        const rot = tipDown ? -Math.PI / 2 - ang / 2 : Math.PI / 2 - ang / 2;
        const cx = ox + (cxR - ox) * k;
        const cy = oy + (cyR - oy) * k;
        const start = a0 + (rot - a0) * k;
        s.g.beginPath();
        s.g.moveTo(cx, cy);
        s.g.arc(cx, cy, R * scale, start, start + ang);
        s.g.closePath();
        s.g.fillStyle = i % 2 ? 'rgba(251,146,60,.75)' : 'rgba(252,211,77,.8)';
        s.g.fill();
        s.g.strokeStyle = '#0a0f2b';
        s.g.lineWidth = 1.5;
        s.g.stroke();
      }
      readout.set(k > 0.5 ? '$A \\approx \\underbrace{\\pi r}_{\\text{base}} \\times \\underbrace{r}_{\\text{height}} = \\pi r^2$' : '$A = \\pi r^2$');
      note.set(k > 0.5 ? `The slices form a near-rectangle: base = **half the circumference** (πr), height = **r**. More slices → straighter edges.` : 'Cut the circle into equal slices, then press **Rearrange**.');
    };
    return () => s.destroy();
  }

  // triangle / parallelogram / trapezoid on a coordinate grid
  const pl = new Plot(s, { x0: -1, x1: 11, y0: -1, y1: 7 }, { equal: true });
  let shear = 2;
  let anim = 0;
  let target = 0;
  const b = 6;
  const hgt = 4;
  const b2 = 3;
  ui.slider(controls, { label: 'Slant', min: -3, max: 6, step: 0.5, value: shear, onInput: (v) => (shear = v) });
  ui.button(controls, mode === 'parallelogram' ? '✂️ Cut & slide' : '⧉ Double it', () => ((target = target ? 0 : 1), sfx.whoosh()), 'primary');
  s.draw = (t, dt) => {
    anim = approach(anim, target, dt, 2.5);
    pl.fit();
    pl.grid(1);
    if (mode === 'parallelogram') {
      // parallelogram (0,0) (b,0) (b+shear,h) (shear,h); cut triangle at left slides right by b
      const tri: [number, number][] = [
        [0, 0],
        [shear, hgt],
        [shear, 0],
      ];
      const off = anim * b;
      pl.polygon([[shear, 0], [b, 0], [b + shear, hgt], [shear, hgt]], { fill: 'rgba(96,165,250,.45)', stroke: C.blue, lw: 2 });
      pl.polygon(tri.map(([x, y]) => [x + off, y] as [number, number]), { fill: 'rgba(252,211,77,.6)', stroke: C.gold, lw: 2 });
      pl.seg(shear, 0, shear, hgt, C.white, 2, [6, 5]);
      readout.set(`$A = bh = ${b} \\times ${hgt} = ${b * hgt}$`);
      note.set(anim > 0.5 ? 'The cut-off triangle slides over: a **rectangle** with the same base and height!' : 'Cut along the dashed height and slide the gold triangle to the other side.');
    } else if (mode === 'triangle') {
      const tri: [number, number][] = [
        [0, 0],
        [b, 0],
        [shear, hgt],
      ];
      pl.polygon(tri, { fill: 'rgba(52,211,153,.5)', stroke: C.green, lw: 2.5 });
      if (anim > 0.02) {
        const copy: [number, number][] = [
          [b, 0],
          [b + shear, hgt],
          [shear, hgt],
        ];
        pl.polygon(copy, { fill: `rgba(244,114,182,${0.5 * anim})`, stroke: C.pink, lw: 2 });
      }
      pl.seg(shear, 0, shear, hgt, C.gold, 2, [6, 5]);
      pl.label(b / 2, -0.5, `b = ${b}`, { color: C.gold });
      pl.label(shear + 0.6, hgt / 2, `h = ${hgt}`, { color: C.gold });
      readout.set(`$A = \\tfrac12 bh = \\tfrac12 \\times ${b} \\times ${hgt} = ${(b * hgt) / 2}$`);
      note.set(anim > 0.5 ? 'Two copies make a **parallelogram** of area $bh$, so one triangle is **half**.' : 'Drag the slant: the apex moves but base and height stay, so the **area never changes**!');
    } else {
      // trapezoid with bases b (bottom) and b2 (top)
      const tz: [number, number][] = [
        [0, 0],
        [b, 0],
        [shear + b2, hgt],
        [shear, hgt],
      ];
      pl.polygon(tz, { fill: 'rgba(167,139,250,.5)', stroke: C.violet, lw: 2.5 });
      if (anim > 0.02) {
        // a copy rotated 180° and placed alongside forms a parallelogram with base b₁ + b₂
        const rc: [number, number][] = [
          [b, 0],
          [b + b2, 0],
          [shear + b2 + b, hgt],
          [shear + b2, hgt],
        ];
        pl.polygon(rc, { fill: `rgba(244,114,182,${0.5 * anim})`, stroke: C.pink, lw: 2 });
      }
      pl.label(b / 2, -0.5, `b₁ = ${b}`, { color: C.gold });
      pl.label(shear + b2 / 2, hgt + 0.5, `b₂ = ${b2}`, { color: C.gold });
      readout.set(`$A = \\tfrac12 (b_1 + b_2) h = \\tfrac12 (${b} + ${b2}) \\times ${hgt} = ${((b + b2) * hgt) / 2}$`);
      note.set(anim > 0.5 ? `Two trapezoids make a parallelogram with base $b_1 + b_2 = ${b + b2}$, so one trapezoid is half of $${(b + b2) * hgt}$.` : 'Press **Double it** to see why the formula has $b_1 + b_2$.');
    }
  };
  return () => s.destroy();
};

export default widget;
