// Başyapıt figürlerinin 3B modelleri (ibmpc müze kiti tarzı): Pascaline, Fark Makinesi,
// kademeli tambur, Antikythera, güneyi gösteren araba, integratör, fuze, Jacquard, müzik kutusu,
// Kelvin gelgit makinesi. Her model, 2B aracın yayınladığı durumdan (Live) beslenir.
import { THREE, M, mat, box, cyl, group, shapeOf, circlePts, slab, paint, decal, rod, type Flat } from "./kit3d";
import { weave, tideLevel, TIDE, sarosGlyph } from "../engine/masterpieces";
import type { Masterpiece } from "../widgets/masterpiece";

export type Live = Record<string, unknown> & { read?: string };

export interface MasterModel {
  root: THREE.Group;
  center: THREE.Vector3;
  size: THREE.Vector3;
  pickables: THREE.Object3D[];
  /** Yeni durum ve geçen süre; bir şey hareket ettiyse true. */
  apply(s: Live, dt: number): boolean;
  /** İçini aç: 0 kapalı, 1 açık. */
  explode(e: number): void;
  dispose(): void;
}

const TAU = Math.PI * 2;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tag = <T extends THREE.Object3D>(o: T, part: string, list: THREE.Object3D[]) => {
  o.traverse((k) => { k.userData.part = part; });
  list.push(o);
  return o;
};
/** Üstel izleme; hedefe vardıysa false. */
const follow = (cur: number, goal: number, dt: number, k = 9) => {
  const d = goal - cur;
  if (Math.abs(d) < 1e-4) return { v: goal, moving: false };
  return { v: cur + d * Math.min(1, dt * k), moving: true };
};

/* ---------- ortak parçalar ---------- */

const ENGRAVE = "#e9e1c8";
const digitTex: THREE.Texture[] = [];
/** 0–9 rakam pulu (pencere içi). */
function digitMap(d: number) {
  return (digitTex[d] ??= paint(64, 80, (g, w, h) => {
    g.fillStyle = "#efe7cf"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1b1612"; g.font = "700 60px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(d), w / 2, h / 2 + 4);
  }));
}
let wheelTexCache: THREE.Texture | null = null;
/** Silindir yüzüne sarılan 0–9 bant (sayı tekerleği). */
function wheelBand() {
  return (wheelTexCache ??= paint(640, 64, (g, w, h) => {
    g.fillStyle = "#d9c08a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a1d10"; g.font = "700 44px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let d = 0; d < 10; d++) {
      g.fillText(String(d), ((d + 0.5) * w) / 10, h / 2 + 3);
      g.fillStyle = "rgba(60,40,20,.5)"; g.fillRect((d * w) / 10, 0, 2, h); g.fillStyle = "#2a1d10";
    }
  }));
}
/** Yanında rakamlar yazılı sayı tekerleği; dikey eksen. rotation.y = digitAngle(d). */
function figureWheel(r: number, h: number) {
  const side = new THREE.MeshStandardMaterial({ map: wheelBand(), roughness: 0.4, metalness: 0.5 });
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), [side, M.brass, M.brass]);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
const digitAngle = (d: number) => -((d + 0.5) * TAU) / 10;

/** Pirinç dişli: düz çark, merkez dikey. */
function spurGear(r: number, teeth: number, h: number, m: THREE.Material, y0 = 0, hub = 0.3) {
  const pts: Flat[] = [];
  const md = (TAU * r) / teeth / Math.PI;
  for (let k = 0; k < teeth; k++) {
    const a = (k * TAU) / teeth, p = TAU / teeth;
    for (const [rr, f] of [[r - 1.1 * md, -0.5], [r - 1.1 * md, -0.28], [r + md, -0.14], [r + md, 0.14], [r - 1.1 * md, 0.28]] as const)
      pts.push([rr * Math.cos(a + f * p), rr * Math.sin(a + f * p)]);
  }
  const holes = r > 14 ? [circlePts(r * hub, 20)] : [];
  const g = group(slab(shapeOf(pts, holes), y0, h, m, 0.25, 4));
  if (r > 14) g.add(cyl(r * hub + 0.2, y0 - 0.5, h + 1, M.steel, 20));
  return g;
}

/** Ceviz kaide + pirinç ayaklar + isim levhası; üst yüzey y = h. */
function plinth(w: number, d: number, h: number, label: string, x = 0, z = 0) {
  const g = group(box(w, h, d, M.walnut, x, h / 2, z, 2.5));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(4, -0.5, 2, M.brassDark, 16, x + sx * (w / 2 - 8), z + sz * (d / 2 - 8)));
  const tex = paint(512, 64, (c, W, H) => {
    c.fillStyle = "#b8923f"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#7d6128"; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8);
    c.fillStyle = "#3a2a10"; c.font = "600 30px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 2);
  });
  const lw = Math.min(110, w * 0.5);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw / 8), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.6 }));
  plate.position.set(x, h / 2, z + d / 2 + 0.2);
  g.add(plate);
  return g;
}

/** Ön yüze (+Z) bakan düz levha. */
function face(w: number, h: number, tex: THREE.Texture, x: number, y: number, z: number, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, ...o }));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

/** Krank: yatay eksen (X boyunca), kol ve tutamak; grup döner (rotation.x). */
function crankX(len: number, m: THREE.Material = M.steel) {
  const g = new THREE.Group();
  const arm = box(4, len, 3, m, 0, len / 2, 0, 1);
  const knob = rod(v3(0, len, 0), v3(12, len, 0), 2.6, M.walnut, 14);
  g.add(arm, knob, rod(v3(-4, 0, 0), v3(2, 0, 0), 3.4, M.brassDark, 16));
  return g;
}

/** İçini aç: her nesne grubu kendi yönünde e kadar kayar. Nesneler bulundukları ebeveyn içinde bir ara gruba alınır. */
function exploder(spec: [THREE.Vector3, THREE.Object3D[]][]) {
  const gs = spec.filter(([, objs]) => objs.length && objs[0]!.parent).map(([dir, objs]) => {
    const g = new THREE.Group();
    objs[0]!.parent!.add(g);
    for (const o of objs) g.add(o);
    return { g, dir };
  });
  return (e: number) => { for (const { g, dir } of gs) g.position.copy(dir).multiplyScalar(e); };
}

const disposeAll = (root: THREE.Object3D) => root.traverse((o) => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  m.geometry.dispose();
  for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
    const mm = x as THREE.MeshStandardMaterial;
    if (Object.values(M).includes(mm)) continue;
    if (mm.map && !digitTex.includes(mm.map) && mm.map !== wheelTexCache) mm.map.dispose();
    mm.dispose();
  }
});

/* ---------- Pascaline ---------- */

