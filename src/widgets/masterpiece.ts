// Başyapıt figürleri: Pascaline, Fark Makinesi, integratör, güneyi gösteren araba, Antikythera.
import { t } from "../i18n";
import { paletteOf, type Palette } from "../workshop/render";
import {
  pascalAdd, digitsValue, toDigits, ninesComplement, type CarryStep,
  diffColumns, diffStep, POLYS, type PolyId,
  integrate, exactOf, type IntegratorMode,
  chariotStep, pointerWorld, type Pose,
  antikytheraAt, eclipseAt, MONTHS_PER_YEAR,
  springTorque, fuseeRadius, fuseeOutput,
} from "../engine/masterpieces";

export type Masterpiece = "pascaline" | "difference" | "integrator" | "chariot" | "antikythera" | "fusee";

export const MASTERPIECE: Record<string, Masterpiece> = {
  antikythera: "antikythera",
  "south-pointing": "chariot",
  pascaline: "pascaline",
  "difference-engine": "difference",
  "differential-analyzer": "integrator",
  "spring-clock": "fusee",
};

type Handle = { destroy(): void };

export function mountMasterpiece(host: HTMLElement, kind: Masterpiece, onSolved?: () => void): Handle {
  host.classList.add("mp");
  switch (kind) {
    case "pascaline": return pascaline(host, onSolved);
    case "difference": return difference(host, onSolved);
    case "integrator": return canvasWidget(host, integratorSpec(), onSolved);
    case "chariot": return canvasWidget(host, chariotSpec(), onSolved);
    case "antikythera": return canvasWidget(host, antikytheraSpec(), onSolved);
    case "fusee": return canvasWidget(host, fuseeSpec(), onSolved);
  }
}

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Pascaline ---------- */

function wheelSvg(d: number) {
  const spokes = Array.from({ length: 10 }, (_, k) => {
    const a = (k * Math.PI) / 5;
    return `<circle cx="${(Math.cos(a) * 15).toFixed(1)}" cy="${(Math.sin(a) * 15).toFixed(1)}" r="2.2"/>`;
  }).join("");
  return `<svg viewBox="-22 -22 44 44" class="pc-svg" aria-hidden="true"><g class="pc-rot" style="transform:rotate(${-d * 36}deg)"><circle r="20" class="pc-rim"/>${spokes}<line x1="0" y1="0" x2="0" y2="-20" class="pc-mark"/></g><circle r="3" class="pc-hub"/></svg>`;
}

