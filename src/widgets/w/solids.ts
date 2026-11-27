/** 3D solids lab: explore, folding nets, volume with unit cubes, live cross-sections, solids of revolution, cone vs cylinder. */
import * as THREE from 'three';
import { frame, ui, nfmt, type Widget } from '../kit';
import { stage3d, floor, glassMat, solidMat, textSprite } from '../three-kit';
import { sfx } from '../../core/audio';

const INFO: Record<string, { name: string; F?: number; E?: number; V?: number; vol: string; sa: string }> = {
  cube: { name: 'Cube', F: 6, E: 12, V: 8, vol: 'V = s^3', sa: 'SA = 6s^2' },
  prism: { name: 'Rectangular prism', F: 6, E: 12, V: 8, vol: 'V = \\ell w h', sa: 'SA = 2(\\ell w + \\ell h + wh)' },
  triprism: { name: 'Triangular prism', F: 5, E: 9, V: 6, vol: 'V = Bh', sa: 'SA = 2B + Ph' },
  pyramid: { name: 'Square pyramid', F: 5, E: 8, V: 5, vol: 'V = \\tfrac13 Bh', sa: 'SA = B + 2s\\ell' },
  cylinder: { name: 'Cylinder', vol: 'V = \\pi r^2 h', sa: 'SA = 2\\pi r^2 + 2\\pi r h' },
  cone: { name: 'Cone', vol: 'V = \\tfrac13 \\pi r^2 h', sa: 'SA = \\pi r^2 + \\pi r \\ell' },
  sphere: { name: 'Sphere', vol: 'V = \\tfrac43 \\pi r^3', sa: 'SA = 4\\pi r^2' },
};

function geom(shape: string): THREE.BufferGeometry {
  switch (shape) {
    case 'cube':
      return new THREE.BoxGeometry(2, 2, 2);
    case 'prism':
      return new THREE.BoxGeometry(3, 1.6, 2);
    case 'triprism': {
      const g = new THREE.CylinderGeometry(1.25, 1.25, 3, 3, 1);
      g.rotateZ(Math.PI / 2);
      return g;
    }
    case 'pyramid': {
      const g = new THREE.ConeGeometry(1.5, 2.2, 4, 1);
      g.rotateY(Math.PI / 4);
      return g;
    }
    case 'cylinder':
      return new THREE.CylinderGeometry(1, 1, 2.2, 64, 1);
    case 'cone':
      return new THREE.ConeGeometry(1.2, 2.4, 64, 1);
    default:
      return new THREE.SphereGeometry(1.2, 64, 32);
  }
}

