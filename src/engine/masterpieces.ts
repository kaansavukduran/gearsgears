// Başyapıt modelleri: Pascaline elde zinciri, Fark Makinesi, disk-tekerlek integratör,
// güneyi gösteren araba diferansiyeli, Antikythera takvim döngüleri. DOM kullanmaz; test edilir.

/* ---------- Pascaline ---------- */

/** Bir diş ilerlemesinden sonraki durum. digits[0] = birler. carryFrom: elde kolu düşen hane. */
export type CarryStep = { digits: number[]; carryFrom: number | null };

/**
 * `place` hanesine `amount` diş ekler. Her diş tek tek ilerler.
 * Bir çark 9'dan 0'a geçince elde kolu (sautoir) düşer ve bir üst haneyi 1 ilerletir.
 * En üst haneden taşan elde kaybolur (makine sıfıra döner).
 */
export function pascalAdd(digits: number[], place: number, amount: number): CarryStep[] {
  const d = [...digits];
  const steps: CarryStep[] = [];
  for (let k = 0; k < amount; k++) {
    let i = place;
    d[i] = (d[i]! + 1) % 10;
    steps.push({ digits: [...d], carryFrom: null });
    while (d[i] === 0 && i + 1 < d.length) {
      d[i + 1] = (d[i + 1]! + 1) % 10;
      steps.push({ digits: [...d], carryFrom: i });
      i++;
    }
  }
  return steps;
}

export const digitsValue = (d: number[]) => d.reduceRight((acc, x) => acc * 10 + x, 0);
export const toDigits = (n: number, len: number) => Array.from({ length: len }, (_, i) => Math.floor(n / 10 ** i) % 10);
/** 9'a tümleyen: çıkarma penceresinde görünen sayı. */
export const ninesComplement = (d: number[]) => d.map((x) => 9 - x);

/* ---------- Fark Makinesi ---------- */

/** f(x0), Δf, Δ²f, … Δⁿf: makinenin başlangıç ayarı. */
export function diffColumns(f: (x: number) => number, order: number, x0 = 0): number[] {
  let row = Array.from({ length: order + 1 }, (_, i) => f(x0 + i));
  const cols: number[] = [];
  for (let k = 0; k <= order; k++) {
    cols.push(row[0]!);
    row = row.slice(1).map((v, i) => v - row[i]!);
  }
  return cols;
}

/** Bir krank turu: her sütun, sağındaki sütunun eski değerini toplar. Son sütun sabit kalır. */
export const diffStep = (cols: number[]) => cols.map((v, i) => (i + 1 < cols.length ? v + cols[i + 1]! : v));

export const POLYS = {
  square: { order: 2, f: (x: number) => x * x, label: "x²" },
  cube: { order: 3, f: (x: number) => x * x * x, label: "x³" },
  euler: { order: 2, f: (x: number) => x * x + x + 41, label: "x² + x + 41" },
} as const;
export type PolyId = keyof typeof POLYS;

/* ---------- Disk-tekerlek integratör ---------- */

export type IntegratorMode = "decay" | "oscillator";

/**
 * Bir integratör: disk dx döner, tekerlek merkezden r uzakta durur, tekerlek dönmesi = r·dx.
 * decay: y' = −y. Tekerlek konumu y'dir; çıkış eksi işaretle geri beslenir.
 * oscillator: y'' = −y. İki integratör zinciri.
 */
export function integrate(mode: IntegratorMode, xEnd: number, dx = 0.002) {
  const pts: { x: number; y: number }[] = [];
  let y = 1;
  let v = 0;
  let x = 0;
  pts.push({ x, y });
  while (x < xEnd - 1e-12) {
    if (mode === "decay") {
      y += -y * dx;
    } else {
      v += -y * dx; // birinci integratör: tekerlek konumu y, çıkış v
      y += v * dx; // ikinci integratör: tekerlek konumu v, çıkış y
    }
    x += dx;
    pts.push({ x, y });
  }
  return pts;
}

export const exactOf = (mode: IntegratorMode, x: number) => (mode === "decay" ? Math.exp(-x) : Math.cos(x));

/* ---------- Güneyi gösteren araba ---------- */

export type Pose = { x: number; y: number; heading: number; pointer: number };

/**
 * Araba, iki tekerleğin aldığı yol farkıyla döner: dθ = (sR − sL) / W.
 * Diferansiyel figürü arabaya göre k·(sL − sR)/W kadar çevirir. k = 1 ise figür hep aynı yönü gösterir.
 * `steer`: −1 (sola) … +1 (sağa). Ekranda y aşağı doğrudur.
 */
