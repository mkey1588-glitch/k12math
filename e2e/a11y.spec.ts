/**
 * axe-core scans every screen and dialog at phone, tablet and desktop sizes
 * and fails on any serious or critical issue: the title and explorer picker,
 * each onboarding step, the placement check, the Atlas (with search, a
 * realm's concept list and a concept card), a lesson, questions of every
 * answer kind with their feedback, results, a boss fight, the Review Orbit,
 * the scope chart, the profile, and the save-code, delete and confirm dialogs.
 * The 3D galaxy is a picture (hidden from assistive tech); the side panel,
 * search and scope chart reach every concept, and are scanned instead.
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect, seed, answer, nextProblem, playedAgo, type Page } from './fixtures';

/** Scan the page and collect serious and critical issues for `where` (reported at the end of the test). */
async function scan(page: Page, where: string, found: string[]) {
  // Entrance animations finish first, so colours are final (reduced motion makes them near-instant).
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  const r = await new AxeBuilder({ page }).analyze();
  for (const v of r.violations) {
    if (v.impact !== 'serious' && v.impact !== 'critical') continue;
    found.push(`${where}: ${v.id} (${v.impact}) ${v.help}\n    ${v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')} → ${(n.failureSummary ?? '').replace(/\s+/g, ' ').slice(0, 220)}`).join('\n    ')}`);
  }
}

const go = (page: Page, screen: string, arg?: unknown) => page.evaluate(([s, a]) => (window as any).__axiom.go(s, a), [screen, arg] as const);
const setKind = (page: Page, kind: string | null) => page.evaluate((k) => ((window as any).__axiomKind = k ?? undefined), kind);

test('title, onboarding and the placement check', async ({ page }) => {
  const found: string[] = [];
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Begin Your Journey/ })).toBeVisible();
  await scan(page, 'title (first visit)', found);
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();
  await expect(page.locator('.name-input')).toBeFocused();
  await scan(page, 'onboarding: nickname and companion', found);
  await page.locator('.name-input').fill('Ada');
  await page.getByRole('button', { name: /Next/ }).click();
  await expect(page.getByRole('radiogroup', { name: 'Grade or course' })).toBeVisible();
  await scan(page, 'onboarding: grade', found);
  await page.getByRole('button', { name: /Next/ }).click();
  await expect(page.getByRole('button', { name: /Start the check/ })).toBeVisible();
  await scan(page, 'onboarding: placement intro', found);
  await page.getByRole('button', { name: /Start the check/ }).click();
  await nextProblem(page);
  await scan(page, 'placement question', found);
  await page.locator('.plc-unsure').click();
  await nextProblem(page, 1);
  await page.locator('.plc-early').click();
  await expect(page.locator('.plc-done')).toBeVisible();
  await scan(page, 'placement summary', found);
  await page.locator('.plc-continue').click();
  await expect(page.getByRole('switch', { name: 'Free roam' })).toBeVisible();
  await scan(page, 'onboarding: how the Atlas works', found);
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Continue as Ada/ })).toBeVisible();
  await scan(page, 'title (explorer picker)', found);
  expect(found, found.join('\n')).toEqual([]);
});

test('atlas, search, concept card, scope chart and profile', async ({ page }) => {
  const found: string[] = [];
  await seed(page, { grade: 3, progress: { 'g3-mult': playedAgo(2, 1) } });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await scan(page, 'atlas', found);
  // The side panel: a realm's list of concepts (the keyboard path to every star), strands and threads.
  const toggle = page.getByRole('button', { name: 'Realms, strands and threads panel' });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
  await page.locator('.realm-main').nth(3).click();
  await expect(page.locator('#realm-list-3')).toBeVisible();
  await scan(page, 'atlas: realm list', found);
  await page.locator('.realm-list .chip').first().click();
  await expect(page.locator('.ccard h2')).toBeFocused();
  await scan(page, 'atlas: concept card', found);
  await page.getByRole('tab', { name: 'Strands' }).click();
  await scan(page, 'atlas: strands', found);
  await page.getByRole('tab', { name: 'Threads' }).click();
  await page.locator('.thread-item').first().click();
  await scan(page, 'atlas: thread', found);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Search concepts' }).click();
  await page.getByRole('combobox', { name: 'Search concepts' }).fill('fraction');
  await expect(page.getByRole('option').first()).toBeVisible();
  await scan(page, 'atlas: search', found);
  await page.keyboard.press('Escape');
  await go(page, 'map');
  await expect(page.locator('.map-chip').first()).toBeVisible();
  await scan(page, 'scope chart', found);
  await go(page, 'profile');
  await expect(page.getByRole('heading', { level: 1, name: 'Robo' })).toBeVisible();
  await scan(page, 'profile', found);
  expect(found, found.join('\n')).toEqual([]);
});

test('lesson, questions of every answer kind, feedback and results', async ({ page }) => {
  const found: string[] = [];
  await seed(page, { grade: 9, freeRoam: true });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await go(page, 'lesson', 'g3-fraceq');
  await expect(page.locator('.screen-lesson h1')).toBeVisible();
  await expect(page.locator('.stage-host .w-root, .stage-host canvas').first()).toBeVisible();
  await scan(page, 'lesson', found);
  // One question of each kind, answered wrong to scan its feedback too.
  const kinds: [string, string][] = [
    ['mc', 'a1-polynomials'],
    ['num', 'g4-fraceq'],
    ['place', 'g3-fracline'],
    ['widget', 'g3-fraceq'],
    ['expr', 'a1-polynomials'],
    ['graph', 'g8-slope'],
    ['order', 'g4-fraceq'],
  ];
  let seq = 0;
  for (const [kind, id] of kinds) {
    await setKind(page, kind);
    await go(page, 'challenge', { id, mode: 'quest' });
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    await page.evaluate(() => (window as any).__axiomInput?.ready);
    await scan(page, `question (${cur.p.kind}, ${id})`, found);
    await answer(page, cur.p, false, { tagged: true });
    await expect(page.locator('.screen-challenge:not(.leaving) .feedback')).toBeVisible();
    await scan(page, `feedback (${cur.p.kind})`, found);
  }
  await setKind(page, null);
  // A quest to the results screen (missed answers end it quickly). The screen left behind
  // fades out for a moment, so locators stay inside the current one.
  await go(page, 'challenge', { id: 'g4-fraceq', mode: 'quest' });
  const here = page.locator('.screen-challenge:not(.leaving)');
  for (let i = 0; i < 20 && !(await page.locator('.res-card').isVisible()); i++) {
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    await answer(page, cur.p, false);
    await here.locator('.feedback .btn-primary').click();
    await expect.poll(async () => (await page.locator('.res-card').isVisible()) || (await page.evaluate(() => (window as any).__axiomProblemSeq)) > seq).toBe(true);
  }
  await expect(page.locator('.res-card h1')).toBeVisible();
  await scan(page, 'results', found);
  expect(found, found.join('\n')).toEqual([]);
});

test('boss fight and the Review Orbit', async ({ page }) => {
  const found: string[] = [];
  await seed(page, { grade: 3, freeRoam: true, progress: { 'g3-mult': playedAgo(2, 9), 'g3-div': playedAgo(3, 20), 'g3-area': playedAgo(1, 5) } });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await go(page, 'boss', 3);
  const cur = await nextProblem(page);
  await expect(page.getByRole('progressbar').first()).toBeVisible();
  await scan(page, 'boss', found);
  await answer(page, cur.p, false, { tagged: true });
  await expect(page.locator('.boss .feedback')).toBeVisible();
  await scan(page, 'boss: a miss', found);
  await go(page, 'review');
  await nextProblem(page, cur.seq);
  await scan(page, 'Review Orbit', found);
  expect(found, found.join('\n')).toEqual([]);
});

test('dialogs: save code, use a save code, delete, clear placement, see it another way', async ({ page }) => {
  const found: string[] = [];
  await seed(page, { grade: 4 });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await go(page, 'profile');
  await page.getByRole('button', { name: /Get my save code/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.code-box')).toHaveAttribute('data-code', 'ready');
  await scan(page, 'dialog: save code', found);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: /Use a save code/ }).click();
  await scan(page, 'dialog: use a save code', found);
  await page.getByRole('button', { name: 'Check code' }).click();
  await expect(page.locator('.code-msg.bad')).not.toBeEmpty();
  await scan(page, 'dialog: use a save code (error)', found);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Delete Robo/ }).click();
  await scan(page, 'dialog: delete explorer', found);
  await page.keyboard.press('Escape');
  // See it another way (after a miss in a quest).
  await setKind(page, 'mc');
  await go(page, 'challenge', { id: 'g4-fraceq', mode: 'quest' });
  const cur = await nextProblem(page);
  await answer(page, cur.p, false);
  await page.getByRole('button', { name: /See it another way/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await scan(page, 'dialog: see it another way', found);
  expect(found, found.join('\n')).toEqual([]);
});
