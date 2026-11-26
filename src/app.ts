/** Screen router with transitions, plus galaxy presentation modes. */
import { $ } from './core/dom';
import { hush } from './core/speech';

export type GalaxyMode = 'title' | 'hub' | 'dim' | 'hidden';
export type Cleanup = (() => void) | void;
export type ScreenFn = (root: HTMLElement, arg?: any) => Cleanup;

interface Route {
  fn: ScreenFn;
  galaxy: GalaxyMode;
  cls?: string;
}

const routes = new Map<string, Route>();
let current: { name: string; el: HTMLElement; cleanup: Cleanup } | null = null;
let galaxyHook: (m: GalaxyMode) => void = () => {};

export function onGalaxyMode(fn: (m: GalaxyMode) => void) {
  galaxyHook = fn;
}

export function route(name: string, galaxy: GalaxyMode, fn: ScreenFn, cls?: string) {
  routes.set(name, { fn, galaxy, cls });
}

export function currentScreen() {
  return current?.name;
}

export function go(name: string, arg?: any) {
  const r = routes.get(name);
  if (!r) throw new Error('no route ' + name);
  hush();
  // Navigating always dismisses dialogs and overlays left by the previous screen.
  $('#modal-root').replaceChildren();
  document.querySelectorAll('.search-back').forEach((el) => el.remove());
  const app = $('#app');
  // A screen still fading out from an earlier step goes now, so going back and forth quickly
  // never leaves two copies of a screen on the page.
  app.querySelectorAll(':scope > .screen.leaving').forEach((el) => el.remove());
  if (current) {
    const old = current;
    try {
      old.cleanup && old.cleanup();
    } catch (e) {
      console.error(e);
    }
    old.el.classList.add('leaving');
    // While it fades out, the old screen is out of reach for keyboards and screen readers.
    old.el.inert = true;
    old.el.setAttribute('aria-hidden', 'true');
    setTimeout(() => old.el.remove(), 300);
  }
  const el = document.createElement('section');
  el.className = `screen screen-${name} ${r.cls ?? ''}`;
  app.appendChild(el);
  document.body.classList.toggle('dim-galaxy', r.galaxy === 'dim');
  document.body.classList.toggle('hide-galaxy', r.galaxy === 'hidden');
  galaxyHook(r.galaxy);
  current = { name, el, cleanup: undefined };
  current.cleanup = r.fn(el, arg);
  window.scrollTo(0, 0);
}
