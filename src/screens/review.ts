/**
 * Review Orbit: a short daily round of about 5 interleaved questions from
 * fading stars (at most 10 a day). A right answer restores the star and moves
 * its next review further out (1 → 3 → 7 → 14 → 30 days); a miss brings it
 * back tomorrow. Stars are never taken away.
 */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { announce, focusOn, noRepeat } from '../ui/a11y';
import { md } from '../core/markup';
import { sfx } from '../core/audio';
import { say, hush } from '../core/speech';
import { addXP, learnerStage, persist, save } from '../core/state';
import { confetti, sparksAt } from '../core/fx';
import { Rng } from '../core/rng';
import { hud } from '../ui/hud';
import { get } from '../graph/graph';
import { DOMAINS, STAGES } from '../data/meta';
import { renderProblem, answerText, spokenPrompt, type ProblemView, type Given } from '../challenges/render';
import { misconceptionFor, misNote, explainBlock, answerReveal } from '../challenges/feedback';
import { loopKind, runCorrection } from '../challenges/correction';
import { devSeed, makeProblem } from './challenge';
import { orbitPlan, recordProblem, reviewAnswer, reviewBudget, fadingStars } from '../game/mastery';
import { conceptChip } from './atlas';
import { world } from '../world';
import { learnTag } from '../ui/learning';
import type { Level, Problem } from '../data/types';

const LEVEL: Level = 2;
const XP_EACH = 8;

