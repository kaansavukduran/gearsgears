# GearsGears · Plan v0.5

Tarih: 2026-12-09 · Durum: Faz 0–10 uygulandı (Faz 0 kısmi: 155 kaynağın 66'sı okunabildi) · Önceki sürümler: v0.1–v0.4 (SUPERSEDED)

## v0.5 değişiklikleri

| Alan | Durum | Kanıt |
|---|---|---|
| 3B izometrik düzenek figürü (bütün Atölye önayarları) | CONFIRMED | `src/figures/iso-machine.ts`, `src/figures/mount-iso.ts`; ekran görüntüsü ile kontrol edildi. 2B üstten görünüm düğmesi duruyor. |
| 3B basit makineler: kaldıraç, eğik düzlem, makara bloğu, çıkrık, volan, yay matkabı | CONFIRMED | `src/figures/iso-simple.ts`; 2B yandan görünüm düğmesi duruyor. |
| Three.js 3B masa oynatıcısı (ibmpc müze tarzı) | CONFIRMED | `src/three/`: istasyon düzenekleri, 6 basit makine ve 10 başyapıt (Pascaline, Fark Makinesi, kademeli tambur, Antikythera, güneyi gösteren araba, integratör, fuze, Jacquard, müzik kutusu, gelgit makinesi). 2B araç denetimleri 3B modeli sürer. Başyapıtlarda "İçini aç" parçaları ayırır. Atölye'de "3B önizleme" kurulan düzeneği gösterir; düzenek değişince önizleme yenilenir. CI paket boyutu sınırı: `npm run size` (giriş JS ≤ 140 KB gzip, 3B oynatıcı ≤ 110 KB gzip; Three.js giriş paketinde olamaz). WebGL yoksa izometrik görünüme döner. Ekran görüntüsü ve 39 istasyon taraması ile kontrol edildi. |
| A4 sayfaları | CONFIRMED | `#/print/<istasyon>`, `#/print/all`; 39 sayfa A4 yüksekliğine sığıyor (ölçüldü). Hazır PDF: `public/pdf/gearsgears-a4-tr.pdf`, `-en.pdf`. |
| Erişilebilirlik ve performans | CONFIRMED (kısmi) | Playwright denetimi 9 sayfada: adsız düğme/bağlantı 0, etiketsiz giriş 0, başlık atlama 0. Renk karşıtlığı (WCAG AA, 4.5:1) 6 sayfa × 2 tema: 0 hata. Ölçüm (yerel sunucu, mobilde 4× CPU yavaşlatma): LCP ≤ 1.2 s, CLS 0, TBT en çok 408 ms (Antikythera sayfası). Sonra 3B figür kare süresi iyileştirildi: medyan 50 ms → 17–33 ms (4× CPU); SVG çıktısı bayt bayt aynı. Lighthouse puanı ölçülmedi: paket kurulumu izin almadı. Three.js oynatıcısı eklenince TBT yükseldi (yazılım GL, 4× CPU: Pascaline 3467 ms, Antikythera 3546 ms). Düzeltme: oynatıcı tarayıcı boştayken başlar, başyapıt oynatıcısı yalnız görünür alana girince yüklenir, gölgelendiriciler `compileAsync` ile derlenir, telefonda kenar yumuşatma kapalı ve gölge haritası 1024. Sonuç: Pascaline 1563 ms, Antikythera 1765 ms (CONFIRMED, laboratuvar). Kalan uzun görev (~1.1 s) yazılım GL derleme beklemesidir; gerçek GPU'da daha kısa olması beklenir (ESTIMATED, gerçek cihazda ölçülmedi). |
| Faz 0: kaynak tam metinleri | CONFIRMED (kısmi) | 155 kaynağın 66'sı okundu (iki geçiş) (kalanı izinli olmayan sunucu veya sitenin bot engeli). Wikipedia ikincil kontrol olarak eklendi. İstasyonlar: 22 destekli, 13 kısmen, 4 çelişkili; çelişkili ve kısmen olanların kaynakça desteklenen 11'i düzeltildi. Yapım kayıtları: 18 okunabilir; 4 düzeltme. Ayrıntı: `docs/research/verification.json`. |

## v0.4 durum (SUPERSEDED, kayıt için)

Etiketler: CONFIRMED = kodda var ve test veya ekran görüntüsü ile kontrol edildi. OPEN = yapılmadı.

| Alan | Durum | Kanıt |
|---|---|---|
| 39 istasyon, iki dil, zaman çizgisi | CONFIRMED | `src/data/stations.ts`, `src/content/*.json`, `tests/content.test.ts` |
| Her istasyonda canlı figür | CONFIRMED | `src/engine/presets.ts`, salt-okunur Atölye veya basit makine figürü |
| Atölye: parçalar, kilitlenme, görev kontrolü, paylaşım bağlantısı | CONFIRMED | `src/workshop/editor.ts`, `tests/engine.test.ts`, e2e betiği |
| Yapım katmanı ve Yapım Atlası (39 kayıt) | CONFIRMED | `src/data/making.ts`, `tests/making.test.ts` |
| Yapım figürleri: bölme plakası, Vitruvius sarmalı, menevişleme, kayıp mum | CONFIRMED | `src/widgets/making.ts` |
| Başyapıt figürleri | CONFIRMED | `src/widgets/masterpiece.ts`, `tests/masterpieces.test.ts` |
| Faz 0: kaynak tam metinlerini okumak | CONFIRMED (kısmi) | 66/155 kaynak okundu; okunamayanlar `verification.json` içinde listeli. |
| A4 yazdırma sayfaları | CONFIRMED (v0.5) | |

Başyapıt kabul ölçütleri (§6):

| İstasyon | Ölçüt | Durum |
|---|---|---|
| Antikythera | Ay dizisi 64/38 · 48/24 · 127/32 = 254/19; Meton 235 ay = 19 yıl; Saros deseni 223 ayda tekrar eder | CONFIRMED (test). Tutulma işaretleri basit düğüm modelidir, gerçek yazıt değildir. "Bilinen bir tutulma tarihi": CONFIRMED (test). Kaynak: Freeth 2014, PLOS ONE 9(7): e103275 (PMC4116162; metin okundu): FM1 = −204 May 12 (MÖ 205). Model MÖ 208 Şubat 16 tam ay tutulmasına eşlenir (FM1'den 40 ay önce); MÖ 207 Temmuz 17 parçalı güneş tutulmasını ayar olmadan öngörür (ay −22). Kadran glifleri: Freeth metninde birebir geçen 4 glif (13 Η, 78 Η, 137 Σ, 149 Σ) modelle eşleşir; toplam 51 glif (kadran 51), 38 ay EP'si (kadran 38), 27 güneş EP'si (kadran 28); ay EP aralıkları 5 ve 6 ay (Babil şeması). Freeth'in yeni modelinde (EYM) 149 ayrıca Η'dir; bizim model eski model gibi yalnız Σ verir. Tam glif listesi ek dosyada (okunmadı). |
| Güneyi gösteren araba | Oran doğruysa figür sapması 0; oran hatasında kayma | CONFIRMED (test) |
| Kule saati | 12:1 akrep dizisi (36/12 · 48/12) | CONFIRMED (önayar) |
| Pascaline | 999 + 1 = 1000, elde zinciri birler→onlar→yüzler→binler | CONFIRMED (test, ekran görüntüsü) |
| Fark Makinesi | x², x³, x² + x + 41 tabloları yalnız toplama ile doğru | CONFIRMED (test) |
| Diferansiyel Analizör | y′ = −y ve y″ = −y; hata < 0.005 | CONFIRMED (test) |

Ek figürler: fuze (yaylı saat), kademeli tambur (Leibniz, Arithmometre, Odhner, Curta), delikli kart (Jacquard), pimli silindir ve ses (müzik kutusu), sinüs toplamı (Kelvin gelgit makinesi).

Bilinen sınırlar:

1. Atölye sayaçları sürekli elde kullanır. Adımlı elde yalnız Pascaline figüründe vardır.
2. Bölüm 3'teki tarih tablosu SUPERSEDED. Güncel tarihler `src/data/stations.ts` içindedir.
3. Gelgit genlikleri örnek bir liman içindir (ASSUMED). Periyotlar standart bileşen değerleridir.

## v0.3 değişiklikleri (SUPERSEDED, kayıt için)

1. **Yapım katmanı eklendi.** Her istasyon, parçalarının o dönemde nasıl yapıldığını öğretir. Yöntem sonraki dönemde değiştiyse yeni yöntem de gösterilir.
2. **Yapım Atlası** sayfası eklendi. 9 parça türü, 39 kayıt: dişli çark, yay, mil ve yatak, vida, torna, ip ve makara, metal işleme, ahşap parçalar, program ortamı (pim, kart).
3. Her yapım kaydı: dönem · yöntem · alet ve malzeme · "ne değişti" · kaynaklar.
4. Tarihler web aramasıyla kontrol edildi. Düzeltilen tarihler `src/data/stations.ts` içinde. Durum etiketleri: `SOURCED` (kaynak bulundu, tam metin henüz okunmadı), `DISPUTED` (tartışmalı), `ASSUMED` (kaynak bulunamadı).
5. Yayın dalı `main`. GitHub Actions her `main` push'unda siteyi yayınlar.

## Yapım katmanı: kural

1. Bir parça bir istasyonda ilk kez görünürse, o dönemin yapım yöntemi öğretilir.
2. Aynı parça sonraki bir istasyonda farklı yöntemle yapılıyorsa, istasyon "ne değişti" kaydını gösterir.
3. Kaynakta yöntem yoksa sayfa bunu açıkça yazar. Örnek: 15. yy zembereklerinin yapım yöntemi kaynaklarda yok; belgelenmiş en eski tarif 1780 tarihli.
4. Faz 4'ten itibaren önemli yapım yöntemleri için küçük etkileşimli figürler eklenir: bölme plakası ile çark bölme, Vitruvius yöntemiyle vida sarmalı çizme, yay sertleştirme ve menevişleme, kayıp mum döküm, sırıklı torna.

## 0. v0.1'den farklar

1. Arayüz iki dilli: Türkçe ve İngilizce.
2. Uygulama GitHub Pages üzerinden tarayıcıda açılır. Kurulum gerekmez.
3. İçerik **icat sırasına** göre ilerler. Basit makinelerden başlar, mekanik bilgisayarlarla biter.
4. Atölye parçaları da icat sırasıyla açılır. Serbest mod tüm parçaları açar.

## 1. Karar

Uygulama üç katmandan oluşur:

1. **Zaman Çizgisi:** Ana menü. 6 çağ, 39 istasyon. Her istasyon bir makine ve o makinenin getirdiği yeni mekanizmadır.
2. **Atölye (Sandbox):** Delikli tahtaya mil, çark, makara, kaldıraç eklenir. Model hızı, yönü ve kuvvet kazancını anında hesaplar.
3. **Görevler:** Her istasyon bir görevle biter. Kullanıcı mekanizmayı Atölye'de kurar. Program sonucu otomatik kontrol eder.

Ana fikir: **makine = ilkel program**. Her mekanizma bir programlama kavramına karşılık gelir.

Boyut (anatomy skill ölçeği): **Epic**. Tahmini toplam süre: 150–200 saat. İş, her biri yayınlanabilen fazlara bölünür (bölüm 6).

## 2. İstasyon sayfası

Her istasyon aynı yapıdadır:

1. **Bağlam:** Kim, nerede, ne zaman, hangi sorunu çözdü.
2. **Canlı figür:** İzometrik, hareketli, okuma değerli çizim. Kullanıcı kolu çevirir.
3. **Nasıl çalışır:** 3–6 numaralı adım.
4. **Programlama karşılığı:** Tek cümle. Örnek: "Elde mekanizması = `if (hane > 9)`."
5. **Görev:** Atölye'de kurulacak küçük düzenek. Otomatik kontrol.
6. **Kaynaklar:** Kaynak türü, kurum, yıl, bağlantı.

Figür seviyesi iki türdür:

- **Kart figürü** (anatomy "Figure", 40–80 parça, yaklaşık 1–3 saat): çoğu istasyon.
- **Başyapıt** (anatomy "Hero", 80–150 parça, yaklaşık 3–6 saat): Antikythera, kule saati, Pascaline, Fark Makinesi, Diferansiyel Analizör.

## 3. Zaman çizgisi (icat sırası)

Tüm tarihler ASSUMED durumdadır. Faz 0'da birincil veya güçlü ikincil kaynakla doğrulanır. "Rivayet" işaretli olanlar tarihsel olarak tartışmalıdır. Sayfa bunu açıkça yazar.

Atölye sütunu: o istasyonda açılan yeni parça.

### Çağ 1 · Basit makineler (tarih öncesi – MÖ 1. bin)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 1 | Kaldıraç | Tarih öncesi | Moment: kuvvet × kol | Çarpma | Kaldıraç, destek |
| 2 | Kama ve eğik düzlem | Tarih öncesi | Kuvvet yönünü değiştirme | Dönüştürme fonksiyonu | Rampa |
| 3 | Yay matkabı | Neolitik | İleri-geri hareket → dönme | Giriş dönüştürücü | İp/kayış |
| 4 | Tekerlek ve dingil | ~MÖ 3500 · Mezopotamya | Dönme, çevre = 2πr | Birim çevirme | Tekerlek, mil |
| 5 | Çömlekçi çarkı | ~MÖ 3500 · Mezopotamya | Volan, eylemsizlik | Durum (state) tutma | Volan |
| 6 | Şaduf | ~MÖ 2000 · Mısır, Mezopotamya | Karşı ağırlık | Denge, varsayılan değer | Ağırlık |
| 7 | Makara | ~MÖ 9.–8. yy · Asur | Yön değiştirme; bileşik makara ile kuvvet kazancı | Çarpan zinciri | Makara |

### Çağ 2 · Helenistik mühendislik ve dişlinin doğuşu (MÖ 3. yy – MS 1. yy)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 8 | Bocurgat (ırgat) | Antik | Kol + dingil kazancı | Ölçekleme | Krank kolu |
| 9 | Arşimet vidası | MÖ 3. yy · Sirakuza/İskenderiye | Vida = sarmal eğik düzlem | Döngü (her tur bir adım) | Vida |
| 10 | Ktesibios su saati | MÖ 3. yy · İskenderiye | Kremayer-pinyon; şamandıra regülatörü | Geri besleme döngüsü | Kremayer |
| 11 | İlk dişli çarklar | MÖ 4.–3. yy · "Mekanik Problemler" | Çark çifti: oran ve ters yön | Çarpma, işaret değişimi | Düz çark, ara çark |
| 12 | Saqiya (dişli su dolabı) | MÖ 3.–2. yy | Dik açılı aktarım (fener ve taç çark) | Eksen = veri yolu değişimi | Taç çark |
| 13 | Antikythera düzeneği | MÖ 2.–1. yy · Rodos? | Bileşik dizi, pim-yarık, takvim döngüleri (Metonik 235 ay, Saros 223 ay) | Takvim = çok haneli sayaç; tahmin fonksiyonu | Bileşik mil |
| 14 | Vitruvius su değirmeni | MÖ 1. yy · Roma | Güç aktarımı, hız artırma | Güç kaynağı + iletim | Su çarkı (giriş) |
| 15 | Kamlı su çekici | ~MÖ 1. yy – MS 1. yy · Han Çin | Kam ve izleyici | Arama tablosu | Kam |
| 16 | Heron odometresi | MS 1. yy · İskenderiye | Sonsuz vida, büyük oran; düşen çakıl = olay | Sayaç + olay tetikleme | Sonsuz vida |
| 17 | Heron'un programlanabilir arabası | MS 1. yy · İskenderiye | İp sarılı tambur, pimler | Sıralı program | Pimli tambur |

### Çağ 3 · Doğu ve İslam dünyası, Ortaçağ (MS 3. yy – 1300)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 18 | Güneyi gösteren araba | MS 3. yy · Çin, Ma Jun (rivayet) | Diferansiyel | `a − b` | Diferansiyel |
| 19 | Su Song saat kulesi | 1088 · Kaifeng | Su ile çalışan eşapman | Saat sinyali | Su kepçeli çark |
| 20 | Yel değirmeni (dikey) | 12. yy · Avrupa | Yöne dönen gövde, fren | Giriş koşullama | Fren |
| 21 | El-Cezeri düzenekleri | 1206 · Cizre | Krank-biyel, kam mili, segment dişli | Kam mili = program sırası | Biyel, kam mili |

### Çağ 4 · Saat ve ilk hesap makineleri (1300 – 1650)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 22 | Verge-foliot kule saati | ~1280–1300 · Avrupa | Eşapman, ağırlıkla sürüş, 12:1 akrep dizisi | Saat sinyali + bölücü | Eşapman, ağırlık |
| 23 | De Dondi Astrarium | 1364 · Padova | Planet dişli, eliptik çark | Çok değişkenli model | Planet dizisi |
| 24 | Yaylı saat ve fuze | 15. yy · Avrupa | Yay ile enerji; değişken yarıçap ile denkleme | Kompanzasyon | Yay, fuze |
| 25 | Malta haçı (stopwork) | 17. yy · saatçilik | Sürekli → adımlı dönme | Adım sayacı | Malta haçı |
| 26 | Schickard hesap saati | 1623 · Tübingen | Tek dişli elde | Taşma (overflow) | Sayaç tamburu |
| 27 | Pascaline | 1642 · Paris/Rouen | Ağırlıklı elde (sautoir); 9'a tümleyen ile çıkarma | `if (hane > 9)`, negatif sayı | Elde kolu |

### Çağ 5 · Hassasiyet ve hesap (1650 – 1850)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 28 | Sarkaçlı saat | 1656 · Huygens; çapa eşapman ~1670 | Sarkaç: T = 2π√(L/g) | Kararlı saat frekansı | Sarkaç |
| 29 | Leibniz hesap makinesi | 1670'ler · Leibniz | Kademeli tambur | Çarpma = tekrarlı toplama | Kademeli tambur |
| 30 | Orrery | ~1704–1713 · İngiltere | Gezegen oranları | Simülasyon | Eş eksenli miller |
| 31 | Müzik kutusu | 1796 · Cenevre, Antoine Favre | Pimli silindir + tarak | Program = veri | Pimli silindir |
| 32 | Jacquard tezgâhı | 1804 · Lyon | Delikli kart | Değiştirilebilir program | Kart okuyucu |
| 33 | Arithmometre | 1820 · Thomas de Colmar | Ticari kademeli tambur | Seri üretim hesap | — |
| 34 | Babbage Fark Makinesi | 1822 tasarım; No. 2, 1991 Science Museum | Sonlu farklar | Polinom tablosu, ardışık toplama | Fark sütunu |
| 35 | Analitik Makine | 1837 tasarım; Lovelace notları 1843 | "Store" ve "mill" | Bellek + işlemci, döngü | — (yalnız figür) |

### Çağ 6 · Analog hesabın zirvesi (1850 – 1950)

| # | Makine | Tarih · yer | Yeni mekanizma | Programlama karşılığı | Atölye |
|---|---|---|---|---|---|
| 36 | Kelvin gelgit tahmin makinesi | 1872 · Glasgow | Makara-ip ile sinüs toplamı | Fourier toplamı | Krank-kızak (sinüs) |
| 37 | Odhner çarklı hesap makinesi | 1870'ler · St. Petersburg | Değişken dişli çark (pinwheel) | Kompakt ALU | — |
| 38 | Diferansiyel Analizör | 1931 · MIT, Vannevar Bush | Disk-tekerlek integratör | İntegral, diferansiyel denklem | İntegratör |
| 39 | Curta | 1948 · Curt Herzstark | Cepte kademeli tambur | Son mekanik bilgisayar | — |

Bonus bölüm (çağ dışı): **Bugün çarklar**. Bisiklet vitesi, araba diferansiyeli, mekanik kol saati.

## 4. Teknik yapı

| Katman | Seçim | Neden |
|---|---|---|
| Dil | TypeScript | Anatomy kit `iso-kit.ts` doğrudan kullanılır. |
| Derleme | Vite, framework yok | Statik çıktı verir. GitHub Pages ile uyumludur. |
| Yönlendirme | Hash router (`#/station/pascaline`) | GitHub Pages'te 404 sorunu çıkmaz. |
| Model | `src/model/*.ts`, saf modüller | Çizim, hareket ve okuma değeri tek modelden gelir. |
| Çizim | anatomy kit, izometrik SVG | Makineler el yapımı alet gibi görünür. |
| Atölye editörü | Üstten 2B görünüm + izometrik önizleme | 2B'de kurmak kolaydır. İzometrik görünüm makineyi gösterir. |
| Test | Vitest (model, i18n) + `capture.mjs`, `lines.mjs`, `--audit` | Skill doğrulama adımları. |
| Kayıt | `localStorage` + paylaşım kodu (URL içinde) | Sunucu gerekmez. |

### 4.1 Çözücü (solver)

1. Her parça bir düğümdür. Her bağlantı (kavrama, ip, kol) bir kenardır.
2. Her kenar bir hız oranı taşır. Örnek: çark çifti `−z1/z2`, makara `1`, kaldıraç `−b/a`.
3. Girişten başlayan grafik taraması her düğümün hızını bulur.
4. Kuvvet kazancı (ideal, sürtünmesiz) hız oranının tersidir. Enerji korunur.
5. Bir döngüde iki farklı hız çıkarsa sistem **kilitlenir**. Çelişen parçalar kırmızı işaretlenir.
6. Kavrama kuralı: aynı modül ve eksen mesafesi `m·(z1+z2)/2`.
7. Ayrık parçalar (elde, Malta haçı, cırcır, kam) açıya bağlı fonksiyonlarla çalışır. Her kare için açı ilerler, olay tetiklenir.

### 4.2 İki dil (i18n)

1. Arayüz metinleri `src/i18n/tr.json` ve `src/i18n/en.json` içinde. Anahtar yapısı aynı.
2. İstasyon içerikleri `content/stations/<id>/tr.md` ve `en.md` içinde.
3. Dil seçimi sırası: `?lang=` parametresi > `localStorage` > tarayıcı dili > Türkçe.
4. Başlıkta TR/EN düğmesi. Sayfa yenilenmez.
5. `<html lang>` dile göre değişir. Sayılar `Intl.NumberFormat` ile biçimlenir.
6. Figürlerde yazı yok, yalnız sayılar ve semboller. Bu yüzden figürler dilden bağımsız.
7. Test: iki dosyada eksik anahtar veya eksik istasyon metni varsa derleme hata verir.

### 4.3 GitHub Pages

Durum (gh api, 2026-12-09): depo **public**, `has_pages: true`. Varsayılan dal şu an `ccr-885a8e4f-2sno72`.

1. Vite ayarı: `base: '/gearsgears/'`.
2. İş akışı: `.github/workflows/pages.yml`. `actions/upload-pages-artifact` + `actions/deploy-pages` kullanır.
3. Tetikleyici: varsayılan dala push ve elle çalıştırma.
4. Settings → Pages → Source: **GitHub Actions** seçilmeli. Bu ayar kullanıcıya aittir.
5. Hedef adres: `https://kaansavukduran.github.io/gearsgears/`.
6. Kabul: her yayından sonra Playwright ile canlı adres açılır, konsol hatası 0, TR/EN geçişi çalışır.

Dosya düzeni:

```
src/
  model/      solver.ts, parts/*.ts, machines/*.ts
  geom/       parçaların kit geometrisi
  sandbox/    editör, araç çubuğu, kayıt, parça kilidi
  timeline/   çağ ve istasyon sayfaları
  i18n/       tr.json, en.json
content/
  stations/<id>/tr.md, en.md, task.json, sources.json
kit/          anatomy kit kopyası
tests/
.github/workflows/pages.yml
```

## 5. İlerleme ve kilit sistemi

1. İstasyon tamamlanınca o istasyonun parçası Atölye'de açılır.
2. Sıra zorunlu değil. Kullanıcı istediği istasyonu açabilir. Görev için gereken parça kilitliyse sayfa hangi istasyonda açıldığını gösterir.
3. **Serbest mod:** Tüm parçalar açık. Görev kontrolü yok.
4. İlerleme `localStorage` içinde kalır. Paylaşım kodu ilerlemeyi taşımaz, yalnız düzeneği taşır.

## 6. Fazlar

Her faz canlı sitede bir güncelleme ile biter. Süreler PROPOSED tahmindir.

| Faz | İçerik | Kabul ölçütü | Süre |
|---|---|---|---|
| 0 · Kaynaklar | 39 istasyon + 39 yapım kaydı. Arama turu bitti. Kalan iş: her kaynağı açıp okumak, erişim tarihi eklemek. | Her iddia: kaynak türü, kurum, yıl, bağlantı, erişim tarihi. Rivayet olanlar işaretli. | 6–8 sa |
| 1 · İskelet ve yayın | Vite + TS, hash router, TR/EN, zaman çizgisi, istasyon şablonu, Yapım Atlası, Pages iş akışı, ana sayfada iki çark figürü. | Canlı adres açılır. Dil düğmesi çalışır. Konsol hatası 0. | 3–4 sa |
| 2 · Model | Çözücü: hız, yön, kuvvet kazancı, kilitlenme. | Vitest: kaldıraç, makara, çark çifti, ara çark, bileşik dizi, çelişkili döngü. | 4–6 sa |
| 3 · Atölye MVP | Delikli tahta, kaldıraç, makara, tekerlek, düz çark, krank. Kilit sistemi. Kayıt. | 390 px ekranda 5 parçalı düzenek kurulur, oran doğru görünür. | 8–10 sa |
| 4 · Çağ 1 | İstasyon 1–7, kart figürleri, görevler. | Her istasyon iki dilde tam. Görevler otomatik kontrol edilir. | 12–16 sa |
| 5 · Çağ 2 | İstasyon 8–17. Antikythera başyapıt. | Bilinen bir tutulma tarihi Saros kadranında doğru hücrede. | 25–30 sa |
| 6 · Çağ 3 | İstasyon 18–21. Diferansiyel parçası. | Güneyi gösteren araba her rotada yönünü korur. | 10–14 sa |
| 7 · Çağ 4 | İstasyon 22–27. Kule saati ve Pascaline başyapıt. | Pascaline 999 + 1 = 1000 elde zincirini doğru gösterir. Saat 12 saatte 1 akrep turu. | 25–30 sa |
| 8 · Çağ 5 | İstasyon 28–35. Fark Makinesi başyapıt. | Fark Makinesi x² tablosunu doğru üretir. | 25–30 sa |
| 9 · Çağ 6 | İstasyon 36–39. Diferansiyel Analizör başyapıt. | İntegratör bilinen bir denklemi (örnek: y' = −y) doğru çizer. | 15–20 sa |
| 10 · Cilalama | A4 yazdırma sayfaları, erişilebilirlik, performans, bonus bölüm. | Hareket azaltma modu, klavye ile kullanım, Lighthouse erişilebilirlik ≥ 90. | 8–10 sa |

Toplam: yaklaşık 140–180 saat.

## 7. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Kapsam çok geniş (39 istasyon) | İş bitmez | Her faz kendi başına yayınlanır. Kart figürü çoğunluktur. Başyapıt yalnız 5 tane. |
| Antik tarihler kaynaklar arasında farklı | Yanlış öğretim | Tarih aralığı verilir. Tartışmalı olanlar "rivayet" veya "tartışmalı" diye işaretlenir. |
| Atölye'de serbest yerleşim kitin önceden hesaplanan geometrisiyle çakışır | Yavaşlık, derinlik sırası hatası | Atölye parçaları sabit katmanlarda ve ızgarada. Derinlik sırası katman + ızgaradan gelir. |
| Çeviri eksik kalır | Bir dil bozuk görünür | Eksik anahtar derlemeyi durdurur. |
| Pages kaynağı "GitHub Actions" değil | Yayın çalışmaz | Faz 1'de kontrol edilir. Gerekirse kullanıcı ayarı değiştirir. |
| Mobilde dokunmatik düzenleme | Kullanım zorlaşır | Her fazda 390 px ekran testi zorunlu. |

## 8. Açık sorular

Yok.
