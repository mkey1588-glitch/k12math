/**
 * Renders any Problem: multiple choice, typed number, number-line placement,
 * and the "answer by doing" kinds (a widget, a typed expression, graph input,
 * putting items in order), whose answer areas live in answer-ui.ts.
 */
import { h } from '../core/dom';
import { md, md1 } from '../core/markup';
import { fmt, parseAnswer, Frac } from '../core/frac';
import { sfx } from '../core/audio';
import { isDo } from './check';
import { tolFor } from './answer-text';
import { mountDo, padHelp, type DoView } from './answer-ui';
import type { Problem, StageId, NumProblem, PlaceProblem } from '../data/types';
import type { MisconceptionId } from '../data/misconceptions';

export interface ProblemView {
  el: HTMLElement;
  destroy(): void;
  /** Stop taking answers (a clock ran out, or "I don't know yet"). */
  lock(): void;
}

/** What the learner answered: the choice picked, or the misconception behind a known wrong answer. */
export interface Given {
  choice?: number;
  mis?: MisconceptionId;
}

/** A key that tells two generated problems apart (quests never repeat one). */
export function problemKey(p: Problem): string {
  switch (p.kind) {
    case 'mc':
      return p.q + '|' + p.choices.join(',');
    case 'num':
    case 'place':
    case 'expr':
      return p.q + '|' + p.answer;
    case 'widget':
    case 'graph':
      return p.q + '|' + JSON.stringify(p.task);
    case 'order':
      return p.q + '|' + p.items.join('|');
  }
}

/** What is read aloud for a problem: the question, plus how to answer a hands-on one. */
export function spokenPrompt(p: Problem, stage: StageId): string {
  return isDo(p) ? [p.q, padHelp(p, stage === 1)].filter(Boolean).join(' ') : p.q;
}

export { tolFor, answerHtml, answerText } from './answer-text';

export function renderProblem(
  p: Problem,
  /** `given` says what was answered: the choice picked, or a known wrong answer's misconception. */
  o: { onAnswer: (ok: boolean, given: Given) => void; stage: StageId; label?: string; color: string; onSay?: () => void },
): ProblemView {
  let done = false;
  const cleanups: (() => void)[] = [];
  const lockers: (() => void)[] = [];
  if (import.meta.env.DEV) {
    // Lets automated playtests (src/dev/playtest.ts, e2e/) read and answer the live problem.
    const w = window as any;
    w.__axiomProblem = p;
    w.__axiomProblemSeq = (w.__axiomProblemSeq ?? 0) + 1;
  }
  const el = h('div', { class: 'prob-card panel enter' });
  if (o.label) el.appendChild(h('div', { class: 'prob-num' }, o.label));
  if (o.onSay) el.appendChild(h('button', { class: 'icon-btn prob-say', title: 'Read aloud', onclick: o.onSay }, '🔊'));
  el.appendChild(h('div', { class: 'prob-q', html: md(p.q) }));
  if (p.visual) el.appendChild(h('div', { class: 'prob-visual', html: p.visual }));

  const finish = (ok: boolean, given: Given = {}) => {
    if (done) return;
    done = true;
    o.onAnswer(ok, given);
  };

  if (p.kind === 'mc') {
    const grid = h('div', { class: 'choices' });
    const btns = p.choices.map((ch, i) => {
      const b = h('button', { class: 'choice' }, h('span', { class: 'k' }, String(i + 1)), h('span', { html: ch.startsWith('<') ? ch : md1(ch) })) as HTMLButtonElement;
      b.onclick = () => {
        if (done) return;
        const ok = i === p.answer;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) btns[p.answer].classList.add('right');
        btns.forEach((x) => x.classList.add('locked'));
        finish(ok, { choice: i });
      };
      b.onmouseenter = () => sfx.hover();
      grid.appendChild(b);
      return b;
    });
    if (p.choices.length === 3) grid.style.gridTemplateColumns = 'repeat(3, minmax(140px, 1fr))';
    el.appendChild(grid);
    const key = (e: KeyboardEvent) => {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= btns.length) btns[n - 1].click();
    };
    addEventListener('keydown', key);
    cleanups.push(() => removeEventListener('keydown', key));
    lockers.push(() => btns.forEach((x) => ((x.disabled = true), x.classList.add('locked'))));
  } else if (p.kind === 'num') {
    const input = h('input', { class: 'answer-box', inputmode: 'decimal', autocomplete: 'off', placeholder: '?', 'aria-label': 'Your answer' }) as HTMLInputElement;
    const submit = () => {
      if (done) return;
      const v = parseAnswer(input.value);
      if (v === null) {
        input.classList.remove('wrong');
        void input.offsetWidth;
        input.classList.add('wrong');
        return;
      }
      const ok = Math.abs(v - p.answer) <= tolFor(p);
      input.classList.add(ok ? 'right' : 'wrong');
      input.disabled = true;
      finish(ok);
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    const row = h('div', { class: 'answer-row' }, input, p.unit ? h('span', { class: 'unit', html: md1(p.unit) }) : null, h('button', { class: 'btn btn-primary', onclick: submit }, 'Check ✓'));
    el.appendChild(row);
    // Calculator layout; the Check button sits in the answer row just above.
    const keys = ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '.', '−', '0', ' ', 'C'];
    const pad = h('div', { class: 'numpad' });
    for (const k of keys) {
      const b = h('button', { 'aria-label': k === ' ' ? 'space' : k === '⌫' ? 'delete' : k === 'C' ? 'clear' : k === '−' ? 'negative' : k }, k === ' ' ? '␣' : k);
      b.onclick = () => {
        if (done) return;
        sfx.tick();
        if (k === '⌫') input.value = input.value.slice(0, -1);
        else if (k === 'C') input.value = '';
        else if (k === '−') input.value = input.value.startsWith('-') ? input.value.slice(1) : '-' + input.value;
        else input.value += k;
      };
      pad.appendChild(b);
    }
    if (o.stage <= 2 || matchMedia('(pointer: coarse)').matches) el.appendChild(pad);
    else el.appendChild(h('div', { class: 'hint-text' }, 'Type a number, fraction like 3/4, or decimal. Press Enter to check.'));
    setTimeout(() => input.focus(), 60);
    lockers.push(() => {
      input.disabled = true;
      pad.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
      row.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
    });
  } else if (p.kind === 'place') {
    el.appendChild(placeLine(p, o.color, (ok) => finish(ok), cleanups, lockers));
  } else {
    const view: DoView = mountDo(p, { stage: o.stage, color: o.color, onDone: (v) => finish(v.ok, { mis: v.mis }) });
    el.appendChild(view.el);
    cleanups.push(view.destroy);
    lockers.push(view.lock);
  }
  return {
    el,
    destroy() {
      cleanups.forEach((f) => f());
    },
    lock() {
      done = true;
      lockers.forEach((f) => f());
    },
  };
}

