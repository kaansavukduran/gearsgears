import "../kit/iso.css";
import "./style.css";
import { t, pick, getLang, setLang, type Key } from "./i18n";
import { ERAS, STATIONS, stationById } from "./data/stations";
import { buildGearFigure, gearFigureSvg, drivenAngle, RATIO, Z1, Z2 } from "./figures/gear-pair";
import { plateHtml } from "../kit/iso-kit";
import SOURCES from "./data/sources.json";
import { MAKING, MAKING_SOURCES, PART_KINDS, STATION_MAKING } from "./data/making";

type Src = { title: string; org: string | null; year: number | string | null; url: string; type: string };
function sourceList(list: Src[]) {
  if (!list.length) return `<p class="gg-pending">${tx("sources.none")}</p>`;
  return `<ul class="gg-src">${list
    .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> · ${esc(s.org ?? "")}${s.year ? ` · ${esc(String(s.year))}` : ""} · <span class="gg-src-type">${esc(s.type)}</span></li>`)
    .join("")}</ul>`;
}
function makingItem(i: number) {
  const m = MAKING[i]!;
  const meta = MAKING_SOURCES[i]!;
  return `<li class="gg-make">
    <span class="gg-make-date">${esc(pick(m.date))}</span>
    <h3>${esc(pick(m.title))} ${statusBadge(meta.status)}</h3>
    <p>${esc(pick(m.method))}</p>
    <p class="gg-make-changed"><b>${tx("making.changed")}:</b> ${esc(pick(m.changed))}</p>
    <details><summary>${tx("station.sources")}</summary>${sourceList(meta.sources)}</details>
  </li>`;
}
function makingAtlas() {
  const groups = PART_KINDS.map((k) => {
    const items = MAKING.map((m, i) => [m, i] as const).filter(([m]) => m.part === k.id).map(([, i]) => makingItem(i)).join("");
    return `<section class="gg-era" id="part-${k.id}"><h2>${esc(pick(k.name))}</h2><ol class="gg-makes">${items}</ol></section>`;
  }).join("");
  const toc = PART_KINDS.map((k) => `<a href="#/making" data-jump="part-${k.id}">${esc(pick(k.name))}</a>`).join(" · ");
  return `<h1 class="gg-h">${tx("making.title")}</h1><p class="gg-lead">${tx("making.lead")}</p><p class="gg-toc">${toc}</p><p class="gg-note">${tx("sources.note")}</p>${groups}`;
}

const app = document.getElementById("app")!;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tx = (k: Key) => esc(t(k));

let stopFigure: (() => void) | null = null;

function shell(body: string, active: string) {
  const link = (href: string, key: Key, id: string) => `<a href="${href}"${active === id ? ' aria-current="page"' : ""}>${tx(key)}</a>`;
  return `
  <header class="gg-head">
    <a class="gg-brand" href="#/">${tx("app.title")}</a>
    <nav class="gg-nav">
      ${link("#/", "nav.timeline", "timeline")}
      ${link("#/making", "nav.making", "making")}
      ${link("#/workshop", "nav.workshop", "workshop")}
    </nav>
    <div class="gg-tools">
      <button type="button" class="gg-btn" data-action="theme" aria-label="${tx("nav.theme")}">◐</button>
      <button type="button" class="gg-btn" data-action="lang" aria-label="${tx("nav.lang.label")}">${tx("nav.lang")}</button>
    </div>
  </header>
  <main class="gg-main">${body}</main>`;
}

function statusBadge(status: string) {
  return `<span class="gg-badge" data-status="${status}">${tx(`status.${status}` as Key)}</span>`;
}

function timeline() {
  const eras = ERAS.map((era) => {
    const cards = STATIONS.filter((s) => s.era === era.id)
      .map(
        (s) => `<li><a class="gg-card" href="#/station/${s.id}">
          <span class="gg-num">${String(s.n).padStart(2, "0")}</span>
          <span class="gg-card-name">${esc(pick(s.name))}</span>
          <span class="gg-card-date">${esc(pick(s.date))}</span>
          <span class="gg-card-mech">${esc(pick(s.mechanism))}</span>
        </a></li>`,
      )
      .join("");
    return `<section class="gg-era">
      <h2><span class="gg-era-n">${tx("era")} ${era.id}</span> ${esc(pick(era.name))} <span class="gg-era-span">${esc(pick(era.span))}</span></h2>
      <ol class="gg-cards">${cards}</ol>
    </section>`;
  }).join("");
  return `
    <section class="gg-intro">
      <h1>${tx("app.title")}</h1>
      <p class="gg-lead">${tx("app.tagline")}</p>
      <div id="hero"></div>
    </section>
    <h1 class="gg-h">${tx("timeline.title")}</h1>
    <p class="gg-lead">${tx("timeline.lead")}</p>
    ${eras}`;
}

function station(id: string) {
  const s = stationById(id);
  if (!s) return `<p>${tx("notfound")}</p>`;
  const prev = STATIONS[s.n - 2];
  const next = STATIONS[s.n];
  const pending = `<p class="gg-pending">${tx("station.pending")}</p>`;
  const section = (key: Key, body = pending) => `<section class="gg-sec"><h2>${tx(key)}</h2>${body}</section>`;
  const era = ERAS.find((e) => e.id === s.era)!;
  return `
    <p class="gg-crumb"><a href="#/">${tx("nav.timeline")}</a> · ${tx("era")} ${era.id} · ${esc(pick(era.name))}</p>
    <h1 class="gg-h"><span class="gg-num">${String(s.n).padStart(2, "0")}</span> ${esc(pick(s.name))}</h1>
    <dl class="gg-facts">
      <div><dt>${tx("station.date")}</dt><dd>${esc(pick(s.date))}</dd></div>
      <div><dt>${tx("station.place")}</dt><dd>${esc(pick(s.place))}</dd></div>
      <div><dt>${tx("station.mechanism")}</dt><dd>${esc(pick(s.mechanism))}</dd></div>
      <div><dt>${tx("station.code")}</dt><dd><code>${esc(pick(s.code))}</code></dd></div>
      ${s.part ? `<div><dt>${tx("station.part")}</dt><dd>${esc(pick(s.part))}</dd></div>` : ""}
      <div><dt>${tx("station.sources")}</dt><dd>${statusBadge(s.status)}</dd></div>
    </dl>
    ${section("station.context")}
    ${section("station.figure")}
    ${section("station.how")}
    ${section("station.making", (STATION_MAKING[s.id]?.length ? `<ol class="gg-makes">${STATION_MAKING[s.id]!.map(makingItem).join("")}</ol>` : `<p class="gg-pending">${tx("making.empty")}</p>`) + `<p><a href="#/making">${tx("making.atlas")} →</a></p>`)}
    ${section("station.task")}
    ${section("station.sources", `<p class="gg-note">${tx("sources.note")}</p>` + sourceList(((SOURCES as Record<string, { sources: Src[] }>)[String(s.n)]?.sources) ?? []))}
    <nav class="gg-pager">
      ${prev ? `<a href="#/station/${prev.id}">← ${tx("station.prev")}: ${esc(pick(prev.name))}</a>` : "<span></span>"}
      ${next ? `<a href="#/station/${next.id}">${tx("station.next")}: ${esc(pick(next.name))} →</a>` : "<span></span>"}
    </nav>`;
}

function simplePage(title: Key, lead: Key) {
  return `<h1 class="gg-h">${tx(title)}</h1><p class="gg-lead">${tx(lead)}</p><p class="gg-pending">${tx("station.pending")}</p>`;
}

function mountHero() {
  const host = document.getElementById("hero");
  if (!host) return;
  const fig = buildGearFigure();
  const deg = (a: number) => Math.round(((a * 180) / Math.PI) % 360);
  const readout = (a: number) => `θ₁ ${deg(a)}° · θ₂ ${deg(drivenAngle(a) - Math.PI / Z2)}° · ${RATIO}:1`;
  host.innerHTML = plateHtml({
    fig: "Fig 0",
    title: t("hero.title"),
    hint: t("hero.hint"),
    readout: readout(0),
    keys: [{ mark: "raised", label: `${t("hero.key.driver")} · ${Z1}` }, { mark: "lit", label: `${t("hero.key.driven")} · ${Z2}` }],
    caption: t("hero.caption"),
    body: gearFigureSvg(fig, t("hero.caption"), 0),
  });
  const svg = host.querySelector("svg")!;
  const moving = svg.querySelector("[data-moving]")!;
  const out = host.querySelector("[data-readout]")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = 0;
  let target = 0;
  let last = performance.now();
  let raf = 0;
  let visible = true;
  let dragging: { x: number; a: number } | null = null;
  let idleAt = 0;
  const draw = () => {
    moving.innerHTML = fig.moving(angle);
    out.textContent = readout(angle);
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging && !still && now > idleAt) target += dt * 0.35;
    const next = target + (angle - target) * Math.exp(-dt * 10);
    if (Math.abs(next - angle) > 1e-4) {
      angle = next;
      draw();
    }
    raf = visible ? requestAnimationFrame(tick) : 0;
  };
  svg.style.touchAction = "pan-y";
  svg.style.cursor = "grab";
  svg.addEventListener("pointerdown", (e) => {
    dragging = { x: e.clientX, a: target };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    target = dragging.a + (e.clientX - dragging.x) / 80;
    if (still) {
      angle = target;
      draw();
    }
  });
  const end = () => {
    dragging = null;
    idleAt = performance.now() + 2500;
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);
  svg.tabIndex = 0;
  svg.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0;
    if (!step) return;
    e.preventDefault();
    target += step;
    idleAt = performance.now() + 2500;
    if (still) {
      angle = target;
      draw();
    }
  });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(svg);
  stopFigure = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
  };
}

function render() {
  stopFigure?.();
  stopFigure = null;
  document.documentElement.lang = getLang();
  const hash = location.hash.replace(/^#/, "") || "/";
  const [, page, arg] = hash.split("/");
  let body: string;
  let active = "timeline";
  if (!page) body = timeline();
  else if (page === "station" && arg) body = station(arg);
  else if (page === "making") (body = makingAtlas()), (active = "making");
  else if (page === "workshop") (body = simplePage("workshop.title", "workshop.lead")), (active = "workshop");
  else body = `<p>${tx("notfound")}</p>`;
  app.innerHTML = shell(body, active);
  document.title = page === "station" && arg && stationById(arg) ? `${pick(stationById(arg)!.name)} · GearsGears` : "GearsGears";
  if (!page) mountHero();
}

app.addEventListener("click", (e) => {
  const jump = (e.target as HTMLElement).closest<HTMLElement>("[data-jump]");
  if (jump) {
    e.preventDefault();
    document.getElementById(jump.dataset.jump!)?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
  if (!btn) return;
  if (btn.dataset.action === "lang") {
    setLang(getLang() === "tr" ? "en" : "tr");
    const url = new URL(location.href);
    url.searchParams.delete("lang");
    history.replaceState(null, "", url);
    render();
  } else if (btn.dataset.action === "theme") {
    const body = document.body;
    const next = body.dataset.theme === "light" ? "dark" : "light";
    body.dataset.theme = next;
    localStorage.setItem("gearsgears.theme", next);
  }
});

const savedTheme = localStorage.getItem("gearsgears.theme");
if (savedTheme === "light" || savedTheme === "dark") document.body.dataset.theme = savedTheme;
addEventListener("hashchange", () => {
  render();
  scrollTo(0, 0);
});
render();
