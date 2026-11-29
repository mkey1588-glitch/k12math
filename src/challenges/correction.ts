/**
 * The correction loop for hands-on answers: placing a fraction on the number
 * line (a `place` problem counted in fractions) and setting a clock.
 *
 * After a wrong first try the learner's answer stays where they left it, and:
 *  1. a known misconception (where the marker landed, or a known wrong clock
 *     time) shows its note and goes straight to step 3;
 *  2. an unclear one gets a diagnostic question first (how many jumps make one
 *     whole; what a number on the clock means in minutes; which hand shows the
 *     hour), and its answer decides what to look at;
 *  3. a guided model: the same question again, with the relevant parts shown
 *     (the jumps counted from 0 and one whole on the line; the hands named,
 *     the fives counted or the hour lit on the clock) and the first try kept
 *     faintly in view. The learner answers it themselves; after two guided
 *     misses the right mark lights up (on the clock, the answer is spelled out);
 *  4. a follow-up: a new problem with the same structure and other numbers or
 *     another context, answered alone: an independent retry.
 * Evidence (game/evidence.ts): the guided answer counts as help and the
 * follow-up as an independent answer. Neither changes a quest's score.
 */
import { h } from '../core/dom';
import { md, md1 } from '../core/markup';
import { fractionName, speakable } from '../core/words';
import { Rng } from '../core/rng';
import { sfx } from '../core/audio';
import { announce, focusOn, noRepeat } from '../ui/a11y';
import { misconception, type MisconceptionId } from '../data/misconceptions';
import { renderProblem, type Given, type Guide, type ProblemView } from './render';
import { answerReveal, explainBlock, misNote } from './feedback';
import { clockSetQ, fracPlaceQ, mc, PLACE_CONTEXT_COUNT, tag, tf, useRng } from './problem';
import { clockText } from '../widgets/answers';
import { diagnosePlace } from './diagnose';
import type { Help } from '../game/evidence';
import type { MCProblem, PlaceProblem, Problem, StageId, WidgetProblem } from '../data/types';

export type LoopKind = 'place' | 'clock';
type ClockProblem = WidgetProblem & { task: { w: 'clock'; h: number; m: number; step: number; from?: [number, number] } };

/** Which loop a problem gets: a fraction on the number line, a clock to set, or none. */
export function loopKind(p: Problem): LoopKind | null {
  if (p.kind === 'place' && p.denom && p.min === 0 && (p.max === 1 || p.max === 2)) return 'place';
  if (p.kind === 'widget' && p.task.w === 'clock' && !p.task.from && p.task.step === 5) return 'clock';
  return null;
}

/* ------------------------------ the number line ------------------------------ */

const parts = (p: PlaceProblem) => {
  const d = p.denom!;
  return { d, n: Math.round(p.answer * d), max: p.max };
};

export { diagnosePlace } from './diagnose';

/**
 * A diagnostic question for an unclear placement: how many equal jumps make
 * one whole. Counting the marks (d + 1) or one short (d − 1) points to the
 * marks; the top number (n) to what the bottom number counts; the right
 * answer leaves counting the jumps for n (what the top number counts).
 */
export function placeDiagnostic(p: PlaceProblem, rng: Rng): MCProblem {
  const { d, n } = parts(p);
  useRng(rng);
  return mc(`The marks cut the space from 0 to 1 into equal jumps. How many jumps are there from 0 to 1?`, d, [tag(d + 1, 'line-count-marks'), tag(d - 1, 'line-count-marks'), tag(n, 'whole-count')], {
    explain: `There are ${d} jumps from 0 to 1, so each jump is ${tf(1, d)}.`,
  });
}

/**
 * A follow-up for a fraction placement: the same structure (the same line,
 * a fraction below, at or above 1 as before, from the same family of
 * denominators) with other numbers, and another context than the first.
 */