function pascaline(host: HTMLElement, onSolved?: () => void): Handle {
  const N = 4;
  let digits = toDigits(0, N);
  let queue: CarryStep[] = [];
  let timer = 0;
  let amount = 1;
  let comp = false;
  let log: string[] = [];
  const placeName = (i: number) => t((["mp.pc.units", "mp.pc.tens", "mp.pc.hundreds", "mp.pc.thousands"] as const)[i]!);
  host.innerHTML = `
    <p class="mp-lead">${t("mp.pc.lead")}</p>
    <div class="pc-row" role="group" aria-label="Pascaline"></div>
    <div class="sm-controls">
      <label class="ws-field">${t("mp.pc.amount")} <input type="range" min="1" max="9" value="1" data-amt> <output data-amt-o>1</output></label>
      <button type="button" class="gg-btn" data-set="999">${t("mp.pc.set999")}</button>
      <button type="button" class="gg-btn" data-set="0">${t("mp.reset")}</button>
      <label class="ws-field"><input type="checkbox" data-comp> ${t("mp.pc.comp")}</label>
    </div>
    <p class="sm-read" data-read aria-live="polite"></p>`;
  const row = host.querySelector<HTMLElement>(".pc-row")!;
  const read = host.querySelector<HTMLElement>("[data-read]")!;
  const render = (carry: number | null = null) => {
    row.innerHTML = Array.from({ length: N }, (_, k) => {
      const i = N - 1 - k;
      const d = digits[i]!;
      return `<div class="pc-wheel${carry === i - 1 ? " pc-hit" : ""}">
        <span class="pc-win${comp ? " pc-dim" : ""}">${d}</span>
        ${comp ? `<span class="pc-win pc-c">${9 - d}</span>` : ""}
        ${wheelSvg(d)}
        <button type="button" class="gg-btn" data-add="${i}" aria-label="${placeName(i)} +${amount}">+${amount}</button>
        <span class="pc-lbl">${placeName(i)}</span>
        ${i > 0 ? `<span class="pc-saut${carry === i - 1 ? " pc-drop" : ""}" title="${t("mp.pc.sautoir")}"></span>` : ""}
      </div>`;
    }).join("");
    const v = digitsValue(digits);
    read.textContent = `${t("mp.pc.value")}: ${v}` + (comp ? ` · ${t("mp.pc.compWin")}: ${digitsValue(ninesComplement(digits))}` : "") + (log.length ? ` · ${log.slice(-3).join(" · ")}` : "");
  };
  const tick = () => {
    const s = queue.shift();
    if (!s) { timer = 0; return; }
    digits = s.digits;
    if (s.carryFrom !== null) log.push(`${t("mp.pc.carry")}: ${placeName(s.carryFrom)} → ${placeName(s.carryFrom + 1)}`);
    render(s.carryFrom);
    if (digitsValue(digits) === 1000 && log.length >= 3) onSolved?.();
    timer = window.setTimeout(tick, reduced() ? 0 : s.carryFrom !== null ? 380 : 160);
  };
  host.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    const add = el.closest<HTMLElement>("[data-add]");
    const set = el.closest<HTMLElement>("[data-set]");
    if (add) {
      const base = queue.length ? queue.at(-1)!.digits : digits;
      queue.push(...pascalAdd(base, Number(add.dataset.add), amount));
      if (!timer) tick();
    }
    if (set) {
      clearTimeout(timer); timer = 0; queue = []; log = [];
      digits = toDigits(Number(set.dataset.set), N);
      render();
    }
  });
  host.addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.matches("[data-amt]")) { amount = Number(el.value); host.querySelector("[data-amt-o]")!.textContent = el.value; render(); }
    if (el.matches("[data-comp]")) { comp = el.checked; render(); }
  });
  render();
  return { destroy: () => clearTimeout(timer) };
}

/* ---------- Fark Makinesi ---------- */

function difference(host: HTMLElement, onSolved?: () => void): Handle {
  let poly: PolyId = "square";
  let cols: number[] = [];
  let x = 0;
  let rows: { x: number; v: number }[] = [];
  let flash = -1;
  let timer = 0;
  host.innerHTML = `
    <p class="mp-lead">${t("mp.de.lead")}</p>
    <div class="sm-controls">
      <label class="ws-field">${t("mp.de.poly")} <select data-poly>${(Object.keys(POLYS) as PolyId[]).map((k) => `<option value="${k}">${POLYS[k].label}</option>`).join("")}</select></label>
      <button type="button" class="gg-btn" data-crank="1">${t("mp.de.crank")}</button>
      <button type="button" class="gg-btn" data-crank="5">${t("mp.de.crank5")}</button>
      <button type="button" class="gg-btn" data-reset>${t("mp.reset")}</button>
    </div>
    <div class="de-grid"><div class="de-cols"></div><ol class="de-table" aria-live="polite"></ol></div>
    <p class="sm-read" data-read></p>`;
  const colsEl = host.querySelector<HTMLElement>(".de-cols")!;
  const tableEl = host.querySelector<HTMLElement>(".de-table")!;
  const read = host.querySelector<HTMLElement>("[data-read]")!;
  const reset = () => {
    const p = POLYS[poly];
    cols = diffColumns(p.f, p.order);
    x = 0;
    rows = [{ x: 0, v: cols[0]! }];
    render();
  };
  const render = () => {
    colsEl.innerHTML = cols.map((v, i) => `<div class="de-col${flash === i ? " de-flash" : ""}"><span class="de-h">${i === 0 ? "T" : `Δ${"¹²³"[i - 1]}`}</span>${String(v).padStart(5, "0").split("").map((c) => `<span class="de-d">${c}</span>`).join("")}${i + 1 < cols.length ? `<span class="de-plus" aria-hidden="true">+←</span>` : `<span class="de-plus">${t("mp.de.const")}</span>`}</div>`).join("");
    const f = POLYS[poly].f;
    tableEl.innerHTML = rows.slice(-8).map((r) => `<li><code>x=${r.x}</code> <b>${r.v}</b> ${r.v === f(r.x) ? "✓" : "✗"}</li>`).join("");
    read.textContent = `${t("mp.de.read")} ${POLYS[poly].label}, x = ${x}. ${t("mp.de.adds")}: ${x * (cols.length - 1)}.`;
  };
  const crank = (n: number) => {
    if (n <= 0) { flash = -1; render(); timer = 0; return; }
    cols = diffStep(cols);
    x++;
    rows.push({ x, v: cols[0]! });
    flash = 0;
    render();
    if (poly === "square" && x >= 10) onSolved?.();
    timer = window.setTimeout(() => crank(n - 1), reduced() ? 0 : 260);
  };
  host.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    const c = el.closest<HTMLElement>("[data-crank]");
    if (c && !timer) crank(Number(c.dataset.crank));
    if (el.closest("[data-reset]")) { clearTimeout(timer); timer = 0; reset(); }
  });
  host.addEventListener("change", (e) => {
    const el = e.target as HTMLSelectElement;
    if (el.matches("[data-poly]")) { clearTimeout(timer); timer = 0; poly = el.value as PolyId; reset(); }
  });
  reset();
  return { destroy: () => clearTimeout(timer) };
}

