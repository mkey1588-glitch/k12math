/**
 * Widget toolkit: every interactive animation is built from these pieces.
 *  Surface  – HiDPI canvas with an animation loop and pointer handling
 *  Plot     – world-coordinate drawing (grids, axes, functions, points)
 *  ui       – sliders, buttons, segmented controls, readouts
 *  answer   – answer mode: a widget as the answer to a problem (see below)
 */
import { h } from '../core/dom';
import { md1 } from '../core/markup';
import { plainLabel, speakable } from '../core/words';
import type { StageId, WidgetTask } from '../data/types';
import type { WidgetState } from './answers';

export { checkWidget, solveWidget, startWidget, specOf, SPECS } from './answers';

/**
 * Answer mode. A problem card mounts a widget as the answer ("Shade 3/4 of
 * the bar", "Set the clock to 4:45"). The widget then:
 *  - starts from the task's starting state (`startWidget(task)`),
 *  - hides readouts that would give the answer away,
 *  - makes every control work by touch, mouse and keyboard, with bigger
 *    targets for Explorers (`big`) and a screen-reader readout of its state,
 *  - reports each change of state through `change()`,
 *  - returns an `AnswerHandle`.
 * The state is graded by `checkWidget(task, state)` (./answers.ts, pure),
 * the widget kit's `check(state)` API, which QA and the renderer share.
 */
export interface AnswerCtx {
  task: WidgetTask;
  /** Explorers (K–2): bigger targets and buttons. */
  big: boolean;
  /** Called after every change the learner makes. */
  change(state: WidgetState): void;
  /**
   * A guided correction: what to make visible (a misconception id the widget
   * knows, such as the clock's 'clock-hands-swap') and the learner's first
   * try, drawn faintly beside the live answer.
   */
  guide?: { focus?: string | null; ghost?: WidgetState };
}

export interface WidgetCtx {
  stage: StageId;
  color: string;
  /** The widget's name for screen readers ("Fraction Lab"). */
  label?: string;
  /** Set when the widget is mounted as the answer to a problem. */
  answer?: AnswerCtx;
}

/** What a widget returns in answer mode. */
export interface AnswerHandle<S extends WidgetState = WidgetState> {
  /** The current state, graded by `checkWidget`. */
  get(): S;
  /** Show a state, as if the learner had made it (dev playtests and e2e tests). */
  set(s: S): void;
  /** Stop taking input once the answer is checked. */
  lock(): void;
  destroy(): void;
}

export type Widget = (host: HTMLElement, params: Record<string, any>, ctx: WidgetCtx) => (() => void) | AnswerHandle<any> | void;

export const C = {
  text: '#eef1ff',
  dim: '#8d97c7',
  faint: 'rgba(200,210,255,0.35)',
  grid: 'rgba(150,170,255,0.09)',
  grid2: 'rgba(150,170,255,0.18)',
  axis: 'rgba(210,220,255,0.6)',
  cyan: '#22d3ee',
  pink: '#f472b6',
  gold: '#fcd34d',
  violet: '#a78bfa',
  green: '#34d399',
  orange: '#fb923c',
  blue: '#60a5fa',
  lime: '#a3e635',
  red: '#fb7185',
  white: '#ffffff',
  panel: 'rgba(255,255,255,0.05)',
};
export const PALETTE = [C.cyan, C.pink, C.gold, C.green, C.violet, C.orange, C.blue, C.lime, C.red];
export const FONT = '"Nunito Variable", Nunito, system-ui, sans-serif';
export const DFONT = '"Fredoka Variable", Fredoka, system-ui, sans-serif';
/** The easy-to-read font (profile setting): canvas text uses it too. */
const READABLE = '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif';
const readableOn = () => typeof document !== 'undefined' && !!document.body?.classList.contains('readable-font');

/** The dim colours as drawn normally, and brighter in the high-contrast theme. */
const DIMS = { normal: { dim: C.dim, faint: C.faint, grid: C.grid, grid2: C.grid2, axis: C.axis }, high: { dim: '#d3daff', faint: 'rgba(225,232,255,0.7)', grid: 'rgba(190,205,255,0.22)', grid2: 'rgba(200,214,255,0.36)', axis: 'rgba(235,240,255,0.92)' } };
/** Switch canvas colours to the high-contrast theme (or back). Widgets read `C` every frame. */
export function setCanvasContrast(high: boolean) {
  Object.assign(C, high ? DIMS.high : DIMS.normal);
}

/* ------------------------------ touch ------------------------------ */

/** A coarse pointer (a finger) is the main input: bigger handles, wider hit areas, coarser snapping. */
export function coarse(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}
/** How far from a handle (px) a press still grabs it: wider for fingers. */
export const hitR = (r: number) => (coarse() ? Math.max(r * 1.6, 30) : r);
/** A handle's drawn radius: bigger for fingers. */
export const handleR = (r: number) => (coarse() ? r * 1.35 : r);
/** Snap a dragged value: to `fine` steps with a mouse, to `touch` steps with a finger. */
export const snapTo = (v: number, fine: number, touch = fine) => {
  const st = coarse() ? touch : fine;
  return Math.round(v / st) * st;
};

