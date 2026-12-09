import { describe, expect, it } from "vitest";
import { CONTENT } from "../src/content";
import { STATIONS } from "../src/data/stations";
import { presetFor } from "../src/engine/presets";
import { solve } from "../src/engine/solve";

describe("station content", () => {
  it("exists for every station in both languages", () => {
    for (const s of STATIONS) {
      const c = CONTENT[s.id];
      expect(c, s.id).toBeDefined();
      for (const f of [c!.context, c!.code, ...c!.how]) {
        expect(f.tr, s.id).toBeTruthy();
        expect(f.en, s.id).toBeTruthy();
      }
      expect(c!.how.length).toBeGreaterThanOrEqual(3);
      if (c!.task) for (const f of [c!.task.goal, c!.task.hint]) expect(f.tr && f.en, s.id).toBeTruthy();
    }
  });
  it("keeps sentences short (≤ 30 words) in context", () => {
    for (const s of STATIONS) {
      for (const lang of ["tr", "en"] as const) {
        for (const sent of CONTENT[s.id]!.context[lang].split(/(?<=[.!?])\s+/)) {
          expect(sent.split(/\s+/).length, `${s.id}/${lang}: ${sent}`).toBeLessThanOrEqual(30);
        }
      }
    }
  });
});

describe("presets", () => {
  it("every station has a figure and machine presets run without jams", () => {
    for (const s of STATIONS) {
      const f = presetFor(s.id);
      expect(f, s.id).not.toBeNull();
      if (f?.kind === "machine") expect(solve(f.machine).jams, s.id).toEqual([]);
    }
  });
});