/* ---------- Ortak canvas iskeleti ---------- */

type Ctx = {
  ctx: CanvasRenderingContext2D; P: Palette; W: number; H: number;
  text(s: string, x: number, y: number, align?: CanvasTextAlign, color?: string, size?: number): void;
  circle(x: number, y: number, r: number, stroke?: string, fill?: string, w?: number): void;
  line(x0: number, y0: number, x1: number, y1: number, color?: string, w?: number): void;
};

type Spec = {
  W: number; H: number;
  lead: string;
  controls: string;
  /** dt saniye; true dönerse oynatma durur. */
  step(dt: number): boolean | void;
  draw(c: Ctx): void;
  read(): string;
  reset(): void;
  input?(el: HTMLInputElement | HTMLSelectElement): void;
  click?(el: HTMLElement): void;
  solved?(): boolean;
};

function canvasWidget(host: HTMLElement, spec: Spec, onSolved?: () => void): Handle {
  host.innerHTML = `<p class="mp-lead">${spec.lead}</p><div class="ws-canvas"><canvas role="img" aria-label="${spec.lead.replace(/"/g, "&quot;")}"></canvas></div>
    <div class="sm-controls"><button type="button" class="gg-btn" data-play>${t("ws.play")}</button><button type="button" class="gg-btn" data-reset>${t("mp.reset")}</button>${spec.controls}</div>
    <p class="sm-read" data-read aria-live="off"></p>`;
  const canvas = host.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const read = host.querySelector<HTMLElement>("[data-read]")!;
  const playBtn = host.querySelector<HTMLButtonElement>("[data-play]")!;
  let P = paletteOf(host);
  let raf = 0;
  let last = 0;
  let playing = false;
  let solvedOnce = false;
  const c: Ctx = {
    ctx, get P() { return P; }, W: spec.W, H: spec.H,
    text(s, x, y, align = "left", color = P.text, size = 11) {
      ctx.fillStyle = color; ctx.font = `${size}px ui-monospace, monospace`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
    },
    circle(x, y, r, stroke = P.hi, fill, w = 1.2) {
      ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke();
    },
    line(x0, y0, x1, y1, color = P.hi, w = 1.2) {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
    },
  } as Ctx;
  const draw = () => {
    ctx.fillStyle = P.card;
    ctx.fillRect(0, 0, spec.W, spec.H);
    spec.draw(c);
    read.textContent = spec.read();
    if (!solvedOnce && spec.solved?.()) { solvedOnce = true; onSolved?.(); }
  };
  const resize = () => {
    const w = Math.max(280, canvas.parentElement!.getBoundingClientRect().width);
    const h = Math.round((w * spec.H) / spec.W);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform((dpr * w) / spec.W, 0, 0, (dpr * w) / spec.W, 0, 0);
    draw();
  };
  const setPlaying = (on: boolean) => {
    playing = on;
    playBtn.textContent = on ? t("ws.pause") : t("ws.play");
    cancelAnimationFrame(raf);
    if (on) {
      last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (spec.step(dt) === true) { setPlaying(false); draw(); return; }
        draw();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
  };
  host.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    if (el.closest("[data-play]")) setPlaying(!playing);
    else if (el.closest("[data-reset]")) { setPlaying(false); spec.reset(); draw(); }
    else { spec.click?.(el); draw(); }
  });
  const onInput = (e: Event) => { spec.input?.(e.target as HTMLInputElement); draw(); };
  host.addEventListener("input", onInput);
  host.addEventListener("change", onInput);
  const rs = new ResizeObserver(resize);
  rs.observe(canvas.parentElement!);
  const themeObs = new MutationObserver(() => { P = paletteOf(host); draw(); });
  themeObs.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  return { destroy() { cancelAnimationFrame(raf); rs.disconnect(); themeObs.disconnect(); } };
}

