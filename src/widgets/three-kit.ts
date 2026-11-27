/** Shared Three.js stage for 3D model widgets. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { lowPower } from '../core/display';

export interface Stage3D {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  onFrame(cb: (t: number, dt: number) => void): void;
  dispose(): void;
  project(v: THREE.Vector3): { x: number; y: number; vis: boolean };
  el: HTMLElement;
}

export function stage3d(host: HTMLElement, o: { cam?: [number, number, number]; target?: [number, number, number]; fov?: number; autoRotate?: boolean } = {}): Stage3D {
  const low = lowPower();
  const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true });
  renderer.setPixelRatio(low ? 1 : Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  // Low-power graphics: no shadows.
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.insertBefore(renderer.domElement, host.firstChild);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 42, 1, 0.05, 500);
  camera.position.set(...(o.cam ?? [6, 5, 8]));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(...(o.target ?? [0, 0, 0]));
  controls.autoRotate = o.autoRotate ?? false;
  controls.autoRotateSpeed = 1.2;
  controls.minDistance = 2;
  controls.maxDistance = 60;

  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1030, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(6, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -12;
  key.shadow.camera.right = key.shadow.camera.top = 12;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x88aaff, 1.2);
  rim.position.set(-6, 4, -6);
  scene.add(rim);

  keyOrbit(renderer.domElement, camera, controls);

  const cbs: ((t: number, dt: number) => void)[] = [];
  const clock = new THREE.Clock();
  let raf = 0;
  let alive = true;
  const resize = () => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  const loop = () => {
    if (!alive) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    for (const cb of cbs) cb(t, dt);
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    scene,
    camera,
    renderer,
    controls,
    el: renderer.domElement,
    onFrame: (cb) => cbs.push(cb),
    project(v) {
      const p = v.clone().project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: (p.x * 0.5 + 0.5) * r.width, y: (-p.y * 0.5 + 0.5) * r.height, vis: p.z < 1 };
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/**
 * Turn and zoom a 3D model by keyboard, like dragging and scrolling it:
 * arrow keys orbit (Shift: bigger steps), + and − (or Page Up and Page Down)
 * zoom. Off while the orbit controls are off (answer mode).
 */
export function keyOrbit(el: HTMLElement, camera: THREE.PerspectiveCamera, controls: OrbitControls, label = '3D model: arrow keys turn it, plus and minus zoom in and out') {
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'application');
  el.setAttribute('aria-roledescription', '3D model');
  el.setAttribute('aria-label', label);
  const sph = new THREE.Spherical();
  const off = new THREE.Vector3();
  el.addEventListener('keydown', (e) => {
    if (!controls.enabled) return;
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    const step = ((e.shiftKey ? 30 : 10) * Math.PI) / 180;
    switch (e.key) {
      case 'ArrowLeft':
        sph.theta -= step;
        break;
      case 'ArrowRight':
        sph.theta += step;
        break;
      case 'ArrowUp':
        sph.phi -= step;
        break;
      case 'ArrowDown':
        sph.phi += step;
        break;
      case '+':
      case '=':
      case 'PageUp':
        sph.radius /= e.shiftKey ? 1.4 : 1.15;
        break;
      case '-':
      case '_':
      case 'PageDown':
        sph.radius *= e.shiftKey ? 1.4 : 1.15;
        break;
      default:
        return;
    }
    e.preventDefault();
    sph.phi = Math.max(Math.max(0.05, controls.minPolarAngle), Math.min(Math.min(Math.PI - 0.05, controls.maxPolarAngle), sph.phi));
    sph.radius = Math.max(controls.minDistance, Math.min(controls.maxDistance, sph.radius));
    controls.autoRotate = false;
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    controls.update();
  });
}

/** Billboard text sprite. */
export function textSprite(text: string, o: { color?: string; size?: number; bg?: string } = {}): THREE.Sprite {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const fs = 64;
  g.font = `700 ${fs}px "Fredoka Variable", sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w;
  c.height = fs + 32;
  g.font = `700 ${fs}px "Fredoka Variable", sans-serif`;
  if (o.bg) {
    g.fillStyle = o.bg;
    g.beginPath();
    g.roundRect(0, 0, w, c.height, 22);
    g.fill();
  }
  g.fillStyle = o.color ?? '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const s = o.size ?? 0.5;
  sp.scale.set((s * w) / c.height, s, 1);
  sp.renderOrder = 10;
  return sp;
}

/** Ground grid + soft shadow catcher. */
export function floor(scene: THREE.Scene, size = 20, y = 0) {
  const grid = new THREE.GridHelper(size, size, 0x3a4690, 0x222a5c);
  grid.position.y = y;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.55;
  scene.add(grid);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity: 0.35 }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = y + 0.001;
  sh.receiveShadow = true;
  scene.add(sh);
  return grid;
}

export function glassMat(color: string, opacity = 0.35): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color), transparent: true, opacity, roughness: 0.15, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
}
export function solidMat(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.42, metalness: 0.08 });
}

/**
 * Answer mode for 3D widgets (see `AnswerCtx` in kit.ts): the camera stays
 * put (no orbiting, so a finger dragging over the model scrolls the page
 * instead of spinning it), nothing auto-rotates, and the canvas carries a
 * text description of the model that the widget keeps up to date. Every
 * change must also be possible with real buttons, which keyboards reach.
 */
export function answerStage(st: Stage3D, label: string) {
  st.controls.enabled = false;
  st.controls.autoRotate = false;
  st.el.style.touchAction = 'pan-y';
  // A fixed picture: no keyboard orbiting, the widget's buttons do the work.
  st.el.removeAttribute('tabindex');
  st.el.removeAttribute('aria-roledescription');
  st.el.setAttribute('role', 'img');
  st.el.setAttribute('aria-label', label);
  return {
    label: (text: string) => st.el.setAttribute('aria-label', text),
  };
}

/** The first of `objects` under a pointer position (client coordinates), with its hit point. */
export function pickAt(st: Stage3D, objects: THREE.Object3D[], clientX: number, clientY: number): THREE.Intersection | null {
  const r = st.el.getBoundingClientRect();
  const m = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(m, st.camera);
  return ray.intersectObjects(objects, true)[0] ?? null;
}
