/**
 * Dev-only playtest bot (never included in production builds).
 * Reads the live problem the renderer exposes and answers it, so full
 * quests, Blitz rounds and boss fights can be driven end to end:
 *   await __bot.quest('g3-fracline')            // all correct
 *   await __bot.quest('k-sub', 'fail')          // all wrong
 *   await __bot.quest('k-add', [true, false])   // mixed
 *   await __bot.boss(3, false)                   // lose a boss fight
 * Hands-on answers (widgets, expressions, graphs, ordering) are filled in
 * through the pad's dev hook and checked with the real Check button.
 */
import { go } from '../app';
import { save } from '../core/state';
import type { Problem } from '../data/types';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const cur = () => (window as any).__axiomProblem as Problem | null;

/**
 * Answer the problem on screen, right or wrong. Hands-on kinds (widget,
 * expression, graph, order) put the right answer, or the first known wrong
 * answer, on the pad through `window.__axiomInput` and then press the real
 * Check button.
 */
async function answer(correct = true): Promise<string> {
  const p = cur();
  if (!p) return 'none';
  if (p.kind === 'widget' || p.kind === 'expr' || p.kind === 'graph' || p.kind === 'order') {
    const input = (window as any).__axiomInput;
    if (!input) return 'no-pad';
    await input.ready;
    input.fill(correct);
    await sleep(40);
    document.querySelector<HTMLButtonElement>('.prob-card .do-check')?.click();
    return p.kind;
  }
  if (p.kind === 'mc') {
    const btns = [...document.querySelectorAll<HTMLButtonElement>('.prob-card .choice')];
    btns[correct ? p.answer : (p.answer + 1) % btns.length]?.click();
  } else if (p.kind === 'num') {
    const inp = document.querySelector<HTMLInputElement>('.prob-card .answer-box');
    if (!inp) return 'no-input';
    inp.value = String(correct ? +p.answer.toFixed(6) : p.answer + 7);
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  } else {
    const cv = document.querySelector<HTMLCanvasElement>('.place-wrap canvas');
    if (!cv) return 'no-line';
    const r = cv.getBoundingClientRect();
    const v = correct ? p.answer : p.answer - p.min > (p.max - p.min) / 2 ? p.min : p.max;
    const x = r.left + 40 + ((v - p.min) / (p.max - p.min)) * (r.width - 80);
    cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: r.top + r.height * 0.55, pointerId: 1, bubbles: true }));
    await sleep(40);
    document.querySelector<HTMLButtonElement>('.place-wrap .btn-primary')?.click();
  }
  return p.kind;
}

async function quest(id: string, pattern: 'all' | 'fail' | boolean[] = 'all', mode: 'quest' | 'blitz' = 'quest') {
  (window as any).__axiomProblem = null;
  go('challenge', { id, mode });
  await sleep(800);
  const log: string[] = [];
  for (let i = 0; i < 25 && !document.querySelector('.res-card'); i++) {
    const ok = pattern === 'all' ? true : pattern === 'fail' ? false : (pattern[i] ?? true);
    let k = await answer(ok);
    await sleep(300);
    const fb = document.querySelector('.feedback');
    if (fb) k += fb.classList.contains('ok') ? '✓' : '✗';
    log.push(k);
    document.querySelector<HTMLButtonElement>('.feedback .btn-primary')?.click();
    await sleep(600);
  }
  const res = document.querySelector('.res-card');
  return {
    id,
    log: log.join(' '),
    result: res ? `${res.querySelector('h2')?.textContent} | ${[...res.querySelectorAll('.res-stats b')].map((b) => b.textContent).join(' ')}` : 'NO RESULTS',
    unlocks: res ? [...res.querySelectorAll('.unlocks .chip')].map((c) => c.textContent) : [],
    stars: save().progress[id]?.stars ?? 0,
  };
}

async function boss(grade: number, correct = true) {
  (window as any).__axiomProblem = null;
  go('boss', grade);
  await sleep(1000);
  let n = 0;
  for (let i = 0; i < 30 && !document.querySelector('.modal'); i++) {
    // After a miss the fight waits on the feedback panel until "Continue" is pressed.
    const cont = document.querySelector<HTMLButtonElement>('.boss .feedback .btn-primary');
    if (cont) {
      cont.click();
      await sleep(300);
      continue;
    }
    if (!document.querySelector('.prob-card .choice:not(.locked), .prob-card .answer-box:not([disabled]), .place-wrap .btn-primary, .prob-card .do:not(.right):not(.wrong)')) {
      await sleep(400);
      continue;
    }
    await answer(correct);
    n++;
    await sleep(correct ? 1000 : 600);
  }
  await sleep(1800);
  const title = document.querySelector('.modal h2')?.textContent ?? 'none';
  return { grade, answered: n, modal: title, record: save().bosses[String(grade)] ?? null };
}

/** Mount up to four interactives in a 2×2 grid for visual review. */
let closeGallery: (() => void) | null = null;
async function gallery(list: [string, Record<string, any>][]) {
  closeGallery?.();
  const { mountWidget } = await import('../widgets');
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:999;background:#060a20;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:6px;padding:6px';
  document.body.appendChild(wrap);
  const kills: (() => void)[] = [];
  for (const [type, params] of list) {
    const cell = document.createElement('div');
    cell.style.cssText = 'position:relative;border:1px solid rgba(150,170,255,.25);border-radius:10px;overflow:hidden;background:radial-gradient(120% 120% at 50% 0%,#121a44 0%,#0a0f2b 70%)';
    const tag = document.createElement('div');
    tag.textContent = `${type} · ${params.mode ?? params.fn ?? ''}`;
    tag.style.cssText = 'position:absolute;right:6px;bottom:4px;z-index:5;font:700 11px sans-serif;color:#fcd34d';
    cell.appendChild(tag);
    wrap.appendChild(cell);
    kills.push(await mountWidget(cell, { type: type as any, params }, { stage: 3, color: '#22d3ee' }));
  }
  closeGallery = () => {
    kills.forEach((k) => k());
    wrap.remove();
    closeGallery = null;
  };
  await sleep(400);
  return 'ok';
}

(window as any).__bot = { answer, quest, boss, sleep, gallery, closeGallery: () => closeGallery?.() };
