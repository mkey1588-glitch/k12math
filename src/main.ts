import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';
// The easy-to-read font (a profile setting): bundled, and only downloaded once the setting uses it.
import '@fontsource-variable/atkinson-hyperlegible-next';
import 'katex/dist/katex.min.css';
import './styles/main.css';

import { $ } from './core/dom';
import { load, save, bus, learnerStage, connectCloud, flushSaves, onStorageEvent, refreshFromCloud, bookSnapshot, storageStatus, syncNow, explorers, useExplorer } from './core/state';
import { sfx } from './core/audio';
import { initFx, confetti } from './core/fx';
import { toast } from './ui/overlay';
import { initAnnouncer } from './ui/a11y';
import { initDisplay, noteSlowDevice, onLowPower, lowPower } from './core/display';
import { onGalaxyMode, go } from './app';
import { Galaxy } from './scenes/galaxy';
import { world } from './world';
import { badgeInfo } from './game/progression';
import { validateGraph, ALL, get } from './graph/graph';
import { orbitPlan } from './game/mastery';

import './screens/title';
import './screens/onboarding';
import './screens/atlas';
import './screens/lesson';
import './screens/challenge';
import './screens/results';
import './screens/profile';
import './screens/map2d';
import './screens/boss';
import './screens/placement';
import './screens/review';

// This device's explorers load at once; the Claude account's copy (as an artifact) is merged in when it answers.
load();
initAnnouncer();
initFx(document.body);
document.body.dataset.stage = String(learnerStage());
bus.on('change', () => (document.body.dataset.stage = String(learnerStage())));

world.galaxy = new Galaxy($('#galaxy-host'), $('#labels'));
onGalaxyMode((m) => world.galaxy?.setMode(m));
// Readable font, high contrast and low-power graphics (profile settings; low power is automatic on slower devices).
initDisplay(world.galaxy.renderer.getContext());
world.galaxy.setLowPower(lowPower());
onLowPower((low) => world.galaxy?.setLowPower(low));
world.galaxy.onSlow = noteSlowDevice;
// Another explorer, or progress merged in from another copy: redraw the galaxy, retune the music.
bus.on('explorers', () => {
  world.galaxy?.refreshStatus();
  sfx.refreshMusic();
});

// Store everything when the page is hidden or closed; when it comes back after a while,
// bring in progress made meanwhile on other devices. Another tab's saves are merged in too.
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now();
    flushSaves();
  } else if (hiddenAt && Date.now() - hiddenAt > 60_000) void refreshFromCloud();
});
addEventListener('pagehide', flushSaves);
addEventListener('storage', onStorageEvent);

bus.on('levelup', (lvl) => {
  sfx.levelup();
  toast('🎉', `Level ${lvl}!`, 'Your explorer grows stronger.');
  confetti(innerWidth - 200, 80, 80);
});
bus.on('badge', (id) => {
  const b = badgeInfo(id);
  if (b) {
    toast(b.icon, `Badge: ${b.name}`, b.desc, 4500);
    sfx.unlock();
  }
});

// Audio must start from a user gesture.
addEventListener('pointerdown', () => sfx.wake(), { once: true });
addEventListener('keydown', () => sfx.wake(), { once: true });

if (import.meta.env.DEV) {
  const errs = validateGraph();
  if (errs.length) console.warn(`[curriculum] ${errs.length} issues`, errs);
  console.info(`[curriculum] ${ALL.length} concepts loaded`);
  import('./widgets').then(({ mountWidget }) => ((window as any).__axiom = { save, go, ALL, mountWidget, book: bookSnapshot, storage: storageStatus, syncNow }));
  import('./dev/playtest');
}

/**
 * Entry points for links and tests. `?lesson=<concept id>` opens that lesson
 * as whoever played last (someone new sets up an explorer first, and gets it
 * as their featured first lesson); `?review` opens the Review Orbit when
 * reviews are due. Anything else starts at the title screen.
 */
function start() {
  const q = new URLSearchParams(location.search);
  const lesson = q.get('lesson');
  const last = explorers()[0];
  if (lesson && get(lesson)) {
    if (last && useExplorer(last.id)) go('lesson', lesson);
    else go('onboarding', { lesson });
    return;
  }
  if (q.has('review') && last && useExplorer(last.id)) return go(orbitPlan().length ? 'review' : 'atlas');
  go('title');
}
start();
void connectCloud();
