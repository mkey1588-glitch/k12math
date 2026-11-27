/** Counting playground: tap-to-count, ten-frames, compare, join, take away, number bonds, teens. */
import { Surface, frame, ui, C, DFONT, approach, answer, SPECS, type Widget, type AnswerCtx, type AnswerHandle } from '../kit';
import { sfx } from '../../core/audio';
import { say } from '../../core/speech';
import type { States, TaskOf } from '../answers';

/**
 * Answer mode `frame`: one or two ten-frames of real buttons. Tap a box to
 * put a dot in it or take it out; arrow keys move between boxes and Space
 * toggles. Dots the task already gives are drawn differently and stay put.
 */
function frameMode(host: HTMLElement, a: AnswerCtx): AnswerHandle<States['frame']> {
  const t = a.task as TaskOf<'frame'>;
  const spec = SPECS.frame;
  const root = answer.root(host, a.big, 'aw-frame');
  const given = t.given ?? 0;
  const on = spec.start(t).on;
  const group = root.appendChild(document.createElement('div'));
  group.className = 'aw-tfs';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', `${t.frames === 2 ? 'Two ten-frames' : 'A ten-frame'}${given ? `, ${given} dots already in it` : ''}`);
  const frames = Array.from({ length: t.frames }, () => {
    const f = group.appendChild(document.createElement('div'));
    f.className = 'aw-tf';
    return f;
  });
  const cells = on.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aw-tfc' + (i < given ? ' given' : '');
    b.setAttribute('aria-label', `Box ${i + 1}`);
    if (i < given) b.setAttribute('aria-disabled', 'true');
    frames[Math.floor(i / 10)].appendChild(b);
    return b;
  });
  const live = answer.live(root);
  answer.help(root, spec.help(t, a.big));
  const state = () => ({ on: on.slice() });
  const paint = () => {
    cells.forEach((b, i) => {
      b.classList.toggle('on', on[i]);
      b.setAttribute('aria-pressed', String(on[i]));
    });
    live.set(spec.say(t, state()));
  };
  const { handle, locked } = answer.handle<States['frame']>({
    get: state,
    set: (st) => {
      st.on.forEach((v, i) => (on[i] = i < given ? true : v));
      paint();
      a.change(state());
    },
    destroy: () => root.remove(),
    onLock: () => root.classList.add('locked'),
  });
  answer.roving(cells, {
    cols: 5,
    locked,
    activate: (i) => {
      if (i < given) return sfx.wrong();
      on[i] = !on[i];
      sfx.pop();
      paint();
      a.change(state());
    },
  });
  paint();
  return handle;
}

const EMOJI = ['🍎', '🍓', '🐟', '⭐', '🐞', '🧁', '🍊', '🌸', '🚗', '🦆'];

interface Obj {
  x: number;
  y: number;
  tx: number;
  ty: number;
  s: number;
  ts: number;
  a: number;
  ta: number;
  label: number;
  e: string;
  pulse: number;
}

const mk = (e: string): Obj => ({ x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 1, a: 1, ta: 1, label: 0, e, pulse: 0 });

