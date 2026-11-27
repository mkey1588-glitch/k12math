/**
 * Accessibility logic that needs no browser: math read as words (widget
 * readouts, button names, read-aloud), when graphics go low power, and the
 * display settings in saves.
 */
import { describe, expect, it } from 'vitest';
import { plainLabel, speakable, texToWords } from '../src/core/words';
import { FrameProbe, useLowPower, weakReason } from '../src/core/power';
import { freshSave, migrate, DEVICE_SETTINGS } from '../src/core/save';

describe('texToWords', () => {
  const cases: [string, string][] = [
    ['\\dfrac{3}{4}', '3 over 4'],
    ['\\tfrac12', '1 over 2'],
    ['\\frac{x + 1}{2}', '(x plus 1) over 2'],
    ['x^2', 'x squared'],
    ['y^3', 'y cubed'],
    ['10^{-3}', '10 to the power of negative 3'],
    ['\\sqrt{25}', 'square root of 25'],
    ['\\sqrt[3]{27}', 'cube root of 27'],
    ['3 - 2', '3 minus 2'],
    ['-4', 'negative 4'],
    ['(-4, 2)', '(negative 4, 2)'],
    ['a \\le b', 'a is less than or equal to b'],
    ['x \\ge -3', 'x is greater than or equal to negative 3'],
    ['p \\ne q', 'p is not equal to q'],
    ['2 \\times 3 = 6', '2 times 3 equals 6'],
    ['6 \\div 2', '6 divided by 2'],
    ['60^\\circ', '60 degrees'],
    ['75\\%', '75 percent'],
    ['\\log_2 8 = 3', 'log base 2 of 8 equals 3'],
    ['\\pi r^2', 'pi r squared'],
    ['\\sin \\theta', 'sine theta'],
    ['\\left(\\tfrac{1}{2}\\right)^2', '(1 over 2) squared'],
    ["f'(x)", 'f prime(x)'],
    ['\\overline{AB}', 'segment AB'],
    ['\\text{ cm}', 'cm'],
    ['a_n', 'a sub n'],
    ['\\binom{5}{2}', '5 choose 2'],
  ];
  for (const [tex, words] of cases) it(`reads ${tex}`, () => expect(texToWords(tex)).toBe(words));

  it('never leaves TeX commands or braces behind', () => {
    for (const tex of ['\\mathrm{m}^2', '\\vec{v} \\cdot \\vec{w}', '\\lim_{x \\to 2} f(x)', '\\int_0^1 x\\,dx', '\\color{red}{5}']) {
      const w = texToWords(tex);
      expect(w, tex).not.toMatch(/[\\{}]/);
      expect(w.length, tex).toBeGreaterThan(0);
    }
  });
});

describe('speakable', () => {
  it('reads inline math as words and drops bold and emoji', () => {
    expect(speakable('$\\dfrac{3}{4} = 0.75 = 75\\%$')).toBe('3 over 4 equals 0.75 equals 75 percent');
    expect(speakable('**50°** · acute')).toBe('50° · acute');
    expect(speakable('🏷️ Price **35¢**')).toBe('Price 35¢');
  });
  it('reads an escaped dollar amount as money', () => {
    expect(speakable('on the tray: **\\$1.25**')).toBe('on the tray: $1.25');
    expect(speakable('costs \\$')).toBe('costs dollars');
  });
  it('turns each line of a worked explanation into a sentence', () => {
    expect(speakable('Add the tens\nThen the ones')).toBe('Add the tens. Then the ones');
  });
  it('is idempotent on plain text', () => {
    const s = 'Grade 3, level 2, 14 stars';
    expect(speakable(s)).toBe(s);
    expect(speakable(speakable('$x^2 + 1$'))).toBe('x squared plus 1');
  });
});

describe('plainLabel', () => {
  it('drops decorative emoji', () => {
    expect(plainLabel('🚀 Begin quest')).toBe('Begin quest');
    expect(plainLabel('⚔️ Start Quest')).toBe('Start Quest');
    expect(plainLabel('🍎 Counting Playground')).toBe('Counting Playground');
  });
  it('keeps symbols that carry meaning', () => {
    expect(plainLabel('∫ Calculus Lab')).toBe('∫ Calculus Lab');
    expect(plainLabel('★ 3')).toBe('★ 3');
  });
});

