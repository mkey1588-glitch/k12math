/** Quest & Blitz: adaptive game-based challenge runs. */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { announce, dialogOpen, focusOn, noRepeat } from '../ui/a11y';
import { md } from '../core/markup';
import { sfx } from '../core/audio';
import { say, hush } from '../core/speech';
import { learnerStage, stars, save, noteRecent } from '../core/state';
import { confetti, sparksAt, floatText, shake } from '../core/fx';
import { Rng } from '../core/rng';
import { hud } from '../ui/hud';
import { avatarSvg } from '../ui/art';
import { modal } from '../ui/overlay';
import { get } from '../graph/graph';
import { DOMAINS, STAGES, LENS_INFO } from '../data/meta';
import { useRng } from '../challenges/problem';
import { renderProblem, answerText, answerHtml, problemKey, spokenPrompt, type ProblemView, type Given } from '../challenges/render';
import { misconceptionFor, misNote, explainBlock, answerReveal } from '../challenges/feedback';
import { loopKind, runCorrection } from '../challenges/correction';
import { timeFactor } from '../challenges/check';
import { recordRun } from '../game/progression';
import { recordProblem } from '../game/mastery';
import { orderedLenses } from './lesson';
import type { Level, Problem, Concept } from '../data/types';

const PRAISE = ['Brilliant!', 'Nailed it!', 'Superb!', 'Yes!', 'Spot on!', 'Stellar!', 'Excellent!', 'Genius move!'];
const ENCOURAGE = ['Not quite, but you are learning!', 'Close. Let us look again.', 'Mistakes help your brain grow.', 'Good try! Here is the idea:'];

/** Kinds quick enough for a 60-second Blitz round (widgets, graphs and ordering are not). */
const FAST = new Set<Problem['kind']>(['mc', 'num', 'place', 'expr']);

/**
 * A new problem for a concept, never one already seen this run. With `fast`
 * (Blitz) the generator is asked again when it offers a slow hands-on kind.
 * Dev builds can force a kind (`window.__axiomKind`, used by e2e tests).
 */
export function makeProblem(c: Concept, rng: Rng, level: Level, seen: Set<string>, o: { fast?: boolean } = {}): Problem {
  useRng(rng);
  const want: string | undefined = import.meta.env.DEV ? (window as any).__axiomKind : undefined;
  const fits = (q: Problem) => (!want || q.kind === want) && (!o.fast || FAST.has(q.kind));
  let p = c.gen(rng, level);
  for (let i = 0; i < (want ? 80 : 10); i++) {
    const key = problemKey(p);
    if (!seen.has(key) && fits(p)) {
      seen.add(key);
      break;
    }
    p = c.gen(rng, level);
  }
  return p;
}

/**
 * Dev builds only: `window.__axiomSeed` (a number) seeds a run's questions,
 * so a browser test can count on a given question (e2e/mobile.spec.ts,
 * e2e/names.spec.ts). The Review Orbit uses it too.
 * Production runs are always random.
 */
export function devSeed(): number | undefined {
  const s = import.meta.env.DEV ? (window as any).__axiomSeed : undefined;
  return typeof s === 'number' && Number.isFinite(s) ? s : undefined;
}

export function anotherWayModal(c: Concept, used: Set<string>) {
  const lenses = orderedLenses(c);
  const L = lenses.find((l) => !used.has(l.kind)) ?? lenses[0];
  used.add(L.kind);
  const info = LENS_INFO[L.kind];
  modal(
    h(
      'div',
      null,
      h('span', { class: 'tag', style: { '--c': DOMAINS[c.domain].color } }, `${info.icon} ${info.label}`),
      h('h2', { style: { marginTop: '10px' } }, L.title),
      h('div', { class: 'lens-body', html: md(L.text) }),
      h('div', { class: 'faint', style: { fontSize: '.82rem', marginTop: '10px' } }, 'Seeing an idea in a different way is one of the best ways to understand it.'),
    ),
  );
}

