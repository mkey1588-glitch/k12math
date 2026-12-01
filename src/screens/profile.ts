import { h } from '../core/dom';
import { route, go } from '../app';
import { announce } from '../ui/a11y';
import { applyDisplay, autoGraphics, onDisplay, systemContrast } from '../core/display';
import type { Settings } from '../core/save';
import { sfx } from '../core/audio';
import { save, persist, levelInfo, learnerStage, activeExplorer, bus } from '../core/state';
import { hud } from '../ui/hud';
import { avatarSvg, AVATARS } from '../ui/art';
import { confirmBox } from '../ui/overlay';
import { confirmDeleteExplorer, openImport, openSaveCode, storageText } from '../ui/explorers';
import { ALL, assumed, domainProgress, get, gradeProgress } from '../graph/graph';
import { masteryOf } from '../game/mastery';
import { STATE_INFO, type LearnState } from '../game/evidence';
import { learnLine } from '../ui/learning';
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
  const said = DOMAIN_ORDER.map((d) => `${DOMAINS[d].name} ${Math.round(domainProgress(d).pct * 100)}%`).join(', ');
  let s = `<svg class="radar" viewBox="0 0 ${W} ${W}" role="img" aria-label="Stars by strand, as a share of the stars each strand can give: ${said}">`;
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
  // Course mastery, from the evidence (not from stars): see game/evidence.ts and docs/MASTERY.md.
  const record = Object.keys(s.progress)
    .filter((id) => get(id))
    .map((id) => ({ id, m: masteryOf(id) }))
    .filter((x) => x.m.state !== 'new');
  const byState = (st: LearnState) => record.filter((x) => x.m.state === st);
  const masteredN = byState('mastered').length;
  const dueN = record.filter((x) => x.m.due).length;
  const legacyN = record.filter((x) => x.m.ev?.legacy).length;

  let rowId = 0;
  type OnOff = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
  /** An on/off setting: a switch named by the row's title and described by its line below. */
  const toggleRow = (key: OnOff, title: string, sub: string) => {
    const id = `set-${++rowId}`;
    const sw = h('button', { type: 'button', class: 'switch' + (s.settings[key] ? ' on' : ''), role: 'switch', 'aria-checked': String(s.settings[key]), 'aria-labelledby': id, 'aria-describedby': `${id}-d` }) as HTMLButtonElement;
    sw.onclick = () => {
      s.settings[key] = !s.settings[key];
      sw.classList.toggle('on', s.settings[key]);
      sw.setAttribute('aria-checked', String(s.settings[key]));
      persist();
      sfx.wake();
      sfx.click();
      if (key === 'music') sfx.refreshMusic();
      if (key === 'freeRoam') world.galaxy?.refreshStatus();
      if (key === 'readable') applyDisplay();
    };
    sw.dataset.setting = key;
    return h('div', { class: 'toggle-row' }, h('div', null, h('b', { id }, title), h('small', { id: `${id}-d` }, sub)), sw);
  };
  /** A setting with a few choices (Automatic and two more): buttons, one pressed. */
  /** The "Automatic: …" lines, refreshed when the device's answer changes (the system contrast, a slow galaxy). */
  const whys: (() => void)[] = [];
  const choiceRow = <K extends 'graphics' | 'contrast'>(key: K, title: string, sub: string, options: [Settings[K], string][], why: () => string) => {
    const id = `set-${++rowId}`;
    const whyEl = h('span', { class: 'why', id: `${id}-w` }, why());
    whys.push(() => (whyEl.textContent = why()));
    const row = h('div', { class: 'opt-row', role: 'group', 'aria-labelledby': id, 'aria-describedby': `${id}-d ${id}-w` });
    const paint = () => row.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === s.settings[key])));
    for (const [value, label] of options) {
      const b = h('button', { type: 'button', dataset: { value: String(value), setting: key } }, label) as HTMLButtonElement;
      b.onclick = () => {
        (s.settings as unknown as Record<string, unknown>)[key] = value;
        persist();
        applyDisplay();
        paint();
        whyEl.textContent = why();
        sfx.click();
        announce(`${title}: ${label}. ${why()}`);
      };
      row.appendChild(b);
    }
    paint();
    return h('div', { class: 'toggle-row' }, h('div', null, h('b', { id }, title), h('small', { id: `${id}-d` }, sub), whyEl), row);
  };
  const graphicsWhy = () => {
    const a = autoGraphics();
    if (s.settings.graphics === 'low') return 'Low power is on.';
    if (s.settings.graphics === 'full') return 'Full effects are on.';
    return a.low ? `Automatic: low power on this device, because ${a.why}.` : 'Automatic: full effects on this device.';
  };
  const contrastWhy = () => {
    if (s.settings.contrast === 'on') return 'High contrast is on.';
    if (s.settings.contrast === 'off') return 'High contrast is off.';
    return systemContrast() ? 'Automatic: on, because your device asks for more contrast.' : 'Automatic: off (your device does not ask for more contrast).';
  };

  const stageSel = h(
    'div',
    { class: 'row wrap', style: { gap: '6px', marginTop: '8px' }, role: 'group', 'aria-label': 'Learning style' },
    ...([1, 2, 3, 4] as StageId[]).map((id) =>
      h(
        'button',
        {
          type: 'button',
          class: 'chip' + (learnerStage() === id ? ' on' : ''),
          'aria-pressed': String(learnerStage() === id),
          style: learnerStage() === id ? { borderColor: STAGES[id].color, background: 'rgba(255,255,255,.12)' } : {},
          onclick: () => {
            p.stage = id;
            persist();
            sfx.click();
            go('profile');
          },
        },
        h('span', { 'aria-hidden': 'true' }, STAGES[id].icon + ' '),
        STAGES[id].name,
      ),
    ),
  );

  const pl = s.placement;
  const assumedN = ALL.filter((c) => assumed(c.id)).length;
  const placementPanel = h(
    'div',
    { class: 'panel placement-panel' },
    h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🧭 '), 'Starting point'),
    pl
      ? h(
          'div',
          { style: { fontSize: '.9rem' } },
          `Placement check on ${new Date(pl.at).toLocaleDateString()}: ${pl.asked} questions. Placement estimate: working around ${gradeLabel(Math.max(0, Math.min(12, Math.round(pl.level))))} (your selected grade is ${gradeLabel(p.grade)}). `,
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
    h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🪐 '), 'Review Orbit'),
    h(
      'div',
      { class: 'muted', style: { fontSize: '.9rem' } },
      fading
        ? `${fading} review${fading === 1 ? ' is' : 's are'} due. ${reviewBudget()} of ${DAILY_CAP} review questions left today.`
        : 'No reviews due. A review comes a day after a quest, then after 3, 7, 14 and 30 days. Getting it right on your own in a review is what makes an idea mastered.',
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
    h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '💾 '), 'Saves & explorers'),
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
      h('span', { html: avatarSvg(p.avatar, 'av'), 'aria-hidden': 'true' }),
      h('h1', null, p.name),
      h('div', { class: 'muted' }, `Level ${L.level} · ${s.xp} XP`),
      h('div', { class: 'bar', style: { margin: '10px 0' }, role: 'img', 'aria-label': `${Math.round(L.pct * 100)}% of the way to level ${L.level + 1}` }, h('i', { style: { width: `${L.pct * 100}%` } })),
      h('div', { class: 'res-stats', style: { margin: '8px 0 0' } }, h('div', null, h('b', null, String(totalStars)), h('small', null, 'Stars')), h('div', { title: STATE_INFO.mastered.desc }, h('b', null, String(masteredN)), h('small', null, 'Mastered')), h('div', null, h('b', null, String(s.stats.days.length)), h('small', null, 'Days'))),
      h(
        'div',
        { class: 'row wrap', style: { justifyContent: 'center', gap: '6px', marginTop: '12px' }, role: 'group', 'aria-label': 'Shape companion' },
        ...AVATARS.map((a, i) =>
          h('button', {
            type: 'button',
            class: 'icon-btn av-pick',
            style: { borderColor: i === p.avatar ? 'var(--accent-2)' : '' },
            'aria-label': a.name,
            'aria-pressed': String(i === p.avatar),
            html: avatarSvg(i),
            onclick: () => {
              p.avatar = i;
              persist();
              sfx.pop();
              go('profile');
              document.querySelectorAll<HTMLElement>('.screen-profile .av-pick')[i]?.focus();
            },
          }),
        ),
      ),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🧠 '), 'Learning style'),
      h('div', { class: 'stage-card', style: { '--sc': st.color } }, h('div', { class: 'big', 'aria-hidden': 'true' }, st.icon), h('div', null, h('h3', null, st.name), h('div', { style: { fontSize: '.88rem' } }, st.how), h('div', { class: 'faint', style: { fontSize: '.74rem', marginTop: '4px' } }, st.theory))),
      stageSel,
      h(
        'div',
        { class: 'row', style: { marginTop: '10px', gap: '8px' } },
        h('label', { class: 'faint', style: { fontSize: '.85rem' }, for: 'prof-grade' }, 'Selected grade:'),
        h(
          'select',
          {
            id: 'prof-grade',
            style: { background: 'var(--panel-solid)', color: 'var(--text)', border: '1px solid var(--line-2)', borderRadius: '8px', padding: '4px 8px' },
            onchange: (e: Event) => {
              p.grade = +(e.target as HTMLSelectElement).value;
              delete p.stage;
              persist();
              world.galaxy?.refreshStatus();
              go('profile');
              (document.getElementById('prof-grade') as HTMLElement | null)?.focus();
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
      h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '⚙️ '), 'Settings'),
      toggleRow('music', 'Music', 'Generative ambient soundtrack'),
      toggleRow('sfx', 'Sound effects', 'Synthesized game sounds'),
      toggleRow('voice', 'Read aloud', 'Narrates stories and questions (great for pre-readers)'),
      toggleRow('freeRoam', 'Free roam', 'Unlock every concept regardless of prerequisites'),
      toggleRow('motion', 'Effects & motion', 'Confetti, sparks and screen shake'),
      h('h3', { class: 'sec-title set-sub' }, 'Seeing and reading'),
      toggleRow('readable', 'Easy-to-read font', 'Atkinson Hyperlegible, a typeface made to tell letters apart'),
      choiceRow('contrast', 'High contrast', 'Solid panels, white text and clear edges', [['auto', 'Automatic'], ['on', 'On'], ['off', 'Off']], contrastWhy),
      choiceRow('graphics', 'Graphics', 'Low power draws fewer particles and no glow, for slower devices and longer battery', [['auto', 'Automatic'], ['full', 'Full'], ['low', 'Low power']], graphicsWhy),
    ),
    savesPanel,
  );

  // The learning record: what is mastered, practiced, being learned, and due for review.
  const group = (st: LearnState) => {
    const list = byState(st);
    const info = STATE_INFO[st];
    return h(
      'details',
      { class: 'lr-group', dataset: { state: st }, open: list.length <= 6 ? true : undefined },
      h('summary', null, h('span', { 'aria-hidden': 'true' }, info.icon + ' '), h('b', null, `${info.label} · ${list.length}`), h('span', { class: 'faint' }, ` — ${info.desc}`)),
      list.length
        ? h(
            'ul',
            { class: 'lr-list' },
            ...list
              .sort((a, b) => get(a.id)!.grade - get(b.id)!.grade || get(a.id)!.title.localeCompare(get(b.id)!.title))
              .map((x) => h('li', { dataset: { id: x.id } }, h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), go('lesson', x.id)) }, get(x.id)!.title), h('span', { class: 'faint' }, ` · ${learnLine(x.id)}${x.m.ev?.legacy ? ' · earlier progress' : ''}`))),
          )
        : h('div', { class: 'faint', style: { fontSize: '.85rem' } }, 'None yet.'),
    );
  };
  const recordPanel = h(
    'div',
    { class: 'panel learn-record' },
    h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '📒 '), 'Learning record'),
    h(
      'p',
      { class: 'muted', style: { fontSize: '.88rem', margin: '0 0 8px' } },
      'Stars and XP show how your quests went. This record shows what you can do: answers you got right on your own, and reviews on later days. ',
      dueN ? h('b', null, `${dueN} review${dueN === 1 ? '' : 's'} due now. `) : null,
      legacyN ? `${legacyN} idea${legacyN === 1 ? '' : 's'} come${legacyN === 1 ? 's' : ''} from earlier progress, from before this record was kept: a review confirms them.` : null,
    ),
    group('mastered'),
    group('practiced'),
    group('learning'),
  );

  // A column that scrolls on its own (on wide screens): focusable, so the keyboard can scroll it.
  const right = h(
    'div',
    { class: 'col scroll', style: { minHeight: 0 }, tabindex: 0, role: 'region', 'aria-label': 'Learning record, stars and badges' },
    recordPanel,
    h(
      'div',
      { class: 'panel' },
      h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🧬 '), 'Stars by strand and grade'),
      h('div', { class: 'row wrap', style: { alignItems: 'flex-start', gap: '20px' } }, h('div', { style: { flex: '1 1 300px' }, html: radar() }), h(
        'div',
        { class: 'grade-bars', style: { flex: '1 1 300px' } },
        ...REALMS.map((r) => {
          const g = gradeProgress(r.grade);
          return h('div', { class: 'gb' }, h('span', { style: { fontWeight: 800 } }, r.name), h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${g.pct * 100}%` } })), h('span', { class: 'faint', style: { textAlign: 'right' } }, `${g.done}/${g.total}`, h('span', { class: 'sr-only' }, ' with a star')));
        }),
      )),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🏅 '), `Badges · ${s.badges.length}/${BADGES.length}`),
      h(
        'ul',
        { class: 'badges' },
        ...BADGES.map((b) =>
          h('li', { class: 'badge' + (s.badges.includes(b.id) ? ' on' : '') }, h('div', { class: 'ic', 'aria-hidden': 'true' }, b.icon), h('div', { class: 'nm' }, b.name, h('span', { class: 'sr-only' }, s.badges.includes(b.id) ? ' (earned)' : ' (not yet)')), h('div', { class: 'ds' }, b.desc)),
        ),
      ),
    ),
  );
  root.classList.add('profile');
  root.append(top, h('div', { class: 'col scroll', style: { minHeight: 0 } }, left), right);
  const offDisplay = onDisplay(() => whys.forEach((f) => f()));
  return () => {
    top.destroy();
    offStorage();
    offDisplay();
  };
});
