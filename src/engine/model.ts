// Atölye modeli: miller (axle), miller üzerindeki parçalar (element), kayışlar (belt).
// Birimler: mm, saniye, radyan. Dişli modülü sabit: 3 mm.

export const MODULE = 3;
export const G_MM = 9810; // mm/s²
export const WORM_R = 6;
export const GENEVA_PIN = 18; // sürücü pim yarıçapı
export const GENEVA_SLOTS = 4;
export const GENEVA_C = GENEVA_PIN / Math.sin(Math.PI / GENEVA_SLOTS); // eksen mesafesi
export const MESH_TOL = 0.75;

export type ElementKind =
  | "gear" | "pulley" | "arm" | "cam" | "counter" | "drum" | "ratchet"
  | "geneva-drive" | "geneva-wheel" | "worm" | "rack" | "escapement";

export interface Element {
  id: string;
  axle: string;
  layer: number; // 0..2
  kind: ElementKind;
  teeth?: number;   // gear, ratchet, escapement
  radius?: number;  // pulley, drum
  length?: number;  // arm, rack, pendulum length (escapement)
  lift?: number;    // cam
}

export type Driver =
  | { kind: "motor"; rpm: number }
  | { kind: "escapement"; teeth: number; length: number };

export interface Axle {
  id: string;
  x: number;
  y: number;
  driver?: Driver;
  output?: boolean;
  reverse?: boolean; // ratchet allowed direction flip
}

export interface Belt {
  id: string;
  a: string; // element id (pulley/drum)
  b: string;
  crossed?: boolean;
}

export interface Machine {
  axles: Axle[];
  elements: Element[];
  belts: Belt[];
}

export const emptyMachine = (): Machine => ({ axles: [], elements: [], belts: [] });

export const pitchRadius = (teeth: number) => (MODULE * teeth) / 2;

/** Bir parçanın üstten görünen dış yarıçapı (çarpışma ve seçim için). */
export function outerRadius(e: Element): number {
  switch (e.kind) {
    case "gear": return pitchRadius(e.teeth ?? 20) + MODULE;
    case "pulley": return (e.radius ?? 20) + 2;
    case "drum": return (e.radius ?? 15) + 2;
    case "arm": return e.length ?? 40;
    case "cam": return 12 + (e.lift ?? 10);
    case "counter": return 22;
    case "ratchet": return 22;
    case "geneva-drive": return GENEVA_PIN + 4;
    case "geneva-wheel": return GENEVA_C * Math.cos(Math.PI / GENEVA_SLOTS) + 4;
    case "worm": return 22;
    case "rack": return (e.length ?? 120) / 2;
    case "escapement": return pitchRadius(e.teeth ?? 30) * 0.8 + 4;
  }
}

/** Kavrama yapan parça çifti. */
export type Link =
  | { kind: "mesh"; a: Element; b: Element; phi: number } // dişli-dişli; phi: a'dan b'ye yön
  | { kind: "rack"; gear: Element; rack: Element; side: 1 | -1 }
  | { kind: "worm"; worm: Element; gear: Element; side: 1 | -1 }
  | { kind: "geneva"; drive: Element; wheel: Element; phi: number }
  | { kind: "belt"; a: Element; b: Element; crossed: boolean; belt: Belt };

export interface Collision {
  a: Element;
  b: Element;
}

export function axleMap(m: Machine) {
  return new Map(m.axles.map((a) => [a.id, a]));
}

/** Geometriden bağlantıları ve çakışmaları bulur. */
export function linksOf(m: Machine): { links: Link[]; collisions: Collision[] } {
  const ax = axleMap(m);
  const links: Link[] = [];
  const collisions: Collision[] = [];
  const els = m.elements;
  for (let i = 0; i < els.length; i++) {
    for (let j = i + 1; j < els.length; j++) {
      const a = els[i]!;
      const b = els[j]!;
      if (a.axle === b.axle || a.layer !== b.layer) continue;
      const A = ax.get(a.axle)!;
      const B = ax.get(b.axle)!;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const d = Math.hypot(dx, dy);
      const pair = (k1: string, k2: string) => (a.kind === k1 && b.kind === k2 ? [a, b] : b.kind === k1 && a.kind === k2 ? [b, a] : null);
      let linked = false;
      if (a.kind === "gear" && b.kind === "gear") {
        if (Math.abs(d - pitchRadius(a.teeth!) - pitchRadius(b.teeth!)) < MESH_TOL) {
          links.push({ kind: "mesh", a, b, phi: Math.atan2(dy, dx) });
          linked = true;
        }
      }
      const gr = pair("gear", "rack");
      if (gr) {
        const [g, r] = gr as [Element, Element];
        const G = ax.get(g.axle)!;
        const R = ax.get(r.axle)!;
        const rp = pitchRadius(g.teeth!);
        const off = G.y - R.y;
        if (Math.abs(Math.abs(off) - rp) < MESH_TOL && Math.abs(G.x - R.x) < (r.length ?? 120) / 2) {
          links.push({ kind: "rack", gear: g, rack: r, side: off < 0 ? 1 : -1 });
          linked = true;
        }
      }
      const wg = pair("worm", "gear");
      if (wg) {
        const [w, g] = wg as [Element, Element];
        const W = ax.get(w.axle)!;
        const G = ax.get(g.axle)!;
        const rp = pitchRadius(g.teeth!);
        const off = G.y - W.y;
        if (Math.abs(Math.abs(off) - rp - WORM_R) < MESH_TOL && Math.abs(G.x - W.x) < 8) {
          links.push({ kind: "worm", worm: w, gear: g, side: off > 0 ? 1 : -1 });
          linked = true;
        }
      }
      const gv = pair("geneva-drive", "geneva-wheel");
      if (gv) {
        const [dr, wh] = gv as [Element, Element];
        const D = ax.get(dr.axle)!;
        const Wh = ax.get(wh.axle)!;
        if (Math.abs(Math.hypot(Wh.x - D.x, Wh.y - D.y) - GENEVA_C) < 1) {
          links.push({ kind: "geneva", drive: dr, wheel: wh, phi: Math.atan2(Wh.y - D.y, Wh.x - D.x) });
          linked = true;
        }
      }
      if (!linked && a.kind !== "arm" && b.kind !== "arm" && a.kind !== "rack" && b.kind !== "rack" && a.kind !== "worm" && b.kind !== "worm") {
        if (d < outerRadius(a) + outerRadius(b) - 1.5) collisions.push({ a, b });
      }
    }
  }
  const byId = new Map(els.map((e) => [e.id, e]));
  for (const belt of m.belts) {
    const a = byId.get(belt.a);
    const b = byId.get(belt.b);
    if (a && b && a.axle !== b.axle) links.push({ kind: "belt", a, b, crossed: !!belt.crossed, belt });
  }
  return { links, collisions };
}

/** Bir dişlinin, b'ye göre kavrama konumuna oturacağı nokta. */
export function meshPoint(from: { x: number; y: number }, fromRadius: number, toRadius: number, angle: number) {
  const d = fromRadius + toRadius;
  return { x: from.x + d * Math.cos(angle), y: from.y + d * Math.sin(angle) };
}

export const pendulumPeriod = (lengthMm: number) => 2 * Math.PI * Math.sqrt(lengthMm / G_MM);
export const beltRadius = (e: Element) => (e.kind === "gear" ? pitchRadius(e.teeth!) : e.radius ?? 20);
