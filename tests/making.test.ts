import { describe, expect, it } from "vitest";
import { MAKING, MAKING_SOURCES, STATION_MAKING, PART_KINDS } from "../src/data/making";
import { STATIONS } from "../src/data/stations";

describe("making atlas", () => {
  it("has one source record per entry", () => expect(MAKING_SOURCES.length).toBe(MAKING.length));
  it("has every text in both languages", () => {
    for (const m of MAKING) for (const f of [m.date, m.title, m.method, m.changed]) expect(f.tr && f.en).toBeTruthy();
  });
  it("uses only known part kinds", () => {
    const ids = new Set(PART_KINDS.map((k) => k.id));
    for (const m of MAKING) expect(ids.has(m.part)).toBe(true);
  });
  it("maps only real stations to real entries", () => {
    const ids = new Set(STATIONS.map((s) => s.id));
    for (const [id, list] of Object.entries(STATION_MAKING)) {
      expect(ids.has(id), id).toBe(true);
      for (const i of list) expect(MAKING[i], `${id}:${i}`).toBeDefined();
    }
  });
});
