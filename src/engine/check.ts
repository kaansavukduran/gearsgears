// Görev denetimi. Her görev, atölyedeki makineyi modelden okur ve sonucu verir.
import type { Machine } from "./model";
import { type Solution, counterValue } from "./solve";

export type TaskCheck =
  | { kind: "ratio"; value: number; same: boolean }
  | { kind: "counter"; value: number }
  | { kind: "linear"; perTurn: number }
  | { kind: "lift"; advantage: number }
  | { kind: "steps"; perTurn: number }
  | { kind: "jam" }
  | { kind: "free" };

export interface CheckResult {
  ok: boolean;
  /** Ölçülen değer (gösterim için), yoksa null. */
  measured: number | null;
  /** Neden geçmedi: anahtar (i18n). */
  reason?: "no-driver" | "no-output" | "jammed" | "wrong-value" | "wrong-direction" | "widget";
}

const near = (a: number, b: number, rel = 0.02) => Math.abs(a - b) <= Math.max(1e-6, rel * Math.abs(b));

export function driverPeriod(m: Machine, s: Solution): number | null {
  const d = s.driverAxle;
  if (!d) return null;
  const w = s.omega(d, 0.5);
  const axle = m.axles.find((a) => a.id === d)!;
  if (axle.driver?.kind === "escapement") {
    // eşapman: bir tur = 2 · diş sayısı vuruş
    const beat = Math.PI / axle.driver.teeth;
    const rate = (s.angle(d, 100) - s.angle(d, 0)) / 100;
    return rate > 0 ? (2 * Math.PI) / rate : (beat ? null : null);
  }
  return Math.abs(w) > 1e-9 ? (2 * Math.PI) / Math.abs(w) : null;
}

export function check(task: TaskCheck, m: Machine, s: Solution, t: number): CheckResult {
  if (task.kind === "free") return { ok: true, measured: null };
  if (task.kind === "lift") return { ok: false, measured: null, reason: "widget" };
  if (task.kind === "jam") return { ok: s.jams.length > 0, measured: s.jams.length };
  const d = s.driverAxle;
  if (!d) return { ok: false, measured: null, reason: "no-driver" };
  if (s.jammed(d)) return { ok: false, measured: null, reason: "jammed" };
  const T = driverPeriod(m, s);
  if (!T) return { ok: false, measured: null, reason: "no-driver" };
  const out = m.axles.find((a) => a.output);
  const dTurn = s.angle(d, T) - s.angle(d, 0);

  if (task.kind === "counter") {
    const v = counterValue(m, s, t).value;
    return { ok: v === task.value, measured: v, reason: v === task.value ? undefined : "wrong-value" };
  }
  if (task.kind === "linear") {
    const moving = m.elements.filter((e) => e.kind === "rack" || e.kind === "drum");
    let best: number | null = null;
    for (const e of moving) {
      const ds = Math.abs(s.linear(e.id, T) - s.linear(e.id, 0));
      if (best === null || Math.abs(ds - task.perTurn) < Math.abs(best - task.perTurn)) best = ds;
    }
    if (best === null) return { ok: false, measured: null, reason: "no-output" };
    return { ok: near(best, task.perTurn), measured: best, reason: near(best, task.perTurn) ? undefined : "wrong-value" };
  }
  if (task.kind === "steps") {
    const axle = m.axles.find((a) => a.id === d)!;
    if (axle.driver?.kind === "escapement") {
      const v = axle.driver.teeth;
      return { ok: v === task.perTurn, measured: v, reason: v === task.perTurn ? undefined : "wrong-value" };
    }
    if (!out) return { ok: false, measured: null, reason: "no-output" };
    const N = 720;
    let steps = 0;
    let movingPrev = false;
    for (let i = 0; i <= N; i++) {
      const tt = (i / N) * T;
      const mv = Math.abs(s.omega(out.id, tt)) > 1e-4;
      if (mv && !movingPrev) steps++;
      movingPrev = mv;
    }
    // sürekli hareket (adımsız) 0 sayılır
    const continuous = Array.from({ length: 24 }, (_, i) => Math.abs(s.omega(out.id, ((i + 0.5) / 24) * T)) > 1e-4).every(Boolean);
    const v = continuous ? 0 : steps;
    return { ok: v === task.perTurn, measured: v, reason: v === task.perTurn ? undefined : "wrong-value" };
  }
  // ratio
  if (!out) return { ok: false, measured: null, reason: "no-output" };
  if (s.jammed(out.id)) return { ok: false, measured: null, reason: "jammed" };
  const r = (s.angle(out.id, T) - s.angle(out.id, 0)) / dTurn;
  const sameDir = r > 0;
  if (!near(Math.abs(r), task.value)) return { ok: false, measured: r, reason: "wrong-value" };
  if (sameDir !== task.same) return { ok: false, measured: r, reason: "wrong-direction" };
  return { ok: true, measured: r };
}
