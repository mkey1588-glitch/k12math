/**
 * Low-power graphics: when to use them. Pure (no DOM), so it can be tested.
 *
 * The automatic choice uses what the browser says about the device (data
 * saver, a software renderer, little memory, few cores) and then watches
 * real frame times in the galaxy: a device that cannot keep up gets low
 * power too. A learner can always choose by hand in the profile.
 */

export type GraphicsSetting = 'auto' | 'full' | 'low';

/** What the browser tells about the device (anything it does not say is left out). */
export interface DeviceHints {
  /** `navigator.hardwareConcurrency` */
  cores?: number;
  /** `navigator.deviceMemory`, in GB (Chromium only; rounded down to 0.25, 0.5, 1, 2, 4 or 8). */
  memory?: number;
  /** `navigator.connection.saveData`: the data saver is on. */
  saveData?: boolean;
  /** The WebGL renderer's name (unmasked where the browser allows). */
  renderer?: string;
  /** An earlier visit measured slow frames on this device. */
  slowBefore?: boolean;
}

/** Renderers that draw in software: everything 3D is slow there. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen|apple software/i;

/** Why this device should get low-power graphics, or null when it need not. */
export function weakReason(h: DeviceHints): string | null {
  if (h.saveData) return 'the data saver is on';
  if (h.renderer && SOFTWARE.test(h.renderer)) return 'its graphics are drawn in software';
  if (h.slowBefore) return 'the galaxy ran slowly here before';
  if (h.memory !== undefined && h.memory > 0 && h.memory <= 2) return 'it has little memory';
  if (h.cores !== undefined && h.cores > 0 && h.cores <= 2) return 'it has few processor cores';
  return null;
}

/** Low power or not, from the setting and the automatic verdict. */
export function useLowPower(setting: GraphicsSetting | undefined, autoLow: boolean): boolean {
  if (setting === 'low') return true;
  if (setting === 'full') return false;
  return autoLow;
}

/**
 * Watches frame times and decides once whether the device keeps up. After
 * `warmup` frames (shaders compiling, the first fly-in), it looks at the
 * next `samples` frames: when their median is longer than `slowMs`, the
 * device is slow. Frames longer than a second (a hidden tab, a debugger
 * pause) are ignored.
 */
export class FrameProbe {
  private seen = 0;
  private times: number[] = [];
  verdict: 'wait' | 'ok' | 'slow' = 'wait';
  constructor(private o: { warmup: number; samples: number; slowMs: number } = { warmup: 30, samples: 90, slowMs: 45 }) {}
  /** One frame took `ms`. Returns the verdict so far. */
  add(ms: number): 'wait' | 'ok' | 'slow' {
    if (this.verdict !== 'wait' || !(ms > 0) || ms > 1000) return this.verdict;
    if (++this.seen <= this.o.warmup) return this.verdict;
    this.times.push(ms);
    if (this.times.length >= this.o.samples) {
      const sorted = this.times.slice().sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      this.verdict = median > this.o.slowMs ? 'slow' : 'ok';
    }
    return this.verdict;
  }
}

/** How much of each particle field low power keeps (the galaxy draws the first part of each). */
export const LOW_POWER_SHARE = 0.3;
