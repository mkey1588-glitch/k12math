/**
 * Renders any Problem: multiple choice, typed number, number-line placement,
 * and the "answer by doing" kinds (a widget, a typed expression, graph input,
 * putting items in order), whose answer areas live in answer-ui.ts.
 */
import { h } from '../core/dom';
import { md, md1 } from '../core/markup';
import { speakable } from '../core/words';
import { dialogOpen, focusOn, typing } from '../ui/a11y';
import { coarse } from '../widgets/kit';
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
  /** Put keyboard focus at the start of the problem: the answer box when it has one, else the question. */
  focus(): void;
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
  const qid = `prob-q-${++probUid}`;
  const el = h('div', { class: 'prob-card panel enter', role: 'group', 'aria-labelledby': qid });
  if (o.label) el.appendChild(h('div', { class: 'prob-num' }, o.label));
  if (o.onSay) el.appendChild(h('button', { type: 'button', class: 'icon-btn prob-say', title: 'Read aloud', 'aria-label': 'Read the question aloud', onclick: o.onSay }, '🔊'));
  const question = h('div', { class: 'prob-q', id: qid, html: md(p.q) });
  el.appendChild(question);
  if (p.visual) el.appendChild(h('div', { class: 'prob-visual', html: p.visual }));
  /** What gets focus first: the answer box for typed answers, the question otherwise. */
  let first: () => HTMLElement | null = () => question;

  const finish = (ok: boolean, given: Given = {}) => {
    if (done) return;
    done = true;
    o.onAnswer(ok, given);
  };

  if (p.kind === 'mc') {
    const grid = h('div', { class: 'choices' });
    const btns = p.choices.map((ch, i) => {
      // Math is read as words ("3 over 4"): the drawn math is hidden from screen readers and
      // the words stand in for it. Pictures keep their own text.
      const pic = ch.startsWith('<');
      const b = h(
        'button',
        { type: 'button', class: 'choice', 'aria-keyshortcuts': String(i + 1) },
        h('span', { class: 'k', 'aria-hidden': 'true' }, String(i + 1)),
        h('span', { html: pic ? ch : md1(ch), 'aria-hidden': pic ? undefined : 'true' }),
        pic ? null : h('span', { class: 'sr-only' }, speakable(ch)),
      ) as HTMLButtonElement;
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
      // Number keys pick a choice, except while typing or with a dialog open.
      if (typing(e) || dialogOpen() || !el.isConnected) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= btns.length) btns[n - 1].click();
    };
    addEventListener('keydown', key);
    cleanups.push(() => removeEventListener('keydown', key));
    lockers.push(() => btns.forEach((x) => ((x.disabled = true), x.classList.add('locked'))));
  } else if (p.kind === 'num') {
    const input = h('input', { class: 'answer-box', inputmode: 'decimal', autocomplete: 'off', placeholder: '?', 'aria-label': 'Your answer', 'aria-describedby': qid }) as HTMLInputElement;
    first = () => input;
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
    const row = h('div', { class: 'answer-row' }, input, p.unit ? h('span', { class: 'unit', html: md1(p.unit) }) : null, h('button', { type: 'button', class: 'btn btn-primary', onclick: submit, 'aria-label': 'Check' }, 'Check ✓'));
    el.appendChild(row);
    // Calculator layout; the Check button sits in the answer row just above.
    const keys = ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '.', '−', '0', ' ', 'C'];
    const pad = h('div', { class: 'numpad', role: 'group', 'aria-label': 'Number pad' });
    for (const k of keys) {
      const b = h('button', { type: 'button', 'aria-label': k === ' ' ? 'space' : k === '⌫' ? 'delete' : k === 'C' ? 'clear' : k === '−' ? 'negative' : k === '/' ? 'fraction bar' : k === '.' ? 'point' : k }, k === ' ' ? '␣' : k);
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
    else el.appendChild(h('div', { class: 'hint-text', id: `${qid}-how` }, 'Type a number, fraction like 3/4, or decimal. Press Enter to check.'));
    if (el.querySelector(`#${qid}-how`)) input.setAttribute('aria-describedby', `${qid} ${qid}-how`);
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
    // The expression box takes focus itself (with a physical keyboard); it is described by the question too.
    const box = view.el.querySelector<HTMLInputElement>('.expr-box');
    if (box) {
      box.setAttribute('aria-describedby', `${qid} ${box.getAttribute('aria-describedby') ?? ''}`.trim());
      if (!coarse()) first = () => box;
    }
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
    focus() {
      // After the card's entrance (focus during it can scroll the page on phones).
      setTimeout(() => !done && el.isConnected && focusOn(first()), 60);
    },
  };
}
let probUid = 0;

