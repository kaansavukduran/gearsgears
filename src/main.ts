import "../kit/iso.css";
import "./style.css";
import { t, pick, getLang, setLang, type Key } from "./i18n";
import { ERAS, STATIONS, stationById } from "./data/stations";
import { buildGearFigure, gearFigureSvg, drivenAngle, RATIO, Z1, Z2 } from "./figures/gear-pair";
import { plateHtml } from "../kit/iso-kit";
import SOURCES from "./data/sources.json";
import { MAKING, MAKING_SOURCES, PART_KINDS, STATION_MAKING, MAKING_WIDGET } from "./data/making";
import { mountMaking } from "./widgets/making";
import { CONTENT } from "./content";
import { presetFor } from "./engine/presets";
import { mountWorkshop, decodeMachine } from "./workshop/editor";
import { mountSimple } from "./widgets/simple";
import { mountMasterpiece, MASTERPIECE } from "./widgets/masterpiece";
import { whenNearAndIdle } from "./three/defer";
import { mountIsoMachine } from "./figures/mount-iso";
import { stillOf } from "./figures/still";
import { isDone, markDone, doneSet, setDone, encodeProgress, decodeProgress } from "./workshop/progress";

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
    ${MAKING_WIDGET[i] ? `<details class="gg-try"><summary>${tx("making.try")}</summary><div class="gg-mk" data-mk="${MAKING_WIDGET[i]}"></div></details>` : ""}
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

// Düğme etiketi bir sonraki durumu söyler: "Açık temaya geç" / "Koyu temaya geç".
const themeLabel = () => tx(document.body.dataset.theme === "light" ? "nav.toDark" : "nav.toLight");

function shell(body: string, active: string) {
  const link = (href: string, key: Key, id: string) => `<a href="${href}"${active === id ? ' aria-current="page"' : ""}>${tx(key)}</a>`;
  return `
  <a class="gg-skip" href="#" data-skip>${tx("nav.skip")}</a>
  <header class="gg-head">
    <a class="gg-brand" href="#/">${tx("app.title")}</a>
    <nav class="gg-nav">
      ${link("#/", "nav.timeline", "timeline")}
      ${link("#/making", "nav.making", "making")}
      ${link("#/workshop", "nav.workshop", "workshop")}
    </nav>
    <div class="gg-tools">
      <button type="button" class="gg-btn" data-action="theme" aria-label="${themeLabel()}" title="${themeLabel()}">◐</button>
      <button type="button" class="gg-btn" data-action="lang" aria-label="${tx("nav.lang.label")}">${tx("nav.lang")}</button>
    </div>
  </header>
  <main class="gg-main" id="gg-main" tabindex="-1">${body}</main>
  <footer class="gg-foot"><a href="https://github.com/kaansavukduran/gearsgears/blob/main/CHANGELOG.md">v${__APP_VERSION__}</a></footer>`;
}

function statusBadge(status: string) {
  return `<span class="gg-badge" data-status="${status}">${tx(`status.${status}` as Key)}</span>`;
}

