/** 3D conic slicer: a double cone cut by a tilting plane reveals circle, ellipse, parabola or hyperbola. */
import * as THREE from 'three';
import { frame, ui, C, type Widget } from '../kit';
import { stage3d, glassMat } from '../three-kit';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const st = stage3d(canvasWrap, { cam: [5.6, 2.4, 5.6], target: [0, 0, 0] });
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  const HALF = Math.PI / 6; // cone half-angle 30°
  const K = Math.tan(HALF);
  const T = 3; // cone half-height
  const coneGeo = new THREE.ConeGeometry(T * K, T, 64, 1, true);
  const top = new THREE.Mesh(coneGeo, glassMat('#a78bfa', 0.22));
  top.position.y = T / 2;
  top.rotation.x = Math.PI;
  const bottom = new THREE.Mesh(coneGeo, glassMat('#a78bfa', 0.22));
  bottom.position.y = -T / 2;
  st.scene.add(top, bottom);
  const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -T - 0.5, 0), new THREE.Vector3(0, T + 0.5, 0)]), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.15, gapSize: 0.1 }));
  axis.computeLineDistances();
  st.scene.add(axis);
  const planeMesh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color('#22d3ee'), transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  st.scene.add(planeMesh);
  const curve = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color('#fcd34d') }));
  st.scene.add(curve);

  // 2D inset: the curve in the plane's own coordinates
  const inset = document.createElement('canvas');
  inset.style.cssText = 'position:absolute;inset:auto;right:12px;bottom:12px;width:170px;height:170px;border-radius:14px;background:rgba(5,9,28,.78);border:1px solid rgba(150,170,255,.25)';
  canvasWrap.appendChild(inset);
  const ig = inset.getContext('2d')!;
  inset.width = inset.height = 340;

  let tiltDeg = 35;
  let offset = 0.9;
  const tiltCrit = 90 - (HALF * 180) / Math.PI; // 60°: parallel to the side → parabola

  const update = () => {
    const th = (tiltDeg * Math.PI) / 180;
    // plane: y = offset + z * tan(th), normal n
    const n = new THREE.Vector3(0, Math.cos(th), -Math.sin(th));
    const p0 = new THREE.Vector3(0, offset, 0);
    planeMesh.position.copy(p0);
    planeMesh.lookAt(p0.clone().add(n));
    // conic points: cone line (K t cosφ, t, K t sinφ) meets plane when t(1 − K sinφ tanθ) = offset
    const segs: number[] = [];
    const flat: [number, number][][] = [[]];
    const u2 = new THREE.Vector3(1, 0, 0);
    const v2 = new THREE.Vector3().crossVectors(n, u2).normalize();
    let prev: THREE.Vector3 | null = null;
    const N = 720;
    for (let i = 0; i <= N; i++) {
      const phi = (i / N) * Math.PI * 2;
      const den = 1 - K * Math.sin(phi) * Math.tan(th);
      const t = Math.abs(den) < 1e-6 ? Infinity : offset / den;
      const ok = isFinite(t) && Math.abs(t) <= T;
      const pt = ok ? new THREE.Vector3(K * t * Math.cos(phi), t, K * t * Math.sin(phi)) : null;
      if (pt && prev && pt.distanceTo(prev) < 1) segs.push(prev.x, prev.y, prev.z, pt.x, pt.y, pt.z);
      if (pt) {
        const d = pt.clone().sub(p0);
        flat[flat.length - 1].push([d.dot(u2), d.dot(v2)]);
      } else if (flat[flat.length - 1].length) flat.push([]);
      prev = pt;
    }
    curve.geometry.dispose();
    curve.geometry = new THREE.BufferGeometry();
    curve.geometry.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    let name: string;
    let eq: string;
    if (Math.abs(offset) < 0.05) {
      name = 'degenerate (point or lines)';
      eq = 'The plane passes through the apex.';
    } else if (tiltDeg < 1) {
      name = 'circle';
      eq = '$x^2 + y^2 = r^2$';
    } else if (tiltDeg < tiltCrit - 0.8) {
      name = 'ellipse';
      eq = '$\\tfrac{x^2}{a^2} + \\tfrac{y^2}{b^2} = 1$';
    } else if (tiltDeg <= tiltCrit + 0.8) {
      name = 'parabola';
      eq = '$y = \\tfrac{1}{4p}x^2$';
    } else {
      name = 'hyperbola';
      eq = '$\\tfrac{x^2}{a^2} - \\tfrac{y^2}{b^2} = 1$';
    }
    note.set(`Tilt **${tiltDeg}°** (the cone’s side is at ${tiltCrit}°) → **${name}**`);
    readout.set(eq);
    // inset drawing
    ig.clearRect(0, 0, 340, 340);
    ig.strokeStyle = 'rgba(200,210,255,.25)';
    ig.beginPath();
    ig.moveTo(170, 0);
    ig.lineTo(170, 340);
    ig.moveTo(0, 170);
    ig.lineTo(340, 170);
    ig.stroke();
    ig.strokeStyle = C.gold;
    ig.lineWidth = 5;
    ig.shadowColor = C.gold;
    ig.shadowBlur = 12;
    const S = 46;
    for (const run of flat) {
      if (run.length < 2) continue;
      ig.beginPath();
      run.forEach(([a, b], i) => (i ? ig.lineTo(170 + a * S, 170 - b * S) : ig.moveTo(170 + a * S, 170 - b * S)));
      ig.stroke();
    }
    ig.shadowBlur = 0;
    ig.fillStyle = '#eef1ff';
    ig.font = '700 26px Fredoka Variable, sans-serif';
    ig.fillText(name, 14, 34);
  };
  ui.slider(controls, { label: 'Tilt', min: 0, max: 85, value: tiltDeg, fmt: (v) => v + '°', onInput: (v) => ((tiltDeg = v), update()) });
  ui.slider(controls, { label: 'Height', min: -20, max: 20, value: 9, fmt: (v) => (v / 10).toFixed(1), onInput: (v) => ((offset = v / 10), update()) });
  const presets: [string, number][] = [
    ['circle', 0],
    ['ellipse', 35],
    ['parabola', tiltCrit],
    ['hyperbola', 78],
  ];
  for (const [nm, deg] of presets) ui.button(controls, nm, () => ((tiltDeg = Math.round(deg)), update()));
  update();
  st.onFrame((t) => {
    top.rotation.y = bottom.rotation.y = t * 0.1;
  });
  return () => st.dispose();
};

export default widget;
