/** Analog clock with draggable hands; elapsed-time mode shows the jumps on a time line. */
import { Surface, frame, ui, C, DFONT, answer, keys, snapTo, SPECS, type Widget, type AnswerCtx, type AnswerHandle } from '../kit';
import { sfx } from '../../core/audio';
import { clockText, type States, type TaskOf } from '../answers';

/** Draw the clock face and both hands for `total` minutes after 12:00 (the hour hand moves with the minutes). */
function drawFace(s: Surface, cx: number, cy: number, R: number, total: number, o: { big?: boolean; sweepFrom?: number } = {}) {
  const m = ((total % 720) + 720) % 720;
  s.circle(cx, cy, R + 8, { fill: 'rgba(255,255,255,.04)', stroke: C.violet, lw: 5, glow: C.violet });
  if (o.sweepFrom !== undefined && total > o.sweepFrom) {
    // Shade the minutes swept since the start.
    const a0 = ((o.sweepFrom % 60) / 60) * Math.PI * 2 - Math.PI / 2;
    const sweep = Math.min(Math.PI * 2 - 0.001, ((total - o.sweepFrom) / 60) * Math.PI * 2);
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
  const ha = (m / 60 / 12) * Math.PI * 2;
  s.line(cx, cy, cx + Math.sin(ha) * R * 0.5, cy - Math.cos(ha) * R * 0.5, C.gold, o.big ? 11 : 9);
  s.line(cx, cy, cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82, C.cyan, o.big ? 7 : 5);
  s.circle(cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82, o.big ? 15 : 11, { fill: C.cyan, glow: C.cyan });
  s.circle(cx, cy, 8, { fill: C.white });
}

/**
 * A guided correction's extra help on the clock (`AnswerCtx.guide`): the
 * learner's first try as faint hands, and what their slip needs to see:
 * which hand is which ('clock-hands-swap'), the minutes counted by fives
 * from the top of the hour ('clock-count-fives'), or the hour the short hand
 * has just passed ('clock-hour-past').
 */
function drawGuide(s: Surface, cx: number, cy: number, R: number, total: number, guide: NonNullable<AnswerCtx['guide']>) {
  const m = ((total % 720) + 720) % 720;
  const ghost = (guide.ghost as { t?: number } | undefined)?.t;
  if (typeof ghost === 'number') {
    const gm = ((ghost % 720) + 720) % 720;
    const ga = ((gm % 60) / 60) * Math.PI * 2;
    const gh = (gm / 60 / 12) * Math.PI * 2;
    s.line(cx, cy, cx + Math.sin(gh) * R * 0.5, cy - Math.cos(gh) * R * 0.5, 'rgba(200,210,255,.45)', 5);
    s.line(cx, cy, cx + Math.sin(ga) * R * 0.82, cy - Math.cos(ga) * R * 0.82, 'rgba(200,210,255,.45)', 3);
    s.text('first try', cx + Math.sin(ga) * R * 0.6, cy - Math.cos(ga) * R * 0.6 + 14, { size: 10, color: C.dim });
  }
  const ma = ((m % 60) / 60) * Math.PI * 2;
  const ha = (m / 60 / 12) * Math.PI * 2;
  if (guide.focus === 'clock-hands-swap') {
    s.text('hour', cx + Math.sin(ha) * R * 0.5, cy - Math.cos(ha) * R * 0.5 - 14, { size: 13, color: C.gold });
    s.text('minutes', cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82 - 20, { size: 13, color: C.cyan });
  } else if (guide.focus === 'clock-count-fives') {
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      s.text(String((i * 5) % 60).padStart(2, '0'), cx + Math.sin(a) * (R + 22), cy - Math.cos(a) * (R + 22), { size: 13, color: C.cyan });
    }
  } else if (guide.focus === 'clock-hour-past') {
    const hr = Math.floor(m / 60);
    const a0 = (hr / 12) * Math.PI * 2 - Math.PI / 2;
    s.g.beginPath();
    s.g.moveTo(cx, cy);
    s.g.arc(cx, cy, R * 0.62, a0, a0 + Math.PI / 6);
    s.g.closePath();
    s.g.fillStyle = 'rgba(252,211,77,.25)';
    s.g.fill();
    s.text(`hour: ${hr === 0 ? 12 : hr}`, cx, cy + R * 0.36, { size: 13, color: C.gold });
  }
}

/**
 * Answer mode `set`: drag the long hand (the short hand follows, as on a real
 * clock) or use the buttons; with the clock focused, arrow keys move one
 * step and Page Up/Down an hour. No digital readout. An elapsed-time task
 * starts at its start time and only moves forward from it.
 */
