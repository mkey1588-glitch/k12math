import { test, expect, seed, readBook, readSave, expectNoSideScroll, openLesson, playQuest, playedAgo, type Page } from './fixtures';

/** From the title screen: add an explorer, skip the placement check, and land in the atlas. */
async function addExplorer(page: Page, name: string, age: string) {
  await page.getByRole('button', { name: /Add an explorer/ }).click();
  await expect(page.locator('.name-note')).toContainText('A nickname is all the Atlas keeps');
  await page.getByRole('textbox', { name: 'Explorer nickname' }).fill(name);
  await expectNoSideScroll(page, 'onboarding: another explorer');
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.locator('.grade-opt', { hasText: age }).click();
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await page.getByRole('button', { name: 'Got it!' }).click();
}

const card = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^Continue as ${name}\\b`) });
/** The player chip of the screen on show (the previous screen stays a moment while it animates out). */
const chip = (page: Page) => page.locator('.screen:not(.leaving) .player-chip');

test('explorers are added, switched and deleted without mixing progress', async ({ page }) => {
  // Robo is on the device already, with two stars on Addition.
  await seed(page, { grade: 3, name: 'Robo', progress: { 'k-add': playedAgo(2, 1) } });
  await page.goto('/');
  await expect(card(page, 'Robo')).toBeVisible();

  // Adding someone else leaves Robo alone. Cancelling a new explorer saves nothing.
  await page.getByRole('button', { name: /Add an explorer/ }).click();
  await page.getByRole('textbox', { name: 'Explorer nickname' }).fill('robo');
  await expect(page.locator('.name-dup')).toContainText('Another explorer here is called Robo');
  await page.getByRole('button', { name: '← Cancel' }).click();
  await expect(card(page, 'Robo')).toBeVisible();
  expect(Object.keys((await readBook(page)).explorers)).toHaveLength(1);

  // Zed (Grade 5) starts from nothing and earns three stars on Addition.
  await addExplorer(page, 'Zed', 'age 10–11');
  let save = await readSave(page);
  expect(save.profile).toMatchObject({ name: 'Zed', grade: 5 });
  expect(save.progress['k-add']).toBeUndefined();
  expect(save.placement).toBeNull();
  await openLesson(page, 'Putting Together: Addition');
  await page.getByRole('button', { name: /Start Quest/ }).click();
  await playQuest(page, 'all');
  await expect(page.locator('.res-card h1')).toHaveText('Perfect Quest!');
  expect((await readSave(page)).progress['k-add'].stars).toBe(3);

  // Back on the title, both are listed: whoever played last first.
  await page.getByRole('button', { name: /Atlas/ }).last().click();
  await chip(page).click();
  await page.getByRole('button', { name: /Switch explorer/ }).click();
  await expect(page.getByRole('heading', { name: 'Who’s exploring?' })).toBeVisible();
  await expect(page.locator('.explorer-card')).toHaveCount(2);
  await expect(page.locator('.explorer-card').first()).toContainText('Zed');
  await expectNoSideScroll(page, 'title with two explorers');

  // Robo still has their own two stars, and none of Zed's progress.
  await card(page, 'Robo').click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await expect(chip(page)).toContainText('Robo');
  save = await readSave(page);
  expect(save.profile.name).toBe('Robo');
  expect(save.progress['k-add'].stars).toBe(2);
  expect(save.stats.answered).toBe(1); // the seeded value: Zed's answers stayed with Zed

  // Switch back: Zed's three stars are still Zed's.
  await chip(page).click();
  await expect(page.locator('.saves-panel')).toContainText('Progress saves on this device');
  await page.getByRole('button', { name: /Switch explorer/ }).click();
  await card(page, 'Zed').click();
  await expect(chip(page)).toContainText('Zed');
  expect((await readSave(page)).progress['k-add'].stars).toBe(3);

  // Deleting asks first, in the page; Cancel keeps everyone.
  await page.goto('/');
  await page.getByRole('button', { name: 'Delete Zed' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete Zed?' });
  await expect(dialog).toContainText('can’t be undone');
  await expectNoSideScroll(page, 'delete dialog');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.explorer-card')).toHaveCount(2);
  const zedId = (await readBook(page)).active;

  await page.getByRole('button', { name: 'Delete Zed' }).click();
  await page.getByRole('dialog', { name: 'Delete Zed?' }).getByRole('button', { name: 'Delete Zed' }).click();
  await expect(page.locator('.explorer-card')).toHaveCount(1);
  await expect(card(page, 'Robo')).toBeVisible();
  const book = await readBook(page);
  expect(Object.values(book.explorers).map((x: any) => x.save.profile.name)).toEqual(['Robo']);
  expect(book.gone[zedId]).toBeGreaterThan(0);

  // A reload keeps it that way, and Robo's progress is untouched.
  await page.reload();
  await expect(page.locator('.explorer-card')).toHaveCount(1);
  await card(page, 'Robo').click();
  expect((await readSave(page)).progress['k-add'].stars).toBe(2);
});

test('the last explorer can be deleted from the profile, and the title starts over', async ({ page }) => {
  await seed(page, { grade: 2, name: 'Solo' });
  await page.goto('/');
  await card(page, 'Solo').click();
  await chip(page).click();
  await page.getByRole('button', { name: /Delete Solo/ }).click();
  await page.getByRole('dialog', { name: 'Delete Solo?' }).getByRole('button', { name: 'Delete Solo' }).click();
  await expect(page.getByRole('button', { name: /Begin Your Journey/ })).toBeVisible();
  expect(Object.keys((await readBook(page)).explorers)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('button', { name: /Begin Your Journey/ })).toBeVisible();
});
