/** Ratio tools: tape diagrams, ratio tables, double number lines, mixing colors, percent bars. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { Frac, gcd } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'tape';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let a: number = p.a ?? 2;
  let b: number = p.b ?? 5;

  if (mode === 'tape') {
    let k = 1;
    ui.slider(controls, { label: 'A parts', min: 1, max: 10, value: a, onInput: (v) => (a = v) });
    ui.slider(controls, { label: 'B parts', min: 1, max: 10, value: b, onInput: (v) => (b = v) });
    ui.slider(controls, { label: 'Each part =', min: 1, max: 12, value: k, onInput: (v) => (k = v) });
    s.draw = () => {
      const cell = Math.min(60, (s.w - 140) / Math.max(a, b));
      const x0 = 100;
      const rows: [string, number, string][] = [
        ['A', a, C.cyan],
        ['B', b, C.pink],
      ];
      rows.forEach(([lab, n, col], i) => {
        const y = s.h * (0.3 + i * 0.3);
        s.text(lab, x0 - 40, y + 20, { size: 22, font: DFONT, color: col });
        for (let j = 0; j < n; j++) {
          s.rect(x0 + j * cell + 1, y, cell - 2, 40, { fill: col + '66', stroke: col, lw: 2, r: 6 });
          s.text(String(k), x0 + j * cell + cell / 2, y + 20, { size: 15, font: DFONT });
        }
        s.text(`= ${n * k}`, x0 + n * cell + 34, y + 20, { size: 16, font: DFONT, color: col });
      });
      readout.set(`$${a} : ${b} = ${a * k} : ${b * k}$ · total $${(a + b) * k}$`);
      note.set('Every box is the **same size**. Scaling the boxes scales both quantities together, so the ratio stays the same.');
    };
    return () => s.destroy();
  }

  if (mode === 'table') {
    let target = 4;
    ui.slider(controls, { label: 'A', min: 1, max: 10, value: a, onInput: (v) => (a = v) });
    ui.slider(controls, { label: 'B', min: 1, max: 12, value: b, onInput: (v) => (b = v) });
    ui.slider(controls, { label: 'Highlight ×', min: 1, max: 8, value: target, onInput: (v) => (target = v) });
    s.draw = () => {
      const cols = 8;
      const cw = Math.min(64, (s.w * 0.58 - 60) / cols);
      const x0 = 70;
      const y0 = 60;
      ['A', 'B'].forEach((lab, r) => {
        s.text(lab, x0 - 30, y0 + r * 44 + 18, { size: 18, font: DFONT, color: r ? C.pink : C.cyan });
        for (let k = 1; k <= cols; k++) {
          const on = k === target;
          s.rect(x0 + (k - 1) * cw, y0 + r * 44, cw - 4, 38, { fill: on ? 'rgba(252,211,77,.3)' : 'rgba(255,255,255,.05)', stroke: on ? C.gold : C.faint, lw: on ? 2.5 : 1, r: 6 });
          s.text(String((r ? b : a) * k), x0 + (k - 1) * cw + cw / 2 - 2, y0 + r * 44 + 19, { size: 15, font: DFONT });
        }
      });
      // graph of the pairs
      const gx = s.w * 0.64;
      const gw = s.w - gx - 30;
      const gy = s.h - 40;
      const gh = s.h - 90;
      const mx = a * cols;
      const my = b * cols;
      s.line(gx, gy, gx + gw, gy, C.faint, 1.5);
      s.line(gx, gy, gx, gy - gh, C.faint, 1.5);
      s.line(gx, gy, gx + gw, gy - gh, 'rgba(252,211,77,.35)', 1.5, [5, 5]);
      for (let k = 1; k <= cols; k++) s.circle(gx + ((a * k) / mx) * gw, gy - ((b * k) / my) * gh, k === target ? 7 : 4, { fill: k === target ? C.gold : ctx.color });
      s.text('A', gx + gw, gy + 14, { size: 12, color: C.cyan });
      s.text('B', gx - 12, gy - gh, { size: 12, color: C.pink });
      readout.set(`$${a} : ${b} = ${a * target} : ${b * target}$ · unit rate $\\tfrac{B}{A} = ${new Frac(b, a).tex()}$`);
      note.set('Equivalent ratios fill the table by **multiplying** both rows by the same number. Plotted, they line up through the origin.');
    };
    return () => s.destroy();
  }

  if (mode === 'doubleline') {
    let pos = 1;
    ui.slider(controls, { label: 'Items', min: 0, max: b * 2, value: pos, onInput: (v) => (pos = v) });
    s.draw = () => {
      const x0 = 50;
      const x1 = s.w - 40;
      const yt = s.h * 0.38;
      const yb = s.h * 0.62;
      const N = b * 2;
      const X = (v: number) => x0 + (v / N) * (x1 - x0);
      s.line(x0, yt, x1, yt, C.cyan, 3);
      s.line(x0, yb, x1, yb, C.pink, 3);
      s.text('$', x0 - 22, yt, { size: 16, font: DFONT, color: C.cyan });
      s.text('items', x0 - 26, yb, { size: 12, color: C.pink });
      for (let k = 0; k <= N; k++) {
        const x = X(k);
        const major = k % b === 0 || k === 1;
        s.line(x, yt - 8, x, yt + 8, C.cyan, 2);
        s.line(x, yb - 8, x, yb + 8, C.pink, 2);
        if (major || N <= 16) {
          s.text(nfmt((a * k) / b, 2), x, yt - 20, { size: 12, color: C.text });
          s.text(String(k), x, yb + 22, { size: 12, color: C.text });
        }
      }
      s.line(X(pos), yt - 30, X(pos), yb + 30, C.gold, 2.5);
      readout.set(`$${pos}$ items cost $\\$${nfmt((a * pos) / b, 2)}$ · unit rate $\\$${nfmt(a / b, 3)}$ per item`);
      note.set(`${a} dollars for ${b} items. The mark above **1 item** shows the unit rate.`);
    };
    return () => s.destroy();
  }

  if (mode === 'mix') {
    let a2 = a * 2;
    let b2 = b * 2 + 1;
    ui.slider(controls, { label: '🍋 Jug 1', min: 1, max: 10, value: a, onInput: (v) => (a = v) });
    ui.slider(controls, { label: '💧', aria: 'Water in jug 1', min: 1, max: 10, value: b, onInput: (v) => (b = v) });
    ui.slider(controls, { label: '🍋 Jug 2', min: 1, max: 20, value: a2, onInput: (v) => (a2 = v) });
    ui.slider(controls, { label: '💧', aria: 'Water in jug 2', min: 1, max: 20, value: b2, onInput: (v) => (b2 = v) });
    const color = (x: number, y: number) => {
      const t = x / (x + y);
      const r = Math.round(120 + 135 * t);
      const g = Math.round(180 + 40 * t);
      const bl = Math.round(255 - 215 * t);
      return `rgb(${r},${g},${bl})`;
    };
    s.draw = (t) => {
      const jug = (cx: number, x: number, y: number, label: string) => {
        const w = Math.min(150, s.w * 0.28);
        const hgt = s.h * 0.5;
        const top = s.h * 0.28;
        const fill = Math.min(1, (x + y) / 24);
        s.rect(cx - w / 2, top + hgt * (1 - fill), w, hgt * fill, { fill: color(x, y), r: 10 });
        s.rect(cx - w / 2, top, w, hgt, { stroke: C.white, lw: 3, r: 10 });
        s.text(label, cx, top + hgt + 22, { size: 15, font: DFONT });
        s.text(`${x} : ${y}`, cx, top - 16, { size: 18, font: DFONT, color: C.gold });
      };
      jug(s.w * 0.3, a, b, 'Jug 1');
      jug(s.w * 0.7, a2, b2, 'Jug 2');
      const r1 = a / (a + b);
      const r2 = a2 / (a2 + b2);
      const same = a * b2 === a2 * b;
      readout.set(same ? `**Same taste!** $\\tfrac{${a}}{${b}} = \\tfrac{${a2}}{${b2}}$` : `Jug ${r1 > r2 ? 1 : 2} is more lemony: $${nfmt(Math.max(r1, r2) * 100, 0)}\\%$ vs $${nfmt(Math.min(r1, r2) * 100, 0)}\\%$ lemon`);
      note.set('Lemon : water. Equivalent ratios make **exactly the same color**, no matter how big the jug.');
    };
    return () => s.destroy();
  }

  // percent bar
  let pct: number = p.p ?? 40;
  let whole = 20;
  ui.slider(controls, { label: '%', aria: 'Percent', min: 0, max: 100, value: pct, onInput: (v) => ((pct = v), sfx.tick()) });
  ui.slider(controls, { label: 'Whole', min: 10, max: 200, step: 10, value: whole, onInput: (v) => (whole = v) });
  let shown = pct;
  s.draw = (t, dt) => {
    shown = approach(shown, pct, dt, 6);
    const x0 = 50;
    const x1 = s.w - 50;
    const y = s.h * 0.45;
    const W = x1 - x0;
    s.rect(x0, y - 26, W, 52, { stroke: C.white, lw: 2.5, r: 10 });
    s.rect(x0, y - 26, (W * shown) / 100, 52, { fill: ctx.color, r: 10 });
    for (let k = 0; k <= 10; k++) {
      const x = x0 + (W * k) / 10;
      s.line(x, y - 34, x, y - 26, C.faint, 1.5);
      s.text(`${k * 10}%`, x, y - 44, { size: 11, color: C.dim });
      s.text(nfmt((whole * k) / 10, 1), x, y + 44, { size: 11, color: C.dim });
    }
    s.text(`${Math.round(shown)}%`, x0 + (W * shown) / 100, y, { size: 16, font: DFONT, shadow: true });
    readout.set(`$${pct}\\% \\text{ of } ${whole} = ${nfmt((pct / 100) * whole, 2)}$`);
    note.set('The top scale is **percent**, the bottom is the **actual amount**. 10% of the whole is one tenth.');
  };
  void gcd;
  return () => s.destroy();
};

export default widget;