/* ---------- Diferansiyel analizör: integratör ---------- */

function integratorSpec(): Spec {
  let mode: IntegratorMode = "decay";
  let x = 0;
  const xMax = () => (mode === "decay" ? 4 : 4 * Math.PI);
  let pts = integrate(mode, 0);
  const dx = 0.002;
  const state = () => pts.at(-1)!;
  const yPrime = () => (mode === "decay" ? -state().y : (pts.length > 1 ? (pts.at(-1)!.y - pts.at(-2)!.y) / dx : 0));
  return {
    W: 600, H: 280,
    lead: t("mp.in.lead"),
    controls: `<label class="ws-field">${t("mp.in.eq")} <select data-mode><option value="decay">y′ = −y</option><option value="oscillator">y″ = −y</option></select></label>`,
    step(dt) {
      x = Math.min(xMax(), x + dt * (mode === "decay" ? 0.8 : 2.4));
      pts = integrate(mode, x, dx);
      return x >= xMax();
    },
    reset() { x = 0; pts = integrate(mode, 0); },
    input(el) { if (el.matches("[data-mode]")) { mode = el.value as IntegratorMode; this.reset(); } },
    solved: () => x >= xMax() - 1e-9,
    read() {
      const s = state();
      const ex = exactOf(mode, s.x);
      return `x = ${s.x.toFixed(2)} · ${t("mp.in.machine")} y = ${s.y.toFixed(4)} · ${t("mp.in.exact")} ${mode === "decay" ? "e⁻ˣ" : "cos x"} = ${ex.toFixed(4)} · ${t("mp.in.err")} ${Math.abs(s.y - ex).toExponential(1)}`;
    },
    draw(c) {
      const { ctx, P } = c;
      // Disk ve tekerlek(ler)
      const discs = mode === "decay" ? [{ cx: 120, cy: 140, wheel: -state().y, label: "∫ −y dx" }] : [
        { cx: 75, cy: 140, wheel: state().y, label: "∫ y dx → −y′" },
        { cx: 185, cy: 140, wheel: yPrime(), label: "∫ y′ dx → y" },
      ];
      const R = mode === "decay" ? 90 : 48;
      for (const d of discs) {
        c.circle(d.cx, d.cy, R, P.hi, P.face, 1.4);
        for (let k = 0; k < 8; k++) {
          const a = state().x * 1.5 + (k * Math.PI) / 4;
          c.line(d.cx + Math.cos(a) * R * 0.2, d.cy + Math.sin(a) * R * 0.2, d.cx + Math.cos(a) * R * 0.95, d.cy + Math.sin(a) * R * 0.95, P.faint, 1);
        }
        c.circle(d.cx, d.cy, 3, P.hi, P.hi);
        const wx = d.cx + Math.max(-1, Math.min(1, d.wheel)) * R * 0.85;
        ctx.fillStyle = P.lit;
        ctx.fillRect(wx - 4, d.cy - 22, 8, 44);
        ctx.strokeStyle = P.strong; ctx.lineWidth = 1.2; ctx.strokeRect(wx - 4, d.cy - 22, 8, 44);
        c.line(wx, d.cy - 22, wx, d.cy - R - 14, P.mid, 1);
        c.text(d.label, d.cx, d.cy + R + 18, "center", P.mid, 10);
      }
      c.text(t("mp.in.disc"), 20, 18, "left", P.mid, 10);
      // Grafik
      const gx0 = 270, gx1 = 585, gy0 = 30, gy1 = 250;
      const ymin = mode === "decay" ? 0 : -1.1, ymax = mode === "decay" ? 1.05 : 1.1;
      const X = (v: number) => gx0 + ((gx1 - gx0) * v) / xMax();
      const Y = (v: number) => gy1 - ((gy1 - gy0) * (v - ymin)) / (ymax - ymin);
      c.line(gx0, Y(0), gx1, Y(0), P.faint, 1);
      c.line(gx0, gy0, gx0, gy1, P.faint, 1);
      c.text("y", gx0 - 8, gy0, "right", P.mid, 10);
      c.text("x", gx1, Y(0) + 12, "right", P.mid, 10);
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const v = (xMax() * i) / 120; i ? ctx.lineTo(X(v), Y(exactOf(mode, v))) : ctx.moveTo(X(v), Y(exactOf(mode, v))); }
      ctx.strokeStyle = P.mid; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
      ctx.strokeStyle = P.strong; ctx.lineWidth = 2; ctx.stroke();
      c.circle(X(state().x), Y(state().y), 3.5, P.strong, P.strong);
      c.text(`— ${t("mp.in.machine")}   - - ${t("mp.in.exact")}`, gx1, gy0 - 14, "right", P.mid, 10);
    },
  };
}

