import { test, expect, seed, continueToAtlas, readSave, expectNoSideScroll, playPlacement } from './fixtures';

test('a Strategist takes the placement check from the profile, with a clock, and can finish early', async ({ page }) => {
  await seed(page, { grade: 7 });
  await continueToAtlas(page);
  await page.locator('.player-chip').click();
  await expect(page.locator('.placement-panel')).toContainText('Answer 10–15 quick questions');
  await page.getByRole('button', { name: /Take the placement check/ }).click();

  await expect(page.locator('.plc-points')).toContainText('45-second clock');
  await expectNoSideScroll(page, 'placement intro');
  await page.getByRole('button', { name: /Start the check/ }).click();
  await expect(page.locator('.plc .timer-bar')).toBeVisible(); // grades 6+ have a clock

  // Three answers from a learner at grade level, then "Finish early" uses what the check has so far.
  const log = await playPlacement(page, (grade) => grade < 7, { finishAfter: 3 });
  expect(log).toHaveLength(3);
  await expect(page.locator('.plc-done')).toContainText('You’re placed!');
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();

  const save = await readSave(page);
  expect(save.placement).toMatchObject({ grade: 7, asked: 3 });
  expect(save.placement.assumed).toBeGreaterThan(50); // Kindergarten–Grade 5 at least
  expect(save.progress['k-count'].assumed).toBe(true);

  // The profile reports the check and offers a retake.
  await page.locator('.player-chip').click();
  await expect(page.locator('.placement-panel')).toContainText('3 questions');
  await expect(page.locator('.placement-panel')).toContainText(`${save.placement.assumed} ideas assumed known`);
  await expect(page.getByRole('button', { name: /Retake the placement check/ })).toBeVisible();
  await expectNoSideScroll(page, 'profile');
});
