/**
 * Widget toolkit: every interactive animation is built from these pieces.
 *  Surface  – HiDPI canvas with an animation loop and pointer handling
 *  Plot     – world-coordinate drawing (grids, axes, functions, points)
 *  ui       – sliders, buttons, segmented controls, readouts
 */
import { h } from '../core/dom';
import { md1 } from '../core/markup';
import type { StageId } from '../data/types';

export interface WidgetCtx {
  stage: StageId;
  color: string;
}
export type Widget = (host: HTMLElement, params: Record<string, any>, ctx: WidgetCtx) => (() => void) | void;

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

/** Standard widget frame: canvas area + overlay + control bar. */
export function frame(host: HTMLElement) {
  const canvasWrap = h('div', { class: 'w-canvas' });
  const overlay = h('div', { class: 'w-overlay' });
  canvasWrap.appendChild(overlay);
  const controls = h('div', { class: 'w-controls' });
  const root = h('div', { class: 'w-root' }, canvasWrap, controls);
  host.appendChild(root);
  return { root, canvasWrap, overlay, controls };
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
  private raf = 0;
  private ro: ResizeObserver;
  private last = 0;
  private alive = true;

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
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
  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.remove();
  }

  /* ---- drawing helpers (CSS pixel coordinates) ---- */
  text(s: string, x: number, y: number, o: { size?: number; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline; weight?: number; font?: string; shadow?: boolean } = {}) {
    const g = this.g;
    g.font = `${o.weight ?? 700} ${o.size ?? 14}px ${o.font ?? FONT}`;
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
  /** Is pointer (px,py) within r px of world point (x,y)? */
  near(px: number, py: number, x: number, y: number, r = 18) {
    return Math.hypot(this.X(x) - px, this.Y(y) - py) < r;
  }
}

/* ------------------------------ controls ------------------------------ */
export const ui = {
  slider(parent: HTMLElement, o: { label: string; min: number; max: number; step?: number; value: number; fmt?: (v: number) => string; onInput: (v: number) => void }) {
    const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step ?? 1, value: o.value }) as HTMLInputElement;
    const out = h('output', null, (o.fmt ?? String)(o.value));
    const el = h('label', { class: 'w-slider' }, h('span', { html: md1(o.label) }), input, out);
    input.oninput = () => {
      const v = parseFloat(input.value);
      out.textContent = (o.fmt ?? String)(v);
      o.onInput(v);
    };
    parent.appendChild(el);
    return {
      el,
      set(v: number) {
        input.value = String(v);
        out.textContent = (o.fmt ?? String)(v);
      },
      get: () => parseFloat(input.value),
    };
  },
  button(parent: HTMLElement, label: string, onClick: () => void, cls = '') {
    const b = h('button', { class: 'w-btn ' + cls, html: md1(label) }) as HTMLButtonElement;
    b.onclick = onClick;
    parent.appendChild(b);
    return b;
  },
  seg<T extends string | number>(parent: HTMLElement, options: { label: string; value: T }[], value: T, onChange: (v: T) => void) {
    const wrap = h('div', { class: 'w-seg' });
    const btns = options.map((op) => {
      const b = h('button', { class: op.value === value ? 'on' : '', html: md1(op.label) }) as HTMLButtonElement;
      b.onclick = () => {
        btns.forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        onChange(op.value);
      };
      wrap.appendChild(b);
      return b;
    });
    parent.appendChild(wrap);
    return {
      el: wrap,
      set(v: T) {
        options.forEach((op, i) => btns[i].classList.toggle('on', op.value === v));
      },
    };
  },
  readout(parent: HTMLElement) {
    const el = h('div', { class: 'w-readout' });
    parent.appendChild(el);
    let last = '';
    return {
      el,
      set(markup: string) {
        if (markup !== last) {
          last = markup;
          el.innerHTML = md1(markup);
        }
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

/* ------------------------------ math utils ------------------------------ */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const approach = (cur: number, target: number, dt: number, speed = 8) => cur + (target - cur) * Math.min(1, dt * speed);
export const nfmt = (v: number, dp = 2) => {
  const r = Math.round(v * 10 ** dp) / 10 ** dp;
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
};
