import { describe, expect, it } from "vitest";
import { drivenAngle, RATIO, Z1, Z2, MODULE, C } from "../src/figures/gear-pair";

describe("gear pair model", () => {
  it("ratio is z1/z2", () => expect(RATIO).toBe(Z1 / Z2));
  it("centre distance is m(z1+z2)/2", () => expect(C.C2[0] - C.C1[0]).toBe((MODULE * (Z1 + Z2)) / 2));
  it("driven turns twice, reversed, per driver turn", () => {
    expect(drivenAngle(2 * Math.PI) - drivenAngle(0)).toBeCloseTo(-2 * 2 * Math.PI);
  });
});
