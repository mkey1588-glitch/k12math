/**
 * Answer by doing: every new answer kind played through real input at phone
 * (touch), tablet and desktop sizes, and by keyboard. Each test forces one
 * kind in a real quest (dev builds read `window.__axiomKind` in makeProblem),
 * then checks the feedback: right, or a known wrong answer with its targeted
 * misconception note. The last tests run hands-on problems through a boss
 * fight, the Review Orbit and the placement check.
 */
import { test, expect, seed, continueToAtlas, openLesson, nextProblem, answer, readSave, finishCorrection, expectNoSideScroll, recordSpeech, spoken, playedAgo, playPlacement, type Page, type LiveProblem } from './fixtures';
import type { Locator } from '@playwright/test';

type Pt = { x: number; y: number };

/** Make every problem the generators can offer in this kind one of that kind. */
async function forceKind(page: Page, kind: string) {
  await page.addInitScript((k) => ((window as any).__axiomKind = k), kind);
}

async function startQuest(page: Page, title: string) {
  await openLesson(page, title);
  await page.getByRole('button', { name: /Start Quest/ }).click();
}

/** A drag with a finger, through the DevTools protocol (Playwright has no touch-drag API). */
async function touchDrag(page: Page, path: Pt[]) {
  const cdp = await page.context().newCDPSession(page);
  const at = (p: Pt) => [{ x: Math.round(p.x), y: Math.round(p.y) }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(path[0]) });
  for (const p of path.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** Drag along a path: a finger on the phone, the mouse elsewhere. */
async function dragPath(page: Page, touch: boolean, path: Pt[]) {
  if (touch) return touchDrag(page, path);
  await page.mouse.move(path[0].x, path[0].y);
  await page.mouse.down();
  for (const p of path.slice(1)) await page.mouse.move(p.x, p.y);
  await page.mouse.up();
}

const line = (a: Pt, b: Pt, n = 10): Pt[] => Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }));

/** Tap on the phone, click elsewhere. */
async function press(l: Locator, touch: boolean) {
  if (touch) await l.tap();
  else await l.click();
}

/**
 * Wait until the problem card has finished its entrance animation (and its widget
 * has loaded), so positions measured for taps and drags stay put. Headless
 * Chromium renders the galaxy in software, so the animation can start late.
 */
async function settle(page: Page) {
  await page.locator('.prob-card').last().evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await page.evaluate(() => (window as any).__axiomInput?.ready);
}

