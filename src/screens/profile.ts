import { h } from '../core/dom';
import { route, go } from '../app';
import { sfx } from '../core/audio';
import { save, persist, levelInfo, learnerStage, activeExplorer, bus } from '../core/state';
import { hud } from '../ui/hud';
import { avatarSvg, AVATARS } from '../ui/art';
import { confirmBox } from '../ui/overlay';
import { confirmDeleteExplorer, openImport, openSaveCode, storageText } from '../ui/explorers';
import { ALL, assumed, domainProgress, gradeProgress, mastered } from '../graph/graph';
import { DOMAINS, DOMAIN_ORDER, REALMS, STAGES, gradeLabel } from '../data/meta';
import { BADGES } from '../game/progression';
import { clearPlacement } from '../game/placement';
import { DAILY_CAP, fadingStars, orbitPlan, reviewBudget } from '../game/mastery';
import { world } from '../world';
import type { StageId } from '../data/types';

function radar(): string {
  const W = 320;
  const c = W / 2;
  const R = 112;
  const n = DOMAIN_ORDER.length;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  let s = `<svg class="radar" viewBox="0 0 ${W} ${W}">`;
  for (const k of [0.25, 0.5, 0.75, 1]) {
    s += `<polygon points="${DOMAIN_ORDER.map((_, i) => pt(i, R * k).join(',')).join(' ')}" fill="none" stroke="rgba(150,170,255,.15)"/>`;
  }
  DOMAIN_ORDER.forEach((d, i) => {
    const [x, y] = pt(i, R);
    s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="rgba(150,170,255,.12)"/>`;
    const [lx, ly] = pt(i, R + 26);
    s += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="800" fill="${DOMAINS[d].color}">${DOMAINS[d].icon} ${DOMAINS[d].short}</text>`;
  });
  const vals = DOMAIN_ORDER.map((d) => Math.max(0.04, domainProgress(d).pct));
  s += `<polygon points="${vals.map((v, i) => pt(i, R * v).join(',')).join(' ')}" fill="rgba(124,92,255,.35)" stroke="#a78bfa" stroke-width="2.5"/>`;
  vals.forEach((v, i) => {
    const [x, y] = pt(i, R * v);
    s += `<circle cx="${x}" cy="${y}" r="4" fill="${DOMAINS[DOMAIN_ORDER[i]].color}"/>`;
  });
  return s + '</svg>';
}

