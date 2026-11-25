/**
 * Widgets as answers: the pure half of the widget kit's `check(state)` API.
 *
 * Each task type (`WidgetTask` in src/data/types.ts) has a spec: the widget
 * and answer mode that render it, the state the learner starts from, the
 * checker that grades a state, a canonical state that meets the target, the
 * limits of the widget's controls, and the answer in words. The widgets in
 * src/widgets/w/ implement the answer modes (see `AnswerCtx` in kit.ts); QA,
 * the problem renderer, the playtest bot and the e2e tests all grade through
 * `checkWidget`. Pure (no DOM), so `npm run qa` runs it in Node.
 */
import type { WidgetTask, WidgetType } from '../data/types';

export type TaskType = WidgetTask['w'];
export type TaskOf<K extends TaskType> = Extract<WidgetTask, { w: K }>;

/** A widget's state in answer mode: what its handle's `get()` returns and `set()` takes. */
export interface States {
  /** Which parts are shaded. */
  shade: { on: boolean[] };
  /** Shaded hundredths, filled column by column. */
  grid: { n: number };
  /** Minutes after 12:00. An elapsed-time task counts on from its start, so it may pass 720. */
  clock: { t: number };
  /** Blocks per place: ones, tens, hundreds, thousands. */
  blocks: { c: number[] };
  angle: { deg: number };
  /** Which boxes hold a dot (given dots stay on). */
  frame: { on: boolean[] };
  /** Coins in the tray, in cents. */
  coins: { coins: number[] };
  array: { rows: number; cols: number };
  rect: { w: number; h: number };
}
export type WidgetState = States[TaskType];

export interface Spec<K extends TaskType> {
  /** The widget that renders the task, and its answer mode. */
  widget: WidgetType;
  mode: string;
  /** The state the learner starts from (never already right; QA checks). */
  start(t: TaskOf<K>): States[K];
  /** Is this state a right answer? */
  check(t: TaskOf<K>, s: States[K]): boolean;
  /** A state that meets the target (QA, the playtest bot, e2e tests). */
  solve(t: TaskOf<K>): States[K];
  /** Why the target is out of the widget's reach, or null when the controls can reach it. */
  limits(t: TaskOf<K>): string | null;
  /** The answer, as markup for the feedback panel. */
  show(t: TaskOf<K>): string;
  /** The learner's state in words, for the screen-reader readout. */
  say(t: TaskOf<K>, s: States[K]): string;
  /** Chance of a right answer without knowing the idea (mastery model). */
  guess(t: TaskOf<K>): number;
  /** How to use the widget, shown (and for Explorers read) under it. */
  help(t: TaskOf<K>, big: boolean): string;
}

/** Most blocks per place the base-ten widget's buttons allow, and most coins in the tray. */
export const MAX_PER_PLACE = 19;
export const MAX_COINS = 15;
/** The array and rectangle builders go up to this many rows and columns. */
export const GRID_MAX = 10;

const count = (on: boolean[]) => on.filter(Boolean).length;
const isInt = (v: number) => Number.isInteger(v);
const mod = (a: number, n: number) => ((a % n) + n) % n;
const PLACE = ['one', 'ten', 'hundred', 'thousand'];
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Clock text for minutes after 12:00: 225 → "3:45". */
export function clockText(t: number): string {
  const m = mod(Math.round(t), 720);
  return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}`;
}
const clockMin = (h: number, m: number) => (h % 12) * 60 + m;

export const COIN_NAMES: Record<number, [string, string]> = { 1: ['penny', 'pennies'], 5: ['nickel', 'nickels'], 10: ['dime', 'dimes'], 25: ['quarter', 'quarters'], 100: ['dollar bill', 'dollar bills'] };
export const cents = (c: number) => (c >= 100 ? `\\$${(c / 100).toFixed(2)}` : `${c}¢`);

/** Fewest coins for an amount, from the coins offered (greedy, right for U.S. coins). */
export function fewestCoins(amount: number, offered: number[]): number[] | null {
  const out: number[] = [];
  let left = amount;
  for (const c of [...offered].sort((a, b) => b - a)) {
    while (left >= c) {
      out.push(c);
      left -= c;
    }
  }
  return left === 0 ? out : null;
}

export function coinList(coins: number[]): string {
  const by = new Map<number, number>();
  for (const c of coins) by.set(c, (by.get(c) ?? 0) + 1);
  const parts = [...by.entries()].sort((a, b) => b[0] - a[0]).map(([c, k]) => `${k} ${COIN_NAMES[c]?.[k === 1 ? 0 : 1] ?? c + '¢'}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? 'no coins');
}

