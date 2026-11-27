/**
 * The placement check UI: an intro, 10–15 adaptive questions and a summary.
 * Onboarding shows it after the grade choice; the profile offers it any time
 * (route `placement`). Explorers hear every question and get no clock;
 * Strategists and Theorists get the boss fights' clock, here 45 s, where
 * running out counts as "I don't know yet".
 */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { focusOn } from '../ui/a11y';
import { sfx } from '../core/audio';
import { say, hush } from '../core/speech';
import { learnerStage, save } from '../core/state';
import { sparksAt } from '../core/fx';
import { Rng } from '../core/rng';
import { hud } from '../ui/hud';
import { mascotSvg } from '../ui/art';
import { ALL, get, mastered } from '../graph/graph';
import { DOMAINS, STAGES, gradeLabel } from '../data/meta';
import { renderProblem, spokenPrompt, type ProblemView } from '../challenges/render';
import { timeFactor } from '../challenges/check';
import { makeProblem } from './challenge';
import { Placement, applyPlacement, PLACEMENT_MAX, PLACEMENT_MIN, type PlacementResult } from '../game/placement';
import { guessFor } from '../game/memory';
import { recordAnswer } from '../game/mastery';
import { world } from '../world';
import type { Level, Problem } from '../data/types';

const TIME_LIMIT = 45;

export interface PlacementOpts {
  /** Finished (with the saved result) or skipped (null). */
  onDone: (r: PlacementResult | null) => void;
  /** Text of the button that skips the check on the intro. */
  skipLabel?: string;
  /** Adds a "← Back" button to the intro (onboarding). */
  back?: () => void;
}

/** A plain concept pill (no navigation), for summaries shown mid-flow. */
function pill(id: string): HTMLElement {
  const c = get(id)!;
  return h('span', { class: 'chip', style: { '--c': DOMAINS[c.domain].color }, title: gradeLabel(c.grade) }, h('span', { class: 'dot' }), c.title);
}