function pascaline(label: string): MasterModel {
  const N = 4, pick: THREE.Object3D[] = [];
  const root = group(plinth(260, 120, 10, label));
  const caseY = 10, caseH = 34;
  root.add(box(232, caseH, 92, M.brass, 0, caseY + caseH / 2, 0, 3));
  root.add(box(236, 3, 96, M.brassDark, 0, caseY + caseH + 1, 0, 1));
  const topY = caseY + caseH + 2.5;
  const X = (i: number) => 78 - i * 52; // i = 0 birler (sağda)
  const wheels: THREE.Group[] = [], wins: THREE.Mesh[] = [], sauts: THREE.Group[] = [];
  const acc = [0, 0, 0, 0], shown = [0, 0, 0, 0], last = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    // Pencere şeridi (arka) ve rakam pulu
    const fr = box(30, 6, 24, M.brassDark, X(i), topY + 3, -32, 1.2);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(14, 17), new THREE.MeshStandardMaterial({ map: digitMap(0), roughness: 0.5 }));
    win.rotation.x = -Math.PI / 2; win.position.set(X(i), topY + 6.1, -32);
    wins.push(win);
    root.add(fr, win);
    // Kadranlı tekerlek ve teller
    const dial = paint(256, 256, (g, w) => {
      g.fillStyle = "#c9a14a"; g.fillRect(0, 0, w, w);
      g.fillStyle = "#3a2a10"; g.font = "700 26px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let d = 0; d < 10; d++) { const a = (d * TAU) / 10 - Math.PI / 2; g.fillText(String(d), w / 2 + Math.cos(a) * 104, w / 2 + Math.sin(a) * 104); }
      g.strokeStyle = "#6b5220"; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, 88, 0, TAU); g.stroke();
    });
    root.add(decal(52, 52, dial, topY + 0.2, X(i), 12));
    const wg = new THREE.Group();
    wg.position.set(X(i), topY, 12);
    wg.add(cyl(19, 0.4, 2.2, M.brassDark, 40), cyl(4, 0.4, 6, M.steel, 20));
    for (let k = 0; k < 10; k++) {
      const a = (k * TAU) / 10;
      wg.add(rod(v3(0, 2.6, 0), v3(Math.cos(a) * 17, 2.6, Math.sin(a) * 17), 0.9, M.brassDark, 8));
      wg.add(cyl(1.7, 2.6, 4.5, M.steel, 12, Math.cos(a) * 17, Math.sin(a) * 17));
    }
    wg.add(box(3, 1.4, 2, M.red, 0, 4.2, -21, 0.4)); // dur dili (stop)
    tag(wg, "wheel", pick);
    wheels.push(wg);
    root.add(wg);
    // Sautoir: tekerlek aralarında kalkan küçük kol
    if (i > 0) {
      const s = new THREE.Group();
      s.position.set(X(i) + 26, topY, 30);
      s.add(box(3, 3, 22, M.steel, 0, 1.5, 0, 0.6), cyl(2.2, 0, 5, M.red, 12, 0, 10));
      tag(s, "sautoir", pick);
      sauts.push(s);
      root.add(s);
    }
  }
  // Ön yüz: oyma süs çizgileri
  root.add(face(200, 22, paint(512, 64, (g, w, h) => {
    g.fillStyle = "#c9a14a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#7d6128"; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#5a4418"; g.font = "italic 600 26px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Blaise Pascal · 1642", w / 2, h / 2 + 2);
  }), 0, caseY + caseH / 2, 46.2, { metalness: 0.6, roughness: 0.35 }));
  let carry = -1, seenCarry = -1, carryT = 0, liftShown = [0, 0, 0];
  const explode = exploder([[v3(0, 30, 0), wheels], [v3(0, 46, 0), wins]]);
  return {
    root, center: v3(0, 30, 0), size: v3(260, 60, 130), pickables: pick, explode,
    apply(s, dt) {
      const digits = (s.digits as number[] | undefined) ?? [0, 0, 0, 0];
      let moving = false;
      for (let i = 0; i < N; i++) {
        const d = digits[i] ?? 0;
        if (d !== last[i]) { acc[i] += (d - last[i]! + 10) % 10; last[i] = d; (wins[i]!.material as THREE.MeshStandardMaterial).map = digitMap(d); }
        const f = follow(shown[i]!, acc[i]!, dt, 12);
        shown[i] = f.v; moving ||= f.moving;
        wheels[i]!.rotation.y = -(shown[i]! * TAU) / 10;
      }
      const c = typeof s.carry === "number" ? s.carry : -1;
      if (c !== seenCarry) { seenCarry = c; if (c >= 0) { carry = c; carryT = 0.35; } }
      carryT = Math.max(0, carryT - dt);
      if (carryT === 0) carry = -1;
      for (let k = 0; k < 3; k++) {
        const goal = carry === k ? 0.5 : 0;
        const f = follow(liftShown[k]!, goal, dt, 14);
        liftShown[k] = f.v; moving ||= f.moving;
        sauts[k]!.rotation.x = -liftShown[k]!;
      }
      return moving || carryT > 0;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Fark Makinesi ---------- */

function difference(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(240, 110, 10, label));
  const COLS = 4, ROWS = 5, gapY = 13, y0 = 22;
  const X = (j: number) => -78 + j * 52;
  // Çerçeve: alt ve üst bronz plaka, köşe sütunları
  root.add(box(220, 4, 70, M.bronze, 0, 12, 0, 1.2), box(220, 4, 70, M.bronze, 0, y0 + ROWS * gapY + 6, 0, 1.2));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(cyl(3, 14, ROWS * gapY + 12, M.steel, 16, sx * 104, sz * 30));
  const wheels: THREE.Mesh[][] = [], caps: THREE.Mesh[] = [];
  const shown: number[][] = [], goal: number[][] = [], last: number[][] = [];
  for (let j = 0; j < COLS; j++) {
    wheels.push([]); shown.push([]); goal.push([]); last.push([]);
    root.add(cyl(2.2, 14, ROWS * gapY + 10, M.steel, 12, X(j), 0));
    for (let r = 0; r < ROWS; r++) {
      const w = figureWheel(15, 8);
      w.position.set(X(j), y0 + r * gapY, 0);
      tag(w, "figureWheel", pick);
      root.add(w);
      wheels[j]!.push(w); shown[j]!.push(0); goal[j]!.push(0); last[j]!.push(0);
      // Taşıma kolu (her tekerleğin arkasında)
      root.add(box(3, 2, 12, M.steel, X(j) + 17, y0 + r * gapY + 5, -8, 0.5));
    }
    const cap = cyl(6, y0 + ROWS * gapY + 8, 4, M.brass, 24, X(j), 0);
    caps.push(cap);
    root.add(cap);
  }
  // Sağ yanda krank
  const crank = crankX(24);
  crank.position.set(118, 44, 0);
  tag(crank, "crank", pick);
  root.add(crank, box(10, 16, 16, M.bronze, 112, 44, 0, 1.5));
  const nameTex = paint(512, 128, (g, w, h) => {
    g.fillStyle = "#1b1612"; g.fillRect(0, 0, w, h);
    g.fillStyle = ENGRAVE; g.font = "600 40px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    ["T", "Δ¹", "Δ²", "Δ³"].forEach((s, j) => g.fillText(s, ((j + 0.5) * w) / 4, h / 2));
  });
  root.add(decal(208, 9, nameTex, 14.15, 0, 29));
  let crankShown = 0, crankGoal = 0, lastX = 0, flashT = 0;
  const explode = exploder([...wheels.map((col, j) => [v3(0, 0, 56), [...col, caps[j]!]] as [THREE.Vector3, THREE.Object3D[]]), [v3(50, 0, 0), [crank]]]);
  return {
    root, center: v3(0, 50, 0), size: v3(240, 110, 110), pickables: pick, explode,
    apply(s, dt) {
      const cols = (s.cols as number[] | undefined) ?? [];
      const x = (s.x as number | undefined) ?? 0;
      let moving = false;
      if (x !== lastX) { if (x > lastX) { crankGoal += x - lastX; flashT = 0.3; } else crankGoal = x; lastX = x; }
      for (let j = 0; j < COLS; j++) {
        const on = j < cols.length;
        const v = on ? Math.abs(cols[j]!) : 0;
        for (let r = 0; r < ROWS; r++) {
          const d = Math.floor(v / 10 ** r) % 10;
          const w = wheels[j]![r]!;
          w.visible = on;
          if (d !== last[j]![r]) { goal[j]![r]! += (d - last[j]![r]! + 10) % 10; last[j]![r] = d; }
          const f = follow(shown[j]![r]!, goal[j]![r]!, dt, 10);
          shown[j]![r] = f.v; moving ||= f.moving;
          w.rotation.y = digitAngle(0) - (shown[j]![r]! * TAU) / 10;
        }
        caps[j]!.visible = on;
        caps[j]!.material = flashT > 0 && j === 0 ? M.lit : M.brass;
      }
      flashT = Math.max(0, flashT - dt);
      const f = follow(crankShown, crankGoal, dt, 6);
      crankShown = f.v; moving ||= f.moving;
      crank.rotation.x = -crankShown * TAU;
      return moving || flashT > 0;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Kademeli tambur (Leibniz, aritmometre, Odhner, Curta) ---------- */

function stepped(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(300, 150, 10, label));
  const base = 10;
  root.add(box(280, 26, 130, M.walnut, 0, base + 13, 0, 2.5));
  const deckY = base + 26;
  root.add(box(270, 2, 120, M.brassDark, 0, deckY + 1, 0, 0.8));
  const DX = 34;
  const X = (j: number) => 100 - j * DX;
  const drums: THREE.Group[] = [], pinions: THREE.Group[] = [], knobs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    // Tambur ekseni Z boyunca (önden arkaya); 9 kademeli diş
    const d = new THREE.Group();
    d.position.set(X(i), deckY + 14, 8);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 60, 28), M.brass);
    core.rotation.x = Math.PI / 2; core.castShadow = true;
    d.add(core);
    for (let k = 1; k <= 9; k++) {
      const len = (k / 9) * 56;
      const a = (k * TAU) / 10;
      const rib = box(3, 3.2, len, M.brassDark, Math.cos(a) * 10, Math.sin(a) * 10, 28 - len / 2, 0.5);
      rib.rotation.z = a;
      d.add(rib);
    }
    tag(d, "steppedDrum", pick);
    drums.push(d);
    root.add(d, box(8, 16, 4, M.bronze, X(i), deckY + 8, -24, 1), box(8, 16, 4, M.bronze, X(i), deckY + 8, 40, 1));
    // Kare mil + kayan pinyon
    root.add(box(3, 3, 64, M.steel, X(i) + 14, deckY + 26, 8, 0.4));
    const p = spurGear(6, 10, 4, M.red);
    p.rotation.x = Math.PI / 2;
    const pg = group(p);
    pg.position.set(X(i) + 14, deckY + 26, 8);
    tag(pg, "pinion", pick);
    pinions.push(pg);
    root.add(pg);
    // Ayar yarığı ve düğmesi (ön)
    root.add(box(4, 1, 58, M.black, X(i) - 14, deckY + 2.2, 8, 0.3));
    const kb = cyl(3.2, deckY + 2, 7, M.red, 16, X(i) - 14, 8);
    tag(kb, "setKnob", pick);
    knobs.push(kb);
    root.add(kb);
  }
  // Kayan taşıyıcı: 8 sonuç penceresi + 4 tur penceresi
  const carriage = new THREE.Group();
  carriage.position.set(0, deckY, -48);
  carriage.add(box(300, 14, 26, M.brass, -30, 7, 0, 2));
  const resWins: THREE.Mesh[] = [], turnWins: THREE.Mesh[] = [];
  const WX = (j: number) => 100 - j * DX + 14;
  for (let j = 0; j < 8; j++) {
    carriage.add(box(16, 2, 18, M.black, WX(j), 14.5, 0, 0.5));
    const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 15), new THREE.MeshStandardMaterial({ map: digitMap(0) }));
    w.rotation.x = -Math.PI / 2; w.position.set(WX(j), 15.6, 0);
    resWins.push(w); carriage.add(w);
  }
  for (let j = 0; j < 4; j++) {
    const x = WX(j) - 6, z = -18;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 11), new THREE.MeshStandardMaterial({ map: digitMap(0) }));
    w.rotation.x = -Math.PI / 2; w.position.set(x, 3.2, z);
    carriage.add(box(13, 4, 15, M.brassDark, x, 1, z, 0.6), w);
    turnWins.push(w);
  }
  tag(carriage, "carriage", pick);
  root.add(carriage);
  // Krank (sağ)
  const crank = crankX(28);
  crank.position.set(150, deckY + 14, 8);
  tag(crank, "crank", pick);
  root.add(crank);
  root.add(rod(v3(X(0) + 4, deckY + 14, 8), v3(146, deckY + 14, 8), 2.2, M.steel));
  let shiftShown = 0, phaseShown = 0, turnSum = 0, lastPhase = 0, lastTurns = 0;
  const pinShown = [0, 0, 0];
  const setDigits = (wins: THREE.Mesh[], v: number) => wins.forEach((w, j) => {
    const m = w.material as THREE.MeshStandardMaterial;
    const mp = digitMap(Math.floor(Math.abs(v) / 10 ** j) % 10);
    if (m.map !== mp) { m.map = mp; m.needsUpdate = true; }
  });
  const explode = exploder([[v3(0, 34, -36), [carriage]], [v3(0, 26, 0), pinions], [v3(50, 0, 0), [crank]]]);
  return {
    root, center: v3(0, 40, -6), size: v3(320, 80, 170), pickables: pick, explode,
    apply(s, dt) {
      const ks = (s.drums as number[] | undefined) ?? [0, 0, 0];
      const shift = (s.shift as number | undefined) ?? 0;
      const phase = (s.phase as number | undefined) ?? 0;
      const turns = (s.turnsReg as number | undefined) ?? 0;
      const pending = (s.pending as number | undefined) ?? 0;
      let moving = false;
      setDigits(resWins, (s.result as number | undefined) ?? 0);
      setDigits(turnWins, turns);
      // Tamburların dönüşü: tam turlar + ara faz
      if (turns !== lastTurns) { turnSum += pending < 0 || turns < lastTurns ? -1 : 1; lastTurns = turns; }
      if (phase !== lastPhase) lastPhase = phase;
      const goal = turnSum + (pending ? Math.sign(pending) * phase : 0);
      const f = follow(phaseShown, goal, dt, 14);
      phaseShown = f.v; moving ||= f.moving;
      for (const d of drums) d.rotation.z = phaseShown * TAU;
      crank.rotation.x = -phaseShown * TAU;
      for (let i = 0; i < 3; i++) {
        const z = 36 - ((ks[i] ?? 0) / 9) * 56;
        const g = follow(pinShown[i]!, z, dt, 10);
        pinShown[i] = g.v; moving ||= g.moving;
        pinions[i]!.position.z = 8 + (pinShown[i]! - 8);
        pinions[i]!.children[0]!.rotation.y = phaseShown * TAU * ((ks[i] ?? 0) / 10) * 3;
        knobs[i]!.position.z = pinShown[i]!;
      }
      const sh = follow(shiftShown, shift, dt, 8);
      shiftShown = sh.v; moving ||= sh.moving;
      carriage.position.x = -shiftShown * DX;
      return moving || !!pending;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Antikythera ---------- */

function antikythera(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(220, 110, 8, label));
  const W = 150, H = 190, D = 44, y0 = 8, cy = y0 + H / 2 + 4;
  // Ahşap kasa (ön +Z)
  root.add(box(W, H, D, M.oak, 0, y0 + H / 2, 0, 3));
  root.add(box(W + 6, 6, D + 6, M.walnut, 0, y0 + H + 2, 0, 2));
  const patina = mat(0x6f8f7a, 0.55, 0.55);
  // Ön kadran: zodyak + mısır takvimi halkası
  const ZOD = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const front = paint(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#8c6a3a"; g.fillRect(0, 0, w, w);
    g.fillStyle = "#a27a40"; g.beginPath(); g.arc(c, c, 246, 0, TAU); g.fill();
    g.strokeStyle = "#3f2c14"; g.lineWidth = 3;
    for (const r of [246, 206, 166]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    g.fillStyle = "#2c1d0c"; g.font = "38px serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let k = 0; k < 12; k++) {
      const a = -Math.PI / 2 + ((k + 0.5) * TAU) / 12;
      g.fillText(ZOD[k]!, c + Math.cos(a) * 186, c + Math.sin(a) * 186);
      const b = -Math.PI / 2 + (k * TAU) / 12;
      g.beginPath(); g.moveTo(c + Math.cos(b) * 166, c + Math.sin(b) * 166); g.lineTo(c + Math.cos(b) * 206, c + Math.sin(b) * 206); g.stroke();
    }
    g.lineWidth = 1.5;
    for (let k = 0; k < 365; k += 5) {
      const a = -Math.PI / 2 + (k * TAU) / 365;
      g.beginPath(); g.moveTo(c + Math.cos(a) * 214, c + Math.sin(a) * 214); g.lineTo(c + Math.cos(a) * (k % 30 ? 224 : 238), c + Math.sin(a) * (k % 30 ? 224 : 238)); g.stroke();
    }
  });
  const dialR = 64;
  const fd = new THREE.Mesh(new THREE.CircleGeometry(dialR, 64), new THREE.MeshStandardMaterial({ map: front, roughness: 0.45, metalness: 0.55 }));
  fd.position.set(0, cy, D / 2 + 0.6);
  tag(fd, "zodiacDial", pick);
  root.add(fd, face(W - 10, H - 10, paint(64, 64, (g) => { g.fillStyle = "#5b4022"; g.fillRect(0, 0, 64, 64); }), 0, cy - 4, D / 2 + 0.3));
  // Göstergeler: dönen gruplar, eksen Z
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 8, 20), M.bronze);
  hub.rotation.x = Math.PI / 2; hub.position.set(0, cy, D / 2 + 4);
  root.add(hub);
  const sunP = new THREE.Group(), moonP = new THREE.Group();
  sunP.position.set(0, cy, D / 2 + 3); moonP.position.set(0, cy, D / 2 + 6);
  sunP.add(rod(v3(0, 0, 0), v3(0, dialR - 6, 0), 1.3, M.brass), new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), M.lit));
  (sunP.children[1] as THREE.Mesh).position.set(0, dialR - 18, 1);
  moonP.add(rod(v3(0, 0, 0), v3(0, dialR - 24, 0), 1.1, M.steel));
  const moonBall = new THREE.Group();
  moonBall.position.set(0, dialR - 30, 2);
  const lightHalf = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16, 0, Math.PI), M.ivory);
  const darkHalf = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16, Math.PI, Math.PI), M.black);
  moonBall.add(lightHalf, darkHalf);
  moonP.add(moonBall);
  tag(sunP, "sunPointer", pick); tag(moonP, "moonPointer", pick);
  root.add(sunP, moonP);
  // Arka yüz (-Z): Meton ve Saros sarmalları
  const spiralTex = (turns: number, cells: number, name: string) => paint(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#7b6036"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#2c1d0c"; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= cells * 3; i++) {
      const u = i / (cells * 3), a = -Math.PI / 2 + TAU * turns * u, r = 22 + 92 * u;
      i ? g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    g.stroke();
    // Saros: glif noktaları (Σ ay: dolu, Η güneş: halka)
    if (cells === 223) for (let k = 0; k < cells; k++) {
      const e = sarosGlyph(k);
      if (!e.lunar && !e.solar) continue;
      const u = (k + 0.5) / cells, a = -Math.PI / 2 + TAU * turns * u, r = 22 + 92 * u;
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
      if (e.lunar) { g.fillStyle = "#e8e1cc"; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
      if (e.solar) { g.strokeStyle = "#f3c969"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5.2, 0, TAU); g.stroke(); }
    }
    g.fillStyle = "#2c1d0c"; g.font = "600 18px Georgia, serif"; g.textAlign = "center"; g.fillText(name, c, w - 10);
  });
  const backs: { ptr: THREE.Group; turns: number; cells: number; key: string }[] = [];
  const backObjs: THREE.Object3D[] = [];
  for (const [i, sp] of [[0, { turns: 5, cells: 235, name: "Meton 235", key: "metonic" }], [1, { turns: 4, cells: 223, name: "Saros 223", key: "saros" }]] as const) {
    const yy = cy + (i === 0 ? 42 : -44);
    const m = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.MeshStandardMaterial({ map: spiralTex(sp.turns, sp.cells, sp.name), roughness: 0.5, metalness: 0.5 }));
    m.rotation.y = Math.PI; m.position.set(0, yy, -D / 2 - 0.6);
    tag(m, i === 0 ? "metonDial" : "sarosDial", pick);
    const ptr = new THREE.Group();
    ptr.position.set(0, yy, -D / 2 - 2);
    ptr.add(rod(v3(0, 0, 0), v3(0, 36, 0), 1, M.steel), new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), M.red));
    (ptr.children[1] as THREE.Mesh).position.set(0, 30, 0);
    backs.push({ ptr, turns: sp.turns, cells: sp.cells, key: sp.key });
    root.add(m, ptr);
    backObjs.push(m, ptr);
  }
  // Yan krank (+X)
  const crank = crankX(22, M.bronze);
  crank.position.set(W / 2 + 4, cy, 0);
  tag(crank, "crank", pick);
  root.add(crank);
  // İçeride görünen dişliler (yan açıklık)
  const gears = new THREE.Group();
  gears.position.set(-W / 2 - 0.5, cy, 0);
  for (const [r, tz, yy, zz] of [[16, 32, 20, 6], [10, 20, -10, -8], [22, 48, -30, 6]] as const) {
    const g = spurGear(r, tz, 3, patina);
    g.rotation.z = Math.PI / 2; g.position.set(-2, yy, zz);
    gears.add(g);
  }
  tag(gears, "gear", pick);
  root.add(gears);
  let shown = 0;
  const explode = exploder([[v3(0, 0, 60), [fd, hub, sunP, moonP]], [v3(0, 0, -50), backObjs], [v3(-50, 0, 0), [gears]], [v3(50, 0, 0), [crank]]]);
  return {
    root, center: v3(0, 100, 0), size: v3(220, 240, 110), pickables: pick, explode,
    apply(s, dt) {
      const years = (s.years as number | undefined) ?? 0;
      const f = follow(shown, years, dt, 12);
      shown = f.v;
      const sun = (s.sun as number | undefined) ?? 0, moon = (s.moon as number | undefined) ?? 0, phase = (s.phase as number | undefined) ?? 0;
      sunP.rotation.z = -sun; moonP.rotation.z = -moon;
      // Ay topu: 0 yeni ay (karanlık yüz öne), 0.5 dolunay
      moonBall.rotation.y = Math.PI / 2 + phase * TAU;
      for (const b of backs) {
        const cell = (s[b.key] as number | undefined) ?? 0;
        b.ptr.rotation.z = (TAU * b.turns * (cell + 0.5)) / b.cells;
      }
      crank.rotation.x = -shown * TAU;
      for (const [k, g] of gears.children.entries()) g.rotation.x = shown * TAU * (k % 2 ? -1.6 : 1) * 0.5;
      return f.moving;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Güneyi gösteren araba ---------- */

function chariot(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = new THREE.Group();
  // Pusula gülü taban
  const rose = paint(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#d8c9a4"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "rgba(60,40,20,.35)"; g.lineWidth = 2;
    for (let k = 0; k < 16; k++) { const a = (k * TAU) / 16; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 240, c + Math.sin(a) * 240); g.stroke(); }
    for (const r of [80, 160, 236]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    g.fillStyle = "#3a2a10"; g.font = "700 40px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("N", c, 30); g.fillStyle = "#b3261e"; g.fillText("S", c, w - 30);
    g.fillStyle = "#3a2a10"; g.fillText("E", w - 30, c); g.fillText("W", 30, c);
  });
  root.add(group(plinth(250, 250, 6, label)));
  root.add(decal(236, 236, rose, 6.2, 0, 0));
  const cart = new THREE.Group();
  cart.position.y = 6;
  const TR = 40;
  // Gövde, dingil ve iki tekerlek
  cart.add(box(64, 10, 34, M.oak, 0, 30, 0, 2), box(8, 4, 50, M.walnut, -22, 25, 0, 1), box(70, 3, 3, M.walnut, 36, 27, 0, 0.8));
  cart.add(rod(v3(0, 22, -TR / 2 - 4), v3(0, 22, TR / 2 + 4), 1.8, M.steel));
  const wheels: THREE.Group[] = [];
  for (const sz of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(0, 22, sz * (TR / 2 + 3));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(20, 1.8, 10, 40), M.walnut);
    w.add(rim, new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 6, 16).rotateX(Math.PI / 2), M.brassDark));
    for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; w.add(rod(v3(0, 0, 0), v3(Math.cos(a) * 19, Math.sin(a) * 19, 0), 0.9, M.oak, 6)); }
    w.traverse((o) => { o.castShadow = true; });
    tag(w, "roadWheel", pick);
    wheels.push(w);
    cart.add(w);
  }
  // Açık dişli takımı: iki taç dişli + ara dişli
  const diff = new THREE.Group();
  diff.position.set(0, 36, 0);
  for (const sz of [-1, 1]) { const g = spurGear(9, 18, 2.5, M.bronze); g.rotation.x = Math.PI / 2; g.position.z = sz * 10; diff.add(g); }
  tag(diff, "gear", pick);
  cart.add(diff);
  // Figür: sütun, gövde, gösteren kol
  const fig = new THREE.Group();
  fig.position.set(0, 35, 0);
  fig.add(cyl(3, 0, 26, M.brassDark, 16), cyl(6, 24, 4, M.brass, 24), cyl(4.5, 28, 14, M.red, 16, 0, 0, 3.5), new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), M.ivory));
  (fig.children[3] as THREE.Mesh).position.y = 46;
  fig.add(rod(v3(0, 38, 0), v3(22, 40, 0), 1.3, M.red), new THREE.Mesh(new THREE.ConeGeometry(2.2, 6, 12).rotateZ(-Math.PI / 2), M.red));
  (fig.children[5] as THREE.Mesh).position.set(24, 40, 0);
  tag(fig, "figure", pick);
  cart.add(fig);
  tag(cart, "chariot", pick);
  root.add(cart);
  let hShown: number | null = null, roll = 0, lastDist = 0;
  const explode = exploder([[v3(0, 46, 0), [fig]], [v3(0, 22, 0), [diff]]]);
  return {
    root, center: v3(0, 30, 0), size: v3(250, 80, 250), pickables: pick, explode,
    apply(s, dt) {
      const h = (s.heading as number | undefined) ?? -Math.PI / 2;
      const a = (s.pointer as number | undefined) ?? Math.PI / 2;
      const dist = (s.dist as number | undefined) ?? 0;
      const steer = (s.steer as number | undefined) ?? 0;
      let moving = false;
      if (hShown === null) hShown = h;
      const f = follow(hShown, h, dt, 14);
      hShown = f.v; moving ||= f.moving;
      cart.rotation.y = -hShown;
      fig.rotation.y = hShown - a;
      const dd = dist - lastDist; lastDist = dist;
      roll += dd / 20;
      wheels[0]!.rotation.z = -roll * (1 - steer * 0.25);
      wheels[1]!.rotation.z = -roll * (1 + steer * 0.25);
      diff.rotation.z = -roll;
      return moving || dd !== 0;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Diferansiyel analizör: tekerlek-disk integratörü ---------- */

function integrator(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(300, 160, 10, label));
  const units: { disc: THREE.Group; wheel: THREE.Group; carriage: THREE.Group; x: number; R: number }[] = [];
  const unitG = new THREE.Group();
  root.add(unitG);
  let mode = "";
  const paper = document.createElement("canvas");
  paper.width = 512; paper.height = 320;
  const paperTex = new THREE.CanvasTexture(paper);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(120, 75), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.8 }));
  table.rotation.x = -Math.PI / 2; table.position.set(80, 14.2, 0);
  root.add(box(128, 3, 83, M.oak, 80, 12, 0, 1), table);
  tag(table, "plotTable", pick);
  const pen = group(cyl(1.6, 14, 20, M.red, 12), box(8, 5, 8, M.bronze, 0, 34, 0, 1));
  const penX = box(4, 3, 86, M.steel, 0, 37, 0, 0.6); // x boyunca kayan köprü (Z yönünde uzanır)
  const penZ = box(126, 3, 4, M.steel, 80, 40, 0, 0.6); // z boyunca kayan ray (X yönünde uzanır)
  tag(pen, "pen", pick);
  root.add(pen, penX, penZ);
  const build = (m: string) => {
    for (const k of [...unitG.children]) { unitG.remove(k); disposeAll(k); }
    units.length = 0;
    const xs = m === "decay" ? [-70] : [-100, -40];
    const R = m === "decay" ? 44 : 28;
    for (const x of xs) {
      const disc = new THREE.Group();
      disc.position.set(x, 10, 0);
      disc.add(cyl(R, 8, 3, mat(0xd7dde2, 0.15, 0.9), 64), cyl(5, 0, 12, M.brassDark, 20));
      for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; const ln = box(R * 0.75, 0.3, 0.8, M.iron, Math.cos(a) * R * 0.55, 11.2, Math.sin(a) * R * 0.55, 0.1); ln.rotation.y = -a; disc.add(ln); }
      tag(disc, "disc", pick);
      // Tekerlek arabası: disk üstünde x boyunca kayar
      const carriage = new THREE.Group();
      carriage.position.set(x, 10, 0);
      const wheel = new THREE.Group();
      wheel.position.set(0, 18, 0);
      const wm = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 2.4, 32).rotateX(Math.PI / 2), M.steel);
      wm.castShadow = true;
      wheel.add(wm, box(1, 5, 2.6, M.red, 0, 4.5, 0, 0.3));
      carriage.add(wheel, rod(v3(0, 18, -3), v3(0, 18, -R - 14), 1.2, M.steel), box(10, 6, 8, M.bronze, 0, 18, -R - 16, 1));
      tag(wheel, "intWheel", pick);
      // Vida mili (konum)
      unitG.add(disc, carriage, rod(v3(x - R, 28, -R - 16), v3(x + R, 28, -R - 16), 1.4, M.brassDark), box(4, 20, 4, M.walnut, x - R - 2, 18, -R - 16, 0.8), box(4, 20, 4, M.walnut, x + R + 2, 18, -R - 16, 0.8));
      units.push({ disc, wheel, carriage, x, R });
    }
  };
  let shownKey = "";
  const explode = exploder([[v3(0, 34, 0), [pen, penX, penZ]]]);
  return {
    root, center: v3(0, 30, 0), size: v3(300, 80, 160), pickables: pick, explode,
    apply(s) {
      const m = (s.mode as string | undefined) ?? "decay";
      if (m !== mode) { mode = m; build(m); }
      const x = (s.x as number | undefined) ?? 0;
      const ws = (s.wheels as number[] | undefined) ?? [0];
      const pts = (s.pts as [number, number][] | undefined) ?? [];
      const xMax = (s.xMax as number | undefined) ?? 4;
      const yMin = m === "decay" ? 0 : -1.1, yMax = m === "decay" ? 1.05 : 1.1;
      units.forEach((u, i) => {
        u.disc.rotation.y = -x * 1.5;
        const w = Math.max(-1, Math.min(1, ws[i] ?? 0));
        u.carriage.position.x = u.x + w * u.R * 0.85;
        u.wheel.rotation.z = -((s.y as number | undefined) ?? 0) * 6 * (i + 1);
      });
      const key = `${m}|${pts.length}|${x}`;
      if (key !== shownKey) {
        shownKey = key;
        const g = paper.getContext("2d")!;
        const W = paper.width, H = paper.height;
        g.fillStyle = "#f2ecda"; g.fillRect(0, 0, W, H);
        g.strokeStyle = "rgba(60,90,140,.25)"; g.lineWidth = 1;
        for (let k = 0; k <= W; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, H); g.stroke(); }
        for (let k = 0; k <= H; k += 32) { g.beginPath(); g.moveTo(0, k); g.lineTo(W, k); g.stroke(); }
        const X = (v: number) => 16 + ((W - 32) * v) / xMax, Y = (v: number) => H - 16 - ((H - 32) * (v - yMin)) / (yMax - yMin);
        g.strokeStyle = "#1b2a4a"; g.lineWidth = 6; g.beginPath();
        pts.forEach(([px, py], i) => (i ? g.lineTo(X(px), Y(py)) : g.moveTo(X(px), Y(py))));
        g.stroke();
        paperTex.needsUpdate = true;
        const last = pts.at(-1) ?? [0, 1];
        const px = 20 + (120 * X(last[0])) / W, pz = -37.5 + (75 * Y(last[1])) / H;
        pen.position.set(px, 0, pz);
        penX.position.x = px;
        penZ.position.z = pz;
      }
      return false;
    },
    dispose: () => { disposeAll(root); paperTex.dispose(); },
  };
}

