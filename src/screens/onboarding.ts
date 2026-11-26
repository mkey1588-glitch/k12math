import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { save, setProfile, persist, beginExplorer, cancelExplorer, explorers } from '../core/state';
import { cleanName } from '../core/book';
import { NAME_MAX } from '../core/save';
import { sfx } from '../core/audio';
import { say } from '../core/speech';
import { AVATARS, avatarSvg, mascotSvg } from '../ui/art';
import { STAGES, stageForGrade, REALMS, LENS_INFO } from '../data/meta';
import { mountPlacement } from './placement';
import type { StageId } from '../data/types';

/**
 * Onboarding a new explorer: nickname and companion → grade → placement
 * check (optional) → how the Atlas works. Explorers already on the device are
 * left as they are. The new explorer is saved when they leave the grade step,
 * so the placement check can read the grade and record what it finds;
 * cancelling before that saves nothing.
 */
route(
  'onboarding',
  'dim',
  (root) => {
    root.classList.add('onb');
    const others = explorers();
    beginExplorer();
    let name = '';
    let avatar = Math.floor(Math.random() * AVATARS.length);
    let grade = 3;
    let step = 0;
    let committed = false;
    let stopPlacement: (() => void) | null = null;
    const card = h('div', { class: 'onb-card panel scroll' });
    root.appendChild(card);

    const steps = () => h('div', { class: 'onb-steps' }, ...[0, 1, 2, 3].map((i) => h('i', { class: i <= step ? 'on' : '' })));

    const render = () => {
      stopPlacement?.();
      stopPlacement = null;
      clear(card);
      card.appendChild(steps());
      if (step === 0) {
        const input = h('input', {
          class: 'name-input',
          placeholder: 'Type a nickname…',
          maxlength: NAME_MAX,
          value: name,
          autocomplete: 'off',
          'aria-label': 'Explorer nickname',
          'aria-describedby': 'onb-name-note',
        }) as HTMLInputElement;
        const dup = h('p', { class: 'name-dup', role: 'status' });
        const checkDup = () => {
          const n = name.trim().toLowerCase();
          const taken = n && others.find((x) => x.name.toLowerCase() === n);
          dup.textContent = taken ? `Another explorer here is called ${taken.name}. A different nickname makes it easy to tell you apart.` : '';
        };
        input.oninput = () => ((name = input.value), checkDup());
        input.onkeydown = (e) => e.key === 'Enter' && next();
        checkDup();
        const grid = h('div', { class: 'avatar-grid' });
        AVATARS.forEach((a, i) => {
          const opt = h('div', { class: 'avatar-opt' + (i === avatar ? ' on' : ''), onclick: () => ((avatar = i), sfx.pop(), render()) }, h('span', { html: avatarSvg(i) }), h('small', null, a.name));
          grid.appendChild(opt);
        });
        card.append(
          h('div', { class: 'row', style: { gap: '16px' } }, h('span', { html: mascotSvg('mascot') }), h('div', null, h('h2', null, 'Welcome, explorer!'), h('p', { class: 'muted', style: { margin: 0 } }, "I'm Axi. I'll guide you through the Atlas, a galaxy where every star is a math idea. What should I call you?"))),
          input,
          h('p', { class: 'name-note faint', id: 'onb-name-note' }, '🔒 A nickname is all the Atlas keeps about you, so no full names, please.'),
          dup,
          h('h4', { class: 'sec-title' }, 'Choose your shape companion'),
          grid,
          h(
            'div',
            { class: 'onb-foot' },
            others.length && !committed ? h('button', { class: 'btn', onclick: () => (sfx.click(), go('title')) }, '← Cancel') : h('span'),
            h('button', { class: 'btn btn-primary', onclick: next }, 'Next →'),
          ),
        );
        setTimeout(() => input.focus(), 50);
      } else if (step === 1) {
        const grid = h('div', { class: 'grade-grid' });
        REALMS.forEach((r) => {
          const st = STAGES[stageForGrade(r.grade)];
          const label = r.grade === 0 ? 'K' : r.grade <= 8 ? String(r.grade) : r.short;
          const sub = r.grade <= 8 ? (r.grade === 0 ? 'age 5–6' : `age ${r.grade + 5}–${r.grade + 6}`) : r.name;
          grid.appendChild(
            h('div', { class: 'grade-opt' + (grade === r.grade ? ' on' : ''), style: { '--sc': st.color }, onclick: () => ((grade = r.grade), sfx.pop(), render()) }, label, h('small', null, sub)),
          );
        });
        const st = STAGES[stageForGrade(grade)];
        card.append(
          h('h2', null, 'Where are you on your journey?'),
          h('p', { class: 'muted', style: { margin: 0 } }, 'Pick your grade (or course). Everything up to it opens right away. Ideas beyond it unlock as you master what they build on.'),
          grid,
          stageCard(st.id),
          h('div', { class: 'onb-foot' }, h('button', { class: 'btn', onclick: () => ((step = 0), render()) }, '← Back'), h('button', { class: 'btn btn-primary', onclick: next }, 'Next →')),
        );
      } else if (step === 2) {
        // Optional placement check: skip it, or answer 10–15 questions so the Atlas starts in the right place.
        const host = h('div');
        card.appendChild(host);
        stopPlacement = mountPlacement(host, {
          back: () => ((step = 1), render()),
          skipLabel: 'Skip for now',
          onDone: () => ((step = 3), render()),
        });
      } else {
        const free = h('button', { class: 'switch' + (save().settings.freeRoam ? ' on' : '') }) as HTMLButtonElement;
        free.onclick = () => {
          save().settings.freeRoam = !save().settings.freeRoam;
          free.classList.toggle('on', save().settings.freeRoam);
          sfx.click();
        };
        const how = (ic: string, t: string, d: string) => h('div', { class: 'rw-card', style: { alignItems: 'flex-start' } }, h('span', { class: 'ic', style: { fontSize: '1.6rem' } }, ic), h('div', null, h('b', null, t), h('div', { class: 'muted', style: { fontSize: '.88rem' } }, d)));
        card.append(
          h('h2', null, 'How the Atlas works'),
          h(
            'div',
            { class: 'col', style: { margin: '14px 0' } },
            how('🌌', 'A galaxy of ideas', 'Kindergarten glows at the core and calculus at the rim. Each spiral arm is one strand of math. Lines show what each idea builds on.'),
            how('🔭', 'Many ways to understand', `Every concept has lenses: ${Object.values(LENS_INFO).map((l) => l.icon + ' ' + l.label).join(' · ')}. They are ordered for how you learn best.`),
            how('🎮', 'Quests, bosses & 3D', 'Play quests to earn stars and unlock new stars in the sky. Beat realm bosses and explore interactive animations and 3D models.'),
            how('🧶', 'Big-idea threads', 'Follow one idea (equality, change, shape…) as it spirals from kindergarten to calculus.'),
          ),
          h('div', { class: 'toggle-row' }, h('div', null, h('b', null, 'Free roam'), h('small', null, 'Unlock every concept now (for teachers, parents and the curious)')), free),
          h(
            'div',
            { class: 'onb-foot' },
            h('button', { class: 'btn', onclick: () => ((step = 2), render()) }, '← Back'),
            h('button', { class: 'btn btn-primary btn-lg', onclick: finish }, '🚀 Enter the Atlas'),
          ),
        );
      }
    };

    function stageCard(id: StageId) {
      const st = STAGES[id];
      return h(
        'div',
        { class: 'stage-card', style: { '--sc': st.color } },
        h('div', { class: 'big' }, st.icon),
        h(
          'div',
          null,
          h('h3', null, `Your learning style: ${st.name}`, h('span', { class: 'faint', style: { fontWeight: 600, fontSize: '.85rem' } }, `  · ages ${st.ages}`)),
          h('div', { style: { fontSize: '.92rem', marginTop: '4px' } }, st.desc, ' ', st.how),
          h('div', { class: 'faint', style: { fontSize: '.76rem', marginTop: '6px' } }, st.theory),
        ),
      );
    }

    function next() {
      sfx.click();
      if (step === 0 && !name.trim()) name = AVATARS[avatar].name + ' Explorer';
      if (step === 1) commitProfile();
      step++;
      render();
      if (step === 1) say('What grade are you in?');
    }

    /** Save the profile: the first time, this adds the new explorer to the device. Safe to repeat. */
    function commitProfile() {
      committed = true;
      setProfile({ name: cleanName(name), avatar, grade });
      save().settings.voice = stageForGrade(grade) === 1;
      persist();
    }

    function finish() {
      sfx.select();
      commitProfile();
      go('atlas', { tutorial: true });
    }

    render();
    return () => {
      stopPlacement?.();
      // Left before the grade step: nothing was saved, so whoever played last is back.
      if (!committed) cancelExplorer();
    };
  },
);
