// Çözücü: sürücülerden başlar, bağlantılar boyunca her milin açı fonksiyonunu θ(t) kurar.
// Tutarlılık hızlar (türev) üzerinden denetlenir. Çelişki, geri sürülen sonsuz vida,
// geri sürülen Malta haçı, cırcır ve çakışma "kilitlenme" (jam) üretir. Kilitlenen bileşen durur.
import {
  type Machine, type Element, type Link, type Collision, type Axle,
  linksOf, pitchRadius, beltRadius, pendulumPeriod, GENEVA_PIN, GENEVA_C, GENEVA_SLOTS,
} from "./model";

export type Fn = (t: number) => number;
export type JamKind = "conflict" | "worm-lock" | "geneva-lock" | "ratchet" | "collision" | "drivers";

export interface Jam {
  kind: JamKind;
  axles: string[];
}

export interface Solution {
  angle: (axle: string, t: number) => number;
  omega: (axle: string, t: number) => number;
  linear: (element: string, t: number) => number;
  jammed: (axle: string) => boolean;
  driven: (axle: string) => boolean;
  jams: Jam[];
  links: Link[];
  collisions: Collision[];
  driverAxle: string | null;
}

const SAMPLES = [0.37, 1.13, 2.71, 6.05, 13.9];
const H = 1e-3;
const slope = (f: Fn, t: number) => (f(t + H) - f(t - H)) / (2 * H);
const same = (f: Fn, g: Fn) => SAMPLES.every((t) => Math.abs(slope(f, t) - slope(g, t)) < 1e-6 * (1 + Math.abs(slope(f, t))));
const smooth = (x: number) => x * x * (3 - 2 * x);

export function driverFn(axle: Axle): Fn | null {
  const d = axle.driver;
  if (!d) return null;
  if (d.kind === "motor") {
    const w = (d.rpm * 2 * Math.PI) / 60;
    return (t) => w * t;
  }
  const beat = pendulumPeriod(d.length) / 2;
  const step = Math.PI / d.teeth; // yarım diş / vuruş
  return (t) => {
    const n = Math.floor(t / beat);
    const f = (t - n * beat) / beat;
    return step * (n + smooth(Math.min(1, f / 0.18)));
  };
}

/** Malta haçı: sürücü açısından tekerlek açısına. */
export function genevaFn(alpha: number) {
  const n = GENEVA_SLOTS;
  const k = Math.floor((alpha + Math.PI) / (2 * Math.PI));
  const a0 = alpha - 2 * Math.PI * k;
  const beta = Math.PI / 2 - Math.PI / n;
  let psi: number;
  if (Math.abs(a0) < beta) psi = Math.atan2(GENEVA_PIN * Math.sin(a0), GENEVA_C - GENEVA_PIN * Math.cos(a0));
  else psi = Math.sign(a0) * (Math.PI / n);
  return -((k * 2 * Math.PI) / n + psi);
}

interface Edge {
  from: string;
  to: string;
  map: (f: Fn) => Fn;
  oneWay?: JamKind; // ters yönde sürülürse kilit
}

