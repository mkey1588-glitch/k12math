import { h } from '../core/dom';
import { route, go } from '../app';
import { save } from '../core/state';
import { sfx } from '../core/audio';
import { ALL } from '../graph/graph';
import { THREADS } from '../data/threads';
import { REALMS } from '../data/meta';

route('title', 'title', (root) => {
  root.classList.add('title-screen');
  const s = save();
  const start = (to: string) => {
    sfx.wake();
    sfx.select();
    sfx.setMood('calm');
    go(to);
  };
  const actions = s.profile
    ? [
        h('button', { class: 'btn btn-primary btn-lg', onclick: () => start('atlas') }, `▶  Continue as ${s.profile.name}`),
        h('button', { class: 'btn btn-lg', onclick: () => start('onboarding') }, '✦ New Explorer'),
      ]
    : [h('button', { class: 'btn btn-primary btn-lg', onclick: () => start('onboarding') }, '▶  Begin Your Journey')];
  const wrap = h(
    'div',
    { class: 'title-wrap' },
    h('h1', { class: 'logo' }, 'AXIOM ATLAS', h('span', null, 'A K–12 MATH ODYSSEY')),
    h(
      'p',
      { class: 'logo-sub' },
      'Every idea in school mathematics, from counting to calculus, mapped as one living galaxy. Learn each one through stories, play, animation and 3D, and see how they all connect.',
    ),
    h('div', { class: 'title-actions' }, ...actions),
    h(
      'div',
      { class: 'title-stats' },
      h('div', null, h('b', null, String(ALL.length)), 'concepts'),
      h('div', null, h('b', null, '9'), 'strands'),
      h('div', null, h('b', null, String(THREADS.length)), 'big-idea threads'),
      h('div', null, h('b', null, String(REALMS.length)), 'realms'),
    ),
  );
  root.append(wrap, h('div', { class: 'title-foot' }, 'Headphones on for the full experience · Progress saves on this device'));
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter') start(s.profile ? 'atlas' : 'onboarding');
  };
  addEventListener('keydown', key);
  return () => removeEventListener('keydown', key);
});
