// Basit makine figürleri (yandan görünüm, canvas): kaldıraç, eğik düzlem, makara bloğu, çıkrık.
// Model ideal (sürtünmesiz): mekanik avantaj (MA) = yük / kuvvet.
import { whenNearAndIdle } from "../three/defer";
import { t, type Key } from "../i18n";
import { paletteOf, type Palette } from "../workshop/render";
import { figureSvg } from "../../kit/iso-kit";
import { buildIsoSimple, type IsoSimple } from "../figures/iso-simple";

export type SimpleKind = "lever" | "incline" | "pulley-block" | "wheel-axle" | "flywheel" | "bow-drill";

export interface SimpleOptions {
  kind: SimpleKind;
  target?: number; // görev MA
  onSolved?: () => void;
}

export const LOAD_N = 300; // yük, newton

interface Param {
  key: string;
  label: Key;
  min: number;
  max: number;
  step: number;
  value: number;
  unit: string;
}

export function simpleMA(kind: SimpleKind, p: Record<string, number>): number {
  switch (kind) {
    case "lever": return p.effort! / p.load!;
    case "incline": return p.length! / p.height!;
    case "pulley-block": return p.strands!;
    case "wheel-axle": return p.wheel! / p.axle!;
    default: return 1;
  }
}

export function paramsOf(kind: SimpleKind): Param[] {
  switch (kind) {
    case "lever": return [
      { key: "effort", label: "sm.effortArm", min: 10, max: 200, step: 5, value: 100, unit: "cm" },
      { key: "load", label: "sm.loadArm", min: 10, max: 200, step: 5, value: 100, unit: "cm" },
    ];
    case "incline": return [
      { key: "length", label: "sm.length", min: 50, max: 400, step: 10, value: 200, unit: "cm" },
      { key: "height", label: "sm.height", min: 20, max: 150, step: 5, value: 100, unit: "cm" },
    ];
    case "pulley-block": return [{ key: "strands", label: "sm.strands", min: 1, max: 6, step: 1, value: 1, unit: "" }];
    case "wheel-axle": return [
      { key: "wheel", label: "sm.crank", min: 10, max: 80, step: 1, value: 20, unit: "cm" },
      { key: "axle", label: "sm.drum", min: 4, max: 40, step: 1, value: 10, unit: "cm" },
    ];
    case "flywheel": return [{ key: "mass", label: "sm.rimMass", min: 1, max: 20, step: 1, value: 5, unit: "kg" }];
    case "bow-drill": return [{ key: "spindle", label: "sm.spindle", min: 5, max: 30, step: 1, value: 10, unit: "mm" }];
  }
}