/**
 * Standard widget frame: canvas area + overlay + control bar. The root is a
 * labelled group for screen readers ("Fraction Lab, interactive").
 */
export function frame(host: HTMLElement, ctx?: Pick<WidgetCtx, 'label'>) {
  const canvasWrap = h('div', { class: 'w-canvas' });
  const overlay = h('div', { class: 'w-overlay' });
  canvasWrap.appendChild(overlay);
  const controls = h('div', { class: 'w-controls' });
  const root = h('div', { class: 'w-root', role: 'group', 'aria-roledescription': 'interactive', 'aria-label': ctx?.label ?? 'Interactive' }, canvasWrap, controls);
  host.appendChild(root);
  return { root, canvasWrap, overlay, controls };
}

/**
 * A polite screen-reader readout of a widget's state. A new text is read
 * once the state has been still for `delay` ms, so a drag or an animation
 * is not read out step by step (not chatty); `now()` skips the wait.
 */
export function liveText(parent: HTMLElement, o: { delay?: number } = {}) {
  const el = h('div', { class: 'sr-only w-live', role: 'status' });
  parent.appendChild(el);
  let shown = '';
  let want = '';
  let timer = 0;
  const show = () => {
    if (want !== shown) el.textContent = shown = want;
  };
  return {
    el,
    /** Plain text, or markup with TeX (read as words). The first text is there at once. */
    set(text: string, now = false) {
      const t = speakable(text);
      if (t === want && !now) return;
      const first = !want;
      want = t;
      clearTimeout(timer);
      if (now || first) show();
      else timer = window.setTimeout(show, o.delay ?? 800);
    },
    get text() {
      return want;
    },
  };
}

type PtrFn = (x: number, y: number, e: PointerEvent) => void;

export class Surface {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  t = 0;
  mx = -1;
  my = -1;
  dragging = false;
  draw: (t: number, dt: number) => void = () => {};
  /** Run after every frame's drawing (keyboard handles follow what they move). */
  private after: (() => void)[] = [];
  private raf = 0;
  private ro: ResizeObserver;
  private last = 0;
  private alive = true;

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    // A picture for sighted users: its state is read out by the widget's readout, and
    // whatever can be dragged gets a keyboard handle (`keys()`). Focusable canvases undo this.
    this.canvas.setAttribute('aria-hidden', 'true');
    parent.insertBefore(this.canvas, parent.firstChild);
    this.g = this.canvas.getContext('2d')!;
    const paint = (now: number) => {
      if (!this.alive) return;
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
      this.last = now;
      this.t += dt;
      if (this.w > 0) {
        this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.g.clearRect(0, 0, this.w, this.h);
        try {
          this.draw(this.t, dt);
          for (const f of this.after) f();
        } catch (err) {
          console.error(err);
        }
      }
    };
    const loop = (now: number) => {
      paint(now);
      if (this.alive) this.raf = requestAnimationFrame(loop);
    };
    // Resizing a canvas clears it, so repaint right away instead of waiting a frame.
    this.ro = new ResizeObserver(() => {
      this.resize();
      paint(performance.now());
    });
    this.ro.observe(parent);
    this.resize();
    this.raf = requestAnimationFrame(loop);
    // Paint the first frame as soon as the widget has set `draw` (no blank first frame,
    // and widgets still render when the page starts in a background tab).
    queueMicrotask(() => paint(performance.now()));
  }
  private resize() {
    const r = this.canvas.parentElement!.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
  }
  pointer(o: { down?: PtrFn; move?: PtrFn; up?: PtrFn }) {
    const pos = (e: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = pos(e);
      this.dragging = true;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointer */
      }
      o.down?.(x, y, e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const [x, y] = pos(e);
      this.mx = x;
      this.my = y;
      o.move?.(x, y, e);
    });
    const up = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      const [x, y] = pos(e);
      o.up?.(x, y, e);
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.canvas.addEventListener('pointerleave', () => {
      this.mx = this.my = -1;
    });
  }
  /** Call `fn` after each frame is drawn. */
  onFrame(fn: () => void) {
    this.after.push(fn);
  }
  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.remove();
  }

  /* ---- drawing helpers (CSS pixel coordinates) ---- */
  text(s: string, x: number, y: number, o: { size?: number; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline; weight?: number; font?: string; shadow?: boolean } = {}) {
    const g = this.g;
    g.font = `${o.weight ?? 700} ${o.size ?? 14}px ${readableOn() ? READABLE : (o.font ?? FONT)}`;
    g.fillStyle = o.color ?? C.text;
    g.textAlign = o.align ?? 'center';
    g.textBaseline = o.base ?? 'middle';
    if (o.shadow) {
      g.shadowColor = 'rgba(0,0,0,.7)';
      g.shadowBlur = 6;
    }
    g.fillText(s, x, y);
    g.shadowBlur = 0;
  }
  rect(x: number, y: number, w: number, h: number, o: { fill?: string; stroke?: string; lw?: number; r?: number; glow?: string } = {}) {
    const g = this.g;
    g.beginPath();
    g.roundRect(x, y, w, h, o.r ?? 0);
    if (o.glow) {
      g.shadowColor = o.glow;
      g.shadowBlur = 16;
    }
    if (o.fill) {
      g.fillStyle = o.fill;
      g.fill();
    }
    g.shadowBlur = 0;
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = o.lw ?? 1.5;
      g.stroke();
    }
  }
  circle(x: number, y: number, r: number, o: { fill?: string; stroke?: string; lw?: number; glow?: string } = {}) {
    const g = this.g;
    g.beginPath();
    g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (o.glow) {
      g.shadowColor = o.glow;
      g.shadowBlur = 18;
    }
    if (o.fill) {
      g.fillStyle = o.fill;
      g.fill();
    }
    g.shadowBlur = 0;
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = o.lw ?? 2;
      g.stroke();
    }
  }
  line(x1: number, y1: number, x2: number, y2: number, color = C.axis, lw = 2, dash?: number[]) {
    const g = this.g;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = color;
    g.lineWidth = lw;
    g.setLineDash(dash ?? []);
    g.lineCap = 'round';
    g.stroke();
    g.setLineDash([]);
  }
  arrow(x1: number, y1: number, x2: number, y2: number, color = C.text, lw = 2.5, head = 10) {
    this.line(x1, y1, x2, y2, color, lw);
    const a = Math.atan2(y2 - y1, x2 - x1);
    const g = this.g;
    g.beginPath();
    g.moveTo(x2, y2);
    g.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
    g.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  poly(pts: [number, number][], o: { fill?: string; stroke?: string; lw?: number; close?: boolean; dash?: number[] } = {}) {
    if (pts.length < 2) return;
    const g = this.g;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (o.close !== false) g.closePath();
    if (o.fill) {
      g.fillStyle = o.fill;
      g.fill();
    }
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = o.lw ?? 2;
      g.lineJoin = 'round';
      g.setLineDash(o.dash ?? []);
      g.stroke();
      g.setLineDash([]);
    }
  }
  /** Draw an emoji/glyph centered at x,y with given size. */
  glyph(s: string, x: number, y: number, size: number) {
    const g = this.g;
    g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(s, x, y + size * 0.05);
  }
}

