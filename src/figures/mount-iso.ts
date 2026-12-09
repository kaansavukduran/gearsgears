// İzometrik düzenek figürü: kart, canlı okuma, zaman döngüsü, sürükleyerek zaman kaydırma.
import { figureSvg, plateHtml } from "../../kit/iso-kit";
import { t as tx } from "../i18n";
import type { Machine } from "../engine/model";
import { solve, counterValue } from "../engine/solve";
import { buildIsoMachine } from "./iso-machine";

const rpm = (w: number) => (w * 60) / (2 * Math.PI);
const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

export function readoutOf(m: Machine, t: number, s = solve(m)) {
  const parts: string[] = [];
  const drv = m.axles.find((a) => a.driver);
  if (drv) parts.push(`${tx("iso.in")} ${fmt(Math.abs(rpm(s.omega(drv.id, t))))} rpm`);
  const out = m.axles.find((a) => a.output);
  if (out && drv) {
    const wi = s.omega(drv.id, t), wo = s.omega(out.id, t);
    parts.push(`${tx("iso.out")} ${fmt(Math.abs(rpm(wo)))} rpm`);
    if (Math.abs(wo) > 1e-9 && Math.abs(wi) > 1e-9) { const r = Math.abs(wi / wo); parts.push(`${tx("iso.ratio")} ${r >= 1 ? `${fmt(r)}:1` : `1:${fmt(1 / r)}`}`); }
  }
  const cv = counterValue(m, s, t);
  if (cv.digits) parts.push(`${tx("iso.count")} ${String(cv.value).padStart(cv.digits, "0")}`);
  for (const e of m.elements) if (e.kind === "rack" || e.kind === "drum") { parts.push(`${tx("iso.travel")} ${fmt(s.linear(e.id, t))} mm`); break; }
  if (s.jams.length) parts.push(tx("iso.jam"));
  return parts.join(" · ");
}

export interface IsoOptions { fig: string; title: string; hint?: string; caption?: string; still?: number }

export function mountIsoMachine(host: HTMLElement, m: Machine, o: IsoOptions) {
  const fig = buildIsoMachine(m);
  const s = solve(m);
  let time = o.still ?? 0;
  host.innerHTML = plateHtml({
    fig: o.fig,
    title: o.title,
    hint: o.hint ?? tx("iso.hint"),
    readout: readoutOf(m, time, s),
    caption: o.caption,
    body: figureSvg({ width: fig.width, height: fig.height, label: o.title, body: `<g>${fig.base}</g><g data-moving>${fig.frame(s, time)}</g>` }),
  });
  const svg = host.querySelector("svg")!;
  const moving = svg.querySelector("[data-moving]")!;
  const out = host.querySelector("[data-readout]")!;
  const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !still;
  let last = performance.now();
  let raf = 0;
  let visible = true;
  let drag: { x: number; t: number } | null = null;
  let shownT = -1;
  // Bir <g> yuvası her parça için; yalnız metni değişen yuva yeniden yazılır.
  // Sabit parçalar (miller, kayışlar) böylece her karede yeniden ayrıştırılmaz.
  let slots: SVGGElement[] = [];
  let shown: string[] = [];
  const draw = () => {
    if (Math.abs(shownT - time) < 1e-6) return;
    shownT = time;
    const next = fig.parts(s, time);
    if (next.length !== slots.length) {
      moving.textContent = "";
      slots = next.map(() => moving.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g")));
      shown = next.map(() => "");
    }
    for (let i = 0; i < next.length; i++) {
      if (next[i] !== shown[i]) { slots[i]!.innerHTML = next[i]!; shown[i] = next[i]!; }
    }
    out.textContent = readoutOf(m, time, s);
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing && !drag) time += dt;
    draw();
    raf = visible && (playing || drag) ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  svg.style.touchAction = "pan-y";
  svg.style.cursor = "grab";
  svg.tabIndex = 0;
  svg.setAttribute("aria-label", `${o.title}. ${tx("iso.keys")}`);
  svg.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, t: time }; svg.setPointerCapture(e.pointerId); kick(); });
  svg.addEventListener("pointermove", (e) => { if (drag) { time = Math.max(0, drag.t + (e.clientX - drag.x) / 60); draw(); } });
  const end = () => { drag = null; };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);
  svg.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); playing = !playing; kick(); return; }
    const step = e.key === "ArrowRight" ? 0.25 : e.key === "ArrowLeft" ? -0.25 : 0;
    if (!step) return;
    e.preventDefault();
    time = Math.max(0, time + step);
    draw();
  });
  const io = new IntersectionObserver(([entry]) => { visible = entry!.isIntersecting; if (visible) kick(); });
  io.observe(svg);
  kick();
  return {
    toggle(on?: boolean) { playing = on ?? !playing; kick(); return playing; },
    destroy() { cancelAnimationFrame(raf); io.disconnect(); },
  };
}
