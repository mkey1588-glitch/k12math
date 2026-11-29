/**
 * The problem card's answer area for the "answer by doing" kinds: a pad the
 * learner works on (a widget, the math keyboard, the graph pad or a list to
 * order), a Check button, and grading through src/challenges/check.ts.
 * Expressions that do not parse, or that are equal but not in the asked-for
 * form, get a "try again" message instead of a verdict.
 *
 * In dev builds `window.__axiomInput` lets the playtest bot and the e2e tests
 * put a right or a known wrong answer on the pad before pressing Check.
 */
import { h } from '../core/dom';
import { md1 } from '../core/markup';
import { sfx } from '../core/audio';
import { grade, solution, wrongInput, rightPlaces, type DoProblem, type Input } from './check';
import { exprPad } from './expr-input';
import { graphPad } from './graphpad';
import { mountAnswerWidget } from '../widgets';
import { startWidget, specOf, type WidgetState } from '../widgets/answers';
import type { AnswerCtx, AnswerHandle } from '../widgets/kit';
import type { MisconceptionId } from '../data/misconceptions';
import type { OrderProblem, StageId, WidgetProblem } from '../data/types';

/** What every pad provides to the answer area. */
export interface Pad<I extends Input = Input> {
  el: HTMLElement;
  get(): I;
  /** Put an input on the pad as if the learner had made it (dev playtests and e2e tests). */
  set(v: I): void;
  lock(): void;
  destroy(): void;
  /** After grading, show what was right (the graph's answer, the order's right places). */
  reveal?(ok: boolean): void;
  /** Where the Check button goes (the expression pad keeps it next to the input box). */
  checkSlot?: HTMLElement;
  /** Resolves once the pad can take input (widgets load on demand). */
  ready?: Promise<void>;
  /** The pad always has something to check (an expression box); others wait for a first change. */
  alwaysReady?: boolean;
  focus?(): void;
}

export interface PadOpts {
  stage: StageId;
  big: boolean;
  color: string;
  /** Call after every change the learner makes. */
  changed(): void;
  /** Submit (Enter in the expression box). */
  submit(): void;
  /** A guided correction: what the widget should make visible, and the learner's first try. */
  guide?: { focus?: string | null; ghost?: unknown };
}

export interface DoView {
  el: HTMLElement;
  destroy(): void;
  lock(): void;
}

/** How to use each kind of pad, shown under it and read to Explorers. */
export function padHelp(p: DoProblem, big: boolean): string {
  switch (p.kind) {
    case 'widget':
      return specOf(p.task).help(p.task, big);
    case 'order':
      return big ? 'Drag the cards into order. Or use the arrow buttons.' : 'Drag the items into order, or use the ▲ ▼ buttons (or focus an item, press Space to pick it up, move it with the arrow keys and press Space again).';
    case 'graph':
      return '';
    case 'expr':
      return '';
  }
}

export function mountDo(
  p: DoProblem,
  o: {
    stage: StageId;
    color: string;
    onDone: (v: { ok: boolean; mis?: MisconceptionId; state: unknown }) => void;
    /** A guided correction: extra help in the widget. */
    guide?: { focus?: string | null; ghost?: unknown };
    /** A guided try that missed: return true to keep the pad open for another try. */
    again?: (v: { ok: boolean; mis?: MisconceptionId; state: unknown }) => boolean;
  },
): DoView {
  const big = o.stage === 1;
  const wrap = h('div', { class: `do do-${p.kind}${big ? ' do-big' : ''}`, style: { '--dom': o.color } });
  const msg = h('div', { class: 'do-msg', role: 'status', 'aria-live': 'polite' });
  const check = h('button', { type: 'button', class: 'btn btn-primary do-check' + (big ? ' btn-lg' : '') }, 'Check ✓') as HTMLButtonElement;
  let done = false;
  const opts: PadOpts = {
    stage: o.stage,
    big,
    color: o.color,
    changed: () => {
      if (done) return;
      check.disabled = false;
      msg.textContent = '';
    },
    submit: () => submit(),
    guide: o.guide,
  };
  const pad = makePad(p, opts);
  check.disabled = !pad.alwaysReady;
  wrap.appendChild(pad.el);
  wrap.appendChild(msg);
  if (pad.checkSlot) pad.checkSlot.appendChild(check);
  else wrap.appendChild(h('div', { class: 'do-row' }, check));

  function submit() {
    if (done || check.disabled) return;
    const v = grade(p, pad.get());
    if ('retry' in v) {
      msg.innerHTML = md1(v.retry);
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
      sfx.wrong();
      pad.focus?.();
      return;
    }
    const given = { ...v, state: pad.get() };
    if (!v.ok && o.again?.(given)) {
      // A guided try that missed: the pad stays as the learner left it, open for another try.
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
      sfx.wrong();
      check.disabled = true;
      pad.focus?.();
      return;
    }
    done = true;
    check.disabled = true;
    pad.lock();
    wrap.classList.add(v.ok ? 'right' : 'wrong');
    pad.reveal?.(v.ok);
    o.onDone(given);
  }
  check.onclick = submit;

  if (import.meta.env.DEV) {
    // Lets automated playtests (src/dev/playtest.ts, e2e/) answer the live problem.
    (window as any).__axiomInput = {
      kind: p.kind,
      ready: pad.ready ?? Promise.resolve(),
      /** Put the right answer (or known wrong answer `i`) on the pad; returns that answer's misconception. */
      fill(correct: boolean, i = 0): string | null {
        const v = correct ? solution(p) : wrongInput(p, i);
        if (v === null) throw new Error('no such answer for this problem');
        pad.set(v);
        return correct ? null : (p.wrong?.[i]?.mis ?? null);
      },
      submit,
    };
  }
  return {
    el: wrap,
    destroy: () => pad.destroy(),
    lock: () => {
      done = true;
      check.disabled = true;
      pad.lock();
    },
  };
}

