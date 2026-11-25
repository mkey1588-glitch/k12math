import { test, expect, seed, continueToAtlas, nextProblem, answer, readSave, expectNoSideScroll, playedAgo, DAY } from './fixtures';

// An old (version 1) save: stars earned days to weeks ago. Each first review is
// due 1, 3 or 7 days after the star (1, 2 or 3 stars), so six stars are fading.
const progress = {
  'k-add': playedAgo(2, 10),
  'g1-length': playedAgo(1, 6),
  'g1-time': playedAgo(2, 12),
  'g2-shapes': playedAgo(3, 30),
  'g2-graphs': playedAgo(1, 4),
  'g2-money': playedAgo(1, 3),
  // Fresh: earned a few hours ago, and 3 stars two days ago (due in five days).
  'g3-mult': playedAgo(1, 0.2),
  'g2-skipcount': playedAgo(3, 2),
};
const FADING = ['k-add', 'g1-length', 'g1-time', 'g2-shapes', 'g2-graphs', 'g2-money'];

test('fading stars come back in the daily Review Orbit', async ({ page }) => {
  await seed(page, { grade: 3, progress });
  await continueToAtlas(page);

  // The old save loaded with its stars, and the fading ones lead the recommendations.
  const card = page.locator('.recs .review-rec');
  await expect(card).toContainText('Review Orbit');
  await expect(card).toContainText('6 stars fading · 5 questions');
  const before = await readSave(page);
  expect(before.v).toBe(2);
  for (const [id, p] of Object.entries(progress)) expect(before.progress[id].stars, id).toBe(p.stars);

  // Fading stars are drawn dimmer on the scope chart.
  await page.locator('button[title="Scope & sequence chart"]').click();
  await expect(page.locator('.map-chip.done')).toHaveCount(8);
  await expect(page.locator('.map-chip.fading')).toHaveCount(6);
  await page.getByRole('button', { name: /Galaxy/ }).click();

  await page.locator('.recs .review-rec').click();
  await expect(page.locator('.screen-review')).toBeVisible();
  await expectNoSideScroll(page, 'review');

  // Five interleaved questions: a different concept each time. Miss the third.
  const asked: string[] = [];
  let seq = 0;
  for (let i = 0; i < 5; i++) {
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    const id = (await page.locator('.prob-card').last().getAttribute('data-concept'))!;
    asked.push(id);
    const ok = i !== 2;
    await answer(page, cur.p, ok);
    const fb = page.locator('.feedback');
    await expect(fb).toHaveClass(ok ? /\bok\b/ : /\bno\b/);
    await expect(fb).toContainText(ok ? 'shines again' : 'come back tomorrow');
    await fb.locator('.btn-primary').click();
  }
  expect(new Set(asked).size).toBe(5);
  for (const id of asked) expect(FADING).toContain(id);

  const done = page.locator('.rev-done');
  await expect(done).toContainText('Orbit complete');
  await expect(done).toContainText('You answered 4 of 5 right');
  await expect(done.locator('.unlocks').first()).toContainText('Restored');
  await expect(done).toContainText('Back tomorrow');
  await expect(done).toContainText('5 review questions left today.');
  await expectNoSideScroll(page, 'review summary');

  const after = await readSave(page);
  const now = Date.now();
  expect(after.review.done).toBe(5);
  for (const [i, id] of asked.entries()) {
    const rv = after.progress[id].rv;
    if (i === 2) {
      // A miss starts over: back tomorrow.
      expect(rv.n, id).toBe(0);
      expect(rv.due - now).toBeGreaterThan(0.9 * DAY);
      expect(rv.due - now).toBeLessThan(1.1 * DAY);
    } else {
      // A right answer moves the next review out (3 days or more).
      expect(rv.due - now, id).toBeGreaterThan(2.9 * DAY);
    }
    expect(after.progress[id].stars, id).toBe(progress[id as keyof typeof progress].stars); // stars are never taken away
    expect(after.progress[id].know, id).toBeGreaterThan(0);
  }

  // One fading star is left for another orbit today.
  await done.getByRole('button', { name: /Atlas/ }).click();
  await expect(page.locator('.recs .review-rec')).toContainText('1 star fading · 2 questions');
});
