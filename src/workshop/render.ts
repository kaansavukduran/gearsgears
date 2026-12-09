// Atölye çizimi: üstten görünüm, canvas 2D. Renkler anatomy CSS değişkenlerinden okunur.
import {
  type Machine, type Element, type Axle, MODULE, WORM_R, GENEVA_PIN, GENEVA_C, GENEVA_SLOTS,
  pitchRadius, beltRadius, pendulumPeriod,
} from "../engine/model";
import { type Solution, digitOf } from "../engine/solve";

export interface View {
  scale: number;
  ox: number;
  oy: number;
  width: number; // mm
  height: number; // mm
}

export interface Palette {
  page: string; card: string; face: string; shade: string; hi: string; mid: string; lo: string; faint: string;
  lit: string; red: string; green: string; blue: string; strong: string; text: string;
}

export function paletteOf(el: Element | HTMLElement | null): Palette {
  const cs = getComputedStyle((el as HTMLElement) ?? document.body);
  const v = (n: string) => cs.getPropertyValue(`--anatomy-${n}`).trim() || "#888";
  return {
    page: v("page"), card: v("card"), face: v("face"), shade: v("shade-1"), hi: v("hi"), mid: v("mid"), lo: v("lo"), faint: v("faint"),
    lit: v("lit"), red: v("red"), green: v("green"), blue: v("blue"), strong: v("strong"), text: v("text"),
  };
}

export const BOARD = { w: 600, h: 400 };

export function fitView(cssW: number, cssH: number, box?: { x0: number; y0: number; x1: number; y1: number }, maxScale = Infinity): View {
  const pad = 8;
  const b = box ?? { x0: 0, y0: 0, x1: BOARD.w, y1: BOARD.h };
  const bw = b.x1 - b.x0;
  const bh = b.y1 - b.y0;
  const scale = Math.min(maxScale, (cssW - pad * 2) / bw, (cssH - pad * 2) / bh);
  return { scale, ox: (cssW - bw * scale) / 2 - b.x0 * scale, oy: (cssH - bh * scale) / 2 - b.y0 * scale, width: BOARD.w, height: BOARD.h };
}

/** Makinenin kapladığı alan (salt-okunur figürler için yakınlaştırma). */
export function boundsOf(m: Machine, margin = 24) {
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  };
  for (const e of m.elements) {
    const A = ax.get(e.axle)!;
    let r = 0;
    if (e.kind === "gear") r = pitchRadius(e.teeth!) + MODULE;
    else if (e.kind === "rack") { add(A.x - (e.length ?? 120), A.y - 6); add(A.x + (e.length ?? 120), A.y + 14); continue; }
    else if (e.kind === "worm") { add(A.x - 34, A.y - WORM_R); add(A.x + 34, A.y + WORM_R); continue; }
    else if (e.kind === "drum") { r = (e.radius ?? 15) + 2; add(A.x + r + 8, A.y + 175); }
    else if (e.kind === "cam") { r = 12 + (e.lift ?? 10); add(A.x, A.y - r - 44); }
    else if (e.kind === "escapement") { const R = pitchRadius(e.teeth ?? 30) * 0.8; r = R + 4; add(A.x - 40, A.y - R - 10); add(A.x + 40, A.y - R - 8 + Math.min(150, 40 + (e.length ?? 994) / 12) + 8); }
    else if (e.kind === "counter") { r = 22; add(A.x, A.y - 31); }
    else if (e.kind === "arm") r = (e.length ?? 40) + 4;
    else if (e.kind === "pulley") r = (e.radius ?? 20) + 2;
    else r = 24;
    add(A.x - r, A.y - r);
    add(A.x + r, A.y + r);
  }
  if (!Number.isFinite(x0)) return { x0: 0, y0: 0, x1: BOARD.w, y1: BOARD.h };
  return { x0: x0 - margin, y0: y0 - margin, x1: x1 + margin, y1: y1 + margin };
}

export const toScreen = (v: View, x: number, y: number) => [v.ox + x * v.scale, v.oy + y * v.scale] as const;
export const toWorld = (v: View, sx: number, sy: number) => [(sx - v.ox) / v.scale, (sy - v.oy) / v.scale] as const;

