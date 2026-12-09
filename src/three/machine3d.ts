// Düzenek modelinden (Machine) gerçek 3B sahne: pirinç dişliler, çelik miller, ceviz taban.
// Geometri bir kez kurulur; her karede yalnız dönme ve konum değişir.
import {
  type Machine, type Element, type Axle,
  MODULE, WORM_R, GENEVA_PIN, pitchRadius, beltRadius, pendulumPeriod,
} from "../engine/model";
import { type Solution, digitOf } from "../engine/solve";
import { boundsOf } from "../workshop/render";
import { gearOutline, sawOutline, barRing, genevaOutline, tangents, BASE_H, TH, LZ } from "../figures/iso-machine";
import { THREE, M, mat, box, cyl, group, shapeOf, circlePts, slab, paint, decal, rod, type Flat } from "./kit3d";

const TAU = Math.PI * 2;

export interface Machine3D {
  root: THREE.Group;
  /** Düzenek tabanının merkezi ve boyutu (kamera için). */
  center: THREE.Vector3;
  size: THREE.Vector3;
  /** Fareyle seçilebilen parçalar; userData.part = parça türü. */
  pickables: THREE.Object3D[];
  update(s: Solution, t: number, explode: number): void;
  dispose(): void;
}

interface Live { apply(s: Solution, t: number): void }