/** Every w × h rectangle (w ≤ h) within the builder that meets a rect task. */
export function rectSolutions(t: TaskOf<'rect'>): [number, number][] {
  const out: [number, number][] = [];
  for (let w = 1; w <= t.max; w++)
    for (let h = w; h <= t.max; h++) if (SPECS.rect.check(t, { w, h })) out.push([w, h]);
  return out;
}

const SHADE: Spec<'shade'> = {
  widget: 'fraction',
  mode: 'shade',
  start: (t) => ({ on: Array(t.parts).fill(false) }),
  check: (t, s) => s.on.length === t.parts && count(s.on) * t.d === t.n * t.parts,
  solve: (t) => {
    const k = (t.n * t.parts) / t.d;
    return { on: Array.from({ length: t.parts }, (_, i) => i < k) };
  },
  limits: (t) => {
    if (!isInt(t.parts) || t.parts < 2 || t.parts > 12) return `${t.parts} parts (the widget cuts 2–12)`;
    if (!(t.n > 0 && t.n <= t.d)) return `${t.n}/${t.d} is not between 0 and 1`;
    if ((t.n * t.parts) % t.d) return `${t.n}/${t.d} is not a whole number of ${t.parts}ths`;
    return null;
  },
  show: (t) => {
    const k = (t.n * t.parts) / t.d;
    const frac = `$\\frac{${t.n}}{${t.d}}$`;
    return k * t.d === t.n * t.parts && t.parts !== t.d ? `${k} of the ${t.parts} equal parts shaded ($\\frac{${k}}{${t.parts}} = \\frac{${t.n}}{${t.d}}$)` : `${frac}: ${t.n} of the ${t.d} equal parts shaded`;
  },
  say: (t, s) => `${count(s.on)} of ${t.parts} parts shaded`,
  guess: (t) => 1 / (t.parts + 1),
  help: (_t, big) => (big ? 'Tap a part to color it. Tap it again to clear it.' : 'Tap parts to shade them; tap again to clear. Arrow keys and Space work too.'),
};

const GRID: Spec<'grid'> = {
  widget: 'decimal',
  mode: 'shade',
  start: () => ({ n: 0 }),
  check: (t, s) => s.n === t.n,
  solve: (t) => ({ n: t.n }),
  limits: (t) => (isInt(t.n) && t.n >= 1 && t.n <= 100 ? null : `${t.n} hundredths`),
  show: (t) => {
    const cols = Math.floor(t.n / 10);
    const rest = t.n % 10;
    const how = [cols ? plural(cols, 'full column') : '', rest ? plural(rest, 'more square') : ''].filter(Boolean).join(' and ');
    return t.pct ? `${t.n}%: ${t.n} of the 100 squares (${how})` : `$${(t.n / 100).toString()}$: ${t.n} of the 100 squares (${how})`;
  },
  say: (_t, s) => `${s.n} of 100 squares shaded`,
  guess: () => 0.01,
  help: () => 'Tap a square to shade up to it, or use the buttons. Arrow keys work too.',
};

const CLOCK: Spec<'clock'> = {
  widget: 'clock',
  mode: 'set',
  start: (t) => {
    if (t.from) return { t: clockMin(t.from[0], t.from[1]) };
    return { t: clockMin(t.h, t.m) === 0 ? 360 : 0 };
  },
  check: (t, s) => mod(Math.round(s.t), 720) === clockMin(t.h, t.m),
  solve: (t) => {
    const target = clockMin(t.h, t.m);
    if (!t.from) return { t: target };
    const from = clockMin(t.from[0], t.from[1]);
    return { t: from + mod(target - from, 720) };
  },
  limits: (t) => {
    if (!isInt(t.h) || t.h < 1 || t.h > 12 || !isInt(t.m) || t.m < 0 || t.m > 59) return `bad time ${t.h}:${t.m}`;
    if (![1, 5, 15, 30, 60].includes(t.step)) return `step ${t.step}`;
    const from = t.from ? clockMin(t.from[0], t.from[1]) : CLOCK.start(t).t;
    if ((clockMin(t.h, t.m) - from) % t.step) return `${clockText(clockMin(t.h, t.m))} is not a whole number of ${t.step}-minute jumps from the start`;
    return null;
  },
  show: (t) => `${t.h}:${String(t.m).padStart(2, '0')}`,
  say: (_t, s) => `The clock shows ${clockText(s.t)}`,
  guess: (t) => t.step / 720,
  help: (t, big) => (big ? 'Drag the long hand around. Or use the buttons.' : `Drag the long hand (the short hand follows), or use the buttons. Arrow keys move ${t.step} minutes.`),
};

