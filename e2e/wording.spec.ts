/**
 * Stars and mastery say what they mean, in visible text and accessible names
 * (docs/MASTERY.md §4):
 *  - one star on the fraction quest with a "Practiced" record reads as a star
 *    in the Atlas and as "Practiced" in the learning views, never "Mastered";
 *  - a realm boss one below and at its threshold says what counts (concepts
 *    with a star), how many it needs and how many more, and opens as before;
 *  - a right review when due makes the record "Mastered", while the stars and
 *    the boss gate stay as they were.
 */
import { test, expect, saveFor, answer, nextProblem, SAVE_KEY, DAY, type Page } from './fixtures';

/** Grade 3's 18 concepts (src/data/curriculum/g3.ts), the fraction lesson last. */
const G3 = ['g3-mult', 'g3-div', 'g3-multprops', 'g3-facts', 'g3-unknowns', 'g3-twostep', 'g3-patterns', 'g3-rounding', 'g3-mult10', 'g3-unitfrac', 'g3-fraceq', 'g3-time', 'g3-massvol', 'g3-graphs', 'g3-area', 'g3-perimeter', 'g3-quadrilaterals', 'g3-fracline'];
const now = Date.now();
const H = 3_600_000;
/** A quest played two hours ago with one star (save version 3, no learning record: "Learning"). */
const starred = () => ({ stars: 1, best: 0.67, plays: 1, mastery: 0.67, last: now - 2 * H, lenses: [], visited: true });
/** The fraction lesson with one star and a "Practiced" record; its review is due when `due` is true. */
const practiced = (due: boolean) => ({
  ...starred(),
  know: 0.92,
  knowAt: now - 2 * DAY,
  ev: { solo: 4, helped: 0, missed: 2, later: 0, practicedAt: now - 2 * DAY, at: now - 2 * DAY },
  rv: due ? { n: 0, at: now - 2 * DAY, due: now - H } : { n: 0, at: now - H, due: now + DAY - H },
});

/** Put a version 3 save on the device before the app loads (once per tab). */
async function seedV3(page: Page, progress: Record<string, unknown>) {
  const s = { ...saveFor({ grade: 3 }), v: 3, progress, recent: null };
  await page.addInitScript(
    ([key, save]) => {
      if (sessionStorage.getItem('e2e-seeded')) return;
      localStorage.setItem(key as string, JSON.stringify(save));
      sessionStorage.setItem('e2e-seeded', '1');
    },
    [SAVE_KEY, s] as const,
  );
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
}

/** The Atlas side panel (collapsed on phones) on its Realms tab. */
async function openSide(page: Page) {
  const side = page.locator('#atlas-side');
  if (await side.evaluate((el) => el.classList.contains('collapsed'))) await page.getByRole('button', { name: 'Realms, strands and threads panel' }).click();
}

const go = (page: Page, to: string, arg?: unknown) => page.evaluate(([t, a]) => (window as any).__axiom.go(t, a), [to, arg] as const);
const stat = (page: Page, name: string) => page.locator('.prof-head .res-stats > div', { hasText: name }).locator('b');

test('one star and a Practiced record: a star in the Atlas, Practiced in the learning views', async ({ page }) => {
  await seedV3(page, { 'g3-fracline': practiced(false) });
  // The legend names the gold ring for what it shows: an earned star.
  await expect(page.locator('.legend-hint')).toContainText('◯ star earned');
  await expect(page.locator('.legend-hint')).not.toContainText(/master/i);
  // The realm's count and the concept's chip speak of stars.
  await openSide(page);
  const realm = page.locator('.realm-item').nth(3).locator('.realm-main');
  await expect(realm).toContainText('1/18 ★');
  await expect(realm).toHaveAccessibleName(/1 of 18 concepts with a star/);
  await realm.click();
  await expect(page.getByRole('button', { name: 'Fractions on the Number Line (star earned)', exact: true })).toBeVisible();
  // The concept card: the star for the game, Practiced for the learning record.
  await go(page, 'atlas', { focus: 'g3-fracline' });
  const card = page.locator('.ccard');
  await expect(card.locator('.status-line')).toHaveText(/1 of 3 stars\. Star earned$/);
  await expect(card.locator('.learn-line .learn-tag')).toHaveText(/Practiced · review tomorrow/);
  // What a screen reader reads: the state, named as a learning record.
  await expect(card.locator('.learn-line .learn-tag')).toHaveText(/Learning record: Practiced · review tomorrow$/);
  await expect(card.locator('.learn-line .learn-tag')).not.toHaveAttribute('title', /.*/);
  await expect(card.locator('.status-line')).not.toContainText(/master/i);
  // The lesson header: one of three stars, and Practiced.
  await go(page, 'lesson', 'g3-fracline');
  await expect(page.locator('.lesson-head [role="img"]').first()).toHaveAccessibleName('1 of 3 stars');
  await expect(page.locator('.lesson-head .learn-tag')).toHaveText(/Practiced/);
  // The profile: one star, nothing mastered, and the fraction lesson listed as practiced.
  await go(page, 'profile');
  await expect(stat(page, 'Stars')).toHaveText('1');
  await expect(stat(page, 'Mastered')).toHaveText('0');
  await expect(page.locator('.learn-record details[data-state="practiced"] [data-id="g3-fracline"]')).toContainText('Practiced · review tomorrow');
  await expect(page.locator('.learn-record details[data-state="mastered"]')).toContainText('None yet.');
  await expect(page.locator('svg.radar')).toHaveAccessibleName(/^Stars by strand/);
});

