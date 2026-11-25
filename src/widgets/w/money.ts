/** Coin shop: drop coins on the tray to make a price exactly. */
import { Surface, frame, ui, C, DFONT, approach, type Widget } from '../kit';
import { sfx } from '../../core/audio';
import { sparks } from '../../core/fx';

const COINS: { v: number; label: string; color: string; r: number }[] = [
  { v: 1, label: '1¢', color: '#c97a3d', r: 18 },
  { v: 5, label: '5¢', color: '#b8c0cc', r: 22 },
  { v: 10, label: '10¢', color: '#cfd6e0', r: 17 },
  { v: 25, label: '25¢', color: '#e5e9f0', r: 25 },
  { v: 100, label: '$1', color: '#4ade80', r: 0 },
];

const widget: Widget = (host, p) => {
  const { canvasWrap, overlay, controls } = frame(host);
  const s = new Surface(canvasWrap);
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let target: number = p.target ?? 35;
  const tray: { c: (typeof COINS)[number]; x: number; y: number; tx: number; ty: number }[] = [];
  let celebrated = false;
  const total = () => tray.reduce((a, t) => a + t.c.v, 0);
  const layout = () => {
    tray.sort((a, b) => b.c.v - a.c.v);
    tray.forEach((t, i) => {
      t.tx = s.w / 2 + ((i % 8) - 3.5) * 58;
      t.ty = s.h * 0.42 + Math.floor(i / 8) * 58;
    });
  };
  for (const c of COINS) {
    ui.button(controls, c.v === 100 ? '$1 bill' : c.label, () => {
      tray.push({ c, x: s.w / 2, y: s.h + 40, tx: 0, ty: 0 });
      layout();
      sfx.pop();
      celebrated = false;
    });
  }
  ui.button(controls, '🏷️ New price', () => {
    target = [15, 20, 26, 35, 41, 50, 62, 75, 87, 99][Math.floor(Math.random() * 10)];
    tray.length = 0;
    celebrated = false;
    sfx.click();
  }, 'primary');
  s.pointer({
    down: (x, y) => {
      const i = tray.findIndex((t) => Math.hypot(t.x - x, t.y - y) < 28);
      if (i >= 0) {
        tray.splice(i, 1);
        layout();
        sfx.tick();
        celebrated = false;
      }
    },
  });
  s.draw = (t, dt) => {
    s.rect(s.w / 2 - 250, s.h * 0.3, 500, s.h * 0.52, { fill: 'rgba(255,255,255,.04)', stroke: C.faint, lw: 2, r: 20 });
    for (const tr of tray) {
      tr.x = approach(tr.x, tr.tx, dt, 8);
      tr.y = approach(tr.y, tr.ty, dt, 8);
      if (tr.c.v === 100) {
        s.rect(tr.x - 34, tr.y - 18, 68, 36, { fill: '#14532d', stroke: tr.c.color, lw: 2, r: 5 });
        s.text('$1', tr.x, tr.y, { size: 15, font: DFONT, color: tr.c.color });
      } else {
        s.circle(tr.x, tr.y, tr.c.r, { fill: tr.c.color, stroke: 'rgba(0,0,0,.35)', lw: 2 });
        s.text(tr.c.label, tr.x, tr.y + 1, { size: Math.max(11, tr.c.r * 0.6), font: DFONT, color: '#1f2937' });
      }
    }
    const tot = total();
    if (tot === target && !celebrated) {
      celebrated = true;
      sfx.correct(4);
      const r = s.canvas.getBoundingClientRect();
      sparks(r.left + s.w / 2, r.top + s.h * 0.5, '#fcd34d', 30);
    }
    readout.set(`🏷️ Price **${target}¢** · on the tray: **${tot >= 100 ? `\\$${Math.floor(tot / 100)}.${String(tot % 100).padStart(2, '0')}` : tot + '¢'}**`);
    note.set(tot === target ? '🎉 **Exactly right!** Can you make the same price with fewer coins?' : tot > target ? `Too much by ${tot - target}¢. Tap a coin to take it back.` : `Need **${target - tot}¢** more. Start with the biggest coins.`);
  };
  return () => s.destroy();
};

export default widget;
