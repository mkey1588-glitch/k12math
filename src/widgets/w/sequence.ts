/** Pattern builder: repeating cores, growing towers, arithmetic & geometric sequences, series, doubling, discovering e, Pascal’s triangle. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, PALETTE, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'repeat';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'repeat') {
    const sets = ['🔴🔵🟢', '⭐🌙☀️', '🐶🐱🐭', '🔺🟦🟡'];
    let si = 0;
    let core: string = p.core ?? 'AB';
    let shown = 8;
    let guess = '';
    const sym = () => Array.from(sets[si]);
    const item = (i: number) => sym()['ABC'.indexOf(core[i % core.length])];
    ui.seg(controls, ['AB', 'AAB', 'ABC', 'ABB', 'AABB'].map((c) => ({ label: c, value: c })), core, (v) => ((core = v), (shown = 8), (guess = '')));
    ui.button(controls, '🎨', () => ((si = (si + 1) % sets.length), (guess = '')));
    const opts = () => sym().slice(0, new Set(core).size);
    const choiceBtns: HTMLButtonElement[] = [];
    for (let k = 0; k < 3; k++) {
      const b = ui.button(controls, '?', () => {
        const ch = opts()[k];
        if (!ch) return;
        if (ch === item(shown)) {
          shown++;
          guess = '✓';
          sfx.correct(Math.min(8, shown - 8));
        } else {
          guess = '✗';
          sfx.wrong();
        }
      });
      choiceBtns.push(b);
    }
    s.draw = (t) => {
      opts().forEach((o, k) => (choiceBtns[k].textContent = o));
      choiceBtns.forEach((b, k) => (b.style.display = k < opts().length ? '' : 'none'));
      const n = Math.min(shown + 1, 14);
      const start = Math.max(0, shown + 1 - 14);
      const cell = Math.min(64, (s.w - 40) / 14);
      const x0 = (s.w - cell * n) / 2;
      for (let i = 0; i < n; i++) {
        const idx = start + i;
        const x = x0 + i * cell + cell / 2;
        const y = s.h / 2;
        if (idx % core.length === 0) s.rect(x - cell / 2 + 2, y - cell * 0.7, cell * core.length - 4, cell * 1.4, { stroke: 'rgba(252,211,77,.25)', lw: 1.5, r: 12 });
        if (idx < shown) s.glyph(item(idx), x, y, cell * 0.7);
        else s.text('?', x, y, { size: cell * 0.7, font: DFONT, color: C.gold });
      }
      readout.set(`Core: **${core}** → ${Array.from(core).map((c) => sym()['ABC'.indexOf(c)]).join('')}`);
      note.set(guess === '✓' ? 'Yes! Keep going: what comes next?' : guess === '✗' ? 'Not quite. Find the part that repeats (the gold boxes).' : 'Which picture comes next? Tap your answer below.');
    };
    return () => s.destroy();
  }

  if (mode === 'growing' || mode === 'arithmetic' || mode === 'geometric') {
    let a: number = p.a ?? (mode === 'geometric' ? 1 : 3);
    let d: number = p.d ?? 4;
    let r: number = p.r ?? 2;
    let n = 6;
    const shown: number[] = Array(12).fill(0);
    ui.slider(controls, { label: mode === 'geometric' ? '$a_1$' : 'Start', min: mode === 'geometric' ? 1 : -5, max: 20, value: a, onInput: (v) => (a = v) });
    if (mode === 'geometric') ui.slider(controls, { label: '$r$', min: 0.5, max: 3, step: 0.5, value: r, onInput: (v) => (r = v) });
    else ui.slider(controls, { label: 'Add', min: -4, max: 10, value: d, onInput: (v) => (d = v) });
    ui.slider(controls, { label: 'Terms', min: 3, max: 10, value: n, onInput: (v) => (n = v) });
    s.draw = (t, dt) => {
      const term = (k: number) => (mode === 'geometric' ? a * r ** k : a + d * k);
      const vals = Array.from({ length: n }, (_, k) => term(k));
      const max = Math.max(1, ...vals.map(Math.abs));
      const bw = Math.min(70, (s.w - 60) / n);
      const x0 = (s.w - bw * n) / 2;
      const base = s.h - 46;
      const H = s.h - 110;
      vals.forEach((v, k) => {
        shown[k] = approach(shown[k], v, dt, 5);
        const hgt = (shown[k] / max) * H;
        const x = x0 + k * bw;
        if (mode === 'growing') {
          const blocks = Math.max(0, Math.round(shown[k]));
          const u = Math.min(bw * 0.8, H / Math.max(1, Math.max(...vals)));
          for (let b = 0; b < blocks; b++) s.rect(x + bw * 0.1, base - (b + 1) * u, bw * 0.8, u - 2, { fill: b < a ? 'rgba(34,211,238,.7)' : PALETTE[(Math.floor((b - a) / Math.max(1, d)) + 2) % PALETTE.length] + 'bb', r: 3 });
        } else s.rect(x + bw * 0.12, hgt >= 0 ? base - hgt : base, bw * 0.76, Math.abs(hgt), { fill: ctx.color + 'cc', r: 6 });
        s.text(nfmt(v, 2), x + bw / 2, (hgt >= 0 ? base - hgt : base + Math.abs(hgt)) - 12, { size: 12, font: DFONT });
        s.text(`n=${k + 1}`, x + bw / 2, base + 16, { size: 11, color: C.dim });
        if (k > 0 && mode !== 'growing') s.text(mode === 'geometric' ? `×${r}` : `${d >= 0 ? '+' : ''}${d}`, x, base - Math.max(hgt, (term(k - 1) / max) * H) - 30, { size: 11, color: C.gold });
      });
      s.line(20, base, s.w - 20, base, C.faint, 1.5);
      if (mode === 'geometric') readout.set(`$a_n = ${a} \\cdot ${r}^{\\,n-1}$ · $a_{10} = ${nfmt(a * r ** 9, 2)}$`);
      else readout.set(`$a_n = ${a} + ${d < 0 ? `(${d})` : d}(n - 1)$ · $a_{20} = ${a + 19 * d}$`);
      note.set(mode === 'geometric' ? 'Each term **multiplies** by the same ratio: exponential growth (or decay if r < 1).' : 'Each step **adds** the same amount: the terms grow like a straight line.');
    };
    return () => s.destroy();
  }

  if (mode === 'series') {
    let n = 1;
    ui.slider(controls, { label: 'Terms', min: 1, max: 12, value: n, onInput: (v) => ((n = v), sfx.tick()) });
    s.draw = () => {
      const S = Math.min(s.w * 0.55, s.h - 60);
      const x0 = 40;
      const y0 = (s.h - S) / 2;
      s.rect(x0, y0, S, S, { stroke: C.white, lw: 2 });
      let x = x0;
      let y = y0;
      let w = S;
      let hh = S;
      let sum = 0;
      for (let k = 1; k <= n; k++) {
        const col = PALETTE[k % PALETTE.length];
        if (k % 2) {
          s.rect(x, y, w / 2, hh, { fill: col + '99', stroke: '#0a0f2b', lw: 1 });
          if (w / 2 > 24) s.text(`1/${2 ** k}`, x + w / 4, y + hh / 2, { size: Math.max(10, 16 - k), font: DFONT });
          x += w / 2;
          w /= 2;
        } else {
          s.rect(x, y, w, hh / 2, { fill: col + '99', stroke: '#0a0f2b', lw: 1 });
          if (hh / 2 > 20) s.text(`1/${2 ** k}`, x + w / 2, y + hh / 4, { size: Math.max(10, 16 - k), font: DFONT });
          y += hh / 2;
          hh /= 2;
        }
        sum += 1 / 2 ** k;
      }
      const gx = x0 + S + 40;
      const gw = s.w - gx - 30;
      s.line(gx, s.h * 0.3, gx + gw, s.h * 0.3, C.gold, 1.5, [5, 5]);
      s.text('1', gx - 10, s.h * 0.3, { size: 13, color: C.gold });
      for (let k = 1; k <= 12; k++) {
        const v = 1 - 1 / 2 ** k;
        const bh = v * (s.h * 0.6);
        s.rect(gx + (k - 1) * (gw / 12) + 2, s.h * 0.9 - bh, gw / 12 - 4, bh, { fill: k <= n ? ctx.color : 'rgba(255,255,255,.06)', r: 3 });
      }
      readout.set(`$S_{${n}} = \\tfrac12 + \\tfrac14 + \\cdots + \\tfrac{1}{${2 ** n}} = ${nfmt(sum, 6)}$`);
      note.set('Each piece is half of what’s left. Infinitely many pieces, yet the total never passes **1**: the series **converges**.');
    };
    return () => s.destroy();
  }

  if (mode === 'doubling') {
    let g = 3;
    let shown = 8;
    ui.slider(controls, { label: 'Generation', min: 0, max: 10, value: g, onInput: (v) => ((g = v), sfx.pop()) });
    s.draw = (t, dt) => {
      const target = 2 ** g;
      shown = approach(shown, target, dt, 4);
      const n = Math.round(shown);
      const cols = Math.ceil(Math.sqrt(n * (s.w / s.h)));
      const cell = Math.min(60, (s.w - 40) / cols, (s.h - 40) / Math.ceil(n / cols));
      const x0 = (s.w - cols * cell) / 2;
      for (let i = 0; i < n; i++) s.circle(x0 + (i % cols) * cell + cell / 2, 26 + Math.floor(i / cols) * cell + cell / 2, cell * 0.38, { fill: 'rgba(52,211,153,.75)', stroke: '#a7f3d0', lw: cell > 8 ? 1.5 : 0 });
      readout.set(`$2^{${g}} = ${target.toLocaleString('en-US')}$ cells`);
      note.set('Every generation, each cell splits in two. Doubling 10 times gives over a **thousand**.');
    };
    return () => s.destroy();
  }

  if (mode === 'e') {
    let idx = 3;
    const ns = [1, 2, 4, 12, 52, 365, 8760, 525600, 31536000];
    const labels = ['yearly', 'twice a year', 'quarterly', 'monthly', 'weekly', 'daily', 'hourly', 'every minute', 'every second'];
    ui.slider(controls, { label: 'Compounding', min: 0, max: ns.length - 1, value: idx, fmt: (v) => labels[v], onInput: (v) => (idx = v) });
    s.draw = () => {
      const bw = (s.w - 80) / ns.length;
      const base = s.h - 40;
      const H = s.h - 110;
      const val = (n: number) => (1 + 1 / n) ** n;
      s.line(30, base - (Math.E / 3) * H, s.w - 20, base - (Math.E / 3) * H, C.gold, 1.5, [6, 5]);
      s.text('e ≈ 2.71828', s.w - 70, base - (Math.E / 3) * H - 12, { size: 12, color: C.gold });
      ns.forEach((n, k) => {
        const v = val(n);
        s.rect(40 + k * bw + 6, base - (v / 3) * H, bw - 12, (v / 3) * H, { fill: k <= idx ? ctx.color : 'rgba(255,255,255,.06)', r: 5 });
        if (k <= idx) s.text(nfmt(v, 4), 40 + k * bw + bw / 2, base - (v / 3) * H - 12, { size: 11, font: DFONT });
      });
      readout.set(`$\\left(1 + \\tfrac{1}{${ns[idx]}}\\right)^{${ns[idx]}} = ${nfmt(val(ns[idx]), 6)}$`);
      note.set(`\\$1 at 100% interest, compounded **${labels[idx]}**. The more often you compound, the closer you get to **e**, but never past it.`);
    };
    return () => s.destroy();
  }

  // Pascal's triangle
  let rows = 7;
  let odd = false;
  ui.slider(controls, { label: 'Rows', min: 3, max: 16, value: rows, onInput: (v) => (rows = v) });
  ui.button(controls, '✨ Color odd numbers', () => (odd = !odd));
  s.draw = () => {
    const tri: number[][] = [[1]];
    for (let i = 1; i < rows; i++) {
      const prev = tri[i - 1];
      tri.push(prev.map((x, j) => (j ? prev[j - 1] + x : 1)).concat(1));
    }
    const cell = Math.min((s.w - 20) / rows, (s.h - 84) / rows);
    tri.forEach((row, i) =>
      row.forEach((v, j) => {
        const x = s.w / 2 + (j - i / 2) * cell;
        const y = 70 + i * cell + cell / 2;
        const on = odd ? v % 2 === 1 : i === rows - 1;
        s.circle(x, y, cell * 0.44, { fill: on ? (odd ? 'rgba(244,114,182,.7)' : 'rgba(252,211,77,.35)') : 'rgba(255,255,255,.05)' });
        if (cell > 22) s.text(String(v), x, y, { size: Math.min(14, cell * 0.36), font: DFONT });
      }),
    );
    const last = tri[rows - 1];
    readout.set(`Row ${rows - 1}: ${last.slice(0, 9).join(' ')}${last.length > 9 ? ' …' : ''} · sum $= 2^{${rows - 1}} = ${2 ** (rows - 1)}$`);
    note.set(odd ? 'Odd entries form the **Sierpiński triangle** fractal!' : 'Each number is the **sum of the two above**. Row n lists the coefficients of $(a + b)^n$.');
  };
  return () => s.destroy();
};

export default widget;
