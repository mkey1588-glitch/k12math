/** Number line: hops, addition/subtraction, skip counting, fractions, decimals, integers, rounding, inequalities, absolute value. */
import { Surface, frame, ui, C, DFONT, approach, clamp, nfmt, keys, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { Frac } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'hop';
  let min: number = p.min ?? (mode === 'integer' || mode === 'absolute' ? -10 : 0);
  let max: number = p.max ?? (mode === 'fraction' || mode === 'decimal' ? 2 : 20);
  let step: number = p.step ?? (mode === 'decimal' ? 0.1 : 1);
  let denom: number = p.denom ?? 4;
  let a: number = p.a ?? (mode === 'round' ? 37 : mode === 'fraction' ? 0.75 : mode === 'decimal' ? 0.4 : 3);
  let b: number = p.b ?? 2;
  let k: number = p.k ?? 5;
  let marker = a;
  let mpos = a;
  const hops: { from: number; to: number; t: number }[] = [];
  let hopQueue: number[] = [];
  let hopTimer = 0;
  let incl = true;
  let dir: '>' | '<' = '>';
  let dragging = false;
  const shownNote = ui.note(overlay);
  // The note says what the line shows; screen readers hear it once it settles.
  const heard = ui.say(controls);
  const note = { set: (m: string) => (shownNote.set(m), heard.set(m)) };
  const big = ui.note(overlay, 'w-big');
  if (mode === 'round') {
    min = p.min ?? 30;
    max = p.max ?? 50;
  }
  if (mode !== 'add' && mode !== 'sub' && mode !== 'integer') {
    a = Math.min(max, Math.max(min, a));
    marker = mpos = a;
  }

  const pad = 46;
  const X = (v: number) => pad + ((v - min) / (max - min)) * (s.w - pad * 2);
  const V = (x: number) => min + ((x - pad) / (s.w - pad * 2)) * (max - min);
  const lineY = () => s.h * 0.58;

  const snapTo = (v: number) => {
    const st = mode === 'fraction' ? 1 / denom : mode === 'decimal' ? step / (p.fine ? 10 : 1) : mode === 'round' ? 1 : 1;
    return clamp(Math.round(v / st) * st, min, max);
  };

  const queueHops = (from: number, n: number, size: number) => {
    hops.length = 0;
    hopQueue = [];
    let cur = from;
    for (let i = 0; i < Math.abs(n); i++) {
      const nxt = cur + Math.sign(n) * size;
      hopQueue.push(cur, nxt);
      cur = nxt;
    }
    hopTimer = 0;
    marker = from;
    mpos = from;
  };

  s.pointer({
    down: (x, y) => {
      if (Math.abs(y - lineY()) < 60) {
        dragging = true;
        marker = snapTo(V(x));
        sfx.tick();
      }
    },
    move: (x) => {
      if (dragging && s.dragging) {
        const v = snapTo(V(x));
        if (v !== marker) sfx.tick();
        marker = v;
        if (mode === 'round' || mode === 'absolute' || mode === 'fraction' || mode === 'decimal' || mode === 'integer' || mode === 'inequality' || mode === 'hop') a = marker;
      }
    },
    up: () => (dragging = false),
  });
  /** The marker as a learner reads it. */
  const said = (v: number) => (mode === 'fraction' ? new Frac(Math.round(v * denom), denom, false).str() : nfmt(v, mode === 'decimal' ? (step === 0.01 ? 2 : 1) : 2));
  const moves = () => mode === 'round' || mode === 'absolute' || mode === 'fraction' || mode === 'decimal' || mode === 'integer' || mode === 'inequality' || mode === 'hop';
  keys(s, [
    {
      kind: 'value',
      name: 'Marker',
      min,
      max,
      value: () => marker,
      text: () => said(marker),
      step: (d, isBig) => {
        const st = mode === 'fraction' ? 1 / denom : mode === 'decimal' ? step : 1;
        const v = snapTo(marker + d * st * (isBig ? (mode === 'round' && k === 100 ? 10 : 5) : 1));
        if (v === marker) return;
        marker = v;
        if (moves()) a = marker;
        sfx.tick();
      },
      home: () => ((marker = snapTo(min)), moves() && (a = marker)),
      end: () => ((marker = snapTo(max)), moves() && (a = marker)),
      at: () => [X(mpos), lineY()],
    },
  ]);

  /* ---------------- controls per mode ---------------- */
  if (mode === 'hop') {
    ui.button(controls, '−10', () => go(-10));
    ui.button(controls, '−1', () => go(-1));
    ui.button(controls, '+1', () => go(1), 'primary');
    ui.button(controls, '+10', () => go(10));
  } else if (mode === 'add' || mode === 'sub') {
    ui.slider(controls, { label: 'Start', min, max, value: a, onInput: (v) => ((a = v), (marker = mpos = v), (hops.length = 0)) });
    ui.slider(controls, { label: mode === 'add' ? 'Add' : 'Take', min: 0, max: Math.min(10, max - min), value: b, onInput: (v) => ((b = v), (hops.length = 0)) });
    ui.button(controls, '🐸 Hop!', () => queueHops(a, mode === 'add' ? b : -b, 1), 'primary');
  } else if (mode === 'skip') {
    ui.slider(controls, { label: 'Skip by', min: 1, max: 10, value: k, onInput: (v) => (k = v) });
    ui.button(controls, '🐸 Skip count', () => queueHops(min, Math.floor((max - min) / k), k), 'primary');
  } else if (mode === 'fraction') {
    ui.slider(controls, { label: 'Parts per whole', min: 2, max: 12, value: denom, onInput: (v) => ((denom = v), (marker = snapTo(marker))) });
  } else if (mode === 'decimal') {
    ui.seg(controls, [{ label: 'tenths', value: 0.1 }, { label: 'hundredths', value: 0.01 }], step, (v) => ((step = v), v === 0.01 ? ((min = Math.floor(marker * 10) / 10), (max = min + 0.1)) : ((min = p.min ?? 0), (max = p.max ?? 2))));
  } else if (mode === 'round') {
    ui.seg(controls, [{ label: 'nearest 10', value: 10 }, { label: 'nearest 100', value: 100 }], 10, (v) => {
      k = v;
      if (v === 100) ((min = 300), (max = 500), (marker = a = 362));
      else ((min = 30), (max = 50), (marker = a = 37));
    });
    k = 10;
  } else if (mode === 'inequality') {
    ui.seg(controls, [{ label: 'x > a', value: '>' }, { label: 'x < a', value: '<' }], dir, (v) => (dir = v as any));
    ui.seg(controls, [{ label: 'includes a (≥ ≤)', value: 1 }, { label: 'excludes a', value: 0 }], 1, (v) => (incl = !!v));
  } else if (mode === 'integer') {
    ui.slider(controls, { label: 'Start', min, max, value: a, onInput: (v) => ((a = v), (marker = mpos = v), (hops.length = 0)) });
    ui.slider(controls, { label: 'Add', min: -10, max: 10, value: b, onInput: (v) => ((b = v), (hops.length = 0)) });
    ui.button(controls, '🐸 Hop!', () => queueHops(a, b, 1), 'primary');
  }

  function go(d: number) {
    if (hopQueue.length) return;
    if (marker + d < min - 1e-9 || marker + d > max + 1e-9) {
      sfx.wrong();
      return;
    }
    const keep = hops.slice(-11);
    queueHops(marker, Math.sign(d), Math.abs(d));
    hops.push(...keep);
  }

  /* ---------------- draw ---------------- */
  s.draw = (t, dt) => {
    const y = lineY();
    // hop animation
    if (hopQueue.length) {
      hopTimer += dt * 2.4;
      if (hopTimer >= 1) {
        const from = hopQueue.shift()!;
        const to = hopQueue.shift()!;
        hops.push({ from, to, t: 1 });
        marker = to;
        mpos = to;
        hopTimer = 0;
        sfx.pop();
      }
    }
    mpos = approach(mpos, marker, dt, 12);
    // axis
    s.line(pad - 22, y, s.w - pad + 22, y, 'rgba(220,228,255,.85)', 3);
    s.arrow(s.w - pad + 10, y, s.w - pad + 24, y, 'rgba(220,228,255,.85)', 3, 10);
    s.arrow(pad - 10, y, pad - 24, y, 'rgba(220,228,255,.85)', 3, 10);
    const span = max - min;
    let tick = mode === 'fraction' ? 1 / denom : step;
    if (mode === 'round') tick = k === 100 ? 10 : 1;
    const nTicks = Math.round(span / tick);
    const labelEvery = mode === 'fraction' ? 1 : nTicks > 24 ? Math.ceil(nTicks / 12) : 1;
    for (let i = 0; i <= nTicks; i++) {
      const v = min + i * tick;
      const x = X(v);
      const whole = Math.abs(v - Math.round(v)) < 1e-9;
      const major = mode === 'round' ? Math.abs(v % (k === 100 ? 100 : 10)) < 1e-9 : whole || i % labelEvery === 0;
      s.line(x, y - (major ? 13 : 8), x, y + (major ? 13 : 8), major ? 'rgba(220,228,255,.9)' : 'rgba(220,228,255,.4)', major ? 2.4 : 1.5);
      if (i % labelEvery === 0 || (mode === 'round' && major)) {
        let lab = nfmt(v, 2);
        if (mode === 'fraction') lab = whole ? String(Math.round(v)) : new Frac(Math.round(v * denom), denom).str();
        if (mode === 'round' && !major && k === 100) continue;
        s.text(lab, x, y + 32, { size: mode === 'fraction' && !whole ? 12 : 14, color: whole ? C.text : C.dim, font: DFONT, weight: 600 });
      }
    }
    if (mode === 'integer' || mode === 'absolute') {
      s.text('negative ←', X(min + span * 0.18), y - 70, { size: 13, color: C.cyan });
      s.text('→ positive', X(max - span * 0.18), y - 70, { size: 13, color: C.orange });
      s.circle(X(0), y, 5, { fill: C.white });
    }
    // finished hop arcs
    const drawArc = (from: number, to: number, prog: number, col: string) => {
      const x1 = X(from);
      const x2 = X(to);
      const hgt = Math.min(60, Math.abs(x2 - x1) * 0.6 + 16);
      s.g.beginPath();
      const steps = 24;
      for (let i = 0; i <= steps * prog; i++) {
        const u = i / steps;
        const xx = x1 + (x2 - x1) * u;
        const yy = y - Math.sin(u * Math.PI) * hgt;
        if (i === 0) s.g.moveTo(xx, yy);
        else s.g.lineTo(xx, yy);
      }
      s.g.strokeStyle = col;
      s.g.lineWidth = 3;
      s.g.shadowColor = col;
      s.g.shadowBlur = 8;
      s.g.stroke();
      s.g.shadowBlur = 0;
    };
    hops.forEach((hh) => drawArc(hh.from, hh.to, 1, to(hh.to - hh.from)));
    if (hopQueue.length >= 2) {
      drawArc(hopQueue[0], hopQueue[1], hopTimer, to(hopQueue[1] - hopQueue[0]));
      const x1 = X(hopQueue[0]);
      const x2 = X(hopQueue[1]);
      const xx = x1 + (x2 - x1) * hopTimer;
      const hgt = Math.min(60, Math.abs(x2 - x1) * 0.6 + 16);
      s.glyph('🐸', xx, y - Math.sin(hopTimer * Math.PI) * hgt - 16, 30);
    }
    function to(d: number) {
      return d >= 0 ? C.green : C.pink;
    }
    // mode-specific overlays
    const mx = X(mpos);
    if (mode === 'round') {
      const lo = Math.floor(a / k) * k;
      const hi = lo + k;
      const mid = lo + k / 2;
      // hill between tens
      s.g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const v = lo + (k * i) / 40;
        const hh = Math.sin((i / 40) * Math.PI) * 50;
        if (i === 0) s.g.moveTo(X(v), y - 4 - hh);
        else s.g.lineTo(X(v), y - 4 - hh);
      }
      s.g.strokeStyle = 'rgba(252,211,77,.5)';
      s.g.lineWidth = 2;
      s.g.stroke();
      s.line(X(mid), y - 70, X(mid), y + 6, 'rgba(252,211,77,.5)', 1.5, [4, 4]);
      const rounded = a >= mid ? hi : lo;
      const u = (a - lo) / k;
      s.glyph('⚽', mx, y - 4 - Math.sin(u * Math.PI) * 50 - 12, 26);
      s.circle(X(rounded), y, 9, { fill: C.gold, glow: C.gold });
      big.set(`${a} → ${rounded}`);
      note.set(`Drag the ball. **${a}** is closer to **${rounded}**${a === mid ? ' (exactly halfway rounds **up**)' : ''}. It rolls downhill to the nearest ${k}.`);
      return;
    }
    if (mode === 'inequality') {
      const right = dir === '>';
      const x0 = X(a);
      const xe = right ? s.w - pad + 18 : pad - 18;
      s.line(x0, y, xe, y, C.violet, 8);
      s.circle(x0, y, 10, incl ? { fill: C.violet, stroke: C.white, lw: 2.5 } : { fill: '#0a0f2b', stroke: C.violet, lw: 3.5 });
      const sym = right ? (incl ? '\\ge' : '>') : incl ? '\\le' : '<';
      big.set(`$x ${sym} ${nfmt(a)}$`);
      note.set(`Drag the circle. A **${incl ? 'filled' : 'open'}** circle means ${nfmt(a)} is ${incl ? '' : 'not '}a solution. The shaded ray shows every solution.`);
      return;
    }
    if (mode === 'absolute') {
      s.line(X(0), y - 24, mx, y - 24, C.gold, 4);
      s.text(`distance ${nfmt(Math.abs(a))}`, (X(0) + mx) / 2, y - 40, { size: 14, color: C.gold });
      s.circle(mx, y, 10, { fill: ctx.color, glow: ctx.color });
      s.circle(X(-a), y, 8, { stroke: ctx.color, lw: 2 });
      big.set(`$|${nfmt(a)}| = ${nfmt(Math.abs(a))}$`);
      note.set(`Absolute value is **distance from 0**. ${nfmt(a)} and ${nfmt(-a)} are both ${nfmt(Math.abs(a))} away.`);
      return;
    }
    // marker
    s.circle(mx, y, 11, { fill: ctx.color, stroke: '#fff', lw: 2.5, glow: ctx.color });
    if (mode === 'fraction') {
      const f = new Frac(Math.round(marker * denom), denom, false);
      const simp = new Frac(f.n, f.d);
      big.set(`$${f.tex()}${simp.d !== f.d ? ` = ${simp.tex()}` : ''}$`);
      note.set(`Each whole is cut into **${denom}** equal parts. Drag the dot: you are **${f.n}** jumps of $\\tfrac{1}{${denom}}$ from 0.`);
      // highlight unit lengths
      for (let i = 0; i < Math.round(marker * denom); i++) s.line(X(i / denom) + 2, y - 20, X((i + 1) / denom) - 2, y - 20, C.orange, 4);
    } else if (mode === 'decimal') {
      big.set(nfmt(marker, step === 0.01 ? 2 : 1));
      note.set(step === 0.01 ? 'Zoomed in: each tenth splits into **10 hundredths**.' : 'Each whole splits into **10 tenths**. Try zooming into hundredths.');
    } else if (mode === 'add' || mode === 'sub') {
      big.set(String(Math.round(mpos)));
      note.set(`$${a} ${mode === 'add' ? '+' : '-'} ${b} = ${mode === 'add' ? a + b : a - b}$: start at ${a}, hop ${b} ${mode === 'add' ? 'forward' : 'back'}.`);
    } else if (mode === 'skip') {
      big.set(String(Math.round(mpos)));
      note.set(`Skip counting by **${k}**: ${Array.from({ length: Math.min(8, Math.floor((max - min) / k) + 1) }, (_, i) => min + i * k).join(', ')}…`);
    } else if (mode === 'integer') {
      big.set(String(Math.round(mpos)));
      note.set(`$${a} + (${b}) = ${a + b}$: adding a **negative** hops **left**.`);
    } else {
      big.set(nfmt(mpos, 0));
      note.set('Press the buttons to hop, or drag the dot.');
    }
  };
  return () => s.destroy();
};

export default widget;
