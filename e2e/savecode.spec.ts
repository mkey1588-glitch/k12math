import { test, expect, seed, readBook, readSave, expectNoSideScroll, playedAgo, type Page } from './fixtures';
import { encodeSaveCode } from '../src/core/savecode';
import { migrate } from '../src/core/save';

const DAY = 86_400_000;

/** Open the save-code dialog from the profile and return the code it shows. */
async function codeFromProfile(page: Page, name: string): Promise<string> {
  await page.locator('.player-chip').click();
  await page.getByRole('button', { name: /Get my save code/ }).click();
  const dialog = page.getByRole('dialog', { name: `${name}’s save code` });
  const box = dialog.getByRole('textbox', { name: 'Save code' });
  await expect(box).toHaveAttribute('data-code', 'ready');
  return box.inputValue();
}

test('a save code moves an explorer’s progress to a fresh browser', async ({ page, browser, baseURL, viewport, isMobile, hasTouch, deviceScaleFactor, userAgent }) => {
  // Browser A: Robo, with stars, a boss win, badges and a placement on record.
  await seed(page, {
    grade: 3,
    name: 'Robo',
    progress: { 'k-add': playedAgo(3, 2), 'g1-time': playedAgo(1, 6), 'g2-shapes': playedAgo(2, 1) },
  });
  await page.addInitScript(() => {
    // Extra history on the seeded old save, before the app loads it.
    const key = 'axiom-atlas-save-v1';
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const s = JSON.parse(raw);
    s.xp = 750;
    s.badges = ['first-steps', 'triple'];
    s.bosses = { '0': { defeated: true, best: 6 } };
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as Robo/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const code = await codeFromProfile(page, 'Robo');
  expect(code).toMatch(/^AXIOM-[A-Za-z0-9_-]+$/);
  const dialog = page.getByRole('dialog', { name: 'Robo’s save code' });
  await expect(dialog).toContainText('nothing else');
  await dialog.getByRole('button', { name: /Copy code/ }).click();
  await expect(dialog.locator('.code-msg')).toContainText(/Copied|selected/);
  await expectNoSideScroll(page, 'save code dialog');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toHaveCount(0);
  const before = await readSave(page);

  // Browser B: a fresh context with nothing saved.
  const ctx = await browser.newContext({ baseURL, viewport, isMobile, hasTouch, deviceScaleFactor, userAgent, reducedMotion: 'reduce' });
  const b = await ctx.newPage();
  const errors: string[] = [];
  b.on('pageerror', (e) => errors.push(e.message));
  await b.goto('/');
  await expect(b.getByRole('button', { name: /Begin Your Journey/ })).toBeVisible();
  await b.getByRole('button', { name: /I have a save code/ }).click();
  const paste = b.getByRole('dialog', { name: 'Use a save code' });
  // Pasted inside a message: line breaks and spaces do not matter.
  await paste.getByRole('textbox', { name: 'Save code' }).fill(`  ${code.slice(0, 50)}\n${code.slice(50)}  `);
  await paste.getByRole('button', { name: 'Check code' }).click();
  const preview = b.getByRole('dialog', { name: 'Bring in Robo?' });
  await expect(preview).toContainText('Grade 3');
  await expect(preview).toContainText('6 ★');
  await expect(preview).toContainText('2 badges');
  await expect(preview).toContainText('Nothing on this device is replaced');
  await expectNoSideScroll(b, 'save code preview');
  await preview.getByRole('button', { name: 'Add Robo' }).click();
  await expect(b.locator('.screen-atlas')).toBeVisible();

  // Everything arrived: stars, review clocks, badges, the boss win, XP, settings and stats.
  const after = await readSave(b);
  for (const k of ['profile', 'settings', 'xp', 'bosses', 'badges', 'stats', 'review', 'placement']) expect(after[k], k).toEqual(before[k]);
  expect(Object.keys(after.progress).sort()).toEqual(Object.keys(before.progress).sort());
  for (const [id, p] of Object.entries<any>(before.progress)) {
    const q = after.progress[id];
    expect(q.stars, id).toBe(p.stars);
    expect(q.rv, id).toEqual(p.rv);
    expect(q.know, id).toBeCloseTo(p.know, 4);
  }
  // It is the same explorer, so a later code from A combines with it instead of duplicating it.
  expect((await readBook(b)).active).toBe((await readBook(page)).active);
  await b.reload();
  await expect(b.getByRole('button', { name: /Continue as Robo/ })).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});

test('a code for an explorer already here offers to combine, and says what a replacement would erase', async ({ page }) => {
  await seed(page, { grade: 3, name: 'Robo', progress: { 'k-add': playedAgo(3, 2) } });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as Robo/ }).click();
  const code = await codeFromProfile(page, 'Robo');
  await page.getByRole('dialog', { name: 'Robo’s save code' }).getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: /Use a save code/ }).click();
  const paste = page.getByRole('dialog', { name: 'Use a save code' });
  await paste.getByRole('textbox', { name: 'Save code' }).fill(code);
  await paste.getByRole('button', { name: 'Check code' }).click();
  const preview = page.getByRole('dialog', { name: 'Bring in Robo?' });
  const where = preview.getByRole('combobox', { name: 'Where should Robo go?' });
  await expect(where.locator('option')).toHaveText(['Combine with Robo here', 'Replace Robo here', 'Add as another explorer']);
  await expect(preview).toContainText('keeps every star, badge and boss win');

  await where.selectOption({ label: 'Replace Robo here' });
  await expect(preview).toContainText('This replaces Robo’s progress on this device. It can’t be undone.');
  await expect(preview.locator('.xp-preview')).toHaveCount(2); // the code's explorer, and the one it replaces
  await expect(preview.getByRole('button', { name: 'Replace Robo’s progress' })).toBeVisible();
  await expectNoSideScroll(page, 'replace preview');

  await where.selectOption({ label: 'Add as another explorer' });
  await preview.getByRole('button', { name: 'Add Robo' }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const book = await readBook(page);
  expect(Object.values(book.explorers).map((x: any) => x.save.profile.name)).toEqual(['Robo', 'Robo']);
});

