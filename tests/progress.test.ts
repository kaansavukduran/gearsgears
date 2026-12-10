import { describe, it, expect } from "vitest";
import { encodeProgress, decodeProgress } from "../src/workshop/progress";
import { STATIONS } from "../src/data/stations";

const ids = STATIONS.map((s) => s.id);

describe("progress backup code", () => {
  it("round-trips empty, some and all", () => {
    for (const set of [[], ["lever"], ["lever", "antikythera", ids[ids.length - 1]!], ids]) {
      const code = encodeProgress(set);
      expect(code).toMatch(/^GG1-[0-9a-z]+$/);
      expect([...decodeProgress(code, ids)!].sort()).toEqual([...set].sort());
    }
  });
  it("accepts case and spaces", () => {
    const code = encodeProgress(["lever", "windlass"]);
    expect(decodeProgress(`  ${code.toUpperCase()} `, ids)?.size).toBe(2);
  });
  it("rejects bad codes", () => {
    const code = encodeProgress(["lever", "windlass"]);
    const typo = code.slice(0, -2) + (code.at(-2) === "a" ? "b" : "a") + code.at(-1);
    for (const bad of ["", "GG1-", "GG2-12", "hello", typo, "GG1-zzzzzzzzzzzzzz0"]) expect(decodeProgress(bad, ids)).toBeNull();
  });
});
