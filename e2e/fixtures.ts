/**
 * Shared e2e helpers: a port of the dev playtest bot (src/dev/playtest.ts) to
 * Playwright. Answers are given through real clicks and key presses; the
 * tests only peek at `window.__axiomProblem` (dev builds) to know which
 * answer is right and which distractors carry a misconception tag.
 */
import { test as base, expect, type Page } from '@playwright/test';

export { expect };
export type { Page } from '@playwright/test';

/** The single save from before profiles: tests seed old saves here, and the app moves them into the book. */
export const SAVE_KEY = 'axiom-atlas-save-v1';
/** Every explorer on the device (src/core/storage.ts). */
export const BOOK_KEY = 'axiom-atlas-explorers-v1';

/** The parts of a live problem the tests need. */
export interface LiveProblem {
  kind: 'mc' | 'num' | 'place' | 'widget' | 'expr' | 'graph' | 'order';
  q: string;
  answer: number;
  choices?: string[];
  mis?: (string | null)[];
  hint?: string;
  explain?: string;
  min?: number;
  max?: number;
  /** Hands-on kinds: the widget or graph task, the items to order, the typed answer, known wrong answers. */
  task?: any;
  view?: { x0: number; x1: number; y0: number; y1: number };
  items?: string[];
  start?: number[];
  wrong?: { v: any; mis: string }[];
}

/** The "answer by doing" kinds, answered on a pad and checked with the Check button. */
export const DO_KINDS = ['widget', 'expr', 'graph', 'order'];

/** What one answer did: which choice was picked and the misconception it carries. */
export interface Answered {
  kind: LiveProblem['kind'];
  correct: boolean;
  mis: string | null;
}

/** Fails the test on any uncaught page error. */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await use(errors);
      expect(errors, 'uncaught errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export interface Seed {
  grade: number;
  name?: string;
  freeRoam?: boolean;
  voice?: boolean;
  /** Concept progress in the version 1 format (stars, best, plays, mastery, last, lenses, visited). */
  progress?: Record<string, unknown>;
}

/**
 * A returning learner's save (sound off, tutorial already seen). It is a
 * version 1 save, from before the mastery estimate, so every test that seeds
 * one also checks that old saves migrate.
 */
export function saveFor(o: Seed) {
  return {
    v: 1,
    profile: { name: o.name ?? 'Robo', avatar: 0, grade: o.grade },
    settings: { sfx: false, music: false, voice: !!o.voice, freeRoam: !!o.freeRoam, motion: false },
    xp: 0,
    progress: o.progress ?? {},
    bosses: {},
    badges: [],
    stats: { correct: 0, answered: 1, bestCombo: 0, blitzBest: 0, days: [] },
  };
}

export const DAY = 86_400_000;

/** A version 1 progress entry: `stars` earned on a quest last played `daysAgo` days ago. */
export function playedAgo(stars: number, daysAgo: number) {
  return { stars, best: 0.9, plays: 1, mastery: 0.9, last: Date.now() - daysAgo * DAY, lenses: [], visited: true };
}

/** Record what the app reads aloud (speech synthesis is stubbed, so nothing plays). */
export async function recordSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.__spoken = [];
    const speak = (u: { text: string }) => void w.__spoken.push(u.text);
    if (w.speechSynthesis) {
      w.speechSynthesis.speak = speak;
      w.speechSynthesis.cancel = () => {};
    } else {
      Object.defineProperty(w, 'speechSynthesis', { value: { speak, cancel: () => {}, getVoices: () => [], onvoiceschanged: null } });
    }
    if (!w.SpeechSynthesisUtterance) {
      w.SpeechSynthesisUtterance = function (this: { text: string }, text: string) {
        this.text = text;
      };
    }
  });
}

export async function spoken(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as any).__spoken ?? []);
}

export interface PlacementStep {
  id: string;
  grade: number;
  answer: boolean | 'unsure';
  /** The problem's kind (multiple choice, typed, hands-on…). */
  kind: LiveProblem['kind'];
}

/**
 * Answer the placement check until its summary shows. `knows` gets each
 * question's concept and grade and returns right, wrong, or 'unsure' (the
 * "I don't know yet" button). With `finishAfter`, presses "Finish early" then.
 */
export async function playPlacement(page: Page, knows: (grade: number, id: string) => boolean | 'unsure', o: { finishAfter?: number } = {}): Promise<PlacementStep[]> {
  const log: PlacementStep[] = [];
  const done = page.locator('.plc-done');
  const run = page.locator('.plc-run');
  // Sequence number of the last question answered: the first one on screen is taken as it is.
  let seq = 0;
  for (let i = 0; i < 20; i++) {
    await expect
      .poll(async () => (await done.isVisible()) || ((await run.count()) > 0 && (await live(page)).seq > seq), { message: 'waiting for the next placement question' })
      .toBe(true);
    if (await done.isVisible()) break;
    if (o.finishAfter !== undefined && i >= o.finishAfter) {
      await page.locator('.plc-early').click();
      break;
    }
    const id = (await run.getAttribute('data-concept'))!;
    const grade = Number(await run.getAttribute('data-grade'));
    const cur = await live(page);
    seq = cur.seq;
    const k = knows(grade, id);
    if (k === 'unsure') await page.locator('.plc-unsure').click();
    else await answer(page, cur.p!, k);
    log.push({ id, grade, answer: k, kind: cur.p!.kind });
  }
  await expect(done).toBeVisible();
  return log;
}

/** Seed the save once per tab, before the app loads (reloads keep what the app saved). */
export async function seed(page: Page, o: Seed) {
  await page.addInitScript(
    ([key, save]) => {
      if (sessionStorage.getItem('e2e-seeded')) return;
      localStorage.setItem(key as string, JSON.stringify(save));
      sessionStorage.setItem('e2e-seeded', '1');
    },
    [SAVE_KEY, saveFor(o)] as const,
  );
}

