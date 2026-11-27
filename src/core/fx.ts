/** Screen-space juice: confetti, sparks, floating text, shake. */
import { save } from './state';
import { lowPower } from './display';

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  spin: number;
  rot: number;
  shape: 0 | 1 | 2;
  g: number;
}
const parts: P[] = [];
let running = false;

export function initFx(host: HTMLElement) {
  canvas = document.createElement('canvas');
  canvas.id = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  ctx = canvas.getContext('2d')!;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  addEventListener('resize', resize);
  resize();
}

const motion = () => save().settings.motion && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function loop() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life++;
    p.vy += p.g;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.spin;
    const a = 1 - p.life / p.max;
    if (a <= 0) {
      parts.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 0) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else if (p.shape === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
    }
    ctx.restore();
  }
  if (parts.length) requestAnimationFrame(loop);
  else running = false;
}
function kick() {
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
}

const PALETTE = ['#fcd34d', '#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fb923c', '#ffffff'];

/** Low-power graphics throw a third of the pieces. */
const pieces = (n: number) => (lowPower() ? Math.ceil(n / 3) : n);

export function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 120) {
  if (!ctx || !motion()) return;
  n = pieces(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 4 + Math.random() * 9;
    parts.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 5,
      life: 0,
      max: 80 + Math.random() * 60,
      size: 6 + Math.random() * 8,
      color: PALETTE[i % PALETTE.length],
      spin: (Math.random() - 0.5) * 0.4,
      rot: Math.random() * 6,
      shape: Math.random() < 0.6 ? 0 : 1,
      g: 0.22,
    });
  }
  kick();
}

export function sparks(x: number, y: number, color = '#fcd34d', n = 26) {
  if (!ctx || !motion()) return;
  n = pieces(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 1.5 + Math.random() * 5;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 30 + Math.random() * 30, size: 6 + Math.random() * 10, color, spin: 0, rot: 0, shape: 2, g: 0.02 });
  }
  kick();
}

export function sparksAt(el: Element, color?: string, n?: number) {
  const r = el.getBoundingClientRect();
  sparks(r.left + r.width / 2, r.top + r.height / 2, color, n);
}

export function floatText(text: string, x: number, y: number, color = '#fcd34d') {
  const d = document.createElement('div');
  d.className = 'float-text';
  d.textContent = text;
  d.style.left = x + 'px';
  d.style.top = y + 'px';
  d.style.color = color;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1300);
}

export function shake(el: HTMLElement = document.body, cls = 'shake') {
  if (!motion()) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}