route('review', 'dim', (root) => {
  const st = STAGES[learnerStage()];
  const plan = orbitPlan();
  const rng = new Rng(devSeed());
  const seen = new Set<string>();
  const results: boolean[] = [];
  const missed = new Set<string>();
  let i = 0;
  let view: ProblemView | null = null;
  /** The correction loop after a wrong hands-on answer, while it runs. */
  let loop: { destroy(): void } | null = null;
  let hinted = false;

  const top = hud({ back: { label: 'Atlas', onClick: () => go('atlas') } });
  const track = h('div', { class: 'track', 'aria-hidden': 'true' });
  const area = h('div', { class: 'rev-area' });
  const head = h('div', { class: 'chal-top panel' }, h('span', { class: 'tag', style: { '--c': '#fcd34d' } }, '🪐 Review Orbit'), track);
  const wrap = h('div', { class: 'chal rev', style: { '--dom': '#fcd34d' } }, h('h1', { class: 'sr-only' }, 'Review Orbit'), head, area);
  root.append(top, wrap);

  function renderTrack() {
    clear(track);
    const pct = (k: number) => (k / Math.max(1, plan.length)) * 100;
    track.append(h('div', { class: 'rail' }), h('div', { class: 'fill', style: { width: pct(i) + '%' } }));
    for (let k = 0; k < plan.length; k++) track.appendChild(h('div', { class: 'pip ' + (results[k] === true ? 'ok' : results[k] === false ? 'bad' : ''), style: { left: pct(k + 0.5) + '%' } }));
    track.appendChild(h('div', { class: 'goal' }, '🪐'));
  }

  function next() {
    view?.destroy();
    loop?.destroy();
    loop = null;
    clear(area);
    if (i >= plan.length) return end();
    const c = get(plan[i])!;
    const dom = DOMAINS[c.domain];
    hinted = false;
    const p = makeProblem(c, rng, LEVEL, seen);
    view = renderProblem(p, {
      onAnswer: (ok, given) => answered(c.id, ok, p, given),
      stage: st.id,
      label: `${dom.icon} ${c.title} · ${i + 1} of ${plan.length}`,
      color: dom.color,
      onSay: () => say(spokenPrompt(p, st.id), true),
    });
    view.el.dataset.concept = c.id;
    area.appendChild(view.el);
    if (p.hint) {
      const hint = h('button', { class: 'btn btn-sm hint-btn', style: { alignSelf: 'center' } }, '💡 Hint');
      hint.onclick = () => {
        sfx.click();
        const text = h('div', { class: 'hint-text', html: md('💡 ' + p.hint!) });
        hint.replaceWith(text);
        focusOn(text);
        hinted = true;
        if (st.voice) say(p.hint!);
      };
      view.el.appendChild(hint);
    }
    renderTrack();
    view.focus();
    if (st.voice) say(spokenPrompt(p, st.id));
  }

  function answered(id: string, ok: boolean, p: Problem, given: Given) {
    hush();
    recordProblem(id, p, ok, { level: LEVEL, source: 'review', help: hinted ? 'hint' : 'none' });
    reviewAnswer(id, ok);
    results[i] = ok;
    if (!ok) missed.add(id);
    i++;
    renderTrack();
    const mis = ok ? null : misconceptionFor(p, given);
    const c = get(id)!;
    if (!ok && loopKind(p)) {
      // A fraction placed or a clock set wrong: fix it with a guided model, then one like it alone.
      // The review has already counted the miss (this star comes back tomorrow).
      sfx.wrong();
      loop = runCorrection(p, given, rng, {
        area,
        stage: st.id,
        color: DOMAINS[c.domain].color,
        record: (q, right, help) => recordProblem(id, q, right, { level: LEVEL, source: 'review', help }),
        revealFirst: () => view?.reveal(),
        speak: st.voice ? (t) => say(t) : undefined,
        doneLabel: i >= plan.length ? 'See your orbit →' : 'Next →',
        onDone: () => next(),
      });
      return;
    }
    if (ok) {
      sfx.correct(results.filter(Boolean).length);
      if (view) sparksAt(view.el, '#fcd34d', 26);
    } else sfx.wrong();
    const cont = noRepeat(h('button', { class: 'btn btn-primary' }, i >= plan.length ? 'See your orbit →' : 'Next →'));
    cont.onclick = () => (sfx.click(), next());
    area.appendChild(
      h(
        'div',
        { class: 'feedback panel ' + (ok ? 'ok' : 'no') },
        h('div', { class: 'big', 'aria-hidden': 'true' }, ok ? '🌟' : '🤔'),
        h(
          'div',
          { class: 'msg' },
          h('b', null, ok ? `“${c.title}” shines again!` : 'Not quite. This star will come back tomorrow.'),
          // The learning record after this review: a right answer alone, when due, makes practice mastered.
          h('div', { class: 'rev-learn' }, learnTag(id)),
          !ok ? answerReveal(p) : null,
          mis ? misNote(mis) : null,
          p.explain ? explainBlock(p.explain) : null,
        ),
        cont,
      ),
    );
    const ans = answerText(p).startsWith('<') ? 'shown on screen' : answerText(p);
    if (st.voice) say(ok ? `${c.title} shines again!` : [mis?.say, `The answer is ${ans}.`, p.explain].filter(Boolean).join(' '));
    setTimeout(() => cont.focus(), 50);
    announce(ok ? `Correct! ${c.title} shines again.` : `Not quite. The answer is ${ans}. This star comes back tomorrow.`);
  }

  function end() {
    world.galaxy?.refreshStatus();
    const right = results.filter(Boolean).length;
    const concepts = [...new Set(plan)];
    const restored = concepts.filter((id) => !missed.has(id));
    const s = save();
    s.stats.correct += right;
    s.stats.answered += results.length;
    persist();
    const xp = right * XP_EACH;
    if (xp) addXP(xp);
    if (restored.length) confetti();
    const more = orbitPlan().length > 0;
    const left = reviewBudget();
    const chipRow = (ids: string[]) => h('div', { class: 'chips', style: { justifyContent: 'center' } }, ...ids.map((id) => conceptChip(id, (x) => go('lesson', x))));
    const card = h(
      'div',
      { class: 'res-card panel scroll rev-done' },
      h('h2', null, restored.length === concepts.length ? 'Every star shines!' : 'Orbit complete'),
      h('div', { style: { fontSize: '3.4rem', margin: '10px 0' }, 'aria-hidden': 'true' }, '🪐'),
      h('p', { class: 'muted' }, `You answered ${right} of ${results.length} right and earned ${xp} XP. Each review makes a memory last longer: the next one waits days, then weeks.`),
      restored.length ? h('div', { class: 'unlocks' }, h('h3', null, `🌟 Restored`), chipRow(restored)) : null,
      missed.size ? h('div', { class: 'unlocks' }, h('h3', null, '🔁 Back tomorrow'), chipRow([...missed])) : null,
      h('p', { class: 'faint', style: { fontSize: '.85rem' } }, left ? `${left} review question${left === 1 ? '' : 's'} left today.` : 'That is all the reviewing for today. Come back tomorrow!'),
      h(
        'div',
        { class: 'res-actions' },
        more ? h('button', { class: 'btn', onclick: () => (sfx.click(), go('review')) }, '🪐 Another orbit') : null,
        h('button', { class: 'btn btn-primary', onclick: () => (sfx.whoosh(), go('atlas')) }, '🌌 Atlas'),
      ),
    );
    clear(area);
    head.remove();
    area.appendChild(card);
    focusOn(card.querySelector('h2'));
    if (st.voice) say(`Orbit complete! You answered ${right} of ${results.length} right.`);
  }

  if (!plan.length) {
    const fading = fadingStars().length;
    area.appendChild(
      h(
        'div',
        { class: 'res-card panel rev-done' },
        h('h2', null, fading ? 'Done for today' : 'All stars are bright'),
        h('div', { style: { fontSize: '3.4rem', margin: '10px 0' }, 'aria-hidden': 'true' }, fading ? '🌙' : '✨'),
        h('p', { class: 'muted' }, fading ? `You reviewed the most stars allowed for one day. ${fading} more will wait until tomorrow.` : 'Nothing is fading right now. Stars you earn start to dim after a day; come back then to keep them bright.'),
        h('div', { class: 'res-actions' }, h('button', { class: 'btn btn-primary', onclick: () => go('atlas') }, '🌌 Atlas')),
      ),
    );
    head.remove();
  } else {
    sfx.setMood('quest');
    next();
  }
  return () => {
    view?.destroy();
    top.destroy();
    sfx.setMood('calm');
  };
});
