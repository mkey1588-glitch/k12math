/** Data lab: picture & bar graphs, dot plots, histograms, box plots, mean as balance point, MAD, standard deviation, comparing groups, sampling. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, PALETTE, type Widget, keys, hitR } from '../kit';
import { sfx } from '../../core/audio';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'dot';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'picture' || mode === 'bar') {
    const cats = mode === 'picture' ? [['🍫', 'Choc'], ['🍦', 'Vanilla'], ['🍓', 'Berry'], ['🍪', 'Cookie']] : [['🐱', 'Cats'], ['🐶', 'Dogs'], ['🐟', 'Fish'], ['🐦', 'Birds']];
    const scale: number = p.scale ?? 1;
    const vals = cats.map(() => (1 + Math.floor(Math.random() * 6)) * scale);
    const shown = vals.slice();
    let geo = { x0: 0, bw: 1, base: 0, H: 1, max: 10 };
    s.pointer({
      down: (x, y) => adjust(x, y),
      move: (x, y) => s.dragging && adjust(x, y),
    });
    const adjust = (x: number, y: number) => {
      const i = Math.floor((x - geo.x0) / geo.bw);
      if (i < 0 || i >= cats.length) return;
      const v = Math.max(0, Math.min(geo.max, Math.round(((geo.base - y) / geo.H) * geo.max / scale) * scale));
      if (v !== vals[i]) {
        vals[i] = v;
        sfx.tick();
      }
    };
    keys(
      s,
      cats.map(([, lab], i) => ({
        kind: 'value' as const,
        name: `${lab} bar`,
        min: 0,
        max: 10 * scale,
        value: () => vals[i],
        text: () => `${lab}: ${vals[i]}`,
        step: (d: number, big: boolean) => {
          vals[i] = Math.max(0, Math.min(10 * scale, vals[i] + d * scale * (big ? 3 : 1)));
          sfx.tick();
        },
        at: () => [geo.x0 + (i + 0.5) * geo.bw, geo.base - (shown[i] / geo.max) * geo.H] as [number, number],
      })),
    );
    s.draw = (t, dt) => {
      const max = 10 * scale;
      const x0 = 60;
      const bw = (s.w - x0 - 30) / cats.length;
      const base = s.h - 50;
      const H = s.h - 100;
      geo = { x0, bw, base, H, max };
      for (let v = 0; v <= max; v += scale) {
        const y = base - (v / max) * H;
        s.line(x0, y, s.w - 30, y, 'rgba(150,170,255,.08)', 1);
        if ((v / scale) % 2 === 0) s.text(String(v), x0 - 12, y, { size: 11, color: C.dim, align: 'right' });
      }
      cats.forEach(([e, lab], i) => {
        shown[i] = approach(shown[i], vals[i], dt, 8);
        const x = x0 + i * bw;
        if (mode === 'picture') {
          const n = Math.round(shown[i] / scale);
          for (let k = 0; k < n; k++) s.glyph(e, x + bw / 2, base - (k + 0.5) * (H / 10), Math.min(28, H / 11));
        } else {
          const hgt = (shown[i] / max) * H;
          s.rect(x + bw * 0.18, base - hgt, bw * 0.64, hgt, { fill: PALETTE[i] + 'cc', r: 6 });
        }
        s.text(mode === 'picture' ? e : lab, x + bw / 2, base + 18, { size: mode === 'picture' ? 20 : 13 });
        s.text(String(vals[i]), x + bw / 2, base - (shown[i] / max) * H - 12, { size: 13, font: DFONT, color: C.gold });
      });
      s.line(x0, base, s.w - 30, base, C.faint, 2);
      const tot = vals.reduce((a, b) => a + b, 0);
      const top = cats[vals.indexOf(Math.max(...vals))][1];
      readout.set(`Total **${tot}** · most: **${top}**${scale > 1 ? ` · each grid step = ${scale}` : ''}`);
      note.set('Drag a bar (or column) up and down to change the data. Compare heights to answer "how many more?"');
    };
    return () => s.destroy();
  }

  if (mode === 'compare') {
    const A = Array.from({ length: 16 }, () => Math.round(150 + (Math.random() - 0.5) * 22));
    let shift = 12;
    ui.slider(controls, { label: 'Shift group B', min: 0, max: 30, value: shift, onInput: (v) => (shift = v) });
    s.draw = () => {
      const B = A.map((v, i) => v + shift + ((i * 7) % 5) - 2);
      const lo = 130;
      const hi = 195;
      const X = (v: number) => 40 + ((v - lo) / (hi - lo)) * (s.w - 80);
      const mean = (d: number[]) => d.reduce((a, b) => a + b, 0) / d.length;
      const mad = (d: number[]) => d.reduce((a, b) => a + Math.abs(b - mean(d)), 0) / d.length;
      [A, B].forEach((d, g) => {
        const y = s.h * (0.38 + g * 0.36);
        const stacks: Record<number, number> = {};
        d.forEach((v) => {
          const k = Math.round(v);
          stacks[k] = (stacks[k] ?? 0) + 1;
          s.circle(X(k), y - stacks[k] * 12, 5.5, { fill: g ? C.pink : C.cyan });
        });
        s.line(X(lo), y, X(hi), y, C.faint, 1.5);
        s.line(X(mean(d)), y + 6, X(mean(d)), y - 70, C.gold, 2);
        s.text(g ? 'Basketball' : 'Soccer', 40, y - 80, { size: 13, color: g ? C.pink : C.cyan, align: 'left' });
      });
      for (let v = lo; v <= hi; v += 10) s.text(String(v), X(v), s.h - 18, { size: 11, color: C.dim });
      const gap = mean(B) - mean(A);
      const m = (mad(A) + mad(B)) / 2;
      readout.set(`Difference in means **${nfmt(gap, 1)} cm** ≈ **${nfmt(gap / m, 1)} MADs**`);
      note.set(gap / m > 2 ? 'More than 2 MADs apart: the groups are **clearly different**.' : 'The distributions **overlap a lot**: the difference may not mean much.');
    };
    return () => s.destroy();
  }

  if (mode === 'sample') {
    const pop = Array.from({ length: 400 }, () => Math.max(1, Math.round(5 + (Math.random() + Math.random() + Math.random() - 1.5) * 4)));
    const popMean = pop.reduce((a, b) => a + b, 0) / pop.length;
    let size = 10;
    const means: number[] = [];
    let current: number[] = [];
    ui.slider(controls, { label: 'Sample size', min: 5, max: 60, value: size, onInput: (v) => ((size = v), (means.length = 0)) });
    const take = (k: number) => {
      for (let j = 0; j < k; j++) {
        current = Array.from({ length: size }, () => Math.floor(Math.random() * pop.length));
        means.push(current.reduce((a, i) => a + pop[i], 0) / size);
      }
      sfx.pop();
    };
    ui.button(controls, '🎯 Take a sample', () => take(1), 'primary');
    ui.button(controls, '×50', () => take(50));
    s.draw = () => {
      // population grid
      const cols = 25;
      const cell = Math.min((s.w * 0.45) / cols, (s.h - 40) / 16);
      const chosen = new Set(current);
      pop.forEach((v, i) => s.circle(20 + (i % cols) * cell + cell / 2, 20 + Math.floor(i / cols) * cell + cell / 2, cell * 0.36, { fill: chosen.has(i) ? C.gold : `rgba(96,165,250,${0.2 + v / 14})` }));
      // dot plot of sample means
      const gx = s.w * 0.55;
      const gw = s.w - gx - 20;
      const base = s.h - 40;
      const X = (v: number) => gx + ((v - 2) / 6) * gw;
      s.line(gx, base, gx + gw, base, C.faint, 1.5);
      for (let v = 2; v <= 8; v++) s.text(String(v), X(v), base + 14, { size: 11, color: C.dim });
      const stacks: Record<string, number> = {};
      means.forEach((m) => {
        const k = (Math.round(m * 5) / 5).toFixed(1);
        stacks[k] = (stacks[k] ?? 0) + 1;
        s.circle(X(+k), base - stacks[k] * 7, 3.2, { fill: ctx.color });
      });
      s.line(X(popMean), base, X(popMean), 30, C.gold, 2, [5, 4]);
      s.text('true mean', X(popMean), 22, { size: 11, color: C.gold });
      readout.set(`Samples: **${means.length}** · last sample mean **${means.length ? nfmt(means[means.length - 1], 2) : '–'}** · true mean ${nfmt(popMean, 2)}`);
      note.set('Random samples give estimates that **cluster around the truth**. Bigger samples cluster **tighter**.');
    };
    return () => s.destroy();
  }

  // numeric data with draggable dots: dot, histogram, box, mean, spread, stddev
  let data: number[] = p.frac ? [0.75, 1, 1, 1.25, 0.75, 1.5, 1.25, 1] : [3, 4, 4, 5, 5, 5, 6, 7, 9, 12];
  const lo = 0;
  const hi = p.frac ? 2 : 15;
  const step = p.frac ? 0.25 : 1;
  let drag = -1;
  let bins = 5;
  let tilt = 0;
  if (mode === 'histogram') ui.slider(controls, { label: 'Bins', min: 2, max: 10, value: bins, onInput: (v) => (bins = v) });
  ui.button(controls, '+ value', () => {
    data.push(Math.round(((lo + hi) / 2) / step) * step);
    sfx.pop();
  });
  ui.button(controls, '− value', () => data.length > 2 && data.pop());
  ui.button(controls, '🎲 New data', () => {
    data = Array.from({ length: 8 + Math.floor(Math.random() * 6) }, () => Math.round((lo + (hi - lo) * (Math.random() * 0.7 + Math.random() * 0.3)) / step) * step);
  });
  const X = (v: number) => 40 + ((v - lo) / (hi - lo)) * (s.w - 80);
  const IV = (x: number) => lo + ((x - 40) / (s.w - 80)) * (hi - lo);
  const positions = () => {
    const stacks: Record<string, number> = {};
    return data.map((v) => {
      const k = v.toFixed(3);
      stacks[k] = (stacks[k] ?? 0) + 1;
      return stacks[k];
    });
  };
  s.pointer({
    down: (x, y) => {
      const base = s.h * 0.62;
      const pos = positions();
      drag = data.findIndex((v, i) => Math.hypot(X(v) - x, base - pos[i] * 18 - y) < hitR(12));
    },
    move: (x) => {
      if (drag >= 0 && s.dragging) {
        const nv = Math.max(lo, Math.min(hi, Math.round(IV(x) / step) * step));
        if (nv !== data[drag]) sfx.tick();
        data[drag] = nv;
      }
    },
    up: () => (drag = -1),
  });
  // Keyboard: choose a data point (it is ringed), then move it along the line.
  let pick = 0;
  /** The chosen point stays in range when values are removed or the data is new. */
  const chosen = () => (pick = Math.max(0, Math.min(pick, data.length - 1)));
  keys(
    s,
    [
      {
        kind: 'point',
        name: 'Data point',
        text: () => `point ${chosen() + 1} of ${data.length}: value ${data[chosen()]}. Up and down choose another point.`,
        nudge: (dx, dy, big) => {
          chosen();
          if (dy) pick = (pick - dy + data.length) % data.length;
          if (dx) {
            const nv = Math.max(lo, Math.min(hi, data[pick] + dx * step * (big ? 5 : 1)));
            if (nv !== data[pick]) sfx.tick();
            data[pick] = nv;
          }
        },
        at: () => {
          const pos = positions();
          return data.length ? [X(data[chosen()]), s.h * 0.62 - pos[chosen()] * 18] : null;
        },
      },
    ],
    { hint: 'Left and right move the chosen data point; up and down choose another one.' },
  );
  s.draw = (t, dt) => {
    const base = s.h * 0.62;
    const n = data.length;
    const sorted = data.slice().sort((a, b) => a - b);
    const mean = data.reduce((a, b) => a + b, 0) / n;
    const med = (arr: number[]) => (arr.length % 2 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2);
    const median = med(sorted);
    const half = Math.floor(n / 2);
    const q1 = med(sorted.slice(0, half));
    const q3 = med(sorted.slice(n % 2 ? half + 1 : half));
    const mad = data.reduce((a, b) => a + Math.abs(b - mean), 0) / n;
    const sd = Math.sqrt(data.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    s.line(30, base, s.w - 30, base, C.faint, 2);
    for (let v = lo; v <= hi + 1e-9; v += step * (p.frac ? 1 : 1)) {
      s.line(X(v), base, X(v), base + 6, C.faint, 1.5);
      if (!p.frac || Math.abs(v * 4 - Math.round(v * 4)) < 1e-9) s.text(p.frac ? (v === Math.floor(v) ? String(v) : `${Math.round(v * 4)}/4`) : String(v), X(v), base + 18, { size: 11, color: C.dim });
    }
    if (mode === 'histogram') {
      const w = (hi - lo) / bins;
      const counts = Array(bins).fill(0);
      data.forEach((v) => counts[Math.min(bins - 1, Math.floor((v - lo) / w))]++);
      const maxC = Math.max(...counts, 1);
      counts.forEach((c, i) => {
        const hgt = (c / maxC) * (base - 40);
        s.rect(X(lo + i * w) + 1, base - hgt, X(lo + (i + 1) * w) - X(lo + i * w) - 2, hgt, { fill: 'rgba(163,230,53,.45)', stroke: C.lime, lw: 1.5 });
        if (c) s.text(String(c), (X(lo + i * w) + X(lo + (i + 1) * w)) / 2, base - hgt - 10, { size: 12, font: DFONT });
      });
      readout.set(`${bins} bins of width ${nfmt(w, 2)} · n = ${n}`);
      note.set('A **histogram** groups values into intervals. Change the bin count: the overall **shape** should stay recognizable.');
      return;
    }
    const pos = positions();
    data.forEach((v, i) => s.circle(X(v), base - pos[i] * 18, 7, { fill: i === drag ? C.gold : ctx.color, stroke: '#0a0f2b', lw: 1.5 }));
    if (mode === 'box') {
      const y = s.h * 0.82;
      s.line(X(sorted[0]), y, X(q1), y, C.text, 2);
      s.line(X(q3), y, X(sorted[n - 1]), y, C.text, 2);
      s.rect(X(q1), y - 18, X(q3) - X(q1), 36, { fill: 'rgba(167,139,250,.3)', stroke: C.violet, lw: 2.5 });
      s.line(X(median), y - 18, X(median), y + 18, C.gold, 3);
      [sorted[0], sorted[n - 1]].forEach((v) => s.line(X(v), y - 10, X(v), y + 10, C.text, 2));
      readout.set(`min ${nfmt(sorted[0])} · Q1 ${nfmt(q1)} · median ${nfmt(median)} · Q3 ${nfmt(q3)} · max ${nfmt(sorted[n - 1])} · IQR **${nfmt(q3 - q1)}**`);
      note.set('The box holds the **middle half** of the data. Drag dots and watch the five-number summary update.');
    } else if (mode === 'mean') {
      tilt = approach(tilt, 0, dt, 4);
      s.poly([[X(mean), base + 4], [X(mean) - 14, base + 30], [X(mean) + 14, base + 30]], { fill: C.gold });
      s.line(X(median), base + 36, X(median), base + 52, C.pink, 3);
      s.text('median', X(median), base + 64, { size: 11, color: C.pink });
      readout.set(`mean **${nfmt(mean, 2)}** (the balance point ▲) · median **${nfmt(median, 2)}**`);
      note.set('The mean is where the data **balances**, like a seesaw. Drag a dot far right: the mean chases it, the median barely moves.');
    } else if (mode === 'spread') {
      data.forEach((v, i) => s.line(X(mean), base - pos[i] * 18, X(v), base - pos[i] * 18, 'rgba(244,114,182,.6)', 2));
      s.line(X(mean), 30, X(mean), base, C.gold, 2, [5, 4]);
      readout.set(`mean ${nfmt(mean, 2)} · range ${nfmt(sorted[n - 1] - sorted[0])} · MAD **${nfmt(mad, 2)}**`);
      note.set('**MAD** averages the pink distances from the mean: the typical distance of a value from the center.');
    } else if (mode === 'stddev') {
      s.rect(X(mean - sd), 26, X(mean + sd) - X(mean - sd), base - 26, { fill: 'rgba(124,92,255,.14)' });
      s.line(X(mean), 26, X(mean), base, C.gold, 2);
      readout.set(`$\\bar x = ${nfmt(mean, 2)}$ · $\\sigma = ${nfmt(sd, 2)}$ · shaded: within one $\\sigma$`);
      note.set('Standard deviation is the **root-mean-square** distance from the mean. Outliers stretch it a lot!');
    } else {
      readout.set(`n = ${n} · mean ${nfmt(mean, 2)} · median ${nfmt(median, 2)} · range ${nfmt(sorted[n - 1] - sorted[0])}`);
      note.set('Each dot is one value. Look for the **center**, the **spread**, clusters, gaps and outliers. Drag dots to change the data.');
    }
  };
  return () => s.destroy();
};

export default widget;
