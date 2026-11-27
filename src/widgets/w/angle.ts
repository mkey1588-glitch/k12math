/** Angle lab: protractor, turns, vertical & linear pairs, parallel lines with a transversal, triangle angle sum. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, answer, keys, hitR, handleR, snapTo, SPECS, type Widget, type AnswerCtx, type AnswerHandle } from '../kit';
import { sfx } from '../../core/audio';
import type { States, TaskOf } from '../answers';

type Pt = [number, number];
const D = Math.PI / 180;

/**
 * Answer mode `make`: a protractor with a fixed arm along 0° and a moving
 * arm to drag open; buttons and arrow keys (1°, Page Up/Down 10°) move it
 * too. The angle's size is not shown: reading the protractor is the skill.
 */
function makeMode(host: HTMLElement, a: AnswerCtx, color: string): AnswerHandle<States['angle']> {
  const t = a.task as TaskOf<'angle'>;
  const spec = SPECS.angle;
  const root = answer.root(host, a.big, 'aw-angle');
  const wrap = root.appendChild(document.createElement('div'));
  wrap.className = 'aw-canvas';
  const s = new Surface(wrap);
  let deg = spec.start(t).deg;
  let shown = deg;
  const live = answer.live(root);
  const state = () => ({ deg });
  const setDeg = (v: number) => {
    const nd = Math.max(0, Math.min(180, Math.round(v)));
    if (nd === deg) return;
    deg = nd;
    if (nd % 10 === 0) sfx.tick();
    live.set(spec.say(t, state()));
    keys.sync();
    a.change(state());
  };
  const { handle, locked } = answer.handle<States['angle']>({
    get: state,
    set: (st) => setDeg(st.deg),
    destroy: () => {
      s.destroy();
      root.remove();
    },
    onLock: () => root.classList.add('locked'),
  });
  const keys = answer.slider(s.canvas, { label: 'Angle: arrow keys open and close it', small: 1, big: 10, min: 0, max: 180, value: () => deg, text: () => spec.say(t, state()), set: setDeg, locked });
  const geo = () => {
    const R = Math.max(60, Math.min(s.w / 2 - 22, s.h - 46));
    return { cx: s.w / 2, cy: s.h - 22, R };
  };
  const aim = (x: number, y: number) => {
    const { cx, cy } = geo();
    let ang = Math.atan2(cy - y, x - cx) / D;
    if (ang < -90) ang = 180;
    else if (ang < 0) ang = 0;
    setDeg(ang);
  };
  s.pointer({
    down: (x, y) => !locked() && aim(x, y),
    move: (x, y) => s.dragging && !locked() && aim(x, y),
  });
  answer.buttons(root, [
    { label: '−10°', aria: 'Close 10 degrees', on: () => !locked() && setDeg(deg - 10) },
    { label: '−1°', aria: 'Close 1 degree', on: () => !locked() && setDeg(deg - 1) },
    { label: '+1°', aria: 'Open 1 degree', on: () => !locked() && setDeg(deg + 1) },
    { label: '+10°', aria: 'Open 10 degrees', on: () => !locked() && setDeg(deg + 10) },
  ]);
  answer.help(root, spec.help(t, a.big));
  s.draw = (_t, dt) => {
    shown = approach(shown, deg, dt, 14);
    const { cx, cy, R } = geo();
    s.g.beginPath();
    s.g.arc(cx, cy, R, Math.PI, 0);
    s.g.closePath();
    s.g.fillStyle = 'rgba(255,255,255,.05)';
    s.g.fill();
    s.g.strokeStyle = C.faint;
    s.g.lineWidth = 1.5;
    s.g.stroke();
    const every = R >= 150 ? 10 : 30;
    for (let k = 0; k <= 180; k += 5) {
      const r1 = k % 10 ? R * 0.94 : R * 0.88;
      s.line(cx + Math.cos(k * D) * r1, cy - Math.sin(k * D) * r1, cx + Math.cos(k * D) * R, cy - Math.sin(k * D) * R, C.faint, k % 10 ? 1 : 2);
      if (k % every === 0) s.text(String(k), cx + Math.cos(k * D) * (R * 0.8), cy - Math.sin(k * D) * (R * 0.8), { size: R >= 150 ? 11 : 12, color: C.dim });
    }
    s.g.beginPath();
    s.g.moveTo(cx, cy);
    s.g.arc(cx, cy, R * 0.3, 0, -shown * D, true);
    s.g.closePath();
    s.g.fillStyle = color + '40';
    s.g.fill();
    s.line(cx, cy, cx + R, cy, C.text, 4);
    const ex = cx + Math.cos(shown * D) * R;
    const ey = cy - Math.sin(shown * D) * R;
    s.line(cx, cy, ex, ey, C.gold, 4);
    s.circle(ex, ey, a.big ? 15 : 12, { fill: C.gold, glow: C.gold });
    s.circle(cx, cy, 6, { fill: C.white });
  };
  live.set(spec.say(t, state()));
  return handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return makeMode(host, ctx.answer, ctx.color);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'measure';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const arcAt = (cx: number, cy: number, r: number, a0: number, a1: number, color: string, fill = true) => {
    s.g.beginPath();
    s.g.moveTo(cx, cy);
    s.g.arc(cx, cy, r, -a0, -a1, a1 > a0);
    s.g.closePath();
    if (fill) {
      s.g.fillStyle = color + '40';
      s.g.fill();
    }
    s.g.beginPath();
    s.g.arc(cx, cy, r, -a0, -a1, a1 > a0);
    s.g.strokeStyle = color;
    s.g.lineWidth = 2.5;
    s.g.stroke();
  };
  const kind = (d: number) => (d < 89.5 ? 'acute' : d < 90.5 ? 'right' : d < 179.5 ? 'obtuse' : d < 180.5 ? 'straight' : 'reflex');

  if (mode === 'measure' || mode === 'turn') {
    let deg: number = p.deg ?? 50;
    let shown = deg;
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        const cx = s.w / 2;
        const cy = s.h * 0.72;
        let a = Math.atan2(cy - y, x - cx) / D;
        if (a < 0) a += 360;
        if (mode === 'measure') a = Math.min(180, a > 270 ? 0 : a);
        // A finger snaps to 5°.
        const nd = snapTo(a, 1, 5) % (mode === 'measure' ? 181 : 361);
        if (nd !== deg) {
          deg = nd;
          if (nd % 10 === 0) sfx.tick();
        }
      },
    });
    const geo = () => {
      const cx = s.w / 2;
      const cy = mode === 'turn' ? s.h / 2 + 10 : s.h * 0.72;
      const R = Math.min(s.w * 0.4, s.h * (mode === 'turn' ? 0.38 : 0.62));
      return { cx, cy, R };
    };
    const max = mode === 'measure' ? 180 : 360;
    keys(s, [
      {
        kind: 'value',
        name: mode === 'turn' ? 'Turn' : 'Gold ray',
        min: 0,
        max,
        value: () => deg,
        text: () => `${deg} degrees, ${kind(deg)}`,
        step: (d, big) => (deg = Math.max(0, Math.min(max, deg + d * (big ? 10 : 1)))),
        home: () => (deg = 0),
        end: () => (deg = max),
        at: () => {
          const { cx, cy, R } = geo();
          return [cx + Math.cos(shown * D) * R, cy - Math.sin(shown * D) * R];
        },
      },
    ]);
    if (mode === 'turn') {
      for (const [lab, v] of [
        ['¼ turn', 90],
        ['½ turn', 180],
        ['¾ turn', 270],
        ['full turn', 360],
      ] as [string, number][])
        ui.button(controls, lab, () => ((deg = v), sfx.whoosh()));
    }
    s.draw = (t, dt) => {
      shown = approach(shown, deg, dt, 6);
      const cx = s.w / 2;
      const cy = mode === 'turn' ? s.h / 2 + 10 : s.h * 0.72;
      const R = Math.min(s.w * 0.4, s.h * (mode === 'turn' ? 0.38 : 0.62));
      if (mode === 'measure') {
        // protractor
        s.g.beginPath();
        s.g.arc(cx, cy, R, Math.PI, 0);
        s.g.closePath();
        s.g.fillStyle = 'rgba(255,255,255,.05)';
        s.g.fill();
        s.g.strokeStyle = C.faint;
        s.g.stroke();
        for (let a = 0; a <= 180; a += 5) {
          const r1 = a % 10 ? R * 0.94 : R * 0.88;
          s.line(cx + Math.cos(a * D) * r1, cy - Math.sin(a * D) * r1, cx + Math.cos(a * D) * R, cy - Math.sin(a * D) * R, C.faint, a % 10 ? 1 : 2);
          if (a % 30 === 0) s.text(String(a), cx + Math.cos(a * D) * (R * 0.8), cy - Math.sin(a * D) * (R * 0.8), { size: 12, color: C.dim });
        }
      } else s.circle(cx, cy, R, { stroke: C.faint, lw: 2 });
      arcAt(cx, cy, R * 0.32, 0, shown * D, ctx.color);
      s.line(cx, cy, cx + R, cy, C.text, 4);
      const ex = cx + Math.cos(shown * D) * R;
      const ey = cy - Math.sin(shown * D) * R;
      s.line(cx, cy, ex, ey, C.gold, 4);
      s.circle(ex, ey, handleR(11), { fill: C.gold, glow: C.gold });
      if (mode === 'turn') s.glyph('🐢', ex, ey - 22, 28);
      if (Math.abs(shown - 90) < 0.5) s.rect(cx, cy - 20, 20, 20, { stroke: C.pink, lw: 2.5 });
      s.circle(cx, cy, 6, { fill: C.white });
      const d = Math.round(shown);
      readout.set(`**${d}°** · ${kind(d)}${mode === 'turn' ? ` · $\\tfrac{${d}}{360}$ of a turn` : ''}`);
      note.set(mode === 'turn' ? 'An angle measures **turning**. A full turn is 360°.' : 'Drag the gold ray. Acute < 90° < obtuse < 180°.');
    };
    return () => s.destroy();
  }

  if (mode === 'pairs') {
    let a = 55;
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        let d = Math.atan2(s.h / 2 - y, x - s.w / 2) / D;
        if (d < 0) d += 180;
        a = Math.max(10, Math.min(170, snapTo(d, 1, 5)));
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Gold line',
        min: 10,
        max: 170,
        value: () => a,
        text: () => `${a} degrees`,
        step: (d, big) => (a = Math.max(10, Math.min(170, a + d * (big ? 10 : 1)))),
        at: () => {
          const L = Math.min(s.w, s.h) * 0.46;
          return [s.w / 2 + Math.cos(a * D) * L, s.h / 2 + 8 - Math.sin(a * D) * L];
        },
      },
    ]);
    s.draw = () => {
      const cx = s.w / 2;
      const cy = s.h / 2 + 8;
      const L = Math.min(s.w, s.h) * 0.46;
      s.line(cx - L, cy, cx + L, cy, C.text, 3);
      s.line(cx - Math.cos(a * D) * L, cy + Math.sin(a * D) * L, cx + Math.cos(a * D) * L, cy - Math.sin(a * D) * L, C.gold, 3);
      s.circle(cx + Math.cos(a * D) * L, cy - Math.sin(a * D) * L, handleR(10), { fill: C.gold, glow: C.gold });
      const angs: [number, number, string, number][] = [
        [0, a, C.cyan, a],
        [a, 180, C.pink, 180 - a],
        [180, 180 + a, C.cyan, a],
        [180 + a, 360, C.pink, 180 - a],
      ];
      angs.forEach(([a0, a1, col, val], i) => {
        arcAt(cx, cy, 44 + (i % 2) * 6, a0 * D, a1 * D, col);
        const mid = ((a0 + a1) / 2) * D;
        s.text(`${val}°`, cx + Math.cos(mid) * 78, cy - Math.sin(mid) * 78, { size: 15, font: DFONT, color: col });
      });
      readout.set(`Vertical angles: $${a}° = ${a}°$ · Linear pair: $${a}° + ${180 - a}° = 180°$`);
      note.set('Drag the gold line. **Opposite** (vertical) angles always match; **neighbors** always add to 180°.');
    };
    return () => s.destroy();
  }

  if (mode === 'parallel') {
    let a = 60;
    let pair = 'corresponding';
    ui.seg(controls, ['corresponding', 'alternate interior', 'same-side interior'].map((k) => ({ label: k, value: k })), pair, (v) => (pair = v));
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        let d = Math.atan2(s.h / 2 - y, x - s.w / 2) / D;
        if (d < 0) d += 180;
        a = Math.max(20, Math.min(160, snapTo(d, 1, 5)));
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Transversal',
        min: 20,
        max: 160,
        value: () => a,
        text: () => `${a} degrees`,
        step: (d, big) => (a = Math.max(20, Math.min(160, a + d * (big ? 10 : 1)))),
        at: () => {
          const k = 1 / Math.tan(a * D);
          const y = s.h * 0.15;
          return [s.w / 2 + (s.h / 2 - y) * k, y];
        },
      },
    ]);
    s.draw = () => {
      const cx = s.w / 2;
      const y1 = s.h * 0.32;
      const y2 = s.h * 0.7;
      s.line(30, y1, s.w - 30, y1, C.text, 3);
      s.line(30, y2, s.w - 30, y2, C.text, 3);
      s.arrow(s.w - 80, y1, s.w - 60, y1, C.text, 2, 8);
      s.arrow(s.w - 80, y2, s.w - 60, y2, C.text, 2, 8);
      const k = 1 / Math.tan(a * D);
      const xAt = (y: number) => cx + (s.h / 2 - y) * k;
      s.line(xAt(10), 10, xAt(s.h - 10), s.h - 10, C.gold, 3);
      const P = [xAt(y1), y1] as Pt;
      const Q = [xAt(y2), y2] as Pt;
      // angles at each intersection: 0: right-above, 1: left-above, 2: left-below, 3: right-below
      const sect = (i: number): [number, number] => [[0, a], [a, 180], [180, 180 + a], [180 + a, 360]][i] as [number, number];
      const hl: Record<string, [number, number][]> = {
        corresponding: [[0, 0], [1, 0]],
        'alternate interior': [[0, 2], [1, 0]],
        'same-side interior': [[0, 3], [1, 0]],
      };
      [P, Q].forEach((pt, j) => {
        for (let i = 0; i < 4; i++) {
          const [a0, a1] = sect(i);
          const on = hl[pair].some(([jj, ii]) => jj === j && ii === i);
          const val = i % 2 ? 180 - a : a;
          if (on) arcAt(pt[0], pt[1], 34, a0 * D, a1 * D, pair === 'same-side interior' && j === 0 ? C.pink : C.cyan);
          const mid = ((a0 + a1) / 2) * D;
          s.text(`${val}°`, pt[0] + Math.cos(mid) * 56, pt[1] - Math.sin(mid) * 56, { size: 13, color: on ? C.text : C.dim, font: DFONT });
        }
      });
      const msg: Record<string, string> = {
        corresponding: `Corresponding angles are **equal**: ${a}° = ${a}°.`,
        'alternate interior': `Alternate interior angles are **equal**: ${a}° = ${a}°.`,
        'same-side interior': `Same-side interior angles are **supplementary**: ${a}° + ${180 - a}° = 180°.`,
      };
      readout.set(`Transversal at **${a}°**`);
      note.set(msg[pair] + ' Drag the transversal to test it.');
    };
    return () => s.destroy();
  }

  // triangle angle sum with tear-off animation
  let pts: Pt[] = [];
  let drag = -1;
  let tear = 0;
  let target = 0;
  ui.button(controls, '✂️ Tear the corners', () => ((target = target ? 0 : 1), sfx.whoosh()), 'primary');
  const keep = (x: number, y: number): Pt => [Math.max(12, Math.min(s.w - 12, x)), Math.max(12, Math.min(s.h - 12, y))];
  s.pointer({
    down: (x, y) => (drag = pts.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < hitR(22))),
    move: (x, y) => {
      // A finger snaps the corner to a 10 px grid.
      if (drag >= 0 && s.dragging) pts[drag] = keep(snapTo(x, 1, 10), snapTo(y, 1, 10));
    },
    up: () => (drag = -1),
  });
  keys(
    s,
    ['A', 'B', 'C'].map((nm, i) => ({
      kind: 'point' as const,
      name: `Corner ${nm}`,
      text: () => (pts.length ? `angle ${nfmt(angleAt(i), 0)} degrees; the three angles add up to ${nfmt([0, 1, 2].reduce((t, j) => t + angleAt(j), 0), 0)}` : ''),
      nudge: (dx: number, dy: number, big: boolean) => {
        if (!pts.length) return;
        const k = big ? 30 : 6;
        pts[i] = keep(pts[i][0] + dx * k, pts[i][1] - dy * k);
      },
      at: () => (pts[i] ? [pts[i][0], pts[i][1]] : null),
    })),
  );
  const angleAt = (i: number) => {
    const a = pts[i];
    const b = pts[(i + 1) % 3];
    const c = pts[(i + 2) % 3];
    const u = [b[0] - a[0], b[1] - a[1]];
    const v = [c[0] - a[0], c[1] - a[1]];
    return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))) / D;
  };
  s.draw = (t, dt) => {
    if (!pts.length && s.w) pts = [[s.w * 0.25, s.h * 0.72], [s.w * 0.7, s.h * 0.72], [s.w * 0.45, s.h * 0.2]];
    tear = approach(tear, target, dt, 2.5);
    s.poly(pts, { fill: 'rgba(96,165,250,.22)', stroke: ctx.color, lw: 3 });
    const cols = [C.cyan, C.pink, C.gold];
    const angs = [0, 1, 2].map(angleAt);
    // straight-line target for torn corners
    const bx = s.w * 0.5;
    const by = s.h * 0.92;
    let acc = 0;
    for (let i = 0; i < 3; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % 3];
      const c = pts[(i + 2) % 3];
      const d1 = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      const d2 = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
      let lo = Math.min(d1, d2);
      let hi = Math.max(d1, d2);
      if (hi - lo > Math.PI) [lo, hi] = [hi, lo + Math.PI * 2];
      const sx = a[0] + (bx - a[0]) * tear;
      const sy = a[1] + (by - a[1]) * tear;
      const lo2 = lo + (acc * D - lo) * tear;
      const hi2 = lo2 + (hi - lo);
      arcAt(sx, sy, 34, lo2, hi2, cols[i]);
      if (tear < 0.3) s.text(`${nfmt(angs[i], 0)}°`, a[0] + Math.cos((lo + hi) / 2) * 56, a[1] - Math.sin((lo + hi) / 2) * 56, { size: 14, font: DFONT, color: cols[i] });
      acc += angs[i];
      s.circle(a[0], a[1], handleR(9), { fill: C.white, stroke: ctx.color, lw: 3 });
    }
    if (tear > 0.6) s.line(bx - 80, by, bx + 80, by, C.text, 2, [5, 5]);
    const sum = angs.reduce((x, y) => x + y, 0);
    readout.set(`$${angs.map((x) => nfmt(x, 0) + '°').join(' + ')} = ${nfmt(sum, 0)}°$`);
    note.set(tear > 0.5 ? 'The three torn corners fit together into a **straight line**: 180°.' : 'Drag the corners to reshape the triangle. The sum stays **180°**!');
  };
  return () => s.destroy();
};

export default widget;