async function center(l: Locator): Promise<Pt> {
  await l.scrollIntoViewIfNeeded();
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Check the answer on screen and expect the feedback panel to say right (or wrong with a note). */
async function check(page: Page, o: { ok: boolean; mis?: string | null } = { ok: true }) {
  await page.locator('.prob-card .do-check').last().click();
  const fb = page.locator('.feedback').first();
  await expect(fb).toBeVisible();
  await expect(fb).toHaveClass(o.ok ? /\bok\b/ : /\bno\b/);
  if (o.mis) await expect(fb.locator(`.mis-note[data-mis="${o.mis}"]`).first()).toBeVisible();
  // A clock set wrong starts the correction loop, whose worked steps come with its follow-up.
  if (!(await fb.evaluate((el) => el.classList.contains('correction')))) await expect(fb.locator('.explain')).toBeVisible();
  await expectNoSideScroll(page, 'feedback');
}

async function nextQuestion(page: Page, seq: number) {
  await page.locator('.feedback .btn-primary').click();
  const next = await nextProblem(page, seq);
  // The new card animates in and its pad gets ready first; keys or taps sent sooner can be lost on a slow runner.
  await settle(page);
  return next;
}

/** Pixel position of a grid point on the graph pad (mirrors Plot.fit: equal scale, pad 8, 0.6 margin). */
async function gridPoint(page: Page, v: NonNullable<LiveProblem['view']>, x: number, y: number): Promise<Pt> {
  await settle(page);
  const cv = page.locator('.gp-canvas canvas');
  await cv.scrollIntoViewIfNeeded();
  const b = (await cv.boundingBox())!;
  const unit = Math.min((b.width - 16) / (v.x1 - v.x0 + 1.2), (b.height - 16) / (v.y1 - v.y0 + 1.2));
  return { x: b.x + b.width / 2 + (x - (v.x0 + v.x1) / 2) * unit, y: b.y + b.height / 2 - (y - (v.y0 + v.y1) / 2) * unit };
}

async function tapAt(page: Page, touch: boolean, p: Pt) {
  if (touch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
}

test.describe('answer by doing', () => {
  test('widget: an Explorer shades parts of a fraction by tap and by keyboard, read aloud', async ({ page, isMobile }) => {
    await recordSpeech(page);
    await seed(page, { grade: 2, voice: true });
    await forceKind(page, 'widget');
    await continueToAtlas(page);
    await startQuest(page, 'Halves, Thirds & Fourths');

    // Tap (or click) the right number of parts.
    let cur = await nextProblem(page);
    const t = cur.p.task;
    expect(t.w).toBe('shade');
    await expect(page.locator('.aw-part')).toHaveCount(t.parts);
    await expect.poll(async () => (await spoken(page)).some((s) => s.includes('Tap a part'))).toBe(true); // the prompt and how to answer, read aloud
    await expectNoSideScroll(page, 'shade');
    for (let i = 0; i < (t.n * t.parts) / t.d; i++) await press(page.locator('.aw-part').nth(i), isMobile);
    await check(page);

    // Keyboard only: arrows move between parts, Space shades.
    cur = await nextQuestion(page, cur.seq);
    const t2 = cur.p.task;
    const k = (t2.n * t2.parts) / t2.d;
    await page.locator('.aw-part').first().focus();
    for (let i = 0; i < k; i++) {
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowRight');
    }
    await expect(page.locator('.aw-part.on')).toHaveCount(k);
    await page.locator('.do-check').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.feedback')).toHaveClass(/\bok\b/);
  });

  test('widget: the clock is set by dragging the long hand and by keys; a swapped-hands answer gets its note', async ({ page, isMobile }) => {
    await seed(page, { grade: 2 });
    await forceKind(page, 'widget');
    await continueToAtlas(page);
    await startQuest(page, 'Time to Five Minutes');

    let cur = await nextProblem(page);
    await settle(page);
    const cv = page.locator('.aw-clock canvas');
    const value = async () => Number(await cv.getAttribute('aria-valuenow'));
    expect(await value()).toBe(0); // 12:00
    // Drag a quarter turn clockwise, from 12 to 3: 15 minutes.
    await cv.scrollIntoViewIfNeeded();
    const b = (await cv.boundingBox())!;
    const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const R = Math.max(40, Math.min(b.height / 2 - 30, b.width / 2 - 34)) * 0.6;
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = -Math.PI / 2 + (i / 12) * (Math.PI / 2);
      return { x: c.x + R * Math.cos(a), y: c.y + R * Math.sin(a) };
    });
    await dragPath(page, isMobile, arc);
    await expect.poll(value).toBe(15);
    // Then keys: Page Up for hours, arrows for 5-minute steps.
    const target = (cur.p.task.h % 12) * 60 + cur.p.task.m;
    await cv.focus();
    let now = await value();
    const hours = Math.floor((target - now + 720) / 60) % 12;
    for (let i = 0; i < hours; i++) await page.keyboard.press('PageUp');
    now = await value();
    const steps = (target - now) / 5;
    for (let i = 0; i < Math.abs(steps); i++) await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft');
    expect(await value()).toBe(target);
    await check(page);

    // A known wrong answer (hands swapped, an hour off, or a five slipped) gets its targeted note.
    cur = await nextQuestion(page, cur.seq);
    const w = cur.p.wrong![0];
    const wrongT = (w.v.h % 12) * 60 + w.v.m;
    await expect.poll(value).toBe(0); // the new clock starts at 12:00
    await cv.focus();
    for (let i = 0; i < Math.floor(wrongT / 60); i++) await page.keyboard.press('PageUp');
    for (let i = 0; i < (wrongT % 60) / 5; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(value).toBe(wrongT);
    await check(page, { ok: false, mis: w.mis });
    // The clock stays as it was set, and the learner fixes it with a guided clock, then sets one like it alone.
    await expect(page.locator('.cx-first')).toContainText('Your clock shows');
    // Then the quest goes on with its next question.
    await nextProblem(page, await finishCorrection(page));
  });

  test('widget: 3D base-ten blocks are built with the buttons', async ({ page, isMobile }) => {
    await seed(page, { grade: 2 });
    await forceKind(page, 'widget');
    await continueToAtlas(page);
    await startQuest(page, 'Hundreds, Tens & Ones');

    const cur = await nextProblem(page);
    expect(cur.p.task.w).toBe('blocks');
    await expect(page.locator('.ans-widget canvas')).toBeVisible();
    const v = cur.p.task.value;
    // Each button is named by what it shows, then what it does: "+100, Add a hundred".
    const add = async (label: string, n: number) => {
      for (let i = 0; i < n; i++) await press(page.getByRole('button', { name: new RegExp(`, ${label}$`) }), isMobile);
    };
    await add('Add a hundred', Math.floor(v / 100));
    await add('Add a ten', Math.floor(v / 10) % 10);
    await add('Add a one', (v % 10) + 1);
    await press(page.getByRole('button', { name: /, Take away a one$/ }), isMobile); // one too many, then fixed
    await expect(page.locator('.ans-widget canvas')).toHaveAttribute('aria-label', new RegExp(`${Math.floor(v / 100)} hundreds?, ${Math.floor(v / 10) % 10} tens?, ${v % 10} ones?`));
    await check(page);
  });

  test('expression: typed on the math keyboard or the keyboard, graded by equivalence and form', async ({ page, isMobile }) => {
    await seed(page, { grade: 9 });
    await forceKind(page, 'expr');
    await continueToAtlas(page);
    await startQuest(page, 'Polynomial Arithmetic');

    let cur = await nextProblem(page);
    const box = page.locator('.expr-box');
    /** Type on the on-screen keys (phone) or the physical keyboard. */
    const enter = async (text: string) => {
      if (!isMobile) {
        await box.fill(text);
        return;
      }
      await press(page.getByRole('button', { name: 'clear' }), true);
      const names: Record<string, string> = { '+': 'plus', '-': 'minus', '^': 'to the power', '(': 'open bracket', ')': 'close bracket', '.': 'point' };
      for (const ch of text.replace(/\s+/g, '')) await press(page.locator('.mathkb').getByRole('button', { name: names[ch] ?? ch, exact: true }), true);
    };
    // The product itself is equal but not multiplied out: the learner is asked to rewrite it, with no penalty.
    const product = /\$(.+)\$/.exec(cur.p.q)![1].replace(/\s+/g, '');
    await enter(product);
    await page.locator('.do-check').click();
    await expect(page.locator('.do-msg')).toContainText('multiply out');
    await expect(page.locator('.feedback')).toHaveCount(0);
    // The expanded answer in another order is right.
    const terms = (cur.p.answer as unknown as string).replace(/\s+/g, '').match(/[+-]?[^+-]+/g)!;
    await enter(terms.reverse().join('+').replace(/\+-/g, '-').replace(/^\+/, ''));
    await expect(page.locator('.expr-preview')).toContainText('Reads as');
    await check(page);

    // A known wrong expression shows its misconception.
    cur = await nextQuestion(page, cur.seq);
    const w = cur.p.wrong![0];
    await enter(w.v);
    await check(page, { ok: false, mis: w.mis });
  });

  test('graph: points are plotted by tap and a line is placed by two taps; a parabola by keyboard', async ({ page, isMobile }) => {
    await seed(page, { grade: 9, freeRoam: true });
    await forceKind(page, 'graph');
    await continueToAtlas(page);

    // Plot a point (Grade 5, first quadrant).
    await startQuest(page, 'The Coordinate Plane');
    let cur = await nextProblem(page);
    const [px, py] = cur.p.task.pts[0];
    await tapAt(page, isMobile, await gridPoint(page, cur.p.view!, px, py));
    await expect(page.locator('.gp [aria-live]')).toContainText(`Points: (${px}, ${py})`);
    await check(page);

    // An inequality: two taps place the boundary, then the toggles pick the line and the side.
    await page.goto('/');
    await continueToAtlas(page);
    await startQuest(page, 'Linear Inequalities');
    cur = await nextProblem(page);
    const { m, b, op } = cur.p.task;
    // Two points on the boundary, away from the handles' starting places (a tap on a handle selects it).
    const start = (await page.locator('.gp [aria-live]').textContent()) ?? '';
    const xs = [-2, -1, 0, 1, 2].filter((x) => Number.isInteger(m * x + b) && Math.abs(m * x + b) <= 6 && !start.includes(`(${x}, ${m * x + b})`));
    await tapAt(page, isMobile, await gridPoint(page, cur.p.view!, xs[0], m * xs[0] + b));
    await tapAt(page, isMobile, await gridPoint(page, cur.p.view!, xs[xs.length - 1], m * xs[xs.length - 1] + b));
    await press(page.getByRole('button', { name: op.endsWith('=') ? 'Solid' : 'Dashed', exact: true }), isMobile);
    await press(page.getByRole('button', { name: op.startsWith('>') ? 'Above' : 'Below', exact: true }), isMobile);
    await check(page);

    // A parabola by keyboard only: arrows move the vertex, Space switches to the second point.
    await page.goto('/');
    await continueToAtlas(page);
    await startQuest(page, 'Quadratic Functions');
    cur = await nextProblem(page);
    const { a, h, k } = cur.p.task;
    const cv = page.locator('.gp-canvas canvas');
    const live = page.locator('.gp [aria-live]');
    const at = async () => (/vertex \((-?\d+), (-?\d+)\) through \((-?\d+), (-?\d+)\)/.exec((await live.textContent()) ?? '') ?? []).slice(1).map(Number);
    const moveTo = async (i: 0 | 2, x: number, y: number) => {
      const p = await at();
      for (let s = 0; s < Math.abs(x - p[i]); s++) await page.keyboard.press(x > p[i] ? 'ArrowRight' : 'ArrowLeft');
      for (let s = 0; s < Math.abs(y - p[i + 1]); s++) await page.keyboard.press(y > p[i + 1] ? 'ArrowUp' : 'ArrowDown');
    };
    // The readout fills in once the pad is ready (later on slow CI runners): only then can the moves be counted from it.
    await settle(page);
    await expect(live).toContainText(/vertex \(-?\d+, -?\d+\) through \(-?\d+, -?\d+\)/);
    // A new question takes focus as it comes in (its text, 60 ms after it is drawn, later on a busy runner):
    // focus the graph only once the card has settled, and make sure it kept focus before using the keys.
    await cv.focus();
    await expect(cv).toBeFocused();
    const dx = a === 0.5 ? 2 : 1;
    // Move the second point first, out of the vertex's way, then the vertex.
    await page.keyboard.press('Space');
    await moveTo(2, h + dx, k + a * dx * dx);
    await page.keyboard.press('Space');
    await moveTo(0, h, k);
    expect(await at()).toEqual([h, k, h + dx, k + a * dx * dx]);
    await page.locator('.do-check').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.feedback')).toHaveClass(/\bok\b/);
  });

  test('order: cards are dragged into order by touch or mouse; proof steps are ordered by keyboard', async ({ page, isMobile }) => {
    await seed(page, { grade: 1, freeRoam: true });
    await forceKind(page, 'order');
    await continueToAtlas(page);
    await startQuest(page, 'More, Fewer, the Same');

    const cur = await nextProblem(page);
    await settle(page);
    const order = async () => page.locator('.ord-item').evaluateAll((els) => els.map((el) => Number((el as HTMLElement).dataset.item)));
    // Drag each card by its grip into place, top to bottom.
    for (let pos = 0; pos < cur.p.items!.length; pos++) {
      const o = await order();
      const from = o.indexOf(pos);
      if (from === pos) continue;
      const grip = page.locator(`.ord-item[data-item="${pos}"] .ord-grip`);
      const target = page.locator('.ord-item').nth(pos);
      const g = await center(grip);
      const tb = (await target.boundingBox())!;
      const to = { x: g.x, y: tb.y + tb.height * 0.2 };
      await dragPath(page, isMobile, line(g, to, 12));
      await expect.poll(async () => (await order())[pos]).toBe(pos);
    }
    await expectNoSideScroll(page, 'order');
    await check(page);

    // Keyboard: Space picks a statement up, arrows move it, Space drops it (a two-column proof).
    await page.goto('/');
    await continueToAtlas(page);
    await startQuest(page, 'Triangle Congruence');
    const proof = await nextProblem(page);
    const after: number[][] | undefined = (await page.evaluate(() => (window as any).__axiomProblem.after)) ?? undefined;
    expect(after).toBeTruthy();
    for (let pos = 0; pos < proof.p.items!.length; pos++) {
      const o = await order();
      const from = o.indexOf(pos);
      if (from === pos) continue;
      await page.locator(`.ord-item[data-item="${pos}"]`).focus();
      await page.keyboard.press('Space');
      for (let s = 0; s < from - pos; s++) await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Space');
    }
    expect(await order()).toEqual(proof.p.items!.map((_, i) => i));
    await page.locator('.do-check').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.feedback')).toHaveClass(/\bok\b/);
  });

  test('a boss fight with hands-on questions, won and with a miss explained', async ({ page }) => {
    await seed(page, { grade: 2, freeRoam: true });
    await forceKind(page, 'widget');
    await continueToAtlas(page);
    const side = page.locator('aside.side');
    if (await side.evaluate((el) => el.classList.contains('collapsed'))) await page.getByRole('button', { name: 'Realms, strands and threads panel' }).click();
    await page.locator('.realm-item').nth(2).locator('.boss-ic').click();
    await expect(page.locator('.boss-stage')).toBeVisible();

    const done = page.locator('.modal');
    let seq = 0;
    let hands = 0;
    let missed = false;
    for (let i = 0; i < 20 && !(await done.isVisible()); i++) {
      const cur = await nextProblem(page, seq);
      seq = cur.seq;
      if (cur.p.kind === 'widget') hands++;
      const miss = !missed && cur.p.kind === 'widget';
      const a = await answer(page, cur.p, !miss, { tagged: true });
      if (miss) {
        missed = true;
        const fb = page.locator('.boss .feedback.no');
        await expect(fb).toContainText('The answer was');
        await expect(fb.locator(`.mis-note[data-mis="${a.mis}"]`)).toBeVisible();
        await fb.getByRole('button', { name: /Continue/ }).click();
      } else await expect.poll(async () => (await done.isVisible()) || (await page.evaluate(() => (window as any).__axiomProblemSeq)) > seq).toBe(true);
    }
    await expect(page.locator('.modal h2')).toContainText('is defeated!');
    expect(hands).toBeGreaterThan(2);
    expect(missed).toBe(true);
  });

  test('the Review Orbit asks hands-on questions', async ({ page }) => {
    // Fading stars on concepts whose questions can be graphs.
    const ids = ['g5-coord', 'g6-coord4', 'g8-slope', 'g8-linfunc', 'g8-systems'];
    await seed(page, { grade: 8, progress: Object.fromEntries(ids.map((id) => [id, playedAgo(1, 9)])) });
    await forceKind(page, 'graph');
    await continueToAtlas(page);
    await page.locator('.recs .review-rec').click();
    await expect(page.locator('.screen-review')).toBeVisible();
    let seq = 0;
    for (let i = 0; i < 5; i++) {
      const cur = await nextProblem(page, seq);
      seq = cur.seq;
      expect(cur.p.kind).toBe('graph');
      await answer(page, cur.p, true);
      await expect(page.locator('.feedback')).toContainText('shines again');
      await page.locator('.feedback .btn-primary').click();
    }
    await expect(page.locator('.rev-done')).toContainText('You answered 5 of 5 right');
  });

  test('the placement check asks hands-on questions where a concept has them', async ({ page }) => {
    await seed(page, { grade: 2 });
    await forceKind(page, 'widget');
    await continueToAtlas(page);
    await page.locator('.player-chip').click();
    await page.getByRole('button', { name: /Take the placement check/ }).click();
    await page.getByRole('button', { name: /Start the check/ }).click();
    const log = await playPlacement(page, (grade) => grade < 2);
    expect(log.length).toBeGreaterThanOrEqual(10);
    expect(log.filter((s) => s.kind === 'widget').length).toBeGreaterThan(0);
    await expect(page.locator('.plc-done')).toContainText('You’re placed!');
    expect((await readSave(page)).placement).toMatchObject({ grade: 2 });
  });
});
