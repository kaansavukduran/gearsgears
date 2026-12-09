// Basılı sayfa için durağan 3B figür ve parça listesi. Canlı figürle aynı model.
import { figureSvg } from "../../kit/iso-kit";
import { t } from "../i18n";
import type { Key } from "../i18n";
import { presetFor } from "../engine/presets";
import { solve } from "../engine/solve";
import { pitchRadius, type Element } from "../engine/model";
import { buildIsoMachine } from "./iso-machine";
import { buildIsoSimple } from "./iso-simple";
import { paramsOf, LOAD_N } from "../widgets/simple";
import { readoutOf } from "./mount-iso";

const STILL_T = 1.35;

function partName(e: Element) {
  const name = t(`part.${e.kind}` as Key);
  if (e.kind === "gear") return `${name} · ${e.teeth} ${t("mk.teethWord")} · ⌀ ${(2 * pitchRadius(e.teeth!)).toFixed(0)} mm`;
  if (e.kind === "pulley" || e.kind === "drum") return `${name} · r ${e.radius ?? 20} mm`;
  if (e.kind === "arm" || e.kind === "rack") return `${name} · ${e.length ?? (e.kind === "arm" ? 40 : 120)} mm`;
  if (e.kind === "escapement" || e.kind === "ratchet") return `${name} · ${e.teeth ?? (e.kind === "ratchet" ? 12 : 30)} ${t("mk.teethWord")}`;
  return name;
}

export function stillOf(station: string, label: string): { svg: string; parts: string[]; readout: string } | null {
  const fig = presetFor(station);
  if (!fig) return null;
  if (fig.kind === "machine") {
    const iso = buildIsoMachine(fig.machine, 640, 400);
    const s = solve(fig.machine);
    const counts = new Map<string, number>();
    for (const e of fig.machine.elements) {
      const k = partName(e);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const parts = [...counts].map(([k, n]) => (n > 1 ? `${n} × ${k}` : k));
    if (fig.machine.belts.length) parts.push(`${fig.machine.belts.length} × ${t("part.belt" as Key)}`);
    return {
      svg: figureSvg({ width: iso.width, height: iso.height, label, body: `<g>${iso.base}</g><g>${iso.frame(s, STILL_T)}</g>` }),
      parts,
      readout: readoutOf(fig.machine, STILL_T, s),
    };
  }
  const iso = buildIsoSimple(fig.simple, LOAD_N, 640, 340);
  const params = paramsOf(fig.simple);
  const vals = Object.fromEntries(params.map((p) => [p.key, p.value]));
  return {
    svg: figureSvg({ width: iso.width, height: iso.height, label, body: `<g>${iso.base}</g><g>${iso.frame(vals, { phase: 0.6, angle: 0.5, strokeT: 0.18 })}</g>` }),
    parts: params.map((p) => `${t(p.label)} · ${p.value} ${p.unit}`.trim()),
    readout: "",
  };
}