export function mountPlacement(host: HTMLElement, o: PlacementOpts): () => void {
  const grade = save().profile?.grade ?? 0;
  const st = STAGES[learnerStage()];
  const level: Level = st.id === 1 ? 1 : 2;
  const rng = new Rng();
  const seen = new Set<string>();
  const check = new Placement(grade, { mastered: ALL.filter((c) => mastered(c.id)).map((c) => c.id) });
  let view: ProblemView | null = null;
  let timer = 0;
  let qStart = 0;
  let alive = true;
  let busy = false;
  const wrap = h('div', { class: 'plc' });
  host.appendChild(wrap);

  const stopClock = () => {
    clearInterval(timer);
    timer = 0;
  };

  function intro() {
    clear(wrap);
    const text = st.id === 1
      ? "Let's find your starting point! I'll ask a few quick questions. If you don't know one yet, just tap “I don't know yet”."
      : 'Answer 10–15 quick questions and the Atlas will skip what you already know. It is not a test: there is no score, and you cannot fail.';
    const li = (t: string) => h('li', null, t);
    wrap.append(
      h('div', { class: 'row', style: { gap: '16px', alignItems: 'flex-start' } }, h('span', { html: mascotSvg('mascot', 'think'), 'aria-hidden': 'true' }), h('div', null, h('h2', null, h('span', { 'aria-hidden': 'true' }, '🧭 '), 'Find your starting point'), h('p', { class: 'muted', style: { margin: 0 } }, text))),
      h(
        'ul',
        { class: 'plc-points' },
        li(`${PLACEMENT_MIN}–${PLACEMENT_MAX} questions, chosen one at a time from what you answer`),
        li('No hearts and no score'),
        li('“I don’t know yet” is a fine answer: it helps more than a guess'),
        li(st.timed ? `Each question has a ${TIME_LIMIT}-second clock` : 'No clock: take your time'),
        st.voice ? li('Every question is read aloud') : null,
      ),
      h(
        'div',
        { class: 'onb-foot' },
        o.back ? h('button', { class: 'btn', onclick: () => (sfx.click(), o.back!()) }, '← Back') : h('span'),
        h(
          'div',
          { class: 'row', style: { gap: '10px' } },
          h('button', { class: 'btn', onclick: () => (sfx.click(), hush(), o.onDone(null)) }, o.skipLabel ?? 'Skip for now'),
          h('button', { class: 'btn btn-primary btn-lg', onclick: () => (sfx.select(), ask()) }, 'Start the check →'),
        ),
      ),
    );
    if (st.voice) say(text);
  }

  function ask() {
    if (!alive) return;
    stopClock();
    view?.destroy();
    view = null;
    busy = false;
    const id = check.next();
    if (!id) return finish();
    const c = get(id)!;
    const dom = DOMAINS[c.domain];
    const p = makeProblem(c, rng, level, seen);
    const n = check.answers.length;
    clear(wrap);
    const fill = h('i', { style: { width: `${(n / PLACEMENT_MAX) * 100}%` } });
    const bar = h('i', null);
    const run = h(
      'div',
      { class: 'plc-run', dataset: { concept: id, grade: String(c.grade) } },
      h('div', { class: 'plc-top' }, h('span', { class: 'tag', style: { '--c': '#22d3ee' } }, '🧭 Placement'), h('div', { class: 'bar grow', 'aria-hidden': 'true' }, fill), h('span', { class: 'faint plc-count' }, `Question ${n + 1}`, h('span', { class: 'sr-only' }, ` of at most ${PLACEMENT_MAX}`))),
      st.timed ? h('div', { class: 'timer-bar', 'aria-hidden': 'true' }, bar) : null,
    );
    view = renderProblem(p, { onAnswer: (ok) => answered(id, p, ok, false), stage: st.id, label: `${dom.icon} ${dom.short}`, color: dom.color, onSay: () => say(spokenPrompt(p, st.id), true) });
    run.appendChild(view.el);
    const unsure = h('button', { class: 'btn btn-sm plc-unsure' }, '🤷 I don’t know yet');
    unsure.onclick = () => answered(id, p, false, true);
    const early = h('button', { class: 'btn btn-sm plc-early', title: 'Use the answers so far' }, 'Finish early');
    early.onclick = () => (sfx.click(), finish());
    run.appendChild(h('div', { class: 'plc-actions' }, unsure, n ? early : null));
    wrap.appendChild(run);
    view.focus();
    qStart = performance.now();
    if (st.timed) {
      // Hands-on answers (widgets, graphs, ordering) get more time.
      const limit = TIME_LIMIT * timeFactor(p);
      timer = window.setInterval(() => {
        const left = limit - (performance.now() - qStart) / 1000;
        bar.style.width = `${Math.max(0, (left / limit) * 100)}%`;
        if (left <= 0) answered(id, p, false, true);
      }, 200);
    }
    if (st.voice) say(spokenPrompt(p, st.id));
  }

  function answered(id: string, p: Problem, ok: boolean, unsure: boolean) {
    if (busy || !alive) return;
    busy = true;
    stopClock();
    hush();
    if (unsure) view?.lock();
    wrap.querySelectorAll<HTMLButtonElement>('.plc-actions button').forEach((b) => (b.disabled = true));
    const guess = guessFor(p);
    check.answer(id, ok, guess, unsure);
    recordAnswer(id, ok && !unsure, { guess: unsure ? 0 : guess, level, source: 'placement' });
    if (ok && view) {
      sfx.correct(1);
      sparksAt(view.el, '#22d3ee', 16);
    } else sfx.click();
    setTimeout(ask, ok ? 550 : 900);
  }

  function finish() {
    if (!alive) return;
    stopClock();
    view?.destroy();
    view = null;
    if (!check.answers.length) return o.onDone(null);
    const r = check.result();
    applyPlacement(r);
    world.galaxy?.refreshStatus();
    summary(r);
  }

  function summary(r: PlacementResult) {
    clear(wrap);
    sfx.levelup();
    const where = gradeLabel(Math.max(0, Math.min(12, Math.round(r.level))));
    const front = r.frontier.slice(0, 8);
    const stat = (v: number, t: string) => h('div', null, h('b', null, String(v)), h('small', null, t));
    const said = r.known.length
      ? `You're working around ${where}. ${r.known.length} ideas you already know are marked with a hollow star in the Atlas, so your path skips them.`
      : `You're just starting out, and that is a great place to be. Your first stars are waiting.`;
    wrap.append(
      h(
        'div',
        { class: 'plc-done' },
        h('h2', null, '✨ You’re placed!'),
        h('p', { class: 'muted' }, said),
        h('div', { class: 'res-stats' }, stat(r.asked, 'Questions'), stat(r.known.length, 'Assumed known ☆'), stat(r.frontier.length, 'Ready next')),
        front.length ? h('div', null, h('h3', { class: 'sec-title' }, h('span', { 'aria-hidden': 'true' }, '🚀 '), 'Your starting frontier'), h('div', { class: 'chips' }, ...front.map(pill))) : null,
        h('p', { class: 'faint', style: { fontSize: '.85rem' } }, 'Assumed-known ideas count as learned for unlocking. Play their quests any time to earn real stars.'),
        h('div', { class: 'onb-foot' }, h('span'), h('button', { class: 'btn btn-primary btn-lg plc-continue', onclick: () => (sfx.click(), hush(), o.onDone(r)) }, 'Continue →')),
      ),
    );
    focusOn(wrap.querySelector('h2'));
    if (st.voice) say(`You're placed! ${said}`);
  }

  intro();
  return () => {
    alive = false;
    stopClock();
    view?.destroy();
    hush();
  };
}

route('placement', 'dim', (root, arg: { from?: 'profile' | 'atlas' } = {}) => {
  const from = arg?.from === 'profile' ? 'profile' : 'atlas';
  const leave = () => go(from);
  root.classList.add('onb', 'plc-screen');
  const top = hud({ back: { label: from === 'profile' ? 'Profile' : 'Atlas', onClick: leave } });
  const card = h('div', { class: 'onb-card panel scroll' });
  root.append(h('h1', { class: 'sr-only' }, 'Placement check'), top, card);
  const stop = mountPlacement(card, { skipLabel: 'Not now', onDone: (r) => (r ? go('atlas') : leave()) });
  return () => {
    stop();
    top.destroy();
  };
});
