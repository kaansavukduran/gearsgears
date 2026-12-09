// Atölye modelinin izometrik 3B çizimi. Aynı Machine ve Solution'ı kullanır: 2B tuval ile aynı açılar,
// aynı diş fazı, aynı kayış ve kremayer konumu. Parçalar delikli bir tahta üstünde, katman katman durur.
import {
  type Plane, type Point3, type Projection, type Plan,
  extrude, cylinder, slabOf, insetPlan, planOutline, corners, iso, ring, onTop, circleRing, depthOf, pathOf,
  solidSvg, lineSvg, dotsSvg, fitProjection, boxCorners, topTicks, sideSeam, dotGrid, knurl, faceTextSvg, topMatrix, segment,
} from "../../kit/iso-kit";
import * as G from "../../kit/lathe.mjs";
import {
  type Machine, type Element, type Axle,
  MODULE, WORM_R, GENEVA_PIN, GENEVA_SLOTS, GENEVA_C, pitchRadius, beltRadius, pendulumPeriod,
} from "../engine/model";
import { type Solution, digitOf } from "../engine/solve";
import { boundsOf } from "../workshop/render";

export const BASE_H = 8;
export const TH = 6;
export const LZ = (layer: number) => BASE_H + 8 + layer * 11;

type Item = { d: number; svg: string };

const TAU = Math.PI * 2;
const polar = (c: Plane, r: number, a: number): Plane => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];

export function gearOutline(c: Plane, teeth: number, angle: number): Plane[] {
  const r = pitchRadius(teeth);
  const tip = r + MODULE;
  const root = r - 1.25 * MODULE;
  const p = TAU / teeth;
  const out: Plane[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = angle + k * p;
    for (const [rr, f] of [[root, -0.5], [root, -0.3], [tip, -0.15], [tip, 0.15], [root, 0.3]] as const) out.push(polar(c, rr, a + f * p));
  }
  return out;
}

export function sawOutline(c: Plane, teeth: number, angle: number, R: number, depth: number, rise = 0.85): Plane[] {
  const out: Plane[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = angle + (k * TAU) / teeth;
    out.push(polar(c, R - depth, a));
    out.push(polar(c, R, a + (rise * TAU) / teeth));
  }
  return out;
}

/** Kalınlığı olan düz çubuk (üstten iki yarım daire + iki kenar). */
export function barRing(a: Plane, b: Plane, w: number, steps = 8): Plane[] {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const out: Plane[] = [];
  for (let i = 0; i <= steps; i++) out.push(polar(b, w / 2, ang - Math.PI / 2 + (Math.PI * i) / steps));
  for (let i = 0; i <= steps; i++) out.push(polar(a, w / 2, ang + Math.PI / 2 + (Math.PI * i) / steps));
  return out;
}

/** Malta haçı tekerleği: dış daire, 4 yarık ve kilit girintileri. */
export function genevaOutline(c: Plane, angle: number): Plane[] {
  const R = GENEVA_C * Math.cos(Math.PI / GENEVA_SLOTS);
  const slotIn = GENEVA_C - GENEVA_PIN - 2.5;
  const hw = 2.6;
  const notchR = GENEVA_PIN - 6 + 1.5;
  const out: Plane[] = [];
  const N = 36;
  for (let k = 0; k < GENEVA_SLOTS; k++) {
    const a = angle + (k * TAU) / GENEVA_SLOTS;
    const dirx = Math.cos(a), diry = Math.sin(a);
    const nx = -diry, ny = dirx;
    const at = (along: number, side: number): Plane => [c[0] + dirx * along + nx * side, c[1] + diry * along + ny * side];
    // yarık: dışarıdan içeri, karşı kenardan dışarı
    out.push(at(Math.sqrt(R * R - hw * hw), -hw), at(slotIn, -hw), at(slotIn, hw), at(Math.sqrt(R * R - hw * hw), hw));
    // yarıktan sonraki dış kenar: kilit girintisi ile
    const a0 = a + Math.asin(hw / R);
    const a1 = a + TAU / GENEVA_SLOTS - Math.asin(hw / R);
    const b = a + Math.PI / GENEVA_SLOTS;
    const nc: Plane = polar(c, GENEVA_C, b);
    for (let i = 0; i <= N; i++) {
      const phi = a0 + ((a1 - a0) * i) / N;
      // ışın c → phi ile girinti dairesinin ilk kesişimi
      const ux = Math.cos(phi), uy = Math.sin(phi);
      const ox = c[0] - nc[0], oy = c[1] - nc[1];
      const bq = ox * ux + oy * uy;
      const cq = ox * ox + oy * oy - notchR * notchR;
      const disc = bq * bq - cq;
      let r = R;
      if (disc > 0) {
        const t1 = -bq - Math.sqrt(disc);
        if (t1 > 0 && t1 < R) r = t1;
      }
      out.push(polar(c, r, phi));
    }
  }
  return out;
}