export function mountSimple(host: HTMLElement, opts: SimpleOptions) {
  const params = paramsOf(opts.kind);
  const vals: Record<string, number> = Object.fromEntries(params.map((p) => [p.key, p.value]));
  let solved = false;
  host.classList.add("sm");
  host.innerHTML = `<div class="gg-view" role="group" aria-label="${t("iso.view")}"><button type="button" class="gg-btn" data-view="gl" aria-pressed="true">${t("iso.vgl")}</button><button type="button" class="gg-btn" data-view="3d" aria-pressed="false">${t("iso.v3d")}</button><button type="button" class="gg-btn" data-view="2d" aria-pressed="false">${t("iso.vSide")}</button></div>
    <div class="sm-gl"></div><div class="sm-iso" hidden></div><p class="sm-live" data-live></p><div class="ws-canvas" hidden><canvas role="img" aria-label="${t(`sm.k.${opts.kind}` as Key)}"></canvas></div>
    <div class="sm-controls">${params
      .map((p) => `<label class="ws-field">${t(p.label)} <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" data-k="${p.key}"> <output data-o="${p.key}">${p.value} ${p.unit}</output></label>`)
      .join("")}
    <button type="button" class="gg-btn" data-go>${t(opts.kind === "flywheel" ? "sm.spin" : opts.kind === "bow-drill" ? "sm.stroke" : "sm.lift")}</button>
    </div>
    <p class="sm-read" data-read></p>`;
  const canvas = host.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  let P: Palette = paletteOf(host);
  let W = 600;
  let H = 300;
  let phase = 0; // 0..1 kaldırma ilerlemesi
  let animating = false;
  let spin = 0; // volan açısal hız (rad/s)
  let angle = 0;
  let strokeT = 0;

  const resize = () => {
    const w = Math.max(280, canvas.parentElement!.getBoundingClientRect().width);
    const h = Math.round(w * 0.5);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform((dpr * w) / 600, 0, 0, (dpr * w) / 600, 0, 0);
    W = 600;
    H = 300;
    draw();
  };

  const line = (x1: number, y1: number, x2: number, y2: number, c = P.hi, w = 1.4) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, label?: string, lit = false) => {
    ctx.fillStyle = P.face;
    ctx.strokeStyle = lit ? P.lit : P.hi;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    if (label) {
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + w / 2, y + h / 2);
    }
  };
  const circ = (x: number, y: number, r: number, fill = P.face, stroke = P.hi) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };
  const ground = (y: number) => {
    line(20, y, W - 20, y, P.lo, 1);
    for (let x = 24; x < W - 20; x += 10) line(x, y, x - 6, y + 6, P.faint, 1);
  };

  let view: "gl" | "3d" | "2d" = "gl";
  const glHost = host.querySelector<HTMLElement>(".sm-gl")!;
  let gl: { destroy(): void; wake(): void } | null = null;
  let glLoading = false;
  let cancelGl = () => {};
  let glDirty = true;
  // 3B (WebGL) görünüm: Three.js yalnız açılınca yüklenir.
  const openGl = () => {
    if (gl || glLoading) { gl?.wake(); return; }
    glLoading = true;
    glHost.innerHTML = `<p class="gg-note">${t("p3d.loading")}</p>`;
    cancelGl = whenNearAndIdle(glHost, () => Promise.all([import("../three/mount3d"), import("../three/simple3d")]).then(([pl, sm]) => {
      glLoading = false;
      if (view !== "gl") { glHost.innerHTML = ""; return; }
      if (!pl.webglOk()) { setView("3d"); return; }
      const model = sm.buildSimple3D(opts.kind, LOAD_N);
      gl = pl.mountScene(glHost, {
        root: model.root, center: model.center, size: model.size, pickables: model.pickables,
        timed: false, explodable: false,
        step() { if (!glDirty) return false; glDirty = false; model.update(vals, { phase, angle, strokeT }); return true; },
        readout: () => liveText() ?? "",
        dispose: () => model.dispose(),
      }, { fig: t("iso.vgl"), title: t(`sm.k.${opts.kind}` as Key) });
    }).catch((err) => { console.error(err); glLoading = false; setView("3d"); }));
  };
  let iso: IsoSimple | null = null;
  const isoHost = host.querySelector<HTMLElement>(".sm-iso")!;
  const live = host.querySelector<HTMLElement>("[data-live]")!;
  const liveText = () => {
    const ma = simpleMA(opts.kind, vals);
    const effort = LOAD_N / ma;
    switch (opts.kind) {
      case "lever": return `${t("sm.load")} ${LOAD_N} N · ${t("sm.force")} ${effort.toFixed(0)} N`;
      case "incline": return `${t("sm.force")}: ${effort.toFixed(0)} N`;
      case "pulley-block": return `${t("sm.force")}: ${effort.toFixed(0)} N · ${t("sm.ropePull")} = ${vals.strands} × ${t("sm.liftHeight")}`;
      case "wheel-axle": return `${t("sm.force")}: ${effort.toFixed(0)} N`;
      case "flywheel": return `ω = ${spin.toFixed(2)} rad/s`;
      case "bow-drill": return `${t("sm.turnsPerStroke")}: ${(280 / (2 * Math.PI * vals.spindle!)).toFixed(1)}`;
    }
  };
  const drawIso = () => {
    if (!iso) {
      iso = buildIsoSimple(opts.kind, LOAD_N);
      isoHost.innerHTML = figureSvg({ width: iso.width, height: iso.height, label: t(`sm.k.${opts.kind}` as Key), body: `<g>${iso.base}</g><g data-moving></g>` });
    }
    isoHost.querySelector("[data-moving]")!.innerHTML = iso.frame(vals, { phase, angle, strokeT });
    live.textContent = liveText();
  };
  const setView = (next: "gl" | "3d" | "2d") => {
    view = next;
    host.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.view === next)));
    glHost.hidden = view !== "gl";
    if (view !== "gl" && gl) { gl.destroy(); gl = null; glHost.innerHTML = ""; }
    isoHost.hidden = view !== "3d";
    live.hidden = view !== "3d";
    (canvas.parentElement as HTMLElement).hidden = view !== "2d";
    if (view === "2d") resize(); else draw();
  };
  host.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view as "gl" | "3d" | "2d")));

  const draw = () => {
    if (view === "gl") { glDirty = true; openGl(); return; }
    if (view === "3d") { drawIso(); return; }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = P.card;
    ctx.fillRect(0, 0, W, H);
    const ma = simpleMA(opts.kind, vals);
    const effort = LOAD_N / ma;
    const gy = 250;
    ground(gy);
    if (opts.kind === "lever") {
      const a = vals.effort!;
      const b = vals.load!;
      const k = 2.2 / Math.max(1, (a + b) / 100);
      const fx = 300 - ((a - b) / 2) * k * 0.5;
      const tilt = -phase * 0.3; // kuvvet ucu iner, yük kalkar
      const lx = fx - Math.cos(tilt) * b * k * 0.5 * 2;
      const ly = 200 - Math.sin(-tilt) * b * k;
      const ex = fx + Math.cos(tilt) * a * k;
      const ey = 200 - Math.sin(tilt) * a * k;
      void lx;
      void ly;
      // destek
      ctx.beginPath();
      ctx.moveTo(fx, 200);
      ctx.lineTo(fx - 16, gy);
      ctx.lineTo(fx + 16, gy);
      ctx.closePath();
      ctx.fillStyle = P.face;
      ctx.fill();
      ctx.strokeStyle = P.mid;
      ctx.stroke();
      const loadX = fx - Math.cos(tilt) * b * k;
      const loadY = 200 + Math.sin(tilt) * b * k;
      line(loadX, loadY, ex, ey, P.hi, 4);
      line(loadX, loadY, ex, ey, P.face, 2);
      circ(fx, 200, 3, P.lit, P.lit);
      box(loadX - 22, loadY - 34, 44, 30, `${LOAD_N} N`);
      // kuvvet oku
      line(ex, ey - 46, ex, ey - 8, P.lit, 1.6);
      ctx.fillStyle = P.lit;
      ctx.beginPath();
      ctx.moveTo(ex - 5, ey - 14);
      ctx.lineTo(ex + 5, ey - 14);
      ctx.lineTo(ex, ey - 6);
      ctx.fill();
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${effort.toFixed(0)} N`, ex, ey - 52);
    } else if (opts.kind === "incline") {
      const L = vals.length!;
      const h = vals.height!;
      const base = Math.sqrt(Math.max(1, L * L - h * h));
      const k = Math.min(440 / base, 180 / h);
      const x0 = 80;
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x0 + base * k, gy);
      ctx.lineTo(x0 + base * k, gy - h * k);
      ctx.closePath();
      ctx.fillStyle = P.face;
      ctx.fill();
      ctx.strokeStyle = P.hi;
      ctx.stroke();
      const ang = Math.atan2(h, base);
      const s = phase * L * k * 0.85;
      ctx.save();
      ctx.translate(x0 + Math.cos(ang) * (20 + s), gy - Math.sin(ang) * (20 + s));
      ctx.rotate(-ang);
      box(-20, -28, 40, 28, `${LOAD_N} N`, true);
      ctx.restore();
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`${t("sm.force")}: ${effort.toFixed(0)} N`, 24, 30);
    } else if (opts.kind === "pulley-block") {
      const n = vals.strands!;
      const lift = phase * 60;
      const topY = 60;
      const blockY = 175 - lift;
      const gap = 12;
      const x0 = 260;
      const span = (n - 1) * gap;
      line(120, topY - 34, 480, topY - 34, P.mid, 3);
      line(x0 + span / 2, topY - 34, x0 + span / 2, topY - 14, P.mid, 1.2);
      const rTop = Math.max(12, span / 2 + 8);
      circ(x0 + span / 2, topY, rTop);
      circ(x0 + span / 2, topY, 3, P.lit, P.lit);
      // yükü taşıyan kollar
      for (let i = 0; i < n; i++) line(x0 + i * gap, topY + 4, x0 + i * gap, n === 1 ? blockY + 6 : blockY - 4, P.hi, 1.1);
      if (n >= 2) {
        const rBot = Math.max(10, span / 2 + 6);
        circ(x0 + span / 2, blockY, rBot);
        circ(x0 + span / 2, blockY, 3, P.lit, P.lit);
        line(x0 + span / 2, blockY + rBot, x0 + span / 2, blockY + rBot + 8, P.mid, 1.2);
        box(x0 + span / 2 - 32, blockY + rBot + 8, 64, 30, `${LOAD_N} N`, true);
      } else {
        box(x0 - 32, blockY + 6, 64, 30, `${LOAD_N} N`, true);
      }
      // çekilen serbest uç
      const fx = x0 + span / 2 + rTop;
      const pull = 150 + lift * n * 0.5;
      line(fx, topY, fx, Math.min(235, pull), P.lit, 1.4);
      ctx.fillStyle = P.lit;
      ctx.beginPath();
      ctx.moveTo(fx - 5, Math.min(235, pull) - 2);
      ctx.lineTo(fx + 5, Math.min(235, pull) - 2);
      ctx.lineTo(fx, Math.min(235, pull) + 7);
      ctx.fill();
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`${t("sm.force")}: ${effort.toFixed(0)} N · ${t("sm.ropePull")} = ${n} × ${t("sm.liftHeight")}`, 24, 280);
    } else if (opts.kind === "wheel-axle") {
      const R = vals.wheel!;
      const r = vals.axle!;
      const k = 1.4;
      const cx = 260;
      const cy = 110;
      line(cx - 120, cy, cx + 120, cy, P.lo, 1);
      circ(cx, cy, r * k, P.face, P.hi);
      const a = phase * Math.PI * 4;
      line(cx, cy, cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k, P.hi, 4);
      line(cx, cy, cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k, P.face, 2);
      circ(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k, 5, P.lit, P.lit);
      const ropeEnd = cy + 90 - phase * r * Math.PI * 4 * k * 0.25;
      line(cx + r * k, cy, cx + r * k, ropeEnd, P.mid, 1.2);
      box(cx + r * k - 22, ropeEnd, 44, 28, `${LOAD_N} N`, true);
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`${t("sm.force")}: ${effort.toFixed(0)} N`, 24, 30);
    } else if (opts.kind === "flywheel") {
      const R = 90;
      circ(300, 140, R, P.face, P.hi);
      circ(300, 140, R - 12, P.card, P.lo);
      for (let i = 0; i < 6; i++) {
        const a = angle + (i * Math.PI) / 3;
        line(300, 140, 300 + Math.cos(a) * (R - 12), 140 + Math.sin(a) * (R - 12), P.mid, 3);
      }
      circ(300, 140, 10, P.face, P.lit);
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`ω = ${spin.toFixed(2)} rad/s`, 24, 30);
    } else if (opts.kind === "bow-drill") {
      const r = vals.spindle!;
      const off = Math.sin(strokeT * Math.PI * 2) * 140;
      circ(300, 150, r * 1.2 + 4, P.face, P.hi);
      const a = angle;
      line(300, 150, 300 + Math.cos(a) * (r * 1.2 + 4), 150 + Math.sin(a) * (r * 1.2 + 4), P.lit, 1.4);
      // yay
      ctx.strokeStyle = P.hi;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(150 + off, 120);
      ctx.quadraticCurveTo(300 + off, 60, 450 + off, 120);
      ctx.stroke();
      line(150 + off, 120, 300 - r, 150, P.mid, 1);
      line(300 + r, 150, 450 + off, 120, P.mid, 1);
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      const turnsPerStroke = 280 / (2 * Math.PI * r);
      ctx.fillText(`${t("sm.turnsPerStroke")}: ${turnsPerStroke.toFixed(1)}`, 24, 30);
    }
  };

  const read = () => {
    const out = host.querySelector<HTMLElement>("[data-read]")!;
    if (opts.kind === "flywheel" || opts.kind === "bow-drill") {
      out.textContent = opts.kind === "flywheel" ? t("sm.flyNote") : t("sm.bowNote");
      return;
    }
    const ma = simpleMA(opts.kind, vals);
    let txt = `${t("sm.ma")} = ${ma.toFixed(2)} · ${t("sm.force")} = ${(LOAD_N / ma).toFixed(0)} N`;
    if (opts.target) {
      const ok = Math.abs(ma - opts.target) <= 0.02 * opts.target;
      if (ok && !solved) {
        solved = true;
        opts.onSolved?.();
      }
      txt += ` · ${t("sm.target")} ${opts.target} ${ok || solved ? "✓" : ""}`;
    }
    out.textContent = txt;
  };

  host.addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.k) return;
    vals[el.dataset.k] = Number(el.value);
    const p = params.find((q) => q.key === el.dataset.k)!;
    host.querySelector(`[data-o="${el.dataset.k}"]`)!.textContent = `${el.value} ${p.unit}`;
    phase = 0;
    read();
    draw();
  });

  let raf = 0;
  let last = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let more = false;
    if (opts.kind === "flywheel") {
      // sürtünme torku sabit; eylemsizlik halka kütlesiyle artar → daha uzun döner
      const I = vals.mass! * 0.09 * 0.09 + 0.02;
      spin = Math.max(0, spin - (0.02 / I) * dt);
      angle += spin * dt;
      more = spin > 0;
    } else if (opts.kind === "bow-drill") {
      strokeT += dt * 0.5;
      const v = Math.cos(strokeT * Math.PI * 2) * 140 * Math.PI * 2 * 0.5;
      angle += (v / (vals.spindle! * 1.2 + 4)) * dt * 0.3;
      more = strokeT < 2;
    } else {
      phase = Math.min(1, phase + dt * 0.6);
      more = phase < 1;
    }
    draw();
    if (more) raf = requestAnimationFrame(run);
    else animating = false;
  };
  host.querySelector("[data-go]")!.addEventListener("click", () => {
    if (opts.kind === "flywheel") spin = 6;
    else if (opts.kind === "bow-drill") strokeT = 0;
    else phase = 0;
    if (reduce) {
      phase = 1;
      draw();
      return;
    }
    if (!animating) {
      animating = true;
      last = performance.now();
      raf = requestAnimationFrame(run);
    }
  });
  const rs = new ResizeObserver(resize);
  rs.observe(canvas.parentElement!);
  const themeObs = new MutationObserver(() => {
    P = paletteOf(host);
    draw();
  });
  themeObs.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  read();
  return {
    destroy() {
      cancelAnimationFrame(raf);
      cancelGl(); gl?.destroy();
      rs.disconnect();
      themeObs.disconnect();
    },
  };
}
