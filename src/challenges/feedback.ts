/** Targeted feedback for wrong answers that come from a known misconception. */
import { h } from '../core/dom';
import { md } from '../core/markup';
import { misconception, type Misconception } from '../data/misconceptions';
import type { Problem } from '../data/types';

/** The misconception behind a wrong multiple-choice pick, when that distractor is tagged. */
export function misconceptionFor(p: Problem, choice?: number): Misconception | null {
  if (p.kind !== 'mc' || choice === undefined || choice === p.answer) return null;
  const id = p.mis?.[choice];
  return (id && misconception(id)) || null;
}

/** The note shown in the feedback panel for a misconception. */
export function misNote(m: Misconception): HTMLElement {
  return h('div', { class: 'mis-note', 'data-mis': m.id, role: 'note' }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '🧭'), h('div', { html: md(m.say) }));
}

/** The worked explanation, one step per line. */
export function explainBlock(text: string): HTMLElement {
  return h('div', { class: 'muted explain', html: md(text) });
}
