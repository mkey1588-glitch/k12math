/**
 * Mastery from evidence, the correction loop and the shorter path to practice
 * (docs/MASTERY.md), with Grade 3 "Fractions on the Number Line" (3.NF.A.2)
 * as the end-to-end example and the clock (2.MD.C.7) as the second
 * interactive type:
 *  - a new profile gets one featured first lesson with a reason;
 *  - a 4 out of 6 quest earns a star but is not mastered, and enters review;
 *  - practice alone, then a right review on a later day: mastered;
 *  - a wrong placement fixed by keyboard alone, then one like it alone;
 *  - repeated submissions count once and never skip the feedback;
 *  - after a reload: resume the last lesson, or go to the review that is due;
 *  - a save from before the learning record keeps stars, XP and badges;
 *  - a phone about 390 px wide.
 * Long flows run once (desktop); the first-lesson flow runs at every size.
 */
import { test, expect, seed, nextProblem, answer, readSave, playQuest, finishCorrection, timeTravel, expectNoSideScroll, playedAgo, saveFor, SAVE_KEY, type Page } from './fixtures';

const once = (name: string) => test.skip(name !== 'desktop', 'one size is enough for this flow');

/** A new quest question takes focus as it comes in (its text, 60 ms after it is drawn): wait for that before using the keys. */
async function questionFocused(page: Page) {
  await expect(page.locator('.prob-card .prob-q').first()).toBeFocused();
}

