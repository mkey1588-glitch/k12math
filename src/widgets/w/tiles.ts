/** Algebra tiles: multiply binomials, factor trinomials into rectangles, complete the square. */
import { Surface, frame, ui, C, DFONT, approach, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { expr } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'multiply';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const X = 3.4; // length of x relative to unit

  const drawTile = (x: number, y: number, w: number, h: number, kind: 'x2' | 'x' | '1', neg: boolean, alpha = 1) => {
    const fill = neg ? `rgba(251,113,133,${0.55 * alpha})` : kind === 'x2' ? `rgba(96,165,250,${0.55 * alpha})` : kind === 'x' ? `rgba(52,211,153,${0.55 * alpha})` : `rgba(252,211,77,${0.6 * alpha})`;
    s.rect(x + 1, y + 1, w - 2, h - 2, { fill, stroke: neg ? C.red : kind === 'x2' ? C.blue : kind === 'x' ? C.green : C.gold, lw: 1.5, r: 3 });
  };

  /** Draw the rectangle for (x + a)(x + b) with tile size u. */
  const drawRect = (a: number, b: number, u: number, x0: number, y0: number, alpha = 1) => {
    const xw = X * u;
    // top-left x²
    drawTile(x0, y0, xw, xw, 'x2', false, alpha);
    // right column strips: |a| x-tiles vertical
    for (let i = 0; i < Math.abs(a); i++) drawTile(x0 + xw + i * u, y0, u, xw, 'x', a < 0, alpha);
    for (let j = 0; j < Math.abs(b); j++) drawTile(x0, y0 + xw + j * u, xw, u, 'x', b < 0, alpha);
    for (let i = 0; i < Math.abs(a); i++) for (let j = 0; j < Math.abs(b); j++) drawTile(x0 + xw + i * u, y0 + xw + j * u, u, u, '1', a * b < 0, alpha);
    s.text('x', x0 + xw / 2, y0 - 14, { size: 16, font: DFONT, color: C.cyan });
    if (a) s.text(`${a > 0 ? '+' : '−'}${Math.abs(a)}`, x0 + xw + (Math.abs(a) * u) / 2, y0 - 14, { size: 16, font: DFONT, color: a > 0 ? C.gold : C.red });
    s.text('x', x0 - 16, y0 + xw / 2, { size: 16, font: DFONT, color: C.cyan });
    if (b) s.text(`${b > 0 ? '+' : '−'}${Math.abs(b)}`, x0 - 18, y0 + xw + (Math.abs(b) * u) / 2, { size: 16, font: DFONT, color: b > 0 ? C.gold : C.red });
  };

  if (mode === 'multiply') {
    let a: number = p.a ?? 3;
    let b: number = p.b ?? 2;
    ui.slider(controls, { label: '$a$', min: -5, max: 6, value: a, onInput: (v) => (a = v) });
    ui.slider(controls, { label: '$b$', min: -5, max: 6, value: b, onInput: (v) => (b = v) });
    s.draw = () => {
      const u = Math.min((s.w - 120) / (X + Math.abs(a)), (s.h - 100) / (X + Math.abs(b)), 46);
      const W = (X + Math.abs(a)) * u;
      const H = (X + Math.abs(b)) * u;
      drawRect(a, b, u, s.w / 2 - W / 2 + 10, s.h / 2 - H / 2 + 12);
      const sgn = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);
      readout.set(`$(x ${sgn(a)})(x ${sgn(b)}) = ${expr([1, 'x^2'], [a + b, 'x'], [a * b, ''])}$`);
      note.set(`1 blue $x^2$ · **${Math.abs(a) + Math.abs(b)}** green/red $x$-tiles (they combine to ${a + b}x) · **${Math.abs(a * b)}** unit tiles${a * b < 0 ? ' (negative)' : ''}`);
    };
    return () => s.destroy();
  }

  if (mode === 'factor') {
    let B: number = p.b ?? 7;
    let Cc: number = p.c ?? 12;
    let arranged = 0;
    let target = 0;
    const find = (): [number, number] | null => {
      for (let m = -12; m <= 12; m++) {
        const n = B - m;
        if (m * n === Cc && m <= n) return [m, n];
      }
      return null;
    };
    ui.slider(controls, { label: '$b$', min: -8, max: 9, value: B, onInput: (v) => ((B = v), (target = arranged = 0)) });
    ui.slider(controls, { label: '$c$', min: -12, max: 20, value: Cc, onInput: (v) => ((Cc = v), (target = arranged = 0)) });
    ui.button(controls, '🧩 Arrange into a rectangle', () => ((target = 1), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      arranged = approach(arranged, target, dt, 3);
      const f = find();
      const sgn = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);
      readout.set(`$${expr([1, 'x^2'], [B, 'x'], [Cc, ''])}${f && target ? ` = (x ${sgn(f[0])})(x ${sgn(f[1])})` : ''}$`);
      if (!f) {
        note.set(`No two integers multiply to **${Cc}** and add to **${B}**: this trinomial **can’t** be factored over the integers.`);
      } else note.set(target ? `Rectangle found! Sides $x ${sgn(f[0])}$ and $x ${sgn(f[1])}$ because ${f[0]} × ${f[1]} = ${Cc} and ${f[0]} + ${f[1]} = ${B}.` : `Find two numbers that **multiply to ${Cc}** and **add to ${B}**. Then press Arrange.`);
      const u = 30;
      if (f && arranged > 0.02) {
        const W = (X + Math.abs(f[0])) * u;
        const H = (X + Math.abs(f[1])) * u;
        drawRect(f[0], f[1], u, s.w / 2 - W / 2, s.h / 2 - H / 2 + 12, arranged);
      }
      if (arranged < 0.98) {
        // loose pile of tiles
        const alpha = 1 - arranged;
        let x = 40;
        drawTile(x, 70, X * u * 0.7, X * u * 0.7, 'x2', false, alpha);
        x += X * u * 0.7 + 16;
        for (let i = 0; i < Math.abs(B); i++) drawTile(x + i * (u * 0.7 + 6), 70, u * 0.7, X * u * 0.7, 'x', B < 0, alpha);
        x = 40;
        for (let i = 0; i < Math.abs(Cc); i++) drawTile(x + (i % 12) * (u * 0.7 + 5), 70 + X * u * 0.7 + 18 + Math.floor(i / 12) * (u * 0.7 + 5), u * 0.7, u * 0.7, '1', Cc < 0, alpha);
      }
    };
    return () => s.destroy();
  }

  // complete the square
  {
    let B: number = p.b ?? 6;
    let done = 0;
    let target = 0;
    ui.slider(controls, { label: '$b$ (even)', min: 2, max: 10, step: 2, value: B, onInput: (v) => ((B = v), (target = done = 0)) });
    ui.button(controls, '✨ Complete the square', () => ((target = 1), sfx.unlock()), 'primary');
    s.draw = (t, dt) => {
      done = approach(done, target, dt, 3);
      const h = B / 2;
      const u = Math.min((s.w - 140) / (X + h), (s.h - 100) / (X + h), 44);
      const W = (X + h) * u;
      const x0 = s.w / 2 - W / 2 + 10;
      const y0 = s.h / 2 - W / 2 + 12;
      const xw = X * u;
      drawTile(x0, y0, xw, xw, 'x2', false);
      for (let i = 0; i < h; i++) drawTile(x0 + xw + i * u, y0, u, xw, 'x', false);
      for (let j = 0; j < h; j++) drawTile(x0, y0 + xw + j * u, xw, u, 'x', false);
      for (let i = 0; i < h; i++)
        for (let j = 0; j < h; j++) {
          if (done > 0.02) drawTile(x0 + xw + i * u, y0 + xw + j * u, u, u, '1', false, done);
          else s.rect(x0 + xw + i * u + 2, y0 + xw + j * u + 2, u - 4, u - 4, { stroke: C.gold, lw: 1.5, r: 3 });
        }
      s.text('x', x0 + xw / 2, y0 - 14, { size: 16, font: DFONT, color: C.cyan });
      s.text(`+${h}`, x0 + xw + (h * u) / 2, y0 - 14, { size: 16, font: DFONT, color: C.gold });
      readout.set(done > 0.5 ? `$x^2 + ${B}x + ${h * h} = (x + ${h})^2$` : `$x^2 + ${B}x + \\,?$`);
      note.set(done > 0.5 ? `Adding **${h * h}** unit tiles completes a perfect square of side $x + ${h}$.` : `Split the ${B} $x$-tiles in half (${h} on each side). The missing corner needs $(${B}/2)^2$ unit tiles.`);
    };
    return () => s.destroy();
  }
};

export default widget;
