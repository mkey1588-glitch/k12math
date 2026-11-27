/** Decimal grid (tenths & hundredths), percents, and a place-value chart with ×10 / ÷10 shifts. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, answer, svgEl, SPECS, type Widget, type AnswerCtx, type AnswerHandle, keys } from '../kit';
import { sfx } from '../../core/audio';
import type { States, TaskOf } from '../answers';

/**
 * Answer mode `shade`: a 10 × 10 grid filled column by column (a column is a
 * tenth). Tap a square to shade up to it; buttons step by a tenth or a
 * hundredth; with the grid focused, arrow keys step 1 and Page Up/Down 10.
 */
function gridMode(host: HTMLElement, a: AnswerCtx): AnswerHandle<States['grid']> {
  const t = a.task as TaskOf<'grid'>;
  const spec = SPECS.grid;
  const root = answer.root(host, a.big, 'aw-grid');
  let n = 0;
  const S = 30;
  // Its squares are small on a phone; the buttons below do the same with finger-sized targets.
  const svg = svgEl('svg', { viewBox: `0 0 ${10 * S + 6} ${10 * S + 6}`, class: 'aw-svg aw-hgrid', 'data-touch-alt': 'buttons' }, root);
  const cells = Array.from({ length: 100 }, (_, i) => svgEl('rect', { x: 3 + Math.floor(i / 10) * S + 1, y: 3 + (i % 10) * S + 1, width: S - 2, height: S - 2, rx: 3, class: 'aw-cell' }, svg));
  svgEl('rect', { x: 3, y: 3, width: 10 * S, height: 10 * S, class: 'aw-frame' }, svg);
  const live = answer.live(root);
  const state = () => ({ n });
  const paint = () => {
    cells.forEach((c, i) => {
      c.classList.toggle('on', i < n);
      c.classList.toggle('full', i < Math.floor(n / 10) * 10);
    });
    live.set(spec.say(t, state()));
    keys.sync();
  };
  const setN = (v: number, report = true) => {
    v = Math.max(0, Math.min(100, Math.round(v)));
    if (v === n) return;
    n = v;
    sfx.tick();
    paint();
    if (report) a.change(state());
  };
  const { handle, locked } = answer.handle<States['grid']>({ get: state, set: (st) => setN(st.n), destroy: () => root.remove(), onLock: () => root.classList.add('locked') });
  const keys = answer.slider(svg, { label: 'Shaded squares', small: 1, big: 10, min: 0, max: 100, value: () => n, text: () => `${n} of 100 squares shaded`, set: (v) => setN(v), locked });
  const cellAt = (e: PointerEvent) => {
    const b = svg.getBoundingClientRect();
    const k = (10 * S + 6) / b.width;
    const col = Math.floor(((e.clientX - b.left) * k - 3) / S);
    const row = Math.floor(((e.clientY - b.top) * k - 3) / S);
    return col >= 0 && col < 10 && row >= 0 && row < 10 ? col * 10 + row : -1;
  };
  let drag = false;
  svg.addEventListener('pointerdown', (e) => {
    if (locked()) return;
    const i = cellAt(e);
    if (i < 0) return;
    drag = true;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    // Tapping the last shaded square clears it.
    setN(i + 1 === n ? i : i + 1);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || locked()) return;
    const i = cellAt(e);
    if (i >= 0) setN(i + 1);
  });
  svg.addEventListener('pointerup', () => (drag = false));
  svg.addEventListener('pointercancel', () => (drag = false));
  const u = t.pct ? ['10%', '1%'] : ['0.1', '0.01'];
  const w = t.pct ? ['ten percent', 'one percent'] : ['a tenth', 'a hundredth'];
  answer.buttons(root, [
    { label: `−${u[0]}`, aria: `Take away ${w[0]}`, on: () => !locked() && setN(n - 10) },
    { label: `−${u[1]}`, aria: `Take away ${w[1]}`, on: () => !locked() && setN(n - 1) },
    { label: `+${u[1]}`, aria: `Add ${w[1]}`, on: () => !locked() && setN(n + 1) },
    { label: `+${u[0]}`, aria: `Add ${w[0]}`, on: () => !locked() && setN(n + 10) },
  ]);
  answer.help(root, spec.help(t, a.big));
  paint();
  return handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return gridMode(host, ctx.answer);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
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
    keys(s, [
      {
        kind: 'value',
        name: mode === 'percent' ? 'Shaded percent' : 'Shaded hundredths',
        min: 0,
        max: 100,
        value: () => v,
        text: () => (mode === 'percent' ? `${v} percent` : `${v} hundredths, ${(v / 100).toFixed(2)}`),
        step: (d, big) => {
          v = Math.max(0, Math.min(100, v + d * (big ? 10 : 1)));
          sl.set(v);
          sfx.tick();
        },
        home: () => (v = 0),
        end: () => (v = 100),
        at: () => {
          const i = Math.max(0, v - 1);
          return [geo.x0 + (Math.floor(i / 10) + 0.5) * geo.c, geo.y0 + ((i % 10) + 0.5) * geo.c];
        },
      },
    ]);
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
  ui.button(controls, '↺', () => ((value = p.value ?? 3.452), (anim = 0))).setAttribute('aria-label', 'Reset');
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
