/**
 * The display options from the profile settings, applied to the page:
 *  - an easy-to-read font (`body.readable-font`),
 *  - a high-contrast theme (`body.hc`), on by hand or when the system asks
 *    for more contrast (`prefers-contrast: more`),
 *  - low-power graphics: fewer particles and no glow (bloom) in the galaxy
 *    and bosses, a lower pixel ratio and frame rate, fewer confetti pieces.
 *    "Automatic" picks it for slower devices (see power.ts).
 * The existing `prefers-reduced-motion` handling (CSS and effects) is unchanged.
 */
import { bus, save } from './state';
import { setCanvasContrast } from '../widgets/kit';
import { useLowPower, weakReason, type DeviceHints } from './power';

/** Remembered per device: an earlier visit measured slow frames here. */
const DEVICE_KEY = 'axiom-atlas-device-v1';

let hints: DeviceHints = {};
/** Why the automatic choice is low power on this device (null: full graphics). */
let autoWhy: string | null = null;
let applied: { low: boolean; hc: boolean; font: boolean } | null = null;
const listeners = new Set<(low: boolean) => void>();
const changed = new Set<() => void>();
const contrastQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-contrast: more)') : null;

function readDevice(): { slow?: boolean } {
  try {
    return JSON.parse(localStorage.getItem(DEVICE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

/** What the browser says about this device; `gl` is the galaxy's context (its renderer name). */
export function deviceHints(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): DeviceHints {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  let renderer: string | undefined;
  try {
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    }
  } catch {
    /* the browser hides it */
  }
  return {
    cores: nav.hardwareConcurrency || undefined,
    memory: nav.deviceMemory,
    saveData: !!nav.connection?.saveData,
    renderer,
    slowBefore: !!readDevice().slow,
  };
}

/** Start: read the device and apply the settings now and whenever they change. */
export function initDisplay(gl?: WebGLRenderingContext | WebGL2RenderingContext | null) {
  hints = deviceHints(gl);
  autoWhy = weakReason(hints);
  applyDisplay();
  bus.on('change', applyDisplay);
  bus.on('explorers', applyDisplay);
  contrastQuery?.addEventListener?.('change', applyDisplay);
}

/** The galaxy could not keep up: automatic graphics switch to low power, now and on later visits. */
export function noteSlowDevice() {
  if (autoWhy) return;
  autoWhy = 'the galaxy ran slowly here';
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify({ slow: true, at: Date.now() }));
  } catch {
    /* storage blocked */
  }
  applyDisplay();
}

/** Low-power graphics are on (by hand, or automatically on a slower device). */
export function lowPower(): boolean {
  return useLowPower(save().settings.graphics, !!autoWhy);
}

/** What "Automatic" means here: low power or not, and why. */
export function autoGraphics(): { low: boolean; why: string | null } {
  return { low: !!autoWhy, why: autoWhy };
}

/** The system asks for more contrast. */
export function systemContrast(): boolean {
  return !!contrastQuery?.matches;
}

/** The high-contrast theme is on (by hand, or following the system). */
export function highContrast(): boolean {
  const c = save().settings.contrast;
  return c === 'on' || (c !== 'off' && systemContrast());
}

/** Call `fn` when low power turns on or off. Returns the function that stops listening. */
export function onLowPower(fn: (low: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Call `fn` whenever what is shown changes (the font, contrast or graphics). Returns the function that stops listening. */
export function onDisplay(fn: () => void): () => void {
  changed.add(fn);
  return () => changed.delete(fn);
}

/** Put the current settings on the page (cheap when nothing changed). */
export function applyDisplay() {
  const next = { low: lowPower(), hc: highContrast(), font: !!save().settings.readable };
  if (applied && applied.low === next.low && applied.hc === next.hc && applied.font === next.font) return;
  const lowChanged = !applied || applied.low !== next.low;
  applied = next;
  const b = document.body.classList;
  b.toggle('readable-font', next.font);
  b.toggle('hc', next.hc);
  b.toggle('low-power', next.low);
  setCanvasContrast(next.hc);
  if (lowChanged) listeners.forEach((f) => f(next.low));
  changed.forEach((f) => f());
}
