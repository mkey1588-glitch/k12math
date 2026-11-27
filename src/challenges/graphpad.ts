/**
 * Graph input: plot points, place a line by two points, a parabola by its
 * vertex and one more point, or graph an inequality (boundary line, solid or
 * dashed, and the shaded side). Points snap to the grid.
 *
 * Touch and mouse: drag a handle, or tap the grid to move the selected handle
 * there (in points mode a tap adds a point and a tap on a point removes it).
 * Keyboard: with the grid focused, arrow keys move the selected handle (or
 * the cursor in points mode) and Space switches handles (or adds and removes
 * a point). Coordinates are not printed on the grid: locating them is the
 * skill; a screen reader hears them.
 */
import { h } from '../core/dom';
import { md1 } from '../core/markup';
import { sfx } from '../core/audio';
import { Surface, Plot, C, coarse, handleR } from '../widgets/kit';
import { checkGraph, slope, solveGraph, startGraph, type GraphState, type Pt } from './check';
import type { Pad, PadOpts } from './answer-ui';
import type { GraphProblem } from '../data/types';

const clone = (s: GraphState): GraphState => JSON.parse(JSON.stringify(s));
/** A #rrggbb color with alpha, for canvas fills. */
function alpha(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgba(124,92,255,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
const ptText = (p: Pt) => `(${p[0]}, ${p[1]})`;

export function describeGraph(s: GraphState): string {
  switch (s.g) {
    case 'points':
      return s.pts.length ? `Points: ${s.pts.map(ptText).join(', ')}` : 'No points yet';
    case 'line':
      return `Line through ${ptText(s.a)} and ${ptText(s.b)}`;
    case 'parabola':
      return `Parabola with vertex ${ptText(s.v)} through ${ptText(s.p)}`;
    case 'region':
      return `Boundary through ${ptText(s.a)} and ${ptText(s.b)}, ${s.solid ? 'solid' : 'dashed'}, ${s.side ? `shaded ${s.side}` : 'not shaded yet'}`;
  }
}

/** The handles of a state, in order (A then B, or vertex then point). */
function handles(s: GraphState): Pt[] {
  if (s.g === 'points') return s.pts;
  if (s.g === 'parabola') return [s.v, s.p];
  return [s.a, s.b];
}

export function graphPad(p: GraphProblem, o: PadOpts): Pad<GraphState> {
  const v = p.view;
  const t = p.task;
  let st = startGraph(t, v);
  let active = 0;
  let cursor: Pt = [Math.round((v.x0 + v.x1) / 2), Math.round((v.y0 + v.y1) / 2)];
  let focused = false;
  let locked = false;
  let reveal: { ok: boolean; answer: GraphState | null } | null = null;
  const maxPts = t.g === 'points' ? t.pts.length + 3 : 2;

  const canvasWrap = h('div', { class: 'gp-canvas', style: { aspectRatio: `${v.x1 - v.x0 + 1.2} / ${v.y1 - v.y0 + 1.2}` } });
  const s = new Surface(canvasWrap);
  const span = Math.max(v.x1 - v.x0, v.y1 - v.y0);
  const pl = new Plot(s, { x0: v.x0 - 0.6, x1: v.x1 + 0.6, y0: v.y0 - 0.6, y1: v.y1 + 0.6 }, { equal: true, pad: 8 });
  const live = h('div', { class: 'sr-only', 'aria-live': 'polite' });
  const controls = h('div', { class: 'gp-controls' });
  const help = h('div', { class: 'aw-help' });
  // Fingers get a pad of nudge buttons too: grid points are about 20 px apart on a phone.
  const touch = coarse();
  const pad = touch ? h('div', { class: 'nudge gp-nudge', role: 'group', 'aria-label': 'Move the selected point' }) : null;
  const el = h('div', { class: 'gp', role: 'group', 'aria-label': 'Your graph' }, canvasWrap, pad, controls, live, help);

  const names = st.g === 'parabola' ? ['vertex', 'point'] : ['point A', 'point B'];
  const segBtn = (label: string, pressed: () => boolean, on: () => void) => {
    const b = h('button', { type: 'button', class: 'w-btn', html: md1(label) }) as HTMLButtonElement;
    b.onclick = () => {
      if (locked) return;
      on();
      sync();
      o.changed();
      sfx.click();
    };
    return { b, pressed };
  };
  const toggles: { b: HTMLButtonElement; pressed: () => boolean }[] = [];
  /** A labelled pair of toggle buttons, e.g. "Line: solid | dashed". */
  const group = (label: string, opts: [string, () => boolean, () => void][]) => {
    const g = h('div', { class: 'gp-seg', role: 'group', 'aria-label': label }, h('span', { class: 'gp-seg-l', 'aria-hidden': 'true' }, label));
    for (const [text, pressed, on] of opts) {
      const t = segBtn(text, pressed, on);
      g.appendChild(t.b);
      toggles.push(t);
    }
    controls.appendChild(g);
  };
  if (st.g === 'region') {
    const r = () => st as Extract<GraphState, { g: 'region' }>;
    group('Line', [
      ['Solid', () => r().solid, () => (r().solid = true)],
      ['Dashed', () => !r().solid, () => (r().solid = false)],
    ]);
    group('Shade', [
      ['Above', () => r().side === 'above', () => (r().side = 'above')],
      ['Below', () => r().side === 'below', () => (r().side = 'below')],
    ]);
  }
  if (st.g === 'points') {
    const clear = h('button', { type: 'button', class: 'w-btn' }, 'Clear points') as HTMLButtonElement;
    clear.onclick = () => {
      if (locked) return;
      (st as Extract<GraphState, { g: 'points' }>).pts = [];
      sync();
      o.changed();
    };
    controls.appendChild(clear);
  }
  help.textContent =
    st.g === 'points'
      ? `Tap the grid to plot a point; tap a point to remove it.${touch ? ' The arrows move a cursor and ✚ plots there.' : ''} Keyboard: arrow keys move the cursor, Space plots or removes a point.`
      : `Tap the grid to place the ${names[0]}, then the ${names[1]} (or drag them).${touch ? ' The arrows fine-tune the selected point.' : ''}${st.g === 'region' ? ' Then choose the line and the side to shade.' : ''} Keyboard: arrow keys move the selected point; Space switches points.`;

  const sync = () => {
    toggles.forEach((x) => {
      x.b.classList.toggle('on', x.pressed());
      x.b.setAttribute('aria-pressed', String(x.pressed()));
      x.b.disabled = locked;
    });
    const text = describeGraph(st) + (st.g === 'points' && focused ? `. Cursor at ${ptText(cursor)}` : st.g !== 'points' ? `. Selected: ${names[active]}` : '');
    live.textContent = text;
    s.canvas.setAttribute('aria-label', `Graph grid from ${v.x0} to ${v.x1} across and ${v.y0} to ${v.y1} up. ${text}`);
  };

  s.canvas.removeAttribute('aria-hidden');
  s.canvas.setAttribute('tabindex', '0');
  s.canvas.setAttribute('role', 'application');
  s.canvas.addEventListener('focus', () => ((focused = true), sync()));
  s.canvas.addEventListener('blur', () => ((focused = false), sync()));

  const clampPt = (x: number, y: number): Pt => [Math.max(v.x0, Math.min(v.x1, Math.round(x))), Math.max(v.y0, Math.min(v.y1, Math.round(y)))];
  const setHandle = (i: number, q: Pt) => {
    if (st.g === 'points') st.pts[i] = q;
    else if (st.g === 'parabola') {
      if (i === 0) st.v = q;
      else st.p = q;
    } else if (i === 0) st.a = q;
    else st.b = q;
  };
  const togglePoint = (q: Pt) => {
    if (st.g !== 'points') return;
    const at = st.pts.findIndex((x) => x[0] === q[0] && x[1] === q[1]);
    if (at >= 0) st.pts.splice(at, 1);
    else if (st.pts.length < maxPts) st.pts.push(q);
    else return sfx.wrong();
    sfx.pop();
  };

  let drag = -1;
  let moved = false;
  let downPt: Pt | null = null;
  let downOnPoint = false;
  /** The last press placed the selected handle on an empty spot: when it ends without a drag, select the other handle. */
  let placed = false;
  s.pointer({
    down: (x, y) => {
      if (locked) return;
      // Every press means one grid point (the nearest). It grabs the handle or point that sits
      // there; anywhere else it places one. (A pixel radius around handles would also catch
      // presses meant for the next grid point on a phone, where points are about 24 px apart.)
      const q = clampPt(pl.ix(x), pl.iy(y));
      const hs = handles(st);
      const near = hs.findIndex((hp) => hp[0] === q[0] && hp[1] === q[1]);
      moved = false;
      downPt = q;
      if (st.g === 'points') {
        downOnPoint = near >= 0;
        if (near >= 0) drag = near;
        else {
          togglePoint(q);
          drag = st.pts.length - 1;
          sync();
          o.changed();
        }
        return;
      }
      // On a handle: select it and drag it. Elsewhere: move the selected handle here,
      // so two taps place a line (or a vertex and a point).
      placed = near < 0;
      if (near >= 0) active = near;
      else {
        setHandle(active, q);
        sfx.tick();
        o.changed();
      }
      drag = active;
      sync();
    },
    move: (x, y) => {
      if (drag < 0 || !s.dragging || locked) return;
      const q = clampPt(pl.ix(x), pl.iy(y));
      const cur = handles(st)[drag];
      if (!cur || (cur[0] === q[0] && cur[1] === q[1])) return;
      moved = true;
      setHandle(drag, q);
      sfx.tick();
      sync();
      o.changed();
    },
    up: () => {
      if (st.g !== 'points' && placed && !moved && !locked) {
        active = 1 - active;
        sync();
      }
      placed = false;
      // A tap (no drag) on a plotted point removes it.
      if (st.g === 'points' && downOnPoint && !moved && downPt && !locked) {
        togglePoint(downPt);
        sync();
        o.changed();
      }
      if (st.g === 'points') {
        // Two points dragged onto one place become one.
        const seen = new Set<string>();
        st.pts = st.pts.filter((q) => (seen.has(ptText(q)) ? false : (seen.add(ptText(q)), true)));
      }
      drag = -1;
      downOnPoint = false;
    },
  });

  /** Move the selected handle (or the points cursor) one grid step; Shift (on keys) moves 2. */
  const nudge = (dx: number, dy: number, big = false) => {
    if (locked) return;
    const k = big ? 2 : 1;
    if (st.g === 'points') cursor = clampPt(cursor[0] + dx * k, cursor[1] + dy * k);
    else {
      const hp = handles(st)[active];
      setHandle(active, clampPt(hp[0] + dx * k, hp[1] + dy * k));
      o.changed();
    }
    sfx.tick();
    sync();
  };
  /** Space: switch handles, or plot / remove a point at the cursor. */
  const press = () => {
    if (locked) return;
    if (st.g === 'points') {
      togglePoint(cursor);
      o.changed();
    } else active = 1 - active;
    sync();
  };
  s.canvas.addEventListener('keydown', (e) => {
    const d: Record<string, Pt> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (e.key in d) {
      e.preventDefault();
      nudge(d[e.key][0], d[e.key][1], e.shiftKey);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      press();
    }
  });
  if (pad) {
    const b = (label: string, aria: string, on: () => void) => {
      const x = h('button', { type: 'button', class: 'w-btn', 'aria-label': aria }, label) as HTMLButtonElement;
      x.onclick = () => {
        // The cursor shows while the pad is in use.
        focused = true;
        on();
      };
      pad.appendChild(x);
      return x;
    };
    b('◀', 'Left', () => nudge(-1, 0));
    b('▲', 'Up', () => nudge(0, 1));
    b('▼', 'Down', () => nudge(0, -1));
    b('▶', 'Right', () => nudge(1, 0));
    b(st.g === 'points' ? '✚' : '⇄', st.g === 'points' ? 'Plot or remove a point here' : 'Switch points', press);
  }

  const drawState = (g: GraphState, color: string, o2: { ghost?: boolean } = {}) => {
    const lw = o2.ghost ? 3 : 3.5;
    const dash = o2.ghost ? [8, 6] : undefined;
    if (g.g === 'points') {
      for (const q of g.pts) pl.pt(q[0], q[1], color, o2.ghost ? 7 : 8);
      return;
    }
    if (g.g === 'parabola') {
      if (g.v[0] !== g.p[0]) {
        const a = (g.p[1] - g.v[1]) / (g.p[0] - g.v[0]) ** 2;
        pl.fn((x) => a * (x - g.v[0]) ** 2 + g.v[1], color, lw, { dash, glow: !o2.ghost });
      }
    } else {
      const m = slope(g.a, g.b);
      const solid = g.g === 'line' || g.solid;
      if (g.g === 'region' && g.side && Number.isFinite(m)) {
        const f = (x: number) => g.a[1] + m * (x - g.a[0]);
        const yEdge = g.side === 'above' ? pl.vy1 + 1 : pl.vy0 - 1;
        pl.polygon(
          [
            [pl.vx0, f(pl.vx0)],
            [pl.vx1, f(pl.vx1)],
            [pl.vx1, yEdge],
            [pl.vx0, yEdge],
          ],
          { fill: o2.ghost ? 'rgba(52,211,153,.16)' : alpha(color, 0.22) },
        );
      }
      if (g.a[0] !== g.b[0] || g.a[1] !== g.b[1]) {
        if (Number.isFinite(m)) pl.fn((x) => g.a[1] + m * (x - g.a[0]), color, lw, { dash: dash ?? (solid ? undefined : [10, 8]), glow: !o2.ghost });
        else pl.seg(g.a[0], pl.vy0, g.a[0], pl.vy1, color, lw, dash ?? (solid ? undefined : [10, 8]));
      }
    }
    if (!o2.ghost)
      handles(g).forEach((q, i) => {
        const on = i === active && !locked;
        pl.pt(q[0], q[1], on ? C.gold : color, handleR(on ? 11 : 9));
        pl.label(q[0], q[1], g.g === 'parabola' ? (i ? 'P' : 'V') : i ? 'B' : 'A', { dx: 14, dy: -14, size: 12, color: C.dim });
      });
  };

  s.draw = () => {
    pl.fit();
    pl.grid(1, C.grid2);
    const step = span > 14 ? 2 : 1;
    pl.axes({ step, color: C.axis });
    drawState(st, o.color);
    if (st.g === 'points' && focused && !locked) {
      s.circle(pl.X(cursor[0]), pl.Y(cursor[1]), 13, { stroke: C.gold, lw: 2.5 });
      s.line(pl.X(cursor[0]) - 18, pl.Y(cursor[1]), pl.X(cursor[0]) + 18, pl.Y(cursor[1]), C.gold, 1.5);
      s.line(pl.X(cursor[0]), pl.Y(cursor[1]) - 18, pl.X(cursor[0]), pl.Y(cursor[1]) + 18, C.gold, 1.5);
    }
    if (reveal && !reveal.ok && reveal.answer) drawState(reveal.answer, C.green, { ghost: true });
  };
  sync();
  return {
    el,
    get: () => clone(st),
    set: (nv) => {
      st = clone(nv);
      sync();
      o.changed();
    },
    lock: () => {
      locked = true;
      el.classList.add('locked');
      pad?.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      sync();
    },
    destroy: () => s.destroy(),
    reveal: (ok) => {
      reveal = { ok, answer: solveGraph(t, v) };
      if (!ok) help.textContent = 'The green dashed graph shows the answer.';
      if (ok && !checkGraph(t, st)) reveal = null;
    },
    focus: () => s.canvas.focus(),
  };
}
