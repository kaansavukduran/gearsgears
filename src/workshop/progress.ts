// İlerleme: tamamlanan istasyonlar ve açılan atölye parçaları (localStorage).
import type { ElementKind } from "../engine/model";
import { stationById } from "../data/stations";

const KEY = "gearsgears.done";

/** Hangi parça hangi istasyon tamamlanınca açılır. Listede olmayanlar baştan açıktır. */
export const PART_UNLOCK: Partial<Record<ElementKind, string>> = {
  arm: "lever",
  pulley: "bow-drill",
  drum: "windlass",
  gear: "first-gears",
  rack: "ctesibius",
  cam: "trip-hammer",
  worm: "odometer",
  ratchet: "al-jazari",
  escapement: "verge-clock",
  "geneva-drive": "geneva",
  "geneva-wheel": "geneva",
  counter: "schickard",
};

export function doneSet(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function markDone(station: string) {
  const s = doneSet();
  s.add(station);
  localStorage.setItem(KEY, JSON.stringify([...s]));
}

export function isDone(station: string) {
  return doneSet().has(station);
}

/** Parça açık mı: istasyonu tamamlandıysa veya şu anki görev istasyonu o istasyondan sonra/aynıysa. */
export function isUnlocked(kind: ElementKind, currentStation?: string) {
  const st = PART_UNLOCK[kind];
  if (!st || doneSet().has(st)) return true;
  if (!currentStation) return false;
  const a = stationById(st)?.n ?? 99;
  const b = stationById(currentStation)?.n ?? 0;
  return a <= b;
}
