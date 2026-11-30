/**
 * Answer choices on a phone about 390 px wide: every choice stays inside the
 * screen and can be focused and picked. The questions are seeded
 * (`window.__axiomSeed`, dev builds only), so each test always gets the same
 * question in Equivalent & Comparing Fractions (`g3-fraceq`):
 *  - with one star the quest starts at level 2, and seed 3 opens with
 *    "Which is greater: 1/5 or 4/5?" (three choices);
 *  - with no star it starts at level 1, and seed 1 opens with "Which fraction
 *    is equal to 1/2?" (four choices).
 * Also checked: an ordering question at 390 px, and three choices in one row
 * on a desktop screen.
 */
import { test, expect, seed, nextProblem, expectNoSideScroll, playedAgo, type Page } from './fixtures';

const once = (name: string) => test.skip(name !== 'desktop', 'the viewport is set here, so one project is enough');

/** Seed the save and the question generator, open the lesson by its link and start the quest. */
async function startSeeded(page: Page, o: { star: boolean; seed?: number; kind?: string }) {
  await seed(page, { grade: 3, progress: o.star ? { 'g3-fraceq': playedAgo(1, 0.5) } : {} });
  await page.addInitScript(([s, k]) => {
    const w = window as any;
    if (s !== null) w.__axiomSeed = s;
    if (k !== null) w.__axiomKind = k;
  }, [o.seed ?? null, o.kind ?? null] as const);
  await page.goto('/?lesson=g3-fraceq');
  await expect(page.locator('.screen-lesson h1')).toHaveText('Equivalent & Comparing Fractions');
  await page.getByRole('button', { name: /Start Quest/ }).click();
  return nextProblem(page);
}

/** The grid's column count, as the browser laid it out. */
const columns = (page: Page) => page.locator('.prob-card .choices').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

/** Every element of `sel` lies inside the viewport. */
async function insideViewport(page: Page, sel: string, width: number) {
  const items = page.locator(sel);
  expect(await items.count()).toBeGreaterThan(0);
  for (const it of await items.all()) {
    const b = (await it.boundingBox())!;
    expect(b.x, `${sel} left edge`).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width, `${sel} right edge`).toBeLessThanOrEqual(width);
  }
}

test.describe('a phone 390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  test('three choices stack inside the screen, and each can be focused; the third can be picked', async ({ page }, info) => {
    once(info.project.name);
    const cur = await startSeeded(page, { star: true, seed: 3 });
    expect(cur.p.kind).toBe('mc');
    expect(cur.p.choices).toHaveLength(3);
    expect(cur.p.q).toContain('\\tfrac{1}{5}');
    expect(cur.p.q).toContain('\\tfrac{4}{5}');
    await expect(page.locator('.prob-card .choices')).toHaveClass(/\bthree\b/);
    expect(await columns(page)).toBe(1);
    await page.locator('.prob-card .choice').first().evaluate((el) => Promise.all(el.closest('.prob-card')!.getAnimations().map((a) => a.finished)));
    await insideViewport(page, '.prob-card .choice', 390);
    await expectNoSideScroll(page, 'three choices at 390 px');
    // The keyboard reaches each choice in turn, from the question.
    await expect(page.locator('.prob-card .prob-q')).toBeFocused();
    const choices = page.locator('.prob-card .choice');
    for (let i = 0; i < 3; i++) {
      for (let t = 0; t < 6 && !(await choices.nth(i).evaluate((el) => el === document.activeElement)); t++) await page.keyboard.press('Tab');
      await expect(choices.nth(i)).toBeFocused();
    }
    // The third choice ("They are equal") is picked from the keyboard: it is wrong, and says why.
    await expect(choices.nth(2)).toContainText('They are equal');
    await page.keyboard.press('Enter');
    await expect(choices.nth(2)).toHaveClass(/\bwrong\b/);
    await expect(page.locator('.feedback.no')).toBeVisible();
    await expect(page.locator('.feedback .mis-note[data-mis="same-size-equal"]')).toBeVisible();
    await expectNoSideScroll(page, 'feedback at 390 px');
  });

  test('four choices stack inside the screen', async ({ page }, info) => {
    once(info.project.name);
    const cur = await startSeeded(page, { star: false, seed: 1 });
    expect(cur.p.kind).toBe('mc');
    expect(cur.p.choices).toHaveLength(4);
    await expect(page.locator('.prob-card .choices')).not.toHaveClass(/\bthree\b/);
    expect(await columns(page)).toBe(1);
    await page.locator('.prob-card .choice').first().evaluate((el) => Promise.all(el.closest('.prob-card')!.getAnimations().map((a) => a.finished)));
    await insideViewport(page, '.prob-card .choice', 390);
    await expectNoSideScroll(page, 'four choices at 390 px');
  });

  test('an ordering question fits', async ({ page }, info) => {
    once(info.project.name);
    const cur = await startSeeded(page, { star: true, kind: 'order' });
    expect(cur.p.kind).toBe('order');
    await page.locator('.prob-card .ord-item').first().evaluate((el) => Promise.all(el.closest('.prob-card')!.getAnimations().map((a) => a.finished)));
    await insideViewport(page, '.prob-card .ord-item', 390);
    await insideViewport(page, '.prob-card .do-check', 390);
    await expectNoSideScroll(page, 'ordering at 390 px');
  });
});

test('on a desktop screen, three choices sit side by side in one row', async ({ page }, info) => {
  once(info.project.name);
  const cur = await startSeeded(page, { star: true, seed: 3 });
  expect(cur.p.choices).toHaveLength(3);
  expect(await columns(page)).toBe(3);
  const choices = page.locator('.prob-card .choice');
  await choices.first().evaluate((el) => Promise.all(el.closest('.prob-card')!.getAnimations().map((a) => a.finished)));
  const boxes = await Promise.all([0, 1, 2].map(async (i) => (await choices.nth(i).boundingBox())!));
  expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(1);
  expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThan(1);
  expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
  expect(boxes[1].x + boxes[1].width).toBeLessThanOrEqual(boxes[2].x);
  for (const b of boxes) expect(b.width).toBeGreaterThanOrEqual(140);
  await insideViewport(page, '.prob-card .choice', page.viewportSize()!.width);
});