/* ---------- Güneyi gösteren araba ---------- */

function chariotSpec(): Spec {
  const TRACK = 40;
  let steer = 0.4;
  let errPct = 0;
  let p: Pose;
  let trail: { x: number; y: number }[];
  let dist = 0;
  const reset = () => { p = { x: 0, y: 0, heading: -Math.PI / 2, pointer: Math.PI }; trail = [{ x: 0, y: 0 }]; dist = 0; };
  reset();
  const SOUTH = Math.PI / 2;
  const deviation = () => {
    let d = ((pointerWorld(p) - SOUTH) * 180) / Math.PI;
    d = ((d + 540) % 360) - 180;
    return d;
  };
  return {
    W: 600, H: 300,
    lead: t("mp.ch.lead"),
    controls: `<label class="ws-field">${t("mp.ch.steer")} <input type="range" min="-1" max="1" step="0.05" value="0.4" data-steer> <output data-steer-o>0.40</output></label>
      <label class="ws-field">${t("mp.ch.error")} <input type="range" min="0" max="10" step="0.5" value="0" data-err> <output data-err-o>0 %</output></label>`,
    step(dt) {
      for (let i = 0; i < 4; i++) {
        p = chariotStep(p, dt * 15, steer, TRACK, 1 + errPct / 100);
        dist += dt * 15;
      }
      const lastT = trail.at(-1)!;
      if (Math.hypot(p.x - lastT.x, p.y - lastT.y) > 4) { trail.push({ x: p.x, y: p.y }); if (trail.length > 600) trail.shift(); }
    },
    reset,
    input(el) {
      if (el.matches("[data-steer]")) { steer = Number(el.value); el.parentElement!.querySelector("output")!.textContent = steer.toFixed(2); }
      if (el.matches("[data-err]")) { errPct = Number(el.value); el.parentElement!.querySelector("output")!.textContent = `${errPct} %`; }
    },
    solved: () => dist > 400 && errPct === 0 && Math.abs(deviation()) < 0.5,
    read() {
      const h = ((((p.heading * 180) / Math.PI) % 360) + 360) % 360;
      return `${t("mp.ch.heading")}: ${h.toFixed(0)}° · ${t("mp.ch.dev")}: ${(Math.abs(deviation()) < 0.05 ? 0 : deviation()).toFixed(1)}° · ${t("mp.ch.dist")}: ${dist.toFixed(0)}`;
    },
    draw(c) {
      const { ctx, P, W, H } = c;
      const ox = W / 2 - p.x, oy = H / 2 - p.y;
      // Izgara
      const g = 40;
      for (let gx = ((ox % g) + g) % g; gx < W; gx += g) c.line(gx, 0, gx, H, P.faint, 0.6);
      for (let gy = ((oy % g) + g) % g; gy < H; gy += g) c.line(0, gy, W, gy, P.faint, 0.6);
      // İz
      ctx.beginPath();
      trail.forEach((q, i) => (i ? ctx.lineTo(q.x + ox, q.y + oy) : ctx.moveTo(q.x + ox, q.y + oy)));
      ctx.lineTo(p.x + ox, p.y + oy);
      ctx.strokeStyle = P.mid; ctx.lineWidth = 1.5; ctx.stroke();
      // Pusula
      c.text("K/N", 40, 20, "center", P.mid, 10);
      c.line(40, 30, 40, 60, P.mid, 1);
      c.text("G/S", 40, 70, "center", P.strong, 10);
      // Araba
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(p.heading);
      ctx.fillStyle = P.face; ctx.strokeStyle = P.hi; ctx.lineWidth = 1.4;
      ctx.fillRect(-26, -16, 52, 32); ctx.strokeRect(-26, -16, 52, 32);
      ctx.fillStyle = P.lo;
      ctx.fillRect(-12, -TRACK / 2 - 5, 24, 7); ctx.fillRect(-12, TRACK / 2 - 2, 24, 7);
      c.line(20, 0, 30, 0, P.hi, 1.4);
      ctx.restore();
      // Figür kolu: dünyaya göre yön
      const a = pointerWorld(p);
      const L = 46;
      ctx.lineCap = "round";
      c.line(W / 2, H / 2, W / 2 + Math.cos(a) * L, H / 2 + Math.sin(a) * L, P.red, 3);
      ctx.lineCap = "butt";
      c.circle(W / 2, H / 2, 5, P.red, P.card, 2);
      c.text(t("mp.ch.figure"), W / 2 + Math.cos(a) * (L + 12), H / 2 + Math.sin(a) * (L + 12), "center", P.red, 10);
    },
  };
}

