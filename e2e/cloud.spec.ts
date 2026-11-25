/**
 * Progress kept in the viewer's Claude account, when the game runs as a
 * claude.ai artifact. The artifact runtime is replaced by a mock that follows
 * its documented contract (tests/mock-claude.ts); the published page itself is
 * checked by hand (docs/PUBLISHING.md).
 */
import { test, expect, seed, readSave, expectNoSideScroll, BOOK_KEY, DAY, type Page } from './fixtures';
import { installMockClaude, type MockClaudeOptions } from '../tests/mock-claude';
import { migrate } from '../src/core/save';

const UID = 'u_e2e_viewer';
const now = Date.now();
const ROBO = 'xrobo000001';
const KAI = 'xkai0000001';
const epoch = now - 40 * DAY;

const played = (stars: number, daysAgo: number) => ({ stars, best: 0.9, plays: 1, mastery: 0.9, last: now - daysAgo * DAY, lenses: [], visited: true });
const saveOf = (name: string, grade: number, progress: object, extra: object = {}) =>
  migrate({ v: 2, profile: { name, avatar: 1, grade }, settings: { sfx: false, music: false, voice: false, freeRoam: false, motion: false }, xp: 0, progress, ...extra }, now);

const deviceRobo = { id: ROBO, at: now - 2 * DAY, epoch, save: saveOf('Robo', 3, { 'k-add': played(1, 2) }) };
const accountRobo = { id: ROBO, at: now - DAY, epoch, save: saveOf('Robo', 3, { 'k-add': played(3, 1), 'g1-time': played(2, 1) }, { badges: ['triple'], xp: 400 }) };
const accountKai = { id: KAI, at: now - 3 * DAY, epoch, save: saveOf('Kai', 6, { 'g6-ratios': played(2, 3) }) };

/** The account's documents, as the game's cloud store writes them. */
function accountDocs(xs: { id: string; at: number; epoch: number; save: unknown }[]) {
  const docs: Record<string, Record<string, unknown>> = {};
  for (const x of xs) docs[`data/users/${UID}/x-${x.id}`] = { v: 1, id: x.id, at: x.at, epoch: x.epoch, save: JSON.stringify(x.save) };
  docs[`data/users/${UID}/book`] = { v: 1, active: xs[0]?.id ?? null, gone: {}, ids: xs.map((x) => x.id) };
  return docs;
}

/** This device's explorers, stored before the app first loads. */
async function onDevice(page: Page, book: unknown) {
  await page.addInitScript(
    ([key, b]) => {
      if (sessionStorage.getItem('e2e-device-book')) return;
      localStorage.setItem(key as string, JSON.stringify(b));
      sessionStorage.setItem('e2e-device-book', '1');
    },
    [BOOK_KEY, book] as const,
  );
}

const runtime = (page: Page, o: MockClaudeOptions) => page.addInitScript(installMockClaude, o);
const ready = (page: Page) => page.waitForFunction(() => (window as any).__axiom?.syncNow);

test('explorers in the Claude account join this device’s, without holding up the game', async ({ page }) => {
  await onDevice(page, { v: 1, active: ROBO, explorers: { [ROBO]: deviceRobo }, gone: {} });
  // The account answers only when the test says so.
  await runtime(page, { uid: UID, hold: true, docs: accountDocs([accountRobo, accountKai]) });
  await page.goto('/');

  // The game starts from this device at once…
  const robo = page.getByRole('button', { name: /^Continue as Robo\b/ });
  await expect(robo).toBeVisible();
  await expect(page.locator('.title-foot')).toContainText('checking your Claude account');
  await expect(page.locator('.explorer-card')).toHaveCount(1);
  // …and Kai, who exists only in the account, arrives when it answers.
  await page.evaluate(() => (window as any).__mockClaude.release());
  await expect(page.getByRole('button', { name: /^Continue as Kai\b/ })).toBeVisible();
  await expect(page.locator('.title-foot')).toContainText('on this device and in your Claude account');
  await expectNoSideScroll(page, 'title after the account answered');

  // Robo has the progress from both copies.
  await robo.click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const save = await readSave(page);
  expect(save.progress['k-add'].stars).toBe(3);
  expect(save.progress['g1-time'].stars).toBe(2);
  expect(save.badges).toEqual(['triple']);
  expect(save.xp).toBe(400);

  // What this device adds goes up to the account, into the viewer's own documents only.
  await ready(page);
  await page.evaluate(() => (window as any).__axiom.syncNow());
  const stored = await page.evaluate(([uid, id]) => {
    const m = (window as any).__mockClaude;
    return { save: JSON.parse(m.docs.get(`data/users/${uid}/x-${id}`).save), paths: m.calls.map((c: { path: string }) => c.path) };
  }, [UID, ROBO] as const);
  expect(stored.save.progress['k-add'].stars).toBe(3);
  expect(stored.save.stats.days).toContain(new Date().toISOString().slice(0, 10));
  for (const p of stored.paths) expect(p.startsWith(`data/users/${UID}`)).toBe(true);

  await page.locator('.player-chip').click();
  await expect(page.locator('.saves-panel')).toContainText('Progress saves on this device and in your Claude account.');
});

test('a new browser signed in to the same account finds every explorer', async ({ page }) => {
  await runtime(page, { uid: UID, useDelay: 300, docs: accountDocs([accountRobo, accountKai]) });
  await page.goto('/');
  await expect(page.locator('.explorer-card')).toHaveCount(2);
  await page.getByRole('button', { name: /^Continue as Kai\b/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const save = await readSave(page);
  expect(save.profile.name).toBe('Kai');
  expect(save.progress['g6-ratios'].stars).toBe(2);
});

test('a signed-out viewer plays on, with progress kept on this device', async ({ page }) => {
  await seed(page, { grade: 3, name: 'Robo' });
  await runtime(page, { uid: null });
  await page.goto('/');
  await expect(page.locator('.title-foot')).toHaveText(/Progress saves on this device$/);
  await page.getByRole('button', { name: /^Continue as Robo\b/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await page.locator('.player-chip').click();
  await expect(page.locator('.saves-panel')).toContainText('To move it to another device or browser, use a save code.');
});

test('an account that never answers does not hold up the game', async ({ page }) => {
  await seed(page, { grade: 3, name: 'Robo' });
  await runtime(page, { uid: UID, hang: true });
  await page.goto('/');
  await expect(page.locator('.title-foot')).toContainText('checking your Claude account');
  await page.getByRole('button', { name: /^Continue as Robo\b/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  // Progress still saves on the device meanwhile.
  expect((await readSave(page)).profile.name).toBe('Robo');
  await page.locator('.player-chip').click();
  await expect(page.locator('.saves-panel')).toContainText(/Checking your Claude account|isn’t answering yet/);
});