/* ---------- Yaylı saat: fuze ---------- */

function fusee(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(240, 150, 8, label));
  const plateY = 8;
  root.add(slab(shapeOf(circlePts(100, 64)), plateY, 4, M.brass, 0.6, 48));
  const y1 = plateY + 4;
  // Pilastırlar
  for (const [x, z] of [[-80, -40], [80, -40], [-80, 40], [80, 40]] as const) root.add(cyl(3.2, y1, 64, M.brassDark, 16, x, z));
  // Namlu (yay kutusu): ekseni dikey
  const barrel = new THREE.Group();
  barrel.position.set(-46, y1, 0);
  barrel.add(cyl(30, 4, 50, M.brass, 48), spurGear(32, 60, 3, M.brassDark, 4));
  const springTex = document.createElement("canvas");
  springTex.width = springTex.height = 256;
  const sTex = new THREE.CanvasTexture(springTex);
  sTex.colorSpace = THREE.SRGBColorSpace;
  const lid = decal(52, 52, sTex, 54.3, 0, 0, { transparent: false });
  barrel.add(lid);
  tag(barrel, "barrel", pick);
  root.add(barrel);
  const fusG = new THREE.Group();
  fusG.position.set(38, y1, 0);
  root.add(fusG);
  const chainM = mat(0x2a2a2a, 0.4, 0.8);
  const chain = new THREE.Group();
  root.add(chain);
  const coils = new THREE.Group();
  root.add(coils);
  const outG = new THREE.Group();
  outG.position.set(38, y1 + 66, 0);
  const out = spurGear(20, 40, 2.5, M.brass);
  outG.add(out, cyl(2, -2, 8, M.steel, 12));
  tag(outG, "trainWheel", pick);
  root.add(outG, box(190, 4, 20, M.brassDark, 0, y1 + 62, 0, 1));
  // Denge çarkı
  const bal = new THREE.Group();
  bal.position.set(-62, y1 + 44, 70);
  root.add(cyl(2, y1, 44, M.steel, 12, -62, 70));
  bal.add(new THREE.Mesh(new THREE.TorusGeometry(14, 1.4, 8, 40).rotateX(Math.PI / 2), M.brass), box(28, 1, 1.4, M.brass, 0, 0, 0, 0.3));
  tag(bal, "balance", pick);
  root.add(bal);
  let mode: boolean | null = null, rAt: (v: number) => number = () => 12;
  const FT = 6, FH = 46;
  const buildFusee = (on: boolean) => {
    for (const k of [...fusG.children]) { fusG.remove(k); disposeAll(k); }
    const N = 24;
    rAt = on ? (v: number) => 9 + 13 * (1 - Math.sqrt(1 - v * 0.96)) : () => 15;
    const prof: THREE.Vector2[] = [new THREE.Vector2(0, FT)];
    for (let i = 0; i <= N; i++) { const v = i / N; prof.push(new THREE.Vector2(rAt(v), FT + FH * (1 - v))); }
    prof.push(new THREE.Vector2(0, FT + FH));
    // Alt geniş, üst dar: v=0 üstte (dar), v=1 altta (geniş)
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 48), M.brass);
    lathe.castShadow = true;
    fusG.add(lathe, cyl(2.4, 0, FT + FH + 10, M.steel, 12));
    for (let i = 1; i < 12; i++) { const v = i / 12; const ring = new THREE.Mesh(new THREE.TorusGeometry(rAt(v) + 0.2, 0.35, 6, 40).rotateX(Math.PI / 2), M.brassDark); ring.position.y = FT + FH * (1 - v); fusG.add(ring); }
    tag(fusG, on ? "fuseeCone" : "drum", pick);
  };
  let uShown = -1, spinShown = 0, lastSpin = 0, balT = 0;
  const explode = exploder([[v3(0, 50, 0), [outG]], [v3(0, 36, 0), [bal]]]);
  return {
    root, center: v3(0, 40, 0), size: v3(240, 90, 150), pickables: pick, explode,
    apply(s, dt) {
      const on = (s.withFusee as boolean | undefined) ?? true;
      if (on !== mode) { mode = on; buildFusee(on); uShown = -1; }
      const u = (s.u as number | undefined) ?? 0;
      const spin = (s.spin as number | undefined) ?? 0;
      if (Math.abs(u - uShown) > 1e-3) {
        uShown = u;
        // Zincir: fuze üzerindeki o anki noktadan namluya
        for (const k of [...chain.children]) { chain.remove(k); (k as THREE.Mesh).geometry.dispose(); }
        for (const k of [...coils.children]) { coils.remove(k); (k as THREE.Mesh).geometry.dispose(); }
        const yF = y1 + FT + FH * (1 - u);
        const yB = y1 + 8 + 40 * (1 - u);
        chain.add(rod(v3(38, yF, rAt(u)), v3(-46, yB, 30.6), 0.9, chainM, 6));
        for (let i = 0; i < 12; i++) {
          const v = (i + 0.5) / 12;
          if (v < u) continue;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(rAt(v) + 0.9, 0.8, 6, 40).rotateX(Math.PI / 2), chainM);
          ring.position.set(38, y1 + FT + FH * (1 - v), 0);
          coils.add(ring);
        }
        const nb = Math.round(u * 10);
        for (let i = 0; i < nb; i++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(31, 0.8, 6, 48).rotateX(Math.PI / 2), chainM);
          ring.position.set(-46, y1 + 48 - i * 4, 0);
          coils.add(ring);
        }
        const g = springTex.getContext("2d")!;
        g.fillStyle = "#b8923f"; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = "#2b3a52"; g.lineWidth = 4; g.beginPath();
        const turns = 2 + 5 * (1 - u);
        for (let i = 0; i <= 400; i++) { const a = (i / 400) * turns * TAU; const r = 14 + (i / 400) * 100 * (0.55 + 0.45 * u); i ? g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r) : g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
        g.stroke();
        sTex.needsUpdate = true;
        barrel.rotation.y = -u * TAU * 3;
        fusG.rotation.y = u * TAU * 6;
      }
      const ds = spin - lastSpin; lastSpin = spin;
      spinShown += ds;
      outG.rotation.y = -spinShown;
      balT += ds;
      bal.rotation.y = Math.sin(balT * 3) * 2;
      void dt;
      return ds !== 0;
    },
    dispose: () => { disposeAll(root); sTex.dispose(); },
  };
}

