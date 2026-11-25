/**
 * Browser stubs for unit tests. `src/core/state.ts` saves through
 * `window.setTimeout` and `localStorage`; everything else under test is pure.
 */
class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
}

const g = globalThis as any;
Object.defineProperty(g, 'localStorage', { value: new MemoryStorage(), configurable: true, writable: true });
if (typeof g.window === 'undefined') g.window = g;
