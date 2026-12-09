import { describe, expect, it } from "vitest";
import { solve, counterValue, genevaFn } from "../src/engine/solve";
import { pitchRadius, pendulumPeriod, GENEVA_C, type Machine } from "../src/engine/model";

const TURN = 2 * Math.PI;
// 60 rpm → 1 tur/saniye
const motor = { kind: "motor" as const, rpm: 60 };

function pair(z1: number, z2: number): Machine {
  return {
    axles: [
      { id: "a", x: 0, y: 0, driver: motor },
      { id: "b", x: pitchRadius(z1) + pitchRadius(z2), y: 0, output: true },
    ],
    elements: [
      { id: "g1", axle: "a", layer: 0, kind: "gear", teeth: z1 },
      { id: "g2", axle: "b", layer: 0, kind: "gear", teeth: z2 },
    ],
    belts: [],
  };
}
const turns = (s: ReturnType<typeof solve>, axle: string) => (s.angle(axle, 1) - s.angle(axle, 0)) / TURN;

describe("solver", () => {
  it("gear pair: ratio z1/z2, reversed", () => {
    const s = solve(pair(24, 12));
    expect(s.jams).toEqual([]);
    expect(turns(s, "b")).toBeCloseTo(-2);
  });

  it("idler keeps direction, does not change ratio", () => {
    const m = pair(24, 12);
    const x = pitchRadius(24) + pitchRadius(12);
    m.axles.push({ id: "c", x: x + pitchRadius(12) + pitchRadius(24), y: 0 });
    m.elements.push({ id: "g3", axle: "c", layer: 0, kind: "gear", teeth: 24 });
    const s = solve(m);
    expect(turns(s, "c")).toBeCloseTo(1);
  });

  it("compound train multiplies ratios", () => {
    const m = pair(36, 12); // ×3
    m.elements.push({ id: "g2b", axle: "b", layer: 1, kind: "gear", teeth: 36 });
    const bx = pitchRadius(36) + pitchRadius(12);
    m.axles.push({ id: "c", x: bx, y: pitchRadius(36) + pitchRadius(12) });
    m.elements.push({ id: "g3", axle: "c", layer: 1, kind: "gear", teeth: 12 });
    const s = solve(m);
    expect(turns(s, "c")).toBeCloseTo(9);
  });

  it("odd loop of three meshing gears jams", () => {
    const r = pitchRadius(20);
    const d = 2 * r;
    const m: Machine = {
      axles: [
        { id: "a", x: 0, y: 0, driver: motor },
        { id: "b", x: d, y: 0 },
        { id: "c", x: d / 2, y: d * Math.sin(Math.PI / 3) },
      ],
      elements: ["a", "b", "c"].map((axle, i) => ({ id: `g${i}`, axle, layer: 0, kind: "gear" as const, teeth: 20 })),
      belts: [],
    };
    const s = solve(m);
    expect(s.jams.some((j) => j.kind === "conflict")).toBe(true);
    expect(turns(s, "a")).toBeCloseTo(0);
  });

  it("open belt keeps direction, crossed belt reverses", () => {
    const m: Machine = {
      axles: [{ id: "a", x: 0, y: 0, driver: motor }, { id: "b", x: 200, y: 0 }],
      elements: [
        { id: "p1", axle: "a", layer: 0, kind: "pulley", radius: 40 },
        { id: "p2", axle: "b", layer: 0, kind: "pulley", radius: 20 },
      ],
      belts: [{ id: "k", a: "p1", b: "p2" }],
    };
    expect(turns(solve(m), "b")).toBeCloseTo(2);
    m.belts[0]!.crossed = true;
    expect(turns(solve(m), "b")).toBeCloseTo(-2);
  });

  it("worm drives gear 1 tooth per turn; gear cannot drive worm", () => {
    const z = 30;
    const m: Machine = {
      axles: [{ id: "w", x: 0, y: 0, driver: motor }, { id: "g", x: 0, y: pitchRadius(z) + 6 }],
      elements: [
        { id: "wm", axle: "w", layer: 0, kind: "worm" },
        { id: "gr", axle: "g", layer: 0, kind: "gear", teeth: z },
      ],
      belts: [],
    };
    expect(Math.abs(turns(solve(m), "g"))).toBeCloseTo(1 / z);
    m.axles[0]!.driver = undefined;
    m.axles[1]!.driver = motor;
    const s = solve(m);
    expect(s.jams.some((j) => j.kind === "worm-lock")).toBe(true);
    expect(turns(s, "g")).toBeCloseTo(0);
  });

  it("rack moves pitch circumference per turn", () => {
    const z = 20;
    const m: Machine = {
      axles: [{ id: "g", x: 0, y: 0, driver: motor }, { id: "r", x: 0, y: pitchRadius(z) }],
      elements: [
        { id: "gr", axle: "g", layer: 0, kind: "gear", teeth: z },
        { id: "rk", axle: "r", layer: 0, kind: "rack", length: 300 },
      ],
      belts: [],
    };
    const s = solve(m);
    expect(Math.abs(s.linear("rk", 1) - s.linear("rk", 0))).toBeCloseTo(2 * Math.PI * pitchRadius(z));
  });

  it("geneva wheel advances a quarter turn per drive turn, continuously", () => {
    expect(genevaFn(Math.PI - 1e-9) - genevaFn(Math.PI + 1e-9)).toBeCloseTo(0, 6);
    expect(genevaFn(Math.PI / 4 - 1e-9) - genevaFn(Math.PI / 4 + 1e-9)).toBeCloseTo(0, 6);
    expect(Math.abs(genevaFn(3 * Math.PI) - genevaFn(Math.PI))).toBeCloseTo(Math.PI / 2);
    const m: Machine = {
      axles: [{ id: "d", x: 0, y: 0, driver: motor }, { id: "w", x: GENEVA_C, y: 0 }],
      elements: [
        { id: "dr", axle: "d", layer: 0, kind: "geneva-drive" },
        { id: "wh", axle: "w", layer: 0, kind: "geneva-wheel" },
      ],
      belts: [],
    };
    const s = solve(m);
    expect(Math.abs(turns(s, "w"))).toBeCloseTo(0.25, 3);
  });

  it("ratchet blocks the wrong direction", () => {
    const m = pair(20, 20);
    m.elements.push({ id: "rt", axle: "b", layer: 1, kind: "ratchet", teeth: 12 });
    const s = solve(m);
    expect(s.jams.some((j) => j.kind === "ratchet")).toBe(true);
    m.axles[1]!.reverse = true;
    expect(solve(m).jams).toEqual([]);
  });

  it("seconds pendulum ≈ 994 mm has a 2 s period", () => {
    expect(pendulumPeriod(993.6)).toBeCloseTo(2, 2);
  });

  it("counters with 10:1 gearing count like an odometer", () => {
    // birler mili 1 tur = 10; onlar mili 10 kat yavaş
    const m: Machine = {
      axles: [
        { id: "u", x: 200, y: 0, driver: { kind: "motor", rpm: 60 } },
        { id: "i", x: 200 - pitchRadius(10) - pitchRadius(100), y: 0 },
        { id: "t", x: 200 - 2 * (pitchRadius(10) + pitchRadius(100)), y: 0 },
      ],
      elements: [
        { id: "cu", axle: "u", layer: 2, kind: "counter" },
        { id: "gu", axle: "u", layer: 0, kind: "gear", teeth: 10 },
        { id: "gi", axle: "i", layer: 0, kind: "gear", teeth: 100 },
        { id: "gi2", axle: "i", layer: 1, kind: "gear", teeth: 100 },
        { id: "ct", axle: "t", layer: 2, kind: "counter" },
        { id: "gt", axle: "t", layer: 1, kind: "gear", teeth: 10 },
      ],
      belts: [],
    };
    const s = solve(m);
    expect(s.jams).toEqual([]);
    // 1 s → birler 1 tur = 10 birim; ara mil 1/10 ters; onlar mili 1 tur aynı yön → 10 sayar
    expect(Math.abs(turns(s, "t"))).toBeCloseTo(1);
    expect(counterValue(m, s, 0.35).value % 10).toBe(3);
  });
});

import { divide, temperAt } from "../src/widgets/making";
describe("making widgets", () => {
  it("dividing plate finds a circle and step", () => {
    expect(divide(30)).toEqual({ circle: 60, step: 2 });
    expect(divide(48)).toEqual({ circle: 48, step: 1 });
    expect(divide(7)).toEqual({ circle: 84, step: 12 });
    expect(divide(11)).toBeNull();
  });
  it("temper colour: springs are blue near 290 °C", () => {
    expect(temperAt(295).en).toBe("Dark blue");
  });
});