/* ---------- Jacquard dokuma tezgâhı ---------- */

function jacquard(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(260, 150, 8, label));
  const y0 = 8;
  // Çerçeve
  for (const x of [-100, 100]) for (const z of [-50, 50]) root.add(box(8, 170, 8, M.oak, x, y0 + 85, z, 1.5));
  root.add(box(216, 10, 110, M.oak, 0, y0 + 172, 0, 2));
  root.add(box(216, 6, 10, M.walnut, 0, y0 + 40, 45, 1.2), box(216, 6, 10, M.walnut, 0, y0 + 40, -45, 1.2));
  const COLS = 8, REP = 3, NW = COLS * REP;
  const X = (c: number) => -84 + (c * 168) / (NW - 1);
  // Kancalar ve çözgü ipleri
  const hooks: THREE.Group[] = [];
  for (let c = 0; c < NW; c++) {
    const h = new THREE.Group();
    h.position.set(X(c), 0, 0);
    h.add(rod(v3(0, y0 + 160, 0), v3(0, y0 + 112, 0), 0.7, M.steel, 6), box(3, 2, 4, M.steel, 0, y0 + 112, 2, 0.3));
    h.add(rod(v3(0, y0 + 110, 0), v3(0, y0 + 56, 14), 0.6, M.rope, 5));
    hooks.push(h);
  }
  root.add(tag(group(...hooks), "hook", pick));
  // Kart prizması (sağ üst) ve kart zinciri
  const prism = new THREE.Group();
  prism.position.set(0, y0 + 150, -64);
  prism.add(new THREE.Mesh(new THREE.BoxGeometry(180, 22, 22), M.walnut));
  tag(prism, "cardPrism", pick);
  root.add(prism);
  const cardTex = (row: boolean[], cur: boolean) => paint(256, 32, (g, w, h) => {
    g.fillStyle = cur ? "#f0d58a" : "#d9c79c"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#7d6128"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    for (let k = 0; k < NW; k++) { const on = row[k % COLS]; g.fillStyle = on ? "#1b1612" : "rgba(0,0,0,.12)"; g.beginPath(); g.arc(8 + (k * (w - 16)) / (NW - 1), h / 2, on ? 4.5 : 2, 0, TAU); g.fill(); }
  });
  const cards = new THREE.Group();
  root.add(cards);
  // Kumaş
  const cloth = document.createElement("canvas");
  cloth.width = 384; cloth.height = 128;
  const clothTex = new THREE.CanvasTexture(cloth);
  clothTex.colorSpace = THREE.SRGBColorSpace;
  clothTex.magFilter = THREE.NearestFilter;
  const clothM = new THREE.Mesh(new THREE.PlaneGeometry(172, 56), new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.9, side: THREE.DoubleSide }));
  clothM.rotation.x = -Math.PI / 2 + 0.25; clothM.position.set(0, y0 + 48, 18);
  tag(clothM, "cloth", pick);
  root.add(clothM);
  root.add(rod(v3(-96, y0 + 44, 44), v3(96, y0 + 44, 44), 5, M.oak, 20));
  let key = "", liftShown = Array<number>(NW).fill(0), prismShown = 0, prismGoal = 0, lastCur = -1;
  const explode = exploder([[v3(0, 30, -50), [prism, cards]]]);
  return {
    root, center: v3(0, 95, -10), size: v3(260, 230, 190), pickables: pick, explode,
    apply(s, dt) {
      const grid = (s.grid as boolean[][] | undefined) ?? [];
      const cur = (s.cur as number | undefined) ?? -1;
      const k = JSON.stringify(grid) + "|" + cur;
      if (k !== key) {
        key = k;
        for (const o of [...cards.children]) { cards.remove(o); disposeAll(o); }
        grid.forEach((row, r) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(176, 18), new THREE.MeshStandardMaterial({ map: cardTex(row, r === cur), roughness: 0.8, side: THREE.DoubleSide }));
          const rr = (r - Math.max(0, cur) + grid.length) % grid.length;
          m.position.set(0, y0 + 136 - rr * 7, -80 - rr * 5);
          m.rotation.x = 0.7;
          cards.add(m);
        });
        tag(cards, "card", pick);
        const w = weave(grid, REP);
        const g = cloth.getContext("2d")!;
        const cw = cloth.width / NW, ch = cloth.height / Math.max(1, w.length);
        g.fillStyle = "#2b3a52"; g.fillRect(0, 0, cloth.width, cloth.height);
        w.forEach((row, r) => { if (cur >= 0 && r > cur) return; row.forEach((up, c) => { g.fillStyle = up ? "#e2b85a" : "#3d5a8a"; g.fillRect(c * cw + 0.5, r * ch + 0.5, cw - 1, ch - 1); }); });
        clothTex.needsUpdate = true;
        if (cur !== lastCur) { if (cur >= 0) prismGoal += 0.25; lastCur = cur; }
      }
      let moving = false;
      const row = cur >= 0 ? grid[cur] : undefined;
      for (let c = 0; c < NW; c++) {
        const f = follow(liftShown[c]!, row?.[c % COLS] ? 14 : 0, dt, 12);
        liftShown[c] = f.v; moving ||= f.moving;
        hooks[c]!.position.y = liftShown[c]!;
        (hooks[c]!.children[2] as THREE.Mesh).material = row?.[c % COLS] ? M.lit : M.rope;
      }
      const p = follow(prismShown, prismGoal, dt, 10);
      prismShown = p.v; moving ||= p.moving;
      prism.rotation.x = prismShown * TAU;
      return moving;
    },
    dispose: () => { disposeAll(root); clothTex.dispose(); },
  };
}

