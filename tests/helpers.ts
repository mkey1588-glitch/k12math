/** Shared helpers for unit tests that need a learner and some progress. */
import { prog, resetAll, setProfile } from '../src/core/state';

/** Start every test from an empty save (no profile, nothing mastered). */
export function freshSave() {
  resetAll();
}

/** Create a learner profile at the given grade (0 = Kindergarten). */
export function learner(grade: number) {
  setProfile({ name: 'Tester', avatar: 0, grade });
}

/** Give concepts stars directly, as if their quests had been played. */
export function master(ids: string[], stars = 1) {
  for (const id of ids) prog(id).stars = stars;
}
