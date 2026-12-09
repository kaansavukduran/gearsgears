import { describe, expect, it } from "vitest";
import tr from "../src/i18n/tr.json";
import en from "../src/i18n/en.json";
import { ERAS, STATIONS } from "../src/data/stations";

describe("i18n", () => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
  });
  it("has no empty strings", () => {
    for (const d of [tr, en]) for (const [k, v] of Object.entries(d)) expect(v, k).not.toBe("");
  });
  it("has every station and era text in both languages", () => {
    for (const e of ERAS) for (const f of [e.name, e.span]) expect(f.tr && f.en).toBeTruthy();
    for (const s of STATIONS) {
      for (const f of [s.name, s.date, s.place, s.mechanism, s.code, ...(s.part ? [s.part] : [])]) {
        expect(f.tr, s.id).toBeTruthy();
        expect(f.en, s.id).toBeTruthy();
      }
    }
  });
});

describe("stations", () => {
  it("are numbered 1..39 in order with unique ids", () => {
    expect(STATIONS.map((s) => s.n)).toEqual(Array.from({ length: 39 }, (_, i) => i + 1));
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(39);
  });
  it("have non-decreasing eras", () => {
    for (let i = 1; i < STATIONS.length; i++) expect(STATIONS[i]!.era).toBeGreaterThanOrEqual(STATIONS[i - 1]!.era);
  });
});
