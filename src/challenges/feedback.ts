/** Targeted feedback for wrong answers that come from a known misconception. */
import { h } from '../core/dom';
import { md } from '../core/markup';
import { misconception, type Misconception } from '../data/misconceptions';
import { answerHtml } from './answer-text';
import type { Given } from './render';
import type { Problem } from '../data/types';

/**
 * The misconception behind a wrong answer: a tagged multiple-choice
 * distractor, or a known wrong answer that the learner's widget state,
 * expression, graph or order matched.
 */
export function misconceptionFor(p: Problem, given: Given = {}): Misconception | null {
  if (p.kind === 'mc') {
    if (given.choice === undefined || given.choice === p.answer) return null;
    const id = p.mis?.[given.choice];
    return (id && misconception(id)) || null;
  }
  return (given.mis && misconception(given.mis)) || null;
}

/** "The answer is …" for the feedback panel (a list of steps for an ordering problem). */
export function answerReveal(p: Problem, verb: 'is' | 'was' = 'is'): HTMLElement {
  if (p.kind === 'order') return h('div', { class: 'ans-reveal' }, h('div', null, `The answer ${verb} this order:`), h('div', { html: answerHtml(p) }));
  return h('div', { class: 'ans-reveal', html: `The answer ${verb} <b>${answerHtml(p)}</b>.` });
}

/** The note shown in the feedback panel for a misconception. */
export function misNote(m: Misconception): HTMLElement {
  return h('div', { class: 'mis-note', 'data-mis': m.id, role: 'note' }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '🧭'), h('div', { html: md(m.say) }));
}

/** The worked explanation, one step per line. */
export function explainBlock(text: string): HTMLElement {
  return h('div', { class: 'muted explain', html: md(text) });
}
