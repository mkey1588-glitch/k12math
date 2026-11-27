/** Balance scale for equations: x-bags, unit weights, balloons for negatives; do the same to both sides. */
import { Surface, frame, ui, C, DFONT, approach, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { expr } from '../../core/frac';

interface Side {
  x: number;
  k: number;
}

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'solve';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let tilt = 0;

  /* ------------- unknown: slide the mystery value until the scale balances ------------- */
  if (mode === 'unknown') {
    const a: number = p.a ?? 5;
    const c: number = p.c ?? 8;
    const mult = !!p.mult;
    let guess = 0;
    const answer = mult ? c / a : c - a;
    ui.slider(controls, { label: '? =', aria: 'Your guess for the mystery number', min: 0, max: Math.max(12, Math.ceil(answer) + 4), value: 0, onInput: (v) => ((guess = v), sfx.tick()) });
    s.draw = (t, dt) => {
      const left = mult ? a * guess : a + guess;
      tilt = approach(tilt, Math.max(-0.28, Math.min(0.28, (left - c) * 0.03)), dt, 4);
      drawBeam(left, c);
      const ok = left === c;
      const lhs = mult ? `${a} \\times ${guess}` : `${a} + ${guess}`;
      readout.set(`$${lhs} ${ok ? '=' : left > c ? '>' : '<'} ${c}$`);
      note.set(ok ? `**Balanced!** The mystery number is **${guess}**.` : `The ${left > c ? 'left' : 'right'} side is heavier. Slide the mystery value.`);
    };
    const drawBeam = (L: number, R: number) => {
      const cx = s.w / 2;
      const cy = s.h * 0.42;
      const arm = Math.min(s.w * 0.36, 260);
      s.poly([[cx, cy], [cx - 26, s.h - 30], [cx + 26, s.h - 30]], { fill: 'rgba(255,255,255,.08)', stroke: C.faint });
      const lx = cx - arm * Math.cos(tilt);
      const ly = cy + arm * Math.sin(tilt);
      const rx = cx + arm * Math.cos(tilt);
      const ry = cy - arm * Math.sin(tilt);
      s.line(lx, ly, rx, ry, C.gold, 6);
      s.circle(cx, cy, 8, { fill: C.gold });
      for (const [x, y, label, isMystery] of [
        [lx, ly, mult ? `${a} × ?` : `${a} + ?`, true],
        [rx, ry, String(R), false],
      ] as [number, number, string, boolean][]) {
        s.line(x, y, x - 50, y + 60, C.faint, 1.5);
        s.line(x, y, x + 50, y + 60, C.faint, 1.5);
        s.rect(x - 64, y + 60, 128, 10, { fill: C.faint, r: 4 });
        s.rect(x - 46, y + 14, 92, 44, { fill: isMystery ? 'rgba(167,139,250,.6)' : 'rgba(252,211,77,.6)', r: 10, stroke: isMystery ? C.violet : C.gold });
        s.text(label, x, y + 36, { size: 20, font: DFONT });
      }
      void L;
    };
    return () => s.destroy();
  }

  /* ------------- algebra balance ------------- */
  const init = (): [Side, Side, number] => {
    if (mode === 'onestep') {
      const a = p.a ?? 5;
      const b = p.b ?? 12;
      return [{ x: 1, k: a }, { x: 0, k: b }, b - a];
    }
    if (mode === 'bothsides') {
      const a = p.a ?? 5;
      const b = p.b ?? 20;
      const c = p.c ?? 2;
      const d = p.d ?? 35;
      return [{ x: a, k: b }, { x: c, k: d }, (d - b) / (a - c)];
    }
    const a = p.a ?? 3;
    const b = p.b ?? 5;
    const c = p.c ?? 32;
    return [{ x: a, k: b }, { x: 0, k: c }, (c - b) / a];
  };
  let [L, R, X] = init();
  const history: [Side, Side][] = [];
  let flash = '';
  let flashT = 0;
  const eq = () => `${L.x || !L.k ? expr([L.x, 'x'], [L.k, '']) : L.k} = ${R.x || !R.k ? expr([R.x, 'x'], [R.k, '']) : R.k}`;
  const act = (label: string, f: (s: Side) => Side | null) => {
    const nl = f({ ...L });
    const nr = f({ ...R });
    if (!nl || !nr) return sfx.wrong();
    history.push([{ ...L }, { ...R }]);
    L = nl;
    R = nr;
    flash = label;
    flashT = 1.6;
    sfx.pop();
    sync();
  };
  const div = (d: number) => (sd: Side) => (sd.x % d === 0 && sd.k % d === 0 ? { x: sd.x / d, k: sd.k / d } : null);
  const btns = h2();
  function h2() {
    return {
      sub1: ui.button(controls, '−1 both', () => act('−1 from both sides', (sd) => ({ ...sd, k: sd.k - 1 }))),
      add1: ui.button(controls, '+1 both', () => act('+1 to both sides', (sd) => ({ ...sd, k: sd.k + 1 }))),
      subK: ui.button(controls, '−k', () => {
        const k = L.x !== 0 ? L.k : R.k;
        act(`${k > 0 ? '−' : '+'}${Math.abs(k)} from both sides`, (sd) => ({ ...sd, k: sd.k - k }));
      }, 'primary'),
      subX: ui.button(controls, '−x both', () => {
        const m = Math.min(L.x, R.x) || 1;
        act(`−${m === 1 ? '' : m}x from both sides`, (sd) => ({ ...sd, x: sd.x - m }));
      }),
      divide: ui.button(controls, '÷', () => {
        const d = L.x || R.x;
        if (!d) return sfx.wrong();
        act(`÷${d} on both sides`, div(d));
      }, 'primary'),
      undo: ui.button(controls, '↶ Undo', () => {
        const prev = history.pop();
        if (!prev) return;
        [L, R] = prev;
        sfx.click();
        sync();
      }),
    };
  }
  const sync = () => {
    const k = L.x !== 0 ? L.k : R.k;
    btns.subK.innerHTML = k ? `${k > 0 ? '−' : '+'}${Math.abs(k)} both` : '−k';
    btns.subK.disabled = !k;
    const d = L.x || R.x;
    btns.divide.innerHTML = `÷${d} both`;
    btns.divide.disabled = !(d && d !== 1 && (L.x === 0 || R.x === 0) && [L.x, L.k, R.x, R.k].every((v) => v % d === 0));
    btns.subX.disabled = !(L.x && R.x);
  };
  sync();
  s.draw = (t, dt) => {
    const wl = L.x * X + L.k;
    const wr = R.x * X + R.k;
    tilt = approach(tilt, Math.max(-0.3, Math.min(0.3, (wl - wr) * 0.02)), dt, 4);
    flashT = Math.max(0, flashT - dt);
    const cx = s.w / 2;
    const cy = s.h * 0.36;
    const arm = Math.min(s.w * 0.34, 250);
    s.poly([[cx, cy], [cx - 30, s.h - 24], [cx + 30, s.h - 24]], { fill: 'rgba(255,255,255,.07)', stroke: C.faint });
    const ends = [
      [cx - arm * Math.cos(tilt), cy + arm * Math.sin(tilt), L],
      [cx + arm * Math.cos(tilt), cy - arm * Math.sin(tilt), R],
    ] as [number, number, Side][];
    s.line(ends[0][0], ends[0][1], ends[1][0], ends[1][1], C.gold, 6);
    s.circle(cx, cy, 8, { fill: C.gold });
    for (const [x, y, sd] of ends) {
      const py = y + 80;
      s.line(x, y, x - 70, py, C.faint, 1.5);
      s.line(x, y, x + 70, py, C.faint, 1.5);
      s.rect(x - 86, py, 172, 9, { fill: C.faint, r: 4 });
      // x bags
      const nx = Math.abs(sd.x);
      for (let i = 0; i < nx; i++) {
        const bx = x - 70 + (i % 5) * 30;
        const by = py - 30 - Math.floor(i / 5) * 32;
        s.rect(bx, by, 26, 28, { fill: sd.x > 0 ? 'rgba(167,139,250,.75)' : 'rgba(251,113,133,.75)', r: 8, stroke: C.violet });
        s.text('x', bx + 13, by + 15, { size: 15, font: DFONT });
      }
      // unit weights (positive) or balloons (negative)
      const nk = Math.abs(sd.k);
      const big = nk > 15;
      const tens = big ? Math.floor(nk / 10) : 0;
      const ones = big ? nk % 10 : nk;
      const ox = x - 70 + Math.min(nx, 5) * 30 + 6;
      if (sd.k > 0) {
        for (let i = 0; i < tens; i++) {
          s.rect(ox + (i % 3) * 30, py - 30 - Math.floor(i / 3) * 32, 27, 28, { fill: 'rgba(251,146,60,.8)', r: 6 });
          s.text('10', ox + (i % 3) * 30 + 13, py - 16 - Math.floor(i / 3) * 32, { size: 11, font: DFONT });
        }
        const oy0 = tens ? Math.ceil(tens / 3) * 32 : 0;
        for (let i = 0; i < ones; i++) s.rect(ox + (i % 6) * 15, py - 16 - oy0 - Math.floor(i / 6) * 15, 13, 13, { fill: C.gold, r: 3 });
      } else if (sd.k < 0) {
        for (let i = 0; i < nk; i++) {
          const bx = ox + (i % 6) * 16;
          const by = py - 90 - Math.floor(i / 6) * 20 + Math.sin(t * 2 + i) * 3;
          s.line(bx, by + 8, bx, py - 4, 'rgba(251,113,133,.5)', 1);
          s.circle(bx, by, 7, { fill: C.red });
        }
      }
    }
    if (flashT > 0) s.text(flash, cx, 26, { size: 16, font: DFONT, color: C.gold });
    readout.set(`$${eq()}$`);
    const solved = (L.x === 1 && L.k === 0 && R.x === 0) || (R.x === 1 && R.k === 0 && L.x === 0);
    if (solved) note.set(`🎉 **x = ${X}**. Check: substitute it into the original equation!`);
    else if (L.x && R.x) note.set('x-bags on both sides: remove the same number of bags from **both** pans.');
    else if ((L.x ? L.k : R.k) !== 0) note.set(`Get the x-bags alone: remove the **${Math.abs(L.x ? L.k : R.k)}** ${(L.x ? L.k : R.k) > 0 ? 'unit weights' : 'balloons (negatives)'} from both sides.`);
    else note.set(`Now split both sides into **${L.x || R.x}** equal groups.`);
  };
  return () => s.destroy();
};

export default widget;
