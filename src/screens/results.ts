import { h } from '../core/dom';
import { route, go } from '../app';
import { sfx } from '../core/audio';
import { say } from '../core/speech';
import { learnerStage } from '../core/state';
import { confetti } from '../core/fx';
import { hud } from '../ui/hud';
import { get, recommendations, weakestPrereq } from '../graph/graph';
import { DOMAINS, STAGES } from '../data/meta';
import { badgeInfo, type RunOutcome } from '../game/progression';
import { conceptChip } from './atlas';
import { world } from '../world';
import { learnSentence, learnTag } from '../ui/learning';

route('results', 'dim', (root, a: { id: string; mode: 'quest' | 'blitz'; outcome: RunOutcome; correct: number; answered: number; total: number; failed: boolean; bestCombo: number; score: number }) => {
  const c = get(a.id)!;
  const o = a.outcome;
  const top = hud();
  const starEls = [0, 1, 2].map(() => h('span', { class: 'star', 'aria-hidden': 'true' }, '★'));
  const title = a.mode === 'blitz' ? `Blitz: ${a.correct} correct!` : a.failed ? 'Out of hearts…' : o.stars === 3 ? 'Perfect Quest!' : o.stars >= 1 ? 'Quest Complete!' : 'Keep Practicing!';
  const sub = a.failed
    ? 'Every expert was once a beginner. Revisit a lens and try again: you will get there.'
    : o.stars > o.prevStars
      ? `You earned ${o.stars} star${o.stars > 1 ? 's' : ''} on “${c.title}”.`
      : o.stars > 0
        ? `Solid run on “${c.title}”.`
        : a.mode === 'blitz'
          ? 'Speed builds fluency. Fluency frees your mind for bigger ideas.'
          : `Score 50% or more to earn a star on “${c.title}”.`;
  // No star from a quest: the next step is the prerequisite the learner is least sure of.
  const weak = a.mode === 'quest' && o.stars === 0 ? weakestPrereq(c.id) : undefined;
  const next = weak ?? o.unlocked[0] ?? recommendations(1)[0];
  const card = h(
    'div',
    { class: 'res-card panel scroll', style: { '--dom': DOMAINS[c.domain].color } },
    h('h1', null, title),
    a.mode === 'quest' ? h('div', { class: 'big-stars', role: 'img', 'aria-label': `${o.stars} of 3 stars` }, ...starEls) : h('div', { style: { fontSize: '4rem', margin: '16px 0' }, 'aria-hidden': 'true' }, '⚡'),
    h('p', { class: 'muted' }, sub),
    // Stars are how the quest went; the learning record is what the answers showed.
    h('div', { class: 'res-learn' }, learnTag(c.id), h('div', { class: 'muted', style: { fontSize: '.88rem' } }, learnSentence(c.id))),
    h(
      'div',
      { class: 'res-stats' },
      h('div', null, h('b', null, `${Math.round(o.accuracy * 100)}%`), h('small', null, 'Accuracy')),
      h('div', null, h('b', null, `${a.bestCombo}×`), h('small', null, 'Best combo')),
      h('div', null, h('b', { style: { color: 'var(--gold)' } }, `+${o.xp}`), h('small', null, 'XP')),
    ),
    o.leveledUp ? h('div', { class: 'unlocks' }, h('h2', null, `🎉 Level up! You reached level ${o.level}`)) : null,
    weak
      ? h(
          'div',
          { class: 'unlocks weak-step' },
          h('h2', null, '🧱 Build up first'),
          h('p', { class: 'muted', style: { margin: '0 0 8px' } }, `“${c.title}” builds on “${weak.title}”, and that is the building block you are least sure of. A quest there will make this one easier.`),
          h('div', { class: 'chips', style: { justifyContent: 'center' } }, conceptChip(weak.id, (id) => go('lesson', id))),
        )
      : null,
    o.unlocked.length
      ? h(
          'div',
          { class: 'unlocks' },
          h('h2', null, `✨ New star${o.unlocked.length > 1 ? 's' : ''} lit in the Atlas`),
          h('div', { class: 'chips', style: { justifyContent: 'center' } }, ...o.unlocked.map((u) => conceptChip(u.id, (id) => go('lesson', id)))),
        )
      : null,
    o.badges.length
      ? h(
          'div',
          { class: 'unlocks' },
          h('h2', null, '🏅 Badge earned'),
          ...o.badges.map((b) => {
            const info = badgeInfo(b)!;
            return h('div', null, `${info.icon} ${info.name}: `, h('span', { class: 'muted' }, info.desc));
          }),
        )
      : null,
    h(
      'div',
      { class: 'res-actions' },
      h('button', { class: 'btn', onclick: () => (sfx.click(), go('challenge', { id: c.id, mode: a.mode })) }, '🔁 Retry'),
      h('button', { class: 'btn', onclick: () => (sfx.click(), go('lesson', c.id)) }, '📖 Lesson'),
      h('button', { class: 'btn btn-primary', onclick: () => (sfx.whoosh(), go('atlas', { focus: o.unlocked[0]?.id ?? c.id })) }, '🌌 Atlas'),
      next && next.id !== c.id ? h('button', { class: 'btn btn-gold', onclick: () => (sfx.select(), go('lesson', next.id)) }, `${weak ? 'Build up' : 'Next'}: ${next.title} →`) : null,
    ),
  );
  root.classList.add('results');
  root.append(top, card);
  world.galaxy?.refreshStatus();
  if (a.mode === 'quest') {
    for (let i = 0; i < o.stars; i++) {
      setTimeout(() => {
        starEls[i].classList.add('on');
        sfx.star(i);
        if (i === 2) confetti(innerWidth / 2, innerHeight / 3, 160);
      }, 450 + i * 380);
    }
  }
  if (o.unlocked.length) setTimeout(() => sfx.unlock(), 1700);
  if (STAGES[learnerStage()].voice) say(`${title} ${sub}`);
  if (o.stars === 3) setTimeout(() => confetti(), 1400);
  return () => top.destroy();
});