/** Every explorer stored on the device (the book), or null. */
export async function readBook(page: Page): Promise<any> {
  // The app writes 150 ms after a change.
  await page.waitForTimeout(300);
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), BOOK_KEY);
}

/** The save of the explorer who played last on the device, or null. */
export async function readSave(page: Page): Promise<any> {
  const book = await readBook(page);
  return book?.explorers?.[book.active]?.save ?? null;
}

/** The page never scrolls sideways at this viewport size. */
export async function expectNoSideScroll(page: Page, where: string) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over, `horizontal overflow on ${where}`).toBeLessThanOrEqual(1);
}

/** The problem on screen and its sequence number (it goes up each time a new problem renders). */
export async function live(page: Page): Promise<{ seq: number; p: LiveProblem | null }> {
  return page.evaluate(() => {
    const w = window as any;
    return { seq: w.__axiomProblemSeq ?? 0, p: w.__axiomProblem ?? null };
  });
}

/** Wait until a problem newer than `after` is on screen and return it. */
export async function nextProblem(page: Page, after = 0): Promise<{ seq: number; p: LiveProblem }> {
  await expect.poll(async () => (await live(page)).seq, { message: 'waiting for the next problem' }).toBeGreaterThan(after);
  await expect(page.locator('.prob-card').last()).toBeVisible();
  const { seq, p } = await live(page);
  return { seq, p: p! };
}

/**
 * Answer the problem on screen. A wrong multiple-choice answer picks a
 * distractor with a misconception tag when `tagged` is set and one exists.
 */
export async function answer(page: Page, p: LiveProblem, correct: boolean, o: { tagged?: boolean } = {}): Promise<Answered> {
  const card = page.locator('.prob-card').last();
  if (DO_KINDS.includes(p.kind)) {
    // Hands-on kinds: put the right answer, or the first known wrong answer (always tagged), on
    // the pad through the dev hook, then press the real Check button. The interactions themselves
    // are covered by answer-kinds.spec.ts.
    const mis = await page.evaluate(async (ok) => {
      const pad = (window as any).__axiomInput;
      await pad.ready;
      return pad.fill(ok) as string | null;
    }, correct);
    await card.locator('.do-check').click();
    return { kind: p.kind, correct, mis: correct ? null : mis };
  }
  if (p.kind === 'mc') {
    const wrong = p.choices!.map((_, i) => i).filter((i) => i !== p.answer);
    const tagged = wrong.filter((i) => p.mis?.[i]);
    const pick = correct ? p.answer : ((o.tagged && tagged.length ? tagged : wrong)[0] ?? p.answer);
    await card.locator('.choice').nth(pick).click();
    return { kind: 'mc', correct, mis: correct ? null : (p.mis?.[pick] ?? null) };
  }
  if (p.kind === 'num') {
    const box = card.locator('.answer-box');
    await box.fill(String(correct ? +p.answer.toFixed(6) : p.answer + 7));
    await box.press('Enter');
    return { kind: 'num', correct, mis: null };
  }
  const line = card.locator('.place-wrap canvas');
  const b = (await line.boundingBox())!;
  const v = correct ? p.answer : p.answer - p.min! > (p.max! - p.min!) / 2 ? p.min! : p.max!;
  await line.click({ position: { x: 40 + ((v - p.min!) / (p.max! - p.min!)) * (b.width - 80), y: b.height * 0.55 } });
  await card.locator('.place-wrap .btn-primary').click();
  return { kind: 'place', correct, mis: null };
}

/** Open a concept's lesson from the atlas search, the way a learner would. */
export async function openLesson(page: Page, title: string) {
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await page.getByRole('button', { name: 'Search' }).click();
  await page.locator('.search-input').fill(title);
  await page.locator('.search-res', { hasText: title }).first().click();
  await page.locator('.ccard .btn-primary').first().click();
  await expect(page.locator('.screen-lesson')).toBeVisible();
}

/** Go from the title screen to the atlas as a returning learner. */
export async function continueToAtlas(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
}

export type Plan = 'all' | 'fail' | boolean[];

/**
 * Play a quest or Blitz run to the end through the UI. Checks the feedback
 * panel after every answer: right/wrong state, worked explanation, and the
 * targeted note for a tagged wrong choice. Returns what each answer did.
 */
export async function playQuest(page: Page, plan: Plan, o: { tagged?: boolean; useHint?: boolean } = {}): Promise<Answered[]> {
  const log: Answered[] = [];
  let seq = 0;
  for (let i = 0; i < 25; i++) {
    const res = page.locator('.res-card');
    if (await res.isVisible()) break;
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    if (o.useHint && i === 0) {
      await page.locator('.hint-btn').click();
      await expect(page.locator('.hint-text')).toBeVisible();
    }
    const ok = plan === 'all' ? true : plan === 'fail' ? false : (plan[i] ?? true);
    const a = await answer(page, cur.p, ok, o);
    log.push(a);
    const fb = page.locator('.feedback');
    await expect(fb).toBeVisible();
    await expect(fb).toHaveClass(ok ? /\bok\b/ : /\bno\b/);
    if (cur.p.explain) await expect(fb.locator('.explain')).toBeVisible();
    if (a.mis) await expect(fb.locator(`.mis-note[data-mis="${a.mis}"]`)).toBeVisible();
    else await expect(fb.locator('.mis-note')).toHaveCount(0);
    await fb.locator('.btn-primary').click();
    await expect.poll(async () => (await res.isVisible()) || (await live(page)).seq > seq).toBe(true);
  }
  await expect(page.locator('.res-card')).toBeVisible();
  return log;
}
