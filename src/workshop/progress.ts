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

// ---------- Yedek kodu ----------
// Biçim: "GG1-" + istasyon bit maskesi (bit n-1 = istasyon n), 36 tabanında + 1 denetim karakteri.
const B36 = "0123456789abcdefghijklmnopqrstuvwxyz";
// Konum ağırlıklı toplam: tek karakter hatası ve yer değiştirmelerin çoğu yakalanır.
const check = (body: string) => B36[[...body].reduce((a, c, i) => a + (i + 1) * (B36.indexOf(c) + 1), 0) % 37 % 36]!;

export function encodeProgress(done: Iterable<string>): string {
  let mask = 0n;
  for (const id of done) {
    const n = stationById(id)?.n;
    if (n) mask |= 1n << BigInt(n - 1);
  }
  const body = mask.toString(36);
  return `GG1-${body}${check(body)}`;
}

/** Geçersiz kodda null döner. */
export function decodeProgress(code: string, ids: readonly string[]): Set<string> | null {
  const m = /^GG1-([0-9a-z]+)$/.exec(code.trim().toLowerCase().replace(/^gg1-/, "GG1-"));
  if (!m) return null;
  const raw = m[1]!;
  const body = raw.slice(0, -1);
  if (!body || check(body) !== raw.slice(-1)) return null;
  let mask = 0n;
  for (const c of body) mask = mask * 36n + BigInt(B36.indexOf(c));
  if (mask >> BigInt(ids.length) !== 0n) return null; // bilinmeyen istasyon biti
  const out = new Set<string>();
  ids.forEach((id, i) => { if ((mask >> BigInt(i)) & 1n) out.add(id); });
  return out;
}

export function setDone(s: Set<string>) {
  localStorage.setItem(KEY, JSON.stringify([...s]));
}