async function tabTo(page: Page, selector: string, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((sel) => !!document.activeElement?.matches(sel), selector)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${selector}`);
}

/** Open a lesson through its link (the `?lesson=` entry point) and start its quest. */
async function startFractionQuest(page: Page) {
  await page.goto('/?lesson=g3-fracline');
  await expect(page.locator('.screen-lesson h1')).toHaveText('Fractions on the Number Line');
  await page.getByRole('button', { name: /Start Quest/ }).click();
}

/** Onboarding for a new Grade 3 explorer, skipping the placement check. */
async function signUpGrade3(page: Page, url = '/') {
  await page.goto(url);
  if (url === '/') await page.getByRole('button', { name: /Begin Your Journey/ }).click();
  await page.locator('.name-input').fill('Nova');
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.locator('.grade-opt', { hasText: 'age 8–9' }).click();
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.getByRole('heading', { name: 'Your first lesson' })).toBeVisible();
}

test.describe('a new profile', () => {
  test('gets one first lesson with a reason, what to review first, and the way to the full path', async ({ page }) => {
    await signUpGrade3(page);
    const card = page.locator('.first-lesson');
    await expect(card.locator('.fl-title')).toHaveText('Multiplication: Equal Groups');
    await expect(card.locator('.fl-why')).toContainText('a Grade 3 idea, right at your level');
    await expect(card.locator('.avail-tag')).toHaveText(/Available now/);
    // One or two prerequisites, never more, each with why.
    const items = card.locator('.review-first li');
    expect(await items.count()).toBeGreaterThan(0);
    expect(await items.count()).toBeLessThanOrEqual(2);
    await expect(items.first()).toContainText('worth a quick refresh');
    await expectNoSideScroll(page, 'first lesson');
    // Start it: the lesson says it is available now and not started.
    await card.locator('.fl-start').click();
    await expect(page.locator('.screen-lesson h1')).toHaveText('Multiplication: Equal Groups');
    await expect(page.locator('.lesson-head .avail-tag')).toBeVisible();
    await expect(page.locator('.lesson-head .learn-tag')).toContainText('Not started');
  });

  test('finds the full prerequisite path from the first lesson', async ({ page }, info) => {
    once(info.project.name);
    await signUpGrade3(page);
    await page.locator('.first-lesson .path-link').click();
    await expect(page.locator('.screen-atlas')).toBeVisible();
    await expect(page.locator('.ccard .path-list h3')).toBeFocused();
    await expect(page.locator('.ccard h2')).toHaveText('Multiplication: Equal Groups');
  });

  test('arriving through a lesson link sets up an explorer, then features that lesson', async ({ page }, info) => {
    once(info.project.name);
    await signUpGrade3(page, '/?lesson=g3-fracline');
    await expect(page.locator('.first-lesson .fl-title')).toHaveText('Fractions on the Number Line');
    await expect(page.locator('.first-lesson .fl-why')).toContainText('You opened a link to this lesson.');
    // Unit Fractions is a Grade 3 idea not started yet: worth reviewing first.
    await expect(page.locator('.first-lesson .review-first li').first()).toContainText('Unit Fractions');
    await page.locator('.first-lesson .fl-start').click();
    await expect(page.locator('.screen-lesson h1')).toHaveText('Fractions on the Number Line');
  });
});

test.describe('mastery from evidence', () => {
  test('4 of 6 on the fraction quest: a star and XP, not mastered, and back for review the next day', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    const log = await playQuest(page, [true, true, false, true, false, true]);
    expect(log.filter((a) => a.correct)).toHaveLength(4);
    await expect(page.locator('.big-stars')).toHaveAttribute('aria-label', '1 of 3 stars');
    await expect(page.locator('.res-learn .learn-tag')).not.toContainText('Mastered');
    const s = await readSave(page);
    const p = s.progress['g3-fracline'];
    expect(p.stars).toBe(1);
    expect(s.xp).toBeGreaterThan(0);
    // Two first tries missed, two guided fixes (help), and six right alone: four in the quest, two follow-ups.
    expect(p.ev).toMatchObject({ missed: 2, helped: 2, solo: 6, later: 0 });
    expect(p.ev.confirmedAt).toBeUndefined();
    expect(s.stats.answered).toBe(1 + 6); // the seeded save's one, then the quest's six (corrections are not scored)
    // The profile: a star, nothing mastered.
    await page.evaluate(() => (window as any).__axiom.go('profile'));
    await expect(page.locator('.prof-head .res-stats > div', { hasText: 'Mastered' }).locator('b')).toHaveText('0');
    await expect(page.locator('.learn-record [data-id="g3-fracline"]')).toBeVisible();
    // A day later its review is due: the Atlas leads with the Review Orbit, which asks about it.
    await timeTravel(page, 1.1);
    await page.getByRole('button', { name: /Continue as/ }).click();
    await expect(page.locator('.recs .review-rec')).toContainText('1 review due');
    await page.locator('.recs .review-rec').click();
    await expect(page.locator('.prob-card[data-concept="g3-fracline"]').first()).toBeVisible();
  });

  test('practiced alone, then right in a review a day later: mastered', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    await playQuest(page, 'all');
    await expect(page.locator('.res-learn .learn-tag')).toContainText('Practiced');
    expect((await readSave(page)).progress['g3-fracline'].ev.practicedAt).toBeGreaterThan(0);
    // Three stars space the first review out to a week.
    await timeTravel(page, 7.1);
    await page.getByRole('button', { name: /Continue as/ }).click();
    await page.locator('.recs .review-rec').click();
    const cur = await nextProblem(page);
    await answer(page, cur.p, true);
    await expect(page.locator('.feedback')).toHaveClass(/\bok\b/);
    const p = (await readSave(page)).progress['g3-fracline'];
    expect(p.ev.later).toBe(1);
    expect(p.ev.confirmedAt).toBeGreaterThan(p.ev.practicedAt);
    await page.evaluate(() => (window as any).__axiom.go('profile'));
    await expect(page.locator('.prof-head .res-stats > div', { hasText: 'Mastered' }).locator('b')).toHaveText('1');
    await expect(page.locator('.learn-record details[data-state="mastered"] [data-id="g3-fracline"]')).toBeVisible();
  });
});

test.describe('the correction loop', () => {
  test('by keyboard alone: a wrong placement, the guided line, and one like it alone', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    const first = await nextProblem(page);
    const d = first.p.denom!;
    const n = Math.round(first.p.answer * d);
    await questionFocused(page);
    await tabTo(page, '.prob-card .place-wrap canvas');
    // The keys are explained under the line, and the first press lands one jump from 0.
    await expect(page.locator('.place-help')).toContainText('the first press lands one jump from 0');
    await expect(page.locator('.prob-card .place-wrap canvas')).toHaveAttribute('aria-valuetext', /No marker yet/);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.prob-card .place-wrap canvas')).toHaveAttribute('aria-valuetext', /^Marker at one over (two|four)/);
    // Counting the marks instead of the jumps: one jump too far.
    for (let i = 1; i < n + 1; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const panel = page.locator('.feedback.correction');
    await expect(panel.locator('.mis-note')).toHaveAttribute('data-mis', 'line-count-marks');
    await expect(panel.locator('.cx-first')).toContainText('Your marker is at');
    await expect(panel.locator('.cx-step-head').first()).toBeFocused();
    // Tab into the guided line: the jumps are counted aloud as the marker moves.
    await page.keyboard.press('Tab');
    const guided = panel.locator('.cx-step .place-wrap canvas').first();
    await expect(guided).toBeFocused();
    for (let i = 0; i < n; i++) await page.keyboard.press('ArrowRight');
    await expect(guided).toHaveAttribute('aria-valuetext', /jumps? of one over (two|four) from zero$/);
    await page.keyboard.press('Enter');
    await expect(panel.locator('.cx-next')).toBeFocused();
    const guidedSeq = (await nextProblem(page, first.seq)).seq;
    await page.keyboard.press('Enter');
    // The follow-up, alone: focus on its heading, then the line.
    const fu = await nextProblem(page, guidedSeq);
    expect(fu.p.answer === first.p.answer && fu.p.denom === d).toBe(false);
    await expect(panel.locator('.cx-follow .cx-step-head')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(panel.locator('.cx-follow .place-wrap canvas')).toBeFocused();
    const nf = Math.round(fu.p.answer * fu.p.denom!);
    for (let i = 0; i < nf; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(panel.locator('.cx-result.ok')).toBeVisible();
    await expect(panel.locator('.cx-done')).toBeFocused();
    // The record: one miss, one helped fix, one right alone (the independent retry).
    expect((await readSave(page)).progress['g3-fracline'].ev).toMatchObject({ missed: 1, helped: 1, solo: 1 });
    // On to question 2 of the quest: one heart was lost, for the first try only.
    await page.keyboard.press('Enter');
    await nextProblem(page, fu.seq);
    await expect(page.locator('.prob-num')).toHaveText('Question 2 of 6');
    await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '2 of 3 hearts left');
  });

  test('an unclear placement gets a diagnostic question first', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    // A marker at 0 is unclear for 2/4 or 3/4 (not one jump off, not a whole number, not from the end).
    // Fractions with a top of 1 have no unclear place on a 0–1 line, so answer those right and go on.
    let first = await nextProblem(page);
    for (let i = 0; i < 5 && Math.round(first.p.answer * first.p.denom!) < 2; i++) {
      await answer(page, first.p, true);
      await page.locator('.feedback .btn-primary').click();
      first = await nextProblem(page, first.seq);
    }
    test.skip(Math.round(first.p.answer * first.p.denom!) < 2, 'no fraction with a top of 2 or more came up');
    await questionFocused(page);
    await tabTo(page, '.prob-card .place-wrap canvas');
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    const panel = page.locator('.feedback.correction');
    await expect(panel.locator('.cx-step-head').first()).toHaveText('First, a quick question');
    const diag = await nextProblem(page, first.seq);
    expect(diag.p.kind).toBe('mc');
    expect(diag.p.choices![diag.p.answer!]).toBe(String(first.p.denom));
    await finishCorrection(page);
  });

  test('the clock: a known wrong time is kept, fixed with what it missed shown, then one like it alone', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 2 });
    await page.addInitScript(() => ((window as any).__axiomKind = 'widget'));
    await page.goto('/?lesson=g2-time');
    await page.getByRole('button', { name: /Start Quest/ }).click();
    const cur = await nextProblem(page);
    expect(cur.p.task.w).toBe('clock');
    // The first known wrong answer for this time: usually the hands swapped (or, when that would also be right, a five miscounted).
    const a = await answer(page, cur.p, false);
    const how: Record<string, string> = {
      'clock-hands-swap': 'The short hand shows the hour',
      'clock-count-fives': 'Count by fives from 12',
      'clock-hour-past': 'The hour is the number the short hand has just passed',
    };
    expect(Object.keys(how)).toContain(a.mis);
    const panel = page.locator('.feedback.correction');
    await expect(panel.locator(`.mis-note[data-mis="${a.mis}"]`)).toBeVisible();
    await expect(panel.locator('.cx-first')).toContainText('Your clock shows');
    await expect(panel.locator('.cx-how')).toContainText(how[a.mis!]);
    await page.evaluate(() => ((window as any).__axiomKind = undefined));
    await finishCorrection(page);
    expect((await readSave(page)).progress['g2-time'].ev).toMatchObject({ missed: 1, helped: 1, solo: 1 });
  });

  test('repeated submissions count once and never skip the feedback', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    const first = await nextProblem(page);
    const n = Math.round(first.p.answer * first.p.denom!);
    const line = page.locator('.prob-card .place-wrap canvas');
    await questionFocused(page);
    await tabTo(page, '.prob-card .place-wrap canvas');
    for (let i = 0; i < n; i++) await page.keyboard.press('ArrowRight');
    // Enter held down: the first press checks, the repeats press nothing (not even Next).
    await page.keyboard.down('Enter');
    await expect(page.locator('.feedback.ok')).toBeVisible();
    await expect(page.locator('.feedback .btn-primary')).toBeFocused();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(page.locator('.prob-num')).toHaveText('Question 1 of 6');
    // Lock it in, clicked again and again after the answer: nothing more is recorded.
    await page.locator('.prob-card .place-wrap .btn-primary').dblclick({ force: true });
    await line.press('Enter');
    expect((await readSave(page)).progress['g3-fracline'].ev).toMatchObject({ solo: 1, missed: 0, helped: 0 });
    // One deliberate press goes on.
    await page.locator('.feedback .btn-primary').click();
    await nextProblem(page, first.seq);
    await expect(page.locator('.prob-num')).toHaveText('Question 2 of 6');
  });
});

test.describe('after a reload', () => {
  test('resumes the last lesson, or goes to the review that is due', async ({ page }, info) => {
    once(info.project.name);
    // A 2-star Time to Five Minutes, played 3 days ago: its review is due now.
    await seed(page, { grade: 3, progress: { 'g2-time': playedAgo(2, 3) } });
    await page.goto('/?lesson=g3-fracline');
    await expect(page.locator('.screen-lesson h1')).toHaveText('Fractions on the Number Line');
    await page.goto('/');
    await page.getByRole('button', { name: /Continue as/ }).click();
    await expect(page.locator('.recs .rec').first()).toContainText('Resume: Fractions on the Number Line');
    await expect(page.locator('.recs .review-rec')).toContainText('1 review due');
    await page.locator('.recs .resume-rec').click();
    await expect(page.locator('.screen-lesson h1')).toHaveText('Fractions on the Number Line');
    // The `?review` link goes straight to the review that is due.
    await page.goto('/?review');
    await expect(page.locator('.prob-card[data-concept="g2-time"]').first()).toBeVisible();
  });
});

test.describe('saves from before the learning record', () => {
  test('keep their stars, XP and badges; earlier progress is confirmed by a review', async ({ page }, info) => {
    once(info.project.name);
    const old = { ...saveFor({ grade: 3, progress: { 'g2-time': playedAgo(3, 8), 'k-add': playedAgo(1, 0.5) } }), xp: 640, badges: ['first-steps', 'triple'] };
    await page.addInitScript(
      ([key, s]) => {
        if (sessionStorage.getItem('e2e-seeded')) return;
        localStorage.setItem(key as string, JSON.stringify(s));
        sessionStorage.setItem('e2e-seeded', '1');
      },
      [SAVE_KEY, old] as const,
    );
    await page.goto('/');
    await page.getByRole('button', { name: /Continue as/ }).click();
    await page.evaluate(() => (window as any).__axiom.go('profile'));
    await expect(page.locator('.prof-head .res-stats > div', { hasText: 'Stars' }).locator('b')).toHaveText('4');
    await expect(page.locator('.prof-head')).toContainText('640 XP');
    await expect(page.locator('.badges .badge.on')).toHaveCount(2);
    await expect(page.locator('.prof-head .res-stats > div', { hasText: 'Mastered' }).locator('b')).toHaveText('0');
    // Three stars: practiced (from earlier progress); one star: learning.
    await expect(page.locator('.learn-record details[data-state="practiced"] [data-id="g2-time"]')).toContainText('earlier progress');
    await expect(page.locator('.learn-record details[data-state="learning"] [data-id="k-add"]')).toBeVisible();
    // Its review is due (3 stars, played 8 days ago): answered right, it is mastered.
    await page.evaluate(() => (window as any).__axiom.go('review'));
    const cur = await nextProblem(page);
    expect(await page.locator('.prob-card').first().getAttribute('data-concept')).toBe('g2-time');
    await answer(page, cur.p, true);
    await expect(page.locator('.feedback')).toHaveClass(/\bok\b/);
    const s = await readSave(page);
    expect(s.v).toBe(3);
    expect(s.xp).toBeGreaterThanOrEqual(640);
    expect(s.badges).toEqual(expect.arrayContaining(['first-steps', 'triple']));
    expect(s.progress['g2-time'].stars).toBe(3);
    expect(s.progress['g2-time'].ev.confirmedAt).toBeGreaterThan(0);
  });
});

test.describe('a phone about 390 px wide', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  test('the correction loop fits, and its buttons are big enough to tap', async ({ page }, info) => {
    once(info.project.name);
    await seed(page, { grade: 3 });
    await startFractionQuest(page);
    const first = await nextProblem(page);
    await answer(page, first.p, false);
    await expect(page.locator('.feedback.correction')).toBeVisible();
    await expectNoSideScroll(page, 'correction at 390 px');
    for (const sel of ['.cx-step .place-wrap .btn-primary', '.cx-step .nudge button']) {
      for (const b of await page.locator(sel).all()) {
        // Layout size, not the box: a new card enters at 98% scale for a moment.
        expect(await b.evaluate((el: HTMLElement) => Math.min(el.offsetWidth, el.offsetHeight)), sel).toBeGreaterThanOrEqual(44);
      }
    }
    await finishCorrection(page);
    await expectNoSideScroll(page, 'after the correction at 390 px');
  });

  test('the first lesson fits', async ({ page }, info) => {
    once(info.project.name);
    await signUpGrade3(page);
    await expectNoSideScroll(page, 'first lesson at 390 px');
    const box = (await page.locator('.first-lesson .fl-start').boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });
});
