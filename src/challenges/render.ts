/**
 * Renders any Problem: multiple choice, typed number, number-line placement,
 * and the "answer by doing" kinds (a widget, a typed expression, graph input,
 * putting items in order), whose answer areas live in answer-ui.ts.
 */
import { h } from '../core/dom';
import { md, md1 } from '../core/markup';
import { fractionName, numberWord, speakable } from '../core/words';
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
  /** Show the right answer where it was asked (the number line's ✓); a wrong try stays as it was. */
  reveal(): void;
  /** Change a guided problem's extra help (light up the target after two tries). */
  guide(g: Partial<Guide>): void;
  /** Put keyboard focus at the start of the problem: the answer box when it has one, else the question. */
  focus(): void;
}

/** What the learner answered: the choice picked, the misconception behind a known wrong answer, the value or state they left. */
export interface Given {
  choice?: number;
  mis?: MisconceptionId;
  /** Where the marker was locked in on a number line. */
  value?: number;
  /** The answer widget's state when it was checked (the clock's minutes). */
  state?: unknown;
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
  o: {
    onAnswer: (ok: boolean, given: Given) => void;
    stage: StageId;
    label?: string;
    color: string;
    onSay?: () => void;
    /** A guided correction: extra help on the number line or widget. */
    guide?: Guide;
    /** A guided try that missed: return 'again' to keep the problem open (onAnswer is not called). */
    onTry?: (ok: boolean, given: Given) => 'again' | 'done';
  },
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
  // A number-line question is named in words, its fractions read the way the line's slider reads
  // them ("Place one over three on the number line"): the drawn math stays on screen but is hidden
  // from assistive technology, and the words stand in for it (as on multiple-choice buttons).
  const question =
    p.kind === 'place'
      ? h('div', { class: 'prob-q', id: qid }, h('div', { 'aria-hidden': 'true', html: md(p.q) }), h('span', { class: 'sr-only' }, speakable(p.q, { numberWords: true })))
      : h('div', { class: 'prob-q', id: qid, html: md(p.q) });
  el.appendChild(question);
  if (p.visual) el.appendChild(h('div', { class: 'prob-visual', html: p.visual }));
  /** What gets focus first: the answer box for typed answers, the question otherwise. */
  let first: () => HTMLElement | null = () => question;
  let reveal = () => {};
  let setGuide: (g: Partial<Guide>) => void = () => {};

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
    // Three choices sit in one row where there is room; the layout itself lives in the stylesheet,
    // so narrow screens can stack them (an inline grid would override that).
    grid.classList.toggle('three', p.choices.length === 3);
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
    const line = placeLine(p, {
      color: o.color,
      cleanups,
      lockers,
      guide: o.guide,
      submit: (ok, v) => {
        if (!ok && o.onTry?.(ok, { value: v }) === 'again') return false;
        finish(ok, { value: v });
        return true;
      },
    });
    el.appendChild(line.el);
    reveal = line.reveal;
    setGuide = line.guide;
  } else {
    const view: DoView = mountDo(p, {
      stage: o.stage,
      color: o.color,
      guide: o.guide,
      again: o.onTry ? (v) => o.onTry!(false, { mis: v.mis, state: v.state }) === 'again' : undefined,
      onDone: (v) => finish(v.ok, { mis: v.mis, state: v.state }),
    });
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
    reveal: () => reveal(),
    guide: (g) => setGuide(g),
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

/** Extra help on the line for a guided correction (see challenges/correction.ts). */
export interface Guide {
  /** The misconception to make visible: the jumps from 0, one whole, where to start. */
  focus?: MisconceptionId | null;
  /** The learner's first try (a value on the line, or a widget state), kept in view. */
  ghost?: unknown;
  /** Light up the right mark (after two guided tries that missed). */
  showTarget?: boolean;
}

interface LineOpts {
  color: string;
  /** The marker was locked in at `v`. Return false to keep the line open for another try. */
  submit(ok: boolean, v: number): boolean;
  cleanups: (() => void)[];
  lockers: (() => void)[];
  guide?: Guide;
}

/**
 * A number line to place a marker on: tap or drag (it snaps), or with the
 * line focused, arrow keys move the marker one jump (Shift: whole steps),
 * Home and End go to the ends and Enter locks it in. With no marker yet the
 * marker starts from the left end, so the first → lands one jump from 0 and
 * counting presses counts jumps. Fingers also get ◀ ▶ buttons. A screen
 * reader hears where the marker is, fractions as "three over four". The
 * right answer is drawn only when `reveal()` is called (a right answer
 * reveals itself), so a wrong try stays as the learner left it.
 */
function placeLine(p: PlaceProblem, o: LineOpts): { el: HTMLElement; reveal(): void; guide(g: Partial<Guide>): void } {
  const wrap = h('div', { class: 'place-wrap' + (o.guide ? ' guided' : '') });
  const helpId = `place-help-${++probUid}`;
  const jump = p.denom ? fractionName(1, p.denom) : valueWords(p, p.step);
  const cv = h('canvas', {
    tabindex: 0,
    role: 'slider',
    'aria-label': `Number line from ${endWords(p.min)} to ${endWords(p.max)}, in jumps of ${jump}`,
    'aria-describedby': helpId,
    'aria-valuemin': p.min,
    'aria-valuemax': p.max,
  }) as HTMLCanvasElement;
  const btn = h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, '📍 Lock it in') as HTMLButtonElement;
  const touch = coarse();
  const nudge = touch
    ? h(
        'div',
        { class: 'nudge' },
        h('button', { type: 'button', class: 'w-btn', 'aria-label': `Move the marker left one jump`, onclick: () => step(-1, false) }, '◀'),
        h('button', { type: 'button', class: 'w-btn', 'aria-label': `Move the marker right one jump`, onclick: () => step(1, false) }, '▶'),
      )
    : null;
  const end = valueText(p, p.max);
  const help = touch
    ? `Tap the line to place your marker; ◀ ▶ move it one jump. Then press Lock it in.`
    : `Click the line, or use the keys: → moves one jump (the first press lands one jump from 0), ← moves back, Home goes to 0 and End to ${end}. Enter or Lock it in checks your answer.`;
  wrap.append(cv, h('div', { class: 'row wrap place-row', style: { justifyContent: 'center', marginTop: '8px' } }, h('span', { class: 'faint place-help', id: helpId }, help), nudge, btn));
  let mark: number | null = null;
  let locked = false;
  let revealed = false;
  let raf = 0;
  const guide: Guide | undefined = o.guide ? { ...o.guide } : undefined;
  /** The marker's snapping step (a quarter step, or the fraction's denominator). */
  const snap = p.step / (p.denom ? 1 : 4);
  const sync = () => {
    cv.setAttribute('aria-valuenow', String(mark ?? p.min));
    cv.setAttribute('aria-valuetext', mark === null ? `No marker yet. The right arrow puts it one jump from ${endWords(p.min)}.` : `Marker at ${valueWords(p, mark)}${guide && p.denom ? `: ${jumpsFrom(p, mark)}` : ''}`);
  };
  sync();
  /** Move the marker by a snapping step (`big`: a whole step); with no marker yet it starts from the left end. */
  const step = (d: number, big: boolean) => {
    if (locked) return;
    const from = mark ?? p.min;
    mark = Math.max(p.min, Math.min(p.max, Math.round((from + d * (big ? p.step : snap)) / snap) * snap));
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
      sfx.tick();
      sync();
    } else if (e.key === 'Enter' && mark !== null) {
      e.preventDefault();
      // A held or repeated Enter checks once.
      if (!e.repeat) btn.click();
    }
  });
  const pad = 40;
  const toX = (v: number, w: number) => pad + ((v - p.min) / (p.max - p.min)) * (w - pad * 2);
  const toV = (x: number, w: number) => p.min + ((x - pad) / (w - pad * 2)) * (p.max - p.min);
  const arrow = (g: CanvasRenderingContext2D, x: number, y: number, k: number, fill: string | null, stroke?: string) => {
    g.beginPath();
    g.moveTo(x, y - 6);
    g.lineTo(x - 11 * k, y - 6 - 24 * k);
    g.lineTo(x + 11 * k, y - 6 - 24 * k);
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 2;
      g.stroke();
    }
  };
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
    if (guide && p.denom && p.min <= 0 && p.max >= 1) {
      // One whole: the space from 0 to 1, shaded and named.
      const x0 = toX(0, w);
      const x1 = toX(1, w);
      g.fillStyle = guide.focus === 'line-whole-is-line' ? 'rgba(252,211,77,.22)' : 'rgba(167,139,250,.14)';
      g.fillRect(x0, y - 18, x1 - x0, 36);
      g.fillStyle = '#e9e3ff';
      g.font = '800 12px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText('1 whole', (x0 + x1) / 2, y + 52);
    }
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
    if (guide?.focus === 'line-from-end') {
      g.fillStyle = '#fcd34d';
      g.font = '800 12px Nunito, sans-serif';
      g.textAlign = 'left';
      g.fillText('start at 0 →', toX(p.min, w) - 6, y - 30);
    }
    if (guide?.showTarget) {
      const x = toX(p.answer, w);
      g.strokeStyle = 'rgba(252,211,77,.95)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 13 + 3 * Math.sin(performance.now() / 220), 0, Math.PI * 2);
      g.stroke();
    }
    if (guide && typeof guide.ghost === 'number') {
      // The first try, kept in view: a hollow marker under the line.
      const x = toX(guide.ghost, w);
      g.save();
      g.translate(0, 2 * y + 12);
      g.scale(1, -1);
      arrow(g, x, y, 0.8, null, 'rgba(200,210,255,.7)');
      g.restore();
      g.fillStyle = 'rgba(200,210,255,.85)';
      g.font = '700 11px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText('first try', x, y + 66);
    }
    if (guide && p.denom && mark !== null && mark > p.min) {
      // The jumps from 0 to the marker, numbered: count jumps, not marks.
      const k = Math.round((mark - p.min) / p.step);
      g.strokeStyle = 'rgba(94,234,212,.9)';
      g.lineWidth = 2;
      g.fillStyle = '#99f6e4';
      g.font = '800 11px Nunito, sans-serif';
      g.textAlign = 'center';
      for (let i = 1; i <= k; i++) {
        const xa = toX(p.min + (i - 1) * p.step, w);
        const xb = toX(p.min + i * p.step, w);
        const rx = (xb - xa) / 2;
        g.beginPath();
        g.ellipse((xa + xb) / 2, y - 4, rx, Math.min(16, rx), 0, Math.PI, 2 * Math.PI);
        g.stroke();
        if (k <= 24) g.fillText(String(i), (xa + xb) / 2, y - Math.min(16, rx) - 9);
      }
    }
    if (mark !== null) {
      const x = toX(mark, w);
      const k = touch ? 1.4 : 1;
      g.shadowColor = o.color;
      g.shadowBlur = 16;
      arrow(g, x, guide ? y - 12 : y, k, o.color);
      g.shadowBlur = 0;
    }
    if (document.activeElement === cv) {
      g.strokeStyle = 'rgba(94,234,212,.9)';
      g.lineWidth = 3;
      g.strokeRect(2, 2, w - 4, H - 4);
    }
    if (revealed) {
      const x = toX(p.answer, w);
      g.fillStyle = '#34d399';
      g.beginPath();
      g.arc(x, y, 8, 0, Math.PI * 2);
      g.fill();
      g.font = '800 13px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText('✓', x, y - 40);
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  o.cleanups.push(() => cancelAnimationFrame(raf));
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
  const setLocked = (on: boolean) => {
    locked = on;
    btn.disabled = on;
    nudge?.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = on));
  };
  btn.onclick = () => {
    if (mark === null || locked) return;
    const ok = Math.abs(mark - p.answer) <= p.tol + 1e-9;
    setLocked(true);
    if (!o.submit(ok, mark)) {
      // A guided try that missed: the marker stays where it is, ready to move again.
      setLocked(false);
      return;
    }
    if (ok) revealed = true;
  };
  o.lockers.push(() => setLocked(true));
  return {
    el: wrap,
    reveal: () => (revealed = true),
    guide: (gx) => guide && Object.assign(guide, gx),
  };
}

/** A number on the line as a learner reads it: a fraction when the line counts in fractions. */
function valueText(p: PlaceProblem, v: number): string {
  if (p.denom) return new Frac(Math.round(v * p.denom), p.denom).str();
  return fmt(v, 3);
}

/** The same, for a screen reader: "three over four", "one, which is four over four". */
function valueWords(p: PlaceProblem, v: number): string {
  if (p.denom) return fractionName(Math.round(v * p.denom), p.denom);
  return speakable(fmt(v, 3));
}

/** An end of the line: a whole number in words ("zero", "two"). */
function endWords(v: number): string {
  return Number.isInteger(v) ? numberWord(v) : speakable(fmt(v, 3));
}

/** "three jumps of one over four from zero", for the guided line's readout. */
function jumpsFrom(p: PlaceProblem, v: number): string {
  const k = Math.round((v - p.min) / p.step);
  return `${numberWord(k)} jump${k === 1 ? '' : 's'} of ${fractionName(1, p.denom!)} from ${valueWords(p, p.min)}`;
}
