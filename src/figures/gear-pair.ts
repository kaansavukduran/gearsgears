// Fig 0 · İki çark. Model: z1 = 24 (sürücü), z2 = 12 (sürülen), modül 3.
// Sürülen açı = −(z1/z2) · sürücü açısı + yarım diş kayması. Okuma değeri aynı modelden gelir.
import {
  type Plane, type Projection, type Point3,
  extrude, cylinder, slabOf, insetPlan, planOutline, corners, iso, ring, onTop,
  solidSvg, lineSvg, dotsSvg, figureSvg, fitProjection, boxCorners, topTicks, knurl, sideSeam,
} from "../../kit/iso-kit";

export const MODULE = 3;
export const Z1 = 24;
export const Z2 = 12;
export const RATIO = Z1 / Z2;
const R1 = (MODULE * Z1) / 2;
const R2 = (MODULE * Z2) / 2;
const C1: Plane = [72, 66];
const C2: Plane = [C1[0] + R1 + R2, 66];
const BASE = { x: 0, y: 0, w: 200, d: 132, r: 6 };
const BASE_H = 8;
const BOSS_H = 8;
const GEAR_Z = BASE_H + BOSS_H;
const GEAR_H = 6;

export const drivenAngle = (driver: number) => -RATIO * driver + Math.PI / Z2;

function gearRing(c: Plane, teeth: number, angle: number): Plane[] {
  const r = (MODULE * teeth) / 2;
  const tip = r + MODULE;
  const root = r - 1.25 * MODULE;
  const p = (Math.PI * 2) / teeth;
  const out: Plane[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = angle + k * p;
    for (const [rr, f] of [[root, -0.5], [root, -0.3], [tip, -0.15], [tip, 0.15], [root, 0.3]] as const) {
      out.push([c[0] + rr * Math.cos(a + f * p), c[1] + rr * Math.sin(a + f * p)]);
    }
  }
  return out;
}

function gearStack(P: Projection, c: Plane, teeth: number, angle: number, lit: boolean, crank: boolean) {
  const r = (MODULE * teeth) / 2;
  const top = GEAR_Z + GEAR_H;
  const parts: string[] = [];
  parts.push(solidSvg(cylinder(c[0], c[1], 10, BASE_H, BOSS_H, P, 32, 0.6), { tone: "mid" }));
  const body = extrude(gearRing(c, teeth, angle), GEAR_Z, GEAR_H, P, { convex: false });
  const holes: string[] = [];
  const rim = r - 1.25 * MODULE - 3;
  const web = 13;
  if (rim - web > 6) {
    const n = 4;
    for (let k = 0; k < n; k++) {
      const a = angle + (k + 0.5) * ((Math.PI * 2) / n);
      const hr = (rim - web) / 2 - 0.5;
      const hc: Plane = [c[0] + ((rim + web) / 2) * Math.cos(a), c[1] + ((rim + web) / 2) * Math.sin(a)];
      holes.push(`<path class="iso-shade" data-shade="0" d="${ring(hc[0], hc[1], hr, top, P, 28)}"/>`);
      holes.push(lineSvg(ring(hc[0], hc[1], hr, top, P, 28), { tone: "mid" }));
    }
  }
  const pitch = lineSvg(ring(c[0], c[1], r, top, P, 72), { tone: "faint" });
  const rimLine = lineSvg(ring(c[0], c[1], rim, top, P, 64), { tone: "lo" });
  const mark: Plane = [c[0] + (rim - 3) * Math.cos(angle), c[1] + (rim - 3) * Math.sin(angle)];
  parts.push(solidSvg(body, { tone: lit ? "hi" : "hi", lit, inner: pitch + rimLine + holes.join("") }));
  parts.push(solidSvg(cylinder(c[0], c[1], 8, top, 4, P, 32, 0.5), { tone: "hi" }));
  const pinAt = (k: number): Point3 => {
    const a = angle + (k * Math.PI) / 2 + Math.PI / 4;
    return [c[0] + 5.5 * Math.cos(a), c[1] + 5.5 * Math.sin(a), top + 4];
  };
  parts.push(dotsSvg([0, 1, 2, 3].map((k) => iso(pinAt(k), P)), { size: 0.55, tone: "mid" }));
  parts.push(solidSvg(cylinder(c[0], c[1], 2.6, top + 4, 2, P, 24, 0.3), { tone: "mid" }));
  parts.push(dotsSvg([iso([mark[0], mark[1], top], P)], { size: 0.9, tone: "hi" }));
  if (crank) {
    const kc: Plane = [c[0] + (rim - 9) * Math.cos(angle + Math.PI), c[1] + (rim - 9) * Math.sin(angle + Math.PI)];
    parts.push(solidSvg(cylinder(kc[0], kc[1], 2.2, top, 4, P, 20), { tone: "mid" }));
    const k = cylinder(kc[0], kc[1], 3.6, top + 4, 12, P, 28, 0.6);
    parts.push(solidSvg(k, { tone: "hi", lit: true, inner: lineSvg(knurl(kc[0], kc[1], 3.6, top + 5.5, top + 14.5, 18, P), { tone: "lo" }) }));
  }
  return parts.join("");
}