/* ---------- Müzik kutusu ---------- */

function musicBox(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(240, 150, 8, label));
  const y0 = 8;
  // Açık kutu
  root.add(box(200, 8, 120, M.walnut, 0, y0 + 4, 0, 2));
  for (const [w, d, x, z] of [[200, 6, 0, -57], [200, 6, 0, 57], [6, 120, -97, 0], [6, 120, 97, 0]] as const) root.add(box(w, 40, d, M.walnut, x, y0 + 20, z, 1.5));
  const lid = box(200, 6, 120, M.walnut, 0, y0 + 40 + 60, -57 - 3, 2);
  lid.rotation.x = -1.35; lid.position.set(0, y0 + 98, -118);
  root.add(lid, box(186, 4, 100, M.brassDark, 0, y0 + 10, 0, 1));
  const ROWS = 16, COLS = 8, R = 16, L = 128;
  const drumY = y0 + 34, drumZ = -10;
  const drum = new THREE.Group();
  drum.position.set(0, drumY, drumZ);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 48).rotateZ(Math.PI / 2), M.brass);
  body.castShadow = true;
  drum.add(body);
  const pins = new THREE.Group();
  drum.add(pins);
  tag(drum, "pinDrum", pick);
  root.add(drum, box(6, 30, 18, M.brassDark, -L / 2 - 6, drumY - 10, drumZ, 1), box(6, 30, 18, M.brassDark, L / 2 + 6, drumY - 10, drumZ, 1));
  const CX = (c: number) => -L / 2 + 8 + (c * (L - 16)) / (COLS - 1);
  // Çelik tarak: dişler pime doğru uzanır
  const comb = new THREE.Group();
  const combZ = drumZ + R + 30;
  root.add(box(L + 10, 12, 16, M.steel, 0, drumY - 8, combZ + 8, 1), box(L + 10, 3, 24, M.brassDark, 0, drumY - 15, combZ + 4, 0.8));
  const teeth: THREE.Mesh[] = [];
  for (let c = 0; c < COLS; c++) {
    const len = combZ - (drumZ + R + 1);
    const tth = box(10, 1.6 + (COLS - c) * 0.25, len, mat(0xc5cbd0, 0.25, 0.9), CX(c), drumY - 1, combZ - len / 2, 0.3);
    teeth.push(tth);
    comb.add(tth);
  }
  tag(comb, "comb", pick);
  root.add(comb);
  // Yay kurma anahtarı
  const key3 = group(rod(v3(L / 2 + 10, drumY, drumZ), v3(L / 2 + 30, drumY, drumZ), 2, M.brassDark), box(4, 22, 12, M.brass, L / 2 + 32, drumY, drumZ, 1.5));
  tag(key3, "windKey", pick);
  root.add(key3);
  let gkey = "", angShown = 0, angGoal = 0, lastCur = -1, pluck = Array<number>(COLS).fill(0);
  const explode = exploder([[v3(0, 44, 0), [drum]]]);
  return {
    root, center: v3(0, 40, 0), size: v3(240, 110, 170), pickables: pick, explode,
    apply(s, dt) {
      const grid = (s.grid as boolean[][] | undefined) ?? [];
      const cur = (s.cur as number | undefined) ?? -1;
      const k = JSON.stringify(grid);
      if (k !== gkey) {
        gkey = k;
        for (const o of [...pins.children]) { pins.remove(o); (o as THREE.Mesh).geometry.dispose(); }
        grid.forEach((row, r) => row.forEach((on, c) => {
          if (!on) return;
          const a = (r * TAU) / ROWS;
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 5, 8), M.steel);
          p.position.set(CX(c), Math.cos(a) * (R + 2), Math.sin(a) * (R + 2));
          p.rotation.x = a;
          pins.add(p);
        }));
      }
      if (cur !== lastCur) {
        if (cur >= 0) { angGoal = (cur * TAU) / ROWS + 0.12; grid[cur]?.forEach((on, c) => { if (on) pluck[c] = 1; }); }
        else angGoal = Math.round(angGoal / TAU) * TAU;
        lastCur = cur;
      }
      let moving = false;
      const f = follow(angShown, angGoal, dt, 8);
      angShown = f.v; moving ||= f.moving;
      // Pim, tarak dişine üstte değer: satır r açısı → üst (-π/2 döndürülmüş)
      drum.rotation.x = Math.PI / 2 - angShown;
      for (let c = 0; c < COLS; c++) {
        pluck[c] = Math.max(0, pluck[c]! - dt * 2.5);
        teeth[c]!.rotation.x = Math.sin(pluck[c]! * 30) * pluck[c]! * 0.06;
        teeth[c]!.material = pluck[c]! > 0.4 ? M.lit : mat(0xc5cbd0, 0.25, 0.9);
        if (pluck[c]! > 0) moving = true;
      }
      return moving;
    },
    dispose: () => disposeAll(root),
  };
}

