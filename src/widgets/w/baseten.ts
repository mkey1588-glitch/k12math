/** 3D base-ten blocks: build numbers, click a block to break it into ten smaller ones, bundle ten into one. */
import * as THREE from 'three';
import { frame, ui, answer, SPECS, type Widget, type AnswerHandle } from '../kit';
import { stage3d, textSprite, floor, solidMat, answerStage, pickAt } from '../three-kit';
import { sfx } from '../../core/audio';
import { fmt } from '../../core/frac';
import { MAX_PER_PLACE, type States, type TaskOf } from '../answers';

const U = 0.26; // unit cube size
const COLORS = ['#fcd34d', '#34d399', '#60a5fa', '#a78bfa']; // ones, tens, hundreds, thousands
const NAMES = ['Ones', 'Tens', 'Hundreds', 'Thousands'];

function gridLines(nx: number, ny: number, nz: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const add = (a: number[], b: number[]) => pts.push(...a, ...b);
  for (let y = 0; y <= ny; y++) for (let z = 0; z <= nz; z++) if (y === 0 || y === ny || z === 0 || z === nz) add([0, y, z], [nx, y, z]);
  for (let x = 0; x <= nx; x++) for (let z = 0; z <= nz; z++) if (x === 0 || x === nx || z === 0 || z === nz) add([x, 0, z], [x, ny, z]);
  for (let x = 0; x <= nx; x++) for (let y = 0; y <= ny; y++) if (x === 0 || x === nx || y === 0 || y === ny) add([x, y, 0], [x, y, nz]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.map((v, i) => (v - [nx, ny, nz][i % 3] / 2) * U), 3));
  return g;
}

const DIMS: [number, number, number][] = [
  [1, 1, 1],
  [1, 10, 1],
  [10, 1, 10],
  [10, 10, 10],
];
const geoCache = new Map<number, { box: THREE.BoxGeometry; lines: THREE.BufferGeometry }>();
function block(place: number): THREE.Group {
  if (!geoCache.has(place)) {
    const [x, y, z] = DIMS[place];
    geoCache.set(place, { box: new THREE.BoxGeometry(x * U, y * U, z * U), lines: gridLines(x, y, z) });
  }
  const { box, lines } = geoCache.get(place)!;
  const g = new THREE.Group();
  const m = new THREE.Mesh(box, solidMat(COLORS[place]));
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x0b1030, transparent: true, opacity: 0.45 })));
  g.userData.place = place;
  return g;
}

/**
 * Without `ctx.answer`: the lesson's block builder. In answer mode `build`
 * ("Build 247 with blocks") the blocks start from zero, buttons add and take
 * away each kind of block (they are the keyboard way in), tapping a block
 * takes it away, the camera stays put, and the number built is not shown.
 */