test.describe('the Grade 3 boss gate', () => {
  const bossBtn = (page: Page) => page.locator('.realm-item').nth(3).locator('.boss-ic');

  test('one below the threshold: locked, with what counts and how many more', async ({ page }) => {
    await seedV3(page, Object.fromEntries(G3.slice(0, 10).map((id) => [id, starred()])));
    await openSide(page);
    const text = 'Gearmaw the Multiplier unlocks when 11 of the 18 concepts in Grade 3 (60%) have a star. You have 10, so 1 more to go.';
    await expect(bossBtn(page)).toHaveAccessibleName(`Array Archipelago: Boss locked: ${text}`);
    await expect(bossBtn(page)).toHaveAttribute('title', `Boss locked: ${text}`);
    await expect(bossBtn(page)).toHaveAttribute('aria-disabled', 'true');
    // Pressed (from the keyboard, as aria-disabled controls stay pressable), it says why on screen and to
    // screen readers, and the fight does not start.
    await bossBtn(page).focus();
    await page.keyboard.press('Enter');
    const toast = page.locator('.toast').last();
    await expect(toast).toContainText('Gearmaw the Multiplier is locked');
    await expect(toast).toContainText(text);
    await expect(page.locator('.boss-stage')).toHaveCount(0);
    await expect(page.locator('.screen-atlas')).toBeVisible();
  });

  test('at the threshold: ready, with the count that opened it, and the fight starts', async ({ page }) => {
    await seedV3(page, Object.fromEntries(G3.slice(0, 11).map((id) => [id, starred()])));
    await openSide(page);
    await expect(bossBtn(page)).toHaveAccessibleName('Array Archipelago: Boss ready: Gearmaw the Multiplier. 11 of the 18 concepts in Grade 3 have a star: 11 or more (60%) open the gate.');
    await expect(bossBtn(page)).not.toHaveAttribute('aria-disabled', 'true');
    await bossBtn(page).click();
    await expect(page.locator('.boss-stage')).toBeVisible();
  });
});

test('a right review when due makes it Mastered; the stars and the boss gate stay as they were', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one size is enough for this flow');
  // Ten Grade 3 stars plus the fraction lesson's: 11 of 18, so the boss is ready. The fraction lesson's review is due.
  await seedV3(page, { ...Object.fromEntries(G3.slice(0, 10).map((id) => [id, starred()])), 'g3-fracline': practiced(true) });
  await openSide(page);
  const ready = 'Array Archipelago: Boss ready: Gearmaw the Multiplier. 11 of the 18 concepts in Grade 3 have a star: 11 or more (60%) open the gate.';
  await expect(page.locator('.realm-item').nth(3).locator('.boss-ic')).toHaveAccessibleName(ready);
  await go(page, 'profile');
  await expect(stat(page, 'Mastered')).toHaveText('0');
  // The Review Orbit asks about the fraction lesson; answered right, alone, the record says Mastered.
  await page.goto('/?review');
  const cur = await nextProblem(page);
  expect(await page.locator('.prob-card').first().getAttribute('data-concept')).toBe('g3-fracline');
  await answer(page, cur.p, true);
  await expect(page.locator('.feedback.ok')).toBeVisible();
  await expect(page.locator('.feedback .rev-learn .learn-tag')).toHaveText(/Learning record: Mastered/);
  // The profile and the concept card show Mastered.
  await go(page, 'profile');
  await expect(stat(page, 'Mastered')).toHaveText('1');
  await expect(stat(page, 'Stars')).toHaveText('11');
  await expect(page.locator('.learn-record details[data-state="mastered"] [data-id="g3-fracline"]')).toBeVisible();
  await go(page, 'atlas', { focus: 'g3-fracline' });
  await expect(page.locator('.ccard .status-line')).toHaveText(/1 of 3 stars\. Star earned$/);
  await expect(page.locator('.ccard .learn-line .learn-tag')).toHaveText(/Mastered/);
  // Stars and the boss gate follow the game rules, as before the review.
  await openSide(page);
  await expect(page.locator('.realm-item').nth(3).locator('.boss-ic')).toHaveAccessibleName(ready);
});
