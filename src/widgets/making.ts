// Yapım figürleri: bölme plakası, Vitruvius vida sarmalı, menevişleme renkleri, kayıp mum döküm.
import { t, getLang } from "../i18n";
import { paletteOf, type Palette } from "../workshop/render";

export type MakingWidget = "dividing" | "helix" | "temper" | "lostwax";

/** Örnek bölme plakası: delik daireleri (adet). */
export const PLATE_CIRCLES = [48, 60, 72, 84, 96, 100, 120, 144];

/** N diş için uygun daire ve diş başına delik adımı. */
export function divide(n: number) {
  for (const c of PLATE_CIRCLES) if (c % n === 0) return { circle: c, step: c / n };
  return null;
}

/** Menevişleme renkleri: yaklaşık atölye değerleri (°C). */
export const TEMPER = [
  { c: 220, tr: "Açık saman", en: "Light straw", hex: "#e8d9a0", use: { tr: "Kesici takım, eğe", en: "Cutting tools, files" } },
  { c: 240, tr: "Koyu saman", en: "Dark straw", hex: "#d2b062", use: { tr: "Zımba, matkap", en: "Punches, drills" } },
  { c: 255, tr: "Kahverengi", en: "Brown", hex: "#a8743f", use: { tr: "Keski", en: "Chisels" } },
  { c: 270, tr: "Mor", en: "Purple", hex: "#7d4a8c", use: { tr: "Bıçak, balta", en: "Knives, axes" } },
  { c: 290, tr: "Koyu mavi", en: "Dark blue", hex: "#2f4f9a", use: { tr: "Yay, zemberek", en: "Springs, mainsprings" } },
  { c: 310, tr: "Açık mavi", en: "Light blue", hex: "#5f8ccf", use: { tr: "Yumuşak yay, tel", en: "Soft springs, wire" } },
];

export function temperAt(c: number) {
  let best = TEMPER[0]!;
  for (const x of TEMPER) if (c >= x.c) best = x;
  return best;
}