export function tangents(ax: number, ay: number, ra: number, bx: number, by: number, rb: number, crossed: boolean) {
  const dx = bx - ax, dy = by - ay;
  const d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const out: [Plane, Plane][] = [];
  for (const side of [1, -1]) {
    const r2 = crossed ? -rb : rb;
    const cc = (ra - r2) / d;
    if (Math.abs(cc) > 1) continue;
    const a = base + side * Math.acos(cc);
    out.push([[ax + ra * Math.cos(a), ay + ra * Math.sin(a)], [bx + r2 * Math.cos(a), by + r2 * Math.sin(a)]]);
  }
  return out;
}

export interface IsoMachine {
  width: number;
  height: number;
  P: Projection;
  base: string;
  frame(s: Solution, t: number): string;
  /** The same parts as frame(), one SVG string per part, back to front. */
  parts(s: Solution, t: number): string[];
}

export function buildIsoMachine(m: Machine, width = 640, height = 420): IsoMachine {
  const b = boundsOf(m, 26);
  const BASE: Plan = { x: b.x0, y: b.y0, w: b.x1 - b.x0, d: b.y1 - b.y0, r: 6 };
  const maxLayer = Math.max(0, ...m.elements.map((e) => e.layer));
  const P = fitProjection(boxCorners(BASE, -4, LZ(maxLayer) + TH + 22), width, height, { pad: 26 });
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  const byId = new Map(m.elements.map((e) => [e.id, e]));
  const D = (p: Point3) => depthOf(p, P);

  // ---- Durağan: tahta ----
  const parts: string[] = [];
  for (const [x, y] of corners(BASE, 12)) parts.push(solidSvg(cylinder(x, y, 6, -4, 4, P, 24), { tone: "lo", halo: true }));
  const groove = lineSvg(planOutline(insetPlan(BASE, 4), BASE_H, P), { tone: "faint" });
  const seam = lineSvg(sideSeam(BASE, BASE_H - 3, P), { tone: "faint" });
  const screwsAt = corners(BASE, 8);
  const screwRings = screwsAt.map(([x, y]) => lineSvg(ring(x, y, 1.5, BASE_H, P, 18), { tone: "lo" })).join("");
  const gx0 = Math.ceil((BASE.x + 14) / 15) * 15, gy0 = Math.ceil((BASE.y + 14) / 15) * 15;
  const cols = Math.max(0, Math.floor((BASE.x + BASE.w - 14 - gx0) / 15) + 1);
  const rows = Math.max(0, Math.floor((BASE.y + BASE.d - 14 - gy0) / 15) + 1);
  const holes = dotsSvg(dotGrid(gx0, gy0, cols, rows, 15, BASE_H, P), { size: 0.45, tone: "faint" });
  const ruleY = BASE.y + BASE.d - 4;
  const ticks = topTicks(BASE.x + 12, BASE.x + BASE.w - 12, 5, 5, ruleY, BASE_H, [-2, -3.6], P, "x");
  const rule = lineSvg(onTop([[BASE.x + 10, ruleY], [BASE.x + BASE.w - 10, ruleY]], BASE_H, P), { tone: "faint" });
  parts.push(solidSvg(slabOf(BASE, 0, BASE_H, P, 8, 1), {
    tone: "lo", halo: true,
    inner: groove + seam + holes + rule + lineSvg(ticks.minor, { tone: "lo" }) + lineSvg(ticks.major, { tone: "mid" }) + screwRings + dotsSvg(screwsAt.map(([x, y]) => iso([x, y, BASE_H], P)), { size: 0.5, tone: "mid" }),
  }));
  const label = { x: BASE.x + BASE.w - 46, y: BASE.y + 9, w: 36, d: 14, r: 1.2 };
  const lines = [0, 1, 2].map((i) => onTop([[label.x + 4, label.y + 4 + i * 3], [label.x + label.w - 4 - i * 5, label.y + 4 + i * 3]], BASE_H + 1, P)).join("");
  parts.push(solidSvg(slabOf(label, BASE_H, 1, P, 6, 0.3), { tone: "mid", inner: lineSvg(lines, { tone: "lo", free: true }) + dotsSvg(corners(label, 2).map(([x, y]) => iso([x, y, BASE_H + 1], P)), { size: 0.4, tone: "mid" }) }));
  const base = parts.join("");

  // Vurgu: çıkış mili varsa o, yoksa sürücü
  const accentAxle = m.axles.find((a) => a.output)?.id ?? m.axles.find((a) => a.driver)?.id;

  const elementItems = (e: Element, A: Axle, s: Solution, t: number): Item[] => {
    const th = s.angle(A.id, t);
    const c: Plane = [A.x, A.y];
    const z = LZ(e.layer);
    const top = z + TH;
    const lit = A.id === accentAxle && e.layer === Math.max(...m.elements.filter((x) => x.axle === A.id).map((x) => x.layer));
    const jam = s.jammed(A.id);
    const edge = jam ? lineSvg(ring(c[0], c[1], 4, top, P, 20), { tone: "red" }) : "";
    const here = D([c[0], c[1], z + TH / 2]);
    const out: Item[] = [];
    switch (e.kind) {
      case "gear": {
        const r = pitchRadius(e.teeth!);
        const rim = r - 1.25 * MODULE - 3;
        const inner: string[] = [lineSvg(ring(c[0], c[1], r, top, P, 72), { tone: "faint" })];
        if (rim > 12) {
          inner.push(lineSvg(ring(c[0], c[1], rim, top, P, 64), { tone: "lo" }));
          const web = 8;
          const n = Math.max(4, Math.min(8, Math.floor((Math.PI * (rim + web) / 2) / ((rim - web) / 2 + 4))));
          for (let k = 0; k < n; k++) {
            const hc = polar(c, (rim + web) / 2, th + ((k + 0.5) * TAU) / n);
            const hr = Math.min((rim - web) / 2 - 1, ((rim + web) / 2) * 0.3);
            inner.push(`<path class="iso-shade" data-shade="0" d="${ring(hc[0], hc[1], hr, top, P, 24)}"/>`, lineSvg(ring(hc[0], hc[1], hr, top, P, 24), { tone: "mid" }));
          }
        }
        const mark = polar(c, Math.max(rim, 7) - 2.5, th);
        inner.push(dotsSvg([iso([mark[0], mark[1], top], P)], { size: 0.8, tone: "hi" }));
        out.push({ d: here, svg: solidSvg(extrude(gearOutline(c, e.teeth!, th), z, TH, P, { convex: false }), { tone: "hi", lit, inner: inner.join("") + edge }) });
        out.push({ d: here + 0.01, svg: solidSvg(cylinder(c[0], c[1], Math.min(6, r * 0.5), top, 2.5, P, 28, 0.4), { tone: "mid" }) });
        break;
      }
      case "pulley":
      case "drum": {
        const r = e.radius ?? 20;
        const flange = (z0: number) => solidSvg(cylinder(c[0], c[1], r + 2, z0, 1.5, P, 48, 0.3), { tone: "hi", lit });
        const coreH = TH - 3;
        const spokes = (r > 14 ? [0, 1, 2, 3].map((k) => lineSvg(onTop([polar(c, 6, th + (k * TAU) / 4), polar(c, r - 2, th + (k * TAU) / 4)], top, P), { tone: "lo" })).join("") : "")
          + lineSvg(ring(c[0], c[1], r - 2, top, P, 48), { tone: "faint" })
          + lineSvg(onTop([polar(c, 5, th), polar(c, r, th)], top, P), { tone: "hi" });
        out.push({ d: here, svg: flange(z) + solidSvg(cylinder(c[0], c[1], r, z + 1.5, coreH, P, 48), { tone: "mid" }) + solidSvg(cylinder(c[0], c[1], r + 2, z + 1.5 + coreH, 1.5, P, 48, 0.3), { tone: "hi", lit, inner: spokes + edge }) });
        out.push({ d: here + 0.01, svg: solidSvg(cylinder(c[0], c[1], 4.5, top, 2.5, P, 24, 0.3), { tone: "mid" }) });
        if (e.kind === "drum") {
          const len = Math.max(10, Math.min(160, 50 + s.linear(e.id, t)));
          const rx = c[0] + r + 1;
          const zr = z + 1.5 + coreH / 2;
          const w: Plan = { x: rx - 7, y: c[1] + len, w: 14, d: 12, r: 1.5 };
          const wTop = BASE_H + 10;
          const rope = lineSvg(segment([rx, c[1], zr], [rx, c[1] + len, zr], P) + segment([rx, c[1] + len, zr], [rx, c[1] + len + 2, wTop], P), { tone: "mid" });
          const block = solidSvg(slabOf(w, BASE_H, 10, P, 6, 0.6), { tone: "hi", lit: !accentAxle, inner: lineSvg(onTop([[w.x + 3, w.y + 4], [w.x + w.w - 3, w.y + 4]], wTop, P), { tone: "lo" }) + dotsSvg([iso([rx, c[1] + len + 2, wTop], P)], { size: 0.8, tone: "mid" }) });
          out.push({ d: D([rx, c[1] + len / 2, zr]), svg: rope });
          out.push({ d: D([rx, c[1] + len + 6, BASE_H + 5]), svg: block });
        }
        break;
      }
      case "arm": {
        const L = e.length ?? 40;
        const tip = polar(c, L, th);
        const bar = solidSvg(extrude(barRing(c, tip, 7), z + 1, 3.5, P), { tone: "hi", lit });
        out.push({ d: D([(c[0] + tip[0]) / 2, (c[1] + tip[1]) / 2, z + 2]), svg: bar });
        const knob = cylinder(tip[0], tip[1], 3.4, z + 4.5, 10, P, 24, 0.5);
        out.push({ d: D([tip[0], tip[1], z + 9]), svg: solidSvg(cylinder(tip[0], tip[1], 1.8, z + 4.5, 2, P, 16), { tone: "mid" }) + solidSvg(knob, { tone: "hi", lit: A.driver ? true : lit, inner: lineSvg(knurl(tip[0], tip[1], 3.4, z + 6, z + 13.5, 14, P), { tone: "lo" }) }) });
        break;
      }
      case "cam": {
        const lift = e.lift ?? 10;
        const ecc = lift / 2;
        const rr = 12 + ecc;
        const cc = polar(c, ecc, th);
        out.push({ d: here, svg: solidSvg(extrude(circleRing(cc[0], cc[1], rr, 48), z, TH, P), { tone: "hi", lit, inner: lineSvg(ring(c[0], c[1], 4, top, P, 20), { tone: "mid" }) + edge }) });
        const fy = cc[1] - rr;
        const rod: Plan = { x: c[0] - 2, y: fy - 34, w: 4, d: 34, r: 1 };
        const shoe: Plan = { x: c[0] - 8, y: fy - 40, w: 16, d: 6, r: 1 };
        const guide: Plan = { x: c[0] - 7, y: c[1] - rr - 26, w: 14, d: 5, r: 1 };
        out.push({ d: D([c[0], c[1] - rr - 24, BASE_H]), svg: solidSvg(slabOf(guide, BASE_H, z + 6 - BASE_H, P, 4, 0.4), { tone: "lo" }) });
        out.push({ d: D([c[0], fy - 17, z + 2]), svg: solidSvg(slabOf(rod, z + 1, 4, P, 4, 0.3), { tone: "mid" }) });
        out.push({ d: D([c[0], fy - 37, z + 3]), svg: solidSvg(slabOf(shoe, z, 7, P, 4, 0.5), { tone: "hi", lit: !lit && !!A.output }) });
        break;
      }
      case "counter": {
        const R = 20;
        const H = TH + 3;
        const digits: string[] = [];
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 - th + ((k + 0.5) * TAU) / 10;
          const p = polar(c, R - 6, a);
          digits.push(faceTextSvg(topMatrix(p, z + H, P, "x"), String(k), { size: 4.5, tone: "mid", anchor: "middle" }));
        }
        const ticks = Array.from({ length: 10 }, (_, k) => {
          const a = -Math.PI / 2 - th + (k * TAU) / 10;
          return onTop([polar(c, R - 2.5, a), polar(c, R, a)], z + H, P);
        }).join("");
        out.push({ d: here, svg: solidSvg(cylinder(c[0], c[1], R, z, H, P, 56, 0.5), { tone: "hi", inner: lineSvg(ticks, { tone: "lo" }) + digits.join("") + edge }) });
        const win: Plan = { x: c[0] - 6, y: c[1] - R - 11, w: 12, d: 10, r: 1 };
        const d = digitOf(th);
        out.push({ d: D([c[0], c[1] - R - 6, z + H]), svg: solidSvg(slabOf(win, BASE_H, z + H + 1 - BASE_H, P, 4, 0.5), { tone: "mid", lit: true, inner: faceTextSvg(topMatrix([c[0], c[1] - R - 6], z + H + 1, P, "x"), String(d), { size: 7, tone: "hi", anchor: "middle" }) }) });
        break;
      }
      case "ratchet": {
        const z0 = e.teeth ?? 12;
        out.push({ d: here, svg: solidSvg(extrude(sawOutline(c, z0, th, 20, 4), z, TH, P, { convex: false }), { tone: "hi", lit, inner: lineSvg(ring(c[0], c[1], 5, top, P, 20), { tone: "mid" }) + edge }) });
        const dir = A.reverse ? -1 : 1;
        const piv: Plane = [c[0] + 26, c[1] - 14 * dir];
        const tipP: Plane = [c[0] + 18, c[1] - 3 * dir];
        out.push({ d: D([piv[0], piv[1], z + 3]), svg: solidSvg(cylinder(piv[0], piv[1], 2.4, BASE_H, z + TH + 2 - BASE_H, P, 18), { tone: "lo" }) + solidSvg(extrude(barRing(piv, tipP, 4), z + 1, 4, P), { tone: "mid", lit: jam }) });
        break;
      }
      case "geneva-drive": {
        const pin = polar(c, GENEVA_PIN, th);
        out.push({ d: here, svg: solidSvg(cylinder(c[0], c[1], GENEVA_PIN - 6, z, TH, P, 40, 0.4), { tone: "hi", inner: edge }) });
        out.push({ d: here + 0.02, svg: solidSvg(extrude(barRing(c, pin, 6), top - 2, 2, P), { tone: "mid" }) });
        out.push({ d: D([pin[0], pin[1], top + 1]), svg: solidSvg(cylinder(pin[0], pin[1], 2.2, z, TH + 3, P, 18, 0.3), { tone: "hi", lit: true }) });
        break;
      }
      case "geneva-wheel": {
        out.push({ d: here, svg: solidSvg(extrude(genevaOutline(c, th), z, TH, P, { convex: false }), { tone: "hi", lit, inner: lineSvg(ring(c[0], c[1], 4, top, P, 20), { tone: "mid" }) + edge }) });
        break;
      }
      case "worm": {
        const L = 40;
        const zc = z + TH / 2;
        const F = G.frameAlong([c[0] - L / 2, c[1], zc], [1, 0, 0]);
        const pitch = Math.PI * MODULE;
        const blocks = [-L / 2 - 10, L / 2 + 4].map((x0) => solidSvg(slabOf({ x: c[0] + x0, y: c[1] - 5, w: 6, d: 10, r: 1 }, BASE_H, zc + 4 - BASE_H, P, 4, 0.4), { tone: "lo", inner: lineSvg(ring(c[0] + x0 + 3, c[1], 1.4, zc + 4, P, 14), { tone: "mid" }) })).join("");
        const shaft = solidSvg(G.disc(-12, L + 12, 2.4, F, P), { tone: "mid" });
        // Sarmal diş: yüzeyde, izleyiciye bakan parçalar
        const helix: string[] = [];
        for (let turn = 0; turn < Math.ceil(L / pitch) + 1; turn++) {
          let run: Point3[] = [];
          for (let i = 0; i <= 48; i++) {
            const sPos = (turn + i / 48) * pitch - ((th / TAU) * pitch) % pitch - pitch;
            if (sPos < 0 || sPos > L) { if (run.length > 1) helix.push(pathOf(run.map((p) => iso(p, P)))); run = []; continue; }
            const ang = (i / 48) * TAU;
            const p = G.pointOf(F, sPos, WORM_R, ang);
            const axisP = G.pointOf(F, sPos, 0, 0);
            if (D(p) >= D(axisP)) run.push(p);
            else { if (run.length > 1) helix.push(pathOf(run.map((q) => iso(q, P)))); run = []; }
          }
          if (run.length > 1) helix.push(pathOf(run.map((p) => iso(p, P))));
        }
        const body = solidSvg(G.solidOf([[0, WORM_R], [L, WORM_R]], F, P), { tone: "hi", lit, inner: lineSvg(helix.join(""), { tone: "lo" }) });
        out.push({ d: here - 0.02, svg: blocks });
        out.push({ d: here, svg: shaft + body });
        break;
      }
      case "rack": {
        const L = e.length ?? 120;
        const sx = Math.max(-L, Math.min(L, s.linear(e.id, t)));
        const pitch = Math.PI * MODULE;
        const x0 = c[0] + sx - L / 2;
        const pts: Plane[] = [[x0, c[1] + 8]];
        for (let x = 0; x < L - pitch * 0.9; x += pitch) {
          pts.push([x0 + x, c[1] + 1.9], [x0 + x + pitch * 0.2, c[1] - MODULE], [x0 + x + pitch * 0.45, c[1] - MODULE], [x0 + x + pitch * 0.65, c[1] + 1.9]);
        }
        pts.push([x0 + L, c[1] + 1.9], [x0 + L, c[1] + 8]);
        const rail: Plan = { x: c[0] - L, y: c[1] + 8.5, w: 2 * L, d: 5, r: 1 };
        const railTicks = topTicks(rail.x + 4, rail.x + rail.w - 4, 6, 5, rail.y + rail.d, z, [-1.4, -2.6], P, "x");
        out.push({ d: D([c[0], c[1] + 11, BASE_H]), svg: solidSvg(slabOf(rail, BASE_H, z - BASE_H, P, 4, 0.4), { tone: "lo", inner: lineSvg(railTicks.minor, { tone: "faint" }) + lineSvg(railTicks.major, { tone: "lo" }) }) });
        out.push({ d: D([c[0] + sx, c[1] + 3, z + 3]), svg: solidSvg(extrude(pts, z, TH, P, { convex: false }), { tone: "hi", lit: lit || !!A.output || !accentAxle, inner: lineSvg(onTop([[x0 + 2, c[1] + 5], [x0 + L - 2, c[1] + 5]], top, P), { tone: "faint" }) }) });
        break;
      }
      case "escapement": {
        const zt = e.teeth ?? 30;
        const R = pitchRadius(zt) * 0.8;
        out.push({ d: here, svg: solidSvg(extrude(sawOutline(c, zt, th, R, 3, 0.3), z, TH, P, { convex: false }), { tone: "hi", lit, inner: lineSvg(ring(c[0], c[1], R - 8, top, P, 48), { tone: "faint" }) + edge }) });
        const dl = A.driver?.kind === "escapement" ? A.driver : { length: 994 };
        const T = pendulumPeriod(dl.length);
        const swing = 0.18 * Math.sin((TAU * t) / T);
        const Lp = Math.min(150, 40 + dl.length / 12);
        const piv: Plane = [c[0], c[1] - R - 8];
        const bob: Plane = [piv[0] + Math.sin(swing) * Lp, piv[1] + Math.cos(swing) * Lp];
        const zp = top + 3;
        const pal1: Plane = [piv[0] + Math.cos(Math.PI + 0.9 + swing) * 14, piv[1] + Math.sin(0.9 - swing) * 14];
        const pal2: Plane = [piv[0] + Math.cos(-0.9 + swing) * 14, piv[1] + Math.sin(0.9 + swing) * 14];
        out.push({ d: D([piv[0], piv[1], zp]), svg: solidSvg(cylinder(piv[0], piv[1], 3, BASE_H, zp + 2 - BASE_H, P, 18), { tone: "lo" })
          + solidSvg(extrude(barRing(piv, pal1, 3), z + 1, 3, P), { tone: "mid" }) + solidSvg(extrude(barRing(piv, pal2, 3), z + 1, 3, P), { tone: "mid" }) });
        out.push({ d: D([bob[0], bob[1], zp]) + 50, svg: solidSvg(extrude(barRing(piv, bob, 2.4), zp, 1.6, P), { tone: "mid" }) + solidSvg(cylinder(bob[0], bob[1], 7, zp - 2, 5, P, 36, 0.6), { tone: "hi", lit: true }) + solidSvg(cylinder(piv[0], piv[1], 2, zp + 1.6, 1.5, P, 14), { tone: "hi" }) });
        break;
      }
    }
    return out;
  };

  // Miller ve kayışlar zamanla değişmez: bir kez kurulur.
  const fixed: Item[] = [];
  {
    const items = fixed;
    // Miller: tahtadan en üst parçaya; parçalar arası parçalara bölünür
    for (const a of m.axles) {
      const els = m.elements.filter((e) => e.axle === a.id && e.kind !== "rack" && e.kind !== "worm");
      if (!els.length && !a.driver) continue;
      const levels = [...new Set(els.map((e) => e.layer))].sort();
      const stops = [BASE_H, ...levels.map((l) => LZ(l)), (levels.length ? LZ(levels.at(-1)!) + TH + 2.5 : BASE_H + 14)];
      items.push({ d: D([a.x, a.y, BASE_H]) - 0.05, svg: solidSvg(cylinder(a.x, a.y, 5, BASE_H, 2.5, P, 24, 0.4), { tone: "lo" }) });
      for (let i = 0; i + 1 < stops.length; i++) {
        const z0 = i === 0 ? BASE_H + 2.5 : stops[i]! + TH;
        const z1 = stops[i + 1]!;
        if (z1 - z0 > 0.2) items.push({ d: D([a.x, a.y, (z0 + z1) / 2]), svg: solidSvg(cylinder(a.x, a.y, 2.4, z0, z1 - z0, P, 18), { tone: "mid" }) });
      }
      const capZ = stops.at(-1)!;
      if (a.driver || a.output) {
        const isAccent = a.id === accentAxle;
        items.push({ d: D([a.x, a.y, capZ + 3]), svg: solidSvg(cylinder(a.x, a.y, 3.2, capZ, 3, P, 20, 0.4), { tone: "hi", lit: isAccent }) + dotsSvg([iso([a.x, a.y, capZ + 3], P)], { size: 0.6, tone: "mid" }) });
      }
    }
    for (const bl of m.belts) {
      const ea = byId.get(bl.a), eb = byId.get(bl.b);
      if (!ea || !eb) continue;
      const A = ax.get(ea.axle)!, B = ax.get(eb.axle)!;
      const zb = LZ(ea.layer) + TH / 2;
      for (const [p1, p2] of tangents(A.x, A.y, beltRadius(ea) + 1, B.x, B.y, beltRadius(eb) + 1, !!bl.crossed)) {
        const band = pathOf([iso([p1[0], p1[1], zb + 1.4], P), iso([p2[0], p2[1], zb + 1.4], P), iso([p2[0], p2[1], zb - 1.4], P), iso([p1[0], p1[1], zb - 1.4], P)], true);
        items.push({ d: D([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, zb]), svg: `<path class="iso-shade" data-shade="2" d="${band}"/>` + lineSvg(band, { tone: "mid" }) });
      }
    }
  }

  const partsOf = (s: Solution, t: number) => {
    const items: Item[] = [...fixed];
    for (const e of m.elements) items.push(...elementItems(e, ax.get(e.axle)!, s, t));
    items.sort((p, q) => p.d - q.d);
    return items.map((i) => i.svg);
  };
  const frame = (s: Solution, t: number) => partsOf(s, t).join("");

  return { width, height, P, base, frame, parts: partsOf };
}