describe('low-power graphics', () => {
  it('chooses low power for weak devices', () => {
    expect(weakReason({ cores: 8, memory: 8, renderer: 'ANGLE (Apple, Apple M2, OpenGL 4.1)' })).toBeNull();
    expect(weakReason({ saveData: true })).toMatch(/data saver/);
    expect(weakReason({ renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)' })).toMatch(/software/);
    expect(weakReason({ renderer: 'llvmpipe (LLVM 15.0.7, 256 bits)' })).toMatch(/software/);
    expect(weakReason({ renderer: 'Microsoft Basic Render Driver' })).toMatch(/software/);
    expect(weakReason({ memory: 2, cores: 8 })).toMatch(/memory/);
    expect(weakReason({ memory: 4, cores: 2 })).toMatch(/cores/);
    expect(weakReason({ slowBefore: true })).toMatch(/slowly/);
  });
  it('ignores what the browser does not say', () => {
    expect(weakReason({})).toBeNull();
    expect(weakReason({ cores: 0, memory: 0 })).toBeNull();
  });
  it('follows the setting, then the automatic verdict', () => {
    expect(useLowPower('low', false)).toBe(true);
    expect(useLowPower('full', true)).toBe(false);
    expect(useLowPower('auto', true)).toBe(true);
    expect(useLowPower('auto', false)).toBe(false);
    expect(useLowPower(undefined, true)).toBe(true);
  });
  it('judges the frame rate after a warm-up, from the median', () => {
    const fast = new FrameProbe({ warmup: 5, samples: 20, slowMs: 45 });
    for (let i = 0; i < 5; i++) expect(fast.add(200)).toBe('wait'); // slow warm-up frames do not count
    for (let i = 0; i < 19; i++) expect(fast.add(i % 6 ? 16 : 90)).toBe('wait'); // a few slow frames among fast ones
    expect(fast.add(16)).toBe('ok');
    const slow = new FrameProbe({ warmup: 2, samples: 10, slowMs: 45 });
    let v = 'wait';
    for (let i = 0; i < 12; i++) v = slow.add(70);
    expect(v).toBe('slow');
    expect(slow.add(10)).toBe('slow'); // decided once
  });
  it('ignores pauses longer than a second (a hidden tab)', () => {
    const p = new FrameProbe({ warmup: 0, samples: 4, slowMs: 45 });
    p.add(5000);
    p.add(0);
    expect(p.verdict).toBe('wait');
    for (let i = 0; i < 4; i++) p.add(16);
    expect(p.verdict).toBe('ok');
  });
});

describe('display settings in saves', () => {
  it('start automatic, with the normal font', () => {
    const s = freshSave().settings;
    expect(s.graphics).toBe('auto');
    expect(s.contrast).toBe('auto');
    expect(s.readable).toBe(false);
  });
  it('old saves get them, and keep the rest', () => {
    const s = migrate({ v: 1, settings: { sfx: false, music: true, voice: false, freeRoam: true, motion: false } }).settings;
    expect(s).toMatchObject({ sfx: false, freeRoam: true, motion: false, graphics: 'auto', contrast: 'auto', readable: false });
  });
  it('chosen values survive, damaged ones fall back to automatic', () => {
    const kept = migrate({ settings: { graphics: 'low', contrast: 'on', readable: true } }).settings;
    expect(kept).toMatchObject({ graphics: 'low', contrast: 'on', readable: true });
    const bad = migrate({ settings: { graphics: 'ultra', contrast: 7, readable: 'yes' } }).settings;
    expect(bad).toMatchObject({ graphics: 'auto', contrast: 'auto', readable: false });
  });
  it('a new explorer on the device keeps the display settings', () => {
    expect(DEVICE_SETTINGS).toEqual(expect.arrayContaining(['graphics', 'readable', 'contrast', 'sfx', 'music', 'motion']));
  });
});
