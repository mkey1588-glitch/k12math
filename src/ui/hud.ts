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
  const stars = h('div', { class: 'stat-pill panel hide-sm', role: 'img' }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '★'), starTotal);
  const chip = h(
    'button',
    { type: 'button', class: 'player-chip panel', onclick: () => (sfx.click(), go('profile')), title: 'Your profile' },
    h('span', { html: avatarSvg(s.profile?.avatar ?? 0), 'aria-hidden': 'true' }),
    h('div', null, name, lvl, h('div', { class: 'bar', 'aria-hidden': 'true' }, bar)),
    h('span', { class: 'sr-only' }, ': profile and settings'),
  );
  const refresh = () => {
    const st = Object.values(save().progress).reduce((a, p) => a + p.stars, 0);
    starTotal.textContent = `${st} / ${ALL.length * 3}`;
    stars.setAttribute('aria-label', `${st} of ${ALL.length * 3} stars earned`);
    const L = levelInfo();
    lvl.textContent = `Level ${L.level}`;
    bar.style.width = `${Math.round(L.pct * 100)}%`;
    name.textContent = save().profile?.name ?? 'Explorer';
  };
  const toggle = (key: 'music' | 'sfx', on: string, off: string, label: string) => {
    const b = h('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': label }, s.settings[key] ? on : off);
    const show = () => {
      b.textContent = s.settings[key] ? on : off;
      b.classList.toggle('off', !s.settings[key]);
      b.setAttribute('aria-pressed', String(s.settings[key]));
    };
    show();
    b.onclick = () => {
      s.settings[key] = !s.settings[key];
      persist();
      show();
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
      'button',
      { type: 'button', class: 'brand panel', onclick: () => (sfx.click(), go('atlas')), title: 'Back to the Atlas', 'aria-label': 'Axiom Atlas: back to the Atlas' },
      h('span', { html: logoSvg(), 'aria-hidden': 'true' }),
      h('span', { class: 'wordmark', 'aria-hidden': 'true' }, 'AXIOM ATLAS'),
    ),
    o.back ? h('button', { type: 'button', class: 'btn btn-sm hud-back', onclick: () => (sfx.click(), o.back!.onClick()), 'aria-label': `Back to ${o.back.label}` }, h('span', { 'aria-hidden': 'true' }, '← '), o.back.label) : null,
    h('div', { class: 'grow' }),
    ...(o.extra ?? []),
    o.search ? h('button', { type: 'button', class: 'icon-btn', title: 'Search concepts (/)', 'aria-label': 'Search concepts', 'aria-keyshortcuts': '/', onclick: () => (sfx.click(), o.search!()) }, '🔎') : null,
    stars,
    chip,
    toggle('music', '🎵', '🎵', 'Music'),
    toggle('sfx', '🔊', '🔈', 'Sound effects'),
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
