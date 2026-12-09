// Basit makinelerin izometrik 3B figürleri: kaldıraç, eğik düzlem, makara bloğu, çıkrık, volan, yay matkabı.
// Değerler widgets/simple.ts içindeki aynı parametrelerden gelir. Birim: dünya birimi ≈ 1 px.
import {
  type Plan, type Point3, type Projection, type Plane,
  cylinder, slabOf, insetPlan, planOutline, corners, iso, ring, onTop, pathOf, extrude,
  solidSvg, lineSvg, dotsSvg, fitProjection, boxCorners, topTicks, sideSeam, segment, faceTextSvg, topMatrix,
} from "../../kit/iso-kit";
import * as G from "../../kit/lathe.mjs";
import type { SimpleKind } from "../widgets/simple";

export interface SimpleState { phase: number; angle: number; strokeT: number }

const BENCH_H = 10;
const TAU = Math.PI * 2;
/** y ekseni boyunca uzanan prizmalar için çerçeve: u = x, v = z, a = −y. s = −y. */
const FY = G.frameOf([0, 0, 0], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
const prismY = (poly: [number, number][], y0: number, y1: number, P: Projection) => G.prismOf(FY, poly, -y1, -y0, P);
const rot = (cx: number, cz: number, a: number) => (x: number, z: number): [number, number] => {
  const dx = x - cx, dz = z - cz;
  return [cx + dx * Math.cos(a) - dz * Math.sin(a), cz + dx * Math.sin(a) + dz * Math.cos(a)];
};
/** y ekseni boyunca dönen parça çerçevesi: açı 0 = +x, π/2 = +z. */
const axleY = (x: number, z: number) => G.frameOf([x, 0, z], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
const discY = (x: number, z: number, y0: number, y1: number, r: number, P: Projection) => G.disc(-y1, -y0, r, axleY(x, z), P);
const ptY = (x: number, z: number, r: number, a: number, y: number): Point3 => [x + r * Math.cos(a), y, z + r * Math.sin(a)];

function bench(plan: Plan, P: Projection) {
  const parts: string[] = [];
  for (const [x, y] of corners(plan, 12)) parts.push(solidSvg(cylinder(x, y, 6, -4, 4, P, 24), { tone: "lo", halo: true }));
  const ruleY = plan.y + plan.d - 4;
  const ticks = topTicks(plan.x + 12, plan.x + plan.w - 12, 5, 5, ruleY, BENCH_H, [-2, -3.6], P, "x");
  const screws = corners(plan, 8);
  const inner = lineSvg(planOutline(insetPlan(plan, 4), BENCH_H, P), { tone: "faint" })
    + lineSvg(sideSeam(plan, BENCH_H - 3.5, P), { tone: "faint" })
    + lineSvg(onTop([[plan.x + 10, ruleY], [plan.x + plan.w - 10, ruleY]], BENCH_H, P), { tone: "faint" })
    + lineSvg(ticks.minor, { tone: "lo" }) + lineSvg(ticks.major, { tone: "mid" })
    + screws.map(([x, y]) => lineSvg(ring(x, y, 1.5, BENCH_H, P, 18), { tone: "lo" })).join("")
    + dotsSvg(screws.map(([x, y]) => iso([x, y, BENCH_H], P)), { size: 0.5, tone: "mid" });
  parts.push(solidSvg(slabOf(plan, 0, BENCH_H, P, 8, 1), { tone: "lo", halo: true, inner }));
  const label = { x: plan.x + plan.w - 48, y: plan.y + 8, w: 38, d: 14, r: 1.2 };
  const lines = [0, 1, 2].map((i) => onTop([[label.x + 4, label.y + 4 + i * 3], [label.x + label.w - 4 - i * 5, label.y + 4 + i * 3]], BENCH_H + 1, P)).join("");
  parts.push(solidSvg(slabOf(label, BENCH_H, 1, P, 6, 0.3), { tone: "mid", inner: lineSvg(lines, { tone: "lo", free: true }) + dotsSvg(corners(label, 2).map(([x, y]) => iso([x, y, BENCH_H + 1], P)), { size: 0.4, tone: "mid" }) }));
  return parts.join("");
}

/** Yük ağırlığı: kulplu dökme blok, üstünde yazılı değer. */
function weight(x: number, y: number, z: number, side: number, P: Projection, text: string, lit = false) {
  const plan: Plan = { x: x - side / 2, y: y - side / 2, w: side, d: side, r: 2 };
  const h = side * 0.7;
  const top = z + h;
  const out = [solidSvg(slabOf(plan, z, h, P, 6, 0.8), { tone: "hi", lit, inner: lineSvg(sideSeam(plan, z + h * 0.35, P), { tone: "faint" }) + (side > 18 ? faceTextSvg(topMatrix([x, y + side * 0.18], top, P, "x"), text, { size: Math.min(6, side / 5), tone: "mid", anchor: "middle" }) : "") })];
  const hookR = Math.max(2, side * 0.12);
  out.push(solidSvg(cylinder(x, y - side * 0.2, hookR, top, 2.5, P, 18, 0.3), { tone: "mid" }));
  return out.join("");
}

const rope = (pts: Point3[], P: Projection, tone: "mid" | "hi" | "lit" = "mid") => lineSvg(pathOf(pts.map((p) => iso(p, P))), { tone });

export interface IsoSimple { width: number; height: number; P: Projection; base: string; frame(vals: Record<string, number>, st: SimpleState): string }

export function buildIsoSimple(kind: SimpleKind, loadN: number, width = 640, height = 340): IsoSimple {
  const plan: Plan = { x: 0, y: 0, w: 320, d: 96, r: 6 };
  const tall = kind === "pulley-block" ? 200 : kind === "wheel-axle" || kind === "flywheel" ? 150 : kind === "incline" ? 150 : kind === "bow-drill" ? 110 : 110;
  const P = fitProjection(boxCorners(plan, -4, tall), width, height, { pad: 20 });
  const base = bench(plan, P);
  const midY = plan.d / 2;

  const frame = (vals: Record<string, number>, st: SimpleState): string => {
    const ma = Math.max(1e-6, kind === "lever" ? vals.effort! / vals.load! : kind === "incline" ? vals.length! / vals.height! : kind === "pulley-block" ? vals.strands! : kind === "wheel-axle" ? vals.wheel! / vals.axle! : 1);
    const effortN = loadN / ma;
    const eSide = Math.max(8, 30 * Math.sqrt(effortN / loadN));
    const out: string[] = [];
    switch (kind) {
      case "lever": {
        const a = vals.effort!, b = vals.load!;
        const k = 250 / (a + b);
        const fx = 35 + b * k;
        const zp = BENCH_H + 34;
        const lo = Math.max(a, b) * k;
        const phiMax = Math.min(0.26, Math.asin(Math.min(1, (zp - BENCH_H - 6) / lo)));
        const phi = -st.phase * phiMax;
        const R = rot(fx, zp, phi);
        // destek: üçgen takoz ve taban plakası
        out.push(solidSvg(slabOf({ x: fx - 20, y: midY - 24, w: 40, d: 48, r: 2 }, BENCH_H, 3, P, 4, 0.4), { tone: "mid" }));
        out.push(solidSvg(prismY([[fx - 15, BENCH_H + 3], [fx + 15, BENCH_H + 3], [fx, zp - 3]], midY - 18, midY + 18, P), { tone: "mid" }));
        // kiriş
        const y0 = midY - 10, y1 = midY + 10;
        const beam = [R(fx - b * k, zp - 3), R(fx + a * k, zp - 3), R(fx + a * k, zp + 4), R(fx - b * k, zp + 4)];
        const ticks: string[] = [];
        for (let d = -Math.floor(b / 10) * 10; d <= a; d += 10) {
          if (d === 0) continue;
          const [tx, tz] = R(fx + d * k, zp + 4);
          const len = d % 50 === 0 ? 7 : 4;
          ticks.push(segment([tx, y1, tz], [tx, y1 - len, tz], P));
        }
        const [px, pz] = R(fx, zp + 4);
        out.push(solidSvg(prismY(beam, y0, y1, P), { tone: "hi", inner: lineSvg(ticks.join(""), { tone: "lo" }) + dotsSvg([iso([px, y1 - 3, pz], P)], { size: 1.1, tone: "hi" }) }));
        // ağırlıklar: yük ve kuvvet, kirişle birlikte döner
        const block = (along: number, side: number, lit: boolean) => {
          const h = side * 0.7;
          const poly = [R(fx + along - side / 2, zp + 4), R(fx + along + side / 2, zp + 4), R(fx + along + side / 2, zp + 4 + h), R(fx + along - side / 2, zp + 4 + h)];
          const [cx, cz] = R(fx + along, zp + 4 + h);
          return solidSvg(prismY(poly, midY - side / 2, midY + side / 2, P), { tone: "hi", lit }) + dotsSvg([iso([cx, midY, cz], P)], { size: 0.9, tone: "mid" });
        };
        const lSide = 30;
        out.push(block(-b * k + lSide / 2 + 2, lSide, false));
        out.push(block(a * k - eSide / 2 - 2, eSide, true));
        break;
      }
      case "incline": {
        const L = vals.length!, h = vals.height!;
        const B = Math.sqrt(Math.max(1, L * L - h * h));
        const k = Math.min(220 / B, 120 / h);
        const x0 = 30, x1 = x0 + B * k, zt = BENCH_H + h * k;
        const ang = Math.atan2(h * k, B * k);
        out.push(solidSvg(prismY([[x0, BENCH_H], [x1, BENCH_H], [x1, zt]], midY - 26, midY + 26, P), { tone: "mid", inner: "" }));
        // yüzeyde iz çizgileri
        const slopeLen = Math.hypot(B * k, h * k);
        const marks: string[] = [];
        for (let d = 20; d < slopeLen - 4; d += 20) {
          const px = x0 + Math.cos(ang) * d, pz = BENCH_H + Math.sin(ang) * d;
          marks.push(segment([px, midY + 26, pz], [px, midY + 20, pz], P));
        }
        out.push(lineSvg(marks.join(""), { tone: "lo" }));
        // makara ve dirsek
        const pr = 7;
        const pc: [number, number] = [x1 + 4, zt + 6];
        out.push(solidSvg(slabOf({ x: x1 - 2, y: midY - 10, w: 8, d: 4, r: 1 }, zt - 1, 14, P, 4, 0.3), { tone: "lo" }));
        // blok eğim boyunca
        const bl = 34, bh = 20;
        const s = 6 + st.phase * Math.max(0, slopeLen - bl - 20);
        const R = rot(x0, BENCH_H, ang);
        const blk = [R(x0 + s, BENCH_H), R(x0 + s + bl, BENCH_H), R(x0 + s + bl, BENCH_H + bh), R(x0 + s, BENCH_H + bh)];
        const [ax, az] = R(x0 + s + bl, BENCH_H + bh / 2);
        const tan: Point3 = [pc[0] + pr * Math.cos(Math.PI / 2 + ang), midY, pc[1] + pr * Math.sin(Math.PI / 2 + ang)];
        const hangLen = 40 + st.phase * Math.max(0, slopeLen - bl - 20) * 0.5;
        const hx = pc[0] + pr;
        const wz = Math.max(BENCH_H + 2, zt + 6 - hangLen - eSide * 0.7);
        out.push(solidSvg(prismY(blk, midY - 16, midY + 16, P), { tone: "hi", inner: "" }));
        out.push(rope([[ax, midY, az], tan], P) + rope([[hx, midY, pc[1]], [hx, midY, wz + eSide * 0.7 + 2.5]], P, "lit"));
        out.push(solidSvg(discY(pc[0], pc[1], midY - 4, midY + 4, pr, P), { tone: "hi" }));
        out.push(weight(hx, midY, wz, eSide, P, `${effortN.toFixed(0)} N`, true));
        break;
      }
      case "pulley-block": {
        const n = vals.strands!;
        const lift = st.phase * 50;
        const cx = 160;
        const gap = 10;
        const span = (n - 1) * gap;
        const beamZ = 190;
        // portal: iki direk ve kiriş
        for (const px of [40, 280]) out.push(solidSvg(slabOf({ x: px - 6, y: midY - 6, w: 12, d: 12, r: 1.5 }, BENCH_H, beamZ - BENCH_H, P, 4, 0.5), { tone: "mid", inner: lineSvg(sideSeam({ x: px - 6, y: midY - 6, w: 12, d: 12, r: 1.5 }, 40, P), { tone: "faint" }) }));
        const beam: Plan = { x: 28, y: midY - 8, w: 264, d: 16, r: 2 };
        // üst blok
        const rTop = Math.max(10, span / 2 + 7);
        const topZ = beamZ - 18 - rTop;
        const botZ = BENCH_H + lift + 24 + 10 + Math.max(9, span / 2 + 6) + 2.5;
        const rBot = Math.max(9, span / 2 + 6);
        const strands: Point3[][] = [];
        for (let i = 0; i < n; i++) {
          const x = cx - span / 2 + i * gap;
          strands.push([[x, midY, topZ], [x, midY, n === 1 ? BENCH_H + lift + 24 + 2.5 : botZ]]);
        }
        const freeX = cx + rTop;
        const pullZ = Math.max(BENCH_H + 18, 120 - lift * n * 0.5);
        out.push(solidSvg(slabOf(beam, beamZ, 10, P, 4, 0.6), { tone: "mid", inner: lineSvg(sideSeam(beam, beamZ + 5, P), { tone: "faint" }) }));
        out.push(rope([[cx, midY, beamZ], [cx, midY, topZ + rTop + 4]], P));
        out.push(strands.map((sp) => rope(sp, P, "hi")).join(""));
        out.push(solidSvg(discY(cx, topZ, midY - 6, midY + 6, rTop, P), { tone: "hi", inner: "" }) + solidSvg(discY(cx, topZ, midY + 6, midY + 8, 3, P), { tone: "hi", lit: true }));
        if (n >= 2) {
          out.push(solidSvg(discY(cx, botZ, midY - 6, midY + 6, rBot, P), { tone: "hi" }) + solidSvg(discY(cx, botZ, midY + 6, midY + 8, 3, P), { tone: "hi", lit: true }));
          out.push(rope([[cx, midY, botZ - rBot], [cx, midY, botZ - rBot - 10]], P));
          out.push(weight(cx, midY, botZ - rBot - 10 - 24 - 2.5, 34, P, `${loadN} N`));
        } else {
          out.push(weight(cx - span / 2, midY, BENCH_H + lift, 34, P, `${loadN} N`));
        }
        out.push(rope([[freeX, midY, topZ], [freeX, midY, pullZ]], P, "lit"));
        out.push(solidSvg(cylinder(freeX, midY, 3.5, pullZ - 12, 12, P, 20, 0.5), { tone: "hi", lit: true }));
        break;
      }
      case "wheel-axle": {
        const Rw = vals.wheel!, r = vals.axle!;
        const k = Math.min(1.4, 80 / Rw);
        const cx = 150, zc = 112;
        const a = st.phase * Math.PI * 4;
        const rr = r * k, RR = Rw * k;
        const post = (y: number) => solidSvg(slabOf({ x: cx - 7, y, w: 14, d: 8, r: 1 }, BENCH_H, zc + 8 - BENCH_H, P, 4, 0.5), { tone: "mid", inner: lineSvg(ring(cx, y + 4, 2, zc + 8, P, 14), { tone: "lo" }) });
        out.push(post(midY - 30));
        out.push(solidSvg(discY(cx, zc, midY - 36, midY + 42, 3, P), { tone: "mid" }));
        out.push(solidSvg(discY(cx, zc, midY - 18, midY + 16, rr, P), { tone: "hi", inner: lineSvg(G.ribsOf(axleY(cx, zc), -(midY + 16), -(midY - 18), rr, 10, P, { phase: -a }), { tone: "faint" }) }));
        const ropeTop = zc;
        const boxZ = BENCH_H + Math.min(zc - rr - 40, st.phase * rr * Math.PI * 4 * 0.25);
        out.push(rope([[cx + rr, midY, ropeTop], [cx + rr, midY, boxZ + 21 + 2.5]], P));
        out.push(weight(cx + rr, midY, boxZ, 30, P, `${loadN} N`));
        out.push(post(midY + 22));
        // çark ve kol
        const wy0 = midY + 30, wy1 = midY + 34;
        const spokes = [0, 1, 2, 3].map((i) => segment(ptY(cx, zc, 4, a + (i * TAU) / 4, wy1), ptY(cx, zc, RR - 3, a + (i * TAU) / 4, wy1), P)).join("");
        out.push(solidSvg(G.ringBand(-wy1, -wy0, RR - 3, RR, axleY(cx, zc), P, { fill: "facets" }), { tone: "hi" }) + lineSvg(G.circleOf(axleY(cx, zc), -wy1, RR, P) + G.circleOf(axleY(cx, zc), -wy1, RR - 3, P) + G.arcOf(axleY(cx, zc), -wy0, RR, P), { tone: "hi" }) + lineSvg(spokes, { tone: "hi" }));
        const h: Point3 = ptY(cx, zc, RR - 1.5, a, wy1);
        out.push(solidSvg(G.disc(-(wy1 + 14), -wy1, 2.6, axleY(h[0], h[2]), P), { tone: "hi", lit: true }));
        break;
      }
      case "flywheel": {
        const mass = vals.mass!;
        const cx = 160, zc = 92, R = 70;
        const rimW = 3 + mass * 0.5;
        const post = (y: number) => solidSvg(slabOf({ x: cx - 8, y, w: 16, d: 8, r: 1 }, BENCH_H, zc + 8 - BENCH_H, P, 4, 0.5), { tone: "mid", inner: lineSvg(ring(cx, y + 4, 2.2, zc + 8, P, 14), { tone: "lo" }) });
        out.push(post(midY - 34));
        out.push(solidSvg(discY(cx, zc, midY - 40, midY + 34, 3.5, P), { tone: "mid" }));
        const F = axleY(cx, zc);
        const y0 = midY - 6, y1 = midY + 6;
        const spokes: string[] = [];
        for (let i = 0; i < 6; i++) {
          const a = st.angle + (i * TAU) / 6;
          const poly = ([[-2, 9], [2, 9], [2, R - rimW], [-2, R - rimW]] as [number, number][]).map(([w, l]) => [l * Math.cos(a) - w * Math.sin(a), l * Math.sin(a) + w * Math.cos(a)] as [number, number]);
          spokes.push(solidSvg(G.prismOf(F, poly, -(y1 - 3), -(y0 + 3), P), { tone: "mid" }));
        }
        out.push(spokes.join(""));
        const rimEdges = G.circleOf(F, -y1, R, P) + G.circleOf(F, -y1, R - rimW, P) + G.arcOf(F, -y0, R, P);
        out.push(solidSvg(G.ringBand(-y1, -y0, R - rimW, R, F, P, { fill: "facets" }), { tone: "hi", lit: true, inner: lineSvg(segment(ptY(cx, zc, R - rimW, st.angle, y1), ptY(cx, zc, R, st.angle, y1), P), { tone: "lo" }) }) + lineSvg(rimEdges, { tone: "hi" }));
        out.push(solidSvg(G.disc(-(y1 + 2), -(y0 - 2), 9, F, P), { tone: "hi" }));
        out.push(post(midY + 26));
        break;
      }
      case "bow-drill": {
        const r = vals.spindle!;
        const sr = Math.max(2.5, r * 0.35);
        const cx = 160, cy = midY;
        const hearth: Plan = { x: cx - 60, y: cy - 16, w: 120, d: 32, r: 2 };
        out.push(solidSvg(slabOf(hearth, BENCH_H, 8, P, 4, 0.6), { tone: "mid", inner: lineSvg(ring(cx - 30, cy, 4, BENCH_H + 8, P, 18), { tone: "lo" }) + lineSvg(ring(cx + 30, cy, 4, BENCH_H + 8, P, 18), { tone: "lo" }) }));
        const z0 = BENCH_H + 8, z1 = 96;
        const off = Math.sin(st.strokeT * TAU) * 60;
        const zb = 56;
        // yay: yatay düzlemde kavisli çubuk
        const bowPts: Plane[] = [];
        const bx0 = cx - 110 + off, bx1 = cx + 110 + off;
        for (let i = 0; i <= 24; i++) {
          const u = i / 24;
          bowPts.push([bx0 + (bx1 - bx0) * u, cy + 34 - Math.sin(u * Math.PI) * 26]);
        }
        const inner = bowPts.map(([x, y]) => [x, y + 3] as Plane);
        const bowRing = [...bowPts, ...inner.reverse()];
        const spindleF = G.frameAlong([cx, cy, z0], [0, 0, 1]);
        const spindle = solidSvg(G.disc(0, z1 - z0, sr, spindleF, P), { tone: "hi", inner: lineSvg(G.ribsOf(spindleF, 2, z1 - z0 - 2, sr, 8, P, { phase: st.angle }), { tone: "lo" }) });
        const cap: Plan = { x: cx - 14, y: cy - 10, w: 28, d: 20, r: 4 };
        const string = rope([[bx0 + 2, cy + 34, zb], [cx - sr, cy + 2, zb], [cx + sr, cy - 2, zb], [bx1 - 2, cy + 34, zb]], P, "lit");
        out.push(spindle);
        out.push(solidSvg(slabOf(cap, z1, 10, P, 6, 1), { tone: "mid" }));
        out.push(string);
        out.push(solidSvg(extrude(bowRing, zb - 2, 4, P, { convex: false }), { tone: "hi" }));
        break;
      }
    }
    return out.join("");
  };
  return { width, height, P, base, frame };
}