/** World-coordinate plotting on a Surface. */
export class Plot {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  pad = 30;
  equal: boolean;
  private sx = 1;
  private sy = 1;
  private ox = 0;
  private oy = 0;
  constructor(
    public s: Surface,
    view: { x0: number; x1: number; y0: number; y1: number },
    o: { equal?: boolean; pad?: number } = {},
  ) {
    this.x0 = view.x0;
    this.x1 = view.x1;
    this.y0 = view.y0;
    this.y1 = view.y1;
    this.equal = o.equal ?? false;
    if (o.pad !== undefined) this.pad = o.pad;
  }
  setView(v: { x0: number; x1: number; y0: number; y1: number }) {
    Object.assign(this, v);
  }
  /** Recompute transform for current surface size; call at frame start. */
  fit() {
    const W = this.s.w - this.pad * 2;
    const H = this.s.h - this.pad * 2;
    let sx = W / (this.x1 - this.x0);
    let sy = H / (this.y1 - this.y0);
    if (this.equal) {
      const k = Math.min(sx, sy);
      sx = sy = k;
    }
    this.sx = sx;
    this.sy = sy;
    const cx = (this.x0 + this.x1) / 2;
    const cy = (this.y0 + this.y1) / 2;
    this.ox = this.s.w / 2 - cx * sx;
    this.oy = this.s.h / 2 + cy * sy;
  }
  get vx0() {
    return this.ix(0);
  }
  get vx1() {
    return this.ix(this.s.w);
  }
  get vy0() {
    return this.iy(this.s.h);
  }
  get vy1() {
    return this.iy(0);
  }
  X(x: number) {
    return this.ox + x * this.sx;
  }
  Y(y: number) {
    return this.oy - y * this.sy;
  }
  ix(px: number) {
    return (px - this.ox) / this.sx;
  }
  iy(py: number) {
    return (this.oy - py) / this.sy;
  }
  get unit() {
    return this.sx;
  }
  grid(step = 1, color = C.grid, ystep = step) {
    const s = this.s;
    const g = s.g;
    g.beginPath();
    if ((this.vx1 - this.vx0) / step > 400 || (this.vy1 - this.vy0) / ystep > 400) return;
    for (let x = Math.ceil(this.vx0 / step) * step; x <= this.vx1; x += step) {
      g.moveTo(this.X(x), 0);
      g.lineTo(this.X(x), s.h);
    }
    for (let y = Math.ceil(this.vy0 / ystep) * ystep; y <= this.vy1; y += ystep) {
      g.moveTo(0, this.Y(y));
      g.lineTo(s.w, this.Y(y));
    }
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.stroke();
  }
  axes(o: { step?: number; labels?: boolean; xLabel?: string; yLabel?: string; color?: string; fmt?: (v: number) => string; yStep?: number } = {}) {
    const s = this.s;
    const step = o.step ?? 1;
    const ystep = o.yStep ?? step;
    const col = o.color ?? C.axis;
    const X0 = this.X(0);
    const Y0 = this.Y(0);
    const ax = Math.min(Math.max(X0, 0), s.w);
    const ay = Math.min(Math.max(Y0, 0), s.h);
    s.arrow(0, ay, s.w - 4, ay, col, 1.6, 8);
    s.arrow(ax, s.h, ax, 4, col, 1.6, 8);
    if (o.labels !== false && (this.vx1 - this.vx0) / step < 80 && (this.vy1 - this.vy0) / ystep < 80) {
      const f = o.fmt ?? ((v: number) => (Math.abs(v) < 1e-9 ? '0' : String(+v.toFixed(3))));
      for (let x = Math.ceil(this.vx0 / step) * step; x <= this.vx1 - step * 0.3; x += step) {
        if (Math.abs(x) < 1e-9) continue;
        s.line(this.X(x), ay - 4, this.X(x), ay + 4, col, 1.4);
        s.text(f(x), this.X(x), ay + 15, { size: 11, color: C.dim, weight: 700 });
      }
      for (let y = Math.ceil(this.vy0 / ystep) * ystep; y <= this.vy1 - ystep * 0.3; y += ystep) {
        if (Math.abs(y) < 1e-9) continue;
        s.line(ax - 4, this.Y(y), ax + 4, this.Y(y), col, 1.4);
        s.text(f(y), ax - 8, this.Y(y), { size: 11, color: C.dim, align: 'right', weight: 700 });
      }
    }
    if (o.xLabel) s.text(o.xLabel, s.w - 10, ay - 14, { size: 13, color: C.text, align: 'right' });
    if (o.yLabel) s.text(o.yLabel, ax + 10, 14, { size: 13, color: C.text, align: 'left' });
  }
  fn(f: (x: number) => number, color = C.cyan, lw = 3, o: { from?: number; to?: number; dash?: number[]; glow?: boolean } = {}) {
    const g = this.s.g;
    const a = o.from ?? this.vx0;
    const b = o.to ?? this.vx1;
    const n = Math.max(80, Math.round(this.s.w));
    g.beginPath();
    let pen = false;
    let prevY = 0;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      const y = f(x);
      if (!isFinite(y) || Math.abs(y) > 1e6) {
        pen = false;
        continue;
      }
      const py = this.Y(y);
      if (pen && Math.abs(py - prevY) > this.s.h * 1.5) pen = false;
      if (!pen) g.moveTo(this.X(x), py);
      else g.lineTo(this.X(x), py);
      pen = true;
      prevY = py;
    }
    g.strokeStyle = color;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.setLineDash(o.dash ?? []);
    if (o.glow !== false) {
      g.shadowColor = color;
      g.shadowBlur = 10;
    }
    g.stroke();
    g.shadowBlur = 0;
    g.setLineDash([]);
  }
  param(fx: (t: number) => number, fy: (t: number) => number, t0: number, t1: number, color = C.pink, lw = 3, n = 400) {
    const g = this.s.g;
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      const x = this.X(fx(t));
      const y = this.Y(fy(t));
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = color;
    g.lineWidth = lw;
    g.shadowColor = color;
    g.shadowBlur = 10;
    g.stroke();
    g.shadowBlur = 0;
  }
  pt(x: number, y: number, color = C.gold, r = 6, label?: string, o: { below?: boolean; size?: number } = {}) {
    this.s.circle(this.X(x), this.Y(y), r, { fill: color, stroke: '#0a0f2b', lw: 2, glow: color });
    if (label) this.s.text(label, this.X(x) + (o.below ? 0 : 10), this.Y(y) + (o.below ? 18 : -14), { size: o.size ?? 13, align: o.below ? 'center' : 'left', color: C.text, shadow: true });
  }
  seg(x1: number, y1: number, x2: number, y2: number, color = C.text, lw = 2, dash?: number[]) {
    this.s.line(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), color, lw, dash);
  }
  vec(x1: number, y1: number, x2: number, y2: number, color = C.gold, lw = 3) {
    this.s.arrow(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), color, lw, 11);
  }
  polygon(pts: [number, number][], o: { fill?: string; stroke?: string; lw?: number; close?: boolean; dash?: number[] } = {}) {
    this.s.poly(
      pts.map(([x, y]) => [this.X(x), this.Y(y)]),
      o,
    );
  }
  label(x: number, y: number, text: string, o: { size?: number; color?: string; align?: CanvasTextAlign; dx?: number; dy?: number } = {}) {
    this.s.text(text, this.X(x) + (o.dx ?? 0), this.Y(y) + (o.dy ?? 0), { size: o.size ?? 13, color: o.color ?? C.text, align: o.align ?? 'center', shadow: true });
  }
  fillUnder(f: (x: number) => number, a: number, b: number, color: string, g2?: (x: number) => number) {
    const pts: [number, number][] = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      pts.push([this.X(x), this.Y(f(x))]);
    }
    for (let i = n; i >= 0; i--) {
      const x = a + ((b - a) * i) / n;
      pts.push([this.X(x), this.Y(g2 ? g2(x) : 0)]);
    }
    this.s.poly(pts, { fill: color });
  }
  /** Is pointer (px,py) within r px of world point (x,y)? (Wider for fingers.) */
  near(px: number, py: number, x: number, y: number, r = 18) {
    return Math.hypot(this.X(x) - px, this.Y(y) - py) < hitR(r);
  }
}

