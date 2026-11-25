/** Top HUD bar shared by most screens. */
import { h } from '../core/dom';
import { bus, levelInfo, save, persist } from '../core/state';
import { sfx } from '../core/audio';
import { go } from '../app';
import { avatarSvg, logoSvg } from './art';
import { ALL } from '../graph/graph';

export interface HudOpts {
  back?: { label: string; onClick: () => void };
  search?: () => void;
  extra?: HTMLElement[];
}

export function hud(o: HudOpts = {}): HTMLElement & { destroy: () => void } {
  const s = save();
  const starTotal = h('span', null);
  const lvl = h('div', { class: 'lvl' });
  const bar = h('i', null);
  const name = h('div', { style: { fontWeight: '800', fontSize: '.9rem', lineHeight: '1.1' } });
  const refresh = () => {
    const st = Object.values(save().progress).reduce((a, p) => a + p.stars, 0);
    starTotal.textContent = `${st} / ${ALL.length * 3}`;
    const L = levelInfo();
    lvl.textContent = `Level ${L.level}`;
    bar.style.width = `${Math.round(L.pct * 100)}%`;
    name.textContent = save().profile?.name ?? 'Explorer';
  };
  const toggle = (key: 'music' | 'sfx', on: string, off: string, label: string) => {
    const b = h('button', { class: 'icon-btn', title: label, 'aria-label': label }, s.settings[key] ? on : off);
    b.classList.toggle('off', !s.settings[key]);
    b.onclick = () => {
      s.settings[key] = !s.settings[key];
      persist();
      b.textContent = s.settings[key] ? on : off;
      b.classList.toggle('off', !s.settings[key]);
      sfx.wake();
      if (key === 'music') sfx.refreshMusic();
      sfx.click();
    };
    return b;
  };
  const el = h(
    'header',
    { class: 'hud-top' },
    h(
      'div',
      { class: 'brand panel', onclick: () => (sfx.click(), go('atlas')), title: 'Back to the Atlas' },
      h('span', { html: logoSvg() }),
      h('span', { class: 'wordmark' }, 'AXIOM ATLAS'),
    ),
    o.back ? h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), o.back!.onClick()) }, '← ', o.back.label) : null,
    h('div', { class: 'grow' }),
    ...(o.extra ?? []),
    o.search ? h('button', { class: 'icon-btn', title: 'Search concepts (/)', 'aria-label': 'Search', onclick: () => (sfx.click(), o.search!()) }, '🔎') : null,
    h('div', { class: 'stat-pill panel hide-sm', title: 'Stars earned' }, h('span', { class: 'ic' }, '★'), starTotal),
    h(
      'div',
      { class: 'player-chip panel', onclick: () => (sfx.click(), go('profile')), title: 'Your profile' },
      h('span', { html: avatarSvg(s.profile?.avatar ?? 0) }),
      h('div', null, name, lvl, h('div', { class: 'bar' }, bar)),
    ),
    toggle('music', '🎵', '🎵', 'Toggle music'),
    toggle('sfx', '🔊', '🔈', 'Toggle sound effects'),
  ) as HTMLElement & { destroy: () => void };
  refresh();
  const off1 = bus.on('change', refresh);
  const off2 = bus.on('xp', refresh);
  el.destroy = () => {
    off1();
    off2();
  };
  return el;
}
