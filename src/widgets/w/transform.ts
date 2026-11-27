/** Transformations: translate, reflect, rotate, dilate, plus congruence (rigid superposition) and similarity. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, ease, type Widget } from '../kit';
import { sfx } from '../../core/audio';

type Pt = [number, number];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'translate';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const pl = new Plot(s, { x0: -10, x1: 10, y0: -8, y1: 8 }, { equal: true, pad: 20 });
  const base: Pt[] = [
    [1, 1],
    [4, 1],
    [1, 3],
  ];
  const names = ['A', 'B', 'C'];
  let t = 0; // animation 0..1
  const play = () => {
    t = 0;
    sfx.whoosh();
  };
  let dx = 4;
  let dy = -3;
  let axis = 'x';
  let rot = 90;
  let k = 2;

  const image = (q: Pt, u: number): Pt => {
    const [x, y] = q;
    if (mode === 'translate') return [x + dx * u, y + dy * u];
    if (mode === 'reflect') {
      if (axis === 'x') return [x, y * (1 - 2 * u)];
      if (axis === 'y') return [x * (1 - 2 * u), y];
      // y = x: interpolate through rotation-free swap
      return [x + (y - x) * u, y + (x - y) * u];
    }
    if (mode === 'rotate') {
      const a = (rot * Math.PI * u) / 180;
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    }
    const kk = 1 + (k - 1) * u;
    return [x * kk, y * kk];
  };

  if (mode === 'translate') {
    ui.slider(controls, { label: '$a$ (right)', min: -8, max: 6, value: dx, onInput: (v) => ((dx = v), (t = 1)) });
    ui.slider(controls, { label: '$b$ (up)', min: -6, max: 5, value: dy, onInput: (v) => ((dy = v), (t = 1)) });
  } else if (mode === 'reflect') {
    ui.seg(controls, [{ label: 'x-axis', value: 'x' }, { label: 'y-axis', value: 'y' }, { label: 'y = x', value: 'yx' }], axis, (v) => ((axis = v), play()));
  } else if (mode === 'rotate') {
    ui.seg(controls, [{ label: '90°', value: 90 }, { label: '180°', value: 180 }, { label: '270°', value: 270 }], rot, (v) => ((rot = v), play()));
  } else if (mode === 'dilate') {
    ui.slider(controls, { label: 'Scale $k$', min: 0.25, max: 3, step: 0.25, value: k, onInput: (v) => ((k = v), (t = 1)) });
  }
  if (mode !== 'congruent' && mode !== 'similar') ui.button(controls, '▶ Animate', play, 'primary');

  if (mode === 'congruent' || mode === 'similar') {
    // second triangle = rotate 90°, (scale), translate
    const sim = mode === 'similar';
    let sk = 1.5;
    if (sim) ui.slider(controls, { label: 'Scale $k$', min: 0.5, max: 2.5, step: 0.25, value: sk, onInput: (v) => ((sk = v), (t = 0)) });
    ui.button(controls, sim ? '🔍 Dilate & map' : '🧲 Superimpose', play, 'primary');
    // the copy = base rotated 90° (and scaled, if similar) then translated; animate the inverse motion rigidly
    const other = (q: Pt, v: number): Pt => {
      const a = (Math.PI / 2) * v;
      const kk = 1 + ((sim ? sk : 1) - 1) * v;
      const [x, y] = q;
      return [(x * Math.cos(a) - y * Math.sin(a)) * kk - 2 * v, (x * Math.sin(a) + y * Math.cos(a)) * kk - 5.5 * v];
    };
    s.draw = (tt, dt) => {
      t = Math.min(1, t + dt * 0.5);
      pl.fit();
      pl.grid(1);
      pl.axes({ step: 2 });
      const tgt = base.map((q) => other(q, 1));
      const u = ease(t);
      const cur = base.map((q) => other(q, 1 - u));
      pl.polygon(base, { fill: 'rgba(96,165,250,.3)', stroke: C.blue, lw: 2.5 });
      pl.polygon(sim ? cur : cur, { fill: 'rgba(244,114,182,.3)', stroke: C.pink, lw: 2.5 });
      base.forEach((q, i) => pl.label(q[0], q[1], names[i], { dx: -12, dy: -10, color: C.blue }));
      cur.forEach((q, i) => pl.label(q[0], q[1], names[i] + '′', { dx: 12, dy: 10, color: C.pink }));
      const side = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const s1 = [side(base[0], base[1]), side(base[1], base[2]), side(base[2], base[0])];
      const s2 = [side(tgt[0], tgt[1]), side(tgt[1], tgt[2]), side(tgt[2], tgt[0])];
      if (sim) {
        readout.set(`$\\frac{A'B'}{AB} = \\frac{${nfmt(s2[0], 2)}}{${nfmt(s1[0], 2)}} = ${nfmt(s2[0] / s1[0], 2)}$ for every side; angles equal`);
        note.set(`Similar triangles: a rotation plus a dilation by **k = ${sk}**. Shapes match, sizes differ.`);
      } else {
        readout.set(`Sides: ${s1.map((x) => nfmt(x, 2)).join(', ')} ⟷ ${s2.map((x) => nfmt(x, 2)).join(', ')}`);
        note.set(t >= 1 ? '✅ A rotation and a translation lay one triangle **exactly** on the other: they are **congruent**.' : 'Same side lengths → a rigid motion maps one onto the other. Watch!');
      }
    };
    return () => s.destroy();
  }

  t = 1;
  s.draw = (tt, dt) => {
    t = Math.min(1, t + dt * 0.7);
    pl.fit();
    pl.grid(1);
    pl.axes({ step: 2 });
    if (mode === 'reflect') {
      if (axis === 'x') pl.seg(-10, 0, 10, 0, C.gold, 3, [8, 6]);
      else if (axis === 'y') pl.seg(0, -8, 0, 8, C.gold, 3, [8, 6]);
      else pl.seg(-8, -8, 8, 8, C.gold, 3, [8, 6]);
    }
    if (mode === 'dilate') base.forEach((q) => pl.seg(0, 0, q[0] * 3.2, q[1] * 3.2, 'rgba(252,211,77,.35)', 1.5, [4, 4]));
    if (mode === 'rotate') {
      const r = Math.hypot(base[1][0], base[1][1]);
      pl.param((u) => r * Math.cos(Math.atan2(base[1][1], base[1][0]) + u), (u) => r * Math.sin(Math.atan2(base[1][1], base[1][0]) + u), 0, (rot * Math.PI * ease(t)) / 180, 'rgba(252,211,77,.6)', 2);
      pl.pt(0, 0, C.gold, 6, 'center');
    }
    const img = base.map((q) => image(q, ease(t)));
    pl.polygon(base, { fill: 'rgba(96,165,250,.28)', stroke: C.blue, lw: 2.5 });
    pl.polygon(img, { fill: 'rgba(244,114,182,.32)', stroke: C.pink, lw: 2.5 });
    base.forEach((q, i) => pl.label(q[0], q[1], names[i], { dx: -12, dy: -10, color: C.blue }));
    const fin = base.map((q) => image(q, 1));
    img.forEach((q, i) => pl.label(q[0], q[1], names[i] + '′', { dx: 12, dy: 10, color: C.pink }));
    if (mode === 'translate') pl.vec(base[0][0], base[0][1], base[0][0] + dx * ease(t), base[0][1] + dy * ease(t), C.gold, 2.5);
    const rule: Record<string, string> = {
      translate: `(x, y) \\to (x ${dx < 0 ? '-' : '+'} ${Math.abs(dx)},\\ y ${dy < 0 ? '-' : '+'} ${Math.abs(dy)})`,
      reflect: axis === 'x' ? '(x, y) \\to (x, -y)' : axis === 'y' ? '(x, y) \\to (-x, y)' : '(x, y) \\to (y, x)',
      rotate: rot === 90 ? '(x, y) \\to (-y, x)' : rot === 180 ? '(x, y) \\to (-x, -y)' : '(x, y) \\to (y, -x)',
      dilate: `(x, y) \\to (${k}x, ${k}y)`,
    };
    readout.set(`$${rule[mode]}$ · A′(${nfmt(fin[0][0])}, ${nfmt(fin[0][1])})`);
    note.set(mode === 'dilate' ? (k > 1 ? 'Enlargement: every distance from the center is multiplied by k.' : k < 1 ? 'Reduction: the image shrinks toward the center.' : 'k = 1: the image is identical.') : 'A **rigid** motion: the image is congruent: same side lengths, same angles.');
  };
  return () => s.destroy();
};

export default widget;