const widget: Widget = (host, p, ctx) => {
  const A = ctx.answer;
  const task = A?.task as TaskOf<'blocks'> | undefined;
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const maxV: number = task?.max ?? p.max ?? 999;
  const places = maxV >= 1000 ? 4 : maxV >= 100 ? 3 : 2;
  const st = stage3d(canvasWrap, { cam: A ? [0.4, 4.9, 7.4] : [0.6, 4.4, 7.6], target: [0, 1.0, 0] });
  const view = A ? answerStage(st, 'Base-ten blocks: none yet') : null;
  if (A) host.classList.add('aw-blocks', ...(A.big ? ['aw-big'] : []));
  floor(st.scene, 16, 0);
  const counts = [0, 0, 0, 0];
  let v = A ? 0 : Math.min(p.value ?? 47, maxV);
  for (let i = 0; i < places; i++) {
    counts[i] = v % 10;
    v = Math.floor(v / 10);
  }
  const blocks: THREE.Group[][] = [[], [], [], []];
  const zoneX = (place: number) => {
    const order = Array.from({ length: places }, (_, i) => places - 1 - i);
    const widths = [1.9, 2.0, 3.1, 3.0];
    let x = 0;
    const xs: number[] = [];
    for (const pl of order) {
      xs[pl] = x + widths[pl] / 2;
      x += widths[pl] + 0.5;
    }
    return xs[place] - x / 2;
  };
  const slot = (place: number, i: number): THREE.Vector3 => {
    const zx = zoneX(place);
    if (place === 0) return new THREE.Vector3(zx + ((i % 5) - 2) * U * 1.35, U / 2 + Math.floor(i / 10) * U * 1.2, ((Math.floor(i / 5) % 2) - 0.5) * U * 1.6 + 0.6);
    if (place === 1) return new THREE.Vector3(zx + ((i % 5) - 2) * U * 1.5, 5 * U, (Math.floor(i / 5) - 1.5) * U * 1.6);
    if (place === 2) return new THREE.Vector3(zx, U / 2 + i * U * 1.7, 0);
    return new THREE.Vector3(zx + (i % 2) * 0.2, 5 * U + Math.floor(i / 2) * U * 10.4, (i % 2) * -0.3);
  };
  const labels: THREE.Sprite[] = [];
  const makeLabels = () => {
    labels.forEach((l) => st.scene.remove(l));
    labels.length = 0;
    for (let pl = 0; pl < places; pl++) {
      const s = textSprite(`${NAMES[pl]}: ${counts[pl]}`, { color: COLORS[pl], size: 0.42 });
      s.position.set(zoneX(pl), 0.05, 1.75);
      st.scene.add(s);
      labels.push(s);
    }
  };
  const addBlock = (place: number, from?: THREE.Vector3) => {
    const b = block(place);
    const i = blocks[place].length;
    const target = slot(place, i);
    b.position.copy(from ?? target.clone().add(new THREE.Vector3(0, 4, 0)));
    b.userData.target = target;
    b.scale.setScalar(from ? 0.2 : 1);
    st.scene.add(b);
    blocks[place].push(b);
  };
  const removeBlock = (place: number) => {
    const b = blocks[place].pop();
    if (!b) return;
    b.userData.dying = 1;
    st.scene.add(b);
  };
  const dying: THREE.Group[] = [];
  const kill = (b: THREE.Group) => {
    b.userData.dying = 1;
    dying.push(b);
  };
  for (let pl = 0; pl < places; pl++) for (let i = 0; i < counts[pl]; i++) addBlock(pl);

  const value = () => counts.reduce((s, c, i) => s + c * 10 ** i, 0);
  if (A && task) return buildMode();
  const readout = ui.readout(controls);
  const note = ui.note(overlay);

  function buildMode(): AnswerHandle<States['blocks']> {
    const t = task!;
    const spec = SPECS.blocks;
    const live = answer.live(controls);
    const state = () => ({ c: counts.slice(0, places) });
    const sync = () => {
      makeLabels();
      const text = spec.say(t, state());
      live.set(text);
      view!.label(`Base-ten blocks: ${text}`);
    };
    const changed = () => {
      sync();
      A!.change(state());
    };
    const remove = (pl: number, b?: THREE.Group) => {
      if (!counts[pl]) return false;
      const i = b ? blocks[pl].indexOf(b) : blocks[pl].length - 1;
      const [gone] = blocks[pl].splice(i, 1);
      if (gone) kill(gone);
      blocks[pl].forEach((x, k) => (x.userData.target = slot(pl, k)));
      counts[pl]--;
      return true;
    };
    const setCounts = (c: number[]) => {
      for (let pl = 0; pl < places; pl++) {
        const want = Math.max(0, Math.min(MAX_PER_PLACE, c[pl] ?? 0));
        while (counts[pl] > want) remove(pl);
        while (counts[pl] < want) {
          counts[pl]++;
          addBlock(pl);
        }
      }
      changed();
    };
    const h = answer.handle<States['blocks']>({ get: state, set: (s2) => setCounts(s2.c), destroy: () => st.dispose(), onLock: () => host.classList.add('locked') });
    const btns: { label: string; aria: string; on: () => void; cls?: string }[] = [];
    for (let pl = places - 1; pl >= 0; pl--) {
      const name = NAMES[pl].slice(0, -1).toLowerCase();
      btns.push(
        {
          label: `+${fmt(10 ** pl)}`,
          aria: `Add a ${name}`,
          cls: `bt-${pl}`,
          on: () => {
            if (h.locked()) return;
            if (counts[pl] >= MAX_PER_PLACE) return sfx.wrong();
            counts[pl]++;
            addBlock(pl);
            sfx.pop();
            changed();
          },
        },
        {
          label: `−${fmt(10 ** pl)}`,
          aria: `Take away a ${name}`,
          cls: `bt-${pl}`,
          on: () => {
            if (h.locked()) return;
            if (!remove(pl)) return sfx.wrong();
            sfx.tick();
            changed();
          },
        },
      );
    }
    answer.buttons(controls, btns);
    answer.help(controls, spec.help(t, A!.big));
    st.el.addEventListener('click', (e) => {
      if (h.locked()) return;
      const hit = pickAt(st, blocks.flat(), e.clientX, e.clientY);
      let o: THREE.Object3D | null = hit?.object ?? null;
      while (o && o.userData.place === undefined) o = o.parent;
      if (!o || !remove(o.userData.place as number, o as THREE.Group)) return;
      sfx.tick();
      changed();
    });
    animate();
    sync();
    return h.handle;
  }

  const sync = () => {
    const parts = counts
      .slice(0, places)
      .map((c, i) => c * 10 ** i)
      .reverse()
      .filter((x) => x > 0);
    readout.set(`**${fmt(value())}** ${parts.length > 1 ? '= ' + parts.map((x) => fmt(x)).join(' + ') : ''}`);
    const over = counts.findIndex((c, i) => i < places - 1 && c >= 10);
    note.set(over >= 0 ? `${counts[over]} ${NAMES[over].toLowerCase()}: bundle ten of them into one ${NAMES[over + 1].slice(0, -1).toLowerCase()}!` : 'Click a block to **break** it into ten smaller blocks.');
    makeLabels();
  };
  for (let pl = places - 1; pl >= 0; pl--) {
    ui.button(controls, `+${fmt(10 ** pl)}`, () => {
      if (counts[pl] >= 19 || value() + 10 ** pl > maxV * 2) return sfx.wrong();
      counts[pl]++;
      addBlock(pl);
      sfx.pop();
      sync();
    });
  }
  ui.button(controls, '−1', () => {
    if (!counts[0]) return sfx.wrong();
    counts[0]--;
    const b = blocks[0].pop();
    if (b) kill(b);
    sfx.tick();
    sync();
  });
  ui.button(
    controls,
    '📦 Bundle ten',
    () => {
      const pl = counts.findIndex((c, i) => i < places - 1 && c >= 10);
      if (pl < 0) return sfx.wrong();
      const center = slot(pl + 1, blocks[pl + 1].length);
      for (let k = 0; k < 10; k++) {
        const b = blocks[pl].pop()!;
        b.userData.target = center.clone();
        kill(b);
      }
      counts[pl] -= 10;
      counts[pl + 1]++;
      setTimeout(() => {
        addBlock(pl + 1, center.clone());
        sfx.unlock();
        sync();
      }, 450);
      sfx.whoosh();
      sync();
    },
    'primary',
  );

  // click to break a block into ten of the next smaller place
  const ray = new THREE.Raycaster();
  st.el.addEventListener('click', (e) => {
    const r = st.el.getBoundingClientRect();
    const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m, st.camera);
    const hits = ray.intersectObjects(blocks.flat(), true);
    if (!hits.length) return;
    let o: THREE.Object3D | null = hits[0].object;
    while (o && o.userData.place === undefined) o = o.parent;
    const pl = o?.userData.place as number;
    if (!pl || counts[pl - 1] > 9) return sfx.wrong();
    const idx = blocks[pl].indexOf(o as THREE.Group);
    blocks[pl].splice(idx, 1);
    kill(o as THREE.Group);
    counts[pl]--;
    counts[pl - 1] += 10;
    blocks[pl].forEach((b, i) => (b.userData.target = slot(pl, i)));
    for (let k = 0; k < 10; k++) addBlock(pl - 1, (o as THREE.Group).position.clone());
    sfx.whoosh();
    sync();
  });

  function animate() {
    st.onFrame((t, dt) => {
      for (const list of blocks)
      for (const b of list) {
        b.position.lerp(b.userData.target, Math.min(1, dt * 7));
        b.scale.setScalar(Math.min(1, b.scale.x + dt * 3));
      }
    for (let i = dying.length - 1; i >= 0; i--) {
      const b = dying[i];
      if (b.userData.target) b.position.lerp(b.userData.target, Math.min(1, dt * 8));
      b.scale.multiplyScalar(1 - dt * 3.5);
      if (b.scale.x < 0.05) {
        st.scene.remove(b);
        dying.splice(i, 1);
      }
    }
    });
  }
  animate();
  sync();
  return () => st.dispose();
};

export default widget;
