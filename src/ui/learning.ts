/**
 * How course mastery (the evidence-based learning state, game/evidence.ts)
 * shows on screen: a tag for a concept, a sentence for the results, and the
 * "worth reviewing first" box that leads into a lesson.
 */
import { h } from '../core/dom';
import { get, prereqsToReview, REVIEW_WHY, status } from '../graph/graph';
import { masteryOf } from '../game/mastery';
import { dueText, SOLO_MIN, STATE_INFO, type LearnState } from '../game/evidence';
import { gradeShort } from '../data/meta';

/** "Practiced · review tomorrow", "Mastered · review due", "Learning". */
export function learnLine(id: string, now = Date.now()): string {
  const m = masteryOf(id, now);
  const name = STATE_INFO[m.state].label;
  if (m.state === 'new') return name;
  if (m.due) return `${name} · review due`;
  if (m.dueAt !== undefined && (m.state === 'practiced' || m.state === 'learning')) return `${name} · review ${dueText(m.dueAt, now)}`;
  return name;
}

/** What the state means for this concept, in a sentence (for the results and the concept card). */
export function learnSentence(id: string, now = Date.now()): string {
  const m = masteryOf(id, now);
  const e = m.ev;
  const due = m.dueAt !== undefined ? dueText(m.dueAt, now) : null;
  switch (m.state) {
    case 'new':
      return 'Not started yet.';
    case 'learning': {
      const solo = e && !e.legacy ? e.solo : 0;
      const need = Math.max(0, SOLO_MIN - solo);
      const more = need > 0 ? `${need} more right answer${need === 1 ? '' : 's'} on your own` : 'a few more right answers in a row on your own';
      return `Learning: ${more} will make it practiced.${due ? ` It comes back for review ${due}.` : ''}`;
    }
    case 'practiced':
      return m.due ? 'Practiced: its review is due now. Get it right on your own to master it.' : `Practiced on your own. ${due ? `A review ${due}` : 'A review on a later day'} will confirm it as mastered.`;
    case 'mastered':
      return m.due ? 'Mastered: a review is due to keep it fresh.' : `Mastered: done on your own and remembered in a later review.${due ? ` Next review ${due}.` : ''}`;
  }
}

const ICON_CLASS: Record<LearnState, string> = { new: 'ls-new', learning: 'ls-learning', practiced: 'ls-practiced', mastered: 'ls-mastered' };

/** A small tag with the learning state, for lesson headers and concept cards. */
export function learnTag(id: string, now = Date.now()): HTMLElement {
  const m = masteryOf(id, now);
  const info = STATE_INFO[m.state];
  return h(
    'span',
    // No title: on plain text a tooltip would become the spoken name, and the tag should read as its state.
    { class: `tag learn-tag ${ICON_CLASS[m.state]}${m.due ? ' due' : ''}`, dataset: { learn: m.state, due: String(m.due) } },
    h('span', { 'aria-hidden': 'true' }, info.icon + ' '),
    h('span', { class: 'sr-only' }, 'Learning record: '),
    learnLine(id, now),
  );
}

/**
 * "Worth reviewing first": the one or two prerequisites of `id` that most
 * need a look, each with why, and the way to the full prerequisite path.
 * Null when every prerequisite is secure.
 */
export function reviewFirstBox(id: string, o: { open(id: string): void; path(id: string): void; now?: number }): HTMLElement | null {
  const picks = prereqsToReview(id, 2, o.now);
  if (!picks.length) return null;
  return h(
    'div',
    { class: 'review-first', role: 'group', 'aria-label': 'Worth reviewing first' },
    h('b', null, 'Worth reviewing first'),
    h(
      'ul',
      null,
      ...picks.map((r) => {
        const c = get(r.id)!;
        return h(
          'li',
          { dataset: { id: r.id, why: r.why } },
          h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), o.open(r.id)) }, c.title),
          h('span', { class: 'faint' }, ` · ${gradeShort(c.grade)} · ${REVIEW_WHY[r.why]}`),
        );
      }),
    ),
    h('a', { href: '#', class: 'path-link', onclick: (e: Event) => (e.preventDefault(), o.path(id)) }, 'See the full path to this lesson →'),
  );
}

/** "Available now", or what keeps it locked, for a lesson header. */
export function availabilityTag(id: string): HTMLElement | null {
  const st = status(id);
  if (st === 'available') return h('span', { class: 'tag avail-tag', title: 'You can start this lesson now' }, h('span', { 'aria-hidden': 'true' }, '✓ '), 'Available now');
  return null;
}
