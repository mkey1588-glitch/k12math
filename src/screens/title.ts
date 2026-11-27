import { $, h, clear } from '../core/dom';
import { route, go } from '../app';
import { bus, explorers, useExplorer } from '../core/state';
import { sfx } from '../core/audio';
import { ALL } from '../graph/graph';
import { THREADS } from '../data/threads';
import { REALMS } from '../data/meta';
import { avatarSvg } from '../ui/art';
import { confirmDeleteExplorer, describeExplorer, openImport, spokenExplorer, storageText } from '../ui/explorers';

const add = (parent: HTMLElement, ...kids: (Node | null)[]) => parent.append(...(kids.filter(Boolean) as Node[]));

/**
 * Title: who's exploring? Every explorer on this device is listed ("Continue
 * as …", the one who played last first), with "Add an explorer" and "Use a
 * save code". The list updates when the Claude account's copy arrives.
 */
route('title', 'title', (root) => {
  root.classList.add('title-screen');
  const start = (to: string, arg?: unknown) => {
    sfx.wake();
    sfx.select();
    sfx.setMood('calm');
    go(to, arg);
  };
  const play = (id: string) => {
    if (useExplorer(id)) start('atlas');
  };
  const addExplorer = () => start('onboarding', { add: true });
  const useCode = () => {
    sfx.click();
    openImport({ onDone: () => start('atlas') });
  };

  const picker = h('div', { class: 'title-picker' });
  const foot = h('div', { class: 'title-foot', role: 'status' });
  const render = () => {
    const list = explorers();
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.explorer;
    clear(picker);
    if (!list.length) {
      picker.append(
        h(
          'div',
          { class: 'title-actions' },
          h('button', { class: 'btn btn-primary btn-lg', onclick: () => start('onboarding') }, '▶  Begin Your Journey'),
          h('button', { class: 'btn btn-lg', onclick: useCode }, '🔑 I have a save code'),
        ),
      );
    } else {
      const ul = h('ul', { class: 'explorer-list', 'aria-label': 'Explorers on this device' });
      list.forEach((x, i) =>
        ul.appendChild(
          h(
            'li',
            { class: 'explorer-row' },
            h(
              'button',
              {
                class: 'explorer-card panel' + (i === 0 ? ' first' : ''),
                'data-explorer': x.id,
                onclick: () => play(x.id),
              },
              h('span', { class: 'av', html: avatarSvg(x.avatar), 'aria-hidden': 'true' }),
              // The spoken details sit inside the title, so the name reads "Continue as Ada, Grade 3, level 2, 14 stars".
              h('span', { class: 'who' }, h('b', null, `Continue as ${x.name}`, h('span', { class: 'sr-only' }, `, ${spokenExplorer(x)}`)), h('small', { 'aria-hidden': 'true' }, describeExplorer(x))),
              h('span', { class: 'go', 'aria-hidden': 'true' }, '▶'),
            ),
            h('button', { class: 'icon-btn explorer-del', 'data-explorer-del': x.id, 'aria-label': `Delete ${x.name}`, title: `Delete ${x.name}`, onclick: () => (sfx.click(), confirmDeleteExplorer(x.id, render)) }, '✕'),
          ),
        ),
      );
      add(
        picker,
        list.length > 1 ? h('h2', { class: 'title-who' }, 'Who’s exploring?') : null,
        ul,
        h(
          'div',
          { class: 'title-actions' },
          h('button', { class: 'btn', onclick: addExplorer }, '✦ Add an explorer'),
          h('button', { class: 'btn', onclick: useCode }, '🔑 Use a save code'),
        ),
      );
      if (focused) picker.querySelector<HTMLElement>(`[data-explorer="${focused}"]`)?.focus();
    }
    showFoot();
  };
  const showFoot = () => (foot.textContent = `Headphones on for the full experience · ${storageText(undefined, true)}`);

  const wrap = h(
    'div',
    { class: 'title-wrap' },
    h('h1', { class: 'logo' }, 'AXIOM ATLAS', h('span', null, 'A K–12 MATH ODYSSEY')),
    h(
      'p',
      { class: 'logo-sub' },
      'Every idea in school mathematics, from counting to calculus, mapped as one living galaxy. Learn each one through stories, play, animation and 3D, and see how they all connect.',
    ),
    picker,
    h(
      'div',
      { class: 'title-stats' },
      h('div', null, h('b', null, String(ALL.length)), 'concepts'),
      h('div', null, h('b', null, '9'), 'strands'),
      h('div', null, h('b', null, String(THREADS.length)), 'big-idea threads'),
      h('div', null, h('b', null, String(REALMS.length)), 'realms'),
    ),
  );
  render();
  root.append(wrap, foot);

  const offExplorers = bus.on('explorers', render);
  const offStorage = bus.on('storage', showFoot);
  // Enter continues as whoever played last (when focus is not on a control and no dialog is open).
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || $('#modal-root').childElementCount) return;
    const t = e.target as HTMLElement | null;
    // (The heading takes focus when the screen opens; it is not a control.)
    if (t && t !== document.body && t.closest('button, input, textarea, select, a, [tabindex]:not([tabindex="-1"])')) return;
    const first = explorers()[0];
    if (first) play(first.id);
    else start('onboarding');
  };
  addEventListener('keydown', key);
  return () => {
    removeEventListener('keydown', key);
    offExplorers();
    offStorage();
  };
});
