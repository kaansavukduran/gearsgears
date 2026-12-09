// İstasyon figürleri için hazır makineler. Her biri atölyede açılabilir.
import { type Machine, type Element, type Axle, type Driver, pitchRadius, WORM_R, GENEVA_C } from "./model";
import type { SimpleKind } from "../widgets/simple";

class B {
  m: Machine = { axles: [], elements: [], belts: [] };
  private n = 0;
  axle(x: number, y: number, extra: Partial<Axle> = {}) {
    const id = `a${this.n++}`;
    this.m.axles.push({ id, x, y, ...extra });
    return id;
  }
  el(axle: string, kind: Element["kind"], layer: number, p: Partial<Element> = {}) {
    const id = `e${this.n++}`;
    this.m.elements.push({ id, axle, kind, layer, ...p });
    return id;
  }
  belt(a: string, b: string, crossed = false) {
    this.m.belts.push({ id: `b${this.n++}`, a, b, crossed });
  }
  pos(id: string) {
    return this.m.axles.find((a) => a.id === id)!;
  }
}

const motor = (rpm = 10): Driver => ({ kind: "motor", rpm });
const mesh = (z1: number, z2: number) => pitchRadius(z1) + pitchRadius(z2);

/** Sürekli elde ile çok haneli sayaç: kasnak 6 → 60 (1/10). */
function counterChain(b: B, digits: number, x0 = 470, y = 210, rpm = 20) {
  const ids: string[] = [];
  for (let i = 0; i < digits; i++) {
    const id = b.axle(x0 - i * 150, y, i === 0 ? { driver: motor(rpm) } : {});
    b.el(id, "counter", 2);
    ids.push(id);
  }
  for (let i = 0; i < digits - 1; i++) {
    const layer = i % 2;
    const small = b.el(ids[i]!, "pulley", layer, { radius: 6 });
    const big = b.el(ids[i + 1]!, "pulley", layer, { radius: 60 });
    b.belt(small, big);
  }
  b.pos(ids[0]!).output = true;
  return ids;
}

function gearPair(z1: number, z2: number, rpm = 10) {
  const b = new B();
  const a = b.axle(300 - mesh(z1, z2) / 2, 200, { driver: motor(rpm) });
  b.el(a, "gear", 0, { teeth: z1 });
  const c = b.axle(300 + mesh(z1, z2) / 2, 200, { output: true });
  b.el(c, "gear", 0, { teeth: z2 });
  return b;
}

export type Figure = { kind: "machine"; machine: Machine } | { kind: "simple"; simple: SimpleKind };

