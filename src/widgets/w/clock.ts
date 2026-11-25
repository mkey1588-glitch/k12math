/** Analog clock with draggable hands; elapsed-time mode shows the jumps on a time line. */
import { Surface, frame, ui, C, DFONT, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const widget: Widget = (host, p) => {
  const { canvasWrap, overlay, controls } = frame(host);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'read';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const start = (p.h ?? 3) * 60 + (p.m ?? 30);
  let total = start; // minutes since midnight-ish (12-hour wrap handled in display)
  let pm = false;
  let lastAng: number | null = null;
  const fmtT = (t: number) => {
    const m = ((t % 720) + 720) % 720;
    const hh = Math.floor(m / 60) || 12;
    return `${hh}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  };
  s.pointer({
    down: (x, y) => (lastAng = Math.atan2(y - s.h * 0.46, x - (mode === 'elapsed' ? s.w * 0.3 : s.w / 2))),
    move: (x, y) => {
      if (!s.dragging || lastAng === null) return;
      const a = Math.atan2(y - s.h * 0.46, x - (mode === 'elapsed' ? s.w * 0.3 : s.w / 2));
      let d = a - lastAng;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      lastAng = a;
      const before = Math.round(total);
      total += (d / (Math.PI * 2)) * 60;
      if (mode === 'elapsed') total = Math.max(start, total);
      if (Math.round(total) !== before && Math.round(total) % 5 === 0) sfx.tick();
    },
    up: () => {
      lastAng = null;
      total = Math.round(total);
    },
  });
  ui.button(controls, '−5 min', () => ((total = Math.max(mode === 'elapsed' ? start : -1e9, total - 5)), sfx.tick()));
  ui.button(controls, '+5 min', () => ((total += 5), sfx.tick()));
  ui.button(controls, '+1 hour', () => ((total += 60), sfx.tick()));
  if (mode === 'read') ui.seg(controls, [{ label: 'a.m.', value: 'am' }, { label: 'p.m.', value: 'pm' }], 'am', (v) => (pm = v === 'pm'));
  s.draw = (t) => {
    const cx = mode === 'elapsed' ? s.w * 0.3 : s.w / 2;
    const cy = s.h * 0.46;
    const R = Math.min(s.h * 0.4, mode === 'elapsed' ? s.w * 0.26 : s.w * 0.4);
    const m = ((total % 720) + 720) % 720;
    // face
    s.circle(cx, cy, R + 8, { fill: 'rgba(255,255,255,.04)', stroke: C.violet, lw: 5, glow: C.violet });
    if (mode === 'elapsed' && total > start) {
      // shade swept minutes
      const a0 = ((start % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      const sweep = Math.min(Math.PI * 2 - 0.001, ((total - start) / 60) * Math.PI * 2);
      s.g.beginPath();
      s.g.moveTo(cx, cy);
      s.g.arc(cx, cy, R, a0, a0 + sweep);
      s.g.closePath();
      s.g.fillStyle = 'rgba(52,211,153,.22)';
      s.g.fill();
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 ? R * 0.93 : R * 0.86;
      s.line(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1, cx + Math.sin(a) * R, cy - Math.cos(a) * R, i % 5 ? C.faint : C.text, i % 5 ? 1.5 : 3);
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      s.text(String(i), cx + Math.sin(a) * R * 0.72, cy - Math.cos(a) * R * 0.72, { size: R * 0.16, font: DFONT });
      s.text(String((i * 5) % 60).padStart(2, '0'), cx + Math.sin(a) * (R + 22), cy - Math.cos(a) * (R + 22), { size: 10, color: C.dim });
    }
    const ma = ((m % 60) / 60) * Math.PI * 2;
    const ha = ((m / 60) / 12) * Math.PI * 2;
    s.line(cx, cy, cx + Math.sin(ha) * R * 0.5, cy - Math.cos(ha) * R * 0.5, C.gold, 9);
    s.line(cx, cy, cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82, C.cyan, 5);
    s.circle(cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82, 10, { fill: C.cyan, glow: C.cyan });
    s.circle(cx, cy, 8, { fill: C.white });
    if (mode === 'read') {
      readout.set(`**${fmtT(total)}** ${pm ? 'p.m.' : 'a.m.'}`);
      const mm = Math.floor(m % 60);
      note.set(mm === 0 ? `**${Math.floor(m / 60) || 12} o’clock**: the long hand points straight up at 12.` : mm === 30 ? `**Half past ${Math.floor(m / 60) || 12}**: the long hand points down at 6.` : mm === 15 ? `**Quarter past**: a quarter of the way around.` : mm === 45 ? `**Quarter to ${(Math.floor(m / 60) % 12) + 1}**.` : 'Drag the long blue hand. Count by 5s around the clock.');
    } else {
      const el = Math.round(total - start);
      const hrs = Math.floor(el / 60);
      const mins = el % 60;
      // time line
      const x0 = s.w * 0.6;
      const x1 = s.w - 30;
      const y = s.h * 0.5;
      s.line(x0, y, x1, y, C.text, 3);
      const span = Math.max(60, el);
      const X = (v: number) => x0 + ((v - start) / span) * (x1 - x0);
      let cur = start;
      const jumps: [number, number][] = [];
      const nextHour = Math.ceil(start / 60) * 60;
      if (nextHour > start && nextHour <= total) {
        jumps.push([start, nextHour]);
        cur = nextHour;
      }
      while (cur + 60 <= total) {
        jumps.push([cur, cur + 60]);
        cur += 60;
      }
      if (cur < total) jumps.push([cur, total]);
      jumps.forEach(([a, b2], i) => {
        const xa = X(a);
        const xb = X(b2);
        s.g.beginPath();
        s.g.moveTo(xa, y);
        s.g.quadraticCurveTo((xa + xb) / 2, y - 60, xb, y);
        s.g.strokeStyle = i % 2 ? C.pink : C.green;
        s.g.lineWidth = 3;
        s.g.stroke();
        s.text(`${b2 - a}m`, (xa + xb) / 2, y - 40, { size: 12, color: C.text });
      });
      s.text(fmtT(start), X(start), y + 22, { size: 13, font: DFONT });
      s.text(fmtT(total), X(total), y + 44, { size: 13, font: DFONT, color: C.gold });
      readout.set(`Elapsed: **${hrs ? `${hrs} h ` : ''}${mins} min** (${el} minutes)`);
      note.set(`Start at **${fmtT(start)}**. Drag the minute hand forward: jump to the next hour, then add the rest.`);
    }
  };
  return () => s.destroy();
};

export default widget;
