/** Fraction lab: bars & pies, equivalence, comparing, adding, mixed numbers, whole × fraction, dividing. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, answer, svgEl, keys, coarse, SPECS, type Widget, type AnswerCtx, type AnswerHandle } from '../kit';
import { sfx } from '../../core/audio';
import { Frac, lcm } from '../../core/frac';
import type { States, TaskOf } from '../answers';

/**
 * Answer mode `shade`: a bar or circle cut into equal parts; tap (or arrow
 * keys and Space) to shade parts. No readout of the fraction shaded.
 */
function shadeMode(host: HTMLElement, a: AnswerCtx, color: string): AnswerHandle<States['shade']> {
  const t = a.task as TaskOf<'shade'>;
  const spec = SPECS.shade;
  const root = answer.root(host, a.big, 'aw-shade');
  root.style.setProperty('--aw-c', color);
  const on: boolean[] = Array(t.parts).fill(false);
  const bar = t.shape === 'bar';
  const W = bar ? 560 : 300;
  const H = bar ? (a.big ? 130 : 104) : 300;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: `aw-svg ${bar ? 'aw-bar' : 'aw-pie'}`, role: 'group', 'aria-label': `A ${bar ? 'bar' : 'circle'} cut into ${t.parts} equal parts` }, root);
  const parts = Array.from({ length: t.parts }, (_, i) => {
    let el: SVGElement;
    if (bar) {
      const cw = (W - 8) / t.parts;
      el = svgEl('rect', { x: 4 + i * cw + 2, y: 4, width: cw - 4, height: H - 8, rx: 10 }, svg);
    } else {
      const c = W / 2;
      const r = c - 6;
      const a0 = (i / t.parts) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / t.parts) * Math.PI * 2 - Math.PI / 2;
      const P = (ang: number) => `${c + r * Math.cos(ang)},${c + r * Math.sin(ang)}`;
      el = svgEl('path', { d: `M${c},${c} L${P(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${P(a1)} Z` }, svg);
    }
    el.setAttribute('class', 'aw-part');
    el.setAttribute('role', 'checkbox');
    el.setAttribute('aria-label', `Part ${i + 1} of ${t.parts}`);
    return el;
  });
  const live = answer.live(root);
  answer.help(root, spec.help(t, a.big));
  const state = () => ({ on: on.slice() });
  const paint = () => {
    parts.forEach((el, i) => {
      el.classList.toggle('on', on[i]);
      el.setAttribute('aria-checked', String(on[i]));
    });
    live.set(spec.say(t, state()));
  };
  const { handle, locked } = answer.handle<States['shade']>({
    get: state,
    set: (st) => {
      st.on.forEach((v, i) => (on[i] = v));
      paint();
      a.change(state());
    },
    destroy: () => root.remove(),
    onLock: () => root.classList.add('locked'),
  });
  answer.roving(parts, {
    locked,
    activate: (i) => {
      on[i] = !on[i];
      sfx.pop();
      paint();
      a.change(state());
    },
  });
  // Fingers also get buttons: on a phone, a bar of 10 or 12 parts has parts narrower than a fingertip.
  if (coarse()) {
    svg.dataset.touchAlt = 'buttons';
    const shadeOne = (v: boolean) => () => {
      if (locked()) return;
      const i = v ? on.indexOf(false) : on.lastIndexOf(true);
      if (i < 0) return;
      on[i] = v;
      sfx.pop();
      paint();
      a.change(state());
    };
    answer.buttons(root, [
      { label: '− part', aria: 'Unshade one part', on: shadeOne(false) },
      { label: '+ part', aria: 'Shade one more part', on: shadeOne(true) },
    ]);
  }
  paint();
  return handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return shadeMode(host, ctx.answer, ctx.color);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'bar';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const A = C.orange;
  const B2 = C.cyan;

  const bar = (x: number, y: number, w: number, h: number, n: number, d: number, color: string, opts: { label?: string; anim?: number } = {}) => {
    const cw = w / d;
    for (let i = 0; i < d; i++) {
      const on = i < n;
      s.rect(x + i * cw + 1.5, y, cw - 3, h, { fill: on ? color : 'rgba(255,255,255,.06)', stroke: 'rgba(255,255,255,.45)', lw: 1.5, r: 5 });
    }
    if (opts.label) s.text(opts.label, x - 34, y + h / 2, { size: 16, font: DFONT, color });
  };
  const pie = (cx: number, cy: number, r: number, n: number, d: number, color: string) => {
    for (let i = 0; i < d; i++) {
      const a0 = (i / d) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / d) * Math.PI * 2 - Math.PI / 2;
      s.g.beginPath();
      s.g.moveTo(cx, cy);
      s.g.arc(cx, cy, r, a0, a1);
      s.g.closePath();
      s.g.fillStyle = i < n ? color : 'rgba(255,255,255,.06)';
      s.g.fill();
      s.g.strokeStyle = 'rgba(255,255,255,.6)';
      s.g.lineWidth = 2;
      s.g.stroke();
    }
  };
  const ftex = (n: number, d: number) => `\\frac{${n}}{${d}}`;

  if (mode === 'bar' || mode === 'circle') {
    let n: number = p.n ?? 3;
    let d: number = p.d ?? 4;
    let shape = mode;
    const ns = ui.slider(controls, { label: 'Top (numerator)', min: 0, max: 12, value: n, onInput: (v) => ((n = Math.min(v, d)), sfx.tick()) });
    ui.slider(controls, { label: 'Bottom (denominator)', min: 1, max: 12, value: d, onInput: (v) => ((d = v), (n = Math.min(n, v)), ns.set(n)) });
    ui.seg(controls, [{ label: '▬ bar', value: 'bar' }, { label: '● pie', value: 'circle' }], shape, (v) => (shape = v));
    s.pointer({
      down: (x, y) => {
        if (shape === 'bar') {
          const w = Math.min(s.w - 80, 560);
          const x0 = (s.w - w) / 2;
          const i = Math.floor(((x - x0) / w) * d);
          if (i >= 0 && i < d && Math.abs(y - s.h / 2) < 50) n = i + 1 === n ? i : i + 1;
        } else {
          const ang = (Math.atan2(y - s.h / 2, x - s.w / 2) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
          const i = Math.floor((ang / (Math.PI * 2)) * d);
          n = i + 1 === n ? i : i + 1;
        }
        ns.set(n);
        sfx.pop();
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Shaded parts',
        min: 0,
        max: 12,
        value: () => n,
        text: () => `${n} of ${d} parts shaded`,
        step: (dd) => {
          n = Math.max(0, Math.min(d, n + dd));
          ns.set(n);
          sfx.pop();
        },
        home: () => ((n = 0), ns.set(n)),
        end: () => ((n = d), ns.set(n)),
        at: () => {
          const i = Math.max(0, n - 1);
          if (shape === 'bar') {
            const w = Math.min(s.w - 80, 560);
            return [(s.w - w) / 2 + ((i + 0.5) / d) * w, s.h / 2];
          }
          const r = Math.min(s.w, s.h) * 0.34;
          const a = ((i + 0.5) / d) * Math.PI * 2 - Math.PI / 2;
          return [s.w / 2 + Math.cos(a) * r * 0.6, s.h / 2 + 6 + Math.sin(a) * r * 0.6];
        },
      },
    ]);
    s.draw = () => {
      if (shape === 'bar') {
        const w = Math.min(s.w - 80, 560);
        bar((s.w - w) / 2, s.h / 2 - 34, w, 68, n, d, A);
      } else pie(s.w / 2, s.h / 2 + 6, Math.min(s.w, s.h) * 0.34, n, d, A);
      readout.set(`$\\dfrac{${n}}{${d}} = ${nfmt(n / d, 3)} = ${nfmt((n / d) * 100, 1)}\\%$`);
      note.set(`**${n}** of **${d}** equal parts. Tap the parts to shade them.`);
    };
    return () => s.destroy();
  }

  if (mode === 'equiv') {
    const n: number = p.n ?? 1;
    const d: number = p.d ?? 2;
    let k = 1;
    let shown = 1;
    ui.slider(controls, { label: 'Split each piece into', min: 1, max: 6, value: 1, onInput: (v) => ((k = v), sfx.tick()) });
    s.draw = (t, dt) => {
      shown = approach(shown, k, dt, 5);
      const w = Math.min(s.w - 100, 560);
      const x0 = (s.w - w) / 2;
      const rows = [1, 2, 3, 4, 5, 6].filter((m) => m <= Math.max(2, k));
      const h = Math.min(46, (s.h - 90) / rows.length - 12);
      rows.forEach((m, i) => {
        const y = 44 + i * (h + 12);
        bar(x0, y, w, h, n * m, d * m, m === k ? A : 'rgba(251,146,60,.4)');
        s.text(`${n * m}/${d * m}`, x0 - 34, y + h / 2, { size: 15, font: DFONT, color: m === k ? C.gold : C.dim });
      });
      s.line(x0 + (w * n) / d, 30, x0 + (w * n) / d, s.h - 20, C.gold, 2, [6, 6]);
      readout.set(`$\\dfrac{${n}}{${d}} = ${rows.map((m) => ftex(n * m, d * m)).slice(1).join(' = ')}$`);
      note.set(`Cut every piece into **${k}**: there are ${k}× as many pieces, and ${k}× as many shaded. The amount (gold line) never moves!`);
    };
    return () => s.destroy();
  }

  if (mode === 'compare') {
    let n1: number = p.n ?? 2;
    let d1: number = p.d ?? 3;
    let n2: number = p.n2 ?? 2;
    let d2: number = p.d2 ?? 5;
    let common = false;
    ui.slider(controls, { label: 'A', aria: 'Numerator of A', min: 0, max: 12, value: n1, onInput: (v) => (n1 = Math.min(v, d1)) });
    ui.slider(controls, { label: '/', aria: 'Denominator of A', min: 1, max: 12, value: d1, onInput: (v) => ((d1 = v), (n1 = Math.min(n1, v))) });
    ui.slider(controls, { label: 'B', aria: 'Numerator of B', min: 0, max: 12, value: n2, onInput: (v) => (n2 = Math.min(v, d2)) });
    ui.slider(controls, { label: '/', aria: 'Denominator of B', min: 1, max: 12, value: d2, onInput: (v) => ((d2 = v), (n2 = Math.min(n2, v))) });
    ui.button(controls, '✂️ Common pieces', () => ((common = !common), sfx.click()));
    s.draw = () => {
      const w = Math.min(s.w - 100, 560);
      const x0 = (s.w - w) / 2;
      const L = lcm(d1, d2);
      const use = common && L <= 60;
      bar(x0, s.h * 0.3 - 28, w, 56, use ? n1 * (L / d1) : n1, use ? L : d1, A, { label: `${use ? n1 * (L / d1) : n1}/${use ? L : d1}` });
      bar(x0, s.h * 0.62 - 28, w, 56, use ? n2 * (L / d2) : n2, use ? L : d2, B2, { label: `${use ? n2 * (L / d2) : n2}/${use ? L : d2}` });
      const v1 = n1 / d1;
      const v2 = n2 / d2;
      s.line(x0 + w * v1, s.h * 0.3 - 40, x0 + w * v1, s.h * 0.62 + 40, C.orange, 2, [5, 5]);
      s.line(x0 + w * v2, s.h * 0.3 - 40, x0 + w * v2, s.h * 0.62 + 40, C.cyan, 2, [5, 5]);
      const sym = Math.abs(v1 - v2) < 1e-9 ? '=' : v1 > v2 ? '>' : '<';
      readout.set(`$${ftex(n1, d1)} ${sym} ${ftex(n2, d2)}$ ($${nfmt(v1, 3)}$ vs $${nfmt(v2, 3)}$)`);
      note.set(use ? `Both renamed with **${L}** pieces: now just compare ${n1 * (L / d1)} and ${n2 * (L / d2)}.` : 'Same whole, different pieces. Which reaches farther? Try **Common pieces**.');
    };
    return () => s.destroy();
  }

  if (mode === 'add') {
    const n1: number = p.n ?? 1;
    const d1: number = p.d ?? 2;
    const n2: number = p.n2 ?? 1;
    const d2: number = p.d2 ?? 3;
    let a = n1;
    let b = n2;
    let step = 0;
    let anim = 0;
    ui.slider(controls, { label: `A /${d1}`, min: 1, max: d1, value: a, onInput: (v) => ((a = v), (step = 0)) });
    ui.slider(controls, { label: `B /${d2}`, min: 1, max: d2, value: b, onInput: (v) => ((b = v), (step = 0)) });
    ui.button(controls, '▶ Add step by step', () => {
      step = (step + 1) % 3;
      anim = 0;
      sfx.whoosh();
    }, 'primary');
    s.draw = (t, dt) => {
      anim = approach(anim, 1, dt, 3);
      const L = d1 === d2 ? d1 : lcm(d1, d2);
      const w = Math.min(s.w - 100, 520);
      const x0 = (s.w - w) / 2;
      const ra = a * (L / d1);
      const rb = b * (L / d2);
      if (step < 2) {
        bar(x0, s.h * 0.24, w, 50, step ? ra : a, step ? L : d1, A, { label: step ? `${ra}/${L}` : `${a}/${d1}` });
        bar(x0, s.h * 0.5, w, 50, step ? rb : b, step ? L : d2, B2, { label: step ? `${rb}/${L}` : `${b}/${d2}` });
      } else {
        const tot = ra + rb;
        const wholes = Math.max(1, Math.ceil(tot / L));
        const ww = Math.min(w, (s.w - 100) / wholes - 14);
        for (let k = 0; k < wholes; k++) {
          const xk = x0 + k * (ww + 14);
          const cw = ww / L;
          for (let i = 0; i < L; i++) {
            const idx = k * L + i;
            const c = idx < ra ? A : idx < tot ? B2 : 'rgba(255,255,255,.06)';
            s.rect(xk + i * cw + 1.5, s.h * 0.4, cw - 3, 56, { fill: c, stroke: 'rgba(255,255,255,.45)', lw: 1.5, r: 4 });
          }
        }
      }
      const sum = new Frac(a, d1).add(new Frac(b, d2));
      const steps = [`$${ftex(a, d1)} + ${ftex(b, d2)} = \\,?$`, `$${ftex(ra, L)} + ${ftex(rb, L)}$`, `$${ftex(ra + rb, L)}${sum.d !== L || sum.n !== ra + rb ? ` = ${sum.tex()}` : ''}${sum.val > 1 ? ` = ${sum.mixedTex()}` : ''}$`];
      readout.set(steps[step]);
      note.set(['Different-sized pieces can’t be added directly. Press ▶.', `Rename both with **${L}** equal pieces (a common denominator).`, 'Now the pieces match: add the counts!'][step]);
    };
    return () => s.destroy();
  }

  if (mode === 'mixed') {
    let n: number = p.n ?? 11;
    const d: number = p.d ?? 4;
    ui.slider(controls, { label: `Fourths: n/${d}`, min: 1, max: d * 4, value: n, onInput: (v) => ((n = v), sfx.tick()) });
    s.draw = () => {
      const wholes = Math.ceil(n / d);
      const r = Math.min(70, (s.w - 60) / wholes / 2.3);
      for (let k = 0; k < wholes; k++) {
        const cx = s.w / 2 + (k - (wholes - 1) / 2) * r * 2.3;
        pie(cx, s.h / 2, r, Math.min(d, n - k * d), d, n - k * d >= d ? C.gold : A);
      }
      const f = new Frac(n, d);
      readout.set(`$\\dfrac{${n}}{${d}} = ${f.mixedTex()}$`);
      note.set(`Every **${d}** pieces make a whole (gold). ${Math.floor(n / d)} whole${Math.floor(n / d) === 1 ? '' : 's'} and ${n % d} more.`);
    };
    return () => s.destroy();
  }

  if (mode === 'times') {
    const n: number = p.n ?? 3;
    const d: number = p.d ?? 4;
    let w: number = p.w ?? 5;
    let pack = 0;
    let target = 0;
    ui.slider(controls, { label: 'Groups', min: 1, max: 8, value: w, onInput: (v) => ((w = v), (target = pack = 0)) });
    ui.button(controls, '📦 Combine', () => ((target = target ? 0 : 1), sfx.whoosh()), 'primary');
    s.draw = (t, dt) => {
      pack = approach(pack, target, dt, 3);
      const tot = w * n;
      if (pack < 0.5) {
        const cols = Math.min(4, w);
        const bw = Math.min(160, (s.w - 60) / cols - 14);
        for (let g = 0; g < w; g++) bar(30 + (g % cols) * (bw + 14) + (s.w - 60 - cols * (bw + 14)) / 2, 86 + Math.floor(g / cols) * 54, bw, 38, n, d, A);
      } else {
        const wholes = Math.ceil(tot / d);
        const bw = Math.min(160, (s.w - 60) / Math.min(4, wholes) - 14);
        for (let k = 0; k < wholes; k++) bar(30 + (k % 4) * (bw + 14) + (s.w - 60 - Math.min(4, wholes) * (bw + 14)) / 2, 86 + Math.floor(k / 4) * 54, bw, 38, Math.min(d, tot - k * d), d, tot - k * d >= d ? C.gold : A);
      }
      const f = new Frac(tot, d);
      readout.set(`$${w} \\times ${ftex(n, d)} = ${ftex(tot, d)}${f.val >= 1 ? ` = ${f.mixedTex()}` : ''}$`);
      note.set(`${w} groups of ${n} pieces = **${tot}** pieces, each $\\tfrac1{${d}}$.`);
    };
    return () => s.destroy();
  }

  // divide: how many (n2/d2) fit into (n/d)?
  {
    let n: number = p.n ?? 3;
    let d: number = p.d ?? 4;
    let n2: number = p.n2 ?? 1;
    let d2: number = p.d2 ?? 8;
    let shown = 0;
    ui.slider(controls, { label: 'Amount', aria: 'Amount numerator', min: 1, max: 12, value: n, onInput: (v) => ((n = v), (shown = 0)) });
    ui.slider(controls, { label: '/', aria: 'Amount denominator', min: 1, max: 8, value: d, onInput: (v) => ((d = v), (shown = 0)) });
    ui.slider(controls, { label: 'Piece', aria: 'Piece numerator', min: 1, max: 6, value: n2, onInput: (v) => ((n2 = v), (shown = 0)) });
    ui.slider(controls, { label: '/', aria: 'Piece denominator', min: 1, max: 12, value: d2, onInput: (v) => ((d2 = v), (shown = 0)) });
    s.draw = (t, dt) => {
      const total = n / d;
      const piece = n2 / d2;
      const q = total / piece;
      shown = Math.min(q, shown + dt * 2.5);
      const maxW = Math.max(1, Math.ceil(total));
      const w = Math.min(s.w - 80, 600);
      const x0 = (s.w - w) / 2;
      const unit = w / maxW;
      for (let k = 0; k < maxW; k++) s.rect(x0 + k * unit, s.h * 0.3, unit - 4, 40, { stroke: 'rgba(255,255,255,.35)', lw: 1.5, r: 4 });
      s.rect(x0, s.h * 0.3, unit * total - 4, 40, { fill: 'rgba(251,146,60,.6)', r: 4 });
      s.text(`${new Frac(n, d).str()}`, x0 - 28, s.h * 0.3 + 20, { size: 15, color: A, font: DFONT });
      const full = Math.floor(shown);
      for (let i = 0; i < Math.ceil(shown); i++) {
        const part = Math.min(1, shown - i);
        s.rect(x0 + i * piece * unit, s.h * 0.55, piece * unit * part - 3, 40, { fill: i % 2 ? C.cyan : C.violet, r: 4 });
        if (part === 1 && piece * unit > 18) s.text(String(i + 1), x0 + (i + 0.5) * piece * unit, s.h * 0.55 + 20, { size: 13, font: DFONT, color: '#0a0f2b' });
      }
      const qf = new Frac(n, d).div(new Frac(n2, d2));
      readout.set(`$${new Frac(n, d).tex()} \\div ${new Frac(n2, d2).tex()} = ${qf.tex()}${qf.d > 1 && qf.val > 1 ? ` = ${qf.mixedTex()}` : ''}$`);
      note.set(`How many pieces of size $${new Frac(n2, d2).tex()}$ fit into $${new Frac(n, d).tex()}$? **${nfmt(q, 3)}**${full !== q && shown >= q ? ' (the last one only partly fits)' : ''}.`);
    };
    return () => s.destroy();
  }
};

export default widget;
