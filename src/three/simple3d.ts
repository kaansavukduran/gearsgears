// Basit makinelerin 3B modelleri: kaldıraç, eğik düzlem, makara bloğu, çıkrık, volan, yay matkabı.
// Ölçüler figures/iso-simple.ts ile aynı. Dünya: X = tezgâh boyu, Y = yukarı, Z = tezgâh derinliği.
import type { SimpleKind } from "../widgets/simple";
import type { SimpleState } from "../figures/iso-simple";
import { THREE, M, box, cyl, group, paint, decal, type Flat } from "./kit3d";

const BENCH_H = 10;
const LIFT = 4; // ayaklar
const TAU = Math.PI * 2;
const PLAN = { x: 0, y: 0, w: 320, d: 96 };
const midY = PLAN.d / 2;
const Y = (z: number) => z + LIFT;

/** (x, yukarı) düzleminde çokgen; derinlik z0..z1 boyunca çıkarılır. */
function prism(poly: Flat[], z0: number, z1: number, m: THREE.Material, bevel = 0.4) {
  const s = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, Y(y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.1, z1 - z0 - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2 });
  g.translate(0, 0, z0 + bevel);
  const o = new THREE.Mesh(g, m);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
/** Derinlik ekseni boyunca disk (çark, makara). */
function discZ(x: number, z: number, d0: number, d1: number, r: number, m: THREE.Material, seg = 48) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d1 - d0, seg), m);
  o.rotation.x = Math.PI / 2;
  o.position.set(x, Y(z), (d0 + d1) / 2);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
/** Halka (çark çemberi) derinlik ekseni boyunca. */
function ringZ(x: number, z: number, d0: number, d1: number, rIn: number, rOut: number, m: THREE.Material) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, TAU, false);
  const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, TAU, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: d1 - d0, bevelEnabled: false, curveSegments: 48 });
  g.translate(0, 0, d0);
  const o = new THREE.Mesh(g, m);
  o.position.set(x, Y(z), 0);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
const ropeBetween = (a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material = M.rope, r = 0.9) => {
  const len = Math.max(0.1, a.distanceTo(b));
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  o.castShadow = true;
  return o;
};
const v = (x: number, z: number, d: number) => new THREE.Vector3(x, Y(z), d);

