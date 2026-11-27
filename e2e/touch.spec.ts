/**
 * Touch: on a phone (a coarse pointer) every control is at least 44 × 44 px,
 * on every screen and in every hands-on answer. Exempt, as WCAG 2.5.5
 * allows: links inside a sentence, and the small cells of a grid whose
 * finger-sized buttons do the same (marked `data-touch-alt`). Keyboard
 * handles over canvases are focus rings, not touch targets.
 */
import { test, expect, seed, nextProblem, answer, playedAgo, type Page } from './fixtures';

const go = (page: Page, screen: string, arg?: unknown) => page.evaluate(([s, a]) => (window as any).__axiom.go(s, a), [screen, arg] as const);

/** Controls on the page smaller than 44 × 44 px, described. */
async function smallTargets(page: Page): Promise<string[]> {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  return page.evaluate(() => {
    const sel = 'button, a[href], input:not([type="hidden"]):not(.sr-only), select, textarea, [role="button"], [role="tab"], [role="option"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], label:has(> input[type="radio"])';
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement | SVGElement>(sel)) {
      if (el.closest('[aria-hidden="true"], [inert], .sr-only, [data-touch-alt]') || el.classList.contains('w-key')) continue;
      if (el instanceof HTMLButtonElement && el.disabled) continue;
      // Links inside a sentence are exempt.
      if (el.tagName === 'A' && el.closest('p, li, .lock-note')) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
      // Off screen (a scrolled list): judged where it is shown.
      if (r.width < 43.5 || r.height < 43.5) {
        const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30);
        out.push(`${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ').filter(Boolean).join('.')} "${name}" ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
    }
    return out;
  });
}

async function check(page: Page, where: string, found: string[]) {
  for (const s of await smallTargets(page)) found.push(`${where}: ${s}`);
}

test('every control is at least 44 px under a finger', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'coarse pointers only (the phone project emulates touch)');
  test.setTimeout(240_000);
  const found: string[] = [];
  await page.goto('/');
  await check(page, 'title', found);
  await page.getByRole('button', { name: /Begin Your Journey/ }).click();
  await check(page, 'onboarding: name', found);
  await page.locator('.name-input').fill('Ada');
  await page.getByRole('button', { name: /Next/ }).click();
  await check(page, 'onboarding: grade', found);
  await page.getByRole('button', { name: /Next/ }).click();
  await page.getByRole('button', { name: /Skip for now/ }).click();
  await check(page, 'onboarding: how it works', found);
  await page.getByRole('button', { name: /Enter the Atlas/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  await page.getByRole('button', { name: 'Got it!' }).click();
  await check(page, 'atlas', found);
  await page.getByRole('button', { name: 'Realms, strands and threads panel' }).click();
  await page.locator('.realm-main').nth(3).click();
  await check(page, 'atlas: realm list', found);
  await page.locator('.realm-list .chip').first().click();
  await check(page, 'atlas: concept card', found);
  await page.getByRole('button', { name: 'Search concepts' }).click();
  await page.getByRole('combobox', { name: 'Search concepts' }).fill('angle');
  await check(page, 'atlas: search', found);
  await page.keyboard.press('Escape');
  await go(page, 'lesson', 'g4-angles');
  await expect(page.locator('.stage-host .w-root').first()).toBeVisible();
  await check(page, 'lesson', found);
  await go(page, 'map');
  await check(page, 'scope chart', found);
  await go(page, 'profile');
  await check(page, 'profile', found);
  // Every hands-on answer kind, plus multiple choice, a typed number and the number line.
  const kinds: [string, string][] = [
    ['mc', 'g3-mult'],
    ['num', 'g4-fraceq'],
    ['place', 'g3-fracline'],
    ['widget', 'g3-fraceq'],
    ['widget', 'g2-money'],
    ['widget', 'g2-time'],
    ['widget', 'g3-mult'],
    ['widget', 'k-count'],
    ['widget', 'g2-placevalue'],
    ['expr', 'a1-polynomials'],
    ['graph', 'g8-slope'],
    ['graph', 'a1-inequalities'],
    ['order', 'g4-fraceq'],
  ];
  let seq = 0;
  for (const [kind, id] of kinds) {
    await page.evaluate((k) => ((window as any).__axiomKind = k), kind);
    await go(page, 'challenge', { id, mode: 'quest' });
    const cur = await nextProblem(page, seq);
    seq = cur.seq;
    await page.evaluate(() => (window as any).__axiomInput?.ready);
    await check(page, `${kind} (${id}${cur.p.task?.w ? ' ' + cur.p.task.w : ''})`, found);
    if (kind === 'mc') {
      await answer(page, cur.p, false);
      await check(page, 'feedback', found);
    }
  }
  await page.evaluate(() => ((window as any).__axiomKind = undefined));
  expect(found, found.join('\n')).toEqual([]);
});

test('boss and Review Orbit controls are finger-sized', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'coarse pointers only');
  const found: string[] = [];
  await seed(page, { grade: 3, freeRoam: true, progress: { 'g3-mult': playedAgo(2, 9), 'g3-div': playedAgo(3, 20) } });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue as/ }).click();
  await go(page, 'boss', 3);
  await nextProblem(page);
  await check(page, 'boss', found);
  await go(page, 'review');
  await nextProblem(page, 1);
  await check(page, 'review', found);
  expect(found, found.join('\n')).toEqual([]);
});
