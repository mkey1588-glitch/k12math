/**
 * Review schedules in saves are checked when a save is read (`migrate`, game/memory.ts
 * `repairReview`). A synthetic save code carries an otherwise valid save whose
 * concepts have a missing step, an out-of-range step and invalid times, next
 * to a valid overdue one. Imported through "I have a save code", every
 * schedule is usable and the stars and learning evidence are kept. A right
 * review on the repaired concept moves its next review to a finite date in
 * the future, and it stays off the due list after a reload, while the valid
 * overdue concept is still waiting in the Review Orbit.
 */
import { test, expect, readSave, nextProblem, answer, DAY, type Page } from './fixtures';

const now = Date.now();
const H = 3_600_000;
const ev = { solo: 5, helped: 1, missed: 1, later: 0, practicedAt: now - 4 * DAY, at: now - 4 * DAY };
const played = (rv: unknown) => ({ stars: 2, best: 0.9, plays: 2, mastery: 0.85, last: now - 4 * DAY, lenses: ['visual'], visited: true, know: 0.92, knowAt: now - 4 * DAY, ev, rv });

/** A version 3 save, otherwise valid, with one concept for each kind of damaged schedule. */
const damaged = {
  v: 3,
  profile: { name: 'Mended', avatar: 2, grade: 3 },
  settings: { sfx: false, music: false, voice: false, freeRoam: false, motion: false, graphics: 'auto', readable: false, contrast: 'auto' },
  xp: 777,
  progress: {
    'g3-fracline': played({ at: now - 4 * DAY, due: now - DAY }), // the step is missing; the review is overdue
    'g3-fraceq': played({ n: 9, at: now - 2 * DAY, due: null }), // out-of-range step, no due date
    'g3-unitfrac': played({ n: 1, at: 'yesterday', due: 'NaN' }), // invalid times
    'g2-time': played({ n: 2, at: now - 8 * DAY, due: now - DAY }), // valid and overdue (a week's interval)
  },
  bosses: {},
  badges: ['first-steps', 'triple'],
  stats: { correct: 20, answered: 25, bestCombo: 4, blitzBest: 0, days: [] },
  review: { day: '', done: 0 },
  placement: null,
  recent: null,
};

/** Make the code in the page with the app's own encoder (it packs the save as it is). */
const makeCode = (page: Page) =>
  page.evaluate(async ([s, t]) => {
    const mod = '/src/core/savecode.ts'; // served by the dev server
    const { encodeSaveCode } = await import(/* @vite-ignore */ mod);
    return encodeSaveCode({ id: 'xmended01', at: t, epoch: t, save: s }, { now: t });
  }, [damaged, now] as const);

/** A fresh browser brings the explorer in through "I have a save code". */
async function importCode(page: Page) {
  await page.goto('/');
  const code = await makeCode(page);
  await page.getByRole('button', { name: /I have a save code/ }).click();
  const paste = page.getByRole('dialog', { name: 'Use a save code' });
  await paste.getByRole('textbox', { name: 'Save code' }).fill(code);
  await paste.getByRole('button', { name: 'Check code' }).click();
  await page.getByRole('dialog', { name: 'Bring in Mended?' }).getByRole('button', { name: 'Add Mended' }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
}

const usable = (rv: any) => Number.isInteger(rv?.n) && rv.n >= 0 && rv.n <= 4 && Number.isFinite(rv.at) && rv.at > 0 && Number.isFinite(rv.due) && rv.due > rv.at;

test('a save code with damaged review schedules arrives with usable ones, and keeps stars and evidence', async ({ page }) => {
  await importCode(page);
  const s = await readSave(page);
  for (const [id, p] of Object.entries<any>(s.progress)) {
    expect(usable(p.rv), `${id}: ${JSON.stringify(p.rv)}`).toBe(true);
    expect(p.stars, id).toBe(2);
    expect(p.ev, id).toEqual(ev);
  }
  // Missing step: read from the due date (3 days after the last practice: step 1), still overdue.
  expect(s.progress['g3-fracline'].rv).toEqual({ n: 1, at: now - 4 * DAY, due: now - DAY });
  // Out-of-range step: clamped to the longest interval, due 30 days after the last practice.
  expect(s.progress['g3-fraceq'].rv).toEqual({ n: 4, at: now - 2 * DAY, due: now - 2 * DAY + 30 * DAY });
  // Invalid times: the last play stands in for the last practice, and the step's interval gives the due date.
  expect(s.progress['g3-unitfrac'].rv).toEqual({ n: 1, at: now - 4 * DAY, due: now - DAY });
  // A valid overdue schedule is kept as it was.
  expect(s.progress['g2-time'].rv).toEqual(damaged.progress['g2-time'].rv);
  expect(s.xp).toBe(777);
  expect(s.badges).toEqual(['first-steps', 'triple']);
  // Three are overdue, so the Review Orbit leads the Atlas.
  await expect(page.locator('.recs .review-rec')).toContainText('3 reviews due');
});

test('a right review on the repaired concept moves it into the future, and it stays off the due list after a reload', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one size is enough for this flow');
  await importCode(page);
  await page.locator('.recs .review-rec').click();
  // The most faded review comes first: the repaired fraction lesson.
  const cur = await nextProblem(page);
  expect(await page.locator('.prob-card').first().getAttribute('data-concept')).toBe('g3-fracline');
  await answer(page, cur.p, true);
  await expect(page.locator('.feedback.ok')).toBeVisible();
  const rv = (await readSave(page)).progress['g3-fracline'].rv;
  expect(usable(rv)).toBe(true);
  expect(rv.due).toBeGreaterThan(Date.now());
  // A reload: the fraction lesson is no longer due; the valid overdue clock lesson still is.
  await page.reload();
  await page.getByRole('button', { name: /Continue as Mended/ }).click();
  await expect(page.locator('.screen-atlas')).toBeVisible();
  const after = await readSave(page);
  expect(after.progress['g3-fracline'].rv).toEqual(rv);
  expect(after.progress['g3-fracline'].rv.due).toBeGreaterThan(Date.now());
  await expect(page.locator('.recs .review-rec')).toContainText('2 reviews due');
  await page.locator('.recs .review-rec').click();
  const next = await nextProblem(page);
  const asked = await page.locator('.prob-card').first().getAttribute('data-concept');
  expect(['g2-time', 'g3-unitfrac']).toContain(asked);
  expect(asked).not.toBe('g3-fracline');
  expect(next.p).toBeTruthy();
});