function placeLine(p: PlaceProblem, color: string, onDone: (ok: boolean) => void, cleanups: (() => void)[], lockers: (() => void)[]): HTMLElement {
  const wrap = h('div', { class: 'place-wrap' });
  const cv = h('canvas') as HTMLCanvasElement;
  const btn = h('button', { class: 'btn btn-primary', disabled: true }, '📍 Lock it in') as HTMLButtonElement;
  wrap.append(cv, h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px' } }, h('span', { class: 'faint' }, 'Tap the line to place your marker.'), btn));
  let mark: number | null = null;
  let locked = false;
  let raf = 0;
  const pad = 40;
  const toX = (v: number, w: number) => pad + ((v - p.min) / (p.max - p.min)) * (w - pad * 2);
  const toV = (x: number, w: number) => p.min + ((x - pad) / (w - pad * 2)) * (p.max - p.min);
  const draw = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * dpr)) {
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
    }
    const g = cv.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = r.width;
    const H = r.height;
    g.clearRect(0, 0, w, H);
    const y = H * 0.55;
    g.strokeStyle = 'rgba(220,228,255,.8)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pad - 16, y);
    g.lineTo(w - pad + 16, y);
    g.stroke();
    const n = Math.round((p.max - p.min) / p.step);
    const every = p.labelEvery ?? (n > 20 ? Math.ceil(n / 10) : 1);
    for (let i = 0; i <= n; i++) {
      const v = p.min + i * p.step;
      const x = toX(v, w);
      const major = i % every === 0;
      g.strokeStyle = major ? 'rgba(220,228,255,.85)' : 'rgba(220,228,255,.35)';
      g.lineWidth = major ? 2 : 1.5;
      g.beginPath();
      g.moveTo(x, y - (major ? 12 : 7));
      g.lineTo(x, y + (major ? 12 : 7));
      g.stroke();
      if (major) {
        g.fillStyle = '#c7d0f5';
        g.font = '700 14px "Fredoka Variable", sans-serif';
        g.textAlign = 'center';
        let lab = fmt(v, 3);
        if (p.denom) {
          const f = new Frac(Math.round(v * p.denom), p.denom);
          lab = f.str();
        }
        g.fillText(lab, x, y + 32);
      }
    }
    if (mark !== null) {
      const x = toX(mark, w);
      g.fillStyle = color;
      g.shadowColor = color;
      g.shadowBlur = 16;
      g.beginPath();
      g.moveTo(x, y - 6);
      g.lineTo(x - 11, y - 30);
      g.lineTo(x + 11, y - 30);
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
    }
    if (locked) {
      const x = toX(p.answer, w);
      g.fillStyle = '#34d399';
      g.beginPath();
      g.arc(x, y, 8, 0, Math.PI * 2);
      g.fill();
      g.font = '800 13px Nunito, sans-serif';
      g.fillText('✓', x, y - 40);
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  cleanups.push(() => cancelAnimationFrame(raf));
  const setFrom = (e: PointerEvent) => {
    if (locked) return;
    const r = cv.getBoundingClientRect();
    let v = toV(e.clientX - r.left, r.width);
    v = Math.max(p.min, Math.min(p.max, v));
    const snap = p.step / (p.denom ? 1 : 4);
    mark = Math.round(v / snap) * snap;
    btn.disabled = false;
  };
  cv.addEventListener('pointerdown', (e) => {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already-released pointer */
    }
    setFrom(e);
    sfx.tick();
  });
  cv.addEventListener('pointermove', (e) => e.buttons && setFrom(e));
  btn.onclick = () => {
    if (mark === null || locked) return;
    locked = true;
    btn.disabled = true;
    onDone(Math.abs(mark - p.answer) <= p.tol + 1e-9);
  };
  lockers.push(() => {
    locked = true;
    btn.disabled = true;
  });
  return wrap;
}
