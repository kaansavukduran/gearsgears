// Zaman çizgisi verisi. Tarihler Faz 0'da kaynakla doğrulanır.
// status: "ASSUMED" = kaynak bulunamadı · "SOURCED" = aramada kaynak bulundu, tam metin henüz okunmadı · "DISPUTED" = tartışmalı.

export type Lang = "tr" | "en";
export type L = Record<Lang, string>;
export type Status = "ASSUMED" | "SOURCED" | "DISPUTED";

export interface Era {
  id: number;
  name: L;
  span: L;
}

export interface Station {
  id: string;
  n: number;
  era: number;
  name: L;
  date: L;
  place: L;
  mechanism: L;
  code: L;
  part: L | null;
  status: Status;
}

const l = (tr: string, en: string): L => ({ tr, en });

export const ERAS: Era[] = [
  { id: 1, name: l("Basit makineler", "Simple machines"), span: l("Tarih öncesi – MÖ 1. bin", "Prehistory – 1st millennium BC") },
  { id: 2, name: l("Helenistik mühendislik ve dişlinin doğuşu", "Hellenistic engineering and the birth of the gear"), span: l("MÖ 3. yy – MS 1. yy", "3rd c. BC – 1st c. AD") },
  { id: 3, name: l("Doğu, İslam dünyası ve Ortaçağ", "The East, the Islamic world and the Middle Ages"), span: l("MS 3. yy – 1300", "3rd c. AD – 1300") },
  { id: 4, name: l("Saat ve ilk hesap makineleri", "Clocks and the first calculators"), span: l("1300 – 1650", "1300 – 1650") },
  { id: 5, name: l("Hassasiyet ve hesap", "Precision and calculation"), span: l("1650 – 1850", "1650 – 1850") },
  { id: 6, name: l("Analog hesabın zirvesi", "The peak of analog computing"), span: l("1850 – 1950", "1850 – 1950") },
];

