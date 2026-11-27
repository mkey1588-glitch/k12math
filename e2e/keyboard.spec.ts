/**
 * A full quest played with the keyboard alone, at phone, tablet and desktop
 * sizes: from the title screen through the Atlas search, the concept card and
 * the lesson, every question (including hands-on ones: shading a hundredths
 * grid and putting decimals in order), the feedback and the results. The test reads the
 * live problem (dev builds) to know the right answer, but every action is a
 * key press: no clicks, taps or dev input hooks.
 */
import { test, expect, seed, nextProblem, type Page, type LiveProblem } from './fixtures';

/** Press Tab until the focused element matches `selector` (at most `max` presses). */
async function tabTo(page: Page, selector: string, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((sel) => !!document.activeElement?.matches(sel), selector)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${selector}`);
}

const focused = (page: Page) => page.evaluate(() => document.activeElement?.className ?? '');

/** Answer the problem on screen with keys only, right. */
async function answerByKeys(page: Page, p: LiveProblem) {
  if (p.kind === 'mc') {
    // Number keys pick a choice.
    await page.keyboard.press(String(p.answer + 1));
    return;
  }
  if (p.kind === 'num') {
    await expect(page.locator('.answer-box')).toBeFocused();
    await page.keyboard.type(String(+p.answer.toFixed(6)));
    await page.keyboard.press('Enter');
    return;
  }
  if (p.kind === 'place') {
    await tabTo(page, '.place-wrap canvas');
    // Home goes to the start; each arrow is one snapping step.
    await page.keyboard.press('Home');
    const snap = await page.evaluate(() => {
      const q = (window as any).__axiomProblem;
      return q.step / (q.denom ? 1 : 4);
    });
    for (let i = 0; i < Math.round((p.answer - p.min!) / snap); i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    return;
  }
  if (p.kind === 'widget' && p.task.w === 'shade') {
    // Roving focus over the parts: Space shades one, the right arrow moves on.
    const want: boolean[] = await page.evaluate(async (task) => {
      const mod = '/src/widgets/answers.ts'; // served by the dev server
      return (await import(/* @vite-ignore */ mod)).solveWidget(task).on;
    }, p.task);
    await tabTo(page, '.aw-part');
    for (let i = 0; i < want.length; i++) {
      if (want[i]) await page.keyboard.press('Space');
      if (i < want.length - 1) await page.keyboard.press('ArrowRight');
    }
    await tabTo(page, '.do-check');
    await page.keyboard.press('Enter');
    return;
  }
  if (p.kind === 'widget' && p.task.w === 'grid') {
    // The hundredths grid is a slider: Page Up adds a column of ten, the right arrow one square.
    const want: number = await page.evaluate(async (task) => {
      const mod = '/src/widgets/answers.ts'; // served by the dev server
      return (await import(/* @vite-ignore */ mod)).solveWidget(task).n;
    }, p.task);
    await tabTo(page, '.aw-hgrid');
    await page.keyboard.press('Home');
    for (let i = 0; i < Math.floor(want / 10); i++) await page.keyboard.press('PageUp');
    for (let i = 0; i < want % 10; i++) await page.keyboard.press('ArrowRight');
    await tabTo(page, '.do-check');
    await page.keyboard.press('Enter');
    return;
  }
  if (p.kind === 'order') {
    // The right order of the items, then a selection sort: pick each item up with Space,
    // move it up with the arrow keys, drop it with Space.
    const want: number[] = await page.evaluate(async () => {
      const mod = '/src/challenges/check.ts'; // served by the dev server
      return (await import(/* @vite-ignore */ mod)).solution((window as any).__axiomProblem);
    });
    await tabTo(page, '.ord-item');
    /** The position of the focused item. */
    let cur = 0;
    for (let pos = 0; pos < want.length; pos++) {
      const order = await page.locator('.ord-item').evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-item'))));
      const at = order.indexOf(want[pos]);
      if (at === pos) continue;
      // Arrow keys move focus between items while none is picked up.
      for (; cur < at; cur++) await page.keyboard.press('ArrowDown');
      for (; cur > at; cur--) await page.keyboard.press('ArrowUp');
      await expect(page.locator('.ord-item').nth(at)).toBeFocused();
      await page.keyboard.press('Space');
      for (let k = 0; k < at - pos; k++) await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Space');
      cur = pos;
    }
    await tabTo(page, '.do-check');
    await page.keyboard.press('Enter');
    return;
  }
  throw new Error(`no keyboard plan for a ${p.kind} problem`);
}

test('a full quest by keyboard alone, hands-on questions included', async ({ page }) => {
  await seed(page, { grade: 4 });
  await page.goto('/');
  // Title: the explorer card is the first stop after the heading.
  await tabTo(page, '.explorer-card');
  await page.keyboard.press('Enter');
  await expect(page.locator('.screen-atlas')).toBeVisible();

  // Atlas: "/" opens the search; type, arrow to the result, Enter opens its card.
  await page.keyboard.press('/');
  const box = page.getByRole('combobox', { name: 'Search concepts' });
  await expect(box).toBeFocused();
  await page.keyboard.type('Tenths & Hundredths');
  await expect(page.getByRole('option', { name: /Tenths & Hundredths/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ccard h2')).toBeFocused();
  await expect(page.locator('.ccard h2')).toHaveText('Tenths & Hundredths');
  await tabTo(page, '.ccard .btn-primary');
  await page.keyboard.press('Enter');

  // Lesson: from its heading to Start Quest.
  await expect(page.locator('.screen-lesson h1')).toBeFocused();
  await tabTo(page, '.lesson-head .btn-primary');
  // The first two questions are hands-on: shading hundredths on a grid, then putting decimals in order.
  await page.evaluate(() => ((window as any).__axiomKind = 'widget'));
  await page.keyboard.press('Enter');

  const kinds: string[] = [];
  let seq = 0;
  for (let i = 0; i < 20; i++) {
    const res = page.locator('.res-card');
    await expect.poll(async () => (await res.isVisible()) || (await page.evaluate(() => (window as any).__axiomProblemSeq ?? 0)) > seq).toBe(true);
    if (await res.isVisible()) break;
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    kinds.push(cur.p.kind);
    // The next question's kind is set before this one is answered (it is drawn when Next is pressed).
    await page.evaluate((k) => ((window as any).__axiomKind = k), i === 0 ? 'order' : undefined);
    // A new question takes focus (its text, or its answer box).
    await expect.poll(() => focused(page)).toMatch(/prob-q|answer-box/);
    await answerByKeys(page, cur.p);
    const fb = page.locator('.feedback');
    await expect(fb).toBeVisible();
    await expect(fb).toHaveClass(/\bok\b/);
    // Focus lands on Next: Enter goes on.
    await expect(fb.locator('.btn-primary')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  expect(kinds.slice(0, 2)).toEqual(['widget', 'order']);
  expect(kinds.length).toBeGreaterThanOrEqual(5);

  // Results: the heading has focus, and the keyboard reaches the way back to the Atlas.
  await expect(page.locator('.res-card h1')).toBeFocused();
  await expect(page.locator('.res-card h1')).toHaveText(/Perfect Quest|Quest Complete/);
  await tabTo(page, '.res-actions .btn-primary');
  await page.keyboard.press('Enter');
  await expect(page.locator('.screen-atlas')).toBeVisible();
});