/* ------------------------------ controls ------------------------------ */

const LEAD_EMOJI = /^((?:\p{Extended_Pictographic}|\uFE0F|\u200D)+)\s*/u;
/**
 * Put a label (markup) on a button: a leading emoji is decoration, and math
 * is read as words ("plus one half") while the drawn math is hidden from
 * screen readers, so the button's name still says what it shows.
 */
export function labelWith(b: HTMLElement, label: string) {
  const m = LEAD_EMOJI.exec(label);
  const rest = m ? label.slice(m[0].length) : label;
  // An emoji alone is the label: then it is read (by its name) rather than hidden.
  if (m) b.appendChild(h('span', { 'aria-hidden': rest.trim() ? 'true' : undefined }, m[1] + (rest.trim() ? ' ' : '')));
  if (/\$/.test(rest.replace(/\\\$/g, ''))) {
    b.appendChild(h('span', { 'aria-hidden': 'true', html: md1(rest) }));
    b.appendChild(h('span', { class: 'sr-only' }, speakable(rest)));
  } else b.appendChild(h('span', { html: md1(rest) }));
}

export const ui = {
  /** A labelled range slider: a native control, so keyboards and screen readers work as usual. */
  slider(parent: HTMLElement, o: { label: string; aria?: string; min: number; max: number; step?: number; value: number; fmt?: (v: number) => string; onInput: (v: number) => void }) {
    const fmt = o.fmt ?? String;
    // A symbol label ("/", "×", "🍎") gets a spoken name from `aria`.
    const name = o.aria ?? (speakable(o.label) || 'Value');
    const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step ?? 1, value: o.value, 'aria-label': name }) as HTMLInputElement;
    const out = h('output', { 'aria-hidden': 'true' }, fmt(o.value));
    const el = h('label', { class: 'w-slider' }, h('span', { html: md1(o.label), 'aria-hidden': 'true' }), input, out);
    const said = (v: number) => {
      const t = speakable(fmt(v));
      if (t !== String(v)) input.setAttribute('aria-valuetext', t);
    };
    said(o.value);
    input.oninput = () => {
      const v = parseFloat(input.value);
      out.textContent = fmt(v);
      said(v);
      o.onInput(v);
    };
    parent.appendChild(el);
    return {
      el,
      set(v: number) {
        if (input.value === String(v)) return;
        input.value = String(v);
        out.textContent = fmt(v);
        said(v);
      },
      get: () => parseFloat(input.value),
    };
  },
  button(parent: HTMLElement, label: string, onClick: () => void, cls = '') {
    const b = h('button', { type: 'button', class: 'w-btn ' + cls }) as HTMLButtonElement;
    labelWith(b, label);
    b.onclick = onClick;
    parent.appendChild(b);
    return b;
  },
  /** A row of buttons of which one is on (a choice of view or mode). */
  seg<T extends string | number>(parent: HTMLElement, options: { label: string; value: T }[], value: T, onChange: (v: T) => void) {
    const wrap = h('div', { class: 'w-seg', role: 'group' });
    const btns = options.map((op) => {
      const b = h('button', { type: 'button', class: op.value === value ? 'on' : '', 'aria-pressed': String(op.value === value) }) as HTMLButtonElement;
      labelWith(b, op.label);
      b.onclick = () => {
        btns.forEach((x) => (x.classList.remove('on'), x.setAttribute('aria-pressed', 'false')));
        b.classList.add('on');
        b.setAttribute('aria-pressed', 'true');
        onChange(op.value);
      };
      wrap.appendChild(b);
      return b;
    });
    parent.appendChild(wrap);
    return {
      el: wrap,
      set(v: T) {
        options.forEach((op, i) => (btns[i].classList.toggle('on', op.value === v), btns[i].setAttribute('aria-pressed', String(op.value === v))));
      },
    };
  },
  /**
   * The widget's readout: shown as math, and read to screen readers as
   * words through a polite live region once the state settles. Widgets set
   * it every frame; only a change counts.
   */
  readout(parent: HTMLElement, o: { silent?: boolean } = {}) {
    const el = h('div', { class: 'w-readout', 'aria-hidden': o.silent ? undefined : 'true' });
    parent.appendChild(el);
    // `silent`: the widget reads its state out another way (`ui.say`), so this one is plain text.
    const live = o.silent ? null : liveText(parent);
    let last = '';
    return {
      el,
      set(markup: string) {
        if (markup !== last) {
          last = markup;
          el.innerHTML = md1(markup);
          live?.set(markup);
        }
      },
    };
  },
  /** A readout for screen readers only (widgets whose state is plain to see but has no text). */
  say(parent: HTMLElement) {
    const live = liveText(parent);
    let last = '';
    return {
      el: live.el,
      set(text: string) {
        if (text !== last) live.set((last = text));
      },
    };
  },
  note(overlay: HTMLElement, cls = 'w-note') {
    const el = h('div', { class: cls, style: { display: 'none' } });
    overlay.appendChild(el);
    let last: string | null = null;
    return {
      el,
      set(markup: string) {
        if (markup !== last) {
          last = markup;
          el.innerHTML = md1(markup);
          el.style.display = markup ? '' : 'none';
        }
      },
    };
  },
};

