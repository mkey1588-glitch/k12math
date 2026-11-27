/** Arrays & area models: equal groups, unit squares, distributive split, partial products, sharing, fraction × fraction. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, answer, gridSizer, SPECS, type Widget, type AnswerCtx, type AnswerHandle, keys, handleR } from '../kit';
import { sfx } from '../../core/audio';
import { Frac } from '../../core/frac';
import { GRID_MAX, type States, type TaskOf } from '../answers';

/** Answer mode `build`: make an array of rows × columns (drag the corner, tap a dot, the buttons or the arrow keys). */
function buildMode(host: HTMLElement, a: AnswerCtx, color: string): AnswerHandle<States['array']> {
  const t = a.task as TaskOf<'array'>;
  const spec = SPECS.array;
  const root = answer.root(host, a.big, 'aw-array');
  const st0 = spec.start(t);
  const live = answer.live(root);
  let locked = () => false;
  const report = (rows: number, cols: number) => {
    sfx.tick();
    live.set(spec.say(t, { rows, cols }));
    a.change({ rows, cols });
  };
  const g = gridSizer(root, { max: GRID_MAX, rows: st0.rows, cols: st0.cols, cell: 'dot', color, big: a.big, labels: (r, c) => [`${c} in each row`, `${r} row${r === 1 ? '' : 's'}`], change: report, locked: () => locked() });
  const h = answer.handle<States['array']>({ get: () => ({ rows: g.get()[0], cols: g.get()[1] }), set: (s) => g.set(s.rows, s.cols), destroy: () => root.remove(), onLock: () => root.classList.add('locked') });
  locked = h.locked;
  const step = (dr: number, dc: number) => () => !locked() && g.set(g.get()[0] + dr, g.get()[1] + dc);
  answer.buttons(root, [
    { label: '− row', aria: 'Remove a row', on: step(-1, 0) },
    { label: '+ row', aria: 'Add a row', on: step(1, 0) },
    { label: '− column', aria: 'Remove a column', on: step(0, -1) },
    { label: '+ column', aria: 'Add a column', on: step(0, 1) },
  ]);
  answer.help(root, spec.help(t, a.big));
  live.set(spec.say(t, st0));
  return h.handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return buildMode(host, ctx.answer, ctx.color);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'array';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const col = ctx.color;

  if (mode === 'array' || mode === 'area') {
    let rows: number = p.rows ?? 3;
    let cols: number = p.cols ?? 4;
    let turn = 0;
    let turnT = 0;
    let shown = 0;
    const N = () => rows * cols;
    const rs = ui.slider(controls, { label: 'Rows', min: 1, max: 10, value: rows, onInput: (v) => ((rows = v), (shown = 0)) });
    const cs = ui.slider(controls, { label: 'Columns', min: 1, max: 12, value: cols, onInput: (v) => ((cols = v), (shown = 0)) });
    ui.button(controls, '🔄 Turn it', () => {
      turnT = 1;
      sfx.whoosh();
    });
    if (p.factors) {
      ui.button(controls, '🧩 Next factor pair', () => {
        const n = N();
        const pairs: [number, number][] = [];
        for (let a = 1; a <= n; a++) if (n % a === 0 && n / a <= 12 && a <= 10) pairs.push([a, n / a]);
        const i = pairs.findIndex(([a]) => a === rows);
        const [a, b] = pairs[(i + 1) % pairs.length];
        rows = a;
        cols = b;
        rs.set(a);
        cs.set(b);
        shown = N();
        sfx.pop();
      });
    }
    s.draw = (t, dt) => {
      if (turnT > 0) {
        turnT -= dt * 1.6;
        if (turnT <= 0) {
          [rows, cols] = [cols > 10 ? 10 : cols, rows];
          rs.set(rows);
          cs.set(cols);
          turnT = 0;
          shown = N();
        }
      }
      shown = approach(shown, N(), dt, 6);
      const cell = Math.min((s.w - 80) / cols, (s.h - 90) / rows, 56);
      const W = cell * cols;
      const H = cell * rows;
      const g = s.g;
      g.save();
      g.translate(s.w / 2, s.h / 2 + 10);
      if (turnT > 0) g.rotate((1 - turnT) * (Math.PI / 2));
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const k = r * cols + c;
          const a = Math.max(0, Math.min(1, shown - k));
          const x = -W / 2 + c * cell;
          const y = -H / 2 + r * cell;
          if (mode === 'area') {
            s.rect(x + 1, y + 1, cell - 2, cell - 2, { fill: `rgba(96,165,250,${0.12 + 0.5 * a})`, stroke: 'rgba(147,197,253,.8)', lw: 1.5, r: 3 });
          } else if (a > 0) s.circle(x + cell / 2, y + cell / 2, cell * 0.32 * a, { fill: r % 2 ? col : C.violet, glow: col });
        }
      if (mode === 'area') s.rect(-W / 2, -H / 2, W, H, { stroke: C.white, lw: 3 });
      g.restore();
      s.text(`${cols}`, s.w / 2, s.h / 2 + 10 - H / 2 - 18, { size: 16, font: DFONT, color: C.gold });
      s.text(`${rows}`, s.w / 2 - W / 2 - 18, s.h / 2 + 10, { size: 16, font: DFONT, color: C.gold });
      const rep = Array(Math.min(rows, 6)).fill(cols).join(' + ') + (rows > 6 ? ' + …' : '');
      readout.set(`$${rows} \\times ${cols} = ${N()}$`);
      note.set(mode === 'area' ? `**${N()}** unit squares cover a ${rows} by ${cols} rectangle: area = rows × columns.` : `${rows} rows of ${cols}: $${rep} = ${N()}$`);
    };
    return () => s.destroy();
  }

  if (mode === 'distributive') {
    const a: number = p.a ?? 7;
    let b: number = p.b ?? 5;
    let c: number = p.c ?? 3;
    const total = b + c;
    const alg = !!p.algebra;
    const sl = ui.slider(controls, { label: 'Split', min: 1, max: Math.max(2, total - 1), value: b, onInput: (v) => ((b = v), (c = total - v)) });
    s.pointer({
      move: (x) => {
        if (!s.dragging) return;
        const cell = Math.min((s.w - 100) / total, (s.h - 110) / a, 48);
        const x0 = s.w / 2 - (cell * total) / 2;
        const nb = Math.max(1, Math.min(total - 1, Math.round((x - x0) / cell)));
        if (nb !== b) {
          b = nb;
          c = total - nb;
          sl.set(b);
          sfx.tick();
        }
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Gold divider',
        min: 1,
        max: total - 1,
        value: () => b,
        text: () => `${a} times ${b} plus ${a} times ${c}`,
        step: (d, big) => {
          b = Math.max(1, Math.min(total - 1, b + d * (big ? 3 : 1)));
          c = total - b;
          sl.set(b);
          sfx.tick();
        },
        at: () => {
          const cell = Math.min((s.w - 100) / total, (s.h - 110) / a, 48);
          return [s.w / 2 - (cell * total) / 2 + b * cell, s.h / 2 - (cell * a) / 2 + 10 - 16];
        },
      },
    ]);
    s.draw = (t) => {
      const cell = Math.min((s.w - 100) / total, (s.h - 110) / a, 48);
      const W = cell * total;
      const H = cell * a;
      const x0 = s.w / 2 - W / 2;
      const y0 = s.h / 2 - H / 2 + 10;
      for (let r = 0; r < a; r++)
        for (let k = 0; k < total; k++) {
          const left = k < b;
          s.rect(x0 + k * cell + 1, y0 + r * cell + 1, cell - 2, cell - 2, { fill: left ? 'rgba(34,211,238,.45)' : 'rgba(244,114,182,.45)', r: 3 });
        }
      const sx = x0 + b * cell;
      s.line(sx, y0 - 14, sx, y0 + H + 14, C.gold, 4);
      s.circle(sx, y0 - 16, handleR(7), { fill: C.gold, glow: C.gold });
      s.text(alg ? 'x' : String(b), x0 + (b * cell) / 2, y0 - 22, { size: 16, font: DFONT, color: C.cyan });
      s.text(String(c), sx + (c * cell) / 2, y0 - 22, { size: 16, font: DFONT, color: C.pink });
      s.text(String(a), x0 - 20, y0 + H / 2, { size: 16, font: DFONT, color: C.gold });
      s.text(alg ? `${a}x` : String(a * b), x0 + (b * cell) / 2, y0 + H / 2, { size: 20, font: DFONT, shadow: true });
      s.text(String(a * c), sx + (c * cell) / 2, y0 + H / 2, { size: 20, font: DFONT, shadow: true });
      readout.set(alg ? `$${a}(x + ${c}) = ${a}x + ${a * c}$` : `$${a} \\times (${b} + ${c}) = ${a} \\times ${b} + ${a} \\times ${c} = ${a * b} + ${a * c} = ${a * total}$`);
      note.set('Drag the gold divider: the rectangle splits, but the **total area never changes**.');
    };
    return () => s.destroy();
  }

  if (mode === 'partial') {
    let A: number = p.a ?? 23;
    let B: number = p.b ?? 14;
    ui.slider(controls, { label: 'Top', min: 11, max: 99, value: A, onInput: (v) => (A = v) });
    ui.slider(controls, { label: 'Side', min: 11, max: 99, value: B, onInput: (v) => (B = v) });
    s.draw = () => {
      const at = Math.floor(A / 10) * 10;
      const ao = A % 10;
      const bt = Math.floor(B / 10) * 10;
      const bo = B % 10;
      const k = Math.min((s.w - 120) / A, (s.h - 140) / B);
      const x0 = s.w / 2 - (A * k) / 2 + 10;
      const y0 = s.h / 2 - (B * k) / 2 + 28;
      const parts: [number, number, number, number, string][] = [
        [0, 0, at, bt, C.blue],
        [at, 0, ao, bt, C.green],
        [0, bt, at, bo, C.green],
        [at, bt, ao, bo, C.gold],
      ];
      for (const [x, y, w, h, c] of parts) {
        if (!w || !h) continue;
        s.rect(x0 + x * k, y0 + y * k, w * k, h * k, { fill: c + '55', stroke: c, lw: 2 });
        s.text(String(w * h), x0 + (x + w / 2) * k, y0 + (y + h / 2) * k, { size: Math.min(22, Math.max(11, Math.min(w, h) * k * 0.3)), font: DFONT, shadow: true });
      }
      s.text(String(at), x0 + (at * k) / 2, y0 - 14, { size: 15, color: C.blue, font: DFONT });
      if (ao) s.text(String(ao), x0 + (at + ao / 2) * k, y0 - 14, { size: 15, color: C.green, font: DFONT });
      s.text(String(bt), x0 - 18, y0 + (bt * k) / 2, { size: 15, color: C.blue, font: DFONT });
      if (bo) s.text(String(bo), x0 - 18, y0 + (bt + bo / 2) * k, { size: 15, color: C.green, font: DFONT });
      readout.set(`$${A} \\times ${B} = ${at * bt} + ${ao * bt} + ${at * bo} + ${ao * bo} = ${A * B}$`);
      note.set(`$(${at} + ${ao})(${bt} + ${bo})$: four partial products, one for each rectangle.`);
    };
    return () => s.destroy();
  }

  if (mode === 'share') {
    let total: number = p.total ?? 12;
    let groups: number = p.groups ?? 3;
    const fracMode = !!p.frac;
    let dealt = 0;
    let playing = false;
    let timer = 0;
    ui.slider(controls, { label: fracMode ? 'Pizzas' : 'Items', min: 1, max: fracMode ? 6 : 30, value: total, onInput: (v) => ((total = v), (dealt = 0)) });
    ui.slider(controls, { label: fracMode ? 'Friends' : 'Groups', min: 2, max: 8, value: groups, onInput: (v) => ((groups = v), (dealt = 0)) });
    ui.button(controls, '🃏 Deal', () => ((dealt = 0), (playing = true), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      const pieces = fracMode ? total * groups : total;
      if (playing) {
        timer += dt;
        if (timer > (fracMode ? 0.18 : 0.22)) {
          timer = 0;
          if (dealt < pieces - (fracMode ? 0 : total % groups)) {
            dealt++;
            sfx.tick();
          } else playing = false;
        }
      }
      const plateW = Math.min(150, (s.w - 40) / groups);
      const py = s.h * 0.68;
      for (let g = 0; g < groups; g++) {
        const cx = s.w / 2 + (g - (groups - 1) / 2) * plateW;
        s.circle(cx, py, plateW * 0.38, { fill: 'rgba(255,255,255,.05)', stroke: C.faint, lw: 2 });
        s.text(fracMode ? '🧑' : `#${g + 1}`, cx, py + plateW * 0.48, { size: 13, color: C.dim });
      }
      if (fracMode) {
        // pizzas on top, slices fly to friends
        const pw = Math.min(90, (s.w - 40) / total);
        for (let i = 0; i < total; i++) {
          const cx = s.w / 2 + (i - (total - 1) / 2) * pw;
          for (let k = 0; k < groups; k++) {
            const idx = i * groups + k;
            const a0 = (k / groups) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((k + 1) / groups) * Math.PI * 2 - Math.PI / 2;
            const moved = idx < dealt;
            const friend = idx % groups;
            const slot = Math.floor(idx / groups);
            const tx = s.w / 2 + (friend - (groups - 1) / 2) * plateW + (slot - (total - 1) / 2) * 10;
            const x = moved ? tx : cx;
            const y = moved ? py - slot * 3 : s.h * 0.32;
            const r = moved ? plateW * 0.28 : pw * 0.42;
            s.g.beginPath();
            s.g.moveTo(x, y);
            s.g.arc(x, y, r, a0, a1);
            s.g.closePath();
            s.g.fillStyle = moved ? C.orange : 'rgba(251,146,60,.55)';
            s.g.fill();
            s.g.strokeStyle = '#0a0f2b';
            s.g.lineWidth = 1.5;
            s.g.stroke();
          }
        }
        const f = new Frac(total, groups);
        readout.set(`$${total} \\div ${groups} = \\dfrac{${total}}{${groups}}${f.d !== groups || f.n !== total ? ` = ${f.tex()}` : ''}$ pizza each`);
        note.set(`Each pizza is cut into **${groups}** slices (each $\\tfrac{1}{${groups}}$). Every friend gets **${total}** slices: $\\tfrac{${total}}{${groups}}$ of a pizza.`);
      } else {
        const per = Math.floor(total / groups);
        for (let i = 0; i < total; i++) {
          const given = i < dealt;
          const grp = i % groups;
          const slot = Math.floor(i / groups);
          const cx = s.w / 2 + (grp - (groups - 1) / 2) * plateW;
          const x = given ? cx + ((slot % 4) - 1.5) * 14 : s.w / 2 + ((i % 15) - 7) * 22;
          const y = given ? py - 10 + Math.floor(slot / 4) * 14 : s.h * 0.26 + Math.floor(i / 15) * 26;
          s.glyph('🍪', x, y, given ? 18 : 22);
        }
        const rem = total % groups;
        readout.set(`$${total} \\div ${groups} = ${per}${rem ? `\\text{ R }${rem}` : ''}$`);
        note.set(dealt ? `Each group gets **${Math.floor(dealt / groups)}**${rem && !playing && dealt === total - rem ? `, with **${rem}** left over` : ''}.` : 'Press **Deal** to hand out the cookies one at a time, like dealing cards.');
      }
    };
    return () => s.destroy();
  }

  // fracmult: overlapping area model
  {
    let n1: number = p.n1 ?? 2;
    let d1: number = p.d1 ?? 3;
    let n2: number = p.n2 ?? 3;
    let d2: number = p.d2 ?? 4;
    ui.slider(controls, { label: '$a$', aria: 'Numerator of a', min: 1, max: 10, value: n1, onInput: (v) => (n1 = Math.min(v, d1)) });
    ui.slider(controls, { label: '/', aria: 'Denominator of a', min: 1, max: 10, value: d1, onInput: (v) => ((d1 = v), (n1 = Math.min(n1, v))) });
    ui.slider(controls, { label: '$b$', aria: 'Numerator of b', min: 1, max: 10, value: n2, onInput: (v) => (n2 = Math.min(v, d2)) });
    ui.slider(controls, { label: '/', aria: 'Denominator of b', min: 1, max: 10, value: d2, onInput: (v) => ((d2 = v), (n2 = Math.min(n2, v))) });
    s.draw = () => {
      const S = Math.min(s.w - 120, s.h - 130);
      const x0 = s.w / 2 - S / 2;
      const y0 = s.h / 2 - S / 2 + 28;
      s.rect(x0, y0, (S * n1) / d1, S, { fill: 'rgba(34,211,238,.28)' });
      s.rect(x0, y0 + S - (S * n2) / d2, S, (S * n2) / d2, { fill: 'rgba(244,114,182,.28)' });
      s.rect(x0, y0 + S - (S * n2) / d2, (S * n1) / d1, (S * n2) / d2, { fill: 'rgba(252,211,77,.55)', stroke: C.gold, lw: 3 });
      for (let i = 1; i < d1; i++) s.line(x0 + (S * i) / d1, y0, x0 + (S * i) / d1, y0 + S, 'rgba(255,255,255,.35)', 1.5);
      for (let j = 1; j < d2; j++) s.line(x0, y0 + (S * j) / d2, x0 + S, y0 + (S * j) / d2, 'rgba(255,255,255,.35)', 1.5);
      s.rect(x0, y0, S, S, { stroke: C.white, lw: 3 });
      s.text(`${n1}/${d1}`, x0 + (S * n1) / d1 / 2, y0 - 14, { size: 15, color: C.cyan, font: DFONT });
      s.text(`${n2}/${d2}`, x0 - 26, y0 + S - (S * n2) / d2 / 2, { size: 15, color: C.pink, font: DFONT });
      const pr = new Frac(n1 * n2, d1 * d2);
      readout.set(`$\\dfrac{${n1}}{${d1}} \\times \\dfrac{${n2}}{${d2}} = \\dfrac{${n1 * n2}}{${d1 * d2}}${pr.d !== d1 * d2 ? ` = ${pr.tex()}` : ''} \\approx ${nfmt(pr.val, 3)}$`);
      note.set(`The gold overlap is **${n1 * n2}** of the **${d1 * d2}** equal parts of the whole square.`);
    };
    return () => s.destroy();
  }
};

export default widget;