export interface DrawState {
  selected?: string | null; // element id
  selectedAxle?: string | null;
  pending?: string | null; // belt tool first pulley
  ghost?: { x: number; y: number; ok: boolean } | null;
  labels?: boolean;
}

function gearPath(ctx: CanvasRenderingContext2D, teeth: number, angle: number) {
  const r = pitchRadius(teeth);
  const tip = r + MODULE;
  const root = r - 1.25 * MODULE;
  const p = (Math.PI * 2) / teeth;
  ctx.beginPath();
  for (let k = 0; k < teeth; k++) {
    const a = angle + k * p;
    const pts: [number, number][] = [[root, -0.5], [root, -0.3], [tip, -0.15], [tip, 0.15], [root, 0.3]];
    pts.forEach(([rr, f], i) => {
      const x = rr * Math.cos(a + f * p);
      const y = rr * Math.sin(a + f * p);
      if (k === 0 && i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
  }
  ctx.closePath();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
}

function spokes(ctx: CanvasRenderingContext2D, P: Palette, inner: number, outer: number, angle: number, n = 4) {
  if (outer - inner < 5) return;
  const c = (inner + outer) / 2;
  const hr = Math.min((outer - inner) / 2 - 1.5, c * 0.32);
  n = Math.max(n, Math.min(8, Math.floor((Math.PI * c) / (hr + 3))));
  for (let k = 0; k < n; k++) {
    const a = angle + ((k + 0.5) * Math.PI * 2) / n;
    circle(ctx, c * Math.cos(a), c * Math.sin(a), hr);
    ctx.fillStyle = P.card;
    ctx.fill();
    ctx.stroke();
  }
}

function tangents(ax: number, ay: number, ra: number, bx: number, by: number, rb: number, crossed: boolean) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const out: [number, number, number, number][] = [];
  for (const side of [1, -1]) {
    const r2 = crossed ? -rb : rb;
    const c = (ra - r2) / d;
    if (Math.abs(c) > 1) continue;
    const a = base + side * Math.acos(c);
    out.push([ax + ra * Math.cos(a), ay + ra * Math.sin(a), bx + r2 * Math.cos(a), by + r2 * Math.sin(a)]);
  }
  return out;
}

export function drawMachine(ctx: CanvasRenderingContext2D, m: Machine, s: Solution, t: number, v: View, P: Palette, st: DrawState = {}) {
  const dpr = ctx.getTransform().a;
  ctx.save();
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.scale, v.scale);
  const px = 1 / v.scale; // 1 css px in mm
  const lw = (n: number) => (ctx.lineWidth = n * px);
  void dpr;

  // Tahta: delikler
  ctx.fillStyle = P.page;
  ctx.fillRect(-v.ox / v.scale, -v.oy / v.scale, 10000, 10000);
  ctx.fillStyle = P.card;
  ctx.fillRect(0, 0, BOARD.w, BOARD.h);
  ctx.fillStyle = P.faint;
  for (let x = 15; x < BOARD.w; x += 15) for (let y = 15; y < BOARD.h; y += 15) {
    ctx.beginPath();
    ctx.arc(x, y, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = P.lo;
  lw(1);
  ctx.strokeRect(0, 0, BOARD.w, BOARD.h);

  const ax = new Map(m.axles.map((a) => [a.id, a]));
  const byId = new Map(m.elements.map((e) => [e.id, e]));

  const drawBelts = (layer: number) => {
    for (const b of m.belts) {
      const ea = byId.get(b.a);
      const eb = byId.get(b.b);
      if (!ea || !eb || ea.layer !== layer) continue;
      const A = ax.get(ea.axle)!;
      const B = ax.get(eb.axle)!;
      const ra = beltRadius(ea) + 1;
      const rb = beltRadius(eb) + 1;
      const jam = s.jammed(A.id);
      ctx.strokeStyle = jam ? P.red : P.mid;
      lw(1.6);
      ctx.setLineDash([6 * px * 2, 4 * px * 2]);
      ctx.lineDashOffset = -(s.angle(A.id, t) * ra);
      for (const [x1, y1, x2, y2] of tangents(A.x, A.y, ra, B.x, B.y, rb, !!b.crossed)) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  };

  const sorted = [...m.elements].sort((a, b) => a.layer - b.layer || (a.kind === "rack" ? -1 : 0));
  for (let layer = 0; layer <= 2; layer++) {
    drawBelts(layer);
    for (const e of sorted) {
      if (e.layer !== layer) continue;
      const A = ax.get(e.axle)!;
      drawElement(ctx, e, A, s, t, P, px, s.jammed(A.id), st.selected === e.id || st.pending === e.id);
    }
  }

  // Miller
  for (const a of m.axles) {
    ctx.save();
    ctx.translate(a.x, a.y);
    const top = m.elements.filter((e) => e.axle === a.id && e.kind !== "rack" && e.kind !== "worm");
    if (top.length || a.driver) {
      circle(ctx, 0, 0, 2.6);
      ctx.fillStyle = P.face;
      ctx.fill();
      ctx.strokeStyle = s.jammed(a.id) ? P.red : P.hi;
      lw(1);
      ctx.stroke();
      ctx.fillStyle = P.hi;
      circle(ctx, 0, 0, 0.9);
      ctx.fill();
    }
    if (a.driver) {
      // sürücü işareti: dönüş yönü oku
      const r = Math.max(...m.elements.filter((e) => e.axle === a.id).map((e) => (e.kind === "gear" ? pitchRadius(e.teeth!) : 14)), 14) * 0.45;
      ctx.strokeStyle = P.lit;
      lw(1.6);
      ctx.beginPath();
      const a0 = s.angle(a.id, t);
      ctx.arc(0, 0, Math.max(6, r), a0, a0 + 1.6);
      ctx.stroke();
      const ex = Math.cos(a0 + 1.6) * Math.max(6, r);
      const ey = Math.sin(a0 + 1.6) * Math.max(6, r);
      const tx = -Math.sin(a0 + 1.6);
      const ty = Math.cos(a0 + 1.6);
      ctx.beginPath();
      ctx.moveTo(ex + tx * 3 * 1, ey + ty * 3);
      ctx.lineTo(ex - Math.cos(a0 + 1.6) * 2.2, ey - Math.sin(a0 + 1.6) * 2.2);
      ctx.lineTo(ex + Math.cos(a0 + 1.6) * 2.2, ey + Math.sin(a0 + 1.6) * 2.2);
      ctx.closePath();
      ctx.fillStyle = P.lit;
      ctx.fill();
    }
    if (a.output) {
      ctx.strokeStyle = P.green;
      lw(1.4);
      ctx.setLineDash([3 * px * 2, 2 * px * 2]);
      circle(ctx, 0, 0, 5.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (st.selectedAxle === a.id) {
      ctx.strokeStyle = P.blue;
      lw(1.2);
      circle(ctx, 0, 0, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (st.ghost) {
    ctx.strokeStyle = st.ghost.ok ? P.blue : P.red;
    lw(1);
    ctx.setLineDash([4 * px * 2, 3 * px * 2]);
    circle(ctx, st.ghost.x, st.ghost.y, 6);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawElement(ctx: CanvasRenderingContext2D, e: Element, A: Axle, s: Solution, t: number, P: Palette, px: number, jam: boolean, sel: boolean) {
  const th = s.angle(A.id, t);
  const edge = jam ? P.red : sel ? P.blue : e.layer === 2 ? P.lit : P.hi;
  const fill = e.layer === 0 ? P.face : e.layer === 1 ? P.shade : P.face;
  const lw = (n: number) => (ctx.lineWidth = n * px);
  ctx.save();
  ctx.translate(A.x, A.y);
  // katman gölgesi
  const shadow = () => {
    if (e.layer > 0) {
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 6 * e.layer;
      ctx.shadowOffsetY = 1.5 * e.layer;
    }
  };
  const unshadow = () => {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };
  ctx.strokeStyle = edge;
  ctx.fillStyle = fill;
  lw(1);
  switch (e.kind) {
    case "gear": {
      const z = e.teeth!;
      const r = pitchRadius(z);
      shadow();
      gearPath(ctx, z, th);
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.strokeStyle = P.faint;
      circle(ctx, 0, 0, r);
      ctx.stroke();
      ctx.strokeStyle = P.lo;
      const rim = r - 1.25 * MODULE - 2.5;
      if (rim > 12) {
        circle(ctx, 0, 0, rim);
        ctx.stroke();
        spokes(ctx, P, 8, rim, th);
      }
      ctx.strokeStyle = edge;
      circle(ctx, 0, 0, Math.min(6, r * 0.5));
      ctx.stroke();
      ctx.fillStyle = edge;
      circle(ctx, Math.cos(th) * (Math.max(rim, 6) - 2.5), Math.sin(th) * (Math.max(rim, 6) - 2.5), 0.9);
      ctx.fill();
      break;
    }
    case "pulley":
    case "drum": {
      const r = e.radius ?? 20;
      shadow();
      circle(ctx, 0, 0, r + 2);
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.strokeStyle = P.lo;
      circle(ctx, 0, 0, r);
      ctx.stroke();
      if (r > 14) spokes(ctx, P, 6, r - 3, th, e.kind === "drum" ? 3 : 4);
      ctx.strokeStyle = edge;
      circle(ctx, 0, 0, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(Math.cos(th) * 5, Math.sin(th) * 5);
      ctx.lineTo(Math.cos(th) * (r - 1), Math.sin(th) * (r - 1));
      ctx.stroke();
      if (e.kind === "drum") {
        const len = Math.max(10, Math.min(160, 50 + s.linear(e.id, t)));
        ctx.strokeStyle = P.mid;
        lw(1.2);
        ctx.beginPath();
        ctx.moveTo(r + 1, 0);
        ctx.lineTo(r + 1, len);
        ctx.stroke();
        ctx.fillStyle = P.face;
        ctx.strokeStyle = edge;
        lw(1);
        ctx.beginPath();
        ctx.rect(r + 1 - 7, len, 14, 12);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = P.lo;
        ctx.beginPath();
        ctx.moveTo(r + 1 - 4, len + 4);
        ctx.lineTo(r + 1 + 4, len + 4);
        ctx.stroke();
      }
      break;
    }
    case "arm": {
      const L = e.length ?? 40;
      lw(4);
      ctx.strokeStyle = edge;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(th) * L, Math.sin(th) * L);
      ctx.stroke();
      lw(2);
      ctx.strokeStyle = fill;
      ctx.stroke();
      ctx.lineCap = "butt";
      lw(1);
      ctx.strokeStyle = edge;
      ctx.fillStyle = fill;
      circle(ctx, Math.cos(th) * L, Math.sin(th) * L, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "cam": {
      const lift = e.lift ?? 10;
      const ecc = lift / 2;
      const rr = 12 + ecc;
      const cx = Math.cos(th) * ecc;
      const cy = Math.sin(th) * ecc;
      // izleyici: yukarıda (−y)
      const tip = -(rr - cy) - 0; // kamın en üst noktası
      const fy = cy - rr;
      ctx.strokeStyle = P.mid;
      lw(3);
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy - 34);
      ctx.stroke();
      lw(1);
      ctx.fillStyle = P.face;
      ctx.strokeStyle = edge;
      ctx.beginPath();
      ctx.rect(-8, fy - 40, 16, 6);
      ctx.fill();
      ctx.stroke();
      void tip;
      shadow();
      ctx.fillStyle = fill;
      circle(ctx, cx, cy, rr);
      ctx.fill();
      unshadow();
      ctx.stroke();
      circle(ctx, 0, 0, 4);
      ctx.stroke();
      break;
    }
    case "counter": {
      const R = 20;
      shadow();
      circle(ctx, 0, 0, R);
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.fillStyle = P.text;
      ctx.font = `${6}px ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let k = 0; k < 10; k++) {
        // rakam k, tekerlek açısı θ iken pencereye (−y yönü) gelir
        const a = -Math.PI / 2 - th + ((k + 0.5) * Math.PI * 2) / 10;
        ctx.save();
        ctx.translate(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6));
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(String(k), 0, 0);
        ctx.restore();
      }
      // pencere
      const d = digitOf(th);
      ctx.strokeStyle = P.lit;
      lw(1.2);
      ctx.beginPath();
      ctx.rect(-5, -R - 9, 10, 9);
      ctx.fillStyle = P.page;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.strong;
      ctx.font = `bold 7px ui-monospace, monospace`;
      ctx.fillText(String(d), 0, -R - 4.3);
      break;
    }
    case "ratchet": {
      const z = e.teeth ?? 12;
      const R = 20;
      shadow();
      ctx.beginPath();
      for (let k = 0; k <= z; k++) {
        const a = th + (k * 2 * Math.PI) / z;
        const a2 = th + ((k + 0.85) * 2 * Math.PI) / z;
        if (k === 0) ctx.moveTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4));
        else ctx.lineTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4));
        if (k < z) ctx.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
      }
      ctx.closePath();
      ctx.fill();
      unshadow();
      ctx.stroke();
      circle(ctx, 0, 0, 5);
      ctx.stroke();
      // tırnak
      const dir = A.reverse ? -1 : 1;
      ctx.strokeStyle = jam ? P.red : P.lit;
      lw(1.6);
      ctx.beginPath();
      ctx.moveTo(26, -14 * dir);
      ctx.lineTo(R - 2, -3 * dir);
      ctx.stroke();
      ctx.fillStyle = P.lit;
      circle(ctx, 26, -14 * dir, 1.4);
      ctx.fill();
      break;
    }
    case "geneva-drive": {
      shadow();
      circle(ctx, 0, 0, GENEVA_PIN - 6);
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.strokeStyle = P.lo;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(th) * GENEVA_PIN, Math.sin(th) * GENEVA_PIN);
      ctx.stroke();
      ctx.strokeStyle = edge;
      ctx.fillStyle = P.lit;
      circle(ctx, Math.cos(th) * GENEVA_PIN, Math.sin(th) * GENEVA_PIN, 2.2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "geneva-wheel": {
      const R = GENEVA_C * Math.cos(Math.PI / GENEVA_SLOTS);
      shadow();
      circle(ctx, 0, 0, R);
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.fillStyle = P.page;
      ctx.strokeStyle = edge;
      const slotIn = GENEVA_C - GENEVA_PIN - 2.5;
      for (let k = 0; k < GENEVA_SLOTS; k++) {
        const a = th + (k * 2 * Math.PI) / GENEVA_SLOTS;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.rect(slotIn, -2.6, R - slotIn + 1, 5.2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        const b = a + Math.PI / GENEVA_SLOTS;
        circle(ctx, Math.cos(b) * GENEVA_C, Math.sin(b) * GENEVA_C, GENEVA_PIN - 6 + 1.5);
        ctx.save();
        ctx.clip();
        circle(ctx, 0, 0, R + 1);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = edge;
      circle(ctx, 0, 0, 4);
      ctx.stroke();
      break;
    }
    case "worm": {
      const L = 40;
      shadow();
      ctx.beginPath();
      ctx.rect(-L / 2, -WORM_R, L, WORM_R * 2);
      ctx.fill();
      unshadow();
      ctx.stroke();
      const pitch = Math.PI * MODULE;
      const off = (((th / (2 * Math.PI)) * pitch) % pitch + pitch) % pitch;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-L / 2, -WORM_R, L, WORM_R * 2);
      ctx.clip();
      ctx.strokeStyle = P.lo;
      for (let x = -L / 2 - pitch * 2 + off; x < L / 2 + pitch; x += pitch) {
        ctx.beginPath();
        ctx.moveTo(x, WORM_R);
        ctx.lineTo(x + pitch * 0.6, -WORM_R);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = P.mid;
      lw(2.4);
      ctx.beginPath();
      ctx.moveTo(-L / 2 - 12, 0);
      ctx.lineTo(-L / 2, 0);
      ctx.moveTo(L / 2, 0);
      ctx.lineTo(L / 2 + 12, 0);
      ctx.stroke();
      break;
    }
    case "rack": {
      const L = e.length ?? 120;
      const sx = s.linear(e.id, t);
      const pitch = Math.PI * MODULE;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-L / 2 - 2, -MODULE - 1, L + 4, 14 + MODULE);
      ctx.clip();
      ctx.translate(((sx % pitch) + pitch) % pitch - pitch, 0);
      void 0;
      ctx.restore();
      // gövde (taşınan konum)
      ctx.save();
      ctx.translate(Math.max(-L, Math.min(L, sx)), 0);
      shadow();
      ctx.beginPath();
      ctx.moveTo(-L / 2, 8);
      for (let x = -L / 2; x < L / 2 - pitch * 0.9; x += pitch) {
        ctx.lineTo(x, 1.25 * MODULE * 0.5);
        ctx.lineTo(x + pitch * 0.2, -MODULE);
        ctx.lineTo(x + pitch * 0.45, -MODULE);
        ctx.lineTo(x + pitch * 0.65, 1.25 * MODULE * 0.5);
      }
      ctx.lineTo(L / 2, 1.25 * MODULE * 0.5);
      ctx.lineTo(L / 2, 8);
      ctx.closePath();
      ctx.fill();
      unshadow();
      ctx.stroke();
      ctx.strokeStyle = P.faint;
      ctx.beginPath();
      ctx.moveTo(-L / 2, 0);
      ctx.lineTo(L / 2, 0);
      ctx.stroke();
      ctx.restore();
      // kızak rayı (sabit)
      ctx.strokeStyle = P.lo;
      ctx.beginPath();
      ctx.moveTo(-L, 10);
      ctx.lineTo(L, 10);
      ctx.stroke();
      break;
    }
    case "escapement": {
      const z = e.teeth ?? 30;
      const R = pitchRadius(z) * 0.8;
      shadow();
      ctx.beginPath();
      for (let k = 0; k < z; k++) {
        const a = th + (k * 2 * Math.PI) / z;
        const a2 = th + ((k + 0.3) * 2 * Math.PI) / z;
        const a3 = th + ((k + 1) * 2 * Math.PI) / z;
        if (k === 0) ctx.moveTo(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3));
        ctx.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
        ctx.lineTo(Math.cos(a3) * (R - 3), Math.sin(a3) * (R - 3));
      }
      ctx.closePath();
      ctx.fill();
      unshadow();
      ctx.stroke();
      circle(ctx, 0, 0, 4);
      ctx.stroke();
      // sarkaç: milin üstünde asılı (şematik)
      const d = A.driver?.kind === "escapement" ? A.driver : { length: 994 };
      const T = pendulumPeriod(d.length);
      const swing = 0.18 * Math.sin((2 * Math.PI * t) / T);
      const Lp = Math.min(150, 40 + d.length / 12);
      const pivotY = -R - 8;
      ctx.strokeStyle = P.mid;
      lw(1.2);
      ctx.beginPath();
      ctx.moveTo(0, pivotY);
      ctx.lineTo(Math.sin(swing) * Lp, pivotY + Math.cos(swing) * Lp);
      ctx.stroke();
      // çapa
      ctx.strokeStyle = edge;
      lw(1.6);
      ctx.beginPath();
      ctx.moveTo(Math.cos(Math.PI + 0.9 + swing) * 14, pivotY + Math.sin(0.9 - swing) * 14);
      ctx.lineTo(0, pivotY);
      ctx.lineTo(Math.cos(-0.9 + swing) * 14, pivotY + Math.sin(0.9 + swing) * 14);
      ctx.stroke();
      lw(1);
      ctx.fillStyle = P.face;
      circle(ctx, Math.sin(swing) * Lp, pivotY + Math.cos(swing) * Lp, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.lit;
      circle(ctx, 0, pivotY, 1.5);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** Seçim: imlecin altındaki en üst parça. */
export function hitElement(m: Machine, x: number, y: number): Element | null {
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  let best: Element | null = null;
  let bestScore = Infinity;
  for (const e of m.elements) {
    const A = ax.get(e.axle)!;
    const dx = x - A.x;
    const dy = y - A.y;
    let inside = false;
    let d = Math.hypot(dx, dy);
    if (e.kind === "rack") inside = Math.abs(dx) < (e.length ?? 120) / 2 && dy > -6 && dy < 12;
    else if (e.kind === "worm") inside = Math.abs(dx) < 32 && Math.abs(dy) < 9;
    else if (e.kind === "arm") inside = d < (e.length ?? 40) + 4;
    else if (e.kind === "gear") inside = d < pitchRadius(e.teeth!) + MODULE + 1;
    else inside = d < Math.max(12, beltRadius(e) + 3, e.kind === "counter" ? 22 : 0, e.kind === "cam" ? 12 + (e.lift ?? 10) : 0, e.kind === "escapement" ? pitchRadius(e.teeth ?? 30) * 0.8 : 0, e.kind === "geneva-wheel" ? 18 : 0);
    if (!inside) continue;
    if (e.kind === "rack" || e.kind === "worm") d = Math.abs(dy);
    const score = -e.layer * 1000 + d;
    if (score < bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}