/* ------------------------------ keyboard handles ------------------------------ */

interface KeyBase {
  /** What it is, for screen readers: "corner A", "the gold ray". */
  name: string;
  /** Where it is on the canvas (CSS pixels): the focus ring is drawn there. Null hides the handle. */
  at(): [number, number] | null;
  /** Its state in words: "50 degrees", "(3, 4)". */
  text(): string;
  /** Space or Enter (plot a point, drop a counter…). */
  press?(): void;
}
/** One number: the arrow keys step it (Shift, Page Up and Page Down: bigger steps), Home and End go to the ends. */
export interface ValueKey extends KeyBase {
  kind: 'value';
  step(d: 1 | -1, big: boolean): void;
  value(): number;
  min: number;
  max: number;
  home?(): void;
  end?(): void;
}
/** A point that moves in two directions with the arrow keys (Shift: bigger steps). `dy` is +1 for up. */
export interface PointKey extends KeyBase {
  kind: 'point';
  nudge(dx: number, dy: number, big: boolean): void;
}
export type KeyHandle = ValueKey | PointKey;

/**
 * Keyboard (and screen-reader) access to what a canvas widget lets you
 * drag: every handle is a focusable element over the canvas, at the handle,
 * so Tab reaches it and the focus ring shows where it is. A value handle is
 * a slider (screen readers read its value as it changes); a point handle
 * says its new place through a polite live region. Pointer input is
 * unchanged. Returns `sync()` to call after changing the list's state from
 * outside (buttons).
 */
