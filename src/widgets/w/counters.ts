/** Integer chips with zero pairs (add, multiply) and a draggable thermometer. */
import { Surface, frame, ui, C, DFONT, approach, type Widget, keys } from '../kit';
import { sfx } from '../../core/audio';
import { sparks } from '../../core/fx';

interface Chip {
  x: number;
  y: number;
  tx: number;
  ty: number;
  pos: boolean;
  alive: number;
  dying: boolean;
}

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'add';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let chips: Chip[] = [];

  const drawChip = (c: Chip) => {
    const r = 17 * Math.max(0, c.alive);
    if (r <= 0.5) return;
    s.circle(c.x, c.y, r, { fill: c.pos ? '#fcd34d' : '#fb7185', stroke: 'rgba(0,0,0,.35)', lw: 2, glow: c.pos ? '#fcd34d' : '#fb7185' });
    s.text(c.pos ? '+' : '−', c.x, c.y + 1, { size: 20 * c.alive, font: DFONT, color: '#1f1300' });
  };
  const animate = (dt: number) => {
    for (const c of chips) {
      c.x = approach(c.x, c.tx, dt, 7);
      c.y = approach(c.y, c.ty, dt, 7);
      c.alive = c.dying ? Math.max(0, c.alive - dt * 3) : Math.min(1, c.alive + dt * 4);
    }
    chips = chips.filter((c) => !(c.dying && c.alive <= 0));
  };

  if (mode === 'thermo') {
    let temp = -3;
    let shown = -3;
    const sl = ui.slider(controls, { label: '°C', aria: 'Temperature in degrees Celsius', min: -20, max: 40, value: temp, onInput: (v) => (temp = v) });
    ui.button(controls, '❄️ −5°', () => ((temp = Math.max(-20, temp - 5)), sl.set(temp), sfx.tick()));
    ui.button(controls, '🔥 +5°', () => ((temp = Math.min(40, temp + 5)), sl.set(temp), sfx.tick()));
    s.pointer({
      move: (x, y) => {
        if (!s.dragging) return;
        const top = 40;
        const bot = s.h - 60;
        temp = Math.round(40 - ((y - top) / (bot - top)) * 60);
        temp = Math.max(-20, Math.min(40, temp));
        sl.set(temp);
      },
    });
    keys(s, [
      {
        kind: 'value',
        name: 'Thermometer',
        min: -20,
        max: 40,
        value: () => temp,
        text: () => `${temp} degrees Celsius`,
        step: (d, big) => {
          temp = Math.max(-20, Math.min(40, temp + d * (big ? 5 : 1)));
          sl.set(temp);
          sfx.tick();
        },
        at: () => [s.w / 2, s.h - 60 - ((shown + 20) / 60) * (s.h - 100)],
      },
    ]);
    s.draw = (t, dt) => {
      shown = approach(shown, temp, dt, 6);
      const top = 40;
      const bot = s.h - 60;
      const cx = s.w / 2;
      const Y = (v: number) => bot - ((v + 20) / 60) * (bot - top);
      s.rect(cx - 16, top - 10, 32, bot - top + 20, { fill: 'rgba(255,255,255,.06)', stroke: C.faint, lw: 2, r: 16 });
      s.circle(cx, bot + 22, 26, { fill: shown < 0 ? C.cyan : C.red, glow: shown < 0 ? C.cyan : C.red });
      s.rect(cx - 9, Y(shown), 18, bot + 10 - Y(shown), { fill: shown < 0 ? C.cyan : C.red, r: 9 });
      for (let v = -20; v <= 40; v += 5) {
        s.line(cx + 22, Y(v), cx + (v % 10 === 0 ? 40 : 32), Y(v), v === 0 ? C.white : C.faint, v === 0 ? 3 : 1.5);
        if (v % 10 === 0) s.text(`${v}°`, cx + 60, Y(v), { size: 13, color: v === 0 ? C.text : C.dim, align: 'left' });
      }
      s.text('freezing', cx - 70, Y(0), { size: 12, color: C.cyan });
      s.glyph(temp < 0 ? '🥶' : temp > 28 ? '🥵' : '🙂', cx - 120, Y(shown), 34);
      readout.set(`**${Math.round(shown)} °C**`);
      note.set(temp < 0 ? `**${-temp}°** below zero: a negative number.` : temp === 0 ? 'Exactly zero: neither positive nor negative.' : `**${temp}°** above zero.`);
    };
    return () => s.destroy();
  }

  if (mode === 'mult') {
    let a: number = p.a ?? -3;
    let b: number = p.b ?? -2;
    let step = 0;
    const layout = () => {
      chips = [];
      const n = Math.abs(a * b);
      if (a > 0) {
        for (let g = 0; g < a; g++)
          for (let i = 0; i < Math.abs(b); i++) chips.push({ x: s.w / 2, y: -30, tx: 0, ty: 0, pos: b > 0, alive: 0, dying: false });
      } else {
        for (let i = 0; i < n; i++) {
          chips.push({ x: s.w / 2, y: -30, tx: 0, ty: 0, pos: true, alive: 0, dying: false });
          chips.push({ x: s.w / 2, y: -30, tx: 0, ty: 0, pos: false, alive: 0, dying: false });
        }
      }
      place();
    };
    const place = () => {
      const live = chips.filter((c) => !c.dying);
      const cols = 12;
      live.forEach((c, i) => {
        c.tx = s.w / 2 + ((i % cols) - (cols - 1) / 2) * 38;
        c.ty = s.h * 0.34 + Math.floor(i / cols) * 40;
      });
    };
    const run = () => {
      if (a > 0 || step > 0) return;
      step = 1;
      // remove |a| groups of b: take away chips with sign of b
      let toRemove = Math.abs(a * b);
      for (const c of chips) if (toRemove > 0 && c.pos === b > 0 && !c.dying) {
        c.dying = true;
        c.ty -= 120;
        toRemove--;
      }
      sfx.whoosh();
      setTimeout(place, 500);
    };
    ui.slider(controls, { label: '$a$', min: -4, max: 4, value: a, onInput: (v) => ((a = v || 1), (step = 0), layout()) });
    ui.slider(controls, { label: '$b$', min: -4, max: 4, value: b, onInput: (v) => ((b = v || 1), (step = 0), layout()) });
    ui.button(controls, '▶ Remove groups', run, 'primary');
    layout();
    s.draw = (t, dt) => {
      animate(dt);
      chips.forEach(drawChip);
      readout.set(`$(${a}) \\times (${b}) = ${a * b}$`);
      note.set(a > 0 ? `**${a}** groups of **${b}**: put them in. Product $= ${a * b}$.` : step === 0 ? `A negative count means **remove** groups. Start with zero pairs (worth 0), then remove **${-a}** groups of **${b}**.` : `After removing, what’s left is worth **${a * b}**. Removing negatives leaves positives!`);
    };
    return () => s.destroy();
  }

  // add with zero pairs
  let a: number = p.a ?? 7;
  let b: number = p.b ?? -10;
  let combined = false;
  const layout = () => {
    chips = [];
    combined = false;
    for (let i = 0; i < Math.abs(a); i++) chips.push({ x: s.w * 0.28, y: -30, tx: s.w * 0.28 + ((i % 4) - 1.5) * 38, ty: s.h * 0.25 + Math.floor(i / 4) * 40, pos: a > 0, alive: 0, dying: false });
    for (let i = 0; i < Math.abs(b); i++) chips.push({ x: s.w * 0.72, y: -30, tx: s.w * 0.72 + ((i % 4) - 1.5) * 38, ty: s.h * 0.25 + Math.floor(i / 4) * 40, pos: b > 0, alive: 0, dying: false });
  };
  const combine = () => {
    if (combined) return;
    combined = true;
    const pos = chips.filter((c) => c.pos);
    const neg = chips.filter((c) => !c.pos);
    const pairs = Math.min(pos.length, neg.length);
    for (let i = 0; i < pairs; i++) {
      const mx = s.w / 2 + ((i % 6) - 2.5) * 44;
      const my = s.h * 0.3 + Math.floor(i / 6) * 44;
      pos[i].tx = mx - 12;
      neg[i].tx = mx + 12;
      pos[i].ty = neg[i].ty = my;
      setTimeout(() => {
        pos[i].dying = neg[i].dying = true;
        const r = s.canvas.getBoundingClientRect();
        sparks(r.left + mx, r.top + my, '#fff', 10);
      }, 700 + i * 90);
    }
    const rest = [...pos.slice(pairs), ...neg.slice(pairs)];
    rest.forEach((c, i) => {
      c.tx = s.w / 2 + ((i % 8) - 3.5) * 38;
      c.ty = s.h * 0.72 + Math.floor(i / 8) * 40;
    });
    sfx.whoosh();
    setTimeout(() => sfx.pop(), 700);
  };
  ui.slider(controls, { label: 'First', min: -10, max: 10, value: a, onInput: (v) => ((a = v), layout()) });
  ui.slider(controls, { label: 'Add', min: -10, max: 10, value: b, onInput: (v) => ((b = v), layout()) });
  ui.button(controls, '🤝 Combine', combine, 'primary');
  ui.button(controls, '↺', layout).setAttribute('aria-label', 'Reset');
  let first = true;
  s.draw = (t, dt) => {
    if (first && s.w > 0) {
      layout();
      first = false;
    }
    animate(dt);
    if (!combined) {
      s.text(`${a}`, s.w * 0.28, s.h * 0.13, { size: 24, font: DFONT });
      s.text('+', s.w / 2, s.h * 0.13, { size: 28, font: DFONT, color: C.dim });
      s.text(`(${b})`, s.w * 0.72, s.h * 0.13, { size: 24, font: DFONT });
    }
    chips.forEach(drawChip);
    readout.set(`$${a} + (${b}) = ${a + b}$`);
    note.set(combined ? `Each **+/−** pair is a **zero pair** and vanishes. What remains is the answer: **${a + b}**.` : 'Yellow = +1, red = −1. Predict the answer, then **Combine**.');
  };
  return () => s.destroy();
};

export default widget;
