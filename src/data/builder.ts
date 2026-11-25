/** Authoring helpers for curriculum files. */
import type { Concept, Lens, LensKind, WidgetRef, WidgetType } from './types';

export const W = (type: WidgetType, params: Record<string, any> = {}, label?: string): WidgetRef => ({ type, params, label });

const lens =
  (kind: LensKind) =>
  (title: string, text: string, w?: number): Lens => ({ kind, title, text, w });

export const story = lens('story');
export const hands = lens('hands');
export const visual = lens('visual');
export const pattern = lens('pattern');
export const symbol = lens('symbol');
export const proof = lens('proof');
export const model = lens('model');

type Input = Omit<Concept, 'related' | 'std'> & { related?: string[]; std?: string[] };

export function def(c: Input): Concept {
  return { related: [], std: [], ...c };
}