export function keys(s: Surface, list: KeyHandle[], o: { locked?: () => boolean; hint?: string } = {}) {
  const wrap = s.canvas.parentElement!;
  const live = liveText(wrap, { delay: 250 });
  const hintId = `wk-${++keyUid}`;
  wrap.appendChild(h('div', { class: 'sr-only', id: hintId }, o.hint ?? 'Arrow keys move it; hold Shift for bigger steps.'));
  const els = list.map((k) => {
    const el = h('div', { class: 'w-key', tabindex: 0, 'aria-describedby': hintId });
    if (k.kind === 'value') {
      el.setAttribute('role', 'slider');
      el.setAttribute('aria-label', k.name);
      el.setAttribute('aria-valuemin', String(k.min));
      el.setAttribute('aria-valuemax', String(k.max));
    } else {
      el.setAttribute('role', 'application');
      el.setAttribute('aria-roledescription', 'movable point');
    }
    el.addEventListener('keydown', (e) => {
      const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      let acted = true;
      if (o.locked?.()) acted = false;
      else if (e.key in dirs) {
        const [dx, dy] = dirs[e.key];
        if (k.kind === 'value') k.step((dx + dy) as 1 | -1, e.shiftKey);
        else k.nudge(dx, dy, e.shiftKey);
      } else if (k.kind === 'value' && (e.key === 'PageUp' || e.key === 'PageDown')) k.step(e.key === 'PageUp' ? 1 : -1, true);
      else if (k.kind === 'value' && e.key === 'Home' && k.home) k.home();
      else if (k.kind === 'value' && e.key === 'End' && k.end) k.end();
      else if ((e.key === ' ' || e.key === 'Enter') && k.press) k.press();
      else return;
      e.preventDefault();
      if (!acted) return;
      sync();
      if (k.kind === 'point') live.set(`${k.name}: ${k.text()}`, true);
    });
    el.addEventListener('blur', () => sync());
    wrap.appendChild(el);
    return el;
  });
  const pos = list.map(() => '');
  const said = list.map(() => '');
  /** Labels and values, when they change (the focused point keeps its label: its moves are spoken instead). */
  function sync() {
    list.forEach((k, i) => {
      const el = els[i];
      const t = k.text();
      if (t === said[i]) return;
      if (k.kind === 'value') {
        said[i] = t;
        el.setAttribute('aria-valuenow', String(Math.round(k.value() * 1000) / 1000));
        el.setAttribute('aria-valuetext', speakable(t));
      } else if (document.activeElement !== el) {
        said[i] = t;
        el.setAttribute('aria-label', `${k.name}: ${speakable(t)}`);
      }
    });
  }
  // The handles follow what they move (a drag included).
  let n = 0;
  s.onFrame(() => {
    if (++n % 6 === 0) sync();
    list.forEach((k, i) => {
      const at = k.at();
      const el = els[i];
      const p = at ? `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)` : '';
      if (p === pos[i]) return;
      pos[i] = p;
      el.hidden = !at;
      if (at) el.style.transform = p;
    });
  });
  sync();
  return { sync, els };
}
let keyUid = 0;

/**
 * A keyboard handle for a point dragged on a Plot (math coordinates): the
 * arrow keys move it by `step` (Shift: `big`). `set` keeps it in range and
 * snaps it, as a drag would.
 */
