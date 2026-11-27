import { test, expect, seed, continueToAtlas, openLesson, playQuest, readSave, expectNoSideScroll } from './fixtures';

test.describe('quests', () => {
  test('Explorer wins a multiple-choice quest with three stars', async ({ page }) => {
    await seed(page, { grade: 0, voice: true });
    await continueToAtlas(page);
    await openLesson(page, 'Putting Together: Addition');
    await expectNoSideScroll(page, 'lesson');
    await page.getByRole('button', { name: /Start Quest/ }).click();

    const log = await playQuest(page, 'all', { useHint: true });
    expect(log).toHaveLength(5); // Explorers play 5 questions
    await expect(page.locator('.res-card h1')).toHaveText('Perfect Quest!');
    await expectNoSideScroll(page, 'results');
    expect((await readSave(page)).progress['k-add'].stars).toBe(3);
  });

  test('Builder wins a number-line quest', async ({ page }) => {
    await seed(page, { grade: 3 });
    await continueToAtlas(page);
    await openLesson(page, 'Fractions on the Number Line');
    await page.getByRole('button', { name: /Start Quest/ }).click();

    const log = await playQuest(page, 'all');
    expect(log).toHaveLength(6); // Builders play 6 questions
    expect(log.every((a) => a.kind === 'place')).toBe(true);
    await expect(page.locator('.res-card h1')).toHaveText('Perfect Quest!');
    expect((await readSave(page)).progress['g3-fracline'].stars).toBe(3);
  });

  test('Builder wins a typed-answer quest', async ({ page }) => {
    await seed(page, { grade: 3 });
    await continueToAtlas(page);
    await openLesson(page, 'Finding the Unknown');
    await page.getByRole('button', { name: /Start Quest/ }).click();

    const log = await playQuest(page, 'all');
    expect(log.some((a) => a.kind === 'num')).toBe(true);
    await expect(page.locator('.res-card h1')).toHaveText('Perfect Quest!');
  });

  test('a failed quest shows targeted feedback for each tagged wrong answer', async ({ page }) => {
    await seed(page, { grade: 0 });
    await continueToAtlas(page);
    await openLesson(page, 'Counting to 10');
    await page.getByRole('button', { name: /Start Quest/ }).click();

    const log = await playQuest(page, 'fail', { tagged: true });
    expect(log).toHaveLength(5); // 5 hearts for Explorers
    // Every Kindergarten distractor is tagged, so every miss showed a targeted note (checked in playQuest).
    expect(log.filter((a) => a.mis).length).toBe(5);
    await expect(page.locator('.res-card h1')).toHaveText('Out of hearts…');
    await expectNoSideScroll(page, 'results');
    const save = await readSave(page);
    expect(save.progress['k-count'].stars).toBe(0);
    expect(save.badges).not.toContain('first-steps');
  });

  test('a mixed quest keeps going after a miss and still earns stars', async ({ page }) => {
    await seed(page, { grade: 3 });
    await continueToAtlas(page);
    await openLesson(page, 'Multiplication: Equal Groups');
    await page.getByRole('button', { name: /Start Quest/ }).click();

    await playQuest(page, [true, false, true, true, true, true], { tagged: true });
    await expect(page.locator('.res-card h1')).toHaveText('Quest Complete!');
    expect((await readSave(page)).progress['g3-mult'].stars).toBe(2); // 5 of 6 = 83%
  });
});