/**
 * A number line to place a marker on: tap or drag (it snaps), or with the
 * line focused, arrow keys move the marker (Shift: whole steps) and Enter
 * locks it in. Fingers also get ◀ ▶ buttons. A screen reader hears where
 * the marker is.
 */
function placeLine(p: PlaceProblem, color: string, onDone: (ok: boolean) => void, cleanups: (() => void)[], lockers: (() => void)[]): HTMLElement {
  const wrap = h('div', { class: 'place-wrap' });
  const cv = h('canvas', { tabindex: 0, role: 'slider', 'aria-label': `Number line from ${valueText(p, p.min)} to ${valueText(p, p.max)}: arrow keys move the marker, Enter locks it in`, 'aria-valuemin': p.min, 'aria-valuemax': p.max }) as HTMLCanvasElement;
  const btn = h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, '📍 Lock it in') as HTMLButtonElement;
  const touch = coarse();
  const nudge = touch
    ? h(
        'div',
        { class: 'nudge' },
        h('button', { type: 'button', class: 'w-btn', 'aria-label': 'Move the marker left', onclick: () => step(-1, false) }, '◀'),
        h('button', { type: 'button', class: 'w-btn', 'aria-label': 'Move the marker right', onclick: () => step(1, false) }, '▶'),
      )
    : null;
  wrap.append(cv, h('div', { class: 'row wrap', style: { justifyContent: 'center', marginTop: '8px' } }, h('span', { class: 'faint' }, touch ? 'Tap the line to place your marker; ◀ ▶ fine-tune it.' : 'Click the line to place your marker, or use the arrow keys.'), nudge, btn));
  let mark: number | null = null;
  let locked = false;
  let raf = 0;
  /** The marker's snapping step (a quarter step, or the fraction's denominator). */
  const snap = p.step / (p.denom ? 1 : 4);
  const sync = () => {
    cv.setAttribute('aria-valuenow', String(mark ?? p.min));
    cv.setAttribute('aria-valuetext', mark === null ? 'No marker yet' : `Marker at ${valueText(p, mark)}`);
  };
  sync();
  /** Move the marker by a snapping step (`big`: a whole step); the first move puts it in the middle. */
  const step = (d: number, big: boolean) => {
    if (locked) return;
    const from = mark ?? Math.round((p.min + p.max) / 2 / snap) * snap;
    const to = mark === null ? from : from + d * (big ? p.step : snap);
    mark = Math.max(p.min, Math.min(p.max, Math.round(to / snap) * snap));
    btn.disabled = false;
    sfx.tick();
    sync();
  };
  cv.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (d) {
      e.preventDefault();
      step(d, e.shiftKey);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      step(e.key === 'PageUp' ? 1 : -1, true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      if (locked) return;
      mark = e.key === 'Home' ? p.min : p.max;
      btn.disabled = false;
      sync();
    } else if (e.key === 'Enter' && mark !== null) {
      e.preventDefault();
      btn.click();
    }
  });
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
      const k = touch ? 1.4 : 1;
      g.fillStyle = color;
      g.shadowColor = color;
      g.shadowBlur = 16;
      g.beginPath();
      g.moveTo(x, y - 6);
      g.lineTo(x - 11 * k, y - 6 - 24 * k);
      g.lineTo(x + 11 * k, y - 6 - 24 * k);
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
    }
    if (document.activeElement === cv) {
      g.strokeStyle = 'rgba(94,234,212,.9)';
      g.lineWidth = 3;
      g.strokeRect(2, 2, w - 4, H - 4);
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
    mark = Math.round(v / snap) * snap;
    btn.disabled = false;
    sync();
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
    nudge?.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
    onDone(Math.abs(mark - p.answer) <= p.tol + 1e-9);
  };
  lockers.push(() => {
    locked = true;
    btn.disabled = true;
    nudge?.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
  });
  return wrap;
}

/** A number on the line as a learner reads it: a fraction when the line counts in fractions. */
function valueText(p: PlaceProblem, v: number): string {
  if (p.denom) return new Frac(Math.round(v * p.denom), p.denom).str();
  return fmt(v, 3);
}
