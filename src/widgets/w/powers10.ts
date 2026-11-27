/** Powers of ten: cosmic zoom, scientific notation, and log scales. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const SCALES: [number, string, string][] = [
  [-6, '🦠', 'bacterium'],
  [-5, '🔴', 'red blood cell'],
  [-4, '🌾', 'grain of pollen'],
  [-3, '🐜', 'ant (a few mm)'],
  [-2, '🐞', 'ladybug'],
  [-1, '🍎', 'apple'],
  [0, '🧒', 'child'],
  [1, '🐋', 'whale'],
  [2, '🏟️', 'stadium'],
  [3, '🏘️', 'neighborhood'],
  [4, '🏙️', 'city'],
  [5, '🗻', 'mountain range'],
  [6, '🗺️', 'country'],
  [7, '🌍', 'Earth'],
  [8, '🌙', 'Earth–Moon distance'],
  [9, '☀️', 'the Sun'],
  [11, '🪐', 'Earth–Sun distance'],
];

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'zoom';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'zoom') {
    let e = 0;
    let shown = 0;
    ui.slider(controls, { label: 'Zoom', min: -6, max: 11, step: 1, value: e, fmt: (v) => `10^${v}`, onInput: (v) => ((e = v), sfx.tick()) });
    s.draw = (t, dt) => {
      shown = approach(shown, e, dt, 3);
      const cx = s.w / 2;
      const cy = s.h / 2 + 10;
      const box = Math.min(s.w, s.h) * 0.7;
      // nested boxes, each 10× smaller
      for (let k = -2; k <= 3; k++) {
        const size = box * 10 ** (k - (shown - Math.floor(shown)));
        if (size < 4 || size > s.w * 6) continue;
        s.rect(cx - size / 2, cy - size / 2, size, size, { stroke: `rgba(150,170,255,${Math.max(0.08, 0.5 - Math.abs(k) * 0.12)})`, lw: 1.5 });
      }
      const near = SCALES.reduce((a, b) => (Math.abs(b[0] - shown) < Math.abs(a[0] - shown) ? b : a));
      const frac = 1 - Math.min(1, Math.abs(near[0] - shown));
      s.glyph(near[1], cx, cy, Math.max(20, box * 0.45 * (0.6 + 0.4 * frac)));
      const prev = SCALES.filter((q) => q[0] < near[0]).pop();
      if (prev) s.glyph(prev[1], cx + box * 0.22, cy + box * 0.22, Math.max(8, box * 0.05));
      const meters = 10 ** e;
      readout.set(`$10^{${e}}$ m $= ${e >= 0 ? meters.toLocaleString('en-US') : '0.' + '0'.repeat(-e - 1) + '1'}$ m · **${near[2]}**`);
      note.set('Each step multiplies the view by **10**. Seventeen steps take you from a bacterium to the Earth–Sun distance!');
    };
    return () => s.destroy();
  }

  if (mode === 'scinot') {
    let mant = 1.5;
    let e = 11;
    ui.slider(controls, { label: 'Digits', min: 1, max: 9.9, step: 0.1, value: mant, fmt: (v) => nfmt(v, 1), onInput: (v) => (mant = v) });
    ui.slider(controls, { label: 'Exponent', min: -9, max: 12, value: e, onInput: (v) => ((e = v), sfx.tick()) });
    s.draw = () => {
      const digits = nfmt(mant, 1).replace('.', '');
      const pointPos = 1 + e; // position after this many digits
      let full: string;
      if (pointPos >= digits.length) full = digits + '0'.repeat(pointPos - digits.length);
      else if (pointPos <= 0) full = '0.' + '0'.repeat(-pointPos) + digits;
      else full = digits.slice(0, pointPos) + '.' + digits.slice(pointPos);
      const pretty = pointPos >= digits.length ? Number(full).toLocaleString('en-US') : full;
      const size = Math.min(48, (s.w - 40) / Math.max(8, pretty.length * 0.62));
      s.text(pretty, s.w / 2, s.h * 0.38, { size, font: DFONT, color: C.text });
      s.text(`${nfmt(mant, 1)} × 10^${e}`, s.w / 2, s.h * 0.66, { size: 34, font: DFONT, color: C.gold });
      s.arrow(s.w / 2 - 120, s.h * 0.52, s.w / 2 + 120, s.h * 0.52, e >= 0 ? C.cyan : C.pink, 2.5, 10);
      s.text(e >= 0 ? `point moves ${e} places right` : `point moves ${-e} places left`, s.w / 2, s.h * 0.52 - 16, { size: 13, color: C.dim });
      readout.set(`$${nfmt(mant, 1)} \\times 10^{${e}}$`);
      note.set('Scientific notation splits a number into **digits** (1 ≤ a < 10) and **size** (the power of ten).');
    };
    return () => s.destroy();
  }

  // log scale
  let set = 'quake';
  const data: Record<string, [string, number, string][]> = {
    quake: [['M2 barely felt', 2, '🙂'], ['M4 rattles windows', 4, '🪟'], ['M6 damaging', 6, '🏚️'], ['M8 great quake', 8, '🌋']],
    sound: [['whisper 30 dB', 3, '🤫'], ['talking 60 dB', 6, '🗣️'], ['concert 110 dB', 11, '🎸'], ['jet 140 dB', 14, '✈️']],
    ph: [['battery acid pH 1', 1, '🔋'], ['lemon pH 2', 2, '🍋'], ['water pH 7', 7, '💧'], ['bleach pH 13', 13, '🧴']],
  };
  ui.seg(controls, [{ label: 'earthquakes', value: 'quake' }, { label: 'sound', value: 'sound' }, { label: 'pH', value: 'ph' }], set, (v) => ((set = v), sfx.click()));
  s.draw = () => {
    const x0 = 40;
    const x1 = s.w - 40;
    const y = s.h * 0.55;
    const lo = 0;
    const hi = set === 'sound' ? 15 : 14;
    const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
    s.line(x0, y, x1, y, C.text, 3);
    for (let k = lo; k <= hi; k++) {
      s.line(X(k), y - 8, X(k), y + 8, C.text, 2);
      s.text(String(k), X(k), y + 22, { size: 12, color: C.dim });
    }
    data[set].forEach(([lab, v, e], i) => {
      s.glyph(e, X(v), y - 50 - (i % 2) * 40, 30);
      s.text(lab, X(v), y - 78 - (i % 2) * 40, { size: 12, color: C.text });
    });
    readout.set(set === 'ph' ? 'Each step down = **10×** more acidic' : 'Each step up = **10×** more intense');
    note.set('On a **log scale**, equal spacing means equal **multiplying**, not equal adding. Huge ranges fit on one line.');
  };
  return () => s.destroy();
};

export default widget;