const placesFor = (max: number) => (max >= 1000 ? 4 : max >= 100 ? 3 : 2);

const BLOCKS: Spec<'blocks'> = {
  widget: 'baseten',
  mode: 'build',
  start: (t) => ({ c: Array(placesFor(t.max)).fill(0) }),
  check: (_t, s) => s.c.reduce((sum, c, i) => sum + c * 10 ** i, 0) === _t.value,
  solve: (t) => ({ c: Array.from({ length: placesFor(t.max) }, (_, i) => Math.floor(t.value / 10 ** i) % 10) }),
  limits: (t) => (isInt(t.value) && t.value >= 1 && t.value <= t.max && t.value < 10 ** placesFor(t.max) ? null : `${t.value} with blocks up to ${t.max}`),
  show: (t) => {
    const d = BLOCKS.solve(t).c;
    const parts = d.map((c, i) => plural(c, PLACE[i])).reverse();
    // Leading zeros are left out (14 is "1 ten and 4 ones", not "0 hundreds, …").
    while (parts.length > 1 && parts[0].startsWith('0 ')) parts.shift();
    return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  },
  say: (t, s) =>
    s.c
      .map((c, i) => plural(c, PLACE[i]))
      .reverse()
      .join(', '),
  guess: () => 0.01,
  help: (_t, big) => (big ? 'Tap the buttons to add blocks. Take some away if you add too many.' : 'Add or take away blocks with the buttons.'),
};

const ANGLE: Spec<'angle'> = {
  widget: 'angle',
  mode: 'make',
  start: () => ({ deg: 0 }),
  check: (t, s) => Math.abs(s.deg - t.deg) <= t.tol,
  solve: (t) => ({ deg: t.deg }),
  limits: (t) => (isInt(t.deg) && t.deg > t.tol && t.deg <= 180 && t.tol >= 0 ? null : `${t.deg}° on a 0–180° protractor`),
  show: (t) => (t.name ? `${t.name} (more than ${t.deg - t.tol - 1}° and less than ${t.deg + t.tol + 1}°)` : `${t.deg}°`),
  say: (_t, s) => `The angle is ${Math.round(s.deg)} degrees`,
  guess: (t) => (2 * t.tol + 1) / 181,
  help: () => 'Drag the moving arm, or use the buttons. Arrow keys move 1°, Page Up and Page Down 10°.',
};

const FRAME: Spec<'frame'> = {
  widget: 'count',
  mode: 'frame',
  start: (t) => ({ on: Array.from({ length: 10 * t.frames }, (_, i) => i < (t.given ?? 0)) }),
  check: (t, s) => s.on.length === 10 * t.frames && count(s.on) === t.n,
  solve: (t) => ({ on: Array.from({ length: 10 * t.frames }, (_, i) => i < t.n) }),
  limits: (t) => (isInt(t.n) && t.n >= 1 && t.n <= 10 * t.frames && (t.given ?? 0) < t.n ? null : `${t.n} dots in ${t.frames} frame(s) with ${t.given ?? 0} given`),
  show: (t) => `${t.n} dots`,
  say: (_t, s) => plural(count(s.on), 'dot'),
  guess: (t) => 1 / (10 * t.frames - (t.given ?? 0) + 1),
  help: (t, big) => (t.given ? 'Tap the empty boxes to add dots. Tap a new dot to take it out.' : big ? 'Tap a box to put a dot in it. Tap again to take it out.' : 'Tap boxes to add or remove dots.'),
};