function makePad(p: DoProblem, o: PadOpts): Pad {
  switch (p.kind) {
    case 'widget':
      return widgetPad(p, o) as Pad;
    case 'expr':
      return exprPad(p, o) as Pad;
    case 'graph':
      return graphPad(p, o) as Pad;
    case 'order':
      return orderPad(p, o) as Pad;
  }
}

/* ------------------------------ widgets ------------------------------ */

function widgetPad(p: WidgetProblem, o: PadOpts): Pad<WidgetState> {
  const el = h('div', { class: 'ans-widget', role: 'group', 'aria-label': 'Your answer' });
  let handle: AnswerHandle | null = null;
  let pending: WidgetState | null = null;
  let locked = false;
  let gone = false;
  const ready = mountAnswerWidget(el, p.task, { stage: o.stage, color: o.color, answer: { big: o.big, change: () => o.changed(), guide: o.guide as AnswerCtx['guide'] } })
    .then((hd) => {
      if (gone) return hd.destroy();
      handle = hd;
      if (pending) hd.set(pending);
      if (locked) hd.lock();
    })
    .catch((err) => {
      console.error('answer widget failed', p.task, err);
      el.appendChild(h('div', { class: 'do-msg' }, 'This interactive could not load. Try the next question.'));
    });
  return {
    el,
    ready,
    get: () => handle?.get() ?? startWidget(p.task),
    set: (v) => (handle ? handle.set(v) : (pending = v)),
    lock: () => {
      locked = true;
      handle?.lock();
    },
    destroy: () => {
      gone = true;
      handle?.destroy();
    },
  };
}

/* ------------------------------ ordering ------------------------------ */

/**
 * A list to put in order. Drag an item (by its grip on touch screens,
 * anywhere with a mouse), use its ▲ ▼ buttons, or focus it, press Space to
 * pick it up, move it with the arrow keys and press Space again. A screen
 * reader hears each move.
 */