test('replacing another explorer with a code, after a preview and a confirmation', async ({ page }) => {
  // A code made elsewhere, for an explorer this device has never seen.
  const kai = migrate({ v: 1, profile: { name: 'Kai', avatar: 4, grade: 6 }, xp: 2000, progress: { 'g6-ratios': { stars: 3, best: 1, plays: 2, mastery: 1, last: Date.now() - DAY, lenses: [], visited: true } }, badges: ['triple'] });
  const code = await encodeSaveCode({ id: 'xkai0000001', at: Date.now() - DAY, epoch: Date.now() - 9 * DAY, save: kai });

  await seed(page, { grade: 1, name: 'Pip', progress: { 'k-count': playedAgo(1, 1) } });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Continue as Pip/ })).toBeVisible();
  const pip = (await readBook(page)).active;
  await page.getByRole('button', { name: /Use a save code/ }).click();
  const paste = page.getByRole('dialog', { name: 'Use a save code' });

  // A broken code says what is wrong and changes nothing.
  await paste.getByRole('textbox', { name: 'Save code' }).fill('my save code is robo123');
  await paste.getByRole('button', { name: 'Check code' }).click();
  await expect(page.getByRole('alert')).toContainText('doesn’t look like an Axiom Atlas save code');
  await paste.getByRole('textbox', { name: 'Save code' }).fill(code.slice(0, -12));
  await paste.getByRole('button', { name: 'Check code' }).click();
  await expect(page.getByRole('alert')).toContainText('incomplete or changed');

  await paste.getByRole('textbox', { name: 'Save code' }).fill(code);
  await paste.getByRole('button', { name: 'Check code' }).click();
  const preview = page.getByRole('dialog', { name: 'Bring in Kai?' });
  await expect(preview).toContainText('Grade 6 · Level');
  const where = preview.getByRole('combobox', { name: 'Where should Kai go?' });
  await expect(where).toHaveValue('add');
  await where.selectOption(`replace:${pip}`);
  await expect(preview).toContainText('This replaces Pip’s progress on this device. It can’t be undone.');
  await expect(preview.locator('.xp-preview').last()).toContainText('Pip');
  await preview.getByRole('button', { name: 'Replace Pip’s progress' }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();

  const book = await readBook(page);
  const all = Object.values<any>(book.explorers);
  expect(all).toHaveLength(1);
  expect(all[0].id).toBe(pip); // Kai's progress went into Pip's place
  expect(all[0].save.profile.name).toBe('Kai');
  expect(all[0].save.progress['g6-ratios'].stars).toBe(3);
  expect(all[0].save.progress['k-count']).toBeUndefined(); // Pip's progress is gone, as the preview said
  await page.goto('/');
  await expect(page.locator('.explorer-card')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Continue as Kai/ })).toBeVisible();
});