export function placeFollowUp(p: PlaceProblem, rng: Rng, context?: number): PlaceProblem {
  const { d, n, max } = parts(p);
  const family = [2, 4].includes(d) && max === 1 ? [2, 3, 4] : [3, 4, 6, 8];
  const side = Math.sign(n - d);
  const options: [number, number][] = [];
  for (const dd of family)
    for (let nn = 1; nn <= max * dd; nn++) {
      if (Math.sign(nn - dd) !== side) continue; // the same side of 1
      // Another value (not 2/4 after 1/2); a whole follows up with a whole in other jumps (3/3 after 4/4).
      if (side === 0 ? dd === d : nn * d === n * dd) continue;
      options.push([nn, dd]);
    }
  // Prefer another denominator, so the follow-up is not the same jumps again.
  const fresh = options.filter(([, dd]) => dd !== d);
  const [nn, dd] = rng.pick(fresh.length ? fresh : options.length ? options : [[n, d] as [number, number]]);
  const ctx = context ?? 1 + rng.int(0, PLACE_CONTEXT_COUNT - 2);
  return fracPlaceQ(nn, dd, max as 1 | 2, ctx);
}

/* ------------------------------ the clock ------------------------------ */

const minutesOf = (state: unknown): number | undefined => {
  const t = (state as { t?: number } | undefined)?.t;
  return typeof t === 'number' ? ((Math.round(t) % 720) + 720) % 720 : undefined;
};

/**
 * A diagnostic question for an unclear clock: with the minutes wrong, what
 * the long hand's number means in minutes (counting by ones points to the
 * fives); with the hour wrong, which hand shows the hour.
 */
export function clockDiagnostic(p: ClockProblem, state: unknown, rng: Rng): MCProblem {
  const { h: hh, m } = p.task;
  const t = minutesOf(state);
  useRng(rng);
  if (t === undefined || t % 60 !== m) {
    const at = m / 5 || 12;
    return mc(`The long hand points to the ${at}. How many minutes past the hour is that?`, m, [tag(at, 'clock-count-fives'), tag((m + 5) % 60, 'clock-count-fives'), tag(at * 10, 'clock-count-fives')], {
      explain: `Each number is 5 more minutes: count by fives to the ${at}. That is ${m} minutes.`,
    });
  }
  return mc(`To show ${hh}:${String(m).padStart(2, '0')}, which hand points to the hour?`, 'The short hand', [tag('The long hand', 'clock-hands-swap'), tag('Both hands', 'clock-hands-swap')], {
    keep: true,
    explain: 'The short hand shows the hour. The long hand shows the minutes.',
  });
}

/** A follow-up clock: another time to the nearest five minutes, with the same known slips. */
export function clockFollowUp(p: ClockProblem, rng: Rng): WidgetProblem {
  const { h: hh, m } = p.task;
  let h2 = hh;
  let m2 = m;
  for (let i = 0; i < 20 && (h2 === hh || m2 === m); i++) {
    h2 = rng.int(1, 12);
    m2 = rng.int(1, 11) * 5;
  }
  return clockSetQ(h2, m2);
}

/* ------------------------------ the loop ------------------------------ */

export interface LoopHost {
  /** Where the steps go: under the wrong answer, in the quest or review area. */
  area: HTMLElement;
  stage: StageId;
  color: string;
  /** Record an answer for the concept (its estimate and learning record). */
  record(p: Problem, ok: boolean, help: Help): void;
  /** Show the right answer on the first try, now that it was found. */
  revealFirst(): void;
  /** Read aloud (for Explorers). */
  speak?(text: string): void;
  /** The last button's label and action: back to the quest or review. */
  doneLabel: string;
  onDone(): void;
}

/** The first try in words: where the marker was, what the clock showed. */
function firstTryText(p: Problem, given: Given): string {
  if (p.kind === 'place' && typeof given.value === 'number') return `Your marker is at ${fractionName(Math.round(given.value * p.denom!), p.denom!)}.`;
  const t = minutesOf(given.state);
  if (t !== undefined) return `Your clock shows ${clockText(t)}.`;
  return '';
}

