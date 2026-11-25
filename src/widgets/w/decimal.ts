/** Decimal grid (tenths & hundredths), percents, and a place-value chart with ×10 / ÷10 shifts. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'grid';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'grid' || mode === 'percent') {
    let v = Math.round((p.value ?? 0.37) * 100);
    const shown: number[] = Array(100).fill(0);
    const sl = ui.slider(controls, { label: mode === 'percent' ? 'Percent' : 'Hundredths', min: 0, max: 100, value: v, onInput: (x) => ((v = x), sfx.tick()) });
    s.pointer({
      down: (x, y) => pick(x, y),
      move: (x, y) => s.dragging && pick(x, y),
    });
    let geo = { x0: 0, y0: 0, c: 1 };
    const pick = (x: number, y: number) => {
      const col = Math.floor((x - geo.x0) / geo.c);
      const row = Math.floor((y - geo.y0) / geo.c);
      if (col < 0 || col > 9 || row < 0 || row > 9) return;
      const nv = col * 10 + row + 1;
      if (nv !== v) {
        v = nv;
        sl.set(v);
        sfx.tick();
      }
    };
    s.draw = (t, dt) => {
      const S = Math.min(s.h - 70, s.w * 0.62);
      const c = S / 10;
      const x0 = mode === 'percent' ? 40 : s.w / 2 - S / 2;
      const y0 = (s.h - S) / 2 + 6;
      geo = { x0, y0, c };
      for (let i = 0; i < 100; i++) {
        const col = Math.floor(i / 10);
        const row = i % 10;
        shown[i] = approach(shown[i], i < v ? 1 : 0, dt, 12);
        const full = Math.floor(v / 10) > col;
        s.rect(x0 + col * c + 1, y0 + row * c + 1, c - 2, c - 2, { fill: shown[i] > 0.05 ? (full ? `rgba(34,211,238,${0.25 + 0.5 * shown[i]})` : `rgba(252,211,77,${0.25 + 0.5 * shown[i]})`) : 'rgba(255,255,255,.04)', r: 2 });
      }
      for (let k = 0; k <= 10; k++) s.line(x0 + k * c, y0, x0 + k * c, y0 + S, k % 10 === 0 ? C.white : 'rgba(255,255,255,.35)', k % 5 === 0 ? 2 : 1);
      s.rect(x0, y0, S, S, { stroke: C.white, lw: 2.5 });
      const dec = v / 100;
      if (mode === 'percent') {
        const bx = x0 + S + 50;
        const bw = s.w - bx - 40;
        if (bw > 80) {
          s.rect(bx, s.h / 2 - 18, bw, 36, { stroke: C.white, lw: 2, r: 8 });
          s.rect(bx, s.h / 2 - 18, (bw * v) / 100, 36, { fill: ctx.color, r: 8 });
          s.text('0%', bx, s.h / 2 + 34, { size: 13, color: C.dim });
          s.text('100%', bx + bw, s.h / 2 + 34, { size: 13, color: C.dim });
          s.text(`${v}%`, bx + (bw * v) / 100, s.h / 2 - 32, { size: 18, font: DFONT, color: C.gold });
        }
        readout.set(`$${v}\\% = \\dfrac{${v}}{100} = ${nfmt(dec, 2)}$`);
        note.set(`**${v} out of every 100**. Percent literally means "per hundred".`);
      } else {
        readout.set(`$${nfmt(dec, 2)} = \\dfrac{${v}}{100}$`);
        note.set(`**${Math.floor(v / 10)}** tenths (full blue columns) and **${v % 10}** hundredths (gold squares).`);
      }
    };
    return () => s.destroy();
  }

  // place-value chart
  let value: number = p.value ?? 3.452;
  let shift = 0;
  let anim = 0;
  const places = ['Hundreds', 'Tens', 'Ones', 'Tenths', 'Hundredths', 'Thousandths'];
  ui.button(controls, '× 10', () => {
    if (value * 10 >= 1000) return sfx.wrong();
    value = +(value * 10).toFixed(6);
    shift = -1;
    anim = 1;
    sfx.whoosh();
  }, 'primary');
  ui.button(controls, '÷ 10', () => {
    if (value / 10 < 0.001) return sfx.wrong();
    value = +(value / 10).toFixed(6);
    shift = 1;
    anim = 1;
    sfx.whoosh();
  }, 'primary');
  ui.button(controls, '↺', () => ((value = p.value ?? 3.452), (anim = 0)));
  s.draw = (t, dt) => {
    anim = Math.max(0, anim - dt * 2.5);
    const cw = Math.min(110, (s.w - 40) / 6);
    const x0 = s.w / 2 - cw * 3;
    const y = s.h / 2;
    const digits = places.map((_, i) => Math.floor(Math.round(value * 1000) / 10 ** (5 - i)) % 10);
    for (let i = 0; i < 6; i++) {
      s.rect(x0 + i * cw + 3, y - 70, cw - 6, 34, { fill: i < 3 ? 'rgba(96,165,250,.18)' : 'rgba(244,114,182,.18)', r: 8 });
      s.text(places[i], x0 + i * cw + cw / 2, y - 53, { size: Math.min(13, cw / 8), color: C.dim });
      s.rect(x0 + i * cw + 3, y - 28, cw - 6, 80, { stroke: 'rgba(255,255,255,.25)', lw: 1.5, r: 10 });
      const lead = Math.round(value * 1000) >= 10 ** (5 - i) || i >= 2;
      if (lead || digits[i]) s.text(String(digits[i]), x0 + i * cw + cw / 2 + shift * anim * cw, y + 12, { size: 44, font: DFONT, color: i < 3 ? C.blue : C.pink });
    }
    s.circle(x0 + 3 * cw, y + 34, 6, { fill: C.gold, glow: C.gold });
    readout.set(`**${nfmt(value, 3)}**`);
    note.set('×10 slides every digit **one place left**; ÷10 slides them right. The decimal point stays put!');
  };
  return () => s.destroy();
};

export default widget;