export function solve(m: Machine): Solution {
  const { links, collisions } = linksOf(m);
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  const edges: Edge[] = [];
  const linearFn = new Map<string, Fn>();
  const rackFeeds: { gear: Element; rack: Element; side: 1 | -1 }[] = [];
  for (const l of links) {
    if (l.kind === "mesh") {
      const za = l.a.teeth!;
      const zb = l.b.teeth!;
      const fwd = (phi: number, z1: number, z2: number) => (f: Fn): Fn => (t) => phi + Math.PI + Math.PI / z2 - (z1 / z2) * (f(t) - phi);
      edges.push({ from: l.a.axle, to: l.b.axle, map: fwd(l.phi, za, zb) });
      edges.push({ from: l.b.axle, to: l.a.axle, map: fwd(l.phi + Math.PI, zb, za) });
    } else if (l.kind === "belt") {
      const s = l.crossed ? -1 : 1;
      const ra = beltRadius(l.a);
      const rb = beltRadius(l.b);
      edges.push({ from: l.a.axle, to: l.b.axle, map: (f) => (t) => (s * f(t) * ra) / rb });
      edges.push({ from: l.b.axle, to: l.a.axle, map: (f) => (t) => (s * f(t) * rb) / ra });
    } else if (l.kind === "worm") {
      const z = l.gear.teeth!;
      edges.push({ from: l.worm.axle, to: l.gear.axle, map: (f) => (t) => (l.side * f(t)) / z });
      edges.push({ from: l.gear.axle, to: l.worm.axle, map: (f) => f, oneWay: "worm-lock" });
    } else if (l.kind === "geneva") {
      edges.push({ from: l.drive.axle, to: l.wheel.axle, map: (f) => (t) => genevaFn(f(t) - l.phi) });
      edges.push({ from: l.wheel.axle, to: l.drive.axle, map: (f) => f, oneWay: "geneva-lock" });
    } else if (l.kind === "rack") {
      rackFeeds.push(l);
    }
  }

  const fn = new Map<string, Fn>();
  const driven = new Set<string>();
  const jams: Jam[] = [];
  const drivers = m.axles.filter((a) => a.driver);

  const bfs = (root: string, f: Fn, isDriven: boolean) => {
    fn.set(root, f);
    if (isDriven) driven.add(root);
    const queue = [root];
    while (queue.length) {
      const id = queue.shift()!;
      const cur = fn.get(id)!;
      for (const e of edges) {
        if (e.from !== id) continue;
        if (e.oneWay) {
          // geri sürme: hedef sürülüyor ama bu kaynak da hareketliyse kilit
          if (driven.has(id) && !driven.has(e.to)) {
            const moving = SAMPLES.some((t) => Math.abs(slope(cur, t)) > 1e-9);
            if (moving) jams.push({ kind: e.oneWay, axles: [id, e.to] });
          }
          continue;
        }
        const next = e.map(cur);
        const have = fn.get(e.to);
        if (have) {
          if ((driven.has(e.to) || isDriven) && !same(have, next)) jams.push({ kind: "conflict", axles: [id, e.to] });
          continue;
        }
        fn.set(e.to, next);
        if (isDriven) driven.add(e.to);
        queue.push(e.to);
      }
    }
  };

  for (const d of drivers) {
    if (fn.has(d.id)) {
      if (!same(fn.get(d.id)!, driverFn(d)!)) jams.push({ kind: "drivers", axles: [d.id] });
      continue;
    }
    bfs(d.id, driverFn(d)!, true);
  }
  // Sürülen milden hedefe ters bağlantı sonradan sürülmüşse (çift kaynak) tekrar denetle
  for (const e of edges) {
    if (!e.oneWay) continue;
    if (driven.has(e.from) && driven.has(e.to)) {
      // ileri kenar hedefi zaten tutarlı kurduysa sorun yok; ters kenar ayrıca bir şey eklemez
    }
  }
  for (const a of m.axles) if (!fn.has(a.id)) bfs(a.id, () => 0, false);

  // Kremayer
  for (const r of rackFeeds) {
    const g = fn.get(r.gear.axle)!;
    const rp = pitchRadius(r.gear.teeth!);
    const s: Fn = (t) => -r.side * g(t) * rp;
    const have = linearFn.get(r.rack.id);
    if (have) {
      if (!same(have, s)) jams.push({ kind: "conflict", axles: [r.gear.axle, r.rack.axle] });
    } else linearFn.set(r.rack.id, s);
  }
  // Tambur: ip uzunluğu
  for (const e of m.elements) {
    if (e.kind === "drum") {
      const f = fn.get(e.axle)!;
      linearFn.set(e.id, (t) => f(t) * (e.radius ?? 15));
    }
  }
  // Cırcır
  for (const e of m.elements) {
    if (e.kind !== "ratchet") continue;
    const f = fn.get(e.axle)!;
    const dir = ax.get(e.axle)?.reverse ? -1 : 1;
    if (SAMPLES.some((t) => dir * slope(f, t) < -1e-9)) jams.push({ kind: "ratchet", axles: [e.axle] });
  }
  for (const c of collisions) {
    const fa = fn.get(c.a.axle)!;
    const fb = fn.get(c.b.axle)!;
    const moving = SAMPLES.some((t) => Math.abs(slope(fa, t)) > 1e-9 || Math.abs(slope(fb, t)) > 1e-9);
    if (moving) jams.push({ kind: "collision", axles: [c.a.axle, c.b.axle] });
  }

  // Kilitlenen bileşeni dondur
  const adj = new Map<string, Set<string>>();
  const join = (a: string, b: string) => {
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };
  for (const e of edges) join(e.from, e.to);
  for (const r of rackFeeds) join(r.gear.axle, r.rack.axle);
  const frozen = new Set<string>();
  for (const j of jams) {
    const stack = [...j.axles];
    while (stack.length) {
      const id = stack.pop()!;
      if (frozen.has(id)) continue;
      frozen.add(id);
      for (const n of adj.get(id) ?? []) stack.push(n);
    }
  }
  for (const id of frozen) {
    const f = fn.get(id);
    if (f) {
      const v = f(0);
      fn.set(id, () => v);
    }
  }
  for (const e of m.elements) {
    if (frozen.has(e.axle) && linearFn.has(e.id)) {
      const v = linearFn.get(e.id)!(0);
      linearFn.set(e.id, () => v);
    }
  }

  const angle = (axle: string, t: number) => (fn.get(axle) ?? (() => 0))(t);
  return {
    angle,
    omega: (axle, t) => slope(fn.get(axle) ?? (() => 0), t),
    linear: (el, t) => (linearFn.get(el) ?? (() => 0))(t),
    jammed: (axle) => frozen.has(axle),
    driven: (axle) => driven.has(axle) && !frozen.has(axle),
    jams,
    links,
    collisions,
    driverAxle: drivers[0]?.id ?? null,
  };
}

/** Sayaç tekerleği: bir tur = 10 birim. Sola doğru haneler (en sağdaki birler). */
export function counterValue(m: Machine, s: Solution, t: number) {
  const ax = new Map(m.axles.map((a) => [a.id, a]));
  const counters = m.elements.filter((e) => e.kind === "counter").sort((a, b) => ax.get(b.axle)!.x - ax.get(a.axle)!.x);
  let value = 0;
  let place = 1;
  for (const c of counters) {
    value += digitOf(s.angle(c.axle, t)) * place;
    place *= 10;
  }
  return { value, digits: counters.length };
}

export const digitOf = (theta: number) => {
  const d = Math.floor((theta / (2 * Math.PI)) * 10 + 1e-6) % 10;
  return (d + 10) % 10;
};
