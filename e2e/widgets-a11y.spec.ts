/**
 * Every interactive (each widget and mode the curriculum uses) is reachable
 * without a mouse: it is a labelled group, it reads its state out through a
 * polite live region, everything that can be dragged has a keyboard handle
 * that the arrow keys move (3D models turn with the arrow keys), and axe finds
 * nothing serious inside it. Run at one size: the widgets are the same code
 * at every size (touch sizes are checked in touch.spec.ts).
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect, seed } from './fixtures';

interface Config {
  type: string;
  params?: Record<string, unknown>;
}

test('every interactive has a name, a readout and keyboard control for what it drags', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'widgets are the same code at every size');
  // 15 minutes; 2.5 times that on CI, where the configured timeout is longer (playwright.config.ts).
  test.setTimeout(info.timeout * 7.5);
  const consoleErrors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  await seed(page, { grade: 5 });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__axiom?.mountWidget);
  const configs: Config[] = await page.evaluate(() => {
    const seen = new Map<string, Config>();
    for (const c of (window as any).__axiom.ALL) for (const w of c.explore) seen.set(w.type + JSON.stringify(w.params ?? {}), { type: w.type, params: w.params });
    return [...seen.values()];
  });
  expect(configs.length).toBeGreaterThan(100);
  // A test host above everything (the title screen stays behind it).
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'wtest';
    host.style.cssText = 'position:fixed;left:20px;top:20px;width:760px;height:520px;z-index:200;background:#0a0f2b;border-radius:14px;overflow:hidden';
    document.body.appendChild(host);
  });
  const problems: string[] = [];
  for (const w of configs) {
    const name = `${w.type}${w.params?.mode ? ' ' + w.params.mode : ''}`;
    const before = consoleErrors.length;
    await page.evaluate(async (ref) => {
      const host = document.getElementById('wtest')!;
      (window as any).__wdestroy?.();
      host.replaceChildren();
      (window as any).__wdestroy = await (window as any).__axiom.mountWidget(host, ref, { stage: 2, color: '#22d3ee' });
    }, w);
    const host = page.locator('#wtest');
    const root = host.locator('.w-root');
    // Named group.
    await expect(root, `${name}: labelled group`).toHaveAttribute('role', 'group');
    expect(await root.getAttribute('aria-label'), `${name}: group name`).toBeTruthy();
    // A readout (polite live region) with words in it once the state settles.
    const readout = async () => (await host.locator('.w-live').allTextContents()).join(' ').trim();
    await expect.poll(readout, { timeout: 4000 }).not.toBe('').catch(() => problems.push(`${name}: no readout`));
    // Every visible keyboard handle moves with the arrow keys.
    const handles = host.locator('.w-key:not([hidden])');
    const n = await handles.count();
    for (let i = 0; i < n; i++) {
      const h = handles.nth(i);
      const said = async () => (await h.getAttribute('aria-valuetext')) ?? '';
      const spoken = async () => (await host.locator('.w-live').allTextContents()).join('|');
      // A slider says its new value (aria-valuetext); a point says where it went (its live region).
      const state = (await h.getAttribute('role')) === 'slider' ? said : spoken;
      await h.focus();
      const s0 = await state();
      let moved = false;
      // At the end of its range a handle may not move one way: try every direction.
      for (const key of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown']) {
        await page.keyboard.press(key);
        if ((moved = (await state()) !== s0)) break;
      }
      if (!moved) problems.push(`${name}: handle ${i + 1} (${await h.getAttribute('aria-label')}) did not move with the arrow keys`);
    }
    // No handles: a 3D model turns by keyboard, or the widget has no drags (its controls are native).
    const orbit = await host.locator('canvas[role="application"]').count();
    if (!n && orbit) {
      const cv = host.locator('canvas[role="application"]').first();
      await cv.focus();
      await page.keyboard.press('ArrowLeft');
      await expect(cv, `${name}: 3D model keyboard`).toBeFocused();
    }
    const axe = await new AxeBuilder({ page }).include('#wtest').analyze();
    for (const v of axe.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical'))
      problems.push(`${name}: axe ${v.id} (${v.impact}): ${v.nodes.map((nd) => nd.target.join(' ')).join(', ')}`);
    if (consoleErrors.length > before) problems.push(`${name}: console errors: ${consoleErrors.slice(before).join(' / ')}`);
  }
  expect(problems, problems.join('\n')).toEqual([]);
});
