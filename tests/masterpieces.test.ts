import { describe, it, expect } from "vitest";
import {
  pascalAdd, digitsValue, toDigits, ninesComplement,
  diffColumns, diffStep, POLYS,
  integrate, exactOf,
  chariotStep, pointerWorld, type Pose,
  MOON_PER_YEAR, antikytheraAt, eclipseAt, sarosGlyph, sarosMonthDate, julianDate, SAROS_FM1_JD, SYNODIC_DAYS,
} from "../src/engine/masterpieces";

describe("Pascaline", () => {
  it("999 + 1 = 1000, elde zinciri birler→onlar→yüzler", () => {
    const steps = pascalAdd(toDigits(999, 4), 0, 1);
    expect(digitsValue(steps.at(-1)!.digits)).toBe(1000);
    expect(steps.map((s) => s.carryFrom)).toEqual([null, 0, 1, 2]);
  });
  it("toplama doğru, taşma sıfıra döner", () => {
    for (const [a, p, n] of [[123, 0, 9], [47, 1, 5], [9990, 0, 7]] as const) {
      const steps = pascalAdd(toDigits(a, 4), p, n);
      expect(digitsValue(steps.at(-1)!.digits)).toBe((a + n * 10 ** p) % 10000);
    }
  });
  it("9'a tümleyen", () => {
    expect(digitsValue(ninesComplement(toDigits(1234, 4)))).toBe(8765);
  });
});

describe("Fark Makinesi", () => {
  for (const id of Object.keys(POLYS) as (keyof typeof POLYS)[]) {
    it(`${POLYS[id].label} tablosu yalnız toplama ile doğru`, () => {
      const { f, order } = POLYS[id];
      let cols = diffColumns(f, order);
      for (let x = 0; x < 30; x++) {
        expect(cols[0]).toBe(f(x));
        cols = diffStep(cols);
      }
    });
  }
  it("x² sütunları 0, 1, 2", () => expect(diffColumns(POLYS.square.f, 2)).toEqual([0, 1, 2]));
});

describe("İntegratör", () => {
  it("y' = −y, y(1) ≈ e⁻¹", () => {
    const pts = integrate("decay", 1, 0.0005);
    expect(Math.abs(pts.at(-1)!.y - exactOf("decay", 1))).toBeLessThan(0.001);
  });
  it("y'' = −y, y(π) ≈ −1", () => {
    const pts = integrate("oscillator", Math.PI, 0.0005);
    expect(Math.abs(pts.at(-1)!.y + 1)).toBeLessThan(0.005);
  });
});

describe("Güneyi gösteren araba", () => {
  const run = (k: number) => {
    let p: Pose = { x: 0, y: 0, heading: 0, pointer: Math.PI / 2 };
    const start = pointerWorld(p);
    for (let i = 0; i < 2000; i++) p = chariotStep(p, 0.5, Math.sin(i / 70), 40, k);
    return { p, drift: pointerWorld(p) - start };
  };
  it("k = 1: figür dünyaya göre sabit, araba dönüyor", () => {
    const { p, drift } = run(1);
    expect(Math.abs(drift)).toBeLessThan(1e-9);
    expect(Math.abs(p.heading)).toBeGreaterThan(0.1);
  });
  it("k ≠ 1: figür kayar", () => expect(Math.abs(run(1.05).drift)).toBeGreaterThan(0.01));
});

describe("Antikythera", () => {
  it("ay dizisi 254/19", () => expect(MOON_PER_YEAR).toBeCloseTo(254 / 19, 12));
  it("19 yıl sonra Metonik kadran başa döner", () => {
    expect(antikytheraAt(19.0001).metonic).toBe(0);
    expect(antikytheraAt(19.0001).month).toBe(235);
  });
  it("Saros: tutulma deseni 223 ayda bir tekrar eder", () => {
    for (let m = 0; m < 223; m++) expect(eclipseAt(m)).toEqual(eclipseAt(m + 223));
  });
  it("bir Saros'ta makul sayıda tutulma", () => {
    let n = 0;
    for (let m = 0; m < 223; m++) n += Number(eclipseAt(m).solar) + Number(eclipseAt(m).lunar);
    expect(n).toBeGreaterThan(50);
    expect(n).toBeLessThan(90);
  });
});