export function plotKey(pl: Plot, o: { name: string; get(): [number, number]; set(p: [number, number]): void; step?: number; big?: number; text?(): string; show?(): boolean }): PointKey {
  const step = o.step ?? 1;
  return {
    kind: 'point',
    name: o.name,
    text:
      o.text ??
      (() => {
        const [x, y] = o.get();
        return `(${nfmt(x)}, ${nfmt(y)})`;
      }),
    nudge: (dx, dy, big) => {
      const [x, y] = o.get();
      const k = big ? (o.big ?? step * 4) : step;
      o.set([x + dx * k, y + dy * k]);
    },
    at: () => {
      if (o.show && !o.show()) return null;
      const [x, y] = o.get();
      return [pl.X(x), pl.Y(y)];
    },
  };
}

/* ------------------------------ answer mode ------------------------------ */

const SVGNS = 'http://www.w3.org/2000/svg';
/** Create an SVG element with attributes. */
export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  parent?.appendChild(el);
  return el;
}

export const answer = {
  /** The standard wrapper for answer-mode widgets: answer widgets build on DOM, not on `frame()`. */
  root(host: HTMLElement, big: boolean, cls = ''): HTMLElement {
    const el = h('div', { class: `aw ${big ? 'aw-big' : ''} ${cls}` });
    host.appendChild(el);
    return el;
  },
  /** A visually hidden live region that reads the widget's state out to screen readers. */
  live(parent: HTMLElement) {
    const el = h('div', { class: 'sr-only', 'aria-live': 'polite', role: 'status' });
    parent.appendChild(el);
    let last = '';
    return {
      el,
      set(text: string) {
        if (text !== last) el.textContent = last = text;
      },
    };
  },
  /** How to use the widget, under it. */
  help(parent: HTMLElement, text: string) {
    return parent.appendChild(h('div', { class: 'aw-help' }, text));
  },
  /** A row of real buttons: the touch and keyboard way to change a widget. */
  buttons(parent: HTMLElement, list: { label: string; aria: string; on: () => void; cls?: string }[]): HTMLButtonElement[] {
    const row = h('div', { class: 'aw-btns' });
    parent.appendChild(row);
    return list.map((b) => {
      // The name says what the button shows, then what it does: "+5 min, forward 5 minutes".
      const el = h('button', { type: 'button', class: 'w-btn ' + (b.cls ?? '') }) as HTMLButtonElement;
      labelWith(el, b.label);
      if (b.aria && speakable(b.label).toLowerCase() !== b.aria.toLowerCase()) el.appendChild(h('span', { class: 'sr-only' }, `, ${b.aria}`));
      el.onclick = b.on;
      row.appendChild(el);
      return el;
    });
  },
  /**
   * Roving focus over a set of targets (parts of a bar, boxes of a ten-frame):
   * one tab stop, arrow keys move between targets (`cols` per row for grids),
   * Space or Enter activates. Clicks and taps activate too.
   */
  roving(items: (HTMLElement | SVGElement)[], o: { cols?: number; activate: (i: number) => void; locked: () => boolean }) {
    let cur = 0;
    const cols = o.cols ?? items.length;
    const focusOn = (i: number, move = true) => {
      cur = Math.max(0, Math.min(items.length - 1, i));
      items.forEach((it, k) => it.setAttribute('tabindex', k === cur ? '0' : '-1'));
      if (move) (items[cur] as HTMLElement).focus();
    };
    items.forEach((it, i) => {
      it.addEventListener('click', () => {
        if (o.locked()) return;
        focusOn(i, false);
        o.activate(i);
      });
      it.addEventListener('keydown', (ev) => {
        const e = ev as KeyboardEvent;
        const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -items.length, End: items.length };
        if (e.key in moves) {
          e.preventDefault();
          focusOn(cur + moves[e.key]);
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (!o.locked()) o.activate(cur);
        }
      });
    });
    focusOn(0, false);
  },
  /**
   * Keyboard control for a one-number widget (a clock, an angle, a grid):
   * the element becomes a focusable slider. Arrow keys step by `small`,
   * Page Up and Page Down by `big`; Home and End go to the ends.
   */
  slider(el: HTMLElement | SVGElement, o: { label: string; small: number; big: number; min: number; max: number; value: () => number; text: () => string; set: (v: number) => void; locked: () => boolean; wrap?: boolean }) {
    el.removeAttribute('aria-hidden');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-label', o.label);
    el.setAttribute('aria-valuemin', String(o.min));
    el.setAttribute('aria-valuemax', String(o.max));
    const sync = () => {
      el.setAttribute('aria-valuenow', String(Math.round(o.value())));
      el.setAttribute('aria-valuetext', o.text());
    };
    el.addEventListener('keydown', (ev) => {
      const e = ev as KeyboardEvent;
      const steps: Record<string, number> = { ArrowRight: o.small, ArrowUp: o.small, ArrowLeft: -o.small, ArrowDown: -o.small, PageUp: o.big, PageDown: -o.big };
      let v: number | null = null;
      if (e.key in steps) v = o.value() + steps[e.key] * (e.shiftKey ? o.big / o.small : 1);
      else if (e.key === 'Home') v = o.min;
      else if (e.key === 'End') v = o.max;
      if (v === null) return;
      e.preventDefault();
      if (o.locked()) return;
      // A clock wraps around (11:55 + 5 minutes is 12:00); other sliders stop at their ends.
      const span = o.max - o.min + 1;
      o.set(o.wrap ? o.min + ((((v - o.min) % span) + span) % span) : Math.max(o.min, Math.min(o.max, v)));
      sync();
    });
    sync();
    return { sync };
  },
  /** An `AnswerHandle` from get/set and cleanup, with a shared locked flag. */
  handle<S extends WidgetState>(o: { get: () => S; set: (s: S) => void; destroy: () => void; onLock?: () => void }) {
    let locked = false;
    return {
      locked: () => locked,
      handle: {
        get: o.get,
        set: (st: S) => {
          if (!locked) o.set(st);
        },
        lock() {
          locked = true;
          o.onLock?.();
        },
        destroy: o.destroy,
      } as AnswerHandle<S>,
    };
  },
};

