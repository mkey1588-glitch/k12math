/** Widget registry: lazily loads `./w/<type>.ts` modules (code-split per widget). */
import { h } from '../core/dom';
import type { WidgetRef } from '../data/types';
import type { Widget, WidgetCtx } from './kit';

const modules = import.meta.glob<{ default: Widget }>('./w/*.ts');

export const WIDGET_LABELS: Record<string, string> = {
  count: '🍎 Counting Playground',
  numberline: '📏 Number Line',
  baseten: '🧊 3D Base-Ten Blocks',
  array: '🔳 Array & Area Model',
  tiles: '🟪 Algebra Tiles',
  fraction: '🍕 Fraction Lab',
  decimal: '💯 Decimal Grid',
  clock: '🕒 Clock',
  money: '🪙 Coin Shop',
  ruler: '📐 Measuring Lab',
  shapes: '🔷 Shape Studio',
  angle: '📐 Angle Lab',
  area: '▦ Area & Perimeter',
  coord: '📍 Coordinate Plane',
  ratio: '🍋 Ratio Mixer',
  counters: '➕➖ Integer Chips',
  balance: '⚖️ Balance Scale',
  machine: '⚙️ Function Machine',
  graph: '📈 Grapher',
  pythag: '📐 Pythagoras Lab',
  transform: '🪞 Transformations',
  trig: '🌀 Unit Circle & Waves',
  prob: '🎲 Chance Simulator',
  stats: '📊 Data Lab',
  scatter: '✳️ Scatter & Fit',
  normal: '🔔 Bell Curve',
  sequence: '🔁 Pattern Builder',
  complex: '🌐 Complex Plane',
  vector: '➡️ Vector Lab',
  calculus: '∫ Calculus Lab',
  solids: '🧊 3D Solids',
  conics: '🍦 3D Conic Slicer',
  circle: '⭕ Circle Theorems',
  venn: '◎ Sort & Venn',
  construct: '✏️ Constructions',
  powers10: '🔭 Powers of Ten',
};

export function widgetLabel(ref: WidgetRef): string {
  return ref.label ?? WIDGET_LABELS[ref.type] ?? ref.type;
}

export async function mountWidget(host: HTMLElement, ref: WidgetRef, ctx: WidgetCtx): Promise<() => void> {
  const load = modules[`./w/${ref.type}.ts`];
  if (!load) {
    host.appendChild(h('div', { class: 'center', style: { position: 'absolute', inset: '0', color: 'var(--text-3)' } }, `Interactive “${ref.type}” is coming soon.`));
    return () => {};
  }
  try {
    const mod = await load();
    const cleanup = mod.default(host, ref.params ?? {}, ctx);
    return typeof cleanup === 'function' ? cleanup : () => {};
  } catch (e) {
    console.error('widget failed', ref, e);
    host.appendChild(h('div', { class: 'center', style: { position: 'absolute', inset: '0', color: 'var(--bad)' } }, 'This interactive hit a snag. Try another tab.'));
    return () => {};
  }
}
