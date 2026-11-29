import { test, expect, readSave, expectNoSideScroll, playPlacement, recordSpeech, spoken, type Page } from './fixtures';

/** Title → name and companion → grade, ending on the placement step. */
async function signUp(page: Page, o: { name?: string; avatar?: number; age: string; stage: string }) {
  await page.goto('/');
  await expectNoSideScroll(page, 'title');
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();

  // Step 1: name and companion.
  if (o.name) await page.locator('.name-input').fill(o.name);
  if (o.avatar !== undefined) {
    await page.locator('.avatar-opt').nth(o.avatar).click();
    await expect(page.locator('.avatar-opt').nth(o.avatar)).toHaveClass(/\bon\b/);
  }
  await expectNoSideScroll(page, 'onboarding: name');
  await page.getByRole('button', { name: 'Next →' }).click();

  // Step 2: grade.
  await page.locator('.grade-opt', { hasText: o.age }).click();
  await expect(page.locator('.stage-card')).toContainText(o.stage);
  await expectNoSideScroll(page, 'onboarding: grade');
  await page.getByRole('button', { name: 'Next →' }).click();

  // Step 3: the optional placement check.
  await expect(page.getByRole('heading', { name: /Find your starting point/ })).toBeVisible();
  await expectNoSideScroll(page, 'onboarding: placement');
}

/** Step 4: the featured first lesson (and how the Atlas works, folded), then into the atlas. */
async function enterAtlas(page: Page) {
  await expect(page.getByRole('heading', { name: 'Your first lesson' })).toBeVisible();
  await expect(page.locator('.first-lesson .fl-why')).not.toBeEmpty();
  await expect(page.locator('.onb-how summary')).toHaveText('How the Atlas works');
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
}

test('a new explorer signs up, skips the placement check and lands in the atlas', async ({ page }) => {
  await signUp(page, { name: 'Robo', avatar: 2, age: 'age 8–9', stage: 'Builder' });
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await enterAtlas(page);

  await expect(page.locator('.tutorial')).toBeVisible();
  await page.getByRole('button', { name: 'Got it!' }).click();
  await expect(page.locator('.tutorial')).toHaveCount(0);
  await expect(page.locator('.recs .rec').first()).toBeVisible();
  await expectNoSideScroll(page, 'atlas');

  const save = await readSave(page);
  expect(save.v).toBe(3);
  expect(save.profile).toMatchObject({ name: 'Robo', avatar: 2, grade: 3 });
  expect(save.settings.voice).toBe(false); // read-aloud is on by default only for Explorers (K–2)
  // Skipping assumes nothing.
  expect(save.placement).toBeNull();
  expect(Object.values(save.progress).some((p: any) => p.assumed)).toBe(false);

  // A returning learner is greeted by name.
  await page.reload();
  await expect(page.getByRole('button', { name: /Continue as Robo/ })).toBeVisible();
});

test('a Builder completes the placement check and their path to Volume starts at their grade', async ({ page }) => {
  await signUp(page, { name: 'Pip', age: 'age 8–9', stage: 'Builder' });
  await page.getByRole('button', { name: /Start the check/ }).click();
  await expect(page.locator('.plc-run')).toBeVisible();
  await expect(page.locator('.plc .timer-bar')).toHaveCount(0); // Builders have no clock
  await expectNoSideScroll(page, 'placement question');

  // A learner who knows Kindergarten–Grade 2 and not Grade 3 yet.
  const log = await playPlacement(page, (grade) => grade < 3);
  expect(log.length).toBeGreaterThanOrEqual(10);
  expect(log.length).toBeLessThanOrEqual(15);
  expect(new Set(log.map((s) => s.id)).size).toBe(log.length);

  const summary = page.locator('.plc-done');
  await expect(summary).toContainText('You’re placed!');
  await expect(summary).toContainText('Grade 3');
  await expect(summary.locator('.chip').first()).toBeVisible();
  await expectNoSideScroll(page, 'placement summary');
  await page.getByRole('button', { name: 'Continue →' }).click();
  await enterAtlas(page);
  await page.getByRole('button', { name: 'Got it!' }).click();

  const save = await readSave(page);
  expect(save.placement).toMatchObject({ grade: 3, asked: log.length });
  const assumed = Object.entries(save.progress).filter(([, p]: [string, any]) => p.assumed).map(([id]) => id);
  expect(assumed).toEqual(expect.arrayContaining(['k-count', 'g1-addsub20', 'g2-evenodd']));
  expect(assumed.filter((id) => id.startsWith('g3-'))).toEqual([]);

  // The recommendations start at the frontier: Grade 3.
  await expect(page.locator('.recs .rec .s').first()).toContainText('Grade 3');

  // The path to Volume skips everything assumed known and starts in Grade 3.
  await page.getByRole('button', { name: 'Search' }).click();
  await page.locator('.search-input').fill('Volume');
  await page.locator('.search-res', { has: page.locator('.t', { hasText: /^Volume$/ }) }).click();
  await page.locator('.ccard').getByRole('button', { name: /Show my path here \(6 steps\)/ }).click();
  const steps = page.locator('.ccard .path-list li');
  await expect(steps).toHaveCount(6);
  await expect(steps.first()).toHaveText('Multiplication: Equal Groups · 3');
  await expect(page.locator('.ccard .path-list')).not.toContainText('Counting to 10');
  await expect(page.locator('.ccard .path-skip')).toContainText('Skipping 22 ideas you already know');
  await expectNoSideScroll(page, 'atlas path');

  // Assumed-known concepts look different from earned stars on the scope chart.
  await page.locator('.ccard .close').click();
  await page.locator('button[title="Scope & sequence chart"]').click();
  await expect(page.locator('.map-chip.assumed')).toHaveCount(assumed.length);
  await expect(page.locator('.map-chip.done')).toHaveCount(0);
});

test('an Explorer hears the placement check read aloud, with no clock, and gets read-aloud by default', async ({ page }) => {
  await recordSpeech(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();
  await page.getByRole('button', { name: 'Next →' }).click(); // no name: a default one is made up
  await page.locator('.grade-opt', { hasText: 'age 5–6' }).click();
  await expect(page.locator('.stage-card')).toContainText('Explorer');
  await page.getByRole('button', { name: 'Next →' }).click();

  await expect(page.locator('.plc-points')).toContainText('Every question is read aloud');
  await expect.poll(async () => (await spoken(page)).some((t) => /find your starting point/i.test(t))).toBe(true);
  await page.getByRole('button', { name: /Start the check/ }).click();
  await expect(page.locator('.plc-run')).toBeVisible();
  await expect(page.locator('.plc .timer-bar')).toHaveCount(0);

  // Each question is spoken as it appears.
  const before = (await spoken(page)).length;
  const log = await playPlacement(page, () => 'unsure');
  expect((await spoken(page)).length).toBeGreaterThanOrEqual(before + log.length - 1);
  // A Kindergartner who does not know the very first ideas yet is done quickly.
  expect(log.length).toBeLessThanOrEqual(15);
  await expect(page.locator('.plc-done')).toContainText('just starting out');
  await page.getByRole('button', { name: 'Continue →' }).click();
  await enterAtlas(page);

  const save = await readSave(page);
  expect(save.profile.grade).toBe(0);
  expect(save.profile.name).toMatch(/Explorer$/);
  expect(save.settings.voice).toBe(true);
  expect(save.placement).toMatchObject({ grade: 0, asked: log.length, assumed: 0 });
});
