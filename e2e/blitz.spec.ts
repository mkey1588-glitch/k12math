import { test, expect, seed, continueToAtlas, openLesson, live, answer, readSave, expectNoSideScroll } from './fixtures';

// Blitz plays the real 60-second round. (A fake clock would let the test skip
// ahead, but it also drives the 3D galaxy's animation frames from fake timers,
// which can flood a busy page and stall Playwright's clicks.)
test('Blitz: a 60-second fluency round records the best score and gives no stars', async ({ page }) => {
  test.setTimeout(240_000);
  await seed(page, { grade: 3 });
  await continueToAtlas(page);
  await openLesson(page, 'Times Tables Fluency');
  await page.getByRole('button', { name: /Blitz/ }).click();
  await expect(page.locator('.chal-top')).toContainText('BLITZ');
  await expect(page.locator('.hint-btn')).toHaveCount(0); // no hints in Blitz
  await expectNoSideScroll(page, 'blitz');

  const results = page.locator('.res-card');
  let seq = 0;
  let right = 0;
  let missChecked = false;
  // Answer until the minute runs out: mostly right, with every fifth answer wrong.
  for (let i = 0; i < 400; i++) {
    await expect.poll(async () => (await results.isVisible()) || (await live(page)).seq > seq, { timeout: 20_000 }).toBe(true);
    if (await results.isVisible()) break;
    const cur = await live(page);
    seq = cur.seq;
    const ok = i % 5 !== 4;
    try {
      await answer(page, cur.p!, ok);
    } catch (e) {
      if (await results.isVisible()) break; // time ran out mid-answer
      throw e;
    }
    if (ok) right++;
    else if (!missChecked) {
      await expect(page.locator('.feedback.no')).toContainText('Answer:'); // a miss shows the right answer
      missChecked = true;
    }
  }

  await expect(results).toBeVisible();
  const title = (await results.locator('h2').textContent()) ?? '';
  const scored = Number(/Blitz: (\d+) correct!/.exec(title)?.[1] ?? NaN);
  expect(missChecked).toBe(true);
  expect(scored).toBeGreaterThanOrEqual(5);
  expect(scored).toBeLessThanOrEqual(right); // the last click can land as the clock runs out
  expect(scored).toBeGreaterThanOrEqual(right - 1);
  const save = await readSave(page);
  expect(save.stats.blitzBest).toBe(scored);
  expect(save.progress['g3-facts'].stars).toBe(0);
});
