import { test, expect, readBook, expectNoSideScroll, SAVE_KEY, DAY, type Page } from './fixtures';

/** Put an old single save in place once, before the app first loads. */
async function oldSave(page: Page, save: unknown) {
  await page.addInitScript(
    ([key, s]) => {
      if (sessionStorage.getItem('e2e-old-save')) return;
      localStorage.setItem(key as string, JSON.stringify(s));
      sessionStorage.setItem('e2e-old-save', '1');
    },
    [SAVE_KEY, save] as const,
  );
}

const now = Date.now();
const entry = (stars: number, daysAgo: number, extra: object = {}) => ({ stars, best: 0.8 + stars / 20, plays: stars + 1, mastery: 0.75, last: now - daysAgo * DAY, lenses: ['story', 'visual'], visited: true, ...extra });

/** A version 1 save (before the mastery estimate) with a little of everything. */
const v1 = {
  v: 1,
  profile: { name: 'Old Timer', avatar: 3, grade: 4 },
  settings: { sfx: false, music: false, voice: false, freeRoam: false, motion: false },
  xp: 1234,
  progress: { 'k-add': entry(3, 30), 'g1-time': entry(1, 9), 'g3-mult': entry(2, 2), 'g3-div': entry(0, 1), 'g3-area': { ...entry(0, 0), plays: 0, lenses: ['visual'] } },
  bosses: { '0': { defeated: true, best: 7 }, '1': { defeated: false, best: 3 } },
  badges: ['first-steps', 'triple', 'boss-breaker'],
  stats: { correct: 40, answered: 52, bestCombo: 9, blitzBest: 11, days: ['2026-10-01', '2026-10-02'] },
};

test('a version 1 save from before profiles loads with everything intact', async ({ page }) => {
  await oldSave(page, v1);
  await page.goto('/');
  // The spoken details are screen-reader text after the visible title (whitespace may come before the comma).
  const card = page.getByRole('button', { name: /^Continue as Old Timer\s*, Grade 4, level 5, 6 stars$/ });
  await expect(card).toBeVisible();
  await expect(page.locator('.explorer-card')).toHaveCount(1);
  await expectNoSideScroll(page, 'title after migration');

  const book = await readBook(page);
  expect(Object.keys(book.explorers)).toEqual([book.active]);
  const s = book.explorers[book.active].save;
  expect(s.v).toBe(3);
  expect(s.profile).toEqual(v1.profile);
  // Its settings are kept; the display options (milestone 3) start automatic.
  expect(s.settings).toEqual({ ...v1.settings, graphics: 'auto', readable: false, contrast: 'auto' });
  expect(s.xp).toBe(1234);
  expect(s.bosses).toEqual(v1.bosses);
  expect(s.badges).toEqual(v1.badges);
  expect(s.stats).toEqual(v1.stats);
  for (const [id, p] of Object.entries(v1.progress)) {
    expect(s.progress[id], id).toMatchObject(p);
    // Stars seed the mastery estimate, and earned stars get a review clock.
    if (p.stars) {
      expect(s.progress[id].know, id).toBeGreaterThan(0.75);
      expect(s.progress[id].rv.at, id).toBe(p.last);
    }
  }
  // The old save is gone once the new format holds it.
  expect(await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY)).toBeNull();

  // The same explorer after a reload, and the game reads the save: badges and levels on the profile.
  const id = book.active;
  await page.reload();
  await card.click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  expect((await readBook(page)).active).toBe(id);
  await page.locator('.player-chip').click();
  await expect(page.locator('.prof-head')).toContainText('Old Timer');
  await expect(page.locator('.prof-head')).toContainText('Level 5 · 1234 XP');
  await expect(page.getByText('🏅 Badges · 3/')).toBeVisible();
});

test('a version 2 save keeps its placement, mastery estimates and review schedule', async ({ page }) => {
  const v2 = {
    ...v1,
    v: 2,
    profile: { name: 'Placed', avatar: 1, grade: 3, stage: 3 },
    progress: {
      'k-add': { ...entry(3, 10), know: 0.97, knowAt: now - 10 * DAY, rv: { n: 3, at: now - 3 * DAY, due: now + 11 * DAY } },
      'k-count': { ...entry(0, 0), plays: 0, lenses: [], visited: false, assumed: true, know: 0.9, knowAt: now - DAY },
      'g2-evenodd': { ...entry(0, 0), plays: 0, lenses: [], visited: false, assumed: true, know: 0.84, knowAt: now - DAY },
    },
    review: { day: '2026-11-20', done: 4 },
    placement: { at: now - DAY, grade: 3, asked: 12, assumed: 2, level: 3.1 },
  };
  await oldSave(page, v2);
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue as Placed\b/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const book = await readBook(page);
  const s = book.explorers[book.active].save;
  expect(s.placement).toEqual(v2.placement);
  expect(s.review).toEqual(v2.review);
  expect(s.profile).toEqual(v2.profile);
  // Everything is kept as it was. A played concept also gets a learning record from before records were kept
  // (version 3, docs/MASTERY.md): 3 stars at 0.97 is practiced, and its schedule went past the step its stars
  // started at (a review passed when due), so it counts as mastered, confirmed at that review.
  for (const [id, p] of Object.entries(v2.progress)) expect(s.progress[id], id).toMatchObject(p);
  expect(s.progress['k-add'].ev).toMatchObject({ legacy: true, solo: 0, practicedAt: 0, confirmedAt: now - 3 * DAY });
  expect(s.progress['k-count'].ev).toBeUndefined(); // assumed known, never played: no record
  // The profile still reports the placement check.
  await page.locator('.player-chip').click();
  await expect(page.locator('.placement-panel')).toContainText('12 questions');
  await expect(page.locator('.placement-panel')).toContainText('2 ideas assumed known');
  // And its learning record lists the earlier progress as mastered.
  await expect(page.locator('.learn-record details[data-state="mastered"] [data-id="k-add"]')).toContainText('earlier progress');
});
