import { test, expect, readSave, expectNoSideScroll } from './fixtures';

test('a new explorer signs up and lands in the atlas', async ({ page }) => {
  await page.goto('/');
  await expectNoSideScroll(page, 'title');
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();

  // Step 1: name and companion.
  await page.locator('.name-input').fill('Robo');
  await page.locator('.avatar-opt').nth(2).click();
  await expect(page.locator('.avatar-opt').nth(2)).toHaveClass(/\bon\b/);
  await expectNoSideScroll(page, 'onboarding: name');
  await page.getByRole('button', { name: 'Next →' }).click();

  // Step 2: grade. Grade 3 is a Builder.
  await page.locator('.grade-opt', { hasText: 'age 8–9' }).click();
  await expect(page.locator('.stage-card')).toContainText('Builder');
  await expectNoSideScroll(page, 'onboarding: grade');
  await page.getByRole('button', { name: 'Next →' }).click();

  // Step 3: how it works.
  await expect(page.getByRole('heading', { name: 'How the Atlas works' })).toBeVisible();
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();

  await expect(page.locator('.screen-atlas')).toBeVisible();
  await expect(page.locator('.tutorial')).toBeVisible();
  await page.getByRole('button', { name: 'Got it!' }).click();
  await expect(page.locator('.tutorial')).toHaveCount(0);
  await expect(page.locator('.recs .rec').first()).toBeVisible();
  await expectNoSideScroll(page, 'atlas');

  const save = await readSave(page);
  expect(save.profile).toMatchObject({ name: 'Robo', avatar: 2, grade: 3 });
  expect(save.settings.voice).toBe(false); // read-aloud is on by default only for Explorers (K–2)

  // A returning learner is greeted by name.
  await page.reload();
  await expect(page.getByRole('button', { name: /Continue as Robo/ })).toBeVisible();
});

test('an Explorer (Kindergarten) gets read-aloud by default', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();
  await page.getByRole('button', { name: 'Next →' }).click(); // no name: a default one is made up
  await page.locator('.grade-opt', { hasText: 'age 5–6' }).click();
  await expect(page.locator('.stage-card')).toContainText('Explorer');
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const save = await readSave(page);
  expect(save.profile.grade).toBe(0);
  expect(save.profile.name).toMatch(/Explorer$/);
  expect(save.settings.voice).toBe(true);
});