export function chariotStep(p: Pose, ds: number, steer: number, track: number, k = 1): Pose {
  const dTheta = (steer * ds * 2) / track;
  const sL = ds + (dTheta * track) / 2;
  const sR = ds - (dTheta * track) / 2;
  const turn = (sL - sR) / track; // sağa dönüş pozitif
  const heading = p.heading + turn;
  const mid = p.heading + turn / 2;
  return {
    x: p.x + Math.cos(mid) * ds,
    y: p.y + Math.sin(mid) * ds,
    heading,
    pointer: p.pointer - k * turn,
  };
}

/** Figürün dünyaya göre yönü. */
export const pointerWorld = (p: Pose) => p.heading + p.pointer;

/* ---------- Antikythera ---------- */

/** Metonik döngü: 19 yıl = 235 kavuşum ayı = 254 yıldız ayı. Ay dişli dizisi: 64/38 · 48/24 · 127/32 = 254/19. */
export const MOON_TRAIN = [64 / 38, 48 / 24, 127 / 32];
export const MOON_PER_YEAR = MOON_TRAIN.reduce((a, b) => a * b, 1);
export const MONTHS_PER_YEAR = 235 / 19;
/** Saros: 223 kavuşum ayı ≈ 242 düğüm ayı. Model bu oranı tam alır. */
export const DRACONIC_PER_MONTH = 242 / 223;
/**
 * Tutulma olasılığı (EP) sınırları, düğüme açısal uzaklık. Kadran fiziksel sınırları değil, Babil EP şemasını
 * izler: her tutulma mevsiminde bir ay EP'si, güneş EP'leri bunların alt kümesi (Freeth 2014, PMC4116162).
 * Güneş sınırı kadran sayısına göre seçildi: kadranda 51 glif (38 ay, 28 güneş); model 51 glif (38 ay, 27 güneş).
 */
const SOLAR_LIMIT = (11 * Math.PI) / 180;
/** Ardışık dolunaylar düğüme göre π(D−1) ≈ 30.7° kayar; yarısı sınır olunca her mevsimde tam bir ay EP'si olur. */
const LUNAR_LIMIT = Math.PI * (DRACONIC_PER_MONTH - 1);
/**
 * Dönem (epoch): Freeth 2014, PLOS ONE 9(7): e103275 (PMC4116162): "FM1 at -204 May-12" (MÖ 205),
 * eşleme tutulmaları "total lunar eclipse of -207 Feb-16" ve "partial solar eclipse of -206 Jul-17".
 * Burada ay 0'ın dolunayı FM1'dir. -207 Şub 16, FM1'den 40 kavuşum ayı öncedir (−39.97).
 * Düğüm evresi bu ay tutulmasına eşlenir: ay −40'ın dolunayı düğüm üstünde. Güneş tutulması (ay −22'nin
 * yeni ayı, −22.50) modelden kendiliğinden çıkar; testte doğrulanır.
 */
const NODE0 = (((79 * Math.PI * DRACONIC_PER_MONTH) % Math.PI) + Math.PI) % Math.PI;
/** Ortalama kavuşum ayı, gün. */
export const SYNODIC_DAYS = 29.530588853;
/** FM1: -204 Mayıs 12 (Jülyen takvimi, astronomik yıl), Jülyen gün sayısı (öğlen değil, gün başı). */
export const SAROS_FM1_JD = julianDay(-204, 5, 12);

/** Jülyen takviminden (astronomik yıl: 0 = MÖ 1) Jülyen gün sayısı. */
export function julianDay(y: number, m: number, d: number): number {
  if (m <= 2) { y -= 1; m += 12; }
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d - 1524.5;
}
/** Jülyen gün sayısından Jülyen takvimi tarihi (astronomik yıl). */
export function julianDate(jd: number): { y: number; m: number; d: number } {
  const z = Math.floor(jd + 0.5);
  const b = z + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const dd = Math.floor(365.25 * c);
  const e = Math.floor((b - dd) / 30.6001);
  const d = b - dd - Math.floor(30.6001 * e);
  const m = e < 14 ? e - 1 : e - 13;
  return { y: m > 2 ? c - 4716 : c - 4715, m, d };
}
/** Kadran ayı k'nın dolunay tarihi (yaklaşık, ortalama ay ile; ±1 gün). */
export const sarosMonthDate = (k: number) => julianDate(SAROS_FM1_JD + k * SYNODIC_DAYS);

/** Bir ay (lunation) içindeki tutulma olasılığı: yeni ayda Güneş, dolunayda Ay tutulması. */
export function eclipseAt(month: number): { solar: boolean; lunar: boolean } {
  const near = (f: number, lim: number) => {
    const m = ((f % Math.PI) + Math.PI) % Math.PI;
    return Math.min(m, Math.PI - m) < lim;
  };
  const fNew = 2 * Math.PI * month * DRACONIC_PER_MONTH + NODE0;
  const fFull = fNew + Math.PI * DRACONIC_PER_MONTH;
  return { solar: near(fNew, SOLAR_LIMIT), lunar: near(fFull, LUNAR_LIMIT) };
}

