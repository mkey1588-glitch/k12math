/** Measuring lab: compare lengths, weigh on a balance, measure with units, convert units, read liquid volume. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, keys, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'measure';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'compare') {
    const items = [
      { e: '🐍', len: 7.5, color: C.green, x: 60 },
      { e: '✏️', len: 5, color: C.gold, x: 160 },
    ];
    let aligned = false;
    let drag = -1;
    let dx = 0;
    const U = () => Math.min(60, (s.w - 140) / 9);
    s.pointer({
      down: (x, y) => {
        items.forEach((it, i) => {
          const yy = s.h * (0.33 + i * 0.3);
          if (Math.abs(y - yy) < 26 && x > it.x && x < it.x + it.len * U()) {
            drag = i;
            dx = x - it.x;
          }
        });
      },
      move: (x) => {
        if (drag >= 0 && s.dragging) items[drag].x = x - dx;
      },
      up: () => (drag = -1),
    });
    const names = ['Snake', 'Pencil'];
    keys(
      s,
      items.map((it, i) => ({
        kind: 'value' as const,
        name: names[i],
        min: 0,
        max: 100,
        value: () => Math.round(((it.x - 60) / Math.max(1, s.w - 60)) * 100),
        text: () => (Math.abs(it.x - 60) < 2 ? 'at the start line' : `${Math.round(Math.abs(it.x - 60) / U())} units ${it.x > 60 ? 'after' : 'before'} the start line`),
        step: (d: number, big: boolean) => {
          aligned = false;
          it.x = Math.max(10, Math.min(s.w - 40, it.x + d * U() * (big ? 2 : 0.5)));
          // Close to the start line counts as on it.
          if (Math.abs(it.x - 60) < U() * 0.3) it.x = 60;
        },
        at: () => [it.x + 20, s.h * (0.33 + i * 0.3)] as [number, number],
      })),
    );
    ui.button(controls, '📐 Line up the ends', () => {
      aligned = true;
      sfx.whoosh();
    }, 'primary');
    ui.button(controls, '🔀 Shuffle', () => {
      aligned = false;
      items[0].len = 3 + Math.round(Math.random() * 10) / 2;
      items[1].len = 3 + Math.round(Math.random() * 10) / 2;
      items[0].x = 40 + Math.random() * 120;
      items[1].x = 40 + Math.random() * 120;
    });
    s.draw = (t, dt) => {
      const u = U();
      const base = 60;
      s.line(base, 30, base, s.h - 30, C.gold, 2, [6, 6]);
      s.text('start line', base, 20, { size: 12, color: C.gold });
      items.forEach((it, i) => {
        if (aligned && drag < 0) it.x = approach(it.x, base, dt, 6);
        const y = s.h * (0.33 + i * 0.3);
        s.rect(it.x, y - 16, it.len * u, 32, { fill: it.color + '66', stroke: it.color, lw: 2, r: 16 });
        s.glyph(it.e, it.x + 20, y, 26);
      });
      const fair = Math.abs(items[0].x - base) < 2 && Math.abs(items[1].x - base) < 2;
      const longer = items[0].len === items[1].len ? 'same' : items[0].len > items[1].len ? '🐍 snake' : '✏️ pencil';
      readout.set(fair ? (longer === 'same' ? 'They are the **same length**!' : `The **${longer}** is longer.`) : 'Not lined up yet');
      note.set(fair ? 'Both start at the same line, so the comparison is **fair**.' : 'Drag the objects, or press **Line up the ends** to compare fairly.');
    };
    return () => s.destroy();
  }

  if (mode === 'weigh') {
    const objs = [
      { e: '🪶', name: 'feather', m: 0.01 },
      { e: '🍎', name: 'apple', m: 0.2 },
      { e: '📕', name: 'book', m: 0.8 },
      { e: '🍉', name: 'watermelon', m: 4 },
      { e: '🧱', name: 'brick', m: 2.5 },
      { e: '🐱', name: 'cat', m: 4.5 },
    ];
    let L = 1;
    let R = 3;
    let tilt = 0;
    ui.seg(controls, objs.map((o, i) => ({ label: o.e, value: i })), L, (v) => ((L = v), sfx.tick()));
    ui.seg(controls, objs.map((o, i) => ({ label: o.e, value: i })), R, (v) => ((R = v), sfx.tick()));
    s.draw = (t, dt) => {
      const diff = objs[L].m - objs[R].m;
      tilt = approach(tilt, Math.max(-0.32, Math.min(0.32, diff * 0.25 + Math.sign(diff) * 0.08)), dt, 3);
      const cx = s.w / 2;
      const cy = s.h * 0.4;
      const arm = Math.min(s.w * 0.33, 240);
      s.poly([[cx, cy], [cx - 26, s.h - 26], [cx + 26, s.h - 26]], { fill: 'rgba(255,255,255,.07)', stroke: C.faint });
      const lx = cx - arm * Math.cos(tilt);
      const ly = cy + arm * Math.sin(tilt);
      const rx = cx + arm * Math.cos(tilt);
      const ry = cy - arm * Math.sin(tilt);
      s.line(lx, ly, rx, ry, C.gold, 6);
      for (const [x, y, o] of [
        [lx, ly, objs[L]],
        [rx, ry, objs[R]],
      ] as [number, number, (typeof objs)[number]][]) {
        s.line(x, y, x - 50, y + 60, C.faint, 1.5);
        s.line(x, y, x + 50, y + 60, C.faint, 1.5);
        s.rect(x - 64, y + 60, 128, 9, { fill: C.faint, r: 4 });
        s.glyph(o.e, x, y + 36, 46);
      }
      const heavier = Math.abs(diff) < 1e-9 ? 'neither' : diff > 0 ? objs[L].name : objs[R].name;
      readout.set(heavier === 'neither' ? 'Balanced: **same weight**' : `The **${heavier}** is heavier`);
      note.set('The **heavier** side goes **down**. Pick an object for each pan.');
    };
    return () => s.destroy();
  }

  if (mode === 'convert') {
    const sys = [
      { units: ['km', 'm', 'cm', 'mm'], f: [1000, 100, 10] },
      { units: ['mi', 'yd', 'ft', 'in'], f: [1760, 3, 12] },
      { units: ['kg', 'g'], f: [1000] },
      { units: ['h', 'min', 's'], f: [60, 60] },
    ];
    let si = p.system === 'customary' ? 1 : 0;
    let from = 0;
    let val = 3;
    const seg = ui.seg(controls, [{ label: 'metric length', value: 0 }, { label: 'US length', value: 1 }, { label: 'mass', value: 2 }, { label: 'time', value: 3 }], si, (v) => ((si = v), (from = 0)));
    void seg;
    ui.slider(controls, { label: 'Amount', min: 1, max: 20, value: val, onInput: (v) => (val = v) });
    ui.button(controls, '⬇ smaller unit', () => (from = Math.min(sys[si].units.length - 2, from + 1)));
    ui.button(controls, '⬆ bigger unit', () => (from = Math.max(0, from - 1)));
    s.draw = () => {
      const S = sys[si];
      const n = S.units.length;
      const stepW = Math.min(160, (s.w - 80) / n);
      const x0 = s.w / 2 - (stepW * n) / 2;
      let amount = val;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * stepW;
        const y = 86 + i * ((s.h - 176) / Math.max(1, n - 1));
        const active = i === from || i === from + 1;
        s.rect(x + 8, y, stepW - 16, 50, { fill: active ? 'rgba(34,211,238,.2)' : 'rgba(255,255,255,.04)', stroke: active ? C.cyan : C.faint, lw: 2, r: 12 });
        s.text(S.units[i], x + stepW / 2, y + 25, { size: 22, font: DFONT, color: active ? C.text : C.dim });
        if (i < n - 1) {
          s.arrow(x + stepW - 10, y + 52, x + stepW + 14, y + 52 + (s.h - 176) / Math.max(1, n - 1) - 4, C.gold, 2.5, 9);
          s.text(`×${S.f[i]}`, x + stepW + 8, y + 50 + (s.h - 176) / Math.max(1, n - 1) / 2, { size: 13, color: C.gold, align: 'left' });
        }
      }
      for (let i = 0; i < from; i++) amount = amount; // amount is given in units[from]
      const to = amount * S.f[from];
      readout.set(`$${val}\\text{ ${S.units[from]}} = ${val} \\times ${S.f[from]} = ${nfmt(to)}\\text{ ${S.units[from + 1]}}$`);
      note.set('Going **down** the stairs to a smaller unit: **multiply** (you need more of them). Going up: divide.');
    };
    return () => s.destroy();
  }

  if (mode === 'liquid') {
    let ml = 600;
    let shown = 0;
    ui.slider(controls, { label: 'Pour (mL)', min: 0, max: 2000, step: 50, value: ml, onInput: (v) => (ml = v) });
    s.draw = (t, dt) => {
      shown = approach(shown, ml, dt, 4);
      const bx = s.w / 2 - 90;
      const by = 66;
      const bw = 180;
      const bh = s.h - 104;
      const Y = (v: number) => by + bh - (v / 2000) * bh;
      s.rect(bx, Y(shown), bw, by + bh - Y(shown), { fill: 'rgba(56,189,248,.55)' });
      s.g.beginPath();
      for (let x = 0; x <= bw; x += 6) s.g.lineTo(bx + x, Y(shown) + Math.sin(t * 3 + x * 0.08) * 3);
      s.g.strokeStyle = '#7dd3fc';
      s.g.lineWidth = 2;
      s.g.stroke();
      s.rect(bx, by, bw, bh, { stroke: C.white, lw: 3, r: 6 });
      for (let v = 0; v <= 2000; v += 100) {
        s.line(bx + bw, Y(v), bx + bw - (v % 500 ? 10 : 22), Y(v), C.text, v % 500 ? 1 : 2);
        if (v % 500 === 0) s.text(v % 1000 === 0 ? `${v / 1000} L` : `${v} mL`, bx + bw + 12, Y(v), { size: 13, align: 'left', color: v % 1000 === 0 ? C.gold : C.dim });
      }
      readout.set(`**${Math.round(shown)} mL** = **${nfmt(shown / 1000, 2)} L**`);
      note.set('1 liter = **1000 milliliters**. A big water bottle holds about 1 L; a teaspoon about 5 mL.');
    };
    return () => s.destroy();
  }

  // measure with a ruler or with paper clips
  const unit: string = p.unit ?? 'cm';
  let start = unit === 'units' ? 0 : 1;
  let len = unit === 'units' ? 6 : 7.5;
  let dragging = false;
  let dx = 0;
  const N = unit === 'in' ? 8 : unit === 'units' ? 10 : 15;
  const U = () => (s.w - 80) / N;
  s.pointer({
    down: (x, y) => {
      const u = U();
      if (Math.abs(y - s.h * 0.38) < 26 && x > 40 + start * u && x < 40 + (start + len) * u) {
        dragging = true;
        dx = x - (40 + start * u);
      }
    },
    move: (x) => {
      if (!dragging || !s.dragging) return;
      const u = U();
      start = Math.max(0, Math.min(N - len, (x - dx - 40) / u));
    },
    up: () => {
      dragging = false;
      start = Math.round(start * 2) / 2;
      sfx.tick();
    },
  });
  keys(s, [
    {
      kind: 'value',
      name: 'Object',
      min: 0,
      max: N,
      value: () => start,
      text: () => `starts at ${nfmt(start)}, ends at ${nfmt(start + len)}`,
      step: (d, big) => {
        start = Math.max(0, Math.min(N - len, start + d * (big ? 2 : 0.5)));
        sfx.tick();
      },
      home: () => (start = 0),
      at: () => [40 + start * U() + 18, s.h * 0.38],
    },
  ]);
  ui.button(controls, '🔀 New object', () => {
    len = unit === 'units' ? 2 + Math.floor(Math.random() * 7) : 2 + Math.round(Math.random() * 18) / 2;
    start = Math.round(Math.random() * Math.max(0, N - len - 1));
  });
  s.draw = () => {
    const u = U();
    const y = s.h * 0.38;
    s.rect(40 + start * u, y - 18, len * u, 36, { fill: 'rgba(244,114,182,.55)', stroke: C.pink, lw: 2, r: 18 });
    s.glyph('🐛', 40 + start * u + 18, y, 26);
    if (unit === 'units') {
      for (let i = 0; i < len; i++) {
        s.rect(40 + (start + i) * u + 3, y + 30, u - 6, 16, { stroke: C.gold, lw: 3, r: 8 });
      }
      s.text(`${len} paper clips long`, s.w / 2, y + 74, { size: 18, font: DFONT, color: C.gold });
      readout.set(`Length = **${len} units**`);
      note.set('Lay the units **end to end**, no gaps and no overlaps, then count.');
    } else {
      const ry = s.h * 0.62;
      s.rect(30, ry, N * u + 20, 56, { fill: 'rgba(253,230,138,.92)', r: 6 });
      const sub = unit === 'in' ? 4 : 10;
      for (let i = 0; i <= N * sub; i++) {
        const x = 40 + (i / sub) * u;
        const major = i % sub === 0;
        s.line(x, ry, x, ry + (major ? 22 : i % (sub / 2) === 0 ? 15 : 9), '#78350f', major ? 2 : 1);
        if (major) s.text(String(i / sub), x, ry + 36, { size: 13, color: '#78350f', weight: 800 });
      }
      s.line(40 + start * u, y + 18, 40 + start * u, ry, 'rgba(244,114,182,.6)', 1.5, [4, 4]);
      s.line(40 + (start + len) * u, y + 18, 40 + (start + len) * u, ry, 'rgba(244,114,182,.6)', 1.5, [4, 4]);
      readout.set(`$${nfmt(start + len)} - ${nfmt(start)} = ${nfmt(len)}$ ${unit}`);
      note.set(start ? 'Not starting at 0? **Subtract** the start mark from the end mark.' : 'Line the object up with **0**, then read where it ends.');
    }
  };
  return () => s.destroy();
};

export default widget;