/** What to do in the guided step, for the misconception found (or the generic counting help). */
function guidedHow(p: Problem, mis: MisconceptionId | null): string {
  if (p.kind === 'place') {
    const { d, n } = parts(p);
    const start = mis === 'line-from-end' ? 'Start at **0** and jump to the right. ' : mis === 'line-whole-is-line' ? 'One whole is the shaded space from 0 to 1. ' : '';
    return `${start}Each jump is ${tf(1, d)}: count **${n}** jump${n === 1 ? '' : 's'} from 0, watch the numbers above the jumps, then lock it in.`;
  }
  const t = (p as ClockProblem).task;
  const time = `**${t.h}:${String(t.m).padStart(2, '0')}**`;
  if (mis === 'clock-hands-swap') return `The short hand shows the hour and the long hand the minutes. Set the clock to ${time} again.`;
  if (mis === 'clock-count-fives') return `Count by fives from 12: each number is 5 more minutes. Set the clock to ${time} again.`;
  if (mis === 'clock-hour-past') return `The hour is the number the short hand has just passed. Set the clock to ${time} again.`;
  return `Move the long hand to the minutes first, then check the short hand. Set the clock to ${time} again.`;
}

/** After two guided misses: where the answer is, spelled out. */
function guidedShow(p: Problem): string {
  if (p.kind === 'place') {
    const { d, n } = parts(p);
    return `The mark for ${tf(n, d)} is lit up: it is ${n} jump${n === 1 ? '' : 's'} from 0. Move your marker there and lock it in.`;
  }
  const t = (p as ClockProblem).task;
  return `Put the long hand on the ${t.m / 5 || 12} (that is ${t.m} minutes) and the short hand just past the ${t.h}.`;
}

/** The guided answer, in words, once it is right. */
function guidedDone(p: Problem): string {
  if (p.kind === 'place') {
    const { d, n } = parts(p);
    return `That's it: ${n} jump${n === 1 ? '' : 's'} of ${tf(1, d)} land${n === 1 ? 's' : ''} on ${tf(n, d)}.`;
  }
  const t = (p as ClockProblem).task;
  return `That's it: the clock shows ${t.h}:${String(t.m).padStart(2, '0')}.`;
}

/**
 * Run the loop after a wrong first try at `p` (`given`: what the learner
 * left). Steps are added to `host.area` one after another; keyboard focus
 * moves to each step's heading, then (by Tab) into its answer, and finally
 * to the button that goes on. Returns a cleanup for leaving early.
 */