/**
 * Saros kadranı ayı m (0 tabanlı; glif numarası m + 1). Freeth'e göre kadran ayı dolunayla başlar (FM1):
 * ay tutulması m'nin dolunayında, güneş tutulması ondan sonraki yeni ayda (modelde m + 1'in yeni ayı).
 */
export const sarosGlyph = (m: number) => ({ lunar: eclipseAt(m).lunar, solar: eclipseAt(m + 1).solar });

/** Yıl cinsinden girişten kadran değerleri. */
export function antikytheraAt(years: number) {
  const months = years * MONTHS_PER_YEAR;
  const m = Math.floor(months + 1e-9);
  return {
    sun: 2 * Math.PI * years,
    moon: 2 * Math.PI * years * MOON_PER_YEAR,
    phase: months - Math.floor(months), // 0 yeni ay, 0.5 dolunay
    month: m,
    metonic: ((m % 235) + 235) % 235,
    saros: ((m % 223) + 223) % 223,
    exeligmos: ((Math.floor(m / 223) % 3) + 3) % 3,
  };
}

/* ---------- Fuze ---------- */

/** Yay torku (göreli): u = gevşeme oranı 0 (tam kurulu) … 1. Basit doğrusal model. */
export const springTorque = (u: number) => 1 - 0.5 * u;
/** Fuze yarıçapı: zincir kuvveti azaldıkça kol uzar. Çıkış torku = kuvvet × yarıçap sabit kalır. */
export const fuseeRadius = (u: number, rMin = 1) => rMin / springTorque(u);
/** Çıkış torku (göreli). Fuze yoksa yarıçap sabit rMin. */
export const fuseeOutput = (u: number, withFusee: boolean) => springTorque(u) * (withFusee ? fuseeRadius(u) : 1);

/* ---------- Kademeli tambur ---------- */

/** Tamburda 9 diş vardır, boyları farklıdır. Pinyon k konumunda durursa bir tur k dişe değer: k ekler. */
export const drumTeethEngaged = (k: number) => Math.max(0, Math.min(9, Math.round(k)));

/** n × m: çarpanın her hanesi için taşıyıcı kaydırılır ve o hane kadar krank çevrilir. */
export function multiplyPlan(n: number, m: number) {
  const plan: { shift: number; turns: number }[] = [];
  let result = 0;
  let turns = 0;
  String(m).split("").reverse().forEach((ch, shift) => {
    const k = Number(ch);
    if (k) plan.push({ shift, turns: k });
    result += n * k * 10 ** shift;
    turns += k;
  });
  return { plan, result, turns };
}

/* ---------- Delikli kart / pimli silindir ---------- */

/** Kart satırı: true = delik. Delik olan kanca ipliği kaldırır: çözgü (warp) üstte görünür. */
export function weave(cards: boolean[][], repeatX = 1) {
  return cards.map((row) => Array.from({ length: row.length * repeatX }, (_, i) => row[i % row.length]!));
}

export const CARD_PRESETS: Record<string, boolean[][]> = {
  plain: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (r + c) % 2 === 0)),
  twill: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (c - r + 8) % 4 < 2)),
  diamond: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => Math.abs(c - 3.5) + Math.abs(r - 3.5) < 3.5 && Math.abs(c - 3.5) + Math.abs(r - 3.5) > 1.5)),
};

/* ---------- Gelgit makinesi: sinüs toplamı ---------- */

/** Gelgit bileşenleri: periyot saat cinsinden. Genlikler örnek bir liman içindir (ASSUMED). */
export const TIDE = [
  { id: "M2", period: 12.4206, amp: 1.0 },
  { id: "S2", period: 12.0, amp: 0.46 },
  { id: "N2", period: 12.6583, amp: 0.19 },
  { id: "K1", period: 23.9345, amp: 0.4 },
  { id: "O1", period: 25.8193, amp: 0.3 },
] as const;

/** Her makara cos(2πt/T) kadar iner-çıkar; ip hepsini toplar. */
export const tideLevel = (tHours: number, amps: number[]) =>
  TIDE.reduce((acc, c, i) => acc + (amps[i] ?? 0) * Math.cos((2 * Math.PI * tHours) / c.period), 0);

/** İki bileşenin vuru periyodu (saat): M2 + S2 → kocakarı (spring) ve ölü (neap) gelgit döngüsü. */
export const beatPeriod = (a: number, b: number) => 1 / Math.abs(1 / a - 1 / b);
