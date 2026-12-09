// Küçük prosedürel modelleme kiti (ibmpc müze kiti ile aynı yaklaşım).
// Birim: mm. Dünya: X = düzenek x, Z = düzenek y, Y = yukarı. Masa üstü y = 0.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { THREE };
export type Flat = [number, number];

const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** Standart malzeme; seçeneklerine göre önbellekte tutulur. */
export function mat(color: number, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
  const k = JSON.stringify([color, roughness, metalness, extra]);
  let m = matCache.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); matCache.set(k, m); }
  return m;
}

export const M = {
  brass: mat(0xc9a14a, 0.3, 0.9),
  brassDark: mat(0x9c7a35, 0.38, 0.85),
  bronze: mat(0xa0683a, 0.4, 0.85),
  steel: mat(0xb4b8bb, 0.32, 0.85),
  iron: mat(0x45484c, 0.5, 0.7),
  blued: mat(0x2b3a52, 0.3, 0.8),
  walnut: mat(0x5e3b22, 0.62),
  oak: mat(0x8a6a45, 0.7),
  leather: mat(0x6b3a1f, 0.85),
  rope: mat(0xcdb98a, 0.95),
  red: mat(0xb3261e, 0.45),
  ivory: mat(0xe8e1cc, 0.5),
  black: mat(0x161616, 0.55),
  hole: mat(0x120c08, 0.95),
  lit: mat(0xf3c969, 0.25, 0.6, { emissive: 0xffb43a, emissiveIntensity: 0.55 }),
  jam: mat(0xd23a2a, 0.4, 0.2, { emissive: 0xd23a2a, emissiveIntensity: 0.6 }),
};

const shade = <T extends THREE.Object3D>(o: T) => { o.castShadow = true; o.receiveShadow = true; return o; };

/** Yuvarlatılmış kutu; merkez (x, y, z). */
export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.6) {
  const rr = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
  const g = rr > 0.05 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const o = shade(new THREE.Mesh(g, m));
  o.position.set(x, y, z);
  return o;
}

/** Dik silindir: taban y0, yükseklik h. */
export function cyl(r: number, y0: number, h: number, m: THREE.Material, seg = 32, x = 0, z = 0, rTop = r) {
  const o = shade(new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, h, seg), m));
  o.position.set(x, y0 + h / 2, z);
  return o;
}

export function group(...kids: (THREE.Object3D | null | undefined | false)[]) {
  const g = new THREE.Group();
  for (const k of kids) if (k) g.add(k);
  return g;
}

/** Düzlem çokgeni (düzenek x, y) → THREE.Shape. */
export function shapeOf(pts: Flat[], holes: Flat[][] = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}

export const circlePts = (r: number, n = 32, cx = 0, cy = 0): Flat[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((-i / n) * Math.PI * 2), cy + r * Math.sin((-i / n) * Math.PI * 2)] as Flat);

/** Bir şekli yukarı doğru kalınlık h ile çıkarır; taban y0. Şekil (x, y) → dünya (X, Z). */
export function slab(shape: THREE.Shape, y0: number, h: number, m: THREE.Material, bevel = 0.35, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.1, h - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments,
  });
  g.rotateX(Math.PI / 2); // şekil y → dünya Z, çıkarma yönü aşağı
  g.translate(0, y0 + h - bevel, 0);
  return shade(new THREE.Mesh(g, m));
}

/** Tuval dokusu. */
export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Yüzeyin üstüne yatan, yukarı bakan düzlem (dokulu). */
export function decal(w: number, d: number, tex: THREE.Texture, y: number, x = 0, z = 0, opts: THREE.MeshStandardMaterialParameters = {}) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.55, ...opts }));
  o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  o.receiveShadow = true;
  return o;
}

/** İki nokta arası çubuk (silindir). */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 12) {
  const len = a.distanceTo(b);
  const o = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m));
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}

/** Masa: damarlı meşe; üst yüzey y = 0. */
export function desk(w: number, d: number) {
  const tex = paint(1024, 512, (g, W, H) => {
    g.fillStyle = "#7a5636"; g.fillRect(0, 0, W, H);
    let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * H, a = 0.05 + rnd() * 0.12;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? "60,36,20" : "140,100,64"},${a})`;
      g.lineWidth = 1 + rnd() * 4;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / (90 + rnd() * 40) + i) * 6);
      g.stroke();
    }
    for (let k = 1; k < 4; k++) { g.fillStyle = "rgba(30,18,10,.55)"; g.fillRect(0, (H / 4) * k, W, 2); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, 20, d, 2, 3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }));
  top.position.y = -10;
  top.receiveShadow = true;
  return top;
}
