// 3B düzenek oynatıcısı (ibmpc müze oynatıcısı düzeninde): masa, yörünge kamera, araç çubuğu,
// canlı okuma, parça adı ipucu, içini açma (katmanları ayırma), tam ekran.
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { THREE, desk } from "./kit3d";
import { buildMachine3D } from "./machine3d";
import type { Machine } from "../engine/model";
import { solve } from "../engine/solve";
import { readoutOf } from "../figures/mount-iso";
import { t as tx, type Key } from "../i18n";

export interface Player3DOptions { fig: string; title: string; caption?: string }
export interface Player3D { destroy(): void; wake(): void }

/** Oynatıcının çizdiği her şey: düzenek, basit makine ya da başyapıt. */
export interface SceneModel {
  root: THREE.Object3D;
  center: THREE.Vector3;
  size: THREE.Vector3;
  pickables: THREE.Object3D[];
  /** true: kendi zamanı var (Çalıştır/Durdur, hız düğmeleri görünür). */
  timed: boolean;
  /** true: "İçini aç" düğmesi görünür. */
  explodable: boolean;
  /** dt saniye ilerlet (durdurulmuşsa 0); bir şey değiştiyse true döner. */
  step(dt: number, explode: number): boolean;
  /** Zamanı elle kaydır (ok tuşları). */
  nudge?(dt: number): void;
  readout(): string;
  dispose(): void;
}