export const STATIONS: Station[] = [
  { id: "lever", n: 1, era: 1, name: l("Kaldıraç", "Lever"), date: l("Tarih öncesi", "Prehistory"), place: l("Her yerde", "Everywhere"), mechanism: l("Moment: kuvvet × kol", "Moment: force × arm"), code: l("Çarpma", "Multiplication"), part: l("Kaldıraç, destek", "Lever, fulcrum"), status: "SOURCED" },
  { id: "wedge", n: 2, era: 1, name: l("Kama ve eğik düzlem", "Wedge and inclined plane"), date: l("Tarih öncesi", "Prehistory"), place: l("Her yerde", "Everywhere"), mechanism: l("Kuvvet yönünü değiştirme", "Changing the direction of force"), code: l("Dönüştürme fonksiyonu", "Transform function"), part: l("Rampa", "Ramp"), status: "SOURCED" },
  { id: "bow-drill", n: 3, era: 1, name: l("Yay matkabı", "Bow drill"), date: l("~MÖ 7000–5500 (Mehrgarh, dolaylı) veya MÖ 5.–4. binyıl (Pakistan)", "c. 7000–5500 BC (Mehrgarh, indirect) or 5th–4th millennium BC (Pakistan)"), place: l("Avrasya", "Eurasia"), mechanism: l("İleri-geri hareket → dönme", "Back-and-forth motion → rotation"), code: l("Giriş dönüştürücü", "Input converter"), part: l("İp, kayış", "Cord, belt"), status: "DISPUTED" },
  { id: "wheel", n: 4, era: 1, name: l("Tekerlek ve dingil", "Wheel and axle"), date: l("~MÖ 3500–3150", "c. 3500–3150 BC"), place: l("Mezopotamya veya Orta Avrupa (tartışmalı)", "Mesopotamia or Central Europe (disputed)"), mechanism: l("Dönme, çevre = 2πr", "Rotation, circumference = 2πr"), code: l("Birim çevirme", "Unit conversion"), part: l("Tekerlek, mil", "Wheel, axle"), status: "DISPUTED" },
  { id: "potters-wheel", n: 5, era: 1, name: l("Çömlekçi çarkı", "Potter's wheel"), date: l("Yavaş çark ~MÖ 4500–3500; hızlı çark MÖ 3. binyıl ortası–sonu", "Slow wheel c. 4500–3500 BC; fast wheel mid–late 3rd millennium BC"), place: l("Yakın Doğu (Mezopotamya, Mısır; tartışmalı)", "Near East (Mesopotamia, Egypt; disputed)"), mechanism: l("Volan, eylemsizlik", "Flywheel, inertia"), code: l("Durum (state) tutma", "Holding state"), part: l("Volan", "Flywheel"), status: "DISPUTED" },
  { id: "shaduf", n: 6, era: 1, name: l("Şaduf", "Shaduf"), date: l("~MÖ 2200 (Akad mührü)", "c. 2200 BC (Akkadian seal)"), place: l("Mezopotamya; Mısır'da MÖ 2000 sonrası", "Mesopotamia; Egypt after 2000 BC"), mechanism: l("Karşı ağırlık", "Counterweight"), code: l("Denge, varsayılan değer", "Balance, default value"), part: l("Ağırlık", "Weight"), status: "SOURCED" },
  { id: "pulley", n: 7, era: 1, name: l("Makara", "Pulley"), date: l("MÖ 2. binyıl başı (ilk kanıt)", "Early 2nd millennium BC (earliest evidence)"), place: l("Mısır (12. hanedan), Mezopotamya", "Egypt (12th Dynasty), Mesopotamia"), mechanism: l("Yön değiştirme; bileşik makara ile kuvvet kazancı", "Change of direction; force gain with a compound pulley"), code: l("Çarpan zinciri", "Chain of factors"), part: l("Makara", "Pulley"), status: "DISPUTED" },

  { id: "windlass", n: 8, era: 2, name: l("Bocurgat (ırgat)", "Windlass"), date: l("Antik", "Antiquity"), place: l("Akdeniz", "Mediterranean"), mechanism: l("Kol + dingil kazancı", "Crank + axle gain"), code: l("Ölçekleme", "Scaling"), part: l("Krank kolu", "Crank"), status: "SOURCED" },
  { id: "archimedes-screw", n: 9, era: 2, name: l("Arşimet vidası", "Archimedes' screw"), date: l("MÖ 3. yy", "3rd c. BC"), place: l("Sirakuza, İskenderiye", "Syracuse, Alexandria"), mechanism: l("Vida = sarmal eğik düzlem", "Screw = helical inclined plane"), code: l("Döngü (her tur bir adım)", "Loop (one step per turn)"), part: l("Vida", "Screw"), status: "DISPUTED" },
  { id: "ctesibius", n: 10, era: 2, name: l("Ktesibios su saati", "Ctesibius' water clock"), date: l("~MÖ 270", "c. 270 BC"), place: l("İskenderiye", "Alexandria"), mechanism: l("Kremayer-pinyon; şamandıra regülatörü", "Rack and pinion; float regulator"), code: l("Geri besleme döngüsü", "Feedback loop"), part: l("Kremayer", "Rack"), status: "SOURCED" },
  { id: "first-gears", n: 11, era: 2, name: l("İlk dişli çarklar", "The first gears"), date: l("MÖ 4.–3. yy", "4th–3rd c. BC"), place: l("Yunan dünyası", "Greek world"), mechanism: l("Çark çifti: oran ve ters yön", "Gear pair: ratio and reversed direction"), code: l("Çarpma, işaret değişimi", "Multiplication, sign change"), part: l("Düz çark, ara çark", "Spur gear, idler"), status: "SOURCED" },
  { id: "saqiya", n: 12, era: 2, name: l("Saqiya (dişli su dolabı)", "Saqiya (geared water wheel)"), date: l("MÖ 3. yy sonu (ilk yazılı kayıt)", "Late 3rd c. BC (first written record)"), place: l("Mısır, İran, Kuş veya Hindistan (tartışmalı)", "Egypt, Iran, Kush or India (disputed)"), mechanism: l("Dik açılı aktarım", "Right-angle drive"), code: l("Eksen = veri yolu değişimi", "Axis = change of data path"), part: l("Taç çark", "Crown gear"), status: "DISPUTED" },
  { id: "antikythera", n: 13, era: 2, name: l("Antikythera düzeneği", "Antikythera mechanism"), date: l("MÖ ~205–60 (yapım tarihi tartışmalı)", "c. 205–60 BC (date of making disputed)"), place: l("Yunan dünyası", "Greek world"), mechanism: l("Bileşik dizi, pim-yarık, takvim döngüleri", "Compound train, pin-and-slot, calendar cycles"), code: l("Takvim = çok haneli sayaç", "Calendar = multi-digit counter"), part: l("Bileşik mil", "Compound arbor"), status: "SOURCED" },
  { id: "water-mill", n: 14, era: 2, name: l("Vitruvius su değirmeni", "Vitruvian water mill"), date: l("MÖ ~40–10 (Vitruvius)", "c. 40–10 BC (Vitruvius)"), place: l("Roma", "Rome"), mechanism: l("Güç aktarımı, hız artırma", "Power transmission, speed increase"), code: l("Güç kaynağı + iletim", "Power source + transmission"), part: l("Su çarkı", "Water wheel"), status: "ASSUMED" },
  { id: "trip-hammer", n: 15, era: 2, name: l("Kamlı su çekici", "Cam-driven trip hammer"), date: l("~MS 20 (Huan Tan)", "c. AD 20 (Huan Tan)"), place: l("Han Çin", "Han China"), mechanism: l("Kam ve izleyici", "Cam and follower"), code: l("Arama tablosu", "Lookup table"), part: l("Kam", "Cam"), status: "DISPUTED" },
  { id: "odometer", n: 16, era: 2, name: l("Heron odometresi", "Hero's odometer"), date: l("MÖ 1. yy (Vitruvius), MS 1. yy (Heron)", "1st c. BC (Vitruvius), 1st c. AD (Hero)"), place: l("İskenderiye", "Alexandria"), mechanism: l("Sonsuz vida, büyük oran", "Worm gear, large ratio"), code: l("Sayaç + olay tetikleme", "Counter + event trigger"), part: l("Sonsuz vida", "Worm"), status: "SOURCED" },
  { id: "hero-cart", n: 17, era: 2, name: l("Heron'un programlanabilir arabası", "Hero's programmable cart"), date: l("MS 1. yy (~MS 62, tutulma ile tarihleme)", "1st c. AD (c. AD 62, dated by an eclipse)"), place: l("İskenderiye", "Alexandria"), mechanism: l("İp sarılı tambur, pimler", "Rope drum with pegs"), code: l("Sıralı program", "Sequential program"), part: l("Pimli tambur", "Pegged drum"), status: "SOURCED" },

  { id: "south-pointing", n: 18, era: 3, name: l("Güneyi gösteren araba", "South-pointing chariot"), date: l("MS 235 (Ma Jun); dişli yapısı modern yeniden yapım", "AD 235 (Ma Jun); the gearing is a modern reconstruction"), place: l("Çin", "China"), mechanism: l("Diferansiyel", "Differential"), code: l("a − b", "a − b"), part: l("Diferansiyel", "Differential"), status: "DISPUTED" },
  { id: "su-song", n: 19, era: 3, name: l("Su Song saat kulesi", "Su Song's clock tower"), date: l("1088 model, 1094 tamamlandı", "1088 model, completed 1094"), place: l("Kaifeng", "Kaifeng"), mechanism: l("Su ile çalışan eşapman", "Water-driven escapement"), code: l("Saat sinyali", "Clock signal"), part: l("Kepçeli çark", "Scoop wheel"), status: "SOURCED" },
  { id: "windmill", n: 20, era: 3, name: l("Yel değirmeni", "Post windmill"), date: l("1185 (ilk kayıt, Yorkshire)", "1185 (first record, Yorkshire)"), place: l("Avrupa", "Europe"), mechanism: l("Rüzgâra dönen gövde, fren", "Body turned to the wind, brake"), code: l("Giriş koşullama", "Input conditioning"), part: l("Fren", "Brake"), status: "SOURCED" },
  { id: "al-jazari", n: 21, era: 3, name: l("El-Cezeri düzenekleri", "Al-Jazari's devices"), date: l("1206", "1206"), place: l("Diyarbakır (Artuklu sarayı)", "Diyarbakır (Artuqid court)"), mechanism: l("Krank-biyel, kam mili, segment dişli", "Crank and rod, camshaft, segment gear"), code: l("Kam mili = program sırası", "Camshaft = program order"), part: l("Biyel, kam mili", "Connecting rod, camshaft"), status: "DISPUTED" },

  { id: "verge-clock", n: 22, era: 4, name: l("Verge-foliot kule saati", "Verge-and-foliot tower clock"), date: l("13. yy sonu", "Late 13th c."), place: l("Avrupa", "Europe"), mechanism: l("Eşapman, ağırlıkla sürüş, 12:1 akrep dizisi", "Escapement, weight drive, 12:1 hour train"), code: l("Saat sinyali + bölücü", "Clock signal + divider"), part: l("Eşapman, ağırlık", "Escapement, weight"), status: "SOURCED" },
  { id: "astrarium", n: 23, era: 4, name: l("De Dondi Astrarium", "De Dondi's Astrarium"), date: l("1348–1364", "1348–1364"), place: l("Padova", "Padua"), mechanism: l("Planet dişli, eliptik çark", "Planetary gearing, elliptical wheel"), code: l("Çok değişkenli model", "Multi-variable model"), part: l("Planet dizisi", "Planetary train"), status: "SOURCED" },
  { id: "spring-clock", n: 24, era: 4, name: l("Yaylı saat ve fuze", "Spring clock and fusee"), date: l("~1430", "c. 1430"), place: l("Avrupa", "Europe"), mechanism: l("Yay ile enerji; değişken yarıçap ile denkleme", "Spring energy; equalising by a varying radius"), code: l("Kompanzasyon", "Compensation"), part: l("Yay, fuze", "Spring, fusee"), status: "SOURCED" },
  { id: "geneva", n: 25, era: 4, name: l("Malta haçı", "Geneva drive"), date: l("Bilinmiyor (17.–18. yy diye anılır)", "Unknown (often said 17th–18th c.)"), place: l("Saatçilik", "Watchmaking"), mechanism: l("Sürekli → adımlı dönme", "Continuous → stepped rotation"), code: l("Adım sayacı", "Step counter"), part: l("Malta haçı", "Geneva wheel"), status: "ASSUMED" },
  { id: "schickard", n: 26, era: 4, name: l("Schickard hesap saati", "Schickard's calculating clock"), date: l("1623", "1623"), place: l("Tübingen", "Tübingen"), mechanism: l("Tek dişli elde", "Single-tooth carry"), code: l("Taşma (overflow)", "Overflow"), part: l("Sayaç tamburu", "Counter drum"), status: "SOURCED" },
  { id: "pascaline", n: 27, era: 4, name: l("Pascaline", "Pascaline"), date: l("1642", "1642"), place: l("Rouen, Paris", "Rouen, Paris"), mechanism: l("Ağırlıklı elde (sautoir); 9'a tümleyen ile çıkarma", "Gravity carry (sautoir); subtraction by nines' complement"), code: l("if (hane > 9), negatif sayı", "if (digit > 9), negative numbers"), part: l("Elde kolu", "Carry lever"), status: "SOURCED" },

  { id: "pendulum-clock", n: 28, era: 5, name: l("Sarkaçlı saat", "Pendulum clock"), date: l("1656; çapa eşapman 1670 (Wadham Koleji saati)", "1656; anchor escapement 1670 (Wadham College clock)"), place: l("Lahey (Huygens), Oxford (Wadham Koleji)", "The Hague (Huygens), Oxford (Wadham College)"), mechanism: l("Sarkaç: T = 2π√(L/g)", "Pendulum: T = 2π√(L/g)"), code: l("Kararlı saat frekansı", "Stable clock frequency"), part: l("Sarkaç", "Pendulum"), status: "DISPUTED" },
  { id: "leibniz", n: 29, era: 5, name: l("Leibniz hesap makinesi", "Leibniz's stepped reckoner"), date: l("1672 fikir, 1673 ilk model, 1694 tamamlandı", "1672 idea, 1673 first model, completed 1694"), place: l("Paris, Londra (Royal Society)", "Paris, London (Royal Society)"), mechanism: l("Kademeli tambur", "Stepped drum"), code: l("Çarpma = tekrarlı toplama", "Multiplication = repeated addition"), part: l("Kademeli tambur", "Stepped drum"), status: "SOURCED" },
  { id: "orrery", n: 30, era: 5, name: l("Orrery", "Orrery"), date: l("~1700–1713", "c. 1700–1713"), place: l("Londra", "London"), mechanism: l("Gezegen oranları", "Planetary ratios"), code: l("Simülasyon", "Simulation"), part: l("Eş eksenli miller", "Coaxial arbors"), status: "SOURCED" },
  { id: "music-box", n: 31, era: 5, name: l("Müzik kutusu", "Cylinder music box"), date: l("1796", "1796"), place: l("Cenevre", "Geneva"), mechanism: l("Pimli silindir + tarak", "Pinned cylinder + comb"), code: l("Program = veri", "Program = data"), part: l("Pimli silindir", "Pinned cylinder"), status: "SOURCED" },
  { id: "jacquard", n: 32, era: 5, name: l("Jacquard tezgâhı", "Jacquard loom"), date: l("1801 gösterim, 1804 patent", "1801 demonstrated, 1804 patent"), place: l("Lyon", "Lyon"), mechanism: l("Delikli kart", "Punched card"), code: l("Değiştirilebilir program", "Replaceable program"), part: l("Kart okuyucu", "Card reader"), status: "SOURCED" },
  { id: "arithmometer", n: 33, era: 5, name: l("Arithmometre", "Arithmometer"), date: l("1820 patent; 1850 kompakt model patenti", "1820 patent; 1850 patent for a compact model"), place: l("Paris", "Paris"), mechanism: l("Ticari kademeli tambur", "Commercial stepped drum"), code: l("Seri üretim hesap", "Mass-produced calculation"), part: null, status: "SOURCED" },
  { id: "difference-engine", n: 34, era: 5, name: l("Babbage Fark Makinesi", "Babbage's Difference Engine"), date: l("1822 öneri; No. 2 1847–49 tasarım, 1991 yapım", "1822 proposal; No. 2 designed 1847–49, built 1991"), place: l("Londra", "London"), mechanism: l("Sonlu farklar", "Finite differences"), code: l("Polinom tablosu, ardışık toplama", "Polynomial tables, repeated addition"), part: l("Fark sütunu", "Difference column"), status: "SOURCED" },
  { id: "analytical-engine", n: 35, era: 5, name: l("Analitik Makine", "Analytical Engine"), date: l("1834 sonrası tasarım (ilk tarif 1837); Lovelace notları 1843", "Designed from 1834 (first described 1837); Lovelace notes 1843"), place: l("Londra", "London"), mechanism: l("Store ve mill", "Store and mill"), code: l("Bellek + işlemci, döngü", "Memory + processor, loops"), part: null, status: "SOURCED" },

  { id: "tide-predictor", n: 36, era: 6, name: l("Kelvin gelgit tahmin makinesi", "Kelvin's tide predictor"), date: l("1872", "1872"), place: l("Glasgow (tasarım), Londra (yapım)", "Glasgow (design), London (build)"), mechanism: l("Makara ve ip ile sinüs toplamı", "Sum of sines by pulleys and cord"), code: l("Fourier toplamı", "Fourier sum"), part: l("Krank-kızak", "Scotch yoke"), status: "SOURCED" },
  { id: "odhner", n: 37, era: 6, name: l("Odhner hesap makinesi", "Odhner arithmometer"), date: l("1873 ilk tasarım, 1890 seri üretim", "1873 first design, 1890 serial production"), place: l("St. Petersburg", "St Petersburg"), mechanism: l("Değişken dişli çark", "Pinwheel"), code: l("Kompakt ALU", "Compact ALU"), part: null, status: "SOURCED" },
  { id: "differential-analyzer", n: 38, era: 6, name: l("Diferansiyel Analizör", "Differential analyzer"), date: l("1928–1931", "1928–1931"), place: l("MIT", "MIT"), mechanism: l("Disk-tekerlek integratör", "Wheel-and-disc integrator"), code: l("İntegral, diferansiyel denklem", "Integral, differential equations"), part: l("İntegratör", "Integrator"), status: "SOURCED" },
  { id: "curta", n: 39, era: 6, name: l("Curta", "Curta"), date: l("1945 prototip, 1948 üretim (Tip I)", "1945 prototypes, 1948 production (Type I)"), place: l("Mauren, Liechtenstein", "Mauren, Liechtenstein"), mechanism: l("Cepte kademeli tambur", "Pocket stepped drum"), code: l("Son mekanik bilgisayar", "The last mechanical computer"), part: null, status: "SOURCED" },
];

export const stationById = (id: string) => STATIONS.find((s) => s.id === id);
