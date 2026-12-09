import { describe, expect, it } from "vitest";
import { tenth, cameraOf } from "../kit/iso-kit";

// The old formatter, kept here as the reference for the fast one.
const oldTenth = (value: number) => {
  const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return text === "-0" ? "0" : text;
};

describe("kit number formatting", () => {
  it("tenth matches the reference on 200 000 values", () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const edge = [0, -0, 0.04, -0.04, 0.05, -0.05, 0.15, -0.15, 1.25, -1.25, 999.95, -999.95, 1e6 + 0.05, 12.3456];
    for (const v of edge) expect(tenth(v)).toBe(oldTenth(v));
    for (let i = 0; i < 200000; i++) {
      const v = (rnd() - 0.5) * (i % 2 ? 2000 : 20);
      expect(tenth(v)).toBe(oldTenth(v));
    }
  });
  it("cameraOf gives the same numbers after caching", () => {
    const a = cameraOf({ origin: [0, 0], scale: 2, azimuth: 40, elevation: 30 });
    const b = cameraOf({ origin: [5, 5], scale: 3 });
    const c = cameraOf({ origin: [0, 0], scale: 2, azimuth: 40, elevation: 30 });
    expect(c).toEqual(a);
    expect(b.k).toBeCloseTo(3 * Math.sqrt(1.6));
    expect(b.sinA).toBeCloseTo(Math.sin(Math.PI / 4));
  });
});