export function machineModel(m: Machine, title: string, startT = 0): SceneModel {
  const built = buildMachine3D(m, title);
  const s = solve(m);
  let time = startT;
  let shownExplode = -1;
  return {
    root: built.root, center: built.center, size: built.size, pickables: built.pickables,
    timed: true, explodable: true,
    step(dt, explode) {
      if (dt === 0 && explode === shownExplode) return false;
      time += dt; shownExplode = explode;
      built.update(s, time, explode);
      return true;
    },
    nudge(dt) { time += dt; shownExplode = -1; },
    readout: () => readoutOf(m, time, s),
    dispose: () => built.dispose(),
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export function mountMachine3D(host: HTMLElement, m: Machine, o: Player3DOptions): Player3D {
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return mountScene(host, machineModel(m, o.title, reduce ? 1.35 : 0), o);
}

// "Görünüm:" öneki dar ekranda yalnız görsel olarak gizlenir; ekran okuyucu tam metni okur.
const viewText = (label: Key) => `<span class="p3d-pre">${tx("iso.view")}: </span>${tx(label)}`;

export function mountScene(host: HTMLElement, built: SceneModel, o: Player3DOptions): Player3D {
  host.innerHTML = `
  <div class="p3d" data-full="false">
    <canvas class="p3d-canvas" tabindex="0" role="img" aria-label="${esc(o.title)}. ${esc(tx("p3d.keys"))}"></canvas>
    <div class="p3d-brand"><strong>${esc(o.fig)} · ${esc(o.title)}</strong><span data-status></span></div>
    <div class="p3d-tools" role="toolbar" aria-label="${esc(tx("p3d.tools"))}">
      ${built.timed ? `<button type="button" data-a="play" aria-pressed="true">${tx("p3d.pause")}</button>
      <button type="button" data-a="speed" aria-label="${esc(tx("p3d.speed"))}">×1</button>` : ""}
      ${built.explodable ? `<button type="button" data-a="open" aria-pressed="false">${tx("p3d.open")}</button>` : ""}
      <button type="button" data-a="view">${viewText("p3d.vAll")}</button>
      <button type="button" data-a="shot" aria-label="${esc(tx("p3d.shotLabel"))}">${tx("p3d.shot")}</button>
      <button type="button" data-a="full" aria-pressed="false">${tx("p3d.full")}</button>
    </div>
    <div class="p3d-tip" hidden></div>
    <div class="p3d-foot"><span class="p3d-hint">${tx("p3d.hint")}</span><span class="p3d-read" data-readout aria-live="off"></span></div>
  </div>${o.caption ? `<p class="p3d-caption">${esc(o.caption)}</p>` : ""}`;
  const wrap = host.querySelector<HTMLElement>(".p3d")!;
  const canvas = host.querySelector<HTMLCanvasElement>(".p3d-canvas")!;
  const status = host.querySelector<HTMLElement>("[data-status]")!;
  const readout = host.querySelector<HTMLElement>("[data-readout]")!;
  const tip = host.querySelector<HTMLElement>(".p3d-tip")!;
  const btn = (a: string) => host.querySelector<HTMLButtonElement>(`[data-a="${a}"]`)!;

  // ---------- sahne ----------
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small });
  // Küçük ekran: kenar yumuşatma yok, daha az piksel, daha küçük gölge haritası (telefon GPU'su için).
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x17181b);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2018, 0.55));

  const { center: c0, size: sz } = built;
  const R = Math.max(sz.x, sz.z, sz.y * 1.25, 160);
  const keyL = new THREE.DirectionalLight(0xfff1dc, 2.2);
  keyL.position.set(c0.x + R * 0.5, R * 1.1, c0.z + R * 0.7);
  keyL.target.position.copy(c0);
  keyL.castShadow = true;
  keyL.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(keyL.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: R * 4 });
  keyL.shadow.bias = -0.0004;
  keyL.shadow.normalBias = 0.6;
  scene.add(keyL, keyL.target);
  const fillL = new THREE.DirectionalLight(0xc8d8ff, 0.5);
  fillL.position.set(c0.x - R, R * 0.6, c0.z + R * 0.3);
  scene.add(fillL);
  const top = desk(R * 2.6, R * 1.8);
  top.position.x = c0.x; top.position.z = c0.z + R * 0.1;
  scene.add(top);
  scene.add(built.root);

  const camera = new THREE.PerspectiveCamera(38, 1, 1, R * 12);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 40;
  controls.maxDistance = R * 4;
  controls.maxPolarAngle = Math.PI * 0.48;

  const VIEWS: Record<string, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
    genel: { pos: new THREE.Vector3(c0.x + R * 0.55, R * 0.85, c0.z + R * 1.05), target: c0.clone() },
    ust: { pos: new THREE.Vector3(c0.x, R * 1.4, c0.z + R * 0.18), target: c0.clone() },
    yakin: { pos: new THREE.Vector3(c0.x + R * 0.25, R * 0.38, c0.z + R * 0.5), target: c0.clone().setY(18) },
  };
  let camGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  const goView = (k: string) => {
    const v = VIEWS[k]; if (!v) return;
    const pos = v.pos.clone();
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    if (aspect < 1) pos.sub(v.target).multiplyScalar(Math.min(1.9, 1 / aspect ** 0.7)).add(v.target);
    camGoal = { pos, target: v.target.clone() };
    wake();
  };
  camera.position.copy(VIEWS.genel!.pos);
  controls.target.copy(VIEWS.genel!.target);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 56 : 38;
    camera.updateProjectionMatrix();
    wake();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ---------- durum ----------
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = built.timed && !reduce;
  let speed = 1;
  let dirty = true;
  let explode = 0, explodeGoal = 0;
  let visible = true;
  let raf = 0;
  let still = 0; // hareketsiz kare sayısı: sahne durunca çizim de durur
  let last = performance.now();
  let shownRead = "";
  let disposed = false;
  let ready = false; // gölgelendiriciler derlenene kadar çizim yok (ana iş parçacığı bloklanmaz)
  const setPlay = (on: boolean) => {
    if (!built.timed) return;
    playing = on;
    const b = btn("play");
    b.textContent = on ? tx("p3d.pause") : tx("p3d.play");
    b.setAttribute("aria-pressed", String(on));
    status.textContent = on ? tx("p3d.running") : tx("p3d.stopped");
    wake();
  };

  // ---------- parça ipucu ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt: { x: number; y: number } | null = null;
  const hit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(built.pickables, true)[0] ?? null;
  };
  const partName = (k: string) => tx(`part.${k}` as Key);
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons) { tip.hidden = true; return; }
    const h = hit(e);
    canvas.style.cursor = h ? "pointer" : "grab";
    if (!h) { tip.hidden = true; return; }
    const r = wrap.getBoundingClientRect();
    tip.textContent = partName(h.object.userData.part as string);
    tip.style.left = `${e.clientX - r.left + 14}px`;
    tip.style.top = `${e.clientY - r.top + 10}px`;
    tip.hidden = false;
  });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; });
  canvas.addEventListener("pointerdown", (e) => { downAt = { x: e.clientX, y: e.clientY }; camGoal = null; wake(); });
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
    const h = hit(e);
    if (!h) return;
    // tıklanan parçaya yaklaş
    let o: THREE.Object3D = h.object;
    while (o.parent && o.parent.userData.part === o.userData.part) o = o.parent;
    const bx = new THREE.Box3().setFromObject(o);
    const c = bx.getCenter(new THREE.Vector3());
    const d = Math.max(bx.getSize(new THREE.Vector3()).length(), 30) * 2.2;
    const dir = camera.position.clone().sub(controls.target).normalize();
    if (dir.y < 0.45) { dir.y = 0.45; dir.normalize(); }
    camGoal = { pos: c.clone().addScaledVector(dir, d), target: c };
    status.textContent = partName(h.object.userData.part as string);
    wake();
  });
  controls.addEventListener("change", () => wake());

  // ---------- düğmeler ----------
  const SPEEDS = [0.25, 0.5, 1, 2, 4];
  const VIEW_ORDER: [string, Key][] = [["genel", "p3d.vAll"], ["ust", "p3d.vTop"], ["yakin", "p3d.vNear"]];
  let viewAt = 0;
  host.querySelector(".p3d-tools")!.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest("button");
    if (!b) return;
    switch (b.dataset.a) {
      case "view": {
        viewAt = (viewAt + 1) % VIEW_ORDER.length;
        const [k, label] = VIEW_ORDER[viewAt]!;
        b.innerHTML = viewText(label);
        goView(k);
        break;
      }
      case "play": setPlay(!playing); break;
      case "speed": speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; b.textContent = `×${speed}`; break;
      case "open":
        explodeGoal = explodeGoal ? 0 : 1;
        b.textContent = explodeGoal ? tx("p3d.close") : tx("p3d.open");
        b.setAttribute("aria-pressed", String(!!explodeGoal));
        wake();
        break;
      case "shot": snapshot(); break;
      case "full": setFull(wrap.dataset.full !== "true"); break;
    }
  });
  const setFull = (on: boolean) => {
    wrap.dataset.full = String(on);
    document.body.classList.toggle("p3d-lock", on);
    const b = btn("full");
    b.textContent = on ? tx("p3d.exit") : tx("p3d.full");
    b.setAttribute("aria-pressed", String(on));
    requestAnimationFrame(resize);
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && wrap.dataset.full === "true") setFull(false); };
  document.addEventListener("keydown", onKey);
  // Klavye: fare olmadan da tüm denetimler (WCAG 2.1.1).
  const orbit = (dAz: number, dEl: number) => {
    camGoal = null;
    const off = camera.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += dAz;
    sph.phi = Math.min(controls.maxPolarAngle, Math.max(0.15, sph.phi + dEl));
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    camera.lookAt(controls.target);
    wake();
  };
  const zoom = (f: number) => {
    camGoal = null;
    const off = camera.position.clone().sub(controls.target);
    const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f));
    camera.position.copy(controls.target).add(off.setLength(d));
    wake();
  };
  const STEP = Math.PI / 24;
  canvas.addEventListener("keydown", (e) => {
    const k = e.key;
    const time = built.nudge && !e.shiftKey;
    if (k === " ") setPlay(!playing);
    else if ((k === "ArrowRight" || k === "ArrowLeft") && time) { built.nudge!(k === "ArrowRight" ? 0.1 : -0.1); wake(); }
    else if (k === "ArrowRight" || k === "ArrowLeft") orbit(k === "ArrowRight" ? -STEP : STEP, 0);
    else if (k === "ArrowUp" || k === "ArrowDown") orbit(0, k === "ArrowUp" ? -STEP : STEP);
    else if (k === "+" || k === "=") zoom(0.85);
    else if (k === "-" || k === "_") zoom(1 / 0.85);
    else if (k === "0" || k === "r" || k === "R") { viewAt = 0; const vb = host.querySelector<HTMLButtonElement>('[data-a="view"]'); if (vb) vb.innerHTML = viewText("p3d.vAll"); goView("genel"); }
    else if ((k === "o" || k === "O") && built.explodable) btn("open").click();
    else if (k === "f" || k === "F") setFull(wrap.dataset.full !== "true");
    else return;
    e.preventDefault();
  });

  // Görüntü kaydet: aynı görevde çiz ve oku (preserveDrawingBuffer gerekmez).
  const snapshot = () => {
    renderer.render(scene, camera);
    const a = document.createElement("a");
    const slug = o.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "scene";
    a.download = `gearsgears-${slug}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    status.textContent = tx("p3d.shotDone");
  };

  // ---------- döngü ----------
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = false;
    if (playing) moving = true;
    if (Math.abs(explode - explodeGoal) > 1e-3) { explode += (explodeGoal - explode) * Math.min(1, dt * 6); moving = true; } else explode = explodeGoal;
    let damping = false;
    if (camGoal) {
      // Görünüm geçişi: kontroller beklemede, kamera hedefe kayar.
      const k = Math.min(1, dt * 4);
      camera.position.lerp(camGoal.pos, k);
      controls.target.lerp(camGoal.target, k);
      camera.lookAt(controls.target);
      if (camera.position.distanceTo(camGoal.pos) < 0.5) { camGoal = null; controls.update(); }
      moving = true;
    } else damping = controls.update();
    if (built.step(built.timed ? (playing ? dt * speed : 0) : dt, explode)) moving = true;
    if (dirty) { moving = true; dirty = false; }
    renderer.render(scene, camera);
    const r = built.readout();
    if (r !== shownRead) { readout.textContent = r; shownRead = r; }
    still = moving || damping ? 0 : still + 1;
    if (visible && still < 3) raf = requestAnimationFrame(frame);
  };
  function wake() {
    still = 0;
    if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  const io = new IntersectionObserver(([en]) => {
    visible = !!en?.isIntersecting;
    if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(canvas);
  setPlay(playing);
  resize();
  // KHR_parallel_shader_compile varsa derleme arka planda yapılır.
  renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (disposed) return; ready = true; wake(); });

  return {
    wake() { dirty = true; wake(); },
    destroy() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("p3d-lock");
      controls.dispose();
      built.dispose();
      envTex.dispose(); pmrem.dispose();
      (top.material as THREE.MeshStandardMaterial).map?.dispose();
      renderer.dispose();
    },
  };
}
