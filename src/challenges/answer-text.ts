/** The right answer to any problem, as text and HTML, for feedback panels and read-aloud. */
import { md1 } from '../core/markup';
import { fmt, Frac } from '../core/frac';
import { isDo, showAnswer } from './check';
import type { NumProblem, Problem } from '../data/types';

export function tolFor(p: NumProblem): number {
  if (p.tol !== undefined) return p.tol;
  return Number.isInteger(p.answer) ? 1e-9 : Math.max(0.0051 * Math.max(1, Math.abs(p.answer)), 1e-9);
}

/** Correct answer as HTML (handles raw-HTML choices such as shape pictures, and lists of steps). */
export function answerHtml(p: Problem): string {
  if (p.kind === 'order') return `<ol class="ans-order">${p.items.map((it) => `<li>${it.startsWith('<') ? it : md1(it)}</li>`).join('')}</ol>`;
  const t = answerText(p);
  return t.startsWith('<') ? t : md1(t);
}

/** Human-readable correct answer (markup). */
export function answerText(p: Problem): string {
  if (p.kind === 'mc') return p.choices[p.answer];
  if (isDo(p)) return p.kind === 'order' && p.items.some((it) => it.startsWith('<')) ? '<shown on screen>' : showAnswer(p);
  const v = p.answer;
  const unit = p.kind === 'num' && p.unit ? ' ' + p.unit : '';
  if (Number.isInteger(v)) return fmt(v) + unit;
  for (let d = 2; d <= 16; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return `$${new Frac(n, d).tex()}$ (${fmt(v, 3)})` + unit;
  }
  return fmt(v, 3) + unit;
}
