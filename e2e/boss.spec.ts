import { test, expect, seed, continueToAtlas, nextProblem, answer, readSave, expectNoSideScroll, type Page, type Answered } from './fixtures';

/** Open a realm boss from the atlas side panel (collapsed on phones). */
async function openBoss(page: Page, grade: number) {
  const side = page.locator('aside.side');
  if (await side.evaluate((el) => el.classList.contains('collapsed'))) await page.getByRole('button', { name: 'Realms, strands and threads panel' }).click();
  await page.locator('.realm-item').nth(grade).locator('.boss-ic').click();
  await expect(page.locator('.boss-stage')).toBeVisible();
}

/** Answer every question right (win) or wrong (lose) until the end-of-fight dialog opens. */
async function fight(page: Page, win: boolean): Promise<Answered[]> {
  const log: Answered[] = [];
  const done = page.locator('.modal');
  let seq = 0;
  for (let i = 0; i < 20 && !(await done.isVisible()); i++) {
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    const a = await answer(page, cur.p, win, { tagged: true });
    log.push(a);
    if (win) {
      await expect.poll(async () => (await done.isVisible()) || (await page.evaluate(() => (window as any).__axiomProblemSeq)) > seq).toBe(true);
      continue;
    }
    // A miss shows the answer, the targeted note and the explanation, then waits for Continue.
    const fb = page.locator('.boss .feedback.no');
    await expect(fb).toContainText('The answer was');
    if (a.mis) await expect(fb.locator(`.mis-note[data-mis="${a.mis}"]`)).toBeVisible();
    if (cur.p.explain) await expect(fb.locator('.explain')).toBeVisible();
    const cont = fb.getByRole('button', { name: /Continue/ });
    await expect.poll(async () => (await done.isVisible()) || (await cont.isVisible())).toBe(true);
    if (await cont.isVisible()) {
      await expectNoSideScroll(page, 'boss feedback');
      await cont.click();
    }
  }
  await expect(done).toBeVisible();
  return log;
}

test.describe('realm boss', () => {
  test('a flawless win defeats the boss', async ({ page }) => {
    await seed(page, { grade: 3, freeRoam: true });
    await continueToAtlas(page);
    await openBoss(page, 3);
    await expectNoSideScroll(page, 'boss');

    const log = await fight(page, true);
    expect(log).toHaveLength(6); // 100 HP: 14 + 16 + 18 + 20 + 22 + 22
    await expect(page.locator('.modal h2')).toContainText('is defeated!');
    const save = await readSave(page);
    expect(save.bosses['3']).toEqual({ defeated: true, best: 6 });
    expect(save.badges).toEqual(expect.arrayContaining(['boss', 'flawless']));
  });

  test('a lost fight explains each miss and ends in a retreat', async ({ page }) => {
    await seed(page, { grade: 3, freeRoam: true });
    await continueToAtlas(page);
    await openBoss(page, 3);

    const log = await fight(page, false);
    expect(log).toHaveLength(4); // Builders lose 25 HP per miss
    await expect(page.locator('.modal h2')).toHaveText('Retreat and regroup');
    const save = await readSave(page);
    expect(save.bosses['3']).toEqual({ defeated: false, best: 0 });
  });
});
