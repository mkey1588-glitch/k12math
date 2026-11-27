/** Procedural 3D realm bosses: living polyhedra with eyes, shards, hits and a shattering finale. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { BossShape } from '../data/meta';
import { lowPower } from '../core/display';

function geoFor(shape: BossShape): THREE.BufferGeometry {
  switch (shape) {
    case 'icosa':
      return new THREE.IcosahedronGeometry(1.5, 0);
    case 'octa':
      return new THREE.OctahedronGeometry(1.6, 0);
    case 'dodeca':
      return new THREE.DodecahedronGeometry(1.5, 0);
    case 'tetra':
      return new THREE.TetrahedronGeometry(1.8, 0);
    case 'torus':
      return new THREE.TorusGeometry(1.2, 0.5, 24, 64);
    case 'knot':
      return new THREE.TorusKnotGeometry(1.0, 0.34, 160, 20);
    case 'cube':
      return new THREE.BoxGeometry(2.2, 2.2, 2.2, 3, 3, 3);
    default:
      return new THREE.IcosahedronGeometry(1.5, 4);
  }
}

export class BossScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  composer: EffectComposer;
  body: THREE.Mesh;
  wire: THREE.LineSegments;
  group = new THREE.Group();
  eyes: THREE.Group[] = [];
  shards: THREE.Mesh[] = [];
  mat: THREE.MeshStandardMaterial;
  color: THREE.Color;
  private hitT = 0;
  private attackT = 0;
  private dead = false;
  private deadT = 0;
  private base: Float32Array | null = null;
  private raf = 0;
  private clock = new THREE.Clock();
  private ro: ResizeObserver;
  private mouse = new THREE.Vector2();
  private burst: THREE.Points;
  private burstVel: THREE.Vector3[] = [];
  private burstLife = 0;

  constructor(
    private host: HTMLElement,
    shape: BossShape,
    color: string,
  ) {
    this.color = new THREE.Color(color);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    const low = lowPower();
    this.renderer.setPixelRatio(low ? 1 : Math.min(2, devicePixelRatio || 1));
    this.renderer.setClearColor(0x060a20, 1);
    host.appendChild(this.renderer.domElement);
    this.camera.position.set(0, 0.4, 7.5);
    this.scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x10081c, 1.2));
    const key = new THREE.PointLight(0xffffff, 34, 30);
    key.position.set(3, 4, 5);
    this.scene.add(key);
    const under = new THREE.PointLight(this.color, 22, 20);
    under.position.set(-3, -3, 2);
    this.scene.add(under);

    this.mat = new THREE.MeshStandardMaterial({ color: this.color.clone().multiplyScalar(0.75), emissive: this.color, emissiveIntensity: 0.16, flatShading: true, roughness: 0.38, metalness: 0.25 });
    const geo = geoFor(shape);
    this.body = new THREE.Mesh(geo, this.mat);
    this.base = (geo.getAttribute('position').array as Float32Array).slice();
    this.wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color: this.color.clone().lerp(new THREE.Color('#ffffff'), 0.5), transparent: true, opacity: 0.8 }));
    this.group.add(this.body, this.wire);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.MeshBasicMaterial({ color: this.color.clone().lerp(new THREE.Color('#ffffff'), 0.3) }));
    this.group.add(core);
    for (const x of [-0.55, 0.55]) {
      const eye = new THREE.Group();
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 }));
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0x05050f }));
      pupil.position.z = 0.24;
      pupil.name = 'pupil';
      eye.add(white, pupil);
      eye.position.set(x, 0.35, 1.45);
      this.group.add(eye);
      this.eyes.push(eye);
    }
    this.scene.add(this.group);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.18 + Math.random() * 0.18), new THREE.MeshStandardMaterial({ color: this.color, emissive: this.color, emissiveIntensity: 0.5, flatShading: true }));
      (s as any).orbit = { r: 2.4 + Math.random() * 0.9, sp: 0.4 + Math.random() * 0.7, ph: Math.random() * 6, tilt: (Math.random() - 0.5) * 1.2 };
      this.scene.add(s);
      this.shards.push(s);
    }
    // stars
    const nStars = low ? 300 : 900;
    const sp = new Float32Array(nStars * 3);
    for (let i = 0; i < nStars; i++) sp.set([(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 30, -10 - Math.random() * 30], i * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.08, color: 0xc7d2fe, transparent: true, opacity: 0.8 })));
    // hit burst particles
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 3), 3));
    this.burst = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.12, color: 0xfff2b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    for (let i = 0; i < 160; i++) this.burstVel.push(new THREE.Vector3());
    this.scene.add(this.burst);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Low-power graphics: no glow.
    if (!low) this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.45, 0.55));
    this.composer.addPass(new OutputPass());
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    });
    const loop = () => {
      this.frame();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private resize() {
    const r = this.host.getBoundingClientRect();
    if (!r.width) return;
    this.renderer.setSize(r.width, r.height, false);
    this.composer.setSize(r.width, r.height);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
  }

  hit() {
    this.hitT = 1;
    const pos = this.burst.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 1.2);
      this.burstVel[i].set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, Math.random() * 4);
    }
    pos.needsUpdate = true;
    this.burstLife = 1;
  }
  attack() {
    this.attackT = 1;
  }
  die() {
    this.dead = true;
    this.deadT = 0;
    this.shards.forEach((s) => ((s as any).vel = new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8)));
  }

  private frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    const g = this.group;
    // breathing wobble of vertices
    const pos = this.body.geometry.getAttribute('position') as THREE.BufferAttribute;
    if (this.base && pos.count < 4000) {
      for (let i = 0; i < pos.count; i++) {
        const x = this.base[i * 3];
        const y = this.base[i * 3 + 1];
        const z = this.base[i * 3 + 2];
        const k = 1 + Math.sin(t * 2.2 + x * 2.1 + y * 1.7 + z * 1.3) * 0.05 * (1 + this.hitT * 2);
        pos.setXYZ(i, x * k, y * k, z * k);
      }
      pos.needsUpdate = true;
    }
    g.rotation.y = Math.sin(t * 0.5) * 0.5 + this.mouse.x * 0.25;
    g.rotation.x = Math.sin(t * 0.37) * 0.15 - this.mouse.y * 0.15;
    g.position.y = Math.sin(t * 1.3) * 0.15;
    for (const e of this.eyes) {
      const pupil = e.getObjectByName('pupil')!;
      pupil.position.x = this.mouse.x * 0.1;
      pupil.position.y = this.mouse.y * 0.1;
      e.scale.y = Math.abs(Math.sin(t * 0.9)) < 0.04 ? 0.15 : 1;
    }
    if (this.hitT > 0) {
      this.hitT = Math.max(0, this.hitT - dt * 2.2);
      this.mat.emissive.copy(this.color).lerp(new THREE.Color('#ffffff'), this.hitT);
      this.mat.emissiveIntensity = 0.16 + this.hitT * 1.6;
      g.position.x = Math.sin(t * 60) * this.hitT * 0.25;
      const sq = 1 - this.hitT * 0.15;
      g.scale.set(1 / sq, sq, 1 / sq);
    } else if (!this.dead) g.scale.setScalar(1);
    if (this.attackT > 0) {
      this.attackT = Math.max(0, this.attackT - dt * 1.6);
      const k = Math.sin((1 - this.attackT) * Math.PI);
      g.position.z = k * 2.4;
      this.mat.emissive.copy(this.color).lerp(new THREE.Color('#ff2244'), k);
      this.camera.position.x = Math.sin(t * 70) * k * 0.12;
    } else {
      g.position.z = 0;
      this.camera.position.x = 0;
    }
    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt * 1.4);
      const bp = this.burst.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        bp.setXYZ(i, bp.getX(i) + this.burstVel[i].x * dt, bp.getY(i) + this.burstVel[i].y * dt, bp.getZ(i) + this.burstVel[i].z * dt);
      }
      bp.needsUpdate = true;
      (this.burst.material as THREE.PointsMaterial).opacity = this.burstLife;
    }
    this.shards.forEach((s) => {
      const o = (s as any).orbit;
      if (this.dead && (s as any).vel) {
        s.position.addScaledVector((s as any).vel, dt);
      } else {
        const a = t * o.sp + o.ph;
        s.position.set(Math.cos(a) * o.r, Math.sin(a * 1.3) * 0.6 + o.tilt, Math.sin(a) * o.r * 0.6);
      }
      s.rotation.x += dt * 2;
      s.rotation.y += dt * 1.4;
    });
    if (this.dead) {
      this.deadT += dt;
      const k = Math.min(1, this.deadT / 1.4);
      g.scale.setScalar(Math.max(0.001, 1 + k * 0.6 - k * k * 1.6));
      this.mat.emissive.set('#ffffff');
      this.mat.emissiveIntensity = 2 + k * 4;
      g.rotation.y += dt * 8 * k;
    }
    this.composer.render(dt);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | undefined;
      mat?.dispose?.();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