function withEdges(g: THREE.BufferGeometry, color: string, opacity = 0.42): THREE.Group {
  const grp = new THREE.Group();
  const mesh = new THREE.Mesh(g, glassMat(color, opacity));
  mesh.castShadow = true;
  grp.add(mesh);
  grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5) })));
  return grp;
}

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const mode: string = p.mode ?? 'explore';
  const st = stage3d(canvasWrap, { cam: [5, 4.2, 6.5], target: [0, 0.8, 0] });
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const color = ctx.color;
  const root = new THREE.Group();
  st.scene.add(root);

  /* ------------------------------ explore ------------------------------ */
  if (mode === 'explore') {
    floor(st.scene, 14, -1.3);
    const shapes: string[] = p.shapes ?? ['cube', 'prism', 'triprism', 'pyramid', 'cylinder', 'cone', 'sphere'];
    let cur: THREE.Group | null = null;
    const show = (s: string) => {
      if (cur) root.remove(cur);
      cur = withEdges(geom(s), color);
      cur.position.y = s === 'sphere' ? 0 : 0;
      root.add(cur);
      const inf = INFO[s];
      note.set(inf.F ? `**${inf.name}** · faces ${inf.F}, edges ${inf.E}, vertices ${inf.V} · Euler: $${inf.V} - ${inf.E} + ${inf.F} = 2$` : `**${inf.name}** · curved surface, no straight edges`);
      readout.set(`$${inf.vol}$ · $${inf.sa}$`);
      sfx.pop();
    };
    ui.seg(controls, shapes.map((s) => ({ label: INFO[s].name.replace('Rectangular', 'Rect.').replace('Triangular', 'Tri.'), value: s })), shapes[0], show);
    st.controls.autoRotate = true;
    show(shapes[0]);
    st.onFrame((t) => {
      if (cur) cur.rotation.y = Math.sin(t * 0.3) * 0.3;
    });
    return () => st.dispose();
  }

  /* ------------------------------ nets ------------------------------ */
  if (mode === 'net') {
    floor(st.scene, 14, -0.01);
    const shape: string = p.shape ?? 'prism';
    const faces: { g: THREE.Group; axis: 'x' | 'z'; folded: number }[] = [];
    const faceMat = () => new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    const rectFace = (w: number, h: number) => {
      const g = new THREE.PlaneGeometry(w, h);
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0, h / 2);
      const m = new THREE.Mesh(g, faceMat());
      m.castShadow = true;
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
      const grp = new THREE.Group();
      grp.add(m, e);
      return grp;
    };
    const triFace = (base: number, height: number) => {
      const s = new THREE.Shape();
      s.moveTo(-base / 2, 0);
      s.lineTo(base / 2, 0);
      s.lineTo(0, height);
      s.closePath();
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, faceMat());
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
      const grp = new THREE.Group();
      grp.add(m, e);
      return grp;
    };
    const hinge = (parent: THREE.Object3D, pos: THREE.Vector3, rotY: number, face: THREE.Group, axis: 'x' | 'z', folded: number) => {
      const h = new THREE.Group();
      h.position.copy(pos);
      const inner = new THREE.Group();
      inner.rotation.y = rotY;
      const pivot = new THREE.Group();
      inner.add(pivot);
      pivot.add(face);
      h.add(inner);
      parent.add(h);
      faces.push({ g: pivot, axis, folded });
      return pivot;
    };
    let area = '';
    if (shape === 'prism' || shape === 'cube') {
      const L = shape === 'cube' ? 2 : 2.4;
      const Wd = shape === 'cube' ? 2 : 1.6;
      const H = shape === 'cube' ? 2 : 1.2;
      const base = rectFace(L, Wd);
      base.children.forEach((c) => (c as THREE.Mesh).geometry.translate(0, 0, -Wd / 2));
      root.add(base);
      // front (+z), back (−z), right (+x), left (−x): each folds up 90°
      hinge(root, new THREE.Vector3(0, 0, Wd / 2), 0, rectFace(L, H), 'x', -Math.PI / 2);
      const back = hinge(root, new THREE.Vector3(0, 0, -Wd / 2), Math.PI, rectFace(L, H), 'x', -Math.PI / 2);
      hinge(root, new THREE.Vector3(L / 2, 0, 0), Math.PI / 2, rectFace(Wd, H), 'x', -Math.PI / 2);
      hinge(root, new THREE.Vector3(-L / 2, 0, 0), -Math.PI / 2, rectFace(Wd, H), 'x', -Math.PI / 2);
      hinge(back, new THREE.Vector3(0, 0, H), 0, rectFace(L, Wd), 'x', -Math.PI / 2);
      const sa = 2 * (L * Wd + L * H + Wd * H);
      area = shape === 'cube' ? `6 faces × $${L}^2$ = **${nfmt(sa)}** square units` : `$2(${L}\\cdot${Wd} + ${L}\\cdot${H} + ${Wd}\\cdot${H})$ = **${nfmt(sa)}** square units`;
    } else if (shape === 'pyramid') {
      const s = 2;
      const H = 1.7;
      const slant = Math.hypot(H, s / 2);
      const alpha = Math.atan2(H, s / 2);
      const base = rectFace(s, s);
      base.children.forEach((c) => (c as THREE.Mesh).geometry.translate(0, 0, -s / 2));
      root.add(base);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        hinge(root, new THREE.Vector3(Math.sin(a) * (s / 2), 0, Math.cos(a) * (s / 2)), a, triFace(s, slant), 'x', -(Math.PI - alpha));
      }
      area = `$B + 4 \\cdot \\tfrac12 s\\ell = ${s * s} + 4 \\cdot \\tfrac12 \\cdot ${s} \\cdot ${nfmt(slant, 2)} \\approx$ **${nfmt(s * s + 2 * s * slant, 2)}**`;
    } else {
      // triangular prism lying on a rectangular face, equilateral cross-section
      const a = 1.6;
      const L = 2.6;
      const base = rectFace(L, a);
      base.children.forEach((c) => (c as THREE.Mesh).geometry.translate(0, 0, -a / 2));
      root.add(base);
      hinge(root, new THREE.Vector3(0, 0, a / 2), 0, rectFace(L, a), 'x', -(2 * Math.PI) / 3);
      hinge(root, new THREE.Vector3(0, 0, -a / 2), Math.PI, rectFace(L, a), 'x', -(2 * Math.PI) / 3);
      hinge(root, new THREE.Vector3(L / 2, 0, 0), Math.PI / 2, triFace(a, (a * Math.sqrt(3)) / 2), 'x', -Math.PI / 2);
      hinge(root, new THREE.Vector3(-L / 2, 0, 0), -Math.PI / 2, triFace(a, (a * Math.sqrt(3)) / 2), 'x', -Math.PI / 2);
      const B = (Math.sqrt(3) / 4) * a * a;
      area = `$2B + 3aL \\approx 2(${nfmt(B, 2)}) + 3(${a})(${L}) =$ **${nfmt(2 * B + 3 * a * L, 2)}**`;
    }
    let fold = 1;
    let target = 1;
    const sl = ui.slider(controls, { label: 'Fold', min: 0, max: 100, value: 100, fmt: (v) => v + '%', onInput: (v) => (target = v / 100) });
    ui.button(controls, '📂 Unfold', () => ((target = 0), sl.set(0), sfx.whoosh()), 'primary');
    ui.button(controls, '📦 Fold', () => ((target = 1), sl.set(100), sfx.whoosh()));
    readout.set('Surface area: ' + area);
    note.set('Unfold the solid into its **net**: every face lies flat. Surface area is the total area of the net.');
    st.onFrame((t, dt) => {
      fold += (target - fold) * Math.min(1, dt * 3);
      for (const f of faces) f.g.rotation.x = f.folded * fold;
      root.position.y = 0.01;
    });
    setTimeout(() => {
      target = 0;
      sl.set(0);
    }, 900);
    return () => st.dispose();
  }

  /* ------------------------------ volume with unit cubes ------------------------------ */
  if (mode === 'cubes') {
    floor(st.scene, 14, 0);
    let l: number = p.l ?? 5;
    let w: number = p.w ?? 3;
    let h: number = p.h ?? 4;
    const MAX = 512;
    const u = 0.5;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(u * 0.94, u * 0.94, u * 0.94), solidMat(color), MAX);
    inst.castShadow = true;
    root.add(inst);
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffffff }));
    root.add(box);
    let fill = 0;
    let target = 1;
    const m4 = new THREE.Matrix4();
    const layout = () => {
      box.scale.set(l * u, h * u, w * u);
      box.position.set(0, (h * u) / 2, 0);
      st.controls.target.set(0, (h * u) / 2, 0);
      const r = Math.max(l, w, h) * u;
      st.camera.position.set(r * 1.25 + 0.6, r * 1.05 + 0.8, r * 1.6 + 1);
    };
    const sync = () => {
      const per = l * w;
      const layers = Math.min(h, Math.floor(fill * h + 1e-6));
      readout.set(`$V = \\ell \\times w \\times h = ${l} \\times ${w} \\times ${h} = ${l * w * h}$ cubic units`);
      note.set(`Each layer holds $${l} \\times ${w} = ${per}$ cubes · layers filled: **${layers}** of ${h} · cubes so far: **${layers * per}**`);
    };
    ui.slider(controls, { label: 'ℓ', aria: 'Length', min: 1, max: 8, value: l, onInput: (v) => ((l = v), layout(), (fill = 0), (target = 1)) });
    ui.slider(controls, { label: 'w', min: 1, max: 8, value: w, onInput: (v) => ((w = v), layout(), (fill = 0), (target = 1)) });
    ui.slider(controls, { label: 'h', min: 1, max: 8, value: h, onInput: (v) => ((h = v), layout(), (fill = 0), (target = 1)) });
    ui.button(controls, '▶ Fill layer by layer', () => ((fill = 0), (target = 1), sfx.whoosh()), 'primary');
    layout();
    st.onFrame((t, dt) => {
      if (fill < target) fill = Math.min(target, fill + dt * (0.9 / h) * 1.2);
      let k = 0;
      const per = l * w;
      for (let y = 0; y < h; y++)
        for (let z = 0; z < w; z++)
          for (let x = 0; x < l; x++) {
            const idx = y * per + z * l + x;
            const appear = fill * h * per - idx;
            const s = Math.max(0, Math.min(1, appear / 3));
            const drop = (1 - s) * 2.5;
            m4.makeScale(s, s, s).setPosition((x - (l - 1) / 2) * u, (y + 0.5) * u + drop, (z - (w - 1) / 2) * u);
            inst.setMatrixAt(k++, m4);
          }
      for (; k < MAX; k++) inst.setMatrixAt(k, m4.makeScale(0, 0, 0));
      inst.instanceMatrix.needsUpdate = true;
      sync();
    });
    return () => st.dispose();
  }

  /* ------------------------------ cross sections ------------------------------ */
  if (mode === 'cross') {
    st.renderer.localClippingEnabled = true;
    let shape: string = p.shape ?? 'cube';
    let height = 0.5;
    let tilt = 0;
    let spin = 0;
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    let solid: THREE.Group | null = null;
    let geo: THREE.BufferGeometry | null = null;
    let ghost: THREE.Mesh | null = null;
    const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fcd34d'), side: THREE.DoubleSide });
    const cap = new THREE.Mesh(new THREE.BufferGeometry(), capMat);
    const capLine = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff }));
    const planeViz = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color('#22d3ee'), transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    st.scene.add(cap, capLine, planeViz);
    floor(st.scene, 14, -1.3);
    const build = () => {
      if (solid) root.remove(solid);
      if (ghost) root.remove(ghost);
      geo = geom(shape);
      geo.computeBoundingBox();
      solid = new THREE.Group();
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.35, metalness: 0.1, clippingPlanes: [plane], side: THREE.DoubleSide }));
      solid.add(mesh);
      solid.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: 0xffffff, clippingPlanes: [plane] })));
      ghost = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color), wireframe: true, transparent: true, opacity: 0.06 }));
      root.add(solid, ghost);
    };
    const section = () => {
      if (!geo) return;
      const bb = geo.boundingBox!;
      const y0 = bb.min.y + (bb.max.y - bb.min.y) * (0.02 + 0.96 * height);
      const n = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), (tilt * Math.PI) / 180).applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
      const point = new THREE.Vector3(0, y0, 0);
      plane.setFromNormalAndCoplanarPoint(n.clone().negate(), point);
      planeViz.position.copy(point);
      planeViz.lookAt(point.clone().add(n));
      // intersect every triangle with the plane
      const pos = geo.getAttribute('position') as THREE.BufferAttribute;
      const idx = geo.getIndex();
      const tri = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, idx ? idx.getX(i) : i);
      const count = idx ? idx.count : pos.count;
      const pts: THREE.Vector3[] = [];
      const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, point);
      for (let i = 0; i < count; i += 3) {
        const a = tri(i);
        const b = tri(i + 1);
        const c = tri(i + 2);
        for (const [p1, p2] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          const d1 = pl.distanceToPoint(p1);
          const d2 = pl.distanceToPoint(p2);
          if ((d1 <= 0 && d2 > 0) || (d1 > 0 && d2 <= 0)) pts.push(p1.clone().lerp(p2, d1 / (d1 - d2)));
        }
      }
      // dedupe and sort around centroid in plane coordinates
      const uniq: THREE.Vector3[] = [];
      for (const q of pts) if (!uniq.some((u2) => u2.distanceTo(q) < 1e-3)) uniq.push(q);
      if (uniq.length < 3) {
        cap.visible = capLine.visible = false;
        note.set('Move the plane through the solid to see a cross section.');
        readout.set('No cross section here');
        return;
      }
      cap.visible = capLine.visible = true;
      const cen = uniq.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / uniq.length);
      const e1 = new THREE.Vector3().subVectors(uniq[0], cen).normalize();
      const e2 = new THREE.Vector3().crossVectors(n, e1).normalize();
      uniq.sort((A, B) => Math.atan2(B.clone().sub(cen).dot(e2), B.clone().sub(cen).dot(e1)) - Math.atan2(A.clone().sub(cen).dot(e2), A.clone().sub(cen).dot(e1)));
      const verts: number[] = [];
      for (let i = 0; i < uniq.length; i++) {
        const a = uniq[i];
        const b = uniq[(i + 1) % uniq.length];
        verts.push(cen.x, cen.y, cen.z, a.x, a.y, a.z, b.x, b.y, b.z);
      }
      cap.geometry.dispose();
      cap.geometry = new THREE.BufferGeometry();
      cap.geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      capLine.geometry.dispose();
      capLine.geometry = new THREE.BufferGeometry().setFromPoints(uniq);
      // name the shape: merge collinear vertices
      const corners = uniq.filter((q, i) => {
        const a = uniq[(i - 1 + uniq.length) % uniq.length];
        const b = uniq[(i + 1) % uniq.length];
        return new THREE.Vector3().subVectors(q, a).normalize().angleTo(new THREE.Vector3().subVectors(b, q).normalize()) > 0.08;
      });
      const curved = corners.length > 8;
      let name = curved ? (tilt < 1 ? 'circle' : 'ellipse (oval)') : ['', '', '', 'triangle', 'quadrilateral', 'pentagon', 'hexagon', 'heptagon', 'octagon'][corners.length] ?? 'polygon';
      if (corners.length === 4) {
        const sides = corners.map((q, i) => q.distanceTo(corners[(i + 1) % 4]));
        const right = Math.abs(new THREE.Vector3().subVectors(corners[1], corners[0]).dot(new THREE.Vector3().subVectors(corners[2], corners[1]))) < 1e-2;
        name = right ? (Math.abs(sides[0] - sides[1]) < 1e-2 ? 'square' : 'rectangle') : 'quadrilateral';
      }
      if (shape === 'cylinder' && !curved && corners.length === 4) name = 'rectangle';
      note.set(`Cross section: **${name}**`);
      readout.set(`Cross section: **${name}**`);
    };
    ui.seg(controls, ['cube', 'pyramid', 'cylinder', 'cone', 'sphere'].map((s) => ({ label: INFO[s].name.replace('Square p', 'P'), value: s })), shape, (v) => ((shape = v), build()));
    ui.slider(controls, { label: 'Height', min: 0, max: 100, value: 50, onInput: (v) => (height = v / 100) });
    ui.slider(controls, { label: 'Tilt', min: 0, max: 80, value: 0, fmt: (v) => v + '°', onInput: (v) => (tilt = v) });
    ui.slider(controls, { label: 'Turn', min: 0, max: 90, value: 0, fmt: (v) => v + '°', onInput: (v) => (spin = (v * Math.PI) / 180) });
    build();
    st.onFrame(() => section());
    return () => st.dispose();
  }

  /* ------------------------------ solids of revolution ------------------------------ */
  if (mode === 'revolve') {
    const profiles: Record<string, { label: string; f: (x: number) => number; a: number; b: number; name: string }> = {
      cyl: { label: 'y = 1', f: () => 1, a: 0, b: 2.4, name: 'cylinder' },
      cone: { label: 'y = x/2', f: (x) => x / 2, a: 0, b: 2.4, name: 'cone' },
      sphere: { label: 'y = √(1.2² − x²)', f: (x) => Math.sqrt(Math.max(0, 1.44 - (x - 1.2) ** 2)), a: 0, b: 2.4, name: 'sphere' },
      root: { label: 'y = √x', f: (x) => Math.sqrt(x), a: 0, b: 2.4, name: 'paraboloid' },
      vase: { label: 'y = 1 + 0.4 sin 3x', f: (x) => 1 + 0.4 * Math.sin(3 * x), a: 0, b: 2.4, name: 'vase' },
    };
    let key = 'vase';
    let sweep = 0;
    let target = 1;
    let disks = false;
    const axis = new THREE.Group();
    axis.rotation.z = -Math.PI / 2;
    axis.position.set(-1.2, 1.2, 0);
    root.add(axis);
    const axisLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, 3, 0)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
    axis.add(axisLine);
    let lathe: THREE.Mesh | null = null;
    let profile: THREE.Line | null = null;
    let diskGroup = new THREE.Group();
    axis.add(diskGroup);
    const pts = () => {
      const P = profiles[key];
      const out: THREE.Vector2[] = [new THREE.Vector2(0, P.a)];
      for (let i = 0; i <= 60; i++) {
        const x = P.a + ((P.b - P.a) * i) / 60;
        out.push(new THREE.Vector2(Math.max(0.0001, P.f(x)), x));
      }
      out.push(new THREE.Vector2(0, P.b));
      return out;
    };
    const rebuild = () => {
      if (lathe) {
        axis.remove(lathe);
        lathe.geometry.dispose();
      }
      if (profile) {
        axis.remove(profile);
        profile.geometry.dispose();
      }
      const ps = pts();
      lathe = new THREE.Mesh(new THREE.LatheGeometry(ps, 96, 0, Math.max(0.001, sweep * Math.PI * 2)), new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.3, metalness: 0.15, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }));
      axis.add(lathe);
      const prof = ps.map((q) => new THREE.Vector3(q.x, q.y, 0));
      profile = new THREE.Line(new THREE.BufferGeometry().setFromPoints(prof), new THREE.LineBasicMaterial({ color: new THREE.Color('#fcd34d') }));
      profile.rotation.y = -sweep * Math.PI * 2;
      axis.add(profile);
    };
    const buildDisks = () => {
      axis.remove(diskGroup);
      diskGroup = new THREE.Group();
      if (disks) {
        const P = profiles[key];
        const n = 12;
        for (let i = 0; i < n; i++) {
          const x = P.a + ((P.b - P.a) * (i + 0.5)) / n;
          const r = P.f(x);
          const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ((P.b - P.a) / n) * 0.9, 48), solidMat('#fcd34d'));
          d.position.y = x;
          diskGroup.add(d);
        }
      }
      axis.add(diskGroup);
    };
    const vol = () => {
      const P = profiles[key];
      let s = 0;
      const n = 400;
      for (let i = 0; i < n; i++) {
        const x = P.a + ((P.b - P.a) * (i + 0.5)) / n;
        s += P.f(x) ** 2;
      }
      return Math.PI * s * ((P.b - P.a) / n);
    };
    ui.seg(controls, Object.entries(profiles).map(([k, v]) => ({ label: v.name, value: k })), key, (v) => ((key = v), (sweep = 0), (target = 1), buildDisks()));
    ui.button(controls, '🔄 Spin', () => ((sweep = 0), (target = 1), sfx.whoosh()), 'primary');
    ui.button(controls, '🪙 Disks', () => ((disks = !disks), buildDisks()));
    floor(st.scene, 14, -0.6);
    st.onFrame((t, dt) => {
      if (sweep < target) {
        sweep = Math.min(target, sweep + dt * 0.45);
        rebuild();
      }
      if (lathe) (lathe.material as THREE.MeshStandardMaterial).opacity = disks ? 0.25 : 0.82;
      const P = profiles[key];
      note.set(`Profile **${P.label}** spun around the x-axis makes a **${P.name}**.`);
      readout.set(`$V = \\pi\\displaystyle\\int_{${P.a}}^{${P.b}} [f(x)]^2\\,dx \\approx ${nfmt(vol(), 3)}$`);
    });
    rebuild();
    return () => st.dispose();
  }

  /* ------------------------------ cone vs cylinder ------------------------------ */
  {
    floor(st.scene, 14, 0);
    const R = 1;
    const H = 2.4;
    let level = 0;
    let target = 0;
    let pours = 0;
    let pair: 'cone' | 'sphere' = 'cone';
    const cyl = withEdges(new THREE.CylinderGeometry(R, R, H, 64, 1, true), '#93c5fd', 0.18);
    cyl.position.set(1.4, H / 2, 0);
    const other = new THREE.Group();
    other.position.set(-1.4, 0, 0);
    root.add(cyl, other);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 1, 64), new THREE.MeshStandardMaterial({ color: new THREE.Color('#38bdf8'), transparent: true, opacity: 0.75, roughness: 0.1 }));
    water.position.set(1.4, 0, 0);
    root.add(water);
    const lab1 = textSprite('Cylinder', { color: '#93c5fd', size: 0.3 });
    lab1.position.set(1.4, H + 0.5, 0);
    root.add(lab1);
    let lab2: THREE.Sprite | null = null;
    const buildOther = () => {
      other.clear();
      if (lab2) root.remove(lab2);
      lab2 = textSprite(pair === 'cone' ? 'Cone' : 'Sphere', { color, size: 0.3 });
      lab2.position.set(-1.4, H + 0.5, 0);
      root.add(lab2);
      if (pair === 'cone') {
        const c = withEdges(new THREE.ConeGeometry(R, H, 64, 1, true), color, 0.25);
        c.rotation.x = Math.PI;
        c.position.y = H / 2;
        other.add(c);
      } else {
        const s = withEdges(new THREE.SphereGeometry(R, 48, 24), color, 0.25);
        s.position.y = R;
        other.add(s);
      }
    };
    const reset = () => {
      level = target = 0;
      pours = 0;
    };
    ui.seg(controls, [{ label: 'Cone (h = cylinder)', value: 'cone' }, { label: 'Sphere (h = 2r)', value: 'sphere' }], 'cone', (v) => {
      pair = v as any;
      reset();
      cyl.scale.y = pair === 'sphere' ? (2 * R) / H : 1;
      cyl.position.y = pair === 'sphere' ? R : H / 2;
      buildOther();
    });
    ui.button(
      controls,
      '🫗 Pour into cylinder',
      () => {
        const full = pair === 'cone' ? 3 : 1.5;
        if (pours >= Math.ceil(full)) return sfx.wrong();
        pours++;
        target = Math.min(1, pours / full);
        sfx.whoosh();
      },
      'primary',
    );
    ui.button(controls, '↺ Empty', reset);
    buildOther();
    st.onFrame((t, dt) => {
      level += (target - level) * Math.min(1, dt * 2);
      const Hc = pair === 'sphere' ? 2 * R : H;
      water.scale.y = Math.max(0.001, level * Hc);
      water.position.y = (level * Hc) / 2;
      if (pair === 'cone') {
        note.set(`Pours: **${pours}** · the cylinder is **${Math.round(level * 100)}%** full. ${pours >= 3 ? '3 cones fill 1 cylinder, so $V_{\\text{cone}} = \\tfrac13 \\pi r^2 h$!' : ''}`);
        readout.set('$V_{\\text{cone}} = \\tfrac13 V_{\\text{cyl}}$');
      } else {
        note.set(`The sphere fills **${Math.round(level * 100)}%** of a cylinder of height $2r$. ${pours >= 1 ? 'Exactly $\\tfrac23$: $\\tfrac23 \\cdot \\pi r^2 (2r) = \\tfrac43 \\pi r^3$.' : ''}`);
        readout.set('$V_{\\text{sphere}} = \\tfrac23 V_{\\text{cyl}}$');
      }
    });
    return () => st.dispose();
  }
};

export default widget;