/**
 * A rows × columns builder on a grid, for the array and area widgets' answer
 * modes: drag the corner handle, tap a cell to make it the corner, use the
 * buttons, or (with the handle focused) the arrow keys.
 */
export function gridSizer(
  host: HTMLElement,
  o: { max: number; rows: number; cols: number; cell: 'dot' | 'square'; color: string; big: boolean; labels: (r: number, c: number) => [string, string]; change: (r: number, c: number) => void; locked: () => boolean },
) {
  let rows = o.rows;
  let cols = o.cols;
  const N = o.max;
  const S = 40;
  const pad = 30;
  const W = N * S + pad + 6;
  // Its cells are small on a phone; the widget's buttons do the same with finger-sized targets.
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${W}`, class: 'aw-sizer', role: 'group', 'data-touch-alt': 'buttons' });
  host.appendChild(svg);
  const cells: SVGElement[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const x = pad + c * S;
      const y = pad + r * S;
      const el = o.cell === 'dot' ? svgEl('circle', { cx: x + S / 2, cy: y + S / 2, r: S * 0.3, class: 'cell' }, svg) : svgEl('rect', { x: x + 1.5, y: y + 1.5, width: S - 3, height: S - 3, rx: 4, class: 'cell' }, svg);
      el.dataset.r = String(r);
      el.dataset.c = String(c);
      cells.push(el);
    }
  const outline = svgEl('rect', { x: pad, y: pad, rx: 6, class: 'outline' }, svg);
  const top = svgEl('text', { y: pad - 9, 'text-anchor': 'middle', class: 'aw-lab' }, svg);
  const left = svgEl('text', { 'text-anchor': 'middle', class: 'aw-lab' }, svg);
  const knob = svgEl('circle', { r: o.big ? 17 : 13, class: 'aw-knob', fill: o.color, tabindex: 0, role: 'slider', 'aria-valuemin': 1, 'aria-valuemax': N * N, 'aria-label': 'Corner: arrow keys add or remove rows and columns' }, svg);
  const draw = () => {
    cells.forEach((el) => el.classList.toggle('on', +el.dataset.r! < rows && +el.dataset.c! < cols));
    outline.setAttribute('width', String(cols * S));
    outline.setAttribute('height', String(rows * S));
    knob.setAttribute('cx', String(pad + cols * S));
    knob.setAttribute('cy', String(pad + rows * S));
    const [t, l] = o.labels(rows, cols);
    top.textContent = t;
    top.setAttribute('x', String(pad + (cols * S) / 2));
    left.textContent = l;
    left.setAttribute('transform', `translate(${pad - 11} ${pad + (rows * S) / 2}) rotate(-90)`);
    knob.setAttribute('aria-valuenow', String(rows * cols));
    knob.setAttribute('aria-valuetext', `${rows} by ${cols}`);
  };
  const set = (r: number, c: number, report = true) => {
    r = Math.max(1, Math.min(N, r));
    c = Math.max(1, Math.min(N, c));
    if (r === rows && c === cols) return;
    rows = r;
    cols = c;
    draw();
    if (report) o.change(rows, cols);
  };
  const toCell = (e: PointerEvent): [number, number] => {
    const b = svg.getBoundingClientRect();
    const k = W / b.width;
    return [Math.ceil(((e.clientY - b.top) * k - pad) / S), Math.ceil(((e.clientX - b.left) * k - pad) / S)];
  };
  let drag = false;
  svg.addEventListener('pointerdown', (e) => {
    if (o.locked()) return;
    drag = true;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    const [r, c] = toCell(e);
    set(r, c);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || o.locked()) return;
    const [r, c] = toCell(e);
    set(r, c);
  });
  const up = () => (drag = false);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  knob.addEventListener('keydown', (e) => {
    const d: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
    if (!(e.key in d)) return;
    e.preventDefault();
    if (!o.locked()) set(rows + d[e.key][0], cols + d[e.key][1]);
  });
  draw();
  return {
    svg,
    get: () => [rows, cols] as [number, number],
    set,
  };
}

/* ------------------------------ math utils ------------------------------ */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const approach = (cur: number, target: number, dt: number, speed = 8) => cur + (target - cur) * Math.min(1, dt * speed);
export const nfmt = (v: number, dp = 2) => {
  const r = Math.round(v * 10 ** dp) / 10 ** dp;
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
};