/* ---------- Kelvin gelgit makinesi ---------- */

function tide(label: string): MasterModel {
  const pick: THREE.Object3D[] = [];
  const root = group(plinth(300, 140, 8, label));
  const y0 = 8, n = TIDE.length;
  root.add(box(280, 12, 110, M.walnut, 0, y0 + 6, 0, 2));
  const deck = y0 + 12;
  const PX = (i: number) => -110 + i * 36;
  const baseY = deck + 90, A = 22;
  // Arka sütun ve üst kiriş
  root.add(box(280, 8, 10, M.oak, 0, deck + 150, -20, 1.5));
  for (const x of [-136, 136]) root.add(box(8, 150, 10, M.oak, x, deck + 75, -20, 1.5));
  const pulleys: THREE.Group[] = [], cranks: THREE.Group[] = [];
  for (let i = 0; i < n; i++) {
    const x = PX(i);
    // Krank diski (önde, eksen Z)
    const cr = new THREE.Group();
    cr.position.set(x, deck + 28, 22);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 4, 32).rotateX(Math.PI / 2), M.brass);
    d.castShadow = true;
    cr.add(d, new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 8, 12).rotateX(Math.PI / 2), M.red));
    (cr.children[1] as THREE.Mesh).position.set(10, 0, 4);
    tag(cr, "crankDisc", pick);
    cranks.push(cr);
    root.add(cr, box(4, 30, 4, M.steel, x, deck + 14, 22, 0.6));
    // Kılavuz ray ve kayan makara
    root.add(box(3, 130, 3, M.steel, x, deck + 85, 8, 0.4));
    const p = new THREE.Group();
    p.position.set(x, baseY, 12);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 4, 32).rotateX(Math.PI / 2), M.brass);
    sh.castShadow = true;
    p.add(sh, box(6, 8, 6, M.bronze, 0, 0, -4, 1));
    tag(p, "pulley", pick);
    pulleys.push(p);
    root.add(p);
  }
  // Kâğıt tamburu ve kalem
  const paper = document.createElement("canvas");
  paper.width = 512; paper.height = 256;
  const paperTex = new THREE.CanvasTexture(paper);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  const drumX = 92;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 90, 48), [new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85 }), M.brass, M.brass]);
  drum.position.set(drumX, deck + 70, 30);
  drum.castShadow = true;
  tag(drum, "paperDrum", pick);
  root.add(drum, cyl(3, deck, 120, M.steel, 12, drumX, 30));
  const pen = group(box(10, 6, 8, M.red, 0, 0, 0, 1), cyl(1, -2, 4, M.black, 8, 0, 6));
  pen.rotation.x = Math.PI / 2;
  root.add(pen, box(3, 140, 3, M.steel, drumX + 8, deck + 70, 62, 0.4));
  tag(pen, "pen", pick);
  const wire = new THREE.Group();
  root.add(wire);
  const wireM = mat(0xb3261e, 0.5, 0.2);
  let key = "";
  const explode = exploder([[v3(60, 0, 0), [drum]], [v3(0, 0, 30), cranks]]);
  return {
    root, center: v3(0, 80, 10), size: v3(300, 170, 140), pickables: pick, explode,
    apply(s) {
      const amps = (s.amps as number[] | undefined) ?? TIDE.map((c) => c.amp);
      const tH = (s.tH as number | undefined) ?? 0;
      const k = `${tH.toFixed(3)}|${amps.join(",")}`;
      if (k === key) return false;
      key = k;
      const ys: number[] = [];
      TIDE.forEach((c, i) => {
        const a = (TAU * tH) / c.period;
        cranks[i]!.rotation.z = -a;
        const y = baseY + amps[i]! * A * Math.cos(a) * (i % 2 ? -1 : 1);
        pulleys[i]!.position.y = y;
        ys.push(y);
      });
      const level = tideLevel(tH, amps);
      const penY = deck + 70 - level * 90 * 0.18;
      pen.position.set(drumX, penY, 58);
      // Tel: sabit uç → makaraların altından/üstünden → kalem
      for (const o of [...wire.children]) { wire.remove(o); (o as THREE.Mesh).geometry.dispose(); }
      const pts: THREE.Vector3[] = [v3(-134, deck + 140, 16)];
      ys.forEach((y, i) => { const sd = i % 2 ? 1 : -1; pts.push(v3(PX(i) - 9, y + sd * 9, 16), v3(PX(i) + 9, y + sd * 9, 16)); });
      pts.push(v3(drumX + 8, deck + 140, 16), v3(drumX + 8, deck + 140, 60), v3(drumX + 6, penY + 3, 60));
      for (let i = 1; i < pts.length; i++) wire.add(rod(pts[i - 1]!, pts[i]!, 0.6, wireM, 5));
      // Kâğıt: son 6 gün
      const g = paper.getContext("2d")!;
      const W = paper.width, H = paper.height;
      g.fillStyle = "#f2ecda"; g.fillRect(0, 0, W, H);
      g.strokeStyle = "rgba(60,90,140,.25)";
      for (let x = 0; x <= W; x += 21) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      g.strokeStyle = "#1b2a4a"; g.lineWidth = 3; g.beginPath();
      const WIN = 144, t0 = Math.max(0, tH - WIN);
      for (let i = 0; i <= 240; i++) {
        const th = t0 + ((tH - t0) * i) / 240;
        const x = ((tH - th) / WIN) * W * 0.5;
        const y = H / 2 + tideLevel(th, amps) * (H * 0.18);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      paperTex.needsUpdate = true;
      return false;
    },
    dispose: () => { disposeAll(root); paperTex.dispose(); },
  };
}

export function buildMaster3D(kind: Masterpiece, label: string): MasterModel {
  switch (kind) {
    case "pascaline": return pascaline(label);
    case "difference": return difference(label);
    case "stepped": return stepped(label);
    case "antikythera": return antikythera(label);
    case "chariot": return chariot(label);
    case "integrator": return integrator(label);
    case "fusee": return fusee(label);
    case "weave": return jacquard(label);
    case "musicbox": return musicBox(label);
    case "tide": return tide(label);
  }
}