/** Değeri yazılı dökme ağırlık; taban merkezi (x, z, d). */
function weight(side: number, text: string, lit = false) {
  const h = side * 0.7;
  const g = group(box(side, h, side, lit ? M.red : M.iron, 0, h / 2, 0, 1.2), cyl(Math.max(2, side * 0.12), h, 2.5, M.steel, 16, 0, -side * 0.2));
  if (side > 18) {
    const tex = paint(256, 96, (c, w, hh) => { c.fillStyle = "#e9e1c8"; c.font = "700 54px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, hh / 2 + 3); });
    g.add(decal(side * 0.86, side * 0.32, tex, h + 0.05, 0, side * 0.18));
  }
  g.traverse((o) => { o.userData.part = "weight"; });
  return g;
}

/** Tezgâh: ceviz, pirinç cetvel, köşe vidaları, ayaklar. */
function bench() {
  const g = group(box(PLAN.w, BENCH_H, PLAN.d, M.walnut, PLAN.w / 2, Y(BENCH_H / 2), PLAN.d / 2, 2));
  for (const [x, z] of [[12, 12], [PLAN.w - 12, 12], [12, PLAN.d - 12], [PLAN.w - 12, PLAN.d - 12]] as Flat[]) {
    g.add(cyl(6, 0, LIFT, M.brassDark, 24, x, z), cyl(1.5, Y(BENCH_H), 0.4, M.brass, 14, x, z));
  }
  const tex = paint(1024, 40, (c, w) => {
    c.fillStyle = "#b8913f"; c.fillRect(0, 0, w, 40); c.strokeStyle = "#3b2a10";
    for (let i = 0; i <= 60; i++) { const x = 6 + (i / 60) * (w - 12); c.lineWidth = i % 10 ? 1.4 : 2.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i % 10 ? (i % 5 ? 10 : 17) : 26); c.stroke(); }
  });
  g.add(box(PLAN.w - 24, 0.8, 6, M.brass, PLAN.w / 2, Y(BENCH_H) + 0.4, PLAN.d - 5, 0.3), decal(PLAN.w - 24, 6, tex, Y(BENCH_H) + 0.82, PLAN.w / 2, PLAN.d - 5, { metalness: 0.6, roughness: 0.4 }));
  return g;
}

export interface Simple3D {
  root: THREE.Group;
  center: THREE.Vector3;
  size: THREE.Vector3;
  pickables: THREE.Object3D[];
  update(vals: Record<string, number>, st: SimpleState): void;
  dispose(): void;
}

export function buildSimple3D(kind: SimpleKind, loadN: number): Simple3D {
  const root = group(bench());
  const live = new THREE.Group();
  root.add(live);
  let key = "";
  let apply: (st: SimpleState) => void = () => {};
  const pickables: THREE.Object3D[] = [live];

  const rebuild = (vals: Record<string, number>) => {
    live.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    live.clear();
    const ma = Math.max(1e-6, kind === "lever" ? vals.effort! / vals.load! : kind === "incline" ? vals.length! / vals.height! : kind === "pulley-block" ? vals.strands! : kind === "wheel-axle" ? vals.wheel! / vals.axle! : 1);
    const effortN = loadN / ma;
    const eSide = Math.max(8, 30 * Math.sqrt(effortN / loadN));
    const tagAll = (o: THREE.Object3D, part: string) => { o.traverse((c) => { if (!c.userData.part) c.userData.part = part; }); return o; };
    switch (kind) {
      case "lever": {
        const a = vals.effort!, b = vals.load!;
        const k = 250 / (a + b);
        const fx = 35 + b * k;
        const zp = BENCH_H + 34;
        const lo = Math.max(a, b) * k;
        const phiMax = Math.min(0.26, Math.asin(Math.min(1, (zp - BENCH_H - 6) / lo)));
        live.add(tagAll(group(box(40, 3, 48, M.iron, fx, Y(BENCH_H + 1.5), midY, 0.5), prism([[fx - 15, BENCH_H + 3], [fx + 15, BENCH_H + 3], [fx, zp - 3]], midY - 18, midY + 18, M.iron)), "fulcrum"));
        const beam = new THREE.Group();
        beam.position.set(fx, Y(zp), 0);
        const local = (x: number, z: number): Flat => [x - fx, z - zp];
        const bar = new THREE.Shape([local(fx - b * k, zp - 3), local(fx + a * k, zp - 3), local(fx + a * k, zp + 4), local(fx - b * k, zp + 4)].map(([x, y]) => new THREE.Vector2(x, y)));
        const bg = new THREE.ExtrudeGeometry(bar, { depth: 19.2, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.3, bevelSegments: 2 });
        bg.translate(0, 0, midY - 9.6);
        const beamMesh = new THREE.Mesh(bg, M.oak); beamMesh.castShadow = true; beamMesh.receiveShadow = true;
        beam.add(tagAll(beamMesh, "beam"));
        for (let d = -Math.floor(b / 10) * 10; d <= a; d += 10) {
          if (d === 0) continue;
          beam.add(box(0.6, 0.3, d % 50 === 0 ? 7 : 4, M.brassDark, d * k, 4.15, midY + 10 - (d % 50 === 0 ? 3.5 : 2), 0.1));
        }
        beam.add(cyl(1.6, 3.9, 0.6, M.brass, 12, 0, midY + 7));
        const lSide = 30;
        const load = weight(lSide, `${loadN} N`);
        load.position.set(-b * k + lSide / 2 + 2, 4, midY);
        const eff = weight(eSide, `${effortN.toFixed(0)} N`, true);
        eff.position.set(a * k - eSide / 2 - 2, 4, midY);
        beam.add(load, eff);
        live.add(beam);
        apply = (st) => { beam.rotation.z = -st.phase * phiMax; };
        break;
      }
      case "incline": {
        const L = vals.length!, h = vals.height!;
        const B = Math.sqrt(Math.max(1, L * L - h * h));
        const k = Math.min(220 / B, 120 / h);
        const x0 = 30, x1 = x0 + B * k, zt = BENCH_H + h * k;
        const ang = Math.atan2(h * k, B * k);
        live.add(tagAll(prism([[x0, BENCH_H], [x1, BENCH_H], [x1, zt]], midY - 26, midY + 26, M.oak), "ramp"));
        const slopeLen = Math.hypot(B * k, h * k);
        for (let d = 20; d < slopeLen - 4; d += 20) {
          const m = box(0.8, 0.4, 6, M.walnut, x0 + Math.cos(ang) * d, Y(BENCH_H + Math.sin(ang) * d) + 0.1, midY + 23, 0.1);
          m.rotation.z = ang; live.add(m);
        }
        const pr = 7;
        const pc: Flat = [x1 + 4, zt + 6];
        live.add(box(8, 14, 4, M.iron, x1 + 2, Y(zt - 1 + 7), midY - 8, 0.4));
        const sheave = discZ(pc[0], pc[1], midY - 4, midY + 4, pr, M.brass);
        live.add(tagAll(sheave, "pulley"));
        const bl = 34, bh = 20;
        const blk = new THREE.Group();
        const blockMesh = box(bl, bh, 32, M.iron, bl / 2, bh / 2, 0, 1.2);
        blk.add(tagAll(blockMesh, "weight"));
        blk.rotation.z = ang;
        live.add(blk);
        const run = Math.max(0, slopeLen - bl - 20);
        const hx = pc[0] + pr;
        const ew = weight(eSide, `${effortN.toFixed(0)} N`, true);
        live.add(ew);
        let ropes: THREE.Object3D[] = [];
        apply = (st) => {
          const s = 6 + st.phase * run;
          blk.position.set(x0 + Math.cos(ang) * s, Y(BENCH_H + Math.sin(ang) * s), midY);
          const ax = x0 + Math.cos(ang) * (s + bl) - Math.sin(ang) * (bh / 2);
          const az = BENCH_H + Math.sin(ang) * (s + bl) + Math.cos(ang) * (bh / 2);
          const tan = v(pc[0] + pr * Math.cos(Math.PI / 2 + ang), pc[1] + pr * Math.sin(Math.PI / 2 + ang), midY);
          const hangLen = 40 + st.phase * run * 0.5;
          const wz = Math.max(BENCH_H + 2, zt + 6 - hangLen - eSide * 0.7);
          ew.position.set(hx, Y(wz), midY);
          for (const r of ropes) { live.remove(r); (r as THREE.Mesh).geometry.dispose(); }
          ropes = [ropeBetween(v(ax, az, midY), tan), ropeBetween(v(hx, pc[1], midY), v(hx, wz + eSide * 0.7 + 2.5, midY), M.red)];
          live.add(...ropes);
        };
        break;
      }
      case "pulley-block": {
        const n = vals.strands!;
        const cx = 160, gap = 10, span = (n - 1) * gap, beamZ = 190;
        for (const px of [40, 280]) live.add(box(12, beamZ - BENCH_H, 12, M.oak, px, Y((BENCH_H + beamZ) / 2), midY, 1));
        live.add(box(264, 10, 16, M.oak, 160, Y(beamZ + 5), midY, 1.2));
        const rTop = Math.max(10, span / 2 + 7);
        const topZ = beamZ - 18 - rTop;
        const rBot = Math.max(9, span / 2 + 6);
        live.add(ropeBetween(v(cx, beamZ, midY), v(cx, topZ + rTop + 4, midY)));
        live.add(tagAll(group(discZ(cx, topZ, midY - 6, midY + 6, rTop, M.brass), discZ(cx, topZ, midY + 6, midY + 8, 3, M.lit, 16)), "pulley"));
        const lower = new THREE.Group();
        const loadW = weight(34, `${loadN} N`);
        if (n >= 2) {
          lower.add(tagAll(group(discZ(0, 0, midY - 6, midY + 6, rBot, M.brass), discZ(0, 0, midY + 6, midY + 8, 3, M.lit, 16)), "pulley"));
          lower.add(ropeBetween(v(0, -rBot, midY), v(0, -rBot - 10, midY)));
          loadW.position.set(0, Y(-rBot - 10 - 24 - 2.5), midY);
          lower.add(loadW);
        } else {
          loadW.position.set(0, 0, midY);
          lower.add(loadW);
        }
        live.add(lower);
        const freeX = cx + rTop;
        const handle = cyl(3.5, 0, 12, M.red, 20);
        live.add(tagAll(handle, "handle"));
        let ropes: THREE.Object3D[] = [];
        apply = (st) => {
          const lift = st.phase * 50;
          const botZ = BENCH_H + lift + 24 + 10 + rBot + 2.5;
          if (n >= 2) lower.position.set(cx, botZ, 0);
          else lower.position.set(cx - span / 2, Y(BENCH_H + lift), 0);
          const pullZ = Math.max(BENCH_H + 18, 120 - lift * n * 0.5);
          handle.position.set(freeX, Y(pullZ - 12) + 6, midY);
          for (const r of ropes) { live.remove(r); (r as THREE.Mesh).geometry.dispose(); }
          ropes = [];
          for (let i = 0; i < n; i++) {
            const x = cx - span / 2 + i * gap;
            ropes.push(ropeBetween(v(x, topZ, midY), v(x, n === 1 ? BENCH_H + lift + 24 + 2.5 : botZ, midY), M.rope, 0.8));
          }
          ropes.push(ropeBetween(v(freeX, topZ, midY), v(freeX, pullZ, midY), M.red, 0.9));
          live.add(...ropes);
        };
        break;
      }
      case "wheel-axle": {
        const Rw = vals.wheel!, r = vals.axle!;
        const k = Math.min(1.4, 80 / Rw);
        const cx = 150, zc = 112;
        const rr = r * k, RR = Rw * k;
        for (const y of [midY - 30, midY + 22]) live.add(box(14, zc + 8 - BENCH_H, 8, M.oak, cx, Y((BENCH_H + zc + 8) / 2), y + 4, 1));
        live.add(discZ(cx, zc, midY - 36, midY + 42, 3, M.steel, 16));
        const turn = new THREE.Group();
        turn.position.set(cx, Y(zc), 0);
        const drum = discZ(0, 0, midY - 18, midY + 16, rr, M.oak); drum.position.y = 0;
        turn.add(tagAll(drum, "drum"));
        for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; const rib = box(0.6, 0.6, 33, M.walnut, Math.cos(a) * rr, Math.sin(a) * rr, midY - 1, 0.1); turn.add(rib); }
        const wheel = ringZ(0, 0, midY + 30, midY + 34, RR - 3, RR, M.brass); wheel.position.y = 0;
        turn.add(tagAll(wheel, "wheel"));
        for (let i = 0; i < 4; i++) {
          const a = (i * TAU) / 4;
          const sp = box(RR - 6, 2, 3, M.brassDark, Math.cos(a) * (RR / 2), Math.sin(a) * (RR / 2), midY + 32, 0.3);
          sp.rotation.z = a; turn.add(sp);
        }
        const h = cyl(2.6, 0, 14, M.red, 16); h.rotation.x = Math.PI / 2; h.position.set(RR - 1.5, 0, midY + 34 + 7);
        turn.add(tagAll(h, "handle"));
        live.add(turn);
        const w = weight(30, `${loadN} N`);
        live.add(w);
        let ropeO: THREE.Object3D | null = null;
        apply = (st) => {
          const a = st.phase * Math.PI * 4;
          turn.rotation.z = a;
          const boxZ = BENCH_H + Math.min(zc - rr - 40, st.phase * rr * Math.PI * 4 * 0.25);
          w.position.set(cx + rr, Y(boxZ), midY);
          if (ropeO) { live.remove(ropeO); (ropeO as THREE.Mesh).geometry.dispose(); }
          ropeO = ropeBetween(v(cx + rr, zc, midY), v(cx + rr, boxZ + 21 + 2.5, midY));
          live.add(ropeO);
        };
        break;
      }
      case "flywheel": {
        const mass = vals.mass!;
        const cx = 160, zc = 92, R = 70;
        const rimW = 3 + mass * 0.5;
        for (const y of [midY - 34, midY + 26]) live.add(box(16, zc + 8 - BENCH_H, 8, M.oak, cx, Y((BENCH_H + zc + 8) / 2), y + 4, 1));
        live.add(discZ(cx, zc, midY - 40, midY + 34, 3.5, M.steel, 16));
        const turn = new THREE.Group();
        turn.position.set(cx, Y(zc), 0);
        const rim = ringZ(0, 0, midY - 6, midY + 6, R - rimW, R, M.iron); rim.position.y = 0;
        turn.add(tagAll(rim, "flywheel"));
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6;
          const sp = box(R - rimW - 9, 4, 6, M.iron, Math.cos(a) * (9 + (R - rimW - 9) / 2), Math.sin(a) * (9 + (R - rimW - 9) / 2), midY, 0.5);
          sp.rotation.z = a; turn.add(sp);
        }
        const hub = discZ(0, 0, midY - 8, midY + 8, 9, M.brass); hub.position.y = 0;
        turn.add(hub, box(rimW, 1.2, 0.6, M.brass, R - rimW / 2, 0, midY + 6.2, 0.1));
        live.add(turn);
        apply = (st) => { turn.rotation.z = st.angle; };
        break;
      }
      case "bow-drill": {
        const r = vals.spindle!;
        const sr = Math.max(2.5, r * 0.35);
        const cx = 160, cy = midY;
        live.add(tagAll(box(120, 8, 32, M.oak, cx, Y(BENCH_H + 4), cy, 1.2), "hearth"));
        for (const dx of [-30, 30]) live.add(cyl(4, Y(BENCH_H + 8) - 0.3, 0.6, M.hole, 18, cx + dx, cy));
        const z0 = BENCH_H + 8, z1 = 96, zb = 56;
        const spindle = new THREE.Group();
        spindle.position.set(cx, 0, cy);
        spindle.add(tagAll(cyl(sr, Y(z0), z1 - z0, M.oak, 20), "spindle"));
        for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; spindle.add(box(0.5, z1 - z0 - 4, 0.5, M.walnut, Math.cos(a) * sr, Y((z0 + z1) / 2), Math.sin(a) * sr, 0.1)); }
        live.add(spindle);
        live.add(tagAll(box(28, 10, 20, M.iron, cx, Y(z1 + 5), cy, 3), "cap"));
        const bow = new THREE.Group();
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(-110 + 220 * u, Y(zb), cy + 34 - Math.sin(u * Math.PI) * 26 + 1.5)); }
        const bowMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 2.2, 10), M.oak);
        bowMesh.castShadow = true;
        bow.add(tagAll(bowMesh, "bow"));
        live.add(bow);
        let str: THREE.Object3D[] = [];
        apply = (st) => {
          const off = Math.sin(st.strokeT * TAU) * 60;
          bow.position.x = cx + off;
          spindle.rotation.y = -st.angle;
          for (const o of str) { live.remove(o); (o as THREE.Mesh).geometry.dispose(); }
          const bx0 = cx - 110 + off, bx1 = cx + 110 + off;
          str = [ropeBetween(v(bx0 + 2, zb, cy + 34), v(cx - sr, zb, cy + 2), M.red, 1.1), ropeBetween(v(cx - sr, zb, cy + 2), v(cx + sr, zb, cy - 2), M.red, 1.1), ropeBetween(v(cx + sr, zb, cy - 2), v(bx1 - 2, zb, cy + 34), M.red, 1.1)];
          live.add(...str);
        };
        break;
      }
    }
  };

  return {
    root,
    center: new THREE.Vector3(160, kind === "pulley-block" ? 90 : 50, midY),
    size: new THREE.Vector3(320, kind === "pulley-block" ? 200 : 140, 96),
    pickables,
    update(vals, st) {
      const k = JSON.stringify(vals);
      if (k !== key) { key = k; rebuild(vals); }
      apply(st);
    },
    dispose() { root.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); },
  };
}
