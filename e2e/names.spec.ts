/**
 * Number-line questions are named in words: the question group reads
 * "Place one over three on the number line." (the slider reads "one over
 * three" too), in the Quest, the Review Orbit and the correction loop's
 * "on your own" follow-up. The visible math, the read-aloud button, the
 * slider's readout and its keys are unchanged. Questions are seeded
 * (`window.__axiomSeed`): at level 2, seed 7 opens with "Place 1/3".
 */
import { test, expect, seed, nextProblem, answer, playedAgo, SAVE_KEY, DAY, type Page } from './fixtures';

const SEED = 7;
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
const PLACE_1_3 = 'Place $\\tfrac{1}{3}$ on the number line.';

const seeded = (page: Page) => page.addInitScript((s) => ((window as any).__axiomSeed = s), SEED);

/** The question takes focus as it comes in; Tab then reaches the number line. */
async function keysToLine(page: Page, card = page.locator('.prob-card').first()) {
  await expect(card.locator('.prob-q')).toBeFocused();
  await page.keyboard.press('Tab');
  const slider = card.getByRole('slider');
  await expect(slider).toBeFocused();
  return slider;
}

test('Quest: the question is named in words; the keys reach it, move the marker and submit, and the result is read out', async ({ page }) => {
  await seed(page, { grade: 3, progress: { 'g3-fracline': playedAgo(1, 0.5) } }); // one star: the quest starts at level 2
  await seeded(page);
  await page.goto('/?lesson=g3-fracline');
  await page.getByRole('button', { name: /Start Quest/ }).click();
  const cur = await nextProblem(page);
  expect(cur.p.q).toBe(PLACE_1_3);
  // The question group's name, in words.
  const group = page.getByRole('group', { name: 'Place one over three on the number line.', exact: true });
  await expect(group).toBeVisible();
  // The visible math and the read-aloud button stay.
  await expect(group.locator('.prob-q .katex').first()).toBeVisible();
  await expect(group.getByRole('button', { name: 'Read the question aloud' })).toBeVisible();
  // Keyboard: the named question first, then the line, whose label says what the line is.
  const slider = await keysToLine(page);
  await expect(slider).toHaveAccessibleName('Number line from zero to one, in jumps of one over three');
  await expect(slider).toHaveAttribute('aria-valuetext', /^No marker yet/);
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Marker at one over three');
  await page.keyboard.press('Enter');
  await expect(page.locator('.feedback.ok')).toBeVisible();
  await expect(page.locator('#sr-polite')).toContainText('Correct!');
});

test('Review Orbit: an imported save with a due review asks "Place 1/3", named in words', async ({ page }) => {
  await seeded(page);
  await page.goto('/');
  // A synthetic save code, made in the page with the app's encoder: the fraction lesson's review is due.
  const now = Date.now();
  const save = {
    v: 3,
    profile: { name: 'Due', avatar: 1, grade: 3 },
    settings: { sfx: false, music: false, voice: false, freeRoam: false, motion: false },
    xp: 40,
    progress: { 'g3-fracline': { stars: 1, best: 0.67, plays: 1, mastery: 0.67, last: now - 2 * DAY, lenses: [], visited: true, rv: { n: 0, at: now - 2 * DAY, due: now - DAY } } },
    bosses: {},
    badges: [],
    stats: { correct: 4, answered: 6, bestCombo: 2, blitzBest: 0, days: [] },
    recent: null,
  };
  const code = await page.evaluate(
    async ([s, t]) => {
      const mod = '/src/core/savecode.ts'; // served by the dev server
      const { encodeSaveCode } = await import(/* @vite-ignore */ mod);
      return encodeSaveCode({ id: 'xduereview', at: t, epoch: t, save: s }, { now: t });
    },
    [save, now] as const,
  );
  await page.getByRole('button', { name: /I have a save code/ }).click();
  const paste = page.getByRole('dialog', { name: 'Use a save code' });
  await paste.getByRole('textbox', { name: 'Save code' }).fill(code);
  await paste.getByRole('button', { name: 'Check code' }).click();
  await page.getByRole('dialog', { name: 'Bring in Due?' }).getByRole('button', { name: 'Add Due' }).click();
  await page.locator('.recs .review-rec').click();
  const cur = await nextProblem(page);
  expect(cur.p.q).toBe(PLACE_1_3);
  await expect(page.getByRole('group', { name: 'Place one over three on the number line.', exact: true })).toBeVisible();
  const slider = await keysToLine(page);
  await expect(slider).toHaveAccessibleName('Number line from zero to one, in jumps of one over three');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('.feedback.ok')).toBeVisible();
  await expect(page.locator('#sr-polite')).toContainText('Correct! Fractions on the Number Line shines again.');
});

test('Correction: the "on your own" follow-up names its context prompt with the spoken fractions and their unit', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one size is enough for this flow');
  await seed(page, { grade: 3, progress: { 'g3-fracline': playedAgo(1, 0.5) } });
  await seeded(page);
  await page.goto('/?lesson=g3-fracline');
  await page.getByRole('button', { name: /Start Quest/ }).click();
  const first = await nextProblem(page);
  expect(first.p.q).toBe(PLACE_1_3);
  // Wrong on purpose, by keys: two jumps (two over three).
  const slider = await keysToLine(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const panel = page.locator('.feedback.correction');
  await expect(panel).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuetext', 'Marker at two over three');
  // The guided step is named in words too; answer it, then go on to the follow-up.
  const guided = await nextProblem(page, first.seq);
  await expect(panel.locator('.cx-step .prob-card').first()).toHaveAccessibleName('Place one over three on the number line.');
  await answer(page, guided.p, true);
  await panel.locator('.cx-next').click();
  const fu = await nextProblem(page, guided.seq);
  const d = fu.p.denom!;
  const n = Math.round(fu.p.answer * d);
  const unit = /\b(mile|meter|lap)\b/.exec(fu.p.q)![1];
  const card = panel.locator('.cx-follow .prob-card');
  // The context keeps both the spoken fractions and the unit: the jump and the target.
  await expect(card).toHaveAccessibleName(new RegExp(`one over ${WORDS[d]} ${unit}`));
  await expect(card).toHaveAccessibleName(new RegExp(`${WORDS[n]} over ${WORDS[d]} ${unit}`));
  // Keyboard: from the step's heading to its line, then the answer, and the result is read out.
  await expect(panel.locator('.cx-follow .cx-step-head')).toBeFocused();
  await page.keyboard.press('Tab');
  const line = card.getByRole('slider');
  await expect(line).toBeFocused();
  await expect(line).toHaveAccessibleName(`Number line from zero to ${fu.p.max === 2 ? 'two' : 'one'}, in jumps of one over ${WORDS[d]}`);
  for (let i = 0; i < n; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(panel.locator('.cx-result.ok')).toBeVisible();
  await expect(page.locator('#sr-polite')).toContainText('Correct, on your own!');
});