export function buildMachine3D(m: Machine, label = ""): Machine3D {
  const root = new THREE.Group();
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  const b = boundsOf(m, 26);
  const W = b.x1 - b.x0, D = b.y1 - b.y0;
  const cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
  const lives: Live[] = [];
  const layers = [0, 1, 2].map(() => new THREE.Group());
  layers.forEach((g) => root.add(g));
  const pickables: THREE.Object3D[] = [];
  const accent = m.axles.find((a) => a.output)?.id ?? m.axles.find((a) => a.driver)?.id;
  const tagPart = (o: THREE.Object3D, part: string, id: string) => {
    o.traverse((c) => { c.userData.part = part; c.userData.id = id; });
    pickables.push(o);
    return o;
  };

  // ---------- taban: ceviz tahta, pirinç ayaklar, delik ızgarası, cetvel, etiket ----------
  const base = group();
  base.add(box(W, BASE_H, D, M.walnut, cx, BASE_H / 2 + 4, cz, 2.2));
  for (const [x, z] of [[b.x0 + 12, b.y0 + 12], [b.x1 - 12, b.y0 + 12], [b.x0 + 12, b.y1 - 12], [b.x1 - 12, b.y1 - 12]] as Flat[]) {
    base.add(cyl(6, 0, 4, M.brassDark, 28, x, z));
    base.add(cyl(1.6, BASE_H + 4, 0.5, M.brass, 16, x, z));
  }
  // delik ızgarası (pegboard)
  const gx0 = Math.ceil((b.x0 + 14) / 15) * 15, gz0 = Math.ceil((b.y0 + 14) / 15) * 15;
  const holes: Flat[] = [];
  for (let x = gx0; x <= b.x1 - 14; x += 15) for (let z = gz0; z <= b.y1 - 24; z += 15) {
    if (m.axles.some((a) => Math.hypot(a.x - x, a.y - z) < 8)) continue;
    holes.push([x, z]);
  }
  if (holes.length) {
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.1, 0.4, 12), M.hole, holes.length);
    const mx = new THREE.Matrix4();
    holes.forEach(([x, z], i) => { mx.makeTranslation(x, BASE_H + 4.01, z); im.setMatrixAt(i, mx); });
    im.receiveShadow = true;
    base.add(im);
  }
  // pirinç cetvel
  const rulerW = W - 24;
  const rulerTex = paint(1024, 48, (g, w, h) => {
    g.fillStyle = "#b8913f"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3b2a10"; g.fillStyle = "#3b2a10"; g.font = "600 18px system-ui, sans-serif"; g.textAlign = "center";
    const n = Math.floor(rulerW / 5);
    for (let i = 0; i <= n; i++) {
      const x = 6 + (i / n) * (w - 12);
      const major = i % 10 === 0;
      g.lineWidth = major ? 2.4 : 1.4;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, major ? 26 : i % 5 === 0 ? 18 : 11); g.stroke();
      if (major && i) g.fillText(String(i * 5), x, 44);
    }
  });
  base.add(box(rulerW, 0.8, 7, M.brass, cx, BASE_H + 4.4, b.y1 - 6, 0.3));
  base.add(decal(rulerW, 7, rulerTex, BASE_H + 4.82, cx, b.y1 - 6, { metalness: 0.6, roughness: 0.4 }));
  // etiket plakası
  if (label) {
    const tex = paint(512, 160, (g, w, h) => {
      g.fillStyle = "#c7a356"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#5a4319"; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = "#2d2109"; g.textAlign = "center"; g.textBaseline = "middle";
      let size = 52; g.font = `700 ${size}px Georgia, serif`;
      while (g.measureText(label).width > w - 60 && size > 18) { size -= 2; g.font = `700 ${size}px Georgia, serif`; }
      g.fillText(label, w / 2, h / 2 + 2);
    });
    const lw = Math.min(70, W * 0.35), lx = b.x1 - lw / 2 - 12, lz = b.y0 + 13;
    base.add(box(lw, 1, lw * 0.31, M.brass, lx, BASE_H + 4.5, lz, 0.3));
    base.add(decal(lw * 0.98, lw * 0.3, tex, BASE_H + 5.02, lx, lz, { metalness: 0.5, roughness: 0.35 }));
  }
  root.add(base);
  const Y = (z: number) => z + 4; // düzenek z → dünya y (taban ayaklar üstünde)

  // ---------- miller ----------
  for (const a of m.axles) {
    const els = m.elements.filter((e) => e.axle === a.id && e.kind !== "rack" && e.kind !== "worm");
    if (!els.length && !a.driver) continue;
    const top = els.length ? LZ(Math.max(...els.map((e) => e.layer))) + TH + 2.5 : BASE_H + 14;
    const post = group(
      cyl(5.2, Y(BASE_H), 2.5, M.brassDark, 28, a.x, a.y),
      cyl(2.4, Y(BASE_H), top - BASE_H, M.steel, 20, a.x, a.y),
    );
    if (a.driver || a.output) {
      const isAccent = a.id === accent;
      post.add(cyl(3.4, Y(top), 3, isAccent ? M.lit : M.brass, 24, a.x, a.y));
    }
    tagPart(post, "axle", a.id);
    root.add(post);
  }

  // ---------- parçalar ----------
  for (const e of m.elements) {
    const A = ax.get(e.axle)!;
    const obj = elementOf(e, A);
    if (obj) layers[Math.max(0, Math.min(2, e.layer))]!.add(obj);
  }

  function elementOf(e: Element, A: Axle): THREE.Object3D | null {
    const z = LZ(e.layer);
    const y0 = Y(z);
    const spin = new THREE.Group(); // mil ekseni etrafında döner
    const holder = group(spin);
    holder.position.set(A.x, 0, A.y);
    const isLit = A.id === accent && e.layer === Math.max(...m.elements.filter((x) => x.axle === A.id).map((x) => x.layer));
    const turn = (s: Solution, t: number) => { spin.rotation.y = -s.angle(A.id, t); };
    const jamRing = cyl(4.2, y0 + TH, 0.6, M.jam, 24);
    jamRing.visible = false;
    holder.add(jamRing);
    const jamCheck = (s: Solution) => { jamRing.visible = s.jammed(A.id); };
    switch (e.kind) {
      case "gear": {
        const teeth = e.teeth ?? 20;
        const r = pitchRadius(teeth);
        const rim = r - 1.25 * MODULE - 3;
        const holes: Flat[][] = [circlePts(2.5, 20)];
        if (rim > 12) {
          const web = 8;
          const n = Math.max(4, Math.min(8, Math.floor((Math.PI * (rim + web) / 2) / ((rim - web) / 2 + 4))));
          for (let k = 0; k < n; k++) {
            const a = ((k + 0.5) * TAU) / n;
            const hr = Math.min((rim - web) / 2 - 1, ((rim + web) / 2) * 0.3);
            holes.push(circlePts(hr, 24, Math.cos(a) * (rim + web) / 2, Math.sin(a) * (rim + web) / 2));
          }
        }
        const body = slab(shapeOf(gearOutline([0, 0], teeth, 0), holes), y0, TH, isLit ? M.brass : M.brass, 0.3, 6);
        spin.add(body, cyl(5, y0 + TH, 2, M.brassDark, 24));
        // sayılabilir dişler için ince bir işaret çizgisi
        spin.add(box(Math.max(4, r - 8), 0.3, 1.2, M.brassDark, (r - 8) / 2 + 4, y0 + TH + 0.05, 0, 0.1));
        lives.push({ apply: (s, t) => { turn(s, t); jamCheck(s); } });
        break;
      }
      case "pulley":
      case "drum": {
        const r = e.radius ?? 20;
        const coreH = TH - 3;
        const wood = e.kind === "drum" ? M.oak : M.iron;
        spin.add(cyl(r + 2, y0, 1.5, M.brass, 48), cyl(r, y0 + 1.5, coreH, wood, 48), cyl(r + 2, y0 + 1.5 + coreH, 1.5, M.brass, 48));
        spin.add(cyl(4.5, y0 + TH, 2.5, M.brassDark, 24));
        if (r > 14) for (let k = 0; k < 4; k++) {
          const s = box(r - 8, 0.6, 2, M.brassDark, 0, y0 + TH + 0.3, 0, 0.2);
          s.position.x = Math.cos((k * TAU) / 4) * (r / 2 + 1); s.position.z = Math.sin((k * TAU) / 4) * (r / 2 + 1);
          s.rotation.y = -(k * TAU) / 4;
          spin.add(s);
        }
        if (e.kind === "drum") {
          const rx = r + 1;
          const yr = y0 + 1.5 + coreH / 2;
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1, 8), M.rope);
          rope.castShadow = true;
          const weight = group(box(14, 10, 12, M.iron, 0, Y(BASE_H) + 5, 0, 1.2), cyl(1.4, Y(BASE_H) + 10, 2.5, M.steel, 12));
          tagPart(weight, "weight", e.id);
          holder.add(rope, weight);
          lives.push({
            apply: (s, t) => {
              turn(s, t);
              const len = Math.max(10, Math.min(160, 50 + s.linear(e.id, t)));
              rope.scale.y = len; rope.rotation.x = Math.PI / 2; rope.position.set(rx, yr, len / 2);
              weight.position.set(rx, 0, len + 6);
            },
          });
        } else lives.push({ apply: turn });
        break;
      }
      case "arm": {
        const L = e.length ?? 40;
        spin.add(slab(shapeOf(barRing([0, 0], [L, 0], 7)), y0 + 1, 3.5, M.steel, 0.4, 8));
        spin.add(cyl(1.8, y0 + 4.5, 2, M.steel, 16, L, 0));
        const knob = cyl(3.4, y0 + 6.5, 10, A.driver ? M.red : M.oak, 24, L, 0, 3);
        spin.add(knob);
        lives.push({ apply: turn });
        break;
      }
      case "cam": {
        const lift = e.lift ?? 10;
        const ecc = lift / 2;
        const rr = 12 + ecc;
        spin.add(slab(shapeOf(circlePts(rr, 48, ecc, 0), [circlePts(2.6, 16)]), y0, TH, M.steel, 0.4));
        // izleyici: kılavuz, çubuk, pabuç
        const guide = box(14, Y(z + 6) - Y(BASE_H), 5, M.iron, 0, (Y(BASE_H) + Y(z + 6)) / 2, -rr - 23.5, 0.6);
        const follower = group(box(4, 4, 34, M.steel, 0, y0 + 3, -17, 0.4), box(16, 7, 6, M.brass, 0, y0 + 3.5, -37, 0.8));
        holder.add(guide, follower);
        tagPart(follower, "follower", e.id);
        lives.push({
          apply: (s, t) => {
            const th = s.angle(A.id, t);
            spin.rotation.y = -th;
            follower.position.z = ecc * Math.sin(th) - rr;
          },
        });
        break;
      }
      case "counter": {
        const R = 20, H = TH + 3;
        const dial = paint(512, 512, (g, w) => {
          g.fillStyle = "#e8e1cc"; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, TAU); g.fill();
          g.fillStyle = "#1d1a14"; g.strokeStyle = "#1d1a14"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 64px Georgia, serif";
          for (let k = 0; k < 10; k++) {
            const a = -Math.PI / 2 + ((k + 0.5) * TAU) / 10;
            g.fillText(String(k), w / 2 + Math.cos(a) * w * 0.34, w / 2 + Math.sin(a) * w * 0.34);
            const b2 = -Math.PI / 2 + (k * TAU) / 10;
            g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 + Math.cos(b2) * w * 0.44, w / 2 + Math.sin(b2) * w * 0.44); g.lineTo(w / 2 + Math.cos(b2) * w * 0.5, w / 2 + Math.sin(b2) * w * 0.5); g.stroke();
          }
        });
        spin.add(cyl(R, y0, H, M.brass, 56), decal(R * 2 - 1, R * 2 - 1, dial, y0 + H + 0.02));
        // sabit pencere ve rakam
        const win = document.createElement("canvas"); win.width = 128; win.height = 128;
        const wtex = new THREE.CanvasTexture(win); wtex.colorSpace = THREE.SRGBColorSpace;
        let shown = -1;
        const drawWin = (d: number) => {
          const g = win.getContext("2d")!;
          g.fillStyle = "#111"; g.fillRect(0, 0, 128, 128);
          g.fillStyle = "#f3c969"; g.font = "700 96px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(String(d), 64, 70); wtex.needsUpdate = true;
        };
        const plate = group(box(12, Y(z + H + 1) - Y(BASE_H), 10, M.brassDark, 0, (Y(BASE_H) + Y(z + H + 1)) / 2, -R - 6, 0.6), decal(9, 8, wtex, Y(z + H + 1) + 0.03, 0, -R - 6, { emissive: 0xffb43a, emissiveIntensity: 0.25 }));
        holder.add(plate);
        lives.push({
          apply: (s, t) => {
            const th = s.angle(A.id, t);
            spin.rotation.y = th;
            const d = digitOf(th);
            if (d !== shown) { shown = d; drawWin(d); }
          },
        });
        break;
      }
      case "ratchet": {
        spin.add(slab(shapeOf(sawOutline([0, 0], e.teeth ?? 12, 0, 20, 4), [circlePts(2.6, 16)]), y0, TH, M.steel, 0.3, 4));
        const dir = A.reverse ? -1 : 1;
        const piv: Flat = [26, -14 * dir], tip: Flat = [18, -3 * dir];
        holder.add(cyl(2.4, Y(BASE_H), z + TH + 2 - BASE_H, M.iron, 18, piv[0], piv[1]));
        holder.add(slab(shapeOf(barRing(piv, tip, 4)), y0 + 1, 4, M.blued, 0.3, 6));
        lives.push({ apply: (s, t) => { turn(s, t); jamCheck(s); } });
        break;
      }
      case "geneva-drive": {
        spin.add(cyl(GENEVA_PIN - 6, y0, TH, M.steel, 40));
        spin.add(slab(shapeOf(barRing([0, 0], [GENEVA_PIN, 0], 6)), y0 + TH - 0.5, 2, M.brass, 0.3, 6));
        spin.add(cyl(2.2, y0, TH + 3, M.lit, 18, GENEVA_PIN, 0));
        lives.push({ apply: turn });
        break;
      }
      case "geneva-wheel": {
        spin.add(slab(shapeOf(genevaOutline([0, 0], 0), [circlePts(2.6, 16)]), y0, TH, M.brass, 0.3, 8));
        lives.push({ apply: (s, t) => { turn(s, t); jamCheck(s); } });
        break;
      }
      case "worm": {
        const L = 40;
        const yc = y0 + TH / 2;
        const axis = new THREE.Group(); // x ekseni boyunca
        axis.position.y = yc;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, L + 24, 16), M.steel);
        shaft.rotation.z = Math.PI / 2; shaft.castShadow = true;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(WORM_R - 1.2, WORM_R - 1.2, L, 32), M.steel);
        core.rotation.z = Math.PI / 2; core.castShadow = true;
        const pitch = Math.PI * MODULE;
        const pts: THREE.Vector3[] = [];
        const turns = L / pitch;
        for (let i = 0; i <= turns * 48; i++) {
          const a = (i / 48) * TAU;
          pts.push(new THREE.Vector3(-L / 2 + (i / 48) * pitch, Math.cos(a) * (WORM_R - 0.6), Math.sin(a) * (WORM_R - 0.6)));
        }
        const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.ceil(turns * 48), 1.1, 8), M.steel);
        thread.castShadow = true;
        const spinX = group(core, thread);
        axis.add(shaft, spinX);
        holder.add(axis);
        for (const x0 of [-L / 2 - 10, L / 2 + 4]) {
          holder.add(box(6, yc + 4 - Y(BASE_H), 10, M.iron, x0 + 3, (Y(BASE_H) + yc + 4) / 2, 0, 0.6));
        }
        lives.push({ apply: (s, t) => { spinX.rotation.x = s.angle(A.id, t); } });
        tagPart(holder, e.kind, e.id);
        return holder;
      }
      case "rack": {
        const L = e.length ?? 120;
        const pitch = Math.PI * MODULE;
        const pts: Flat[] = [[-L / 2, 8]];
        for (let x = 0; x < L - pitch * 0.9; x += pitch) {
          pts.push([-L / 2 + x, 1.9], [-L / 2 + x + pitch * 0.2, -MODULE], [-L / 2 + x + pitch * 0.45, -MODULE], [-L / 2 + x + pitch * 0.65, 1.9]);
        }
        pts.push([L / 2, 1.9], [L / 2, 8]);
        const bar = slab(shapeOf(pts.slice().reverse()), y0, TH, M.brass, 0.3, 4);
        const slide = group(bar);
        tagPart(slide, "rack", e.id);
        holder.add(box(2 * L, z - BASE_H, 5, M.iron, 0, (Y(BASE_H) + y0) / 2, 11, 0.5), slide);
        lives.push({ apply: (s, t) => { slide.position.x = Math.max(-L, Math.min(L, s.linear(e.id, t))); } });
        return holder;
      }
      case "escapement": {
        const zt = e.teeth ?? 30;
        const R = pitchRadius(zt) * 0.8;
        spin.add(slab(shapeOf(sawOutline([0, 0], zt, 0, R, 3, 0.3), [circlePts(2.6, 16)]), y0, TH, M.brass, 0.25, 4));
        const dl = A.driver?.kind === "escapement" ? A.driver : { length: 994 };
        const T = pendulumPeriod(dl.length);
        const Lp = Math.min(150, 40 + dl.length / 12);
        const piv: Flat = [0, -R - 8];
        const yp = Y(z + TH + 3);
        holder.add(cyl(3, Y(BASE_H), yp + 2 - Y(BASE_H), M.iron, 18, piv[0], piv[1]));
        const pend = new THREE.Group();
        pend.position.set(piv[0], 0, piv[1]);
        pend.add(slab(shapeOf(barRing([0, 0], [0, Lp], 2.4)), yp, 1.6, M.steel, 0.2, 6));
        pend.add(cyl(7, yp - 2, 5, M.brass, 36, 0, Lp));
        pend.add(slab(shapeOf(barRing([0, 0], [-12, 8], 3)), y0 + 1, 3, M.blued, 0.2, 6), slab(shapeOf(barRing([0, 0], [12, 8], 3)), y0 + 1, 3, M.blued, 0.2, 6));
        tagPart(pend, "pendulum", e.id);
        holder.add(pend);
        lives.push({ apply: (s, t) => { turn(s, t); pend.rotation.y = -0.18 * Math.sin((TAU * t) / T); } });
        break;
      }
    }
    tagPart(spin, e.kind, e.id);
    return holder;
  }

  // ---------- kayışlar ----------
  const byId = new Map(m.elements.map((e) => [e.id, e]));
  for (const bl of m.belts) {
    const ea = byId.get(bl.a), eb = byId.get(bl.b);
    if (!ea || !eb) continue;
    const A = ax.get(ea.axle)!, B = ax.get(eb.axle)!;
    const yb = Y(LZ(ea.layer) + TH / 2);
    const belt = group();
    for (const [p1, p2] of tangents(A.x, A.y, beltRadius(ea) + 1, B.x, B.y, beltRadius(eb) + 1, !!bl.crossed)) {
      const a = new THREE.Vector3(p1[0], yb, p1[1]), c = new THREE.Vector3(p2[0], yb, p2[1]);
      const len = a.distanceTo(c);
      const strip = box(len, 2.8, 1, M.leather, 0, 0, 0, 0.3);
      strip.position.copy(a).add(c).multiplyScalar(0.5);
      strip.rotation.y = -Math.atan2(c.z - a.z, c.x - a.x);
      belt.add(strip);
    }
    for (const [E, X] of [[ea, A], [eb, B]] as const) {
      const r = beltRadius(E) + 1;
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.8, 48, 1, true), M.leather);
      wrap.position.set(X.x, yb, X.y);
      belt.add(wrap);
    }
    tagPart(belt, "belt", bl.id);
    layers[Math.max(0, Math.min(2, ea.layer))]!.add(belt);
  }

  const size = new THREE.Vector3(W, 60, D);
  const center = new THREE.Vector3(cx, 20, cz);
  return {
    root, center, size, pickables,
    update(s, t, explode) {
      for (const l of lives) l.apply(s, t);
      layers.forEach((g, i) => { g.position.y = explode * (12 + i * 22); });
    },
    dispose() {
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mm = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mm && !Object.values(M).includes(mm)) { mm.map?.dispose(); mm.dispose(); }
      });
    },
  };
}

export { mat, rod };