function scatter(n: number, w: number, h: number, seed: number): [number, number][] {
  // jittered grid so objects never overlap
  const cols = Math.ceil(Math.sqrt(n * (w / h)));
  const rows = Math.ceil(n / cols);
  const cw = w / cols;
  const ch = h / rows;
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cells = Array.from({ length: cols * rows }, (_, i) => i).sort(() => rnd() - 0.5).slice(0, n);
  return cells.map((i) => [(i % cols) * cw + cw / 2 + (rnd() - 0.5) * cw * 0.35, Math.floor(i / cols) * ch + ch / 2 + (rnd() - 0.5) * ch * 0.35]);
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return frameMode(host, ctx.answer);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'count';
  let emoji = EMOJI[0];
  const big = ui.note(overlay, 'w-big');
  const shown = ui.note(overlay);
  // The note says what is happening ("Counted 3… keep going!"); screen readers hear it too.
  const heard = ui.say(controls);
  const note = { set: (m: string) => (shown.set(m), heard.set(m)) };
  const speak = (t: string) => ctx.stage === 1 && say(t);

  /* ------------------------------ tap to count ------------------------------ */
  if (mode === 'count') {
    let n = p.n ?? 7;
    let objs: Obj[] = [];
    let counted = 0;
    let seed = 7;
    let auto = 0;
    const layout = () => {
      const pts = scatter(n, s.w - 80, s.h - 90, seed);
      objs.forEach((o, i) => {
        o.tx = 40 + pts[i][0];
        o.ty = 70 + pts[i][1];
      });
    };
    const reset = () => {
      objs = Array.from({ length: n }, () => mk(emoji));
      counted = 0;
      layout();
      objs.forEach((o) => ((o.x = o.tx), (o.y = o.ty)));
    };
    const tap = (o: Obj) => {
      if (o.label) return;
      counted++;
      o.label = counted;
      o.pulse = 1;
      sfx.pop();
      speak(String(counted));
      if (counted === n) {
        setTimeout(() => {
          sfx.correct(3);
          speak(`${n}! There are ${n} in all.`);
        }, 350);
      }
    };
    s.pointer({
      down: (x, y) => {
        let best: Obj | null = null;
        let bd = 1e9;
        for (const o of objs) {
          const d = Math.hypot(o.x - x, o.y - y);
          if (d < 44 && d < bd && !o.label) {
            bd = d;
            best = o;
          }
        }
        if (best) tap(best);
      },
    });
    const sl = ui.slider(controls, { label: 'How many', min: 1, max: p.max ?? 10, value: n, onInput: (v) => ((n = v), reset()) });
    // Keyboard and switch users count with a button: it taps the next one, left to right.
    ui.button(controls, '👆 Count the next one', () => {
      const next = objs.filter((o) => !o.label).sort((a, b) => a.x - b.x)[0];
      if (next) tap(next);
    });
    ui.button(controls, '🔀 Mix them up', () => {
      seed++;
      layout();
      sfx.whoosh();
      note.set('Moved around, but still the **same number**!');
    });
    ui.button(controls, '🔄 Count again', () => {
      objs.forEach((o) => (o.label = 0));
      counted = 0;
      note.set('');
    });
    ui.button(controls, '▶ Count for me', () => {
      objs.forEach((o) => (o.label = 0));
      counted = 0;
      auto = 0.01;
    });
    ui.button(controls, '🎨', () => {
      emoji = EMOJI[(EMOJI.indexOf(emoji) + 1) % EMOJI.length];
      objs.forEach((o) => (o.e = emoji));
    }).setAttribute('aria-label', 'Change the picture');
    sl.set(n);
    let lastW = 0;
    s.draw = (t, dt) => {
      if (s.w !== lastW) {
        lastW = s.w;
        if (!objs.length) reset();
        else layout();
      }
      if (auto) {
        auto += dt;
        if (auto > 0.7) {
          auto = 0.01;
          const nx = objs.find((o) => !o.label);
          if (nx) tap(nx);
          else auto = 0;
        }
      }
      const size = Math.min(58, Math.max(34, Math.sqrt((s.w * s.h) / Math.max(1, n)) * 0.45));
      for (const o of objs) {
        o.x = approach(o.x, o.tx, dt, 6);
        o.y = approach(o.y, o.ty, dt, 6);
        o.pulse = Math.max(0, o.pulse - dt * 2.5);
        const sc = 1 + o.pulse * 0.35 + (o.label ? 0 : Math.sin(t * 3 + o.tx) * 0.03);
        if (o.label) s.circle(o.x, o.y, size * 0.62, { fill: 'rgba(52,211,153,.14)', stroke: 'rgba(52,211,153,.55)', lw: 2 });
        s.glyph(o.e, o.x, o.y, size * sc);
        if (o.label) {
          s.circle(o.x + size * 0.42, o.y - size * 0.42, 14, { fill: C.green, glow: C.green });
          s.text(String(o.label), o.x + size * 0.42, o.y - size * 0.42, { size: 15, color: '#04261a', font: DFONT, weight: 700 });
        }
      }
      big.set(counted ? String(counted) : '?');
      if (counted === n) note.set(`**${n}** ${emoji}! The last number you said tells how many.`);
      else if (!counted) note.set('Tap each one to count it.');
      else if (counted < n) note.set(`Counted **${counted}**… keep going!`);
    };
    return () => s.destroy();
  }

  /* ------------------------------ ten frames ------------------------------ */
  if (mode === 'tenframe' || mode === 'teens') {
    const cap = mode === 'teens' ? 20 : (p.max ?? 10) <= 5 ? 5 : 20;
    let n = p.n ?? 6;
    const cur: number[] = Array(20).fill(0);
    const make10 = !!p.make10;
    const sl = ui.slider(controls, { label: 'Dots', min: mode === 'teens' ? 10 : 0, max: cap, value: n, onInput: (v) => ((n = v), sfx.tick(), speak(String(v))) });
    ui.button(controls, '−1', () => ((n = Math.max(mode === 'teens' ? 10 : 0, n - 1)), sl.set(n), sfx.tick()));
    ui.button(controls, '+1', () => ((n = Math.min(cap, n + 1)), sl.set(n), sfx.tick()));
    ui.button(controls, '⚡ Flash', () => {
      flash = 1.2;
      sfx.whoosh();
    });
    let flash = 0;
    s.draw = (t, dt) => {
      const frames = cap === 5 ? 1 : n > 10 || mode === 'teens' ? 2 : 1;
      const cols = 5;
      const rows = cap === 5 ? 1 : 2;
      const cell = Math.min((s.w - 80) / (frames * cols + (frames - 1) * 0.8), (s.h - 120) / (rows + 0.2), 86);
      const fw = cols * cell;
      const total = frames * fw + (frames - 1) * cell * 0.8;
      const x0 = (s.w - total) / 2;
      const y0 = (s.h - rows * cell) / 2 + 20;
      flash = Math.max(0, flash - dt);
      const hidden = flash > 0 && flash < 0.6;
      for (let f = 0; f < frames; f++) {
        const fx = x0 + f * (fw + cell * 0.8);
        s.rect(fx - 6, y0 - 6, fw + 12, rows * cell + 12, { stroke: 'rgba(220,228,255,.6)', lw: 3, r: 12, fill: 'rgba(255,255,255,.03)' });
        for (let i = 0; i < cols * rows; i++) {
          const k = f * 10 + i;
          const cx = fx + (i % cols) * cell + cell / 2;
          const cy = y0 + Math.floor(i / cols) * cell + cell / 2;
          s.rect(fx + (i % cols) * cell, y0 + Math.floor(i / cols) * cell, cell, cell, { stroke: 'rgba(220,228,255,.25)', lw: 1.5 });
          cur[k] = approach(cur[k], k < n ? 1 : 0, dt, 10);
          if (cur[k] > 0.02 && !hidden) s.circle(cx, cy, cell * 0.36 * cur[k], { fill: f === 0 ? ctx.color : C.violet, glow: f === 0 ? ctx.color : C.violet });
          else if (make10 && k < 10 && k >= n) s.circle(cx, cy, cell * 0.3, { stroke: C.gold, lw: 2.5 });
        }
      }
      big.set(hidden ? '?' : String(n));
      if (mode === 'teens') note.set(`**${n}** = one ten and **${n - 10}** ones: $10 + ${n - 10} = ${n}$`);
      else if (make10 && n <= 10) note.set(`**${n}** and **${10 - n}** make **10**. Count the gold empty spaces!`);
      else if (n <= 10) note.set(n >= 5 ? `${n} = **5** and **${n - 5}**. A full top row is 5!` : `${n} dot${n === 1 ? '' : 's'}`);
      else note.set(`${n} = **10** and **${n - 10}**`);
    };
    return () => s.destroy();
  }

  /* ------------------------------ compare ------------------------------ */
  if (mode === 'compare') {
    let a = p.a ?? 6;
    let b = p.b ?? 4;
    let match = 0;
    ui.slider(controls, { label: '🍎', aria: 'Apples', min: 0, max: 10, value: a, onInput: (v) => ((a = v), (match = 0)) });
    ui.slider(controls, { label: '🍌', aria: 'Bananas', min: 0, max: 10, value: b, onInput: (v) => ((b = v), (match = 0)) });
    ui.button(controls, '🔗 Match them up', () => {
      match = 0.001;
      sfx.whoosh();
    }, 'primary');
    s.draw = (t, dt) => {
      if (match > 0 && match < Math.max(a, b) + 1) match += dt * 2.2;
      const gap = Math.min(76, (s.w - 80) / 10);
      const x0 = (s.w - gap * Math.max(a, b, 1)) / 2 + gap / 2;
      const yA = s.h * 0.36;
      const yB = s.h * 0.68;
      const sz = Math.min(52, gap * 0.8);
      for (let i = 0; i < Math.min(a, b); i++) {
        if (match > i + 0.2) s.line(x0 + i * gap, yA + sz * 0.5, x0 + i * gap, yB - sz * 0.5, C.green, 3, [6, 5]);
      }
      for (let i = 0; i < a; i++) {
        const left = match > Math.min(a, b) + 0.3 && i >= b;
        if (left) s.circle(x0 + i * gap, yA, sz * 0.6, { stroke: C.gold, lw: 3, glow: C.gold });
        s.glyph('🍎', x0 + i * gap, yA, sz);
      }
      for (let i = 0; i < b; i++) {
        const left = match > Math.min(a, b) + 0.3 && i >= a;
        if (left) s.circle(x0 + i * gap, yB, sz * 0.6, { stroke: C.gold, lw: 3, glow: C.gold });
        s.glyph('🍌', x0 + i * gap, yB, sz);
      }
      s.text(String(a), 26, yA, { size: 26, font: DFONT, color: C.text });
      s.text(String(b), 26, yB, { size: 26, font: DFONT, color: C.text });
      const done = match > Math.min(a, b) + 0.3;
      if (!match) note.set('Which row has more? Guess, then press **Match them up**.');
      else if (done) note.set(a === b ? `Every 🍎 has a partner: **the same**! ${a} = ${b}` : `${a > b ? '🍎' : '🍌'} has **${Math.abs(a - b)} left over**, so ${Math.max(a, b)} is more than ${Math.min(a, b)}.`);
      else note.set('Matching one to one…');
      big.set('');
    };
    return () => s.destroy();
  }

  /* ------------------------------ join & take away ------------------------------ */
  if (mode === 'join' || mode === 'takeaway') {
    let a = p.a ?? (mode === 'join' ? 3 : 6);
    let b = p.b ?? 2;
    let phase = 0; // 0 apart, 1 animating/joined
    let objs: Obj[] = [];
    const rebuild = () => {
      objs = Array.from({ length: mode === 'join' ? a + b : a }, () => mk(emoji));
      phase = 0;
      place(true);
    };
    const place = (snap = false) => {
      const sz = 60;
      if (mode === 'join') {
        objs.forEach((o, i) => {
          const inA = i < a;
          const j = inA ? i : i - a;
          const gx = phase ? s.w / 2 - ((a + b) * sz * 0.5) / 1 / 2 + (i % 5) * sz : inA ? s.w * 0.27 + ((j % 5) - 2) * sz * 0.9 : s.w * 0.73 + ((j % 5) - 2) * sz * 0.9;
          const gy = phase ? s.h / 2 - 20 + Math.floor(i / 5) * sz - (Math.ceil((a + b) / 5) - 1) * sz * 0.5 : s.h / 2 + Math.floor(j / 5) * sz - 20;
          o.tx = phase ? s.w / 2 + ((i % 5) - 2) * sz : gx;
          o.ty = gy;
          o.e = inA ? emoji : EMOJI[(EMOJI.indexOf(emoji) + 3) % EMOJI.length];
          if (snap) ((o.x = o.tx), (o.y = o.ty));
        });
      } else {
        objs.forEach((o, i) => {
          o.tx = s.w / 2 + ((i % 5) - 2) * sz;
          o.ty = s.h / 2 + Math.floor(i / 5) * sz - (Math.ceil(a / 5) - 1) * sz * 0.5;
          const gone = phase && i >= a - b;
          if (gone) {
            o.ty -= s.h;
            o.ta = 0;
          } else o.ta = 1;
          if (snap) ((o.x = o.tx), (o.y = o.ty), (o.a = o.ta));
        });
      }
    };
    ui.slider(controls, { label: mode === 'join' ? 'Group 1' : 'Start', min: 1, max: mode === 'join' ? 9 : 10, value: a, onInput: (v) => ((a = v), mode === 'takeaway' && b >= a && (b = a - 1), rebuild()) });
    ui.slider(controls, { label: mode === 'join' ? 'Group 2' : 'Take away', min: mode === 'join' ? 1 : 0, max: mode === 'join' ? 9 : 9, value: b, onInput: (v) => ((b = Math.min(v, mode === 'takeaway' ? a : 10 - a)), rebuild()) });
    ui.button(controls, mode === 'join' ? '🤝 Join!' : '🪽 Take away!', () => {
      phase = phase ? 0 : 1;
      place();
      sfx.whoosh();
      if (phase) speak(mode === 'join' ? `${a} plus ${b} is ${a + b}` : `${a} take away ${b} is ${a - b}`);
    }, 'primary');
    let lastW = 0;
    s.draw = (t, dt) => {
      if (s.w !== lastW || !objs.length) {
        lastW = s.w;
        if (!objs.length) rebuild();
        else place(true);
      }
      for (const o of objs) {
        o.x = approach(o.x, o.tx, dt, 4);
        o.y = approach(o.y, o.ty, dt, 4);
        o.a = approach(o.a, o.ta, dt, 3);
        s.g.globalAlpha = Math.max(0, o.a);
        s.glyph(o.e, o.x, o.y + Math.sin(t * 3 + o.tx) * 2, 50);
        s.g.globalAlpha = 1;
      }
      if (mode === 'join') {
        if (!phase) {
          s.text(String(a), s.w * 0.27, s.h * 0.2, { size: 30, font: DFONT });
          s.text('+', s.w / 2, s.h / 2 - 20, { size: 44, font: DFONT, color: C.dim });
          s.text(String(b), s.w * 0.73, s.h * 0.2, { size: 30, font: DFONT });
        }
        big.set(phase ? String(a + b) : '');
        note.set(phase ? `$${a} + ${b} = ${a + b}$: together there are **${a + b}**.` : `**${a}** and **${b}**. How many when they join?`);
      } else {
        big.set(phase ? String(a - b) : String(a));
        note.set(phase ? `$${a} - ${b} = ${a - b}$: **${a - b}** are left.` : `Start with **${a}**. Take away **${b}**…`);
      }
    };
    return () => s.destroy();
  }

  /* ------------------------------ number bonds ------------------------------ */
  if (mode === 'bonds') {
    let n = p.n ?? 7;
    let part = Math.floor(n / 2);
    const found = new Set<number>();
    ui.slider(controls, { label: 'Whole', min: 2, max: 10, value: n, onInput: (v) => ((n = v), (part = Math.min(part, n)), found.clear()) });
    const ps = ui.slider(controls, { label: 'Split', min: 0, max: 10, value: part, onInput: (v) => ((part = Math.min(v, n)), sfx.tick()) });
    s.draw = (t) => {
      part = Math.min(part, n);
      ps.set(part);
      found.add(part);
      const W = s.w;
      const H = s.h;
      const R = Math.min(W, H) * 0.14;
      const top = [W / 2, H * 0.28] as const;
      const L = [W * 0.3, H * 0.68] as const;
      const Rt = [W * 0.7, H * 0.68] as const;
      s.line(top[0], top[1], L[0], L[1], C.faint, 4);
      s.line(top[0], top[1], Rt[0], Rt[1], C.faint, 4);
      const dotsIn = (cx: number, cy: number, k: number, col: string, r: number) => {
        for (let i = 0; i < k; i++) {
          const a = (i / Math.max(1, k)) * Math.PI * 2 + t * 0.2;
          const rr = k === 1 ? 0 : r * 0.55;
          s.circle(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, Math.max(5, r * 0.16), { fill: col, glow: col });
        }
      };
      s.circle(top[0], top[1], R * 1.1, { fill: 'rgba(255,255,255,.05)', stroke: C.gold, lw: 3 });
      s.circle(L[0], L[1], R, { fill: 'rgba(255,255,255,.05)', stroke: ctx.color, lw: 3 });
      s.circle(Rt[0], Rt[1], R, { fill: 'rgba(255,255,255,.05)', stroke: C.violet, lw: 3 });
      dotsIn(L[0], L[1], part, ctx.color, R);
      dotsIn(Rt[0], Rt[1], n - part, C.violet, R);
      s.text(String(n), top[0], top[1], { size: 38, font: DFONT });
      s.text(String(part), L[0], L[1] + R + 22, { size: 26, font: DFONT, color: ctx.color });
      s.text(String(n - part), Rt[0], Rt[1] + R + 22, { size: 26, font: DFONT, color: C.violet });
      note.set(`$${n} = ${part} + ${n - part}$ · ways found: **${found.size}** of ${n + 1}`);
      big.set('');
    };
    return () => s.destroy();
  }

  return () => s.destroy();
};

export default widget;