function setMode(host: HTMLElement, a: AnswerCtx): AnswerHandle<States['clock']> {
  const t = a.task as TaskOf<'clock'>;
  const spec = SPECS.clock;
  const root = answer.root(host, a.big, 'aw-clock');
  const wrap = root.appendChild(document.createElement('div'));
  wrap.className = 'aw-canvas';
  const s = new Surface(wrap);
  const start = spec.start(t).t;
  const elapsed = !!t.from;
  let total = start;
  let lastAng: number | null = null;
  const state = () => ({ t: Math.round(total) });
  const live = answer.live(root);
  /** An elapsed-time clock moves forward from the start, at most to the last step before 12 hours later. */
  const last = start + 720 - t.step;
  const norm = (v: number) => (elapsed ? Math.max(start, Math.min(last, v)) : ((v % 720) + 720) % 720);
  const setT = (v: number, force = false) => {
    const nv = norm(v);
    if (nv === total && !force) return;
    total = nv;
    live.set(spec.say(t, state()));
    keys.sync();
    a.change(state());
  };
  const { handle, locked } = answer.handle<States['clock']>({
    get: state,
    set: (st) => setT(st.t),
    destroy: () => {
      s.destroy();
      root.remove();
    },
    onLock: () => root.classList.add('locked'),
  });
  const keys = answer.slider(s.canvas, {
    label: 'Clock: arrow keys move the hands',
    small: t.step,
    big: 60,
    min: elapsed ? start : 0,
    max: elapsed ? last : 719,
    wrap: !elapsed,
    value: () => total,
    text: () => spec.say(t, state()),
    set: (v) => (setT(v), sfx.tick()),
    locked,
  });
  const geo = () => ({ cx: s.w / 2, cy: s.h / 2, R: Math.max(40, Math.min(s.h / 2 - 30, s.w / 2 - 34)) });
  s.pointer({
    down: (x, y) => {
      if (locked()) return;
      const { cx, cy } = geo();
      lastAng = Math.atan2(y - cy, x - cx);
    },
    move: (x, y) => {
      if (!s.dragging || lastAng === null || locked()) return;
      const { cx, cy } = geo();
      const ang = Math.atan2(y - cy, x - cx);
      let d = ang - lastAng;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      lastAng = ang;
      const before = Math.round(total);
      total = elapsed ? Math.max(start, Math.min(last, total + (d / (Math.PI * 2)) * 60)) : total + (d / (Math.PI * 2)) * 60;
      if (Math.round(total) !== before && Math.round(total) % 5 === 0) sfx.tick();
    },
    up: () => {
      if (lastAng === null) return;
      lastAng = null;
      // Snap to the task's step (counted from the start) when the hand is let go.
      setT(start + Math.round((total - start) / t.step) * t.step, true);
    },
  });
  const btns: { label: string; aria: string; on: () => void }[] = [];
  const jump = (d: number) => () => !locked() && (setT(total + d), sfx.tick());
  btns.push({ label: '−1 h', aria: 'Back one hour', on: jump(-60) });
  if (t.step < 60) btns.push({ label: `−${t.step} min`, aria: `Back ${t.step} minutes`, on: jump(-t.step) }, { label: `+${t.step} min`, aria: `Forward ${t.step} minutes`, on: jump(t.step) });
  btns.push({ label: '+1 h', aria: 'Forward one hour', on: jump(60) });
  answer.buttons(root, btns);
  answer.help(root, spec.help(t, a.big));
  s.draw = () => {
    const { cx, cy, R } = geo();
    // Counting the fives: shade the minutes from the top of the hour to the long hand.
    const fives = a.guide?.focus === 'clock-count-fives' && !elapsed;
    drawFace(s, cx, cy, R, total, { big: a.big, sweepFrom: elapsed ? start : fives ? total - (((total % 60) + 60) % 60) : undefined });
    if (a.guide) drawGuide(s, cx, cy, R, total, a.guide);
  };
  live.set(spec.say(t, state()));
  return handle;
}

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return setMode(host, ctx.answer);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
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
      // A finger lands on the nearest 5 minutes.
      total = snapTo(total, 1, 5);
    },
  });
  keys(
    s,
    [
      {
        kind: 'value',
        name: 'Minute hand',
        min: mode === 'elapsed' ? start : 0,
        max: mode === 'elapsed' ? start + 720 : 719,
        value: () => Math.round(total),
        text: () => (mode === 'elapsed' ? `${fmtT(total)}, ${Math.round(total - start)} minutes after ${fmtT(start)}` : `${fmtT(total)} ${pm ? 'p.m.' : 'a.m.'}`),
        step: (d, big) => {
          total = Math.round(total) + d * (big ? 60 : 5);
          if (mode === 'elapsed') total = Math.max(start, total);
          sfx.tick();
        },
        at: () => {
          const cx = mode === 'elapsed' ? s.w * 0.3 : s.w / 2;
          const cy = s.h * 0.46;
          const R = Math.min(s.h * 0.4, mode === 'elapsed' ? s.w * 0.26 : s.w * 0.4);
          const ma = (((((total % 720) + 720) % 720) % 60) / 60) * Math.PI * 2;
          return [cx + Math.sin(ma) * R * 0.82, cy - Math.cos(ma) * R * 0.82];
        },
      },
    ],
    { hint: 'Arrow keys move the minute hand 5 minutes; hold Shift to move a whole hour.' },
  );
  ui.button(controls, '−5 min', () => ((total = Math.max(mode === 'elapsed' ? start : -1e9, total - 5)), sfx.tick()));
  ui.button(controls, '+5 min', () => ((total += 5), sfx.tick()));
  ui.button(controls, '+1 hour', () => ((total += 60), sfx.tick()));
  if (mode === 'read') ui.seg(controls, [{ label: 'a.m.', value: 'am' }, { label: 'p.m.', value: 'pm' }], 'am', (v) => (pm = v === 'pm'));
  s.draw = (t) => {
    const cx = mode === 'elapsed' ? s.w * 0.3 : s.w / 2;
    const cy = s.h * 0.46;
    const R = Math.min(s.h * 0.4, mode === 'elapsed' ? s.w * 0.26 : s.w * 0.4);
    const m = ((total % 720) + 720) % 720;
    drawFace(s, cx, cy, R, total, { sweepFrom: mode === 'elapsed' ? start : undefined });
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
