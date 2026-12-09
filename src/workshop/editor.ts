// Atölye editörü ve salt-okunur canlı figür.
import {
  type Machine, type Element, type ElementKind, type Axle, pitchRadius, outerRadius, WORM_R, GENEVA_C, emptyMachine, pendulumPeriod,
} from "../engine/model";
import { solve, counterValue, type Solution } from "../engine/solve";
import { check, type TaskCheck } from "../engine/check";
import { drawMachine, fitView, boundsOf, paletteOf, toWorld, hitElement, BOARD, type View, type DrawState } from "./render";
import { t, type Key } from "../i18n";
import { isUnlocked, PART_UNLOCK } from "./progress";

export type Tool = ElementKind | "select" | "belt" | "erase";

export const PART_TOOLS: ElementKind[] = ["arm", "pulley", "drum", "gear", "rack", "cam", "worm", "ratchet", "geneva-drive", "geneva-wheel", "counter", "escapement"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tx = (k: string) => esc(t(k as Key));
let uid = 0;
const newId = (p: string) => `${p}${Date.now().toString(36)}${(uid++).toString(36)}`;

export function encodeMachine(m: Machine) {
  const json = JSON.stringify(m);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeMachine(code: string): Machine | null {
  try {
    const b = code.replace(/-/g, "+").replace(/_/g, "/");
    const m = JSON.parse(decodeURIComponent(escape(atob(b)))) as Machine;
    if (!Array.isArray(m.axles) || !Array.isArray(m.elements)) return null;
    m.belts ??= [];
    return m;
  } catch {
    return null;
  }
}

function defaults(kind: ElementKind): Partial<Element> {
  switch (kind) {
    case "gear": return { teeth: 24 };
    case "pulley": return { radius: 24 };
    case "drum": return { radius: 15 };
    case "arm": return { length: 50 };
    case "cam": return { lift: 12 };
    case "ratchet": return { teeth: 12 };
    case "rack": return { length: 150 };
    case "escapement": return { teeth: 30, length: 994 };
    default: return {};
  }
}

/** Yeni parçanın kavrama konumuna oturması. */
export function snapPosition(m: Machine, el: Partial<Element> & { kind: ElementKind; layer: number }, x: number, y: number, ignoreAxle?: string): { x: number; y: number } {
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  let best: { x: number; y: number; d: number } | null = null;
  const consider = (px: number, py: number) => {
    const d = Math.hypot(px - x, py - y);
    if (d < 22 && (!best || d < best.d)) best = { x: px, y: py, d };
  };
  for (const o of m.elements) {
    if (o.axle === ignoreAxle || o.layer !== el.layer) continue;
    const O = ax.get(o.axle)!;
    const dir = Math.atan2(y - O.y, x - O.x);
    if (el.kind === "gear" && o.kind === "gear") {
      const d = pitchRadius(el.teeth!) + pitchRadius(o.teeth!);
      consider(O.x + d * Math.cos(dir), O.y + d * Math.sin(dir));
      // dik ve yatay hizalar
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) consider(O.x + d * Math.cos(a), O.y + d * Math.sin(a));
    }
    if (el.kind === "gear" && o.kind === "rack") consider(x, O.y + (y < O.y ? -1 : 1) * pitchRadius(el.teeth!));
    if (el.kind === "rack" && o.kind === "gear") consider(x, O.y + (y < O.y ? -1 : 1) * pitchRadius(o.teeth!));
    if (el.kind === "gear" && o.kind === "worm") consider(O.x, O.y + (y < O.y ? -1 : 1) * (pitchRadius(el.teeth!) + WORM_R));
    if (el.kind === "worm" && o.kind === "gear") consider(O.x, O.y + (y < O.y ? -1 : 1) * (pitchRadius(o.teeth!) + WORM_R));
    if ((el.kind === "geneva-wheel" && o.kind === "geneva-drive") || (el.kind === "geneva-drive" && o.kind === "geneva-wheel")) {
      consider(O.x + GENEVA_C * Math.cos(dir), O.y + GENEVA_C * Math.sin(dir));
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) consider(O.x + GENEVA_C * Math.cos(a), O.y + GENEVA_C * Math.sin(a));
    }
  }
  if (best) return { x: (best as { x: number }).x, y: (best as { y: number }).y };
  return { x: Math.round(x / 5) * 5, y: Math.round(y / 5) * 5 };
}