function orderPad(p: OrderProblem, o: PadOpts): Pad<number[]> {
  const order = p.start.slice();
  const el = h('div', { class: 'ord-wrap' });
  const live = h('div', { class: 'sr-only', 'aria-live': 'assertive' });
  const list = h('ol', { class: 'ord', 'aria-label': p.ends ? `From ${p.ends[0]} (top) to ${p.ends[1]} (bottom)` : 'Top to bottom' });
  if (p.ends) el.appendChild(h('div', { class: 'ord-end' }, `▲ ${p.ends[0]}`));
  el.append(list);
  if (p.ends) el.appendChild(h('div', { class: 'ord-end' }, `▼ ${p.ends[1]}`));
  el.append(live, h('div', { class: 'aw-help' }, padHelp(p, o.big)));
  let locked = false;
  let grabbed = -1;
  const plain = (i: number) => (p.items[i].startsWith('<') ? `item ${i + 1}` : p.items[i].replace(/\$|\*\*/g, ''));
  const rows = p.items.map((item, i) => {
    const up = h('button', { type: 'button', class: 'ord-mv', 'aria-label': 'Move up' }, '▲') as HTMLButtonElement;
    const down = h('button', { type: 'button', class: 'ord-mv', 'aria-label': 'Move down' }, '▼') as HTMLButtonElement;
    const li = h(
      'li',
      { class: 'ord-item', tabindex: 0, 'data-item': i, 'aria-roledescription': 'movable item' },
      h('span', { class: 'ord-grip', 'aria-hidden': 'true' }, '⠿'),
      h('span', { class: 'ord-n', 'aria-hidden': 'true' }),
      h('div', { class: 'ord-body', html: item.startsWith('<') ? item : md1(item) }),
      h('span', { class: 'ord-btns' }, up, down),
    );
    // Keep focus on the button (or its item, at the end of the list) after the item moves.
    up.onclick = (e) => {
      e.stopPropagation();
      move(i, -1, true);
      (up.disabled ? li : up).focus();
    };
    down.onclick = (e) => {
      e.stopPropagation();
      move(i, 1, true);
      (down.disabled ? li : down).focus();
    };
    return li;
  });
  /** True while list items are being moved: a focused item that moves blurs, which must not drop it. */
  let painting = false;
  const paint = () => {
    painting = true;
    order.forEach((it, pos) => {
      const li = rows[it];
      if (list.children[pos] !== li) list.insertBefore(li, list.children[pos] ?? null);
      li.querySelector('.ord-n')!.textContent = String(pos + 1);
      li.setAttribute('aria-label', `${pos + 1} of ${order.length}: ${plain(it)}${grabbed === it ? ', picked up' : ''}`);
      li.classList.toggle('grabbed', grabbed === it);
      const [up, down] = li.querySelectorAll<HTMLButtonElement>('.ord-mv');
      up.disabled = locked || pos === 0;
      down.disabled = locked || pos === order.length - 1;
    });
    painting = false;
  };
  const move = (it: number, d: number, announce = false) => {
    if (locked) return;
    const pos = order.indexOf(it);
    const to = Math.max(0, Math.min(order.length - 1, pos + d));
    if (to === pos) return;
    order.splice(pos, 1);
    order.splice(to, 0, it);
    sfx.tick();
    paint();
    o.changed();
    if (announce) live.textContent = `${plain(it)}: now ${to + 1} of ${order.length}`;
  };
  rows.forEach((li, it) => {
    li.addEventListener('keydown', (e) => {
      if (locked) return;
      const pos = order.indexOf(it);
      if (e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement).closest('button')) return;
        e.preventDefault();
        grabbed = grabbed === it ? -1 : it;
        live.textContent = grabbed === it ? `Picked up ${plain(it)}. Arrow keys move it; Space drops it.` : `Dropped ${plain(it)} at ${pos + 1} of ${order.length}.`;
        paint();
        li.focus();
      } else if (e.key === 'Escape' && grabbed === it) {
        // Drop the item; do not let Escape also leave the quest.
        e.preventDefault();
        e.stopPropagation();
        grabbed = -1;
        paint();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const d = e.key === 'ArrowUp' ? -1 : 1;
        if (grabbed === it || e.altKey) {
          move(it, d, true);
          li.focus();
        } else rows[order[Math.max(0, Math.min(order.length - 1, pos + d))]].focus();
      }
    });
    li.addEventListener('blur', () => {
      // Leaving the item drops it; being moved in the list does not.
      if (grabbed === it && !painting) {
        grabbed = -1;
        paint();
      }
    });
    // Pointer drag: the item follows the pointer and the others make room.
    li.addEventListener('pointerdown', (e) => {
      if (locked || (e.target as HTMLElement).closest('button')) return;
      if (e.pointerType !== 'mouse' && !(e.target as HTMLElement).closest('.ord-grip')) return;
      e.preventDefault();
      const startY = e.clientY;
      const top0 = li.getBoundingClientRect().top;
      const height = li.getBoundingClientRect().height;
      let offset = 0;
      let moved = false;
      li.focus({ preventScroll: true });
      li.classList.add('dragging');
      // Listen on the window: moving the item in the list drops any pointer capture on it.
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        ev.preventDefault();
        const dy = ev.clientY - startY;
        if (Math.abs(dy) > 3) moved = true;
        const want = top0 + dy;
        // The item goes before the first other item whose middle is below the dragged item's middle.
        const others = order.filter((x) => x !== it);
        let to = others.findIndex((x) => {
          const b = rows[x].getBoundingClientRect();
          return want + height / 2 < b.top + b.height / 2;
        });
        if (to < 0) to = others.length;
        if (to !== order.indexOf(it)) {
          order.splice(order.indexOf(it), 1);
          order.splice(to, 0, it);
          sfx.tick();
          paint();
        }
        // Keep the item under the pointer: its natural place may have moved.
        const natural = li.getBoundingClientRect().top - offset;
        offset = want - natural;
        li.style.transform = `translateY(${offset}px)`;
      };
      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        removeEventListener('pointermove', onMove);
        removeEventListener('pointerup', onUp);
        removeEventListener('pointercancel', onUp);
        li.classList.remove('dragging');
        li.style.transform = '';
        if (moved) {
          o.changed();
          live.textContent = `${plain(it)}: now ${order.indexOf(it) + 1} of ${order.length}`;
        }
      };
      addEventListener('pointermove', onMove, { passive: false });
      addEventListener('pointerup', onUp);
      addEventListener('pointercancel', onUp);
    });
  });
  paint();
  return {
    el,
    get: () => order.slice(),
    set: (v) => {
      order.splice(0, order.length, ...v);
      paint();
      o.changed();
    },
    lock: () => {
      locked = true;
      grabbed = -1;
      el.classList.add('locked');
      paint();
    },
    destroy: () => {},
    reveal: () => {
      rightPlaces(p, order).forEach((ok, pos) => rows[order[pos]].classList.add(ok ? 'at-right' : 'at-wrong'));
    },
    focus: () => rows[order[0]].focus(),
  };
}
