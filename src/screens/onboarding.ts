import { h, clear } from '../core/dom';
import { announce, focusOn } from '../ui/a11y';
import { route, go } from '../app';
import { save, setProfile, persist, beginExplorer, cancelExplorer, explorers } from '../core/state';
import { cleanName } from '../core/book';
import { NAME_MAX } from '../core/save';
import { sfx } from '../core/audio';
import { say } from '../core/speech';
import { AVATARS, avatarSvg, mascotSvg } from '../ui/art';
import { STAGES, stageForGrade, REALMS, LENS_INFO, DOMAINS, gradeLabel } from '../data/meta';
import { firstLesson, get, lessonReason, prereqsToReview } from '../graph/graph';
import { reviewFirstBox } from '../ui/learning';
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
  (root, arg: { add?: boolean; lesson?: string } = {}) => {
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
    root.append(h('h1', { class: 'sr-only' }, 'Set up a new explorer'), card);

    const STEP_NAMES = ['Nickname and companion', 'Grade', 'Placement check', 'How the Atlas works'];
    const steps = () =>
      h(
        'div',
        { class: 'onb-steps', role: 'img', 'aria-label': `Step ${step + 1} of 4: ${STEP_NAMES[step]}` },
        ...[0, 1, 2, 3].map((i) => h('i', { class: i <= step ? 'on' : '' })),
      );

    /** A set of cards to pick one from: real radio buttons, so arrow keys move the choice. */
    const radios = <T,>(o: { name: string; label: string; cls: string; items: T[]; checked: (x: T) => boolean; pick: (x: T) => void; body: (x: T) => (Node | string)[]; style?: (x: T) => Record<string, string> }) => {
      const group = h('div', { class: o.cls, role: 'radiogroup', 'aria-label': o.label });
      const opts = o.items.map((x) => {
        const input = h('input', { type: 'radio', name: o.name, class: 'sr-only' }) as HTMLInputElement;
        input.checked = o.checked(x);
        const lab = h('label', { class: o.cls.replace('-grid', '-opt') + (input.checked ? ' on' : ''), style: o.style?.(x) }, input, ...o.body(x));
        input.onchange = () => {
          if (!input.checked) return;
          o.pick(x);
          opts.forEach(([l, i]) => l.classList.toggle('on', i.checked));
        };
        group.appendChild(lab);
        return [lab, input] as const;
      });
      return group;
    };

    const render = (focusStep = true) => {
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
        const grid = radios({
          name: 'onb-avatar',
          label: 'Shape companion',
          cls: 'avatar-grid',
          items: AVATARS.map((_, i) => i),
          checked: (i) => i === avatar,
          pick: (i) => ((avatar = i), sfx.pop()),
          body: (i) => [h('span', { html: avatarSvg(i), 'aria-hidden': 'true' }), h('small', null, AVATARS[i].name)],
        });
        card.append(
          h('div', { class: 'row', style: { gap: '16px' } }, h('span', { html: mascotSvg('mascot'), 'aria-hidden': 'true' }), h('div', null, h('h2', null, 'Welcome, explorer!'), h('p', { class: 'muted', style: { margin: 0 } }, "I'm Axi. I'll guide you through the Atlas, a galaxy where every star is a math idea. What should I call you?"))),
          input,
          h('p', { class: 'name-note faint', id: 'onb-name-note' }, h('span', { 'aria-hidden': 'true' }, '🔒 '), 'A nickname is all the Atlas keeps about you, so no full names, please.'),
          dup,
          h('h3', { class: 'sec-title', id: 'onb-companion' }, 'Choose your shape companion'),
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
        let stage = stageCard(STAGES[stageForGrade(grade)].id);
        const grid = radios({
          name: 'onb-grade',
          label: 'Grade or course',
          cls: 'grade-grid',
          items: REALMS,
          checked: (r) => r.grade === grade,
          pick: (r) => {
            grade = r.grade;
            sfx.pop();
            // The learning style follows the grade.
            const id = STAGES[stageForGrade(grade)].id;
            const next = stageCard(id);
            stage.replaceWith(next);
            stage = next;
            announce(`Your learning style: ${STAGES[id].name}`);
          },
          style: (r) => ({ '--sc': STAGES[stageForGrade(r.grade)].color }),
          body: (r) => {
            const label = r.grade === 0 ? 'K' : r.grade <= 8 ? String(r.grade) : r.short;
            const sub = r.grade <= 8 ? (r.grade === 0 ? 'age 5–6' : `age ${r.grade + 5}–${r.grade + 6}`) : r.name;
            const spoken = r.grade === 0 ? 'Kindergarten' : r.grade <= 8 ? `Grade ${r.grade}` : r.name;
            return [h('span', { 'aria-hidden': 'true' }, label), h('small', { 'aria-hidden': 'true' }, sub), h('span', { class: 'sr-only' }, `${spoken}, ${sub}`)];
          },
        });
        card.append(
          h('h2', null, 'Where are you on your journey?'),
          h('p', { class: 'muted', style: { margin: 0 } }, 'Pick your grade (or course). Everything up to it opens right away. Ideas beyond it unlock when you earn a star on what they build on, or when the placement check finds you already know it.'),
          grid,
          stage,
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
        const free = h('button', { type: 'button', class: 'switch' + (save().settings.freeRoam ? ' on' : ''), role: 'switch', 'aria-checked': String(save().settings.freeRoam), 'aria-labelledby': 'onb-free', 'aria-describedby': 'onb-free-d' }) as HTMLButtonElement;
        free.onclick = () => {
          save().settings.freeRoam = !save().settings.freeRoam;
          free.classList.toggle('on', save().settings.freeRoam);
          free.setAttribute('aria-checked', String(save().settings.freeRoam));
          sfx.click();
        };
        const how = (ic: string, t: string, d: string) => h('div', { class: 'rw-card', style: { alignItems: 'flex-start' } }, h('span', { class: 'ic', style: { fontSize: '1.6rem' }, 'aria-hidden': 'true' }, ic), h('div', null, h('b', null, t), h('div', { class: 'muted', style: { fontSize: '.88rem' } }, d)));
        // One lesson to start with, why, and what is worth a look first (graph.ts: firstLesson). The
        // profile was saved when the grade was chosen, so the pick goes by that grade and the placement.
        // A link that named a lesson (?lesson=g3-fracline) features that lesson instead.
        const asked = arg?.lesson ? get(arg.lesson) : undefined;
        const pick = asked ? { concept: asked, reason: `You opened a link to this lesson. ${lessonReason(asked)}`, review: prereqsToReview(asked.id) } : firstLesson();
        const featured = pick
          ? h(
              'div',
              { class: 'first-lesson', style: { '--dom': DOMAINS[pick.concept.domain].color } },
              h(
                'div',
                { class: 'row wrap', style: { gap: '6px' } },
                h('span', { class: 'tag', style: { '--c': '#7c9cff' } }, gradeLabel(pick.concept.grade)),
                h('span', { class: 'tag', style: { '--c': DOMAINS[pick.concept.domain].color } }, h('span', { 'aria-hidden': 'true' }, DOMAINS[pick.concept.domain].icon + ' '), DOMAINS[pick.concept.domain].short),
                h('span', { class: 'tag avail-tag' }, h('span', { 'aria-hidden': 'true' }, '✓ '), 'Available now'),
              ),
              h('h3', { class: 'fl-title' }, pick.concept.title),
              h('p', { class: 'fl-why' }, pick.reason),
              reviewFirstBox(pick.concept.id, { open: (id) => finish({ lesson: id }), path: (id) => finish({ path: id }) }),
              h('button', { class: 'btn btn-primary btn-lg fl-start', onclick: () => finish({ lesson: pick.concept.id }) }, `🚀 Start “${pick.concept.title}”`),
            )
          : null;
        card.append(
          h('h2', null, pick ? 'Your first lesson' : 'How the Atlas works'),
          featured ?? '',
          h(
            'details',
            { class: 'onb-how' },
            h('summary', null, 'How the Atlas works'),
            h(
              'div',
              { class: 'col', style: { margin: '10px 0' } },
              how('🌌', 'A galaxy of ideas', 'Kindergarten glows at the core and calculus at the rim. Each spiral arm is one strand of math. Lines show what each idea builds on.'),
              how('🔭', 'Many ways to understand', `Every concept has lenses: ${Object.values(LENS_INFO).map((l) => l.icon + ' ' + l.label).join(' · ')}. They are ordered for how you learn best.`),
              how('🎮', 'Quests, bosses & 3D', 'Play quests to earn stars and unlock new stars in the sky. A concept is mastered when you get it right on your own, and again in a review a day or more later.'),
              how('🧶', 'Big-idea threads', 'Follow one idea (equality, change, shape…) as it spirals from kindergarten to calculus.'),
            ),
          ),
          h('div', { class: 'toggle-row' }, h('div', null, h('b', { id: 'onb-free' }, 'Free roam'), h('small', { id: 'onb-free-d' }, 'Unlock every concept now (for teachers, parents and the curious)')), free),
          h(
            'div',
            { class: 'onb-foot' },
            h('button', { class: 'btn', onclick: () => ((step = 2), render()) }, '← Back'),
            h('button', { class: pick ? 'btn btn-lg' : 'btn btn-primary btn-lg', onclick: () => finish() }, '🌌 Enter the Atlas'),
          ),
        );
      }
      // A new step: keyboard and screen-reader users continue from its heading (the nickname box takes focus itself).
      if (focusStep && step !== 0) focusOn(card.querySelector('h2'));
    };

    function stageCard(id: StageId) {
      const st = STAGES[id];
      return h(
        'div',
        { class: 'stage-card', style: { '--sc': st.color } },
        h('div', { class: 'big', 'aria-hidden': 'true' }, st.icon),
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

    /** Leave onboarding: into the featured lesson, to its full path in the Atlas, or to the Atlas. */
    function finish(to: { lesson?: string; path?: string } = {}) {
      sfx.select();
      commitProfile();
      if (to.lesson) go('lesson', to.lesson);
      else if (to.path) go('atlas', { focus: to.path, path: to.path });
      else go('atlas', { tutorial: true });
    }

    render(false);
    return () => {
      stopPlacement?.();
      // Left before the grade step: nothing was saved, so whoever played last is back.
      if (!committed) cancelExplorer();
    };
  },
);
