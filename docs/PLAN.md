# GearsGears · Plan v0.1

Tarih: 2026-12-09 · Durum: PROPOSED (henüz kod yok)

## 1. Karar

Uygulama üç katmandan oluşur:

1. **Atölye (Sandbox):** Kullanıcı bir delikli tahtaya (pegboard) mil takar, çark ekler, çarkları bağlar. Model her çarkın hızını ve yönünü anında hesaplar.
2. **Dersler:** Her ders tek bir mekanizmayı öğretir. Ders sonunda kullanıcı o mekanizmayı Atölye'de kendisi kurar.
3. **Makineler:** Tarihsel makinelerin ayrıntılı, canlı izometrik çizimleri. Pascaline, Antikythera, saat, odometre ve diğerleri.

Ana fikir: **çark = ilkel program**. Her mekanizma bir programlama kavramına karşılık gelir (bölüm 3).

Boyut (anatomy skill ölçeği): tüm uygulama **Epic** boyutundadır. Tahmini süre: 40+ saat. Bu yüzden iş fazlara bölünür. İlk teslim bir **Hero**: Pascaline figürü + temel Atölye.

## 2. Teknik yapı

| Katman | Seçim | Neden |
|---|---|---|
| Dil | TypeScript | Kit `iso-kit.ts` doğrudan kullanılır. |
| Derleme | Vite, framework yok | Kit framework'süz çalışır. Bağımlılık az kalır. |
| Model | `src/model/*.ts`, saf modüller | Çizim, hareket ve okuma değeri tek modelden gelir. Node'da test edilir. |
| Çizim | anatomy kit, izometrik SVG | Makineler el yapımı alet gibi görünür. |
| Atölye editörü | Üstten 2B görünüm + izometrik önizleme | Kurmak 2B'de kolaydır. İzometrik görünüm makineyi gösterir. |
| Test | Vitest (model) + `capture.mjs`, `lines.mjs`, `--audit` (çizim) | Skill doğrulama adımları. |
| Kayıt | `localStorage` + paylaşım kodu (URL içinde sıkıştırılmış JSON) | Sunucu gerekmez. |

Dosya düzeni (önerilen):

```
src/
  model/      gear.ts, solver.ts, mechanisms/*.ts, machines/*.ts
  geom/       çarkların ve parçaların kit geometrisi
  sandbox/    editör, araç çubuğu, kayıt
  lessons/    ders tanımları (JSON + kısa kod)
  machines/   her makine için bir figür
kit/          anatomy kit kopyası
tests/
```

## 3. Çark = ilkel programlama

| Mekanizma | Ne yapar | Programlama karşılığı |
|---|---|---|
| Çark çifti (z1:z2) | Hızı z1/z2 ile çarpar, yönü çevirir | Çarpma, işaret değişimi |
| Ara çark (idler) | Yönü düzeltir, oranı değiştirmez | `-(-x)` |
| Bileşik dişli dizisi | Oranları çarpar | Fonksiyon bileşimi `f(g(x))` |
| Diferansiyel | İki girişi toplar veya çıkarır | `a + b`, `a - b` |
| Elde (carry) mekanizması | 9'dan 0'a geçerken sonraki haneyi 1 ilerletir | Koşul + taşma (`if x>9`) |
| Cırcır ve tırnak (ratchet & pawl) | Tek yönde döner, konumu tutar | Bellek, durum |
| Kam ve izleyici | Açıya göre bir yükseklik verir | Arama tablosu, fonksiyon |
| Malta haçı (Geneva drive) | Sürekli dönüşü adım adım dönüşe çevirir | Saat sinyali, sayaç adımı |
| Eşapman (escapement) | Enerjiyi eşit zaman dilimlerinde bırakır | Saat (clock) sinyali |
| Pimli silindir (müzik kutusu) | Pimlerin sırası olayları sıralar | Program, komut listesi |
| Sonsuz vida (worm) | Büyük oran, geri sürülemez | Kilit, tek yönlü veri akışı |
| Kademeli tambur (Leibniz) | Bir haneyi 0–9 diş ile ekler | Çarpma = tekrarlı toplama |

## 4. İçerik haritası

### 4.1 Dersler (temel, sırayla)

1. İki çark: oran ve yön
2. Ara çark
3. Bileşik dizi: büyük oranlar
4. Kremayer ve pinyon: dönme → doğrusal hareket
5. Sonsuz vida ve karşı çark
6. Konik (bevel) ve taç çark: eksen değiştirme
7. Cırcır ve tırnak
8. Kam ve izleyici
9. Krank ve biyel
10. Malta haçı
11. Planet dişli dizisi
12. Diferansiyel
13. Elde mekanizması (tek hane → iki hane sayaç)
14. Eşapman ve sarkaç

Her ders: kısa açıklama · canlı figür · küçük görev ("çıkış milini 3 kat hızlı ve aynı yönde döndür") · Atölye'de otomatik kontrol.

### 4.2 Makineler (tarihsel)

Aşağıdaki tarih ve sayılar ASSUMED durumdadır. Faz 0'da birincil kaynaktan doğrulanır.

