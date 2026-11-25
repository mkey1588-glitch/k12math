/** Holds the persistent 3D galaxy that lives behind every screen. */
import type { Galaxy } from './scenes/galaxy';

export const world: { galaxy: Galaxy | null } = { galaxy: null };