export interface MountOptions {
  machine?: Machine;
  readOnly?: boolean;
  task?: { check: TaskCheck; goal: string; hint: string; station: string } | null;
  onSolved?: () => void;
  storageKey?: string | null;
  height?: number;
}

export function mountWorkshop(host: HTMLElement, opts: MountOptions = {}) {
  let m: Machine = structuredClone(opts.machine ?? emptyMachine());
  const ro = !!opts.readOnly;
  if (!ro && opts.storageKey) {
    const saved = localStorage.getItem(opts.storageKey);
    const fromSave = saved ? decodeMachine(saved) : null;
    if (fromSave && !opts.machine) m = fromSave;
  }
  let sol: Solution = solve(m);
  let tool: Tool = "select";
  let selected: string | null = null;
  let selectedAxle: string | null = null;
  let pending: string | null = null;
  let ghost: DrawState["ghost"] = null;
  let time = 0;
  let playing = true;
  let speed = 1;
  let solvedOnce = false;
  let free = localStorage.getItem("gearsgears.free") !== "0";

  host.classList.add("ws");
  if (ro) host.classList.add("ws-ro");
  host.innerHTML = ro
    ? `<div class="ws-canvas"><canvas></canvas></div><div class="ws-bar ws-ro-bar"><button type="button" class="gg-btn" data-act="play"></button><span class="ws-readout" data-readout></span></div>`
    : `
    <div class="ws-tools" role="toolbar" aria-label="${tx("ws.tools")}"></div>
    <div class="ws-canvas"><canvas tabindex="0" aria-label="${tx("ws.board")}"></canvas></div>
    <div class="ws-bar">
      <button type="button" class="gg-btn" data-act="play"></button>
      <label class="ws-speed">${tx("ws.speed")} <select data-act="speed"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
      <button type="button" class="gg-btn" data-act="reset">${tx("ws.reset")}</button>
      <button type="button" class="gg-btn" data-act="clear">${tx("ws.clear")}</button>
      <button type="button" class="gg-btn" data-act="share">${tx("ws.share")}</button>
      <button type="button" class="gg-btn" data-act="gl" aria-pressed="false">${tx("ws.gl")}</button>
      <label class="ws-free"><input type="checkbox" data-act="free"${free ? " checked" : ""}> ${tx("ws.free")}</label>
    </div>
    <div class="ws-gl" hidden></div>
    <div class="ws-side">
      <div class="ws-task" data-task></div>
      <div class="ws-inspector" data-inspector></div>
      <div class="ws-readouts" data-readouts></div>
    </div>`;
  const canvas = host.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  let view: View = fitView(600, 400);

  const resize = () => {
    const box = canvas.parentElement!.getBoundingClientRect();
    const w = Math.max(280, box.width);
    const bb = ro ? boundsOf(m) : undefined;
    const h = opts.height ?? (ro ? Math.round(Math.min(w * 0.6, Math.max(220, (w * (bb!.y1 - bb!.y0)) / (bb!.x1 - bb!.x0)), 460)) : Math.round((w * BOARD.h) / BOARD.w));
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = fitView(w, h, bb, ro ? 3 : Infinity);
    draw();
  };

  const persist = () => {
    if (!ro && opts.storageKey) localStorage.setItem(opts.storageKey, encodeMachine(m));
  };
  // ---------- 3B önizleme (Three.js yalnız açılınca yüklenir) ----------
  let gl: { destroy(): void } | null = null;
  let glOpen = false;
  let glTimer = 0;
  let glToken = 0;
  const glHost = () => host.querySelector<HTMLElement>(".ws-gl");
  const mountGl = () => {
    const box = glHost();
    if (!box) return;
    const my = ++glToken;
    gl?.destroy();
    gl = null;
    if (!m.elements.length) { box.innerHTML = `<p class="gg-note">${tx("ws.glEmpty")}</p>`; return; }
    box.innerHTML = `<p class="gg-note">${tx("p3d.loading")}</p>`;
    const snap = structuredClone(m);
    import("../three/mount3d").then((mod) => {
      if (my !== glToken || !glOpen) return;
      if (!mod.webglOk()) { box.innerHTML = `<p class="gg-note">${tx("p3d.nogl")}</p>`; return; }
      gl = mod.mountMachine3D(box, snap, { fig: tx("iso.vgl"), title: tx("workshop.title") });
    }).catch((err) => { console.error(err); box.innerHTML = `<p class="gg-note">${tx("p3d.nogl")}</p>`; });
  };
  const setGl = (on: boolean) => {
    const box = glHost();
    const b = host.querySelector<HTMLButtonElement>('[data-act="gl"]');
    if (!box || !b) return;
    glOpen = on;
    box.hidden = !on;
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? tx("ws.glClose") : tx("ws.gl");
    clearTimeout(glTimer);
    if (on) { mountGl(); box.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    else { glToken++; gl?.destroy(); gl = null; box.innerHTML = ""; }
  };
  const changed = () => {
    if (glOpen) { clearTimeout(glTimer); glTimer = window.setTimeout(mountGl, 600); }
    sol = solve(m);
    persist();
    renderSide();
    draw();
  };

  let palette = paletteOf(host);
  const draw = () => {
    drawMachine(ctx, m, sol, time, view, palette, { selected, selectedAxle, pending, ghost });
  };

  // ---------- araç çubuğu ----------
  const renderTools = () => {
    const box = host.querySelector(".ws-tools");
    if (!box) return;
    const btn = (id: Tool, label: string, locked = false) =>
      `<button type="button" class="ws-tool" data-tool="${id}"${tool === id ? ' aria-pressed="true"' : ""}${locked ? " disabled" : ""} title="${locked ? esc(t("ws.locked")) : ""}">${esc(label)}${locked ? " 🔒" : ""}</button>`;
    box.innerHTML =
      btn("select", t("ws.tool.select")) +
      PART_TOOLS.map((k) => btn(k, t(`part.${k}` as Key), !free && !isUnlocked(k, opts.task?.station))).join("") +
      btn("belt", t("ws.tool.belt"), !free && !isUnlocked("pulley", opts.task?.station)) +
      btn("erase", t("ws.tool.erase"));
  };

  // ---------- yan panel ----------
  const fmt = (n: number, d = 2) => (Math.abs(n) < 1e-9 ? "0" : n.toFixed(d));
  const renderSide = () => {
    if (ro) return;
    const insp = host.querySelector<HTMLElement>("[data-inspector]")!;
    const el = m.elements.find((e) => e.id === selected);
    const axle = el ? m.axles.find((a) => a.id === el.axle) : m.axles.find((a) => a.id === selectedAxle);
    if (!el && !axle) {
      insp.innerHTML = `<p class="ws-help">${tx(`ws.help.${tool === "select" ? "select" : tool === "belt" ? "belt" : tool === "erase" ? "erase" : "place"}`)}</p>`;
    } else {
      const num = (field: keyof Element, label: Key, min: number, max: number, step: number) =>
        el && el[field] !== undefined
          ? `<label class="ws-field">${tx(label)} <span class="ws-num"><button type="button" class="gg-btn" data-dec="${field}" data-step="${step}" data-min="${min}" aria-label="−">−</button><input type="number" data-field="${field}" value="${el[field]}" min="${min}" max="${max}" step="${step}"><button type="button" class="gg-btn" data-inc="${field}" data-step="${step}" data-max="${max}" aria-label="+">+</button></span></label>`
          : "";
      const drv = axle?.driver;
      insp.innerHTML = `
        <h2 class="ws-h">${el ? tx(`part.${el.kind}`) : tx("ws.axle")}</h2>
        ${el && el.kind === "gear" ? num("teeth", "ws.teeth", 6, 120, 1) : ""}
        ${el && el.kind === "ratchet" ? num("teeth", "ws.teeth", 6, 40, 1) : ""}
        ${el && (el.kind === "pulley" || el.kind === "drum") ? num("radius", "ws.radius", 6, 80, 1) : ""}
        ${el && el.kind === "arm" ? num("length", "ws.length", 15, 150, 5) : ""}
        ${el && el.kind === "rack" ? num("length", "ws.length", 60, 400, 10) : ""}
        ${el && el.kind === "cam" ? num("lift", "ws.lift", 2, 30, 1) : ""}
        ${el && el.kind === "escapement" ? num("teeth", "ws.teeth", 10, 60, 1) + num("length", "ws.pendulum", 100, 2000, 10) : ""}
        ${el ? `<label class="ws-field">${tx("ws.layer")} <span class="ws-num"><button type="button" class="gg-btn" data-dec="layer" data-step="1" data-min="0">−</button><input type="number" data-field="layer" value="${el.layer}" min="0" max="2"><button type="button" class="gg-btn" data-inc="layer" data-step="1" data-max="2">+</button></span></label>` : ""}
        ${axle && el?.kind !== "rack" && el?.kind !== "escapement" ? `<label class="ws-field"><input type="checkbox" data-act="motor"${drv?.kind === "motor" ? " checked" : ""}> ${tx("ws.motor")}</label>` : ""}
        ${drv?.kind === "motor" ? `<label class="ws-field">${tx("ws.rpm")} <input type="range" min="1" max="120" value="${drv.rpm}" data-act="rpm"> <span>${drv.rpm}</span></label>` : ""}
        ${axle && el?.kind !== "rack" ? `<label class="ws-field"><input type="checkbox" data-act="output"${axle.output ? " checked" : ""}> ${tx("ws.output")}</label>` : ""}
        ${el?.kind === "ratchet" ? `<label class="ws-field"><input type="checkbox" data-act="reverse"${axle?.reverse ? " checked" : ""}> ${tx("ws.reverse")}</label>` : ""}
        ${el && (el.kind === "pulley" || el.kind === "drum") ? m.belts.filter((b) => b.a === el.id || b.b === el.id).map((b) => `<label class="ws-field"><input type="checkbox" data-belt-cross="${b.id}"${b.crossed ? " checked" : ""}> ${tx("ws.crossed")} <button type="button" class="gg-btn" data-belt-del="${b.id}">${tx("ws.delete")}</button></label>`).join("") : ""}
        ${el ? `<button type="button" class="gg-btn" data-act="del-el">${tx("ws.delete")}</button>` : ""}`;
    }
    // okuma değerleri
    const rd = host.querySelector<HTMLElement>("[data-readouts]")!;
    const rows: string[] = [];
    const tt = time;
    for (const a of m.axles) {
      const els = m.elements.filter((e) => e.axle === a.id);
      if (!els.length) continue;
      const w = sol.omega(a.id, tt);
      const rpm = (w * 60) / (2 * Math.PI);
      const turns = (sol.angle(a.id, tt) - sol.angle(a.id, 0)) / (2 * Math.PI);
      const name = els.map((e) => (e.kind === "gear" ? `${e.teeth}z` : t(`part.${e.kind}` as Key))).join(" + ");
      const tag = a.driver ? `<span class="ws-tag" data-k="drv">${tx("ws.driver")}</span>` : a.output ? `<span class="ws-tag" data-k="out">${tx("ws.out")}</span>` : "";
      rows.push(`<tr${sol.jammed(a.id) ? ' class="ws-jam"' : ""}><td>${esc(name)} ${tag}</td><td>${fmt(rpm, 1)}</td><td>${Math.abs(w) < 1e-6 ? "·" : w > 0 ? "↻" : "↺"}</td><td>${fmt(turns, 2)}</td></tr>`);
    }
    const lin = m.elements.filter((e) => e.kind === "rack" || e.kind === "drum").map((e) => `<li>${tx(`part.${e.kind}`)}: ${fmt(sol.linear(e.id, tt), 1)} mm</li>`);
    const cams = m.elements.filter((e) => e.kind === "cam").map((e) => {
      const th = sol.angle(e.axle, tt);
      const lift = ((e.lift ?? 10) / 2) * (1 - Math.sin(th));
      return `<li>${tx("part.cam")}: ${fmt(lift, 1)} mm</li>`;
    });
    const cv = counterValue(m, sol, tt);
    const pend = m.axles.filter((a) => a.driver?.kind === "escapement").map((a) => `<li>${tx("ws.period")}: ${fmt(pendulumPeriod((a.driver as { length: number }).length), 3)} s</li>`);
    const jams = sol.jams.map((j) => `<li class="ws-jam">${tx(`jam.${j.kind}`)}</li>`);
    rd.innerHTML = `
      <h2 class="ws-h">${tx("ws.readouts")}</h2>
      ${rows.length ? `<table><thead><tr><th>${tx("ws.axle")}</th><th>rpm</th><th>${tx("ws.dir")}</th><th>${tx("ws.turns")}</th></tr></thead><tbody>${rows.join("")}</tbody></table>` : `<p class="ws-help">${tx("ws.empty")}</p>`}
      <ul>${cv.digits ? `<li>${tx("part.counter")}: <b>${cv.value}</b></li>` : ""}${lin.join("")}${cams.join("")}${pend.join("")}</ul>
      ${jams.length ? `<ul>${jams.join("")}</ul>` : ""}
      <p class="ws-time">t = ${fmt(time, 1)} s</p>`;
    renderTask();
  };

  const renderTask = () => {
    const box = host.querySelector<HTMLElement>("[data-task]");
    if (!box || !opts.task) return;
    const r = check(opts.task.check, m, sol, time);
    if (r.ok && !solvedOnce && opts.task.check.kind !== "free") {
      solvedOnce = true;
      opts.onSolved?.();
    }
    const status = opts.task.check.kind === "free" ? tx("task.free") : r.ok || solvedOnce ? `✓ ${tx("task.ok")}` : r.reason ? tx(`task.${r.reason}`) : "";
    const meas = r.measured !== null && opts.task.check.kind !== "free" ? ` · ${tx("task.measured")}: ${fmt(r.measured, 3)}` : "";
    box.innerHTML = `<h2 class="ws-h">${tx("station.task")}</h2><p>${esc(opts.task.goal)}</p><details><summary>${tx("task.hint")}</summary><p>${esc(opts.task.hint)}</p></details><p class="ws-status${r.ok || solvedOnce ? " ok" : ""}">${status}${meas}</p>`;
  };

  // ---------- işaretçi ----------
  const world = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return toWorld(view, e.clientX - r.left, e.clientY - r.top);
  };
  let drag: { axle: string; dx: number; dy: number; moved: boolean } | null = null;

  const axleAt = (x: number, y: number) => {
    const el = hitElement(m, x, y);
    return el ? m.axles.find((a) => a.id === el.axle) ?? null : null;
  };

  const place = (kind: ElementKind, x: number, y: number) => {
    const hit = hitElement(m, x, y);
    const base = { kind, ...defaults(kind) } as Element;
    if (hit && kind !== "rack" && kind !== "worm" && hit.kind !== "rack" && hit.kind !== "worm") {
      // aynı mile yeni katman
      const used = new Set(m.elements.filter((e) => e.axle === hit.axle).map((e) => e.layer));
      const layer = [0, 1, 2].find((l) => !used.has(l));
      if (layer === undefined) return;
      m.elements.push({ ...base, id: newId("e"), axle: hit.axle, layer });
      selected = m.elements[m.elements.length - 1]!.id;
    } else {
      const p = snapPosition(m, { ...base, layer: 0 }, x, y);
      if (p.x < 0 || p.y < 0 || p.x > BOARD.w || p.y > BOARD.h) return;
      const axle: Axle = { id: newId("a"), x: p.x, y: p.y };
      if (kind === "escapement") axle.driver = { kind: "escapement", teeth: base.teeth ?? 30, length: base.length ?? 994 };
      if (!m.axles.some((a) => a.driver) && kind !== "rack" && kind !== "escapement" && kind !== "counter") axle.driver = { kind: "motor", rpm: 10 };
      m.axles.push(axle);
      m.elements.push({ ...base, id: newId("e"), axle: axle.id, layer: 0 });
      selected = m.elements[m.elements.length - 1]!.id;
    }
    changed();
  };

  const removeElement = (id: string) => {
    const el = m.elements.find((e) => e.id === id);
    if (!el) return;
    m.elements = m.elements.filter((e) => e.id !== id);
    m.belts = m.belts.filter((b) => b.a !== id && b.b !== id);
    if (!m.elements.some((e) => e.axle === el.axle)) m.axles = m.axles.filter((a) => a.id !== el.axle);
    if (selected === id) selected = null;
  };

  if (!ro) {
    canvas.addEventListener("pointerdown", (e) => {
      const [x, y] = world(e);
      canvas.focus();
      if (tool === "select") {
        const el = hitElement(m, x, y);
        selected = el?.id ?? null;
        selectedAxle = null;
        const A = el ? m.axles.find((a) => a.id === el.axle) : null;
        if (A) {
          drag = { axle: A.id, dx: A.x - x, dy: A.y - y, moved: false };
          canvas.setPointerCapture(e.pointerId);
        }
        renderSide();
        draw();
      } else if (tool === "erase") {
        const el = hitElement(m, x, y);
        if (el) removeElement(el.id);
        changed();
      } else if (tool === "belt") {
        const el = hitElement(m, x, y);
        if (!el || !(el.kind === "pulley" || el.kind === "drum")) {
          pending = null;
        } else if (!pending) {
          pending = el.id;
        } else if (pending !== el.id) {
          const a = m.elements.find((q) => q.id === pending)!;
          if (a.axle !== el.axle) {
            m.belts.push({ id: newId("b"), a: pending, b: el.id });
            if (el.layer !== a.layer) el.layer = a.layer;
          }
          pending = null;
          selected = el.id;
          changed();
        }
        draw();
      } else {
        place(tool, x, y);
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      const [x, y] = world(e);
      if (drag) {
        const A = m.axles.find((a) => a.id === drag!.axle)!;
        const els = m.elements.filter((q) => q.axle === A.id);
        const lead = els[0]!;
        const p = snapPosition(m, lead, x + drag.dx, y + drag.dy, A.id);
        A.x = Math.max(0, Math.min(BOARD.w, p.x));
        A.y = Math.max(0, Math.min(BOARD.h, p.y));
        drag.moved = true;
        sol = solve(m);
        draw();
        return;
      }
      if (PART_TOOLS.includes(tool as ElementKind)) {
        const k = tool as ElementKind;
        const p = snapPosition(m, { kind: k, layer: 0, ...defaults(k) }, x, y);
        ghost = { x: p.x, y: p.y, ok: true };
        draw();
      } else if (ghost) {
        ghost = null;
        draw();
      }
    });
    const up = () => {
      if (drag?.moved) changed();
      drag = null;
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", () => {
      if (ghost) {
        ghost = null;
        draw();
      }
    });
    canvas.addEventListener("keydown", (e) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        removeElement(selected);
        changed();
        e.preventDefault();
      }
      if (e.key === " ") {
        playing = !playing;
        updatePlay();
        e.preventDefault();
      }
    });

    host.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const tb = target.closest<HTMLButtonElement>("[data-tool]");
      if (tb) {
        tool = tb.dataset.tool as Tool;
        pending = null;
        renderTools();
        renderSide();
        return;
      }
      const el = m.elements.find((q) => q.id === selected);
      const inc = target.closest<HTMLElement>("[data-inc],[data-dec]");
      if (inc && el) {
        const field = (inc.dataset.inc ?? inc.dataset.dec) as keyof Element;
        const step = Number(inc.dataset.step) * (inc.dataset.inc ? 1 : -1);
        const cur = Number(el[field] ?? 0);
        const lim = inc.dataset.inc ? Number(inc.dataset.max) : Number(inc.dataset.min);
        const next = inc.dataset.inc ? Math.min(lim, cur + step) : Math.max(lim, cur + step);
        const before = structuredClone(m);
        (el as unknown as Record<string, number>)[field] = next;
        if (field === "teeth") keepMesh(el, before);
        syncEscapement(el);
        changed();
        return;
      }
      const act = target.closest<HTMLElement>("[data-act]")?.dataset.act;
      if (act === "del-el" && selected) {
        removeElement(selected);
        changed();
      } else if (act === "reset") {
        time = 0;
        solvedOnce = false;
        renderSide();
        draw();
      } else if (act === "clear") {
        if (confirm(t("ws.clear.confirm"))) {
          m = emptyMachine();
          selected = null;
          time = 0;
          changed();
        }
      } else if (act === "gl") {
        setGl(!glOpen);
      } else if (act === "share") {
        const url = new URL(location.href);
        url.hash = `#/workshop/m/${encodeMachine(m)}`;
        navigator.clipboard?.writeText(url.toString()).then(
          () => flash(t("ws.copied")),
          () => prompt(t("ws.share"), url.toString()),
        );
      }
      const cross = target.closest<HTMLInputElement>("[data-belt-cross]");
      if (cross) {
        const b = m.belts.find((q) => q.id === cross.dataset.beltCross);
        if (b) b.crossed = cross.checked;
        changed();
      }
      const bdel = target.closest<HTMLElement>("[data-belt-del]");
      if (bdel) {
        m.belts = m.belts.filter((q) => q.id !== bdel.dataset.beltDel);
        changed();
      }
    });
    host.addEventListener("change", (e) => {
      const target = e.target as HTMLInputElement;
      const el = m.elements.find((q) => q.id === selected);
      const axle = el ? m.axles.find((a) => a.id === el.axle) : null;
      if (target.dataset.field && el) {
        const v = Number(target.value);
        if (Number.isFinite(v)) {
          const min = Number(target.min);
          const max = Number(target.max);
          const before = structuredClone(m);
          (el as unknown as Record<string, number>)[target.dataset.field] = Math.max(min, Math.min(max, Math.round(v)));
          if (target.dataset.field === "teeth") keepMesh(el, before);
          syncEscapement(el);
          changed();
        }
        return;
      }
      const act = target.dataset.act;
      if (act === "motor" && axle) {
        for (const a of m.axles) if (a.driver?.kind === "motor") a.driver = undefined;
        if (target.checked) axle.driver = { kind: "motor", rpm: 10 };
        changed();
      } else if (act === "output" && axle) {
        for (const a of m.axles) a.output = false;
        axle.output = target.checked;
        changed();
      } else if (act === "reverse" && axle) {
        axle.reverse = target.checked;
        changed();
      } else if (act === "speed") {
        speed = Number((target as unknown as HTMLSelectElement).value);
      } else if (act === "free") {
        free = target.checked;
        localStorage.setItem("gearsgears.free", free ? "1" : "0");
        renderTools();
      }
    });
    host.addEventListener("input", (e) => {
      const target = e.target as HTMLInputElement;
      if (target.dataset.act !== "rpm") return;
      const el = m.elements.find((q) => q.id === selected);
      const axle = el ? m.axles.find((a) => a.id === el.axle) : null;
      if (axle?.driver?.kind === "motor") {
        axle.driver.rpm = Number(target.value);
        target.nextElementSibling!.textContent = target.value;
        sol = solve(m);
        persist();
      }
    });
  }

  /** Diş sayısı değişince kavramayı koru: mili ilk ortağına göre yeniden konumla. */
  const keepMesh = (el: Element, before: Machine) => {
    if (el.kind !== "gear") return;
    const prev = solve(before).links.find((l) => l.kind === "mesh" && (l.a.id === el.id || l.b.id === el.id));
    let other: Element | undefined;
    if (prev && prev.kind === "mesh") other = prev.a.id === el.id ? prev.b : prev.a;
    else {
      // kavrama yoktu: aynı katmandaki en yakın dişliye otur
      const A0 = m.axles.find((a) => a.id === el.axle)!;
      let best = Infinity;
      for (const o of m.elements) {
        if (o.kind !== "gear" || o.axle === el.axle || o.layer !== el.layer) continue;
        const O = m.axles.find((a) => a.id === o.axle)!;
        const gap = Math.abs(Math.hypot(O.x - A0.x, O.y - A0.y) - pitchRadius(el.teeth!) - pitchRadius(o.teeth!));
        if (gap < best && gap < 40) {
          best = gap;
          other = o;
        }
      }
    }
    if (!other) return;
    const O = m.axles.find((a) => a.id === other.axle)!;
    const A = m.axles.find((a) => a.id === el.axle)!;
    const dir = Math.atan2(A.y - O.y, A.x - O.x);
    const d = pitchRadius(el.teeth!) + pitchRadius(other.teeth!);
    A.x = O.x + d * Math.cos(dir);
    A.y = O.y + d * Math.sin(dir);
  };

  const syncEscapement = (el: Element) => {
    if (el.kind !== "escapement") return;
    const axle = m.axles.find((a) => a.id === el.axle);
    if (axle) axle.driver = { kind: "escapement", teeth: el.teeth ?? 30, length: el.length ?? 994 };
  };

  const flash = (msg: string) => {
    const n = document.createElement("div");
    n.className = "ws-flash";
    n.textContent = msg;
    host.appendChild(n);
    setTimeout(() => n.remove(), 1800);
  };

  const playBtn = host.querySelector<HTMLButtonElement>('[data-act="play"]')!;
  const updatePlay = () => {
    playBtn.textContent = playing ? t("ws.pause") : t("ws.play");
  };
  playBtn.addEventListener("click", () => {
    playing = !playing;
    updatePlay();
  });
  updatePlay();

  // ---------- döngü ----------
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) playing = false;
  updatePlay();
  let last = performance.now();
  let raf = 0;
  let visible = true;
  let sideTick = 0;
  const roOut = host.querySelector<HTMLElement>("[data-readout]");
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) {
      time += dt * speed;
      draw();
      sideTick += dt;
      if (sideTick > 0.25) {
        sideTick = 0;
        if (!ro) renderSide();
        if (roOut) roOut.textContent = readoutLine();
      }
    }
    raf = visible ? requestAnimationFrame(tick) : 0;
  };
  const readoutLine = () => {
    const d = sol.driverAxle;
    const out = m.axles.find((a) => a.output);
    const parts: string[] = [];
    if (d && out) {
      const T = 10;
      const r = (sol.angle(out.id, T) - sol.angle(out.id, 0)) / (sol.angle(d, T) - sol.angle(d, 0) || 1);
      parts.push(`${t("ws.ratio")} ${r.toFixed(3)}`);
    }
    const cv = counterValue(m, sol, time);
    if (cv.digits) parts.push(`${t("part.counter")} ${cv.value}`);
    for (const e of m.elements) if (e.kind === "rack" || e.kind === "drum") parts.push(`${t(`part.${e.kind}` as Key)} ${sol.linear(e.id, time).toFixed(0)} mm`);
    if (sol.jams.length) parts.push(t(`jam.${sol.jams[0]!.kind}` as Key));
    return parts.join(" · ");
  };
  const io = new IntersectionObserver(([en]) => {
    visible = en!.isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(canvas);
  const rs = new ResizeObserver(() => resize());
  rs.observe(canvas.parentElement!);
  const themeObs = new MutationObserver(() => {
    palette = paletteOf(host);
    draw();
  });
  themeObs.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });

  renderTools();
  renderSide();
  resize();
  if (roOut) roOut.textContent = readoutLine();

  return {
    destroy() {
      clearTimeout(glTimer);
      glToken++;
      gl?.destroy();
      cancelAnimationFrame(raf);
      io.disconnect();
      rs.disconnect();
      themeObs.disconnect();
    },
    machine: () => m,
  };
}

export { PART_UNLOCK, outerRadius };
