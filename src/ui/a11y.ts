/**
 * Keyboard and screen-reader plumbing shared by every screen:
 *  - `announce()` speaks a short message through a live region (answer
 *    feedback, hearts, boss damage, toasts) without moving focus;
 *  - `focusOn()` moves focus to a new screen's heading or a new question so
 *    a screen reader reads it and Tab continues from there;
 *  - `trapFocus()` keeps Tab inside an open dialog;
 *  - `dialogOpen()` and `typing()` tell screen shortcuts when to stay quiet.
 */
import { speakable } from '../core/words';

const regions: Partial<Record<'polite' | 'assertive', HTMLElement>> = {};

/** The live region (created once, before anything is said, so screen readers watch it). */
function region(kind: 'polite' | 'assertive'): HTMLElement {
  let el = regions[kind];
  if (!el || !el.isConnected) {
    el = document.getElementById(`sr-${kind}`) ?? document.createElement('div');
    el.id = `sr-${kind}`;
    el.className = 'sr-only';
    el.setAttribute('aria-live', kind);
    el.setAttribute('aria-atomic', 'true');
    if (!el.isConnected) document.body.appendChild(el);
    regions[kind] = el;
  }
  return el;
}

/** Create the live regions now (at start-up), so the first message is heard too. */
export function initAnnouncer() {
  region('polite');
  region('assertive');
}

let pending: Partial<Record<'polite' | 'assertive', number>> = {};

/**
 * Tell screen-reader users something; nothing visible changes. Markup and
 * TeX are read as words. Polite messages wait until the reader is quiet;
 * `assertive` ones interrupt (time running out).
 */
export function announce(text: string, o: { assertive?: boolean } = {}) {
  const kind = o.assertive ? 'assertive' : 'polite';
  const el = region(kind);
  const msg = speakable(text);
  clearTimeout(pending[kind]);
  // Emptying the region first makes a repeated message ("Correct!") count as new.
  el.textContent = '';
  pending[kind] = window.setTimeout(() => (el.textContent = msg), 80);
}

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** The elements Tab reaches inside `root`, in order. */
export function tabbables(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
}

/** Keep Tab and Shift+Tab inside `box` (a dialog). Returns the function that lets go. */
export function trapFocus(box: HTMLElement): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.isConnected) return;
    const list = tabbables(box);
    if (!list.length) {
      e.preventDefault();
      box.focus();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === box || !box.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !box.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };
  // Focus that leaves the dialog some other way (a script, a click on the page behind) comes back.
  const onFocusIn = (e: FocusEvent) => {
    if (box.isConnected && e.target instanceof Node && !box.contains(e.target)) (tabbables(box)[0] ?? box).focus({ preventScroll: true });
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', onFocusIn);
  return () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('focusin', onFocusIn);
  };
}

const NATIVE = /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/;

/**
 * Move focus to `el` (a heading, a question, a dialog) so a screen reader
 * reads it and Tab continues from there. Elements that are not focusable get
 * `tabindex="-1"`: focusable by script, not by Tab.
 */
export function focusOn(el: Element | null | undefined) {
  if (!(el instanceof HTMLElement) || !el.isConnected) return;
  if (!NATIVE.test(el.tagName) && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** Where a new screen starts for keyboard and screen-reader users: its main heading. */
export function screenStart(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('h1') ?? root.querySelector<HTMLElement>('h2');
}

/** A dialog or the search box is open: keys meant for the screen behind it are ignored. */
export function dialogOpen(): boolean {
  return !!document.querySelector('#modal-root > *, .search-back');
}

/** The key went to a text field, or came with a modifier: it is not a game shortcut. */
export function typing(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return e.metaKey || e.ctrlKey || e.altKey || !!t?.closest?.('input, textarea, select, [contenteditable="true"]');
}

/** The page behind dialogs can't be reached while one is open (screen readers included). */
export function syncInert() {
  const app = document.getElementById('app');
  if (app) app.inert = dialogOpen();
}

/** "Grade 3 · Level 2" for screen readers: the middle dot is not read. */
export const spokenList = (parts: (string | null | false | undefined)[]) => parts.filter(Boolean).join(', ');

/**
 * Ignore a held key on a button: with Enter or Space held down, the key
 * repeats, and the repeats would press the button that took focus after an
 * answer (Next, Try one like it) as if the learner had chosen it.
 */
export function noRepeat<T extends HTMLElement>(b: T): T {
  b.addEventListener('keydown', (e) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  });
  return b;
}
