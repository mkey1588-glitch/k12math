/**
 * The placement check's result leads somewhere: the Atlas offers its
 * suggested starting lesson (the first concept on the check's frontier) with
 * a short reason, labels the placement estimate apart from the selected
 * grade, and opens the lesson directly. A returning learner keeps a separate
 * way to resume the last lesson; a refresh keeps both, with stars, mastery and
 * the stored placement. Dismissing the Atlas tour sticks, also for a learner
 * who took the placement check but has answered no quest questions yet.
 */
import { test, expect, seed, continueToAtlas, playPlacement, readSave, saveFor, SAVE_KEY, DAY, type Page } from './fixtures';

const now = Date.now();
const H = 3_600_000;

/** Put a version 3 save on the device before the app loads (once per tab). */
async function seedV3(page: Page, extra: Record<string, unknown>) {
  const s = { ...saveFor({ grade: 3 }), v: 3, recent: null, ...extra };
  await page.addInitScript(
    ([key, save]) => {
      if (sessionStorage.getItem('e2e-seeded')) return;
      localStorage.setItem(key as string, JSON.stringify(save));
      sessionStorage.setItem('e2e-seeded', '1');
    },
    [SAVE_KEY, s] as const,
  );
}

const startCard = (page: Page) => page.locator('.recs .placement-rec');

test('a placement check below the selected grade: the Atlas offers its first frontier lesson, which opens directly', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one size is enough for this flow');
  await seed(page, { grade: 3 });
  await continueToAtlas(page);
  await page.locator('.player-chip').click();
  await page.getByRole('button', { name: /Take the placement check/ }).click();
  await page.getByRole('button', { name: /Start the check/ }).click();
  // A Grade 3 learner who knows Kindergarten and Grade 1, and nothing after: the result is below Grade 3.
  await playPlacement(page, (grade) => grade < 2);
  const done = page.locator('.plc-done');
  await expect(done).toContainText(/You.re working around Grade [0-2]\b/);
  const frontierFirst = (await done.locator('.chips > *').first().textContent())!.replace(/[★☆🔒]/g, '').trim();
  const s = await readSave(page);
  expect(s.placement.start).toBeTruthy();
  expect(Math.round(s.placement.level)).toBeLessThan(3);
  await done.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  // The suggested start matches the check's result (the first lesson on its frontier), with both grades labeled.
  await expect(startCard(page)).toContainText(`Start here: ${frontierFirst}`);
  await expect(startCard(page)).toContainText(`Placement estimate: around Grade ${Math.round(s.placement.level)} · Selected grade: Grade 3`);
  await expect(startCard(page)).toContainText('The first idea your placement check found you ready for.');
  await startCard(page).click();
  await expect(page.locator('.screen-lesson h1')).toHaveText(frontierFirst);
});

test('a returning learner: Resume and the placement start are separate, and a refresh keeps both with the progress', async ({ page }) => {
  const placement = { at: now - DAY, grade: 3, asked: 12, assumed: 0, level: 1.6, start: 'g2-time' };
  const ev = { solo: 4, helped: 0, missed: 1, later: 0, practicedAt: now - 2 * DAY, at: now - 2 * DAY };
  await seedV3(page, {
    placement,
    recent: { id: 'g3-mult', at: now - H, kind: 'lesson' },
    progress: { 'g3-mult': { stars: 2, best: 0.8, plays: 1, mastery: 0.8, last: now - 2 * DAY, lenses: [], visited: true, know: 0.92, knowAt: now - 2 * DAY, ev, rv: { n: 1, at: now - 2 * DAY, due: now + DAY } } },
  });
  const check = async () => {
    await expect(page.locator('.recs .resume-rec')).toContainText('Resume: Multiplication: Equal Groups');
    await expect(startCard(page)).toContainText('Start here: Time to Five Minutes');
    await expect(startCard(page)).toContainText('Placement estimate: around Grade 2 · Selected grade: Grade 3');
  };
  await continueToAtlas(page);
  await check();
  // A refresh keeps the recommendation and the progress, and the stored placement as it was.
  await page.reload();
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await check();
  const s = await readSave(page);
  expect(s.placement).toEqual(placement);
  expect(s.progress['g3-mult'].stars).toBe(2);
  expect(s.progress['g3-mult'].ev).toEqual(ev);
  // Each opens its own lesson.
  await page.locator('.recs .resume-rec').click();
  await expect(page.locator('.screen-lesson h1')).toHaveText('Multiplication: Equal Groups');
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await startCard(page).click();
  await expect(page.locator('.screen-lesson h1')).toHaveText('Time to Five Minutes');
});

test('dismissing the Atlas tour sticks, for a learner placed but with no quest answers yet', async ({ page }) => {
  await seedV3(page, {
    placement: { at: now - H, grade: 3, asked: 11, assumed: 20, level: 3.1, start: 'g3-mult' },
    stats: { correct: 0, answered: 0, bestCombo: 0, blitzBest: 0, days: [] },
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  const tour = page.locator('.tutorial');
  await expect(tour).toBeVisible();
  await tour.getByRole('button', { name: 'Got it!' }).click();
  await expect(tour).toHaveCount(0);
  expect((await readSave(page)).atlasTour).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  // The tour would appear 0.9 s after the Atlas opens: give it time, then check it stayed away.
  await page.waitForTimeout(1500);
  await expect(tour).toHaveCount(0);
});
