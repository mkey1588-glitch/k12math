/**
 * Expression entry: a text box, an on-screen math keyboard and a live
 * preview that shows how the entry was read ("Reads as 2x + 3"), so that
 * learners can see what 1/2x means before they check. On touch screens the
 * system keyboard stays hidden and the math keyboard does the typing; with a
 * physical keyboard learners just type. Graded by equivalence (check.ts).
 */
import { h } from '../core/dom';
import { md1, tex } from '../core/markup';
import { sfx } from '../core/audio';
import { tryParse, toTex } from '../core/algebra';
import { normalizeEntry } from './check';
import type { Pad, PadOpts } from './answer-ui';
import type { ExprProblem } from '../data/types';

interface Key {
  label: string;
  aria: string;
  /** Text to insert, or an editing action. */
  ins?: string;
  act?: 'back' | 'left' | 'right' | 'clear';
  cls?: string;
}

const FN_KEYS: Record<string, Key> = {
  sqrt: { label: '√', aria: 'square root', ins: '√(' },
  pi: { label: 'π', aria: 'pi', ins: 'π' },
  e: { label: 'e', aria: 'e', ins: 'e' },
  sin: { label: 'sin', aria: 'sine', ins: 'sin(' },
  cos: { label: 'cos', aria: 'cosine', ins: 'cos(' },
  tan: { label: 'tan', aria: 'tangent', ins: 'tan(' },
  ln: { label: 'ln', aria: 'ln, natural log', ins: 'ln(' },
  log: { label: 'log', aria: 'log', ins: 'log(' },
  abs: { label: '|x|', aria: 'absolute value bar', ins: '|' },
};

/** The keys a problem needs: its letters, and functions its answer uses. */
export function keysFor(p: ExprProblem): { digits: Key[]; extra: Key[] } {
  const digits: Key[] = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '^', '+'].map((k) => ({
    label: k,
    aria: { '÷': 'divide', '×': 'times', '−': 'minus', '+': 'plus', '^': 'to the power', '.': 'point' }[k] ?? k,
    ins: k,
    cls: /\d|\./.test(k) ? '' : 'op',
  }));
  const fns = new Set(p.keys ?? []);
  for (const f of ['sqrt', 'sin', 'cos', 'tan', 'ln', 'log'] as const) if (new RegExp(f === 'sqrt' ? 'sqrt|√' : `${f}\\b|${f}\\(`).test(p.answer)) fns.add(f);
  if (/pi|π/.test(p.answer)) fns.add('pi');
  if (/\be\b|e\^/.test(p.answer)) fns.add('e');
  const extra: Key[] = [
    { label: '(', aria: 'open bracket', ins: '(' },
    { label: ')', aria: 'close bracket', ins: ')' },
    { label: '⌫', aria: 'delete', act: 'back', cls: 'op' },
    ...p.vars.map((v) => ({ label: v, aria: v, ins: v, cls: 'var' })),
    ...(p.plusC ? [{ label: 'C', aria: 'constant C', ins: 'C', cls: 'var' }] : []),
    // Named by what it shows ("x²", read "x squared"), like the other keys.
    { label: `${p.vars[0] ?? 'x'}²`, aria: '', ins: '^2' },
    ...[...fns].map((f) => FN_KEYS[f]).filter(Boolean),
    { label: '←', aria: 'move left', act: 'left', cls: 'op' },
    { label: '→', aria: 'move right', act: 'right', cls: 'op' },
    { label: 'C', aria: 'clear', act: 'clear', cls: 'op clr' },
  ];
  return { digits, extra };
}

export function exprPad(p: ExprProblem, o: PadOpts): Pad<string> {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const input = h('input', {
    class: 'answer-box expr-box',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    inputmode: coarse ? 'none' : 'text',
    placeholder: 'Type here',
    'aria-label': 'Your answer',
    'aria-describedby': 'expr-preview',
  }) as HTMLInputElement;
  const slot = h('span', { class: 'expr-slot' });
  const row = h('div', { class: 'answer-row expr-row' }, p.prefix ? h('span', { class: 'expr-pre', html: md1(p.prefix) }) : null, input, slot);
  const preview = h('div', { class: 'expr-preview', id: 'expr-preview', 'aria-live': 'polite' });
  const { digits, extra } = keysFor(p);
  const mk = (k: Key) => {
    const b = h('button', { type: 'button', class: 'mk-key ' + (k.cls ?? ''), 'aria-label': k.aria || undefined, tabindex: -1 }, k.label) as HTMLButtonElement;
    // Keep the caret in the box: do not take focus on press.
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    b.onclick = () => press(k);
    return b;
  };
  const kb = h('div', { class: 'mathkb', role: 'group', 'aria-label': 'Math keyboard' }, h('div', { class: 'mk-digits' }, ...digits.map(mk)), h('div', { class: 'mk-extra' }, ...extra.map(mk)));
  const el = h('div', { class: 'expr' }, row, preview, kb);
  let locked = false;

  const render = () => {
    const raw = input.value;
    if (!raw.trim()) {
      preview.innerHTML = '<span class="faint">Your answer will show here as math.</span>';
      return;
    }
    const r = tryParse(normalizeEntry(p, raw));
    preview.innerHTML = 'node' in r ? `<span class="faint">Reads as</span> ${tex(`${p.prefix ? p.prefix.replace(/\$/g, '') + ' ' : ''}${toTex(r.node)}`)}` : `<span class="expr-err">${md1(r.error)}</span>`;
  };
  const edit = (fn: (v: string, a: number, b: number) => [string, number]) => {
    const a = input.selectionStart ?? input.value.length;
    const b = input.selectionEnd ?? a;
    const [v, caret] = fn(input.value, a, b);
    input.value = v;
    input.setSelectionRange(caret, caret);
    render();
    o.changed();
  };
  function press(k: Key) {
    if (locked) return;
    sfx.tick();
    if (!coarse) input.focus();
    if (k.ins !== undefined) {
      const ins = k.ins;
      edit((v, a, b) => [v.slice(0, a) + ins + v.slice(b), a + ins.length]);
    } else if (k.act === 'back') edit((v, a, b) => (a !== b ? [v.slice(0, a) + v.slice(b), a] : a > 0 ? [v.slice(0, a - 1) + v.slice(a), a - 1] : [v, a]));
    else if (k.act === 'clear') edit(() => ['', 0]);
    else if (k.act === 'left') edit((v, a) => [v, Math.max(0, a - 1)]);
    else if (k.act === 'right') edit((v, a) => [v, Math.min(v.length, a + 1)]);
  }
  input.addEventListener('input', () => {
    render();
    o.changed();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      o.submit();
    }
  });
  render();
  setTimeout(() => !coarse && input.focus(), 60);
  return {
    el,
    checkSlot: slot,
    alwaysReady: true,
    get: () => input.value,
    set: (v) => {
      input.value = v;
      render();
      o.changed();
    },
    lock: () => {
      locked = true;
      input.disabled = true;
      kb.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
    },
    destroy: () => {},
    reveal: (ok) => input.classList.add(ok ? 'right' : 'wrong'),
    focus: () => input.focus(),
  };
}
