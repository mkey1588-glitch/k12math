/**
 * The display options in the profile: an easy-to-read font, high contrast
 * (also following the system's "increase contrast") and low-power graphics
 * (automatic on weak devices: headless Chromium draws WebGL in software, so
 * "Automatic" picks low power here). Each one works at once and persists
 * across a reload, through the explorer's save.
 */
import { test, expect, seed, readSave, type Page } from './fixtures';

const body = (page: Page) => page.locator('body');

async function openProfile(page: Page) {
  await page.locator('.player-chip').click();
  await expect(page.locator('.screen-profile')).toBeVisible();
}

test('readable font, high contrast and low-power graphics work and persist', async ({ page }) => {
  await seed(page, { grade: 5 });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();

  // Automatic graphics: software WebGL means low power.
  await expect(body(page)).toHaveClass(/\blow-power\b/);
  await openProfile(page);
  const graphics = page.getByRole('group', { name: 'Graphics' });
  await expect(graphics.getByRole('button', { name: 'Automatic' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.toggle-row', { has: graphics })).toContainText(/low power on this device, because its graphics are drawn in software/);
  await graphics.getByRole('button', { name: 'Full' }).click();
  await expect(body(page)).not.toHaveClass(/\blow-power\b/);
  await graphics.getByRole('button', { name: 'Low power' }).click();
  await expect(body(page)).toHaveClass(/\blow-power\b/);

  // Easy-to-read font: Atkinson Hyperlegible everywhere.
  const font = page.getByRole('switch', { name: 'Easy-to-read font' });
  await expect(font).toHaveAttribute('aria-checked', 'false');
  await font.click();
  await expect(font).toHaveAttribute('aria-checked', 'true');
  await expect(body(page)).toHaveClass(/\breadable-font\b/);
  expect(await page.locator('.prof-head h1').evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Atkinson Hyperlegible Next/);
  await expect.poll(() => page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible Next Variable"'))).toBe(true);

  // High contrast by hand.
  const contrast = page.getByRole('group', { name: 'High contrast' });
  await contrast.getByRole('button', { name: 'On' }).click();
  await expect(body(page)).toHaveClass(/\bhc\b/);
  await expect.poll(() => page.locator('.prof-head h1').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');

  // Stored with the other settings, and still there after a reload.
  const s = await readSave(page);
  expect(s.settings).toMatchObject({ graphics: 'low', readable: true, contrast: 'on' });
  await page.reload();
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(body(page)).toHaveClass(/\breadable-font\b/);
  await expect(body(page)).toHaveClass(/\bhc\b/);
  await expect(body(page)).toHaveClass(/\blow-power\b/);
  await openProfile(page);
  await expect(page.getByRole('switch', { name: 'Easy-to-read font' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('group', { name: 'High contrast' }).getByRole('button', { name: 'On' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Graphics' }).getByRole('button', { name: 'Low power' })).toHaveAttribute('aria-pressed', 'true');

  // Automatic contrast follows the system.
  await page.getByRole('group', { name: 'High contrast' }).getByRole('button', { name: 'Automatic' }).click();
  await expect(body(page)).not.toHaveClass(/\bhc\b/);
  await page.emulateMedia({ contrast: 'more' });
  await expect(body(page)).toHaveClass(/\bhc\b/);
  await expect(page.locator('.toggle-row', { has: page.getByRole('group', { name: 'High contrast' }) })).toContainText('Automatic: on, because your device asks for more contrast.');
  await page.emulateMedia({ contrast: 'no-preference' });
  await expect(body(page)).not.toHaveClass(/\bhc\b/);
  // Off by hand wins over the system.
  await page.getByRole('group', { name: 'High contrast' }).getByRole('button', { name: 'Off' }).click();
  await page.emulateMedia({ contrast: 'more' });
  await expect(body(page)).not.toHaveClass(/\bhc\b/);
});

test('a new explorer keeps the device’s display settings', async ({ page }) => {
  await seed(page, { grade: 2 });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await openProfile(page);
  await page.getByRole('switch', { name: 'Easy-to-read font' }).click();
  await page.getByRole('group', { name: 'High contrast' }).getByRole('button', { name: 'On' }).click();
  await page.getByRole('button', { name: /Switch explorer/ }).click();
  await page.getByRole('button', { name: /Add an explorer/ }).click();
  await expect(body(page)).toHaveClass(/\breadable-font\b/);
  await expect(body(page)).toHaveClass(/\bhc\b/);
});
