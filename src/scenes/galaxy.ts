/**
 * The Atlas: every K-12 concept is a star in a spiral galaxy.
 *  - radius  = grade (Kindergarten at the core, calculus at the rim)
 *  - arm     = domain (nine strands of mathematics)
 *  - links   = prerequisite edges, with knowledge "pulses" flowing outward
 *  - threads = big ideas, drawn as glowing tubes through the spiral
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALL, byId, ancestors, descendants, status, dependents, type NodeStatus } from '../graph/graph';
import { starGlow } from '../game/mastery';
import { R_DUE } from '../game/memory';
import { DOMAINS, DOMAIN_ORDER, REALMS } from '../data/meta';
import { THREADS } from '../data/threads';
import type { GalaxyMode } from '../app';
import type { DomainId } from '../data/types';
import { FrameProbe, LOW_POWER_SHARE } from '../core/power';

const RING0 = 14;
const RING_STEP = 7;
const SECTOR = (Math.PI * 2) / DOMAIN_ORDER.length;
const TWIST = 0.17;
export const ringRadius = (g: number) => RING0 + g * RING_STEP;
const armAngle = (d: DomainId, g: number) => DOMAIN_ORDER.indexOf(d) * SECTOR + g * TWIST;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

interface NodeInfo {
  id: string;
  i: number;
  pos: THREE.Vector3;
  base: THREE.Color;
  cur: THREE.Color;
  target: THREE.Color;
  size: number;
  scale: number;
  targetScale: number;
  status: NodeStatus;
  /** Brightness of an earned star: 1 fresh, lower as it fades toward its review. */
  glow: number;
}