route('profile', 'dim', (root) => {
  const s = save();
  const p = s.profile!;
  const me = activeExplorer()!;
  const L = levelInfo();
  const top = hud({ back: { label: 'Atlas', onClick: () => go('atlas') } });
  const st = STAGES[learnerStage()];
  const totalStars = Object.values(s.progress).reduce((a, x) => a + x.stars, 0);
  const masteredN = ALL.filter((c) => mastered(c.id)).length;

  const toggleRow = (key: keyof typeof s.settings, title: string, sub: string) => {
    const sw = h('button', { class: 'switch' + (s.settings[key] ? ' on' : ''), 'aria-label': title }) as HTMLButtonElement;
    sw.onclick = () => {
      s.settings[key] = !s.settings[key];
      sw.classList.toggle('on', s.settings[key]);
      persist();
      sfx.wake();
      sfx.click();
      if (key === 'music') sfx.refreshMusic();
      if (key === 'freeRoam') world.galaxy?.refreshStatus();
    };
    return h('div', { class: 'toggle-row' }, h('div', null, h('b', null, title), h('small', null, sub)), sw);
  };

  const stageSel = h(
    'div',
    { class: 'row wrap', style: { gap: '6px', marginTop: '8px' } },
    ...([1, 2, 3, 4] as StageId[]).map((id) =>
      h(
        'button',
        {
          class: 'chip' + (learnerStage() === id ? ' on' : ''),
          style: learnerStage() === id ? { borderColor: STAGES[id].color, background: 'rgba(255,255,255,.12)' } : {},
          onclick: () => {
            p.stage = id;
            persist();
            sfx.click();
            go('profile');
          },
        },
        `${STAGES[id].icon} ${STAGES[id].name}`,
      ),
    ),
  );

  const pl = s.placement;
  const assumedN = ALL.filter((c) => assumed(c.id)).length;
  const placementPanel = h(
    'div',
    { class: 'panel placement-panel' },
    h('div', { class: 'sec-title' }, '🧭 Starting point'),
    pl
      ? h(
          'div',
          { style: { fontSize: '.9rem' } },
          `Placement check on ${new Date(pl.at).toLocaleDateString()}: ${pl.asked} questions, working around ${gradeLabel(Math.max(0, Math.min(12, Math.round(pl.level))))}. `,
          h('b', null, `${assumedN} idea${assumedN === 1 ? '' : 's'} assumed known ☆`),
          ' (earn their stars any time).',
        )
      : h('div', { class: 'muted', style: { fontSize: '.9rem' } }, 'Answer 10–15 quick questions and the Atlas will skip what you already know.'),
    h(
      'div',
      { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } },
      h('button', { class: 'btn btn-sm btn-primary', onclick: () => (sfx.click(), go('placement', { from: 'profile' })) }, pl ? '🧭 Retake the placement check' : '🧭 Take the placement check'),
      pl
        ? h('button', { class: 'btn btn-sm', onclick: () => confirmBox('Clear the placement?', 'Ideas marked as assumed known go back to not learned yet. Earned stars stay.', 'Clear', () => (clearPlacement(), world.galaxy?.refreshStatus(), go('profile'))) }, 'Clear')
        : null,
    ),
  );
  const fading = fadingStars().length;
  const plan = orbitPlan().length;
  const reviewPanel = h(
    'div',
    { class: 'panel review-panel' },
    h('div', { class: 'sec-title' }, '🪐 Review Orbit'),
    h(
      'div',
      { class: 'muted', style: { fontSize: '.9rem' } },
      fading
        ? `${fading} star${fading === 1 ? ' is' : 's are'} fading. ${reviewBudget()} of ${DAILY_CAP} review questions left today.`
        : 'Every star is bright. Stars start to fade a day after you earn them; reviews spread out to 3, 7, 14 and 30 days.',
    ),
    plan ? h('button', { class: 'btn btn-sm btn-gold', style: { marginTop: '10px' }, onclick: () => (sfx.select(), go('review')) }, `🪐 Start a review (${plan} questions)`) : null,
  );

  // Where progress is kept, save codes, and the other explorers on this device.
  const where = h('div', { class: 'store-status muted', role: 'status' });
  const showWhere = () => (where.textContent = storageText());
  showWhere();
  const offStorage = bus.on('storage', showWhere);
  const savesPanel = h(
    'div',
    { class: 'panel saves-panel' },
    h('div', { class: 'sec-title' }, '💾 Saves & explorers'),
    where,
    h(
      'div',
      { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } },
      h('button', { class: 'btn btn-sm btn-primary', onclick: () => (sfx.click(), openSaveCode(me)) }, '🔑 Get my save code'),
      h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), openImport({ onDone: () => go('atlas') })) }, '📥 Use a save code'),
    ),
    h(
      'div',
      { class: 'row wrap', style: { gap: '8px', marginTop: '8px' } },
      h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), go('title')) }, '⇄ Switch explorer'),
      h('button', { class: 'btn btn-sm btn-danger', onclick: () => (sfx.click(), confirmDeleteExplorer(me, () => go('title'))) }, `🗑 Delete ${p.name}`),
    ),
  );

  const left = h(
    'div',
    { class: 'col' },
    h(
      'div',
      { class: 'panel prof-head' },
      h('span', { html: avatarSvg(p.avatar, 'av') }),
      h('h2', null, p.name),
      h('div', { class: 'muted' }, `Level ${L.level} · ${s.xp} XP`),
      h('div', { class: 'bar', style: { margin: '10px 0' } }, h('i', { style: { width: `${L.pct * 100}%` } })),
      h('div', { class: 'res-stats', style: { margin: '8px 0 0' } }, h('div', null, h('b', null, String(totalStars)), h('small', null, 'Stars')), h('div', null, h('b', null, String(masteredN)), h('small', null, 'Mastered')), h('div', null, h('b', null, String(s.stats.days.length)), h('small', null, 'Days'))),
      h('div', { class: 'row wrap', style: { justifyContent: 'center', gap: '6px', marginTop: '12px' } }, ...AVATARS.map((_, i) => h('button', { class: 'icon-btn', style: { width: '40px', height: '40px', borderColor: i === p.avatar ? 'var(--accent-2)' : '' }, html: avatarSvg(i), onclick: () => ((p.avatar = i), persist(), sfx.pop(), go('profile')) }))),
    ),
    h(
      'div',
      { class: 'panel' },
      h('div', { class: 'sec-title' }, '🧠 Learning style'),
      h('div', { class: 'stage-card', style: { '--sc': st.color } }, h('div', { class: 'big' }, st.icon), h('div', null, h('h3', null, st.name), h('div', { style: { fontSize: '.88rem' } }, st.how), h('div', { class: 'faint', style: { fontSize: '.74rem', marginTop: '4px' } }, st.theory))),
      stageSel,
      h(
        'div',
        { class: 'row', style: { marginTop: '10px', gap: '8px' } },
        h('span', { class: 'faint', style: { fontSize: '.85rem' } }, 'Grade:'),
        h(
          'select',
          {
            style: { background: 'var(--panel-solid)', color: 'var(--text)', border: '1px solid var(--line-2)', borderRadius: '8px', padding: '4px 8px' },
            onchange: (e: Event) => {
              p.grade = +(e.target as HTMLSelectElement).value;
              delete p.stage;
              persist();
              world.galaxy?.refreshStatus();
              go('profile');
            },
          },
          ...REALMS.map((r) => h('option', { value: r.grade, selected: r.grade === p.grade }, r.name)),
        ),
      ),
    ),
    placementPanel,
    reviewPanel,
    h(
      'div',
      { class: 'panel settings-list' },
      h('div', { class: 'sec-title' }, '⚙️ Settings'),
      toggleRow('music', 'Music', 'Generative ambient soundtrack'),
      toggleRow('sfx', 'Sound effects', 'Synthesized game sounds'),
      toggleRow('voice', 'Read aloud', 'Narrates stories and questions (great for pre-readers)'),
      toggleRow('freeRoam', 'Free roam', 'Unlock every concept regardless of prerequisites'),
      toggleRow('motion', 'Effects & motion', 'Confetti, sparks and screen shake'),
    ),
    savesPanel,
  );

  const right = h(
    'div',
    { class: 'col scroll', style: { minHeight: 0 } },
    h(
      'div',
      { class: 'panel' },
      h('div', { class: 'sec-title' }, '🧬 Strand mastery'),
      h('div', { class: 'row wrap', style: { alignItems: 'flex-start', gap: '20px' } }, h('div', { style: { flex: '1 1 300px' }, html: radar() }), h(
        'div',
        { class: 'grade-bars', style: { flex: '1 1 300px' } },
        ...REALMS.map((r) => {
          const g = gradeProgress(r.grade);
          return h('div', { class: 'gb' }, h('span', { style: { fontWeight: 800 } }, r.name), h('div', { class: 'bar' }, h('i', { style: { width: `${g.pct * 100}%` } })), h('span', { class: 'faint', style: { textAlign: 'right' } }, `${g.done}/${g.total}`));
        }),
      )),
    ),
    h(
      'div',
      { class: 'panel' },
      h('div', { class: 'sec-title' }, `🏅 Badges · ${s.badges.length}/${BADGES.length}`),
      h('div', { class: 'badges' }, ...BADGES.map((b) => h('div', { class: 'badge' + (s.badges.includes(b.id) ? ' on' : '') }, h('div', { class: 'ic' }, b.icon), h('div', { class: 'nm' }, b.name), h('div', { class: 'ds' }, b.desc)))),
    ),
  );
  root.classList.add('profile');
  root.append(top, h('div', { class: 'col scroll', style: { minHeight: 0 } }, left), right);
  return () => {
    top.destroy();
    offStorage();
  };
});
