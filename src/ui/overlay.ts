/** Toasts and modals. */
import { h, $ } from '../core/dom';
import { sfx } from '../core/audio';

export function toast(icon: string, title: string, sub = '', ms = 3600) {
  const t = h('div', { class: 'toast panel' }, h('div', { class: 'ic' }, icon), h('div', null, h('b', null, title), sub ? h('small', null, sub) : null));
  $('#toasts').appendChild(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 400);
  }, ms);
}

export function modal(content: HTMLElement, o: { wide?: boolean; onClose?: () => void } = {}): () => void {
  const root = $('#modal-root');
  const box = h('div', { class: 'modal panel scroll', style: o.wide ? { width: 'min(860px, 100%)' } : undefined }, content);
  const close = () => {
    back.remove();
    document.removeEventListener('keydown', onKey);
    o.onClose?.();
  };
  const x = h('button', { class: 'icon-btn x', 'aria-label': 'Close', onclick: () => (sfx.click(), close()) }, '✕');
  box.appendChild(x);
  const back = h('div', { class: 'modal-back', onclick: (e: MouseEvent) => e.target === back && close() }, box);
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  document.addEventListener('keydown', onKey);
  root.appendChild(back);
  return close;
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