/** A ring broken into dashes: the mark of an assumed-known star (earned stars get a solid gold ring). */
function dashedRing(radius: number, tube: number, dashes = 10, fill = 0.55): THREE.BufferGeometry {
  const arc = ((Math.PI * 2) / dashes) * fill;
  const parts = Array.from({ length: dashes }, (_, i) => new THREE.TorusGeometry(radius, tube, 6, 6, arc).rotateZ((i / dashes) * Math.PI * 2));
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

const WHITE = new THREE.Color('#ffffff');
const LOCKED = new THREE.Color('#1c2350');

interface Edge {
  from: string;
  to: string;
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
}

const VERT_POINTS = /* glsl */ `
attribute float size; attribute vec3 color; attribute float alpha; attribute float phase;
uniform float uScale; uniform float uTime; uniform float uTwinkle;
varying vec3 vColor; varying float vAlpha;
void main(){
  vColor = color;
  vAlpha = alpha * (1.0 - uTwinkle + uTwinkle * (0.55 + 0.45 * sin(uTime * (0.6 + phase * 2.0) + phase * 40.0)));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(1.0, size * uScale / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG_POINTS = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p) * 2.0;
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 2.0);
  float core = smoothstep(0.35, 0.0, d);
  gl_FragColor = vec4(vColor * (a + core * 0.8) * vAlpha, 1.0);
}`;

function pointsMaterial(twinkle = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uTime: { value: 0 }, uTwinkle: { value: twinkle } },
    vertexShader: VERT_POINTS,
    fragmentShader: FRAG_POINTS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function nebulaTexture(color: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 14; i++) {
    const x = 128 + (Math.random() - 0.5) * 110;
    const y = 128 + (Math.random() - 0.5) * 110;
    const r = 30 + Math.random() * 80;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, color + '18');
    grd.addColorStop(1, color + '00');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class Galaxy {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  composer: EffectComposer;
  bloom: UnrealBloomPass;

  nodes = new Map<string, NodeInfo>();
  private list: NodeInfo[] = [];
  private edges: Edge[] = [];
  private cores!: THREE.InstancedMesh;
  private halos!: THREE.Points;
  private rings!: THREE.InstancedMesh;
  private dashRings!: THREE.InstancedMesh;
  private baseEdges!: THREE.LineSegments;
  private hiEdges: THREE.LineSegments | null = null;
  private pulses!: THREE.Points;
  private pulseData: { e: number; t: number; v: number; hi: boolean }[] = [];
  private threadTube: THREE.Mesh | null = null;
  private threadDots: THREE.Points | null = null;
  private stars!: THREE.Points;
  private dust!: THREE.Points;
  private core!: THREE.Group;
  /** Low-power graphics: a share of each particle field, no bloom, pixel ratio 1, about 30 frames a second. */
  private low = false;
  /** Watches frame times until it knows whether this device keeps up (automatic low power). */
  private probe: FrameProbe | null = new FrameProbe();
  private lastFrameAt = 0;
  private lastTick = 0;
  /** The galaxy cannot keep up on this device (set by main.ts). */
  onSlow: () => void = () => {};
  private hiEdgeIdx: number[] = [];

  mode: GalaxyMode = 'title';
  selected: string | null = null;
  hovered: string | null = null;
  private focusSet: Set<string> | null = null;
  private domainFilter: DomainId | null = null;
  private pathOrder: string[] = [];
  private threadId: string | null = null;

  onSelect: (id: string | null) => void = () => {};
  onOpen: (id: string) => void = () => {};
  private labelsEl: HTMLElement;
  private labelPool = new Map<string, HTMLElement>();
  private ringLabels: HTMLElement[] = [];
  private armLabels: HTMLElement[] = [];
  private fly: { t0: number; dur: number; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Vector3; q1: THREE.Vector3 } | null = null;
  private clock = new THREE.Clock();
  private running = false;
  private down: { x: number; y: number; t: number } | null = null;
  private pointer = { x: -1e4, y: -1e4 };
  private idle = 0;
  private screenPos: Float32Array;

  constructor(host: HTMLElement, labels: HTMLElement) {
    this.labelsEl = labels;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setClearColor(0x040713, 1);
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 3000);
    this.camera.position.set(0, 150, 175);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 330;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 0.9;
    this.controls.autoRotateSpeed = 0.35;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.85, 0.45, 0.16);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.screenPos = new Float32Array(ALL.length * 3);
    this.build();
    this.bindInput();
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  /* ------------------------------ build ------------------------------ */
  private build() {
    this.layout();
    this.buildBackground();
    this.buildCore();
    this.buildRings();
    this.buildEdges();
    this.buildNodes();
    this.buildPulses();
    this.buildLabels();
    this.refreshStatus();
  }

  private layout() {
    const cells = new Map<string, string[]>();
    for (const c of ALL) {
      const k = `${c.domain}|${c.grade}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(c.id);
    }
    let i = 0;
    for (const c of ALL) {
      const cell = cells.get(`${c.domain}|${c.grade}`)!;
      const k = cell.length;
      const j = cell.indexOf(c.id);
      const r = ringRadius(c.grade);
      const maxSpan = SECTOR * 0.8 * r;
      const span = Math.min(maxSpan, 3.6 * (k - 1));
      const t = k === 1 ? 0 : (j / (k - 1) - 0.5) * span;
      const ang = armAngle(c.domain, c.grade) + t / r;
      const zig = k > 1 ? (j % 2 ? 1.7 : -1.7) : 0;
      const rad = r + zig + (hash(c.id) - 0.5) * 0.8;
      const y = Math.sin(ang * 3 + c.grade * 0.9) * 1.8 + (hash(c.id + 'y') - 0.5) * 1.6;
      const pos = new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      const deps = dependents.get(c.id)?.length ?? 0;
      const base = new THREE.Color(DOMAINS[c.domain].color);
      const info: NodeInfo = {
        id: c.id,
        i: i++,
        pos,
        base,
        cur: base.clone(),
        target: base.clone(),
        size: 0.55 + 0.2 * Math.sqrt(deps),
        scale: 0.001,
        targetScale: 1,
        status: 'locked',
        glow: 1,
      };
      this.nodes.set(c.id, info);
      this.list.push(info);
    }
  }

  private buildBackground() {
    const n = 5000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const alpha = new Float32Array(n);
    const phase = new Float32Array(n);
    const tints = ['#ffffff', '#c7d2fe', '#a5f3fc', '#fbcfe8', '#fde68a'].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const r = 600 + Math.random() * 900;
      const s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(th), r * u * 0.7, r * s * Math.sin(th)], i * 3);
      const t = tints[Math.floor(Math.random() * tints.length)];
      col.set([t.r, t.g, t.b], i * 3);
      size[i] = Math.random() < 0.03 ? 7 + Math.random() * 6 : 1.6 + Math.random() * 3;
      alpha[i] = 0.35 + Math.random() * 0.65;
      phase[i] = Math.random();
    }
    // galactic dust in the disk
    const dn = 2600;
    const dpos = new Float32Array(dn * 3);
    const dcol = new Float32Array(dn * 3);
    const dsize = new Float32Array(dn);
    const dalpha = new Float32Array(dn);
    const dphase = new Float32Array(dn);
    for (let i = 0; i < dn; i++) {
      const d = DOMAIN_ORDER[i % DOMAIN_ORDER.length];
      const g = Math.random() * 13;
      const r = ringRadius(g) + (Math.random() - 0.5) * 8;
      const ang = armAngle(d, g) + (Math.random() - 0.5) * SECTOR * 0.9;
      dpos.set([Math.cos(ang) * r, (Math.random() - 0.5) * 6, Math.sin(ang) * r], i * 3);
      const c = new THREE.Color(DOMAINS[d].color).lerp(new THREE.Color('#ffffff'), 0.3);
      dcol.set([c.r, c.g, c.b], i * 3);
      dsize[i] = 0.25 + Math.random() * 0.55;
      dalpha[i] = 0.08 + Math.random() * 0.2;
      dphase[i] = Math.random();
    }
    const mk = (p: Float32Array, c: Float32Array, s: Float32Array, a: Float32Array, ph: Float32Array, tw: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.setAttribute('size', new THREE.BufferAttribute(s, 1));
      g.setAttribute('alpha', new THREE.BufferAttribute(a, 1));
      g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
      return new THREE.Points(g, pointsMaterial(tw));
    };
    this.stars = mk(pos, col, size, alpha, phase, 0.6);
    this.scene.add(this.stars);
    this.dust = mk(dpos, dcol, dsize, dalpha, dphase, 0.3);
    this.scene.add(this.dust);

    const neb = [
      ['#7c5cff', -380, -120, -520, 900],
      ['#22d3ee', 520, 60, -260, 700],
      ['#f472b6', -200, 200, 620, 800],
      ['#34d399', 600, -160, 420, 600],
    ] as const;
    for (const [c, x, y, z, s] of neb) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nebulaTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32 }));
      sp.position.set(x, y, z);
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
    }
  }

  private buildCore() {
    this.core = new THREE.Group();
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9b8') }));
    this.core.add(sphere);
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#fcd34d'), wireframe: true, transparent: true, opacity: 0.35 }),
    );
    shell.name = 'shell';
    this.core.add(shell);
    const n = 700;
    const p = new Float32Array(n * 3);
    const c = new Float32Array(n * 3);
    const s = new Float32Array(n);
    const a = new Float32Array(n);
    const ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = 2.6 + Math.pow(Math.random(), 1.6) * 5;
      const t = Math.random() * Math.PI * 2;
      p.set([Math.cos(t) * r, (Math.random() - 0.5) * 0.8, Math.sin(t) * r], i * 3);
      const col = new THREE.Color().setHSL(0.1 + Math.random() * 0.08, 1, 0.65);
      c.set([col.r, col.g, col.b], i * 3);
      s[i] = 0.25 + Math.random() * 0.4;
      a[i] = 0.35;
      ph[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('size', new THREE.BufferAttribute(s, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(a, 1));
    g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    const disk = new THREE.Points(g, pointsMaterial(0.5));
    disk.name = 'disk';
    this.core.add(disk);
    const glowG = new THREE.BufferGeometry();
    glowG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    glowG.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 0.8, 0.45]), 3));
    glowG.setAttribute('size', new THREE.BufferAttribute(new Float32Array([9]), 1));
    glowG.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array([0.45]), 1));
    glowG.setAttribute('phase', new THREE.BufferAttribute(new Float32Array([0]), 1));
    this.core.add(new THREE.Points(glowG, pointsMaterial(0)));
    this.scene.add(this.core);
  }

  private buildRings() {
    for (let g = 0; g <= 12; g++) {
      const r = ringRadius(g);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 256; i++) {
        const a = (i / 256) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(
        geo,
        new THREE.LineDashedMaterial({ color: new THREE.Color(g % 3 === 0 ? '#5b6bb5' : '#36407a'), dashSize: 1.2, gapSize: 1.6, transparent: true, opacity: 0.45 }),
      );
      line.computeLineDistances();
      this.scene.add(line);
    }
  }

  private curve(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const lift = a.distanceTo(b) * 0.22;
    mid.y += lift;
    return mid;
  }

  private bez(e: Edge, t: number, out: THREE.Vector3) {
    const u = 1 - t;
    out.set(
      u * u * e.a.x + 2 * u * t * e.c.x + t * t * e.b.x,
      u * u * e.a.y + 2 * u * t * e.c.y + t * t * e.b.y,
      u * u * e.a.z + 2 * u * t * e.c.z + t * t * e.b.z,
    );
    return out;
  }

  private buildEdges() {
    for (const c of ALL) {
      for (const p of c.prereqs) {
        const A = this.nodes.get(p);
        const B = this.nodes.get(c.id);
        if (!A || !B) continue;
        this.edges.push({ from: p, to: c.id, a: A.pos, b: B.pos, c: this.curve(A.pos, B.pos) });
      }
    }
    this.baseEdges = this.edgeLines(
      this.edges.map((_, i) => i),
      (e) => [this.nodes.get(e.from)!.base, this.nodes.get(e.to)!.base],
      0.2,
    );
    this.scene.add(this.baseEdges);
  }

  private edgeLines(idx: number[], colors: (e: Edge) => [THREE.Color, THREE.Color], opacity: number): THREE.LineSegments {
    const SEG = 16;
    const pos = new Float32Array(idx.length * SEG * 6);
    const col = new Float32Array(idx.length * SEG * 6);
    const v = new THREE.Vector3();
    const w = new THREE.Vector3();
    const tmp = new THREE.Color();
    let k = 0;
    for (const i of idx) {
      const e = this.edges[i];
      const [c0, c1] = colors(e);
      for (let s = 0; s < SEG; s++) {
        this.bez(e, s / SEG, v);
        this.bez(e, (s + 1) / SEG, w);
        pos.set([v.x, v.y, v.z, w.x, w.y, w.z], k * 6);
        tmp.copy(c0).lerp(c1, s / SEG);
        col.set([tmp.r, tmp.g, tmp.b], k * 6);
        tmp.copy(c0).lerp(c1, (s + 1) / SEG);
        col.set([tmp.r, tmp.g, tmp.b], k * 6 + 3);
        k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
  }

  private buildNodes() {
    const n = this.list.length;
    this.cores = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    this.cores.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.cores);
    this.rings = new THREE.InstancedMesh(
      new THREE.TorusGeometry(1.75, 0.09, 8, 48),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#fcd34d'), transparent: true, opacity: 0.9 }),
      n,
    );
    this.rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Per-star tint: fading stars get a dimmer gold.
    for (let i = 0; i < n; i++) this.rings.setColorAt(i, WHITE);
    this.scene.add(this.rings);
    this.dashRings = new THREE.InstancedMesh(dashedRing(1.9, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bae6fd'), transparent: true, opacity: 0.75 }), n);
    this.dashRings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.dashRings);
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    this.list.forEach((nd, i) => p.set([nd.pos.x, nd.pos.y, nd.pos.z], i * 3));
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n).fill(0.8), 1));
    g.setAttribute('phase', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.halos = new THREE.Points(g, pointsMaterial(0));
    this.scene.add(this.halos);
    for (let i = 0; i < n; i++) this.cores.setColorAt(i, this.list[i].cur);
  }

  private buildPulses() {
    const N = 360;
    for (let i = 0; i < N; i++) this.pulseData.push({ e: Math.floor(Math.random() * Math.max(1, this.edges.length)), t: Math.random(), v: 0.12 + Math.random() * 0.25, hi: false });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N).fill(0.9), 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(N).fill(0.9), 1));
    g.setAttribute('phase', new THREE.BufferAttribute(new Float32Array(N), 1));
    this.pulses = new THREE.Points(g, pointsMaterial(0));
    this.scene.add(this.pulses);
  }

  private buildLabels() {
    for (const realm of REALMS) {
      const d = document.createElement('div');
      d.className = 'ring-label';
      d.textContent = realm.grade === 0 ? 'K · ' + realm.title : `${realm.short} · ${realm.title}`;
      this.labelsEl.appendChild(d);
      this.ringLabels.push(d);
    }
    for (const dId of DOMAIN_ORDER) {
      const d = document.createElement('div');
      d.className = 'ring-label';
      d.style.color = DOMAINS[dId].color;
      d.style.fontSize = '13px';
      d.textContent = DOMAINS[dId].icon + ' ' + DOMAINS[dId].short;
      this.labelsEl.appendChild(d);
      this.armLabels.push(d);
    }
  }

  /* --------------------------- state & styling --------------------------- */
  refreshStatus() {
    const now = Date.now();
    for (const nd of this.list) {
      nd.status = status(nd.id);
      nd.glow = nd.status === 'mastered' ? starGlow(nd.id, now) : 1;
      nd.target.copy(this.statusColor(nd));
      this.rings.setColorAt(nd.i, new THREE.Color(nd.glow, nd.glow, nd.glow));
    }
    if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
    this.applyFocus();
  }

  /** Core colour by status: locked stars sink toward the background, earned ones glow (less as they fade). */
  private statusColor(nd: NodeInfo): THREE.Color {
    const t = nd.base.clone();
    if (nd.status === 'locked') t.lerp(LOCKED, 0.68);
    else if (nd.status === 'mastered') t.lerp(WHITE, 0.2 * nd.glow).multiplyScalar(0.55 + 0.45 * nd.glow);
    else if (nd.status === 'assumed') t.lerp(WHITE, 0.08);
    return t;
  }

  private applyFocus() {
    const f = this.focusSet;
    for (const nd of this.list) {
      const c = byId.get(nd.id)!;
      let dim = false;
      if (f && !f.has(nd.id)) dim = true;
      if (this.domainFilter && c.domain !== this.domainFilter) dim = true;
      const t = this.statusColor(nd);
      if (dim) t.multiplyScalar(0.16);
      nd.target.copy(t);
      let s = nd.status === 'locked' ? 0.75 : 1;
      if (dim) s *= 0.7;
      if (nd.id === this.selected) s *= 1.7;
      else if (f?.has(nd.id)) s *= 1.15;
      nd.targetScale = s;
    }
    const mat = this.baseEdges.material as THREE.LineBasicMaterial;
    mat.opacity = f || this.domainFilter ? 0.05 : 0.2;
  }

  select(id: string | null, fly = true) {
    this.selected = id;
    this.threadId = null;
    this.clearThread();
    this.pathOrder = [];
    if (this.hiEdges) {
      this.scene.remove(this.hiEdges);
      this.hiEdges.geometry.dispose();
      this.hiEdges = null;
    }
    this.hiEdgeIdx = [];
    if (!id) {
      this.focusSet = null;
      this.applyFocus();
      this.retargetPulses();
      return;
    }
    const anc = ancestors(id);
    const des = descendants(id);
    const direct = new Set([...(byId.get(id)?.prereqs ?? []), ...(dependents.get(id) ?? [])]);
    this.focusSet = new Set([id, ...anc, ...des]);
    const cyan = new THREE.Color('#38e1ff');
    const orange = new THREE.Color('#ffb347');
    const idx: number[] = [];
    this.edges.forEach((e, i) => {
      const up = (anc.has(e.from) || e.from === id) && (anc.has(e.to) || e.to === id);
      const down = (des.has(e.to) || e.to === id) && (des.has(e.from) || e.from === id);
      if (up || down) idx.push(i);
    });
    this.hiEdgeIdx = idx;
    this.hiEdges = this.edgeLines(
      idx,
      (e) => {
        const isUp = anc.has(e.from) || e.to === id;
        const strong = direct.has(e.from) || direct.has(e.to) ? 1 : 0.55;
        const c = (isUp && !des.has(e.to) ? cyan : orange).clone().multiplyScalar(strong);
        return [c, c];
      },
      0.85,
    );
    this.scene.add(this.hiEdges);
    this.applyFocus();
    this.retargetPulses();
    if (fly) this.focusOn(id);
  }

  /** Highlight a learning path with numbered labels. */
  showPath(ids: string[]) {
    this.pathOrder = ids;
    this.focusSet = new Set(ids);
    if (this.selected) this.focusSet.add(this.selected);
    this.applyFocus();
  }

  setDomainFilter(d: DomainId | null) {
    this.domainFilter = d;
    this.applyFocus();
  }

  showThread(id: string | null) {
    this.clearThread();
    this.threadId = id;
    if (!id) {
      this.focusSet = this.selected ? this.focusSet : null;
      this.applyFocus();
      return;
    }
    const t = THREADS.find((x) => x.id === id)!;
    const pts = t.steps.map((s) => this.nodes.get(s)?.pos).filter(Boolean) as THREE.Vector3[];
    if (pts.length < 2) return;
    const lifted = pts.map((p) => p.clone().add(new THREE.Vector3(0, 0.4, 0)));
    const curve = new THREE.CatmullRomCurve3(lifted, false, 'centripetal');
    const color = new THREE.Color(t.color);
    this.threadTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 400, 0.22, 8, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.threadTube);
    const N = 90;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const cc = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) cc.set([color.r * 1.5, color.g * 1.5, color.b * 1.5], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N).fill(1.3), 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(N).fill(1), 1));
    g.setAttribute('phase', new THREE.BufferAttribute(new Float32Array(N), 1));
    this.threadDots = new THREE.Points(g, pointsMaterial(0));
    (this.threadDots as any).curve = curve;
    this.scene.add(this.threadDots);
    this.focusSet = new Set(t.steps);
    this.selected = null;
    this.applyFocus();
    // frame the thread
    const box = new THREE.Box3().setFromPoints(pts);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    this.flyTo(center, center.clone().add(new THREE.Vector3(0, size * 0.75 + 30, size * 0.55 + 30)));
  }

  private clearThread() {
    for (const o of [this.threadTube, this.threadDots]) {
      if (o) {
        this.scene.remove(o);
        o.geometry.dispose();
      }
    }
    this.threadTube = null;
    this.threadDots = null;
  }

  private retargetPulses() {
    const hi = this.hiEdgeIdx;
    this.pulseData.forEach((p, i) => {
      if (hi.length && i % 3 !== 0) {
        p.e = hi[i % hi.length];
        p.hi = true;
      } else {
        p.e = Math.floor(Math.random() * Math.max(1, this.edges.length));
        p.hi = false;
      }
    });
  }

  focusOn(id: string) {
    const nd = this.nodes.get(id);
    if (!nd) return;
    const out = nd.pos.clone().setY(0).normalize();
    if (out.lengthSq() < 0.01) out.set(0, 0, 1);
    const cam = nd.pos.clone().add(out.multiplyScalar(26)).add(new THREE.Vector3(0, 22, 0));
    this.flyTo(nd.pos.clone(), cam);
  }

  focusRing(g: number) {
    const r = ringRadius(g);
    const ang = Math.atan2(this.camera.position.z, this.camera.position.x);
    const target = new THREE.Vector3(Math.cos(ang) * r * 0.8, 0, Math.sin(ang) * r * 0.8);
    const cam = new THREE.Vector3(Math.cos(ang) * (r + 40), 34 + r * 0.25, Math.sin(ang) * (r + 40));
    this.flyTo(target, cam);
  }

  overview() {
    this.flyTo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 165, 150));
  }

  flyTo(target: THREE.Vector3, cam: THREE.Vector3, dur = 1.3) {
    this.fly = { t0: performance.now(), dur: dur * 1000, p0: this.camera.position.clone(), p1: cam, q0: this.controls.target.clone(), q1: target };
  }

  setMode(m: GalaxyMode) {
    this.mode = m;
    const hub = m === 'hub';
    this.controls.enabled = hub;
    this.controls.autoRotate = m === 'title';
    this.labelsEl.style.display = hub ? 'block' : 'none';
    if (m === 'title') {
      this.select(null, false);
      const portrait = innerWidth < innerHeight;
      this.flyTo(new THREE.Vector3(0, portrait ? 52 : 30, 0), portrait ? new THREE.Vector3(30, 70, 205) : new THREE.Vector3(58, 46, 128), 2.4);
    }
    if (m === 'dim' || m === 'hidden') this.stop();
    else this.start();
    if (m === 'dim') this.renderOnce();
  }

  /** Low-power graphics on or off (display.ts decides; the particle fields are random, so their first part is a fair sample). */
  setLowPower(low: boolean) {
    this.low = low;
    if (low) this.probe = null;
    const share = low ? LOW_POWER_SHARE : 1;
    for (const pts of [this.stars, this.dust, this.core.getObjectByName('disk') as THREE.Points, this.pulses]) {
      if (!pts) continue;
      const n = pts.geometry.getAttribute('position').count;
      pts.geometry.setDrawRange(0, Math.ceil(n * share));
    }
    this.bloom.enabled = !low;
    const pr = low ? 1 : Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(pr);
    this.composer.setPixelRatio(pr);
    this.resize();
  }

  /* ------------------------------ input ------------------------------ */
  private bindInput() {
    const el = this.renderer.domElement;
    el.addEventListener('pointermove', (e) => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.idle = 0;
    });
    el.addEventListener('pointerleave', () => {
      this.pointer.x = this.pointer.y = -1e4;
    });
    el.addEventListener('pointerdown', (e) => {
      this.down = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.fly = null;
    });
    el.addEventListener('pointerup', (e) => {
      if (!this.down || this.mode !== 'hub') return;
      const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
      if (moved < 6 && performance.now() - this.down.t < 500) {
        const id = this.pick(e.clientX, e.clientY);
        this.onSelect(id);
      }
      this.down = null;
    });
    el.addEventListener('dblclick', (e) => {
      if (this.mode !== 'hub') return;
      const id = this.pick(e.clientX, e.clientY);
      if (id) this.onOpen(id);
    });
  }

  private pick(x: number, y: number): string | null {
    let best: string | null = null;
    let bd = 24 * 24;
    for (const nd of this.list) {
      const sx = this.screenPos[nd.i * 3];
      const sy = this.screenPos[nd.i * 3 + 1];
      const vis = this.screenPos[nd.i * 3 + 2];
      if (!vis) continue;
      const d = (sx - x) ** 2 + (sy - y) ** 2;
      if (d < bd) {
        bd = d;
        best = nd.id;
      }
    }
    return best;
  }

  /* ------------------------------ loop ------------------------------ */
  resize() {
    const w = innerWidth;
    const h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const scale = (h * this.renderer.getPixelRatio()) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.scene.traverse((o) => {
      const m = (o as THREE.Points).material as THREE.ShaderMaterial;
      if (m && (m as any).uniforms?.uScale) m.uniforms.uScale.value = scale;
    });
    if (!this.running) this.renderOnce();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    const tick = (now: number) => {
      if (!this.running) return;
      requestAnimationFrame(tick);
      // Low power draws about 30 frames a second.
      if (this.low && now - this.lastTick < 30) return;
      this.lastTick = now;
      this.frame();
    };
    requestAnimationFrame(tick);
  }
  stop() {
    this.running = false;
  }
  renderOnce() {
    this.frame(true);
  }

  private frame(still = false) {
    const dt = still ? 0 : Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    if (!still) this.measure();
    this.idle += dt;
    if (this.fly) {
      const k = Math.min(1, (performance.now() - this.fly.t0) / this.fly.dur);
      const e = easeInOut(k);
      this.camera.position.lerpVectors(this.fly.p0, this.fly.p1, e);
      this.controls.target.lerpVectors(this.fly.q0, this.fly.q1, e);
      if (k >= 1) this.fly = null;
    }
    this.controls.update();
    this.scene.traverse((o) => {
      const m = (o as THREE.Points).material as THREE.ShaderMaterial;
      if (m && (m as any).uniforms?.uTime) m.uniforms.uTime.value = t;
    });
    this.core.rotation.y += dt * 0.15;
    const shell = this.core.getObjectByName('shell');
    if (shell) shell.rotation.x += dt * 0.2;

    // nodes
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    const halosCol = this.halos.geometry.getAttribute('color') as THREE.BufferAttribute;
    const halosSize = this.halos.geometry.getAttribute('size') as THREE.BufferAttribute;
    const k = still ? 1 : 1 - Math.pow(0.001, dt);
    const ringQ = new THREE.Quaternion();
    const tilt = new THREE.Euler();
    for (const nd of this.list) {
      nd.cur.lerp(nd.target, k);
      nd.scale += (nd.targetScale - nd.scale) * (still ? 1 : Math.min(1, dt * 6));
      let s = nd.size * nd.scale;
      if (nd.id === this.selected) s *= 1 + Math.sin(t * 4) * 0.08;
      if (nd.id === this.hovered) s *= 1.25;
      sc.set(s, s, s);
      m4.compose(nd.pos, q, sc);
      this.cores.setMatrixAt(nd.i, m4);
      this.cores.setColorAt(nd.i, nd.cur);
      if (nd.status === 'mastered') {
        tilt.set(Math.PI / 2 + Math.sin(t + nd.i) * 0.4, t * 0.8 + nd.i, 0);
        ringQ.setFromEuler(tilt);
        m4.compose(nd.pos, ringQ, sc);
      } else {
        m4.makeScale(0, 0, 0);
      }
      this.rings.setMatrixAt(nd.i, m4);
      // Assumed known: a slow dashed ring instead of the spinning gold one.
      if (nd.status === 'assumed') {
        tilt.set(Math.PI / 2 + 0.35, t * 0.25 + nd.i, 0);
        ringQ.setFromEuler(tilt);
        m4.compose(nd.pos, ringQ, sc);
      } else {
        m4.makeScale(0, 0, 0);
      }
      this.dashRings.setMatrixAt(nd.i, m4);
      halosCol.setXYZ(nd.i, nd.cur.r, nd.cur.g, nd.cur.b);
      halosSize.setX(nd.i, s * (nd.status === 'locked' ? 3 : nd.status === 'mastered' ? 3.6 + 1.6 * nd.glow : 5.2));
    }
    this.cores.instanceMatrix.needsUpdate = true;
    if (this.cores.instanceColor) this.cores.instanceColor.needsUpdate = true;
    this.rings.instanceMatrix.needsUpdate = true;
    this.dashRings.instanceMatrix.needsUpdate = true;
    halosCol.needsUpdate = true;
    halosSize.needsUpdate = true;

    // pulses
    if (this.edges.length) {
      const pp = this.pulses.geometry.getAttribute('position') as THREE.BufferAttribute;
      const pc = this.pulses.geometry.getAttribute('color') as THREE.BufferAttribute;
      const pa = this.pulses.geometry.getAttribute('alpha') as THREE.BufferAttribute;
      const ps = this.pulses.geometry.getAttribute('size') as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      const dimAll = !!(this.focusSet || this.domainFilter);
      const active = this.low ? Math.ceil(this.pulseData.length * LOW_POWER_SHARE) : this.pulseData.length;
      this.pulseData.forEach((p, i) => {
        if (i >= active) return;
        p.t += dt * p.v * (p.hi ? 1.6 : 1);
        if (p.t > 1) {
          p.t = 0;
          if (!p.hi) p.e = Math.floor(Math.random() * this.edges.length);
        }
        const e = this.edges[p.e];
        this.bez(e, p.t, v);
        pp.setXYZ(i, v.x, v.y, v.z);
        const c = this.nodes.get(e.to)!.base;
        const boost = p.hi ? 1.6 : 1;
        pc.setXYZ(i, c.r * boost, c.g * boost, c.b * boost);
        pa.setX(i, (p.hi ? 1 : dimAll ? 0.08 : 0.55) * Math.sin(p.t * Math.PI));
        ps.setX(i, p.hi ? 1.25 : 0.8);
      });
      pp.needsUpdate = pc.needsUpdate = pa.needsUpdate = ps.needsUpdate = true;
    }
    if (this.threadDots) {
      const curve = (this.threadDots as any).curve as THREE.CatmullRomCurve3;
      const pp = this.threadDots.geometry.getAttribute('position') as THREE.BufferAttribute;
      const n = pp.count;
      const v = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        curve.getPointAt((i / n + t * 0.04) % 1, v);
        pp.setXYZ(i, v.x, v.y, v.z);
      }
      pp.needsUpdate = true;
    }

    this.projectAll();
    this.updateHover();
    this.updateLabels();
    this.composer.render(dt);
  }

  /** Feed real frame times to the probe while the galaxy is on show; tell main.ts once it is too slow. */
  private measure() {
    const now = performance.now();
    const ms = this.lastFrameAt ? now - this.lastFrameAt : 0;
    this.lastFrameAt = now;
    if (!this.probe || (this.mode !== 'hub' && this.mode !== 'title') || document.visibilityState !== 'visible') return;
    const v = this.probe.add(ms);
    if (v === 'wait') return;
    this.probe = null;
    if (v === 'slow') this.onSlow();
  }

  private projectAll() {
    const v = new THREE.Vector3();
    const w = innerWidth;
    const h = innerHeight;
    for (const nd of this.list) {
      v.copy(nd.pos).project(this.camera);
      const vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      this.screenPos[nd.i * 3] = (v.x * 0.5 + 0.5) * w;
      this.screenPos[nd.i * 3 + 1] = (-v.y * 0.5 + 0.5) * h;
      this.screenPos[nd.i * 3 + 2] = vis ? 1 : 0;
    }
  }

  private updateHover() {
    if (this.mode !== 'hub') {
      this.hovered = null;
      return;
    }
    const id = this.pick(this.pointer.x, this.pointer.y);
    if (id !== this.hovered) {
      this.hovered = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    }
  }

  private updateLabels() {
    if (this.mode !== 'hub') return;
    const want = new Map<string, string>(); // id -> class
    const sel = this.selected;
    if (this.threadId) {
      const t = THREADS.find((x) => x.id === this.threadId)!;
      t.steps.forEach((s) => want.set(s, 'sel'));
    }
    this.pathOrder.forEach((s) => want.set(s, 'sel'));
    if (sel) {
      want.set(sel, 'sel');
      for (const p of byId.get(sel)?.prereqs ?? []) want.set(p, '');
      for (const d of dependents.get(sel) ?? []) want.set(d, '');
    }
    // nearby labels when zoomed in
    const camPos = this.camera.position;
    const near: [number, string][] = [];
    for (const nd of this.list) {
      const d = nd.pos.distanceTo(camPos);
      if (d < 58) near.push([d, nd.id]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, id] of near.slice(0, 26)) if (!want.has(id)) want.set(id, 'dim');
    if (this.hovered) want.set(this.hovered, want.get(this.hovered) === 'sel' ? 'sel' : '');

    for (const [id, el] of this.labelPool) {
      if (!want.has(id)) el.style.display = 'none';
    }
    for (const [id, cls] of want) {
      const nd = this.nodes.get(id);
      if (!nd) continue;
      const vis = this.screenPos[nd.i * 3 + 2];
      let el = this.labelPool.get(id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'node-label';
        const c = byId.get(id)!;
        el.style.setProperty('--c', DOMAINS[c.domain].color);
        this.labelsEl.appendChild(el);
        this.labelPool.set(id, el);
      }
      const c = byId.get(id)!;
      const pathIdx = this.pathOrder.indexOf(id);
      const mark = nd.status === 'mastered' ? ' ★' : nd.status === 'assumed' ? ' ☆' : nd.status === 'locked' ? ' 🔒' : '';
      const text = (pathIdx >= 0 ? `${pathIdx + 1}. ` : '') + c.title + mark;
      if (el.textContent !== text) el.textContent = text;
      // A star whose glow is down to the review threshold is due: its label dims too.
      el.className = 'node-label ' + cls + (nd.status === 'mastered' && nd.glow <= R_DUE ? ' fading' : nd.status === 'assumed' ? ' assumed' : '');
      el.style.display = vis ? 'block' : 'none';
      el.style.left = this.screenPos[nd.i * 3] + 'px';
      el.style.top = this.screenPos[nd.i * 3 + 1] + 'px';
    }
    // ring & arm labels
    const v = new THREE.Vector3();
    const showRings = this.camera.position.length() > 60 || !sel;
    let lastX = -1e4;
    let lastY = -1e4;
    REALMS.forEach((r, i) => {
      const rad = ringRadius(r.grade);
      const ang = -SECTOR / 2 + r.grade * TWIST;
      v.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad).project(this.camera);
      const el = this.ringLabels[i];
      const x = (v.x * 0.5 + 0.5) * innerWidth;
      const y = (-v.y * 0.5 + 0.5) * innerHeight;
      // skip labels that would overlap the previous ring's label
      const clash = Math.abs(y - lastY) < 16 && Math.abs(x - lastX) < 160;
      const ok = showRings && !clash && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      el.style.display = ok ? 'block' : 'none';
      if (ok) {
        lastX = x;
        lastY = y;
      }
      el.style.left = x + 'px';
      el.style.top = y + 'px';
    });
    DOMAIN_ORDER.forEach((d, i) => {
      const rad = ringRadius(12) + 14;
      const ang = armAngle(d, 12.6);
      v.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad).project(this.camera);
      const el = this.armLabels[i];
      const ok = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      el.style.display = ok ? 'block' : 'none';
      el.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px';
      el.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px';
    });
  }
}