export function presetFor(station: string): Figure | null {
  const sim = (k: SimpleKind): Figure => ({ kind: "simple", simple: k });
  const mac = (b: B): Figure => ({ kind: "machine", machine: b.m });
  switch (station) {
    case "lever": return sim("lever");
    case "wedge": return sim("incline");
    case "bow-drill": return sim("bow-drill");
    case "potters-wheel": return sim("flywheel");
    case "shaduf": return sim("lever");
    case "pulley": return sim("pulley-block");
    case "windlass": return sim("wheel-axle");
    case "spring-clock": return sim("wheel-axle");
    case "wheel": {
      const b = new B();
      const g = b.axle(300, 150, { driver: motor(6) });
      b.el(g, "gear", 0, { teeth: 20 });
      const r = b.axle(300, 150 + pitchRadius(20));
      b.el(r, "rack", 0, { length: 220 });
      return mac(b);
    }
    case "archimedes-screw": {
      const b = new B();
      const w = b.axle(300, 120, { driver: motor(30) });
      b.el(w, "worm", 0);
      const g = b.axle(300, 120 + pitchRadius(30) + WORM_R, { output: true });
      b.el(g, "gear", 0, { teeth: 30 });
      return mac(b);
    }
    case "ctesibius": {
      const b = new B();
      const g = b.axle(300, 150, { driver: motor(6) });
      b.el(g, "gear", 0, { teeth: 10 });
      const r = b.axle(300, 150 + pitchRadius(10));
      b.el(r, "rack", 0, { length: 220 });
      return mac(b);
    }
    case "first-gears":
    case "south-pointing": {
      if (station === "south-pointing") return mac(gearPair(30, 30));
      const b = new B();
      const a = b.axle(170, 200, { driver: motor(6) });
      b.el(a, "gear", 0, { teeth: 36 });
      const i = b.axle(170 + mesh(36, 18), 200);
      b.el(i, "gear", 0, { teeth: 18 });
      const o = b.axle(170 + mesh(36, 18) + mesh(18, 12), 200, { output: true });
      b.el(o, "gear", 0, { teeth: 12 });
      return mac(b);
    }
    case "saqiya": return mac(gearPair(60, 12, 4));
    case "water-mill": return mac(gearPair(60, 12, 4));
    case "windmill": return mac(gearPair(48, 12, 5));
    case "antikythera":
    case "orrery": {
      const b = new B();
      const a = b.axle(170, 140, { driver: motor(4) });
      b.el(a, "gear", 0, { teeth: 48 });
      if (station === "orrery") b.el(a, "arm", 2, { length: 60 });
      const c = b.axle(170 + mesh(48, 16), 140);
      b.el(c, "gear", 0, { teeth: 16 });
      b.el(c, "gear", 1, { teeth: 64 });
      const o = b.axle(170 + mesh(48, 16), 140 + mesh(64, 16), { output: true });
      b.el(o, "gear", 1, { teeth: 16 });
      b.el(o, "arm", 2, { length: 45 });
      return mac(b);
    }
    case "trip-hammer": {
      const b = new B();
      const a = b.axle(300, 230, { driver: motor(20) });
      b.el(a, "gear", 0, { teeth: 40 });
      b.el(a, "cam", 1, { lift: 16 });
      return mac(b);
    }
    case "odometer": {
      const b = new B();
      const w = b.axle(300, 100, { driver: motor(40) });
      b.el(w, "worm", 0);
      const g = b.axle(300, 100 + pitchRadius(40) + WORM_R, { output: true });
      b.el(g, "gear", 0, { teeth: 40 });
      b.el(g, "counter", 2);
      return mac(b);
    }
    case "hero-cart": {
      const b = new B();
      const d = b.axle(200, 150, { driver: motor(6) });
      b.el(d, "drum", 0, { radius: 18 });
      b.el(d, "gear", 1, { teeth: 24 });
      const o = b.axle(200 + mesh(24, 24), 150, { output: true });
      b.el(o, "gear", 1, { teeth: 24 });
      b.el(o, "arm", 2, { length: 50 });
      return mac(b);
    }
    case "su-song":
    case "pendulum-clock":
    case "verge-clock": {
      const b = new B();
      const len = station === "pendulum-clock" ? 994 : station === "verge-clock" ? 500 : 250;
      const e = b.axle(150, 230, { driver: { kind: "escapement", teeth: 30, length: len } });
      b.el(e, "escapement", 0, { teeth: 30, length: len });
      b.el(e, "gear", 1, { teeth: 12 });
      if (station === "su-song") b.el(e, "counter", 2);
      const c = b.axle(150 + mesh(12, 36), 230);
      b.el(c, "gear", 1, { teeth: 36 });
      b.el(c, "gear", 2, { teeth: 12 });
      b.el(c, "arm", 0, { length: 40 });
      const o = b.axle(150 + mesh(12, 36) + mesh(12, 48), 230, { output: true });
      b.el(o, "gear", 2, { teeth: 48 });
      b.el(o, "arm", 0, { length: 30 });
      return mac(b);
    }
    case "al-jazari": {
      const b = new B();
      const a = b.axle(200, 200, { driver: motor(20) });
      b.el(a, "gear", 0, { teeth: 12 });
      b.el(a, "arm", 1, { length: 24 });
      const o = b.axle(200 + mesh(12, 48), 200, { output: true });
      b.el(o, "gear", 0, { teeth: 48 });
      b.el(o, "cam", 1, { lift: 14 });
      return mac(b);
    }
    case "astrarium": {
      const b = new B();
      const a = b.axle(300, 200, { driver: motor(6) });
      b.el(a, "gear", 0, { teeth: 36 });
      const l = b.axle(300 - mesh(36, 24), 200);
      b.el(l, "gear", 0, { teeth: 24 });
      b.el(l, "arm", 1, { length: 40 });
      const r = b.axle(300 + mesh(36, 18), 200, { output: true });
      b.el(r, "gear", 0, { teeth: 18 });
      b.el(r, "arm", 1, { length: 30 });
      return mac(b);
    }
    case "geneva":
    case "jacquard": {
      const b = new B();
      const d = b.axle(250, 200, { driver: motor(12) });
      b.el(d, "geneva-drive", 0);
      const w = b.axle(250 + GENEVA_C, 200, { output: true });
      b.el(w, "geneva-wheel", 0);
      b.el(w, "arm", 1, { length: 40 });
      return mac(b);
    }
    case "music-box": {
      const b = new B();
      const a = b.axle(150, 200, { driver: motor(3) });
      b.el(a, "drum", 0, { radius: 30 });
      b.el(a, "gear", 1, { teeth: 36 });
      const c = b.axle(150 + mesh(36, 12), 200);
      b.el(c, "gear", 1, { teeth: 12 });
      b.el(c, "gear", 2, { teeth: 48 });
      const o = b.axle(150 + mesh(36, 12) + mesh(48, 12), 200, { output: true });
      b.el(o, "gear", 2, { teeth: 12 });
      b.el(o, "arm", 0, { length: 25 });
      return mac(b);
    }
    case "schickard": { const b = new B(); counterChain(b, 2, 400); return mac(b); }
    case "pascaline":
    case "leibniz":
    case "arithmometer":
    case "difference-engine":
    case "odhner":
    case "curta":
    case "analytical-engine": { const b = new B(); counterChain(b, 3); return mac(b); }
    case "tide-predictor": {
      const b = new B();
      const a = b.axle(200, 200, { driver: motor(6) });
      b.el(a, "gear", 0, { teeth: 24 });
      b.el(a, "arm", 1, { length: 35 });
      const o = b.axle(200 + mesh(24, 12), 200);
      b.el(o, "gear", 0, { teeth: 12 });
      const o2 = b.axle(200 + mesh(24, 12) + mesh(12, 12), 200, { output: true });
      b.el(o2, "gear", 0, { teeth: 12 });
      b.el(o2, "arm", 1, { length: 25 });
      return mac(b);
    }
    case "differential-analyzer": {
      const b = new B();
      const a = b.axle(220, 200, { driver: motor(6) });
      b.el(a, "gear", 0, { teeth: 36 });
      b.el(a, "arm", 1, { length: 40 });
      const o = b.axle(220 + mesh(36, 12), 200, { output: true });
      b.el(o, "gear", 0, { teeth: 12 });
      b.el(o, "arm", 1, { length: 18 });
      return mac(b);
    }
  }
  return null;
}