const COINS: Spec<'coins'> = {
  widget: 'money',
  mode: 'coins',
  start: () => ({ coins: [] }),
  check: (t, s) => s.coins.reduce((a, b) => a + b, 0) === t.cents,
  solve: (t) => ({ coins: fewestCoins(t.cents, t.coins) ?? [] }),
  limits: (t) => {
    const c = fewestCoins(t.cents, t.coins);
    if (!c) return `${t.cents}¢ from ${t.coins.join(', ')}`;
    return c.length > MAX_COINS ? `${t.cents}¢ needs ${c.length} coins` : null;
  },
  show: (t) => `${cents(t.cents)}, for example ${coinList(fewestCoins(t.cents, t.coins) ?? [])}`,
  say: (_t, s) => `In the tray: ${coinList(s.coins)}`,
  guess: () => 0.02,
  help: (_t, big) => (big ? 'Tap a coin to put it in the tray. Tap it in the tray to take it back.' : 'Tap coins to add them to the tray; tap a coin in the tray to take it back.'),
};

const ARRAY: Spec<'array'> = {
  widget: 'array',
  mode: 'build',
  start: () => ({ rows: 1, cols: 1 }),
  check: (t, s) => (s.rows === t.rows && s.cols === t.cols) || (!!t.turn && s.rows === t.cols && s.cols === t.rows),
  solve: (t) => ({ rows: t.rows, cols: t.cols }),
  limits: (t) => (t.rows >= 1 && t.cols >= 1 && t.rows <= GRID_MAX && t.cols <= GRID_MAX && t.rows * t.cols > 1 ? null : `${t.rows} × ${t.cols}`),
  show: (t) => `${plural(t.rows, 'row')} of ${t.cols}${t.turn && t.rows !== t.cols ? ` (or ${plural(t.cols, 'row')} of ${t.rows})` : ''}`,
  say: (_t, s) => `${plural(s.rows, 'row')} of ${s.cols}`,
  guess: (t) => (t.turn ? 2 : 1) / (GRID_MAX * GRID_MAX),
  help: () => 'Drag the corner handle, or use the buttons to add or remove rows and columns.',
};

const RECT: Spec<'rect'> = {
  widget: 'area',
  mode: 'build',
  start: () => ({ w: 1, h: 1 }),
  check: (t, s) => (t.area === undefined || s.w * s.h === t.area) && (t.perim === undefined || 2 * (s.w + s.h) === t.perim) && (t.side === undefined || s.w === t.side || s.h === t.side),
  solve: (t) => {
    const [w, h] = rectSolutions(t)[0] ?? [0, 0];
    return { w, h };
  },
  limits: (t) => (rectSolutions(t).length ? null : 'no rectangle fits the builder'),
  show: (t) => {
    const sol = rectSolutions(t).map(([w, h]) => `${w} by ${h}`);
    return `a ${sol[0]} rectangle${sol.length > 1 ? ` (or ${sol.slice(1, 3).join(', or ')})` : ''}`;
  },
  say: (_t, s) => `A ${s.w} by ${s.h} rectangle`,
  guess: (t) => (2 * rectSolutions(t).length) / (t.max * t.max),
  help: () => 'Drag the corner of the rectangle, or use the buttons. Arrow keys work too.',
};

export const SPECS: { [K in TaskType]: Spec<K> } = { shade: SHADE, grid: GRID, clock: CLOCK, blocks: BLOCKS, angle: ANGLE, frame: FRAME, coins: COINS, array: ARRAY, rect: RECT };

/** The spec for a task, typed loosely for callers that hold any task. */
export function specOf(t: WidgetTask): Spec<TaskType> {
  return SPECS[t.w] as unknown as Spec<TaskType>;
}

/** Grade a widget state against a task. */
export function checkWidget(t: WidgetTask, s: WidgetState): boolean {
  try {
    return specOf(t).check(t, s);
  } catch {
    return false;
  }
}
export const solveWidget = (t: WidgetTask): WidgetState => specOf(t).solve(t);
export const startWidget = (t: WidgetTask): WidgetState => specOf(t).start(t);
export const widgetLimits = (t: WidgetTask): string | null => specOf(t).limits(t);
export const showWidget = (t: WidgetTask): string => specOf(t).show(t);