| Makine | Dönem | Öğrettiği kavram |
|---|---|---|
| Heron/Vitruvius odometresi | MS 1. yy | Büyük oranlı sayma |
| Su değirmeni | Antik | Güç aktarımı, eksen değişimi |
| Vinç ve bocurgat | Antik | Mekanik avantaj |
| Antikythera düzeneği | MÖ 2.–1. yy | Takvim döngüleri: Metonik (19 yıl = 235 ay), Saros (223 ay, tutulma tahmini), pim-yarık ile Ay hız değişimi |
| Güneyi gösteren araba | Çin, MS 3. yy (Ma Jun, rivayet) | Diferansiyel |
| El-Cezeri düzenekleri | 1206 | Kam, otomat |
| Mekanik kule saati | 14. yy | Eşapman, saat dizisi (60:1, 12:1) |
| Sarkaçlı saat (Huygens) | 1656 | Sarkaç periyodu T = 2π√(L/g) |
| Pascaline | 1642 | Toplama, elde, 9'a tümleyen ile çıkarma |
| Leibniz hesap makinesi | 1670'ler | Kademeli tambur, çarpma |
| Orrery (gezegen modeli) | 18. yy | Gök oranları |
| Müzik kutusu | 18. yy | Pimli silindir = program |
| Babbage Fark Makinesi | 1820'ler (No. 2: Science Museum 1991'de kurdu) | Polinom tablosu, sonlu farklar |
| Kelvin gelgit tahmin makinesi | 1870'ler | Sinüs toplamı (Fourier) |

### 4.3 Atölye özellikleri

1. Delikli tahta. Mil delik ızgarasına oturur.
2. Çark kütüphanesi: düz çark (8–120 diş), kremayer, sonsuz vida, konik, cırcır, kam, Malta haçı, diferansiyel, sayaç tamburu, kol (krank), ağırlık, sarkaç.
3. Kavrama kuralı: iki çark yalnızca aynı modülde ve eksen mesafesi `m·(z1+z2)/2` olduğunda kavrar. Model bu değeri kontrol eder.
4. Çözücü (solver): kavrama grafiği üzerinde hız ve yön yayılır. Bir döngüde oranlar çelişirse sistem **kilitlenir** ve çelişen çarklar işaretlenir.
5. Okuma değerleri: her milde devir/dakika, yön, oran. Sayaç tamburlarında sayı.
6. Giriş: el kolu, ağırlık, sarkaçlı motor.
7. Kaydet, yükle, paylaşım kodu.
8. Görev modu: ders hedefini otomatik kontrol eder.

## 5. Fazlar

Her faz bir çalışan sayfa ile biter. Süreler PROPOSED tahmindir.

| Faz | İçerik | Kabul ölçütü | Süre |
|---|---|---|---|
| 0 · Doğruluk | Kaynak taraması. Pascaline, Antikythera, saat sayıları. `docs/SOURCES.md`. | Her sayı için kaynak türü, kurum, yıl, bağlantı. | 2–3 sa |
| 1 · Model | `gear.ts`, `solver.ts`. Oran, yön, kilitlenme. | Vitest: 2 çark, ara çark, bileşik dizi, çelişkili döngü testleri geçer. | 3–4 sa |
| 2 · İlk figür (Hero) | Pascaline: 3 hane, elde mekanizması, canlı sayı penceresi, izometrik kit çizimi. | `--audit` geçer, `line ends: 0`, karanlık ve açık tema, 390 px ekran. | 4–6 sa |
| 3 · Atölye MVP | Delikli tahta, düz çark, ara çark, el kolu, okuma değerleri, kaydet. | Kullanıcı 5 çarklı bir dizi kurar. Model doğru oranı gösterir. | 6–8 sa |
| 4 · Dersler 1–7 | Görevli dersler. | Her görev otomatik kontrol edilir. | 6–8 sa |
| 5 · Saat | Eşapman, sarkaç, saat dizisi. Gerçek zamanlı akrep ve yelkovan. | Simüle saat 12 saatte tam 1 tur akrep. | 5–7 sa |
| 6 · Dersler 8–14 + Atölye parçaları | Kam, Malta haçı, diferansiyel, sayaç. | Kullanıcı Atölye'de 2 haneli sayaç kurar. | 8–10 sa |
| 7 · Antikythera | Ön yüz (Güneş, Ay, Ay evresi), arka yüz (Metonik, Saros sarmal kadranları). Tarih kolu. | Bilinen bir tutulma tarihi Saros kadranında doğru hücrede. | 8–12 sa |
| 8 · Diğer makineler | Leibniz, odometre, müzik kutusu, Fark Makinesi. | Her makine kendi modelinden okuma değeri verir. | 10+ sa |
| 9 · Cilalama | Yazdırılabilir A4 sayfalar, erişilebilirlik, performans. | Hareket azaltma modu, klavye kullanımı. | 4–6 sa |

## 6. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Atölye'de serbest yerleşim, kitin önceden hesaplanan geometrisiyle çakışır | Çizim yavaşlar veya sıra hatası olur | Atölye çarkları yalnızca düz, aynı düzlemde ve sabit katmanlarda. Derinlik sırası katman + ızgaradan gelir. |
| Antikythera sayıları kaynaklar arasında farklı | Yanlış öğretim | Faz 0'da tek bir yeniden yapım (reconstruction) seçilir ve sayfada adı yazılır. |
| İçerik çok geniş | Hiçbir şey bitmez | Her faz kendi başına yayınlanabilir. Sıra değişebilir, kapsam küçülebilir. |
| Mobilde dokunmatik düzenleme | Kullanım zorlaşır | Faz 3'te 390 px ekran testi zorunlu. |

## 7. Açık sorular

1. Arayüz dili: yalnızca Türkçe mi, Türkçe + İngilizce mi?
2. İlk Hero: Pascaline mi, Antikythera mı, saat mi?
