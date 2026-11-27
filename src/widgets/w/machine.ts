/** Function machine: inputs drop in, outputs pop out, a table and graph build up. Guess-my-rule mode. */
import { h } from '../../core/dom';
import { Surface, frame, ui, C, DFONT, approach, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { expr } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'rule';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let m: number = p.m ?? 2;
  let b: number = p.b ?? 3;
  if (mode === 'guess') {
    m = [-3, -2, 2, 3, 4, 5][Math.floor(Math.random() * 6)];
    b = Math.floor(Math.random() * 11) - 5;
  }
  const f = (x: number) => (mode === 'square' ? x * x : m * x + b);
  const rows: [number, number][] = [];
  let ball: { v: number; t: number } | null = null;
  let gear = 0;
  let input = 1;
  let revealed = mode !== 'guess';
  const rule = () => (mode === 'square' ? 'y = x^2' : `y = ${expr([m, 'x'], [b, ''])}`);
  ui.slider(controls, { label: 'Input $x$', min: -6, max: 10, value: input, onInput: (v) => (input = v) });
  ui.button(controls, '⚙️ Feed it', () => {
    if (ball) return;
    ball = { v: input, t: 0 };
    sfx.whoosh();
  }, 'primary');
  if (mode !== 'guess' && mode !== 'square') {
    ui.slider(controls, { label: '×', aria: 'Multiply by', min: -5, max: 12, value: m, onInput: (v) => ((m = v), (rows.length = 0)) });
    ui.slider(controls, { label: '+', aria: 'Then add', min: -10, max: 10, value: b, onInput: (v) => ((b = v), (rows.length = 0)) });
  }
  if (mode === 'guess') {
    const mi = h('input', { type: 'number', placeholder: 'm', style: { width: '56px' }, class: 'answer-box' }) as HTMLInputElement;
    const bi = h('input', { type: 'number', placeholder: 'b', style: { width: '56px' }, class: 'answer-box' }) as HTMLInputElement;
    mi.style.fontSize = bi.style.fontSize = '1rem';
    mi.style.padding = bi.style.padding = '6px';
    controls.append(h('span', { class: 'w-slider' }, 'y =', mi, 'x +', bi));
    ui.button(controls, 'Check rule', () => {
      if (+mi.value === m && +bi.value === b) {
        revealed = true;
        sfx.correct(3);
      } else sfx.wrong();
    });
  }
  s.draw = (t, dt) => {
    const W = s.w;
    const H = s.h;
    const mx = W * 0.3;
    const my = H * 0.45;
    if (ball) {
      ball.t += dt * 0.9;
      gear += dt * 6;
      if (ball.t >= 1) {
        rows.unshift([ball.v, f(ball.v)]);
        if (rows.length > 7) rows.pop();
        ball = null;
        sfx.pop();
      }
    }
    // machine body
    s.rect(mx - 80, my - 60, 160, 120, { fill: 'rgba(124,92,255,.25)', stroke: C.violet, lw: 3, r: 18, glow: C.violet });
    s.poly([[mx - 40, my - 110], [mx + 40, my - 110], [mx + 20, my - 60], [mx - 20, my - 60]], { fill: 'rgba(255,255,255,.08)', stroke: C.faint });
    s.rect(mx + 80, my + 20, 50, 26, { fill: 'rgba(255,255,255,.08)', stroke: C.faint, r: 6 });
    for (const [gx, gy, r, dir] of [
      [mx - 25, my, 24, 1],
      [mx + 22, my - 8, 16, -1.5],
    ]) {
      s.g.save();
      s.g.translate(gx, gy);
      s.g.rotate(gear * dir);
      for (let k = 0; k < 8; k++) {
        s.g.rotate(Math.PI / 4);
        s.rect(-4, -r - 6, 8, 10, { fill: C.gold });
      }
      s.circle(0, 0, r, { fill: '#b45309', stroke: C.gold, lw: 3 });
      s.g.restore();
    }
    s.text(revealed ? 'rule' : '???', mx, my + 42, { size: 13, color: C.dim });
    if (ball) {
      const u = ball.t;
      if (u < 0.4) s.text(String(ball.v), mx, my - 130 + (u / 0.4) * 80, { size: 22, font: DFONT, color: C.cyan });
      else if (u > 0.6) s.text(String(f(ball.v)), mx + 105 + ((u - 0.6) / 0.4) * 60, my + 33, { size: 22, font: DFONT, color: C.gold });
    }
    // table
    const tx = W * 0.58;
    s.text('x', tx, 30, { size: 15, font: DFONT, color: C.cyan });
    s.text('y', tx + 70, 30, { size: 15, font: DFONT, color: C.gold });
    s.line(tx - 30, 44, tx + 100, 44, C.faint, 1.5);
    rows.forEach(([x, y], i) => {
      s.text(String(x), tx, 64 + i * 26, { size: 15, font: DFONT });
      s.text(String(y), tx + 70, 64 + i * 26, { size: 15, font: DFONT });
    });
    // mini graph
    const gx0 = W * 0.75;
    const gw = W * 0.23;
    const gy0 = H * 0.15;
    const gh = H * 0.7;
    s.rect(gx0, gy0, gw, gh, { stroke: C.faint, lw: 1, r: 8 });
    const ys = rows.map((r) => r[1]);
    const ymax = Math.max(10, ...ys.map(Math.abs));
    const X = (x: number) => gx0 + ((x + 7) / 18) * gw;
    const Y = (y: number) => gy0 + gh / 2 - (y / ymax) * (gh / 2) * 0.9;
    s.line(gx0, Y(0), gx0 + gw, Y(0), C.faint, 1);
    s.line(X(0), gy0, X(0), gy0 + gh, C.faint, 1);
    for (const [x, y] of rows) s.circle(X(x), Y(y), 5, { fill: C.gold, glow: C.gold });
    readout.set(revealed ? `$${rule()}$` : 'Find the rule: $y = mx + b$');
    note.set(revealed ? 'Each input gives **exactly one** output: that’s a function. Watch the points line up!' : 'Feed inputs and study the table. What rule turns $x$ into $y$?');
  };
  return () => s.destroy();
};

export default widget;