function timeline() {
  const done = doneSet(); // localStorage bir kez okunur
  const eras = ERAS.map((era) => {
    const list = STATIONS.filter((s) => s.era === era.id);
    const k = list.filter((s) => done.has(s.id)).length;
    const cards = list
      .map(
        (s) => `<li data-q="${esc(`${pick(s.name)} ${pick(s.mechanism)} ${pick(s.date)} ${String(s.n).padStart(2, "0")}`.toLocaleLowerCase(getLang()))}"><a class="gg-card" href="#/station/${s.id}">
          <span class="gg-num">${String(s.n).padStart(2, "0")}</span>
          <span class="gg-card-name">${esc(pick(s.name))}${done.has(s.id) ? ` <span class="gg-done" title="${tx("station.done")}">✓</span>` : ""}</span>
          <span class="gg-card-date">${esc(pick(s.date))}</span>
          <span class="gg-card-mech">${esc(pick(s.mechanism))}</span>
        </a></li>`,
      )
      .join("");
    return `<section class="gg-era">
      <h2><span class="gg-era-n">${tx("era")} ${era.id}</span> ${esc(pick(era.name))} <span class="gg-era-k" aria-label="${tx("prog.eraLabel")}">${k}/${list.length}</span> <span class="gg-era-span">${esc(pick(era.span))}</span></h2>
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
    ${progressBlock(done)}
    <div class="gg-find"><label for="gg-q">${tx("find.label")}</label> <input id="gg-q" class="gg-q" type="search" autocomplete="off" placeholder="${tx("find.ph")}" aria-keyshortcuts="/"> <span class="gg-note" data-found aria-live="polite"></span></div>
    ${eras}
    <p class="gg-note" data-none hidden>${tx("find.none")}</p>`;
}

function progressBlock(done: Set<string>) {
  const n = STATIONS.filter((s) => done.has(s.id)).length;
  const next = STATIONS.find((s) => !done.has(s.id));
  const go = next
    ? `<a class="gg-btn gg-link" href="#/station/${next.id}">${n ? tx("prog.continue") : tx("prog.start")}: ${esc(pick(next.name))} →</a>`
    : `<span>${tx("prog.all")}</span>`;
  return `<div class="gg-prog"><progress max="${STATIONS.length}" value="${n}" aria-label="${tx("prog.label")}"></progress> <span class="gg-prog-n">${n}/${STATIONS.length} ${tx("prog.done")}</span> ${go}</div>
    <details class="gg-backup"><summary>${tx("bk.title")}</summary>
      <p class="gg-note">${tx("bk.lead")}</p>
      <p><span>${tx("bk.code")}:</span> <code data-bcode>${encodeProgress(done)}</code> <button type="button" class="gg-btn" data-action="bk-copy">${tx("bk.copy")}</button></p>
      <p><label for="gg-bk">${tx("bk.paste")}</label> <input id="gg-bk" class="gg-q" autocomplete="off" spellcheck="false" placeholder="GG1-…"> <button type="button" class="gg-btn" data-action="bk-load">${tx("bk.load")}</button></p>
      <p><button type="button" class="gg-btn" data-action="bk-reset">${tx("bk.reset")}</button></p>
      <p class="gg-note" data-bmsg role="status"></p>
    </details>`;
}

// İlerleme yedeği: kopyala, yükle, sıfırla. Yükleme ve sıfırlama sayfayı yeniden çizer, sonra iletiyi gösterir.
function backup(action: string) {
  const say = (k: Key) => { const m = app.querySelector<HTMLElement>("[data-bmsg]"); if (m) m.textContent = t(k); };
  const reopen = (k: Key) => { render(); app.querySelector<HTMLDetailsElement>(".gg-backup")!.open = true; say(k); };
  if (action === "bk-copy") {
    const code = app.querySelector("[data-bcode]")!.textContent!;
    navigator.clipboard?.writeText(code).then(() => say("bk.copied"), () => say("bk.copyFail")) ?? say("bk.copyFail");
  } else if (action === "bk-load") {
    const got = decodeProgress(app.querySelector<HTMLInputElement>("#gg-bk")!.value, STATIONS.map((s) => s.id));
    if (!got) return say("bk.bad");
    setDone(got);
    reopen("bk.loaded");
  } else if (action === "bk-reset") {
    if (!confirm(t("bk.confirm"))) return;
    setDone(new Set());
    reopen("bk.cleared");
  }
}

// İstasyon arama: ad, mekanizma, tarih veya numara (yazarken süzer).
function filterTimeline(q: string) {
  const needle = q.trim().toLocaleLowerCase(getLang());
  let shown = 0;
  for (const sec of app.querySelectorAll<HTMLElement>(".gg-era")) {
    let any = false;
    for (const li of sec.querySelectorAll<HTMLElement>("li[data-q]")) {
      const hit = !needle || li.dataset.q!.includes(needle);
      li.hidden = !hit;
      if (hit) { any = true; shown++; }
    }
    sec.hidden = !any;
  }
  app.querySelector<HTMLElement>("[data-found]")!.textContent = needle ? tx("find.count").replace("{n}", String(shown)) : "";
  app.querySelector<HTMLElement>("[data-none]")!.hidden = shown > 0;
}

function station(id: string) {
  const s = stationById(id);
  if (!s) return `<p>${tx("notfound")}</p>`;
  const prev = STATIONS[s.n - 2];
  const next = STATIONS[s.n];
  const c = CONTENT[s.id];
  const pending = `<p class="gg-pending">${tx("station.pending")}</p>`;
  const section = (key: Key, body = pending) => `<section class="gg-sec"><h2>${tx(key)}</h2>${body}</section>`;
  const era = ERAS.find((e) => e.id === s.era)!;
  const fig = presetFor(s.id);
  const figBody = fig
    ? `${fig.kind === "machine" ? `<div class="gg-view" role="group" aria-label="${tx("iso.view")}"><button type="button" class="gg-btn" data-view="gl" aria-pressed="true">${tx("iso.vgl")}</button><button type="button" class="gg-btn" data-view="3d" aria-pressed="false">${tx("iso.v3d")}</button><button type="button" class="gg-btn" data-view="2d" aria-pressed="false">${tx("iso.v2d")}</button></div>` : ""}<div class="gg-fig" id="station-fig"></div>${fig.kind === "machine" ? `<p><a class="gg-btn gg-link" href="#/workshop/preset/${s.id}">${tx("station.openWorkshop")} →</a></p>` : ""}${fig.kind === "machine" && fig.machine.elements.some((e) => e.kind === "counter") ? `<p class="gg-note">${tx("ws.carryNote")}</p>` : ""}`
    : `<p class="gg-pending">${tx("station.noFigure")}</p>`;
  const mp = MASTERPIECE[s.id]
    ? `<h3 class="gg-h3">${tx("mp.title")}</h3><div class="gg-mp" id="station-mp"></div><p class="gg-note">${tx("mp.note")}</p>`
    : "";
  const task = c?.task;
  const taskBody = task
    ? `<p>${esc(pick(task.goal))}</p><details><summary>${tx("task.hint")}</summary><p>${esc(pick(task.hint))}</p></details>` +
      (isDone(s.id) ? `<p class="ws-status ok">✓ ${tx("station.done")}</p>` : "") +
      (task.check.kind === "lift" ? `<p class="gg-note">${tx("task.widget")}</p>` : `<p><a class="gg-btn gg-link" href="#/workshop/task/${s.id}">${tx("station.doTask")} →</a></p>`)
    : pending;
  return `
    <p class="gg-crumb"><a href="#/">${tx("nav.timeline")}</a> · ${tx("era")} ${era.id} · ${esc(pick(era.name))}</p>
    <h1 class="gg-h"><span class="gg-num">${String(s.n).padStart(2, "0")}</span> ${esc(pick(s.name))}${isDone(s.id) ? ` <span class="gg-done" title="${tx("station.done")}">✓</span>` : ""}</h1>
    <dl class="gg-facts">
      <div><dt>${tx("station.date")}</dt><dd>${esc(pick(s.date))}</dd></div>
      <div><dt>${tx("station.place")}</dt><dd>${esc(pick(s.place))}</dd></div>
      <div><dt>${tx("station.mechanism")}</dt><dd>${esc(pick(s.mechanism))}</dd></div>
      ${s.part ? `<div><dt>${tx("station.part")}</dt><dd>${esc(pick(s.part))}</dd></div>` : ""}
      <div><dt>${tx("station.sources")}</dt><dd>${statusBadge(s.status)}</dd></div>
    </dl>
    ${section("station.context", c ? `<p class="gg-prose">${esc(pick(c.context))}</p>` : pending)}
    ${section("station.figure", figBody + mp)}
    ${section("station.how", c ? `<ol class="gg-steps">${c.how.map((h) => `<li>${esc(pick(h))}</li>`).join("")}</ol>` : pending)}
    ${section("station.code", c ? `<p class="gg-prose">${codeHtml(pick(c.code))}</p>` : `<p><code>${esc(pick(s.code))}</code></p>`)}
    ${section("station.making", (STATION_MAKING[s.id]?.length ? `<ol class="gg-makes">${STATION_MAKING[s.id]!.map(makingItem).join("")}</ol>` : `<p class="gg-pending">${tx("making.empty")}</p>`) + `<p><a href="#/making">${tx("making.atlas")} →</a></p>`)}
    ${section("station.task", taskBody)}
    <p class="gg-printlink"><a class="gg-btn gg-link" href="#/print/${s.id}">${tx("print.sheet")} →</a></p>
    ${section("station.sources", `<p class="gg-note">${tx("sources.note")}</p>` + sourceList(((SOURCES as Record<string, { sources: Src[] }>)[String(s.n)]?.sources) ?? []))}
    <nav class="gg-pager">
      ${prev ? `<a href="#/station/${prev.id}">← ${tx("station.prev")}: ${esc(pick(prev.name))}</a>` : "<span></span>"}
      ${next ? `<a href="#/station/${next.id}">${tx("station.next")}: ${esc(pick(next.name))} →</a>` : "<span></span>"}
    </nav>`;
}

/** `kod` parçalarını <code> yapar, kalan metni kaçışlar. */
function codeHtml(text: string) {
  return text.split(/(`[^`]*`)/).map((part) => (part.startsWith("`") && part.endsWith("`") ? `<code>${esc(part.slice(1, -1))}</code>` : esc(part))).join("");
}

let mounted: { destroy(): void }[] = [];

function mountStationFigure(id: string) {
  const mpHost = document.getElementById("station-mp");
  if (mpHost && MASTERPIECE[id]) mounted.push(mountMasterpiece(mpHost, MASTERPIECE[id]!, undefined, pick(stationById(id)!.name)));
  const host = document.getElementById("station-fig");
  const fig = presetFor(id);
  if (!host || !fig) return;
  const task = CONTENT[id]?.task;
  if (fig.kind === "simple") {
    const target = task?.check.kind === "lift" ? task.check.advantage : undefined;
    mounted.push(mountSimple(host, { kind: fig.simple, target, onSolved: () => markDone(id) }));
  } else {
    const s = stationById(id)!;
    let current: { destroy(): void } | null = null;
    let token = 0;
    const show = (view: "gl" | "3d" | "2d") => {
      const my = ++token;
      current?.destroy();
      current = null;
      host.innerHTML = "";
      for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view));
      const opts = { fig: `Fig ${s.n}`, title: pick(s.name), caption: pick(s.mechanism) };
      if (view === "gl") {
        host.innerHTML = `<p class="gg-note p3d-wait">${tx("p3d.loading")}</p>`;
        // Three.js yalnız 3B görünüm açılınca yüklenir: ilk sayfa hafif kalır.
        const cancel = whenNearAndIdle(host, () => import("./three/mount3d").then((mod) => {
          if (my !== token) return;
          if (!mod.webglOk()) { show("3d"); host.insertAdjacentHTML("afterbegin", `<p class="gg-note">${tx("p3d.nogl")}</p>`); return; }
          current = mod.mountMachine3D(host, fig.machine, opts);
        }).catch((err) => { console.error(err); if (my === token) show("3d"); }));
        current = { destroy: cancel };
        return;
      }
      current = view === "3d" ? mountIsoMachine(host, fig.machine, opts) : mountWorkshop(host, { machine: fig.machine, readOnly: true });
    };
    for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.addEventListener("click", () => show(b.dataset.view as "gl" | "3d" | "2d"));
    show("gl");
    mounted.push({ destroy: () => current?.destroy() });
  }
}

function workshopPage(arg?: string, sub?: string) {
  let title = tx("workshop.title");
  if (arg === "task" && sub && stationById(sub)) title += ` · ${esc(pick(stationById(sub)!.name))}`;
  if (arg === "preset" && sub && stationById(sub)) title += ` · ${esc(pick(stationById(sub)!.name))}`;
  const back = sub && stationById(sub) ? `<p class="gg-crumb"><a href="#/station/${sub}">← ${esc(pick(stationById(sub)!.name))}</a></p>` : "";
  return `${back}<h1 class="gg-h">${title}</h1><p class="gg-lead">${tx("workshop.lead")}</p><div id="workshop"></div>`;
}

function mountWorkshopPage(arg?: string, sub?: string) {
  const host = document.getElementById("workshop");
  if (!host) return;
  if (arg === "m" && sub) {
    const m = decodeMachine(sub);
    mounted.push(mountWorkshop(host, { machine: m ?? undefined, storageKey: "gearsgears.ws" }));
    return;
  }
  if (arg === "preset" && sub) {
    const f = presetFor(sub);
    mounted.push(mountWorkshop(host, { machine: f?.kind === "machine" ? f.machine : undefined, storageKey: null }));
    return;
  }
  if (arg === "task" && sub && CONTENT[sub]?.task) {
    const task = CONTENT[sub]!.task!;
    mounted.push(
      mountWorkshop(host, {
        storageKey: `gearsgears.task.${sub}`,
        task: { check: task.check, goal: pick(task.goal), hint: pick(task.hint), station: sub },
        onSolved: () => markDone(sub),
      }),
    );
    return;
  }
  mounted.push(mountWorkshop(host, { storageKey: "gearsgears.ws" }));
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

/* ---------- A4 basılı sayfalar ---------- */

function sheet(id: string) {
  const s = stationById(id);
  if (!s) return "";
  const c = CONTENT[s.id];
  const era = ERAS.find((e) => e.id === s.era)!;
  const fig = stillOf(s.id, pick(s.name));
  const meta = (SOURCES as Record<string, { status: string; sources: Src[] }>)[String(s.n)];
  const makes = (STATION_MAKING[s.id] ?? []).map((i) => {
    const m = MAKING[i]!;
    return `<li><b>${esc(pick(m.title))}</b> <span class="sh-date">${esc(pick(m.date))}</span><br>${esc(pick(m.method))} <i>${tx("making.changed")}:</i> ${esc(pick(m.changed))}</li>`;
  }).join("");
  const src = (meta?.sources ?? []).slice(0, 4).map((x) => `<li>${esc(x.title)} · ${esc(x.org ?? "")}${x.year ? ` · ${esc(String(x.year))}` : ""} <span class="sh-url">${esc(x.url.replace(/^https?:\/\//, ""))}</span></li>`).join("");
  return `<article class="sheet iso" data-theme="light">
    <header class="sh-head"><span>GearsGears · ${tx("era")} ${era.id} · ${esc(pick(era.name))}</span><span>${String(s.n).padStart(2, "0")} / ${STATIONS.length}</span></header>
    <h1 class="sh-title"><span class="sh-num">${String(s.n).padStart(2, "0")}</span>${esc(pick(s.name))}</h1>
    <dl class="sh-facts">
      <div><dt>${tx("station.date")}</dt><dd>${esc(pick(s.date))}</dd></div>
      <div><dt>${tx("station.place")}</dt><dd>${esc(pick(s.place))}</dd></div>
      <div><dt>${tx("station.mechanism")}</dt><dd>${esc(pick(s.mechanism))}</dd></div>
      <div><dt>${tx("print.code")}</dt><dd>${esc(pick(s.code))}</dd></div>
    </dl>
    ${fig ? `<figure class="sh-fig">${fig.svg}<figcaption>${fig.readout ? `<span>${esc(fig.readout)}</span>` : ""}<span>${tx("print.parts")}: ${fig.parts.map(esc).join(" · ")}</span></figcaption></figure>` : ""}
    <div class="sh-cols">
      <section><h2>${tx("station.context")}</h2><p>${c ? esc(pick(c.context)) : ""}</p>
        <h2>${tx("station.how")}</h2><ol>${c ? c.how.map((h) => `<li>${esc(pick(h))}</li>`).join("") : ""}</ol></section>
      <section><h2>${tx("station.code")}</h2><p>${c ? codeHtml(pick(c.code)) : esc(pick(s.code))}</p>
        ${c?.task ? `<h2>${tx("station.task")}</h2><p>${esc(pick(c.task.goal))}</p>` : ""}
        ${makes ? `<h2>${tx("station.making")}</h2><ul class="sh-makes">${makes}</ul>` : ""}</section>
    </div>
    <footer class="sh-foot"><h2>${tx("station.sources")} · ${esc(t(`status.${meta?.status ?? s.status}` as Key))}</h2><ul>${src}</ul><p>${tx("print.note")}</p></footer>
  </article>`;
}

function printPage(arg?: string) {
  const ids = arg === "all" || !arg ? STATIONS.map((s) => s.id) : stationById(arg) ? [arg] : [];
  const back = arg && arg !== "all" ? `<a href="#/station/${arg}">← ${esc(pick(stationById(arg)!.name))}</a> · ` : "";
  return `<div class="sh-bar">${back}<button type="button" class="gg-btn" data-action="print">${tx("print.go")}</button> <a class="gg-btn gg-link" href="#/print/all">${tx("print.all")}</a> <a class="gg-btn gg-link" href="${import.meta.env.BASE_URL}pdf/gearsgears-a4-${getLang()}.pdf" download>${tx("print.pdf")}</a> <span class="gg-note">${tx("print.tip")}</span></div>${ids.map(sheet).join("")}`;
}

function render() {
  stopFigure?.();
  stopFigure = null;
  for (const m of mounted) m.destroy();
  mounted = [];
  document.documentElement.lang = getLang();
  const hash = location.hash.replace(/^#/, "") || "/";
  const [, page, arg, sub] = hash.split("/");
  let body: string;
  let active = "timeline";
  if (!page) body = timeline();
  else if (page === "station" && arg) body = station(arg);
  else if (page === "making") (body = makingAtlas()), (active = "making");
  else if (page === "workshop") (body = workshopPage(arg, sub)), (active = "workshop");
  else if (page === "print") (body = printPage(arg)), (active = "print");
  else body = `<p>${tx("notfound")}</p>`;
  app.innerHTML = shell(body, active);
  document.title = page === "print" ? `GearsGears · A4` : page === "station" && arg && stationById(arg) ? `${pick(stationById(arg)!.name)} · GearsGears` : "GearsGears";
  if (!page) {
    mountHero();
    app.querySelector<HTMLInputElement>("#gg-q")!.addEventListener("input", (e) => filterTimeline((e.target as HTMLInputElement).value));
  }
  if (page === "station" && arg) mountStationFigure(arg);
  if (page === "workshop") mountWorkshopPage(arg, sub);
  if (page === "print") {
    // A4 = 297 mm = 1122.5 CSS px. Taşan sayfa sıkılaştırılır.
    for (const el of app.querySelectorAll<HTMLElement>(".sheet")) {
      for (const cls of ["sh-tight", "sh-tighter"]) if (el.getBoundingClientRect().height > 1123) el.classList.add(cls);
    }
  }
  // yapım figürleri: açılınca kur
  for (const d of app.querySelectorAll<HTMLDetailsElement>("details.gg-try")) {
    d.addEventListener("toggle", () => {
      const host = d.querySelector<HTMLElement>("[data-mk]");
      if (d.open && host && !host.dataset.ready) {
        host.dataset.ready = "1";
        mounted.push(mountMaking(host, host.dataset.mk as "dividing"));
      }
    });
  }
}

app.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest("[data-skip]")) {
    e.preventDefault();
    app.querySelector<HTMLElement>("#gg-main")?.focus();
    return;
  }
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
    showNotice();
  } else if (btn.dataset.action?.startsWith("bk-")) {
    backup(btn.dataset.action);
  } else if (btn.dataset.action === "print") {
    window.print();
  } else if (btn.dataset.action === "theme") {
    const next = document.body.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    localStorage.setItem("gearsgears.theme", next);
  }
});

// Tema: kayıtlı seçim yoksa cihazın açık/koyu ayarı izlenir.
function applyTheme(th: "light" | "dark") {
  document.body.dataset.theme = th;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", th === "light" ? "#f2f2ef" : "#0b0b0b");
  const b = app.querySelector<HTMLElement>('[data-action="theme"]');
  if (b) { const l = themeLabel(); b.setAttribute("aria-label", l); b.title = l; }
}
const savedTheme = localStorage.getItem("gearsgears.theme");
const sysLight = matchMedia("(prefers-color-scheme: light)");
applyTheme(savedTheme === "light" || savedTheme === "dark" ? savedTheme : sysLight.matches ? "light" : "dark");
sysLight.addEventListener("change", (e) => { if (!localStorage.getItem("gearsgears.theme")) applyTheme(e.matches ? "light" : "dark"); });
addEventListener("hashchange", () => {
  render();
  scrollTo(0, 0);
  // Sayfa geçişi: odak yeni içeriğe gider (ekran okuyucu yeni sayfayı okur).
  app.querySelector<HTMLElement>("#gg-main")?.focus({ preventScroll: true });
});
// "/" kısayolu: zaman çizgisinde arama kutusuna git.
addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target as HTMLElement).tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement).isContentEditable) return;
  const q = app.querySelector<HTMLInputElement>("#gg-q");
  if (!q) return;
  e.preventDefault();
  q.focus();
});
render();

// Çevrimdışı kullanım: yalnız yayın derlemesinde.
// Durum bildirimi: çevrimdışı ve yeni sürüm. Sayfa yeniden çizilse de kalır (app dışında).
const notice = document.createElement("div");
notice.className = "gg-notice";
notice.setAttribute("role", "status");
notice.hidden = true;
document.body.append(notice);
let updateReady = false;
function showNotice() {
  if (updateReady) {
    notice.innerHTML = `<span>${tx("sw.update")}</span> <button type="button" class="gg-btn" data-reload>${tx("sw.reload")}</button>`;
    notice.hidden = false;
  } else if (!navigator.onLine) {
    notice.innerHTML = `<span>${tx("sw.offline")}</span>`;
    notice.hidden = false;
  } else notice.hidden = true;
}
notice.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("[data-reload]")) location.reload(); });
addEventListener("online", showNotice);
addEventListener("offline", showNotice);
showNotice();
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // İlk kurulumda denetleyici yoktur; denetleyici değişirse yeni sürüm gelmiştir.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) { updateReady = true; showNotice(); } });
  addEventListener("load", () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}); });
}