export interface GearFigure {
  width: number;
  height: number;
  P: Projection;
  base: string;
  moving: (driver: number) => string;
}

export function buildGearFigure(): GearFigure {
  const width = 640;
  const height = 400;
  const pts = boxCorners(BASE, -4, GEAR_Z + GEAR_H + 18);
  const P = fitProjection(pts, width, height, { pad: 28 });
  const parts: string[] = [];
  // Ayaklar
  for (const [x, y] of corners(BASE, 14)) parts.push(solidSvg(cylinder(x, y, 7, -4, 4, P, 28), { tone: "lo", halo: true }));
  // Taban plakası, oluk, vidalar, cetvel, etiket plakası
  const groove = lineSvg(planOutline(insetPlan(BASE, 4), BASE_H, P), { tone: "faint" });
  const seam = lineSvg(sideSeam(BASE, BASE_H - 3, P), { tone: "faint" });
  const screws = corners(BASE, 9).map(([x, y]) => iso([x, y, BASE_H], P));
  const screwRings = corners(BASE, 9).map(([x, y]) => lineSvg(ring(x, y, 1.6, BASE_H, P, 20), { tone: "lo" })).join("");
  const ticks = topTicks(20, 180, 4, 5, BASE.d - 4, BASE_H, [-2.2, -4], P, "x");
  const rule = lineSvg(onTop([[16, BASE.d - 4], [184, BASE.d - 4]], BASE_H, P), { tone: "faint" });
  parts.push(solidSvg(slabOf(BASE, 0, BASE_H, P, 8, 1.2), { tone: "lo", halo: true, inner: groove + seam + rule + lineSvg(ticks.minor, { tone: "lo" }) + lineSvg(ticks.major, { tone: "mid" }) + screwRings + dotsSvg(screws, { size: 0.5, tone: "mid" }) }));
  const label = { x: 148, y: 14, w: 40, d: 18, r: 1.5 };
  const lines = [0, 1, 2].map((i) => onTop([[label.x + 5, label.y + 5 + i * 4], [label.x + label.w - 5 - i * 6, label.y + 5 + i * 4]], BASE_H + 1, P)).join("");
  parts.push(solidSvg(slabOf(label, BASE_H, 1, P, 6, 0.4), { tone: "mid", inner: lineSvg(lines, { tone: "lo", free: true }) + dotsSvg(corners(label, 2.2).map(([x, y]) => iso([x, y, BASE_H + 1], P)), { size: 0.4, tone: "mid" }) }));
  const base = parts.join("");
  const moving = (driver: number) => {
    const g1 = gearStack(P, C1, Z1, driver, false, true);
    const g2 = gearStack(P, C2, Z2, drivenAngle(driver), true, false);
    return g1 + g2;
  };
  return { width, height, P, base, moving };
}

export function gearFigureSvg(fig: GearFigure, label: string, driver: number) {
  return figureSvg({ width: fig.width, height: fig.height, label, body: `<g>${fig.base}</g><g data-moving>${fig.moving(driver)}</g>` });
}

export const C = { C1, C2, R1, R2 };