/* ---------- Antikythera ---------- */

function antikytheraSpec(): Spec {
  let years = 0;
  let speed = 1; // yıl / saniye
  const ZODIAC = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const spiral = (c: Ctx, cx: number, cy: number, cells: number, turns: number, r0: number, r1: number, cur: number, glyph?: (i: number) => string) => {
    const { ctx, P } = c;
    const pos = (i: number, f = 0) => {
      const u = (i + f) / cells;
      const a = -Math.PI / 2 + 2 * Math.PI * turns * u;
      const r = r0 + (r1 - r0) * u;
      return { a, r, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    };
    ctx.beginPath();
    for (let i = 0; i <= cells * 4; i++) { const q = pos(i / 4); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
    ctx.strokeStyle = P.faint; ctx.lineWidth = 1; ctx.stroke();
    if (glyph) for (let i = 0; i < cells; i++) {
      const g = glyph(i);
      if (!g) continue;
      const q = pos(i, 0.5);
      const col = i === cur ? P.red : P.hi;
      if (g.includes("Η")) c.circle(q.x, q.y, 2.2, col, col, 1);
      if (g.includes("Σ")) c.circle(q.x + (g.length > 1 ? 0 : 0), q.y, g.length > 1 ? 4 : 2.6, col, undefined, 1);
    }
    const q = pos(cur, 0.5);
    c.line(cx, cy, cx + Math.cos(q.a) * (r1 + 4), cy + Math.sin(q.a) * (r1 + 4), P.strong, 1.6);
    c.circle(q.x, q.y, 3, P.strong, P.strong);
    c.circle(cx, cy, 3, P.hi, P.hi);
  };
  const glyphOf = (cell: number, cycleStart: number) => {
    const e = eclipseAt(cycleStart + cell);
    return (e.solar ? "Η" : "") + (e.lunar ? "Σ" : "");
  };
  return {
    W: 600, H: 300,
    lead: t("mp.ak.lead"),
    controls: `<button type="button" class="gg-btn" data-month="-1">−1 ${t("mp.ak.month")}</button><button type="button" class="gg-btn" data-month="1">+1 ${t("mp.ak.month")}</button>
      <label class="ws-field">${t("mp.ak.speed")} <input type="range" min="0.1" max="4" step="0.1" value="1" data-speed> <output>1.0</output></label>`,
    step(dt) { years += dt * speed; },
    reset() { years = 0; },
    input(el) { if (el.matches("[data-speed]")) { speed = Number(el.value); el.parentElement!.querySelector("output")!.textContent = speed.toFixed(1); } },
    click(el) {
      const b = el.closest<HTMLElement>("[data-month]");
      if (b) {
        const s = antikytheraAt(years);
        years = Math.max(0, (s.month + Number(b.dataset.month) + 0.5) / MONTHS_PER_YEAR);
      }
    },
    solved: () => years >= 19,
    read() {
      const s = antikytheraAt(years);
      const e = eclipseAt(s.month);
      const ecl = [e.solar ? t("mp.ak.solar") : "", e.lunar ? t("mp.ak.lunar") : ""].filter(Boolean).join(", ") || t("mp.ak.none");
      return `${t("mp.ak.year")} ${years.toFixed(2)} · ${t("mp.ak.month")} ${s.month} · Meton ${s.metonic + 1}/235 · Saros ${s.saros + 1}/223 · ${ecl}`;
    },
    draw(c) {
      const { ctx, P } = c;
      const s = antikytheraAt(years);
      // Ön yüz
      const fx = 112, fy = 150, R = 100;
      c.circle(fx, fy, R, P.hi, P.face, 1.4);
      c.circle(fx, fy, R - 20, P.faint, undefined, 1);
      for (let k = 0; k < 12; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 6;
        c.line(fx + Math.cos(a) * (R - 20), fy + Math.sin(a) * (R - 20), fx + Math.cos(a) * R, fy + Math.sin(a) * R, P.faint, 1);
        const am = a + Math.PI / 12;
        c.text(ZODIAC[k]!, fx + Math.cos(am) * (R - 10), fy + Math.sin(am) * (R - 10), "center", P.mid, 11);
      }
      const sunA = -Math.PI / 2 + s.sun;
      const moonA = -Math.PI / 2 + s.moon;
      c.line(fx, fy, fx + Math.cos(sunA) * (R - 26), fy + Math.sin(sunA) * (R - 26), P.lit, 2.4);
      c.circle(fx + Math.cos(sunA) * (R - 30), fy + Math.sin(sunA) * (R - 30), 6, P.lit, P.lit);
      c.line(fx, fy, fx + Math.cos(moonA) * (R - 44), fy + Math.sin(moonA) * (R - 44), P.hi, 1.6);
      // Ay evresi topu
      const mx = fx + Math.cos(moonA) * (R - 50), my = fy + Math.sin(moonA) * (R - 50);
      c.circle(mx, my, 8, P.hi, P.lo, 1);
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.clip();
      const ph = s.phase; // 0 yeni, 0.5 dolunay
      const lit = 1 - Math.abs(1 - 2 * ph); // 0..1
      ctx.fillStyle = P.hi;
      ctx.beginPath(); ctx.ellipse(mx + (ph < 0.5 ? 1 : -1) * 16 * (1 - lit), my, 8, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      c.circle(fx, fy, 3, P.hi, P.hi);
      c.text(t("mp.ak.front"), fx, 14, "center", P.mid, 10);
      // Arka yüz
      spiral(c, 318, 150, 235, 5, 18, 88, s.metonic);
      c.text(`Meton · 235 ${t("mp.ak.months")} = 19 ${t("mp.ak.years")}`, 318, 14, "center", P.mid, 10);
      const cycleStart = s.month - s.saros;
      spiral(c, 505, 150, 223, 4, 24, 86, s.saros, (i) => glyphOf(i, cycleStart));
      c.text(`Saros · 223 ${t("mp.ak.months")}`, 505, 14, "center", P.mid, 10);
      c.circle(452, 258, 2.2, P.hi, P.hi, 1); c.text(t("mp.ak.solarShort"), 460, 258, "left", P.mid, 9);
      c.circle(512, 258, 2.6, P.hi, undefined, 1); c.text(t("mp.ak.lunarShort"), 520, 258, "left", P.mid, 9);
      c.text(`${t("mp.ak.train")}: 64/38 · 48/24 · 127/32 = 254/19`, 300, 286, "center", P.mid, 10);
    },
  };
}

/* ---------- Yaylı saat: fuze ---------- */

function fuseeSpec(): Spec {
  let u = 0;
  let withFusee = true;
  let spin = 0;
  return {
    W: 600, H: 280,
    lead: t("mp.fu.lead"),
    controls: `<label class="ws-field"><input type="checkbox" checked data-fusee> ${t("mp.fu.toggle")}</label>`,
    step(dt) {
      u = Math.min(1, u + dt * 0.12);
      spin += dt * 4 * fuseeOutput(u, withFusee);
      return u >= 1;
    },
    reset() { u = 0; spin = 0; },
    input(el) { if (el.matches("[data-fusee]")) { withFusee = (el as HTMLInputElement).checked; this.reset(); } },
    solved: () => u >= 1 && withFusee,
    read: () => `${t("mp.fu.unwound")}: ${(u * 100).toFixed(0)} % · ${t("mp.fu.spring")}: ${springTorque(u).toFixed(2)} · ${t("mp.fu.out")}: ${fuseeOutput(u, withFusee).toFixed(2)}`,
    draw(c) {
      const { ctx, P } = c;
      // Yay kutusu (namlu)
      const bx = 80, by = 130, BR = 52;
      c.circle(bx, by, BR, P.hi, P.face, 1.4);
      ctx.beginPath();
      const coils = 2 + 5 * (1 - u);
      for (let i = 0; i <= 200; i++) {
        const a = (i / 200) * coils * 2 * Math.PI;
        const r = 8 + (i / 200) * (BR - 14) * (0.55 + 0.45 * u);
        const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = P.blue; ctx.lineWidth = 1.4; ctx.stroke();
      c.text(t("mp.fu.barrel"), bx, by + BR + 16, "center", P.mid, 10);
      // Fuze konisi (yandan): üst dar, alt geniş
      const fx = 250, fTop = 70, fBot = 200, rMin = 14;
      const rAt = (v: number) => (withFusee ? fuseeRadius(v, rMin) : rMin * 1.4);
      ctx.beginPath();
      ctx.moveTo(fx - rAt(0), fTop); ctx.lineTo(fx + rAt(0), fTop);
      for (let i = 0; i <= 20; i++) { const v = i / 20; ctx.lineTo(fx + rAt(v), fTop + (fBot - fTop) * v); }
      for (let i = 20; i >= 0; i--) { const v = i / 20; ctx.lineTo(fx - rAt(v), fTop + (fBot - fTop) * v); }
      ctx.closePath(); ctx.fillStyle = P.face; ctx.fill(); ctx.strokeStyle = P.hi; ctx.lineWidth = 1.4; ctx.stroke();
      for (let i = 1; i < 12; i++) { const v = i / 12; const y = fTop + (fBot - fTop) * v; c.line(fx - rAt(v), y, fx + rAt(v), y, P.faint, 0.8); }
      // Zincir: namlu üstünden fuzedeki o anki yüksekliğe
      const cy = fTop + (fBot - fTop) * u;
      c.line(bx, by - BR, fx - rAt(u), cy, P.lit, 2);
      c.circle(fx - rAt(u), cy, 3, P.lit, P.lit);
      c.text(withFusee ? t("mp.fu.cone") : t("mp.fu.drum"), fx + 30, fTop - 10, "center", P.mid, 10);
      // Çıkış çarkı
      const ox = fx, oy = 236;
      c.circle(ox, oy + 6, 12, P.hi, P.face, 1.2);
      c.line(ox, oy + 6, ox + Math.cos(spin) * 12, oy + 6 + Math.sin(spin) * 12, P.red, 1.6);
      c.text(t("mp.fu.train"), ox + 18, oy + 6, "left", P.mid, 10);
      // Grafik: çıkış torku
      const gx0 = 350, gx1 = 585, gy0 = 40, gy1 = 220;
      const X = (v: number) => gx0 + (gx1 - gx0) * v;
      const Y = (v: number) => gy1 - (gy1 - gy0) * v / 1.2;
      c.line(gx0, gy1, gx1, gy1, P.faint, 1); c.line(gx0, gy0, gx0, gy1, P.faint, 1);
      c.text(t("mp.fu.out"), gx0, gy0 - 14, "left", P.mid, 10);
      c.text(t("mp.fu.unwound") + " →", gx1, gy1 + 14, "right", P.mid, 10);
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); for (let i = 0; i <= 50; i++) { const v = i / 50; i ? ctx.lineTo(X(v), Y(springTorque(v))) : ctx.moveTo(X(v), Y(springTorque(v))); }
      ctx.strokeStyle = P.mid; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      c.text(t("mp.fu.noFusee"), X(1), Y(0.5) + 14, "right", P.mid, 9);
      ctx.beginPath(); for (let i = 0; i <= 50; i++) { const v = (i / 50) * u; i ? ctx.lineTo(X(v), Y(fuseeOutput(v, withFusee))) : ctx.moveTo(X(v), Y(fuseeOutput(v, withFusee))); }
      ctx.strokeStyle = P.strong; ctx.lineWidth = 2; ctx.stroke();
      c.circle(X(u), Y(fuseeOutput(u, withFusee)), 3.5, P.strong, P.strong);
    },
  };
}