route('challenge', 'dim', (root, arg: { id: string; mode: 'quest' | 'blitz' }) => {
  const c = get(arg.id)!;
  const stageId = learnerStage();
  const st = STAGES[stageId];
  const dom = DOMAINS[c.domain];
  const blitz = arg.mode === 'blitz';
  const total = blitz ? 999 : st.runLength;
  const s0 = stars(c.id);
  let level: Level = (s0 >= 2 ? 3 : s0 >= 1 ? 2 : 1) as Level;
  const startLevel = level;
  const maxHearts = stageId === 1 ? 5 : 3;
  let hearts = maxHearts;
  let idx = 0;
  let correct = 0;
  let combo = 0;
  let bestCombo = 0;
  let score = 0;
  let streak = 0;
  let view: ProblemView | null = null;
  /** The correction loop after a wrong hands-on answer, while it runs. */
  let loop: { destroy(): void } | null = null;
  let qStart = 0;
  let blitzEnd = 0;
  let timer = 0;
  let over = false;
  /** The hint was opened for the problem on screen (a right answer then counts as weaker evidence). */
  let hinted = false;
  /** How much longer than a multiple-choice question the problem on screen takes (`timeFactor`). */
  let curFactor = 1;
  const rng = new Rng(devSeed());
  const seen = new Set<string>();
  const usedLenses = new Set<string>();
  const results: boolean[] = [];

  const top = hud({ back: { label: 'Lesson', onClick: () => go('lesson', c.id) } });
  const heartsEl = h('div', { class: 'hearts', title: 'Hearts', role: 'img' });
  const track = h('div', { class: 'track', 'aria-hidden': 'true' });
  const comboEl = h('div', { class: 'combo' });
  const scoreEl = h('div', { class: 'score' });
  const levelEl = h('span', { class: 'tag', style: { '--c': dom.color } });
  const bar = h('i', null);
  const timerBar = h('div', { class: 'timer-bar', 'aria-hidden': 'true' }, bar);
  /** Seconds of Blitz left that have been said out loud (30 and 10). */
  const told = new Set<number>();
  const stageArea = h('div', { style: { width: 'min(980px,100%)', flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '12px' } });
  const chal = h(
    'div',
    { class: 'chal', style: { '--dom': dom.color } },
    h('h1', { class: 'sr-only' }, `${blitz ? 'Blitz' : 'Quest'}: ${c.title}`),
    h('div', { class: 'chal-top panel', role: 'group', 'aria-label': blitz ? 'Blitz status' : 'Quest status' }, blitz ? h('span', { class: 'tag', style: { '--c': '#fbbf24' } }, '⚡ BLITZ') : heartsEl, track, levelEl, comboEl, scoreEl),
    st.timed || blitz ? timerBar : null,
    stageArea,
  );
  root.append(top, chal);

  function renderTop() {
    clear(heartsEl);
    for (let i = 0; i < maxHearts; i++) heartsEl.appendChild(h('span', { class: i < hearts ? '' : 'lost' }, '❤️'));
    heartsEl.setAttribute('aria-label', `${hearts} of ${maxHearts} hearts left`);
    clear(track);
    if (blitz) {
      track.append(h('div', { class: 'rail' }), h('div', { class: 'fill', style: { width: '100%' } }));
      const secs = Math.max(0, Math.ceil((blitzEnd - performance.now()) / 1000));
      track.appendChild(h('div', { class: 'goal', style: { right: '0', fontFamily: 'var(--font-display)', fontSize: '1.2rem', top: '2px' } }, `⏱ ${secs}s`));
    } else {
      const pct = (i: number) => (i / total) * 100;
      track.append(h('div', { class: 'rail' }), h('div', { class: 'fill', style: { width: pct(idx) + '%' } }));
      for (let i = 0; i < total; i++) track.appendChild(h('div', { class: 'pip ' + (results[i] === true ? 'ok' : results[i] === false ? 'bad' : ''), style: { left: pct(i + 0.5) + '%' } }));
      track.appendChild(h('div', { class: 'runner', style: { left: pct(idx) + '%' }, html: avatarSvg(save().profile?.avatar ?? 0) }));
      track.appendChild(h('div', { class: 'goal' }, '💎'));
    }
    levelEl.textContent = `LV ${level}`;
    levelEl.title = 'Difficulty adapts to you: 3 in a row levels up';
    levelEl.setAttribute('aria-label', `Difficulty level ${level} of 3`);
    comboEl.className = 'combo' + (combo >= 5 ? ' hot' : '');
    comboEl.innerHTML = combo >= 2 ? `<span class="x" aria-hidden="true">${combo}×</span><span class="sr-only">${combo} in a row</span> combo` : '<span class="faint">combo</span>';
    scoreEl.innerHTML = `<span class="sr-only">Score </span>${score}`;
  }

  function next() {
    if (over) return;
    if (!blitz && (idx >= total || hearts <= 0)) return end();
    clear(stageArea);
    view?.destroy();
    loop?.destroy();
    loop = null;
    hinted = false;
    const p = makeProblem(c, rng, level, seen, { fast: blitz });
    curFactor = timeFactor(p);
    const label = blitz ? `Blitz · ${correct} correct` : `Question ${idx + 1} of ${total}`;
    view = renderProblem(p, { onAnswer: (ok, given) => answered(ok, p, given), stage: stageId, label, color: dom.color, onSay: () => say(spokenPrompt(p, stageId), true) });
    stageArea.appendChild(view.el);
    if (p.hint && !blitz) {
      const hint = h('button', { class: 'btn btn-sm hint-btn', style: { alignSelf: 'center' } }, '💡 Hint');
      hint.onclick = () => {
        sfx.click();
        const text = h('div', { class: 'hint-text', html: md('💡 ' + p.hint!) });
        hint.replaceWith(text);
        // The button is gone: keyboard focus moves to the hint itself, which a screen reader then reads.
        focusOn(text);
        hinted = true;
        combo = Math.max(0, combo - 1);
        renderTop();
        if (st.voice) say(p.hint!);
      };
      view.el.appendChild(hint);
    }
    qStart = performance.now();
    renderTop();
    // Keyboard and screen-reader users start at the new question.
    view.focus();
    if (st.voice) say(spokenPrompt(p, stageId));
  }

  function answered(ok: boolean, p: Problem, given: Given) {
    hush();
    recordProblem(c.id, p, ok, { level, source: blitz ? 'blitz' : 'quest', help: hinted ? 'hint' : 'none' });
    const mis = ok ? null : misconceptionFor(p, given);
    // Hands-on answers take longer, so the speed bonus allows them more time.
    const secs = (performance.now() - qStart) / 1000 / timeFactor(p);
    results[idx] = ok;
    if (ok) {
      correct++;
      combo++;
      streak++;
      bestCombo = Math.max(bestCombo, combo);
      const speed = st.timed ? Math.max(0, Math.round(50 - secs * 2)) : 20;
      const gained = Math.round((100 + speed) * (1 + combo * 0.1) * (0.75 + level * 0.25));
      score += gained;
      sfx.correct(combo);
      if (view) {
        sparksAt(view.el, dom.color, 30);
        const r = view.el.getBoundingClientRect();
        floatText(`+${gained}`, r.left + r.width / 2, r.top + 40, '#fcd34d');
      }
      if (streak >= 3 && level < 3) {
        level = (level + 1) as Level;
        streak = 0;
        floatText('LEVEL UP ▲', innerWidth / 2, 150, '#22d3ee');
      }
    } else {
      combo = 0;
      streak = 0;
      if (!blitz) hearts--;
      sfx.wrong();
      shake(chal);
      if (level > 1) level = (level - 1) as Level;
    }
    idx++;
    renderTop();
    // What a screen reader hears: right or not, the answer, and what changed (hearts, combo).
    const status = ok ? (combo >= 2 ? `${combo} in a row.` : '') : blitz ? '' : hearts > 0 ? `${hearts} heart${hearts === 1 ? '' : 's'} left.` : 'No hearts left.';
    if (blitz) {
      if (!ok) stageArea.appendChild(h('div', { class: 'feedback panel no' }, h('div', { class: 'big', 'aria-hidden': 'true' }, '❌'), h('div', { class: 'msg', html: `<b>Answer:</b> ${answerHtml(p)}` })));
      announce(ok ? `Right! ${status}` : `Not quite. The answer is ${answerText(p).startsWith('<') ? 'shown on screen' : answerText(p)}.`);
      setTimeout(next, ok ? 450 : 1300);
      return;
    }
    const doneLabel = idx >= total || hearts <= 0 ? 'See results →' : 'Next →';
    if (!ok && loopKind(p)) {
      // A fraction placed or a clock set wrong: the first try stays, and the learner fixes it
      // with a guided model, then answers one like it alone (challenges/correction.ts).
      if (status) announce(status);
      loop = runCorrection(p, given, rng, {
        area: stageArea,
        stage: stageId,
        color: dom.color,
        record: (q, right, help) => recordProblem(c.id, q, right, { level, source: 'quest', help }),
        revealFirst: () => view?.reveal(),
        speak: st.voice ? (t) => say(t) : undefined,
        doneLabel,
        onDone: () => next(),
      });
      return;
    }
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    const enc = ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)];
    const cont = h('button', { class: 'btn btn-primary' }, doneLabel);
    const fb = h(
      'div',
      { class: 'feedback panel ' + (ok ? 'ok' : 'no') },
      h('div', { class: 'big', 'aria-hidden': 'true' }, ok ? (combo >= 5 ? '🔥' : '✨') : '🤔'),
      h(
        'div',
        { class: 'msg' },
        h('b', null, ok ? praise : enc),
        !ok ? answerReveal(p) : null,
        mis ? misNote(mis) : null,
        p.explain ? explainBlock(p.explain) : null,
      ),
      !ok ? h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), anotherWayModal(c, usedLenses)) }, '🔭 See it another way') : null,
      cont,
    );
    // A held Enter (the key that checked the answer) does not press Next too.
    noRepeat(cont).onclick = () => (sfx.click(), next());
    stageArea.appendChild(fb);
    const shown = answerText(p).startsWith('<') ? 'shown on screen' : answerText(p);
    announce(ok ? `Correct! ${praise} ${status}` : `Not quite. The answer is ${shown}. ${status} The explanation is above the Next button.`);
    if (st.voice) {
      // Explorers hear the whole lesson of a miss: what went wrong, the answer, and how to get it.
      const ans = answerText(p).startsWith('<') ? 'shown on screen' : answerText(p);
      say(ok ? praise : [enc, mis?.say, `The answer is ${ans}.`, p.explain].filter(Boolean).join(' '));
    }
    setTimeout(() => cont.focus(), 50);
  }

  function end() {
    if (over) return;
    over = true;
    clearInterval(timer);
    view?.destroy();
    loop?.destroy();
    const failed = !blitz && hearts <= 0;
    const outcome = recordRun({ id: c.id, mode: arg.mode, correct, total: blitz ? Math.max(1, idx) : total, failed, bestCombo, level: startLevel });
    if (!failed && outcome.stars >= 1) confetti();
    go('results', { id: c.id, mode: arg.mode, outcome, correct, answered: idx, total: blitz ? idx : total, failed, bestCombo, score });
  }

  timer = window.setInterval(() => {
    if (blitz) {
      const left = blitzEnd - performance.now();
      bar.style.width = Math.max(0, (left / 60000) * 100) + '%';
      renderTop();
      for (const sec of [30, 10]) {
        if (left <= sec * 1000 && left > 0 && !told.has(sec)) {
          told.add(sec);
          announce(`${sec} seconds left`);
        }
      }
      if (left <= 0) end();
    } else if (st.timed) {
      const el = (performance.now() - qStart) / 1000;
      bar.style.width = Math.max(0, 100 - (el / (25 * (curFactor || 1))) * 100) + '%';
    }
  }, 250);

  const onKey = (e: KeyboardEvent) => {
    // Escape leaves the quest, unless something on the page used it (a dialog, a picked-up card).
    if (e.key === 'Escape' && !e.defaultPrevented && !dialogOpen()) go('lesson', c.id);
  };
  addEventListener('keydown', onKey);
  if (blitz) blitzEnd = performance.now() + 60000;
  else noteRecent(c.id, 'quest');
  sfx.setMood('quest');
  next();
  return () => {
    over = true;
    clearInterval(timer);
    view?.destroy();
    loop?.destroy();
    top.destroy();
    removeEventListener('keydown', onKey);
  };
});