import { fuseeOutput, fuseeRadius } from "../src/engine/masterpieces";
describe("Fuze", () => {
  it("fuze ile çıkış torku sabit, fuze olmadan yarıya düşer", () => {
    for (const u of [0, 0.25, 0.5, 1]) expect(fuseeOutput(u, true)).toBeCloseTo(1, 12);
    expect(fuseeOutput(1, false)).toBeCloseTo(0.5, 12);
    expect(fuseeRadius(1)).toBeCloseTo(2, 12);
  });
});

import { multiplyPlan, weave, CARD_PRESETS } from "../src/engine/masterpieces";
describe("Kademeli tambur", () => {
  it("çarpma = kaydır + tekrarlı toplama", () => {
    for (const [n, m] of [[23, 4], [125, 37], [999, 909]]) {
      const r = multiplyPlan(n, m);
      expect(r.result).toBe(n * m);
      expect(r.turns).toBe(String(m).split("").reduce((a, c) => a + Number(c), 0));
    }
  });
});
describe("Delikli kart", () => {
  it("dokuma deseni kartı tekrarlar", () => {
    const w = weave(CARD_PRESETS.twill!, 3);
    expect(w[0]!.length).toBe(24);
    expect(w[2]![9]).toBe(CARD_PRESETS.twill![2]![1]);
  });
});

import { TIDE, tideLevel, beatPeriod } from "../src/engine/masterpieces";
describe("Gelgit makinesi", () => {
  it("tek bileşen kendi periyodunda tekrar eder", () => {
    const a = [1, 0, 0, 0, 0];
    expect(tideLevel(3, a)).toBeCloseTo(tideLevel(3 + TIDE[0].period, a), 9);
  });
  it("M2 + S2 vurusu ≈ 14.77 gün", () => expect(beatPeriod(12.4206, 12) / 24).toBeCloseTo(14.77, 2));
});

describe("Antikythera dönemi (Freeth 2014, PMC4116162)", () => {
  it("FM1 = -204 Mayıs 12 (MÖ 205)", () => {
    expect(sarosMonthDate(0)).toEqual({ y: -204, m: 5, d: 12 });
  });
  it("eşleme ay tutulması: -207 Şubat 16, kadrandan 40 ay önce", () => {
    const d = sarosMonthDate(-40);
    expect([d.y, d.m]).toEqual([-207, 2]);
    expect(Math.abs(d.d - 16)).toBeLessThanOrEqual(1);
    expect(eclipseAt(-40).lunar).toBe(true);
  });
  it("model, ayarlanmadan -206 Temmuz 17 güneş tutulmasını öngörür (ay −22)", () => {
    const t = SAROS_FM1_JD - 22 * SYNODIC_DAYS - SYNODIC_DAYS / 2; // ay −22'nin yeni ayı
    const d = julianDate(t);
    expect([d.y, d.m]).toEqual([-206, 7]);
    expect(Math.abs(d.d - 17)).toBeLessThanOrEqual(1);
    expect(eclipseAt(-22).solar).toBe(true);
  });
});

describe("Saros kadranı glifleri (Freeth 2014, PMC4116162)", () => {
  const cells = Array.from({ length: 223 }, (_, m) => sarosGlyph(m));
  it("kaynaktaki glifler: 13 Η, 78 Η, 137 Σ, 149 Σ", () => {
    expect(cells[12]!.solar).toBe(true);
    expect(cells[77]!.solar).toBe(true);
    expect(cells[136]!.lunar).toBe(true);
    expect(cells[148]!.lunar).toBe(true);
  });
  it("sayılar kadrana yakın: 51 glif (38 Σ, 28 Η)", () => {
    const g = cells.filter((c) => c.lunar || c.solar).length;
    const l = cells.filter((c) => c.lunar).length;
    const h = cells.filter((c) => c.solar).length;
    expect(g).toBe(51);
    expect(Math.abs(l - 38)).toBeLessThanOrEqual(1);
    expect(Math.abs(h - 28)).toBeLessThanOrEqual(1);
  });
  it("ay EP'leri 6 ay arayla, arada 5 aylık atlamalar (Babil şeması)", () => {
    const lunar = cells.map((c, i) => (c.lunar ? i : -1)).filter((i) => i >= 0);
    const gaps = new Set(lunar.slice(1).map((v, i) => v - lunar[i]!));
    expect([...gaps].sort()).toEqual([5, 6]);
  });
});