export function mountMaking(host: HTMLElement, kind: MakingWidget) {
  host.classList.add("mk");
  const lang = getLang();
  let P: Palette = paletteOf(host);
  const controls: Record<MakingWidget, string> = {
    dividing: `<label class="ws-field">${t("mk.teeth")} <input type="range" min="6" max="72" step="1" value="30" data-k="n"> <output data-o="n">30</output></label><button type="button" class="gg-btn" data-go>${t("mk.cut")}</button>`,
    helix: `<label class="ws-field">${t("mk.diameter")} <input type="range" min="20" max="60" step="1" value="40" data-k="d"> <output data-o="d">40</output></label><button type="button" class="gg-btn" data-go>${t("mk.wrap")}</button>`,
    temper: `<label class="ws-field">${t("mk.temp")} <input type="range" min="200" max="330" step="5" value="200" data-k="c"> <output data-o="c">200 °C</output></label>`,
    lostwax: `<button type="button" class="gg-btn" data-prev>←</button><button type="button" class="gg-btn" data-next>→</button>`,
  };
  host.innerHTML = `<div class="ws-canvas"><canvas></canvas></div><div class="sm-controls">${controls[kind]}</div><p class="sm-read" data-read></p>`;
  const canvas = host.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const W = 600;
  const H = 260;
  const v: Record<string, number> = { n: 30, d: 40, c: 200, stage: 0, progress: 0 };

  const resize = () => {
    const w = Math.max(280, canvas.parentElement!.getBoundingClientRect().width);
    const h = Math.round((w * H) / W);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform((dpr * w) / W, 0, 0, (dpr * w) / W, 0, 0);
    draw();
  };
  const text = (s: string, x: number, y: number, align: CanvasTextAlign = "left", color = P.text) => {
    ctx.fillStyle = color;
    ctx.font = "11px ui-monospace, monospace";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
  };
  const circle = (x: number, y: number, r: number, stroke = P.hi, fill?: string, w = 1.2) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.stroke();
  };

  const draw = () => {
    ctx.fillStyle = P.card;
    ctx.fillRect(0, 0, W, H);
    const read = host.querySelector<HTMLElement>("[data-read]")!;
    if (kind === "dividing") {
      const n = v.n!;
      const d = divide(n);
      // plaka
      const cx = 150;
      const cy = 130;
      PLATE_CIRCLES.forEach((c, i) => {
        const r = 30 + i * 11;
        const active = d?.circle === c;
        for (let k = 0; k < c; k++) {
          const a = (k / c) * Math.PI * 2 - Math.PI / 2;
          ctx.fillStyle = active ? P.mid : P.faint;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, active ? 1.4 : 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      circle(cx, cy, 30 + PLATE_CIRCLES.length * 11 + 4, P.lo);
      circle(cx, cy, 4, P.hi, P.face);
      // işaretleme kolu
      const done = Math.floor(v.progress! * n);
      if (d) {
        const r = 30 + PLATE_CIRCLES.indexOf(d.circle) * 11;
        const a = ((done * d.step) / d.circle) * Math.PI * 2 - Math.PI / 2;
        ctx.strokeStyle = P.lit;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
        circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, P.lit, P.lit);
      }
      // çark taslağı
      const gx = 430;
      const gy = 130;
      const R = 90;
      circle(gx, gy, R, P.hi, P.face);
      circle(gx, gy, 6, P.hi);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 - Math.PI / 2;
        const cut = k < done;
        ctx.strokeStyle = cut ? P.lit : P.faint;
        ctx.lineWidth = cut ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * (R - 10), gy + Math.sin(a) * (R - 10));
        ctx.lineTo(gx + Math.cos(a) * R, gy + Math.sin(a) * R);
        ctx.stroke();
      }
      text(`${t("mk.plate")}: ${PLATE_CIRCLES.join(" · ")}`, 20, 248, "left", P.text);
      read.textContent = d
        ? `${n} ${t("mk.teethWord")} → ${d.circle} ${t("mk.holeCircle")}, ${t("mk.every")} ${d.step} ${t("mk.holes")} · ${done}/${n}`
        : `${n} ${t("mk.teethWord")}: ${t("mk.noCircle")}`;
    } else if (kind === "helix") {
      const D = v.d!;
      const C = Math.PI * D;
      // açılmış ızgara: 8 satır (çevre / 8) × uzunluk
      const cell = 14;
      const x0 = 20;
      const y0 = 40;
      const cols = 18;
      ctx.strokeStyle = P.faint;
      ctx.lineWidth = 1;
      for (let r = 0; r <= 8; r++) {
        ctx.beginPath();
        ctx.moveTo(x0, y0 + r * cell);
        ctx.lineTo(x0 + cols * cell, y0 + r * cell);
        ctx.stroke();
      }
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(x0 + c * cell, y0);
        ctx.lineTo(x0 + c * cell, y0 + 8 * cell);
        ctx.stroke();
      }
      // köşegen şerit
      const shown = Math.floor(v.progress! * cols);
      ctx.strokeStyle = P.lit;
      ctx.lineWidth = 2;
      for (let s = 0; s < shown; s++) {
        const row = s % 8;
        ctx.beginPath();
        ctx.moveTo(x0 + s * cell, y0 + row * cell);
        ctx.lineTo(x0 + (s + 1) * cell, y0 + (row + 1) * cell);
        ctx.stroke();
      }
      text(t("mk.unrolled"), x0, y0 - 16);
      // sarılmış kütük
      const lx = 330;
      const ly = 130;
      const len = 240;
      const rad = D * 1.2;
      ctx.fillStyle = P.face;
      ctx.strokeStyle = P.hi;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.rect(lx, ly - rad, len, rad * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = P.lit;
      ctx.lineWidth = 1.6;
      const pitchPx = (len / cols) * 8; // bir tur = 8 hücre
      const end = lx + v.progress! * len;
      for (const front of [true]) {
        ctx.beginPath();
        let first = true;
        for (let x = lx; x <= end; x += 1) {
          const ph = ((x - lx) / pitchPx) * Math.PI * 2;
          const y = ly - Math.cos(ph) * rad;
          const vis = Math.sin(ph) > 0 === front;
          if (vis) {
            if (first) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            first = false;
          } else first = true;
        }
        ctx.stroke();
      }
      read.textContent = `${t("mk.circ")} = π × ${D} = ${C.toFixed(1)} cm · ${t("mk.pitchEq")}`;
    } else if (kind === "temper") {
      const c = v.c!;
      const cur = temperAt(c);
      const x0 = 30;
      const w = 540;
      TEMPER.forEach((x, i) => {
        const a = x0 + ((x.c - 200) / 130) * w;
        const b = i + 1 < TEMPER.length ? x0 + ((TEMPER[i + 1]!.c - 200) / 130) * w : x0 + w;
        ctx.fillStyle = x.hex;
        ctx.fillRect(a, 60, b - a, 50);
        text(`${x.c}`, a + 2, 122, "left");
      });
      ctx.fillStyle = "#9a9a9a";
      ctx.fillRect(x0, 60, ((220 - 200) / 130) * w, 50);
      const px = x0 + ((c - 200) / 130) * w;
      ctx.strokeStyle = P.lit;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 50);
      ctx.lineTo(px, 120);
      ctx.stroke();
      // yay
      ctx.strokeStyle = c >= 220 ? cur.hex : "#9a9a9a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let k = 0; k <= 200; k++) {
        const a = k * 0.25;
        const r = 6 + k * 0.28;
        const x = 300 + Math.cos(a) * r;
        const y = 195 + Math.sin(a) * r * 0.55;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      read.textContent = c < 220 ? t("mk.temperBright") : `${c} °C · ${cur[lang]} · ${cur.use[lang]} · ${t("mk.temperNote")}`;
    } else if (kind === "lostwax") {
      const stages = [t("mk.wax1"), t("mk.wax2"), t("mk.wax3"), t("mk.wax4"), t("mk.wax5")];
      const s = v.stage!;
      const cx = 300;
      const cy = 130;
      // kalıp
      if (s >= 1) {
        ctx.fillStyle = s >= 4 ? P.card : "#8a6a4a";
        ctx.strokeStyle = P.hi;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (s >= 4) {
          ctx.moveTo(cx - 90, cy + 80);
          ctx.lineTo(cx - 60, cy + 40);
          ctx.moveTo(cx + 90, cy + 80);
          ctx.lineTo(cx + 60, cy + 30);
          ctx.stroke();
        } else {
          ctx.rect(cx - 80, cy - 90, 160, 170);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = P.card;
          ctx.fillRect(cx - 8, cy - 90, 16, 30);
        }
      }
      // model / metal
      const fill = s <= 1 ? "#d8c27a" : s === 2 ? P.card : "#c08a3e";
      ctx.fillStyle = fill;
      ctx.strokeStyle = s === 2 ? P.lo : P.hi;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 40, 55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (s === 2) {
        ctx.fillStyle = "#d8c27a";
        for (let k = 0; k < 6; k++) ctx.fillRect(cx - 3 + (k % 2) * 4, cy + 90 + k * 6, 3, 4);
      }
      if (s === 3) {
        ctx.fillStyle = "#e07a2e";
        ctx.fillRect(cx - 5, cy - 120, 10, 60);
      }
      text(`${s + 1}/5 · ${stages[s]}`, 20, 20, "left", P.strong);
      read.textContent = stages[s]!;
    }
  };

  let raf = 0;
  const animate = () => {
    v.progress = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      v.progress = 1;
      draw();
      return;
    }
    const start = performance.now();
    cancelAnimationFrame(raf);
    const step = (now: number) => {
      v.progress = Math.min(1, (now - start) / 4000);
      draw();
      if (v.progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  host.addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.k) return;
    v[el.dataset.k] = Number(el.value);
    host.querySelector(`[data-o="${el.dataset.k}"]`)!.textContent = el.dataset.k === "c" ? `${el.value} °C` : el.value;
    v.progress = kind === "temper" ? 1 : 0;
    draw();
  });
  host.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    if (el.closest("[data-go]")) animate();
    if (el.closest("[data-next]")) v.stage = Math.min(4, v.stage! + 1);
    if (el.closest("[data-prev]")) v.stage = Math.max(0, v.stage! - 1);
    draw();
  });
  const rs = new ResizeObserver(resize);
  rs.observe(canvas.parentElement!);
  const themeObs = new MutationObserver(() => {
    P = paletteOf(host);
    draw();
  });
  themeObs.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  return {
    destroy() {
      cancelAnimationFrame(raf);
      rs.disconnect();
      themeObs.disconnect();
    },
  };
}

