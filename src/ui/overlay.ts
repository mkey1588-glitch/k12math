/** Toasts and modals. */
import { h, $ } from '../core/dom';
import { sfx } from '../core/audio';
import { announce, focusOn, syncInert, tabbables, trapFocus } from './a11y';

let uid = 0;

/** A short message in the corner, also read to screen-reader users. */
export function toast(icon: string, title: string, sub = '', ms = 3600) {
  const t = h('div', { class: 'toast panel' }, h('div', { class: 'ic', 'aria-hidden': 'true' }, icon), h('div', null, h('b', null, title), sub ? h('small', null, sub) : null));
  $('#toasts').appendChild(t);
  announce(sub ? `${title}. ${sub}` : title);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 400);
  }, ms);
}

/**
 * Open a dialog: labelled by its first heading, focus on its first control
 * (or the dialog itself), Tab kept inside, the page behind out of reach.
 * Escape, the ✕ and a click outside close it; focus then goes back where it
 * was. Returns the function that closes it.
 */
export function modal(content: HTMLElement, o: { wide?: boolean; onClose?: () => void } = {}): () => void {
  const root = $('#modal-root');
  const opener = document.activeElement as HTMLElement | null;
  const box = h('div', { class: 'modal panel scroll', role: 'dialog', 'aria-modal': 'true', tabindex: '-1', style: o.wide ? { width: 'min(860px, 100%)' } : undefined }, content);
  let release = () => {};
  const close = () => {
    if (!back.isConnected) return;
    back.remove();
    release();
    document.removeEventListener('keydown', onKey);
    syncInert();
    o.onClose?.();
    // Back to the control that opened the dialog, unless closing it moved on (a new screen, another dialog).
    if (opener?.isConnected && !document.querySelector('#modal-root > *') && (document.activeElement === document.body || !document.activeElement)) opener.focus({ preventScroll: true });
  };
  const x = h('button', { class: 'icon-btn x', 'aria-label': 'Close', title: 'Close', onclick: () => (sfx.click(), close()) }, '✕');
  box.appendChild(x);
  const back = h('div', { class: 'modal-back', onclick: (e: MouseEvent) => e.target === back && close() }, box);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !back.isConnected) return;
    // Escape closes the dialog only: the screen behind must not also take it (and leave a quest).
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  document.addEventListener('keydown', onKey);
  root.appendChild(back);
  labelDialog(box);
  syncInert();
  release = trapFocus(box);
  focusOn(tabbables(content)[0] ?? box);
  return close;
}

/** Name a dialog after its heading (call again when its content changes). */
export function labelDialog(box: HTMLElement) {
  const head = box.querySelector('h1, h2, h3');
  if (!head) return;
  head.id ||= `dlg-${++uid}`;
  box.setAttribute('aria-labelledby', head.id);
}

export function confirmBox(title: string, body: string, yes: string, onYes: () => void) {
  let close = () => {};
  const el = h(
    'div',
    null,
    h('h2', null, title),
    h('p', { class: 'muted' }, body),
    h(
      'div',
      { class: 'row', style: { justifyContent: 'flex-end', marginTop: '18px' } },
      h('button', { class: 'btn', onclick: () => close() }, 'Cancel'),
      h('button', { class: 'btn btn-danger', onclick: () => (close(), onYes()) }, yes),
    ),
  );
  close = modal(el);
}