export function runCorrection(p: Problem, given: Given, rng: Rng, host: LoopHost): { destroy(): void } {
  const kind = loopKind(p)!;
  const views: ProblemView[] = [];
  const clockP = p as ClockProblem;
  let mis: MisconceptionId | null = kind === 'place' ? diagnosePlace(p as PlaceProblem, given.value ?? NaN) : (given.mis ?? null);

  const hid = `cx-${Math.random().toString(36).slice(2, 8)}`;
  const heading = h('h2', { id: hid, class: 'cx-head', tabindex: -1 }, h('span', { 'aria-hidden': 'true' }, '🤔 '), "Not quite. Let's fix it together.");
  const steps = h('div', { class: 'cx-steps' });
  const first = firstTryText(p, given);
  const panel = h(
    'section',
    { class: 'feedback panel no correction', 'aria-labelledby': hid },
    heading,
    first ? h('p', { class: 'cx-first' }, first, ' It stays above, so you can compare.') : null,
    mis ? misNote(misconception(mis)!) : null,
    steps,
  );
  // The steps make the area taller than the screen: it scrolls, and the first try above keeps its size.
  host.area.classList.add('cx-active');
  host.area.appendChild(panel);
  focusOn(heading);
  const opening = [first, mis ? misconception(mis)!.say : ''].filter(Boolean).join(' ');
  announce(`Not quite. ${opening}`);
  host.speak?.(`Not quite. ${opening}`);

  const stepHead = (text: string) => h('h3', { class: 'cx-step-head', tabindex: -1 }, text);

  function diagnostic() {
    const q = kind === 'place' ? placeDiagnostic(p as PlaceProblem, rng) : clockDiagnostic(clockP, given.state, rng);
    const head = stepHead('First, a quick question');
    const box = h('div', { class: 'cx-step' }, head);
    steps.appendChild(box);
    const v = renderProblem(q, {
      stage: host.stage,
      color: host.color,
      label: 'Quick question',
      onAnswer: (ok, g) => {
        const picked = q.kind === 'mc' && g.choice !== undefined ? q.mis?.[g.choice] : null;
        // The right answer to "how many jumps make one whole" leaves the top number to look at.
        mis = picked ?? (ok ? (kind === 'place' ? 'numerator-counts' : null) : null);
        const note = mis ? misNote(misconception(mis)!) : null;
        box.append(h('div', { class: 'cx-said', role: 'status' }, h('b', null, ok ? 'Yes! ' : 'Not quite. '), h('span', { html: md1(q.explain ?? '') })), note ?? '');
        host.speak?.([ok ? 'Yes!' : 'Not quite.', q.explain, mis ? misconception(mis)!.say : ''].filter(Boolean).join(' '));
        guided();
      },
    });
    views.push(v);
    box.appendChild(v.el);
    focusOn(head);
  }

  function guided() {
    const head = stepHead(kind === 'place' ? 'Now place it yourself' : 'Now set it yourself');
    const how = h('div', { class: 'cx-how', html: md(guidedHow(p, mis)) });
    const msg = h('div', { class: 'cx-msg', role: 'status', 'aria-live': 'polite' });
    const box = h('div', { class: 'cx-step' }, head, how);
    steps.appendChild(box);
    let tries = 0;
    const guide: Guide = { focus: mis, ghost: kind === 'place' ? given.value : given.state };
    const again = { ...p } as Problem;
    const v = renderProblem(again, {
      stage: host.stage,
      color: host.color,
      label: 'Guided try',
      guide,
      onTry: () => {
        tries++;
        if (tries >= 2) v.guide({ showTarget: true });
        const say = tries >= 2 ? guidedShow(p) : kind === 'place' ? 'Not yet. Count the jumps from 0 again, one at a time.' : 'Not yet. Look at each hand again.';
        msg.innerHTML = md1(say);
        sfx.wrong();
        host.speak?.(speakable(say));
        return 'again';
      },
      onAnswer: () => {
        host.record(p, true, 'guided');
        host.revealFirst();
        sfx.correct(1);
        msg.innerHTML = md1(guidedDone(p));
        host.speak?.(speakable(guidedDone(p)));
        const go = noRepeat(h('button', { type: 'button', class: 'btn btn-primary cx-next' }, 'Try one like it →') as HTMLButtonElement);
        go.onclick = () => {
          go.disabled = true;
          sfx.click();
          followUp();
        };
        box.appendChild(go);
        setTimeout(() => go.isConnected && go.focus(), 50);
      },
    });
    views.push(v);
    box.append(v.el, msg);
    focusOn(head);
  }

  function followUp() {
    const fp: Problem = kind === 'place' ? placeFollowUp(p as PlaceProblem, rng) : clockFollowUp(clockP, rng);
    const head = stepHead('One like it, on your own');
    const box = h('div', { class: 'cx-step cx-follow' }, head);
    steps.appendChild(box);
    const v = renderProblem(fp, {
      stage: host.stage,
      color: host.color,
      label: 'On your own',
      onAnswer: (ok, g) => {
        host.record(fp, ok, 'none');
        const found = ok ? null : kind === 'place' ? diagnosePlace(fp as PlaceProblem, g.value ?? NaN) : (g.mis ?? null);
        v.reveal();
        ok ? sfx.correct(2) : sfx.wrong();
        const done = noRepeat(h('button', { type: 'button', class: 'btn btn-primary cx-done' }, host.doneLabel) as HTMLButtonElement);
        done.onclick = () => {
          if (done.disabled) return;
          done.disabled = true;
          sfx.click();
          host.onDone();
        };
        const res = h(
          'div',
          { class: 'cx-result ' + (ok ? 'ok' : 'no'), role: 'status' },
          h('b', null, ok ? '🎉 You did it on your own!' : 'Not this time, and that is fine: it will come back in a review.'),
          ok ? null : answerReveal(fp),
          found ? misNote(misconception(found)!) : null,
          ok || !fp.explain ? null : explainBlock(fp.explain),
          done,
        );
        box.appendChild(res);
        announce(ok ? 'Correct, on your own!' : 'Not quite. The answer is shown, with the steps.');
        host.speak?.(ok ? 'You did it on your own!' : 'Not this time. Here is how it goes.');
        setTimeout(() => done.isConnected && done.focus(), 50);
      },
    });
    views.push(v);
    box.appendChild(v.el);
    focusOn(head);
  }

  if (mis) guided();
  else diagnostic();

  return {
    destroy() {
      views.forEach((v) => v.destroy());
      host.area.classList.remove('cx-active');
    },
  };
}
