# GearsGears → Bilgisayar Müzesi (ibmpc) entegrasyonu · devir talimatı

Sürüm: 1.0 · Tarih: 2026-12-10 · Durum: PLAN (ibmpc tarafında hiçbir madde uygulanmadı)

Bu dosya, ibmpc deposunda açılacak yeni bir Claude Code oturumuna verilecek talimattır. Aşağıdaki "Talimat" bölümünü olduğu gibi kopyala.

---

## Talimat

Sen `kaansavukduran/ibmpc` deposunda çalışıyorsun. Bu depo ana gövdedir: Bilgisayar Müzesi (1972'den bugüne cihazlar, 3B oynatıcı, dersler, Atölye). Görevin `kaansavukduran/gearsgears` projesini bu müzeye "Bilgisayardan önce" bölümü olarak katmak. Müzenin tarzı, mimarisi ve mantığı her zaman önce gelir. GearsGears'ın içeriği ve hesap motorları taşınır. GearsGears'ın kendi arayüzü taşınmaz.

### 1. Önce oku (koda dokunmadan)

1. ibmpc: `README.md`, `PLAN.md`, `docs/PLAN-MUZE.md`, `src/museum/catalog.js`, `catalog-en.js`, `home.js`, `i18n.js`, `player.js`, `kit3d.js`, `devices/index.js`, `devices/altair.js` (cihaz modülü örneği), `lab.js`, `vite.config.js`, `.github/workflows/`.
2. gearsgears (salt okunur klon: `git clone --depth 1 https://github.com/kaansavukduran/gearsgears`): `docs/PLAN.md`, `CHANGELOG.md`, `src/data/stations.ts`, `src/content/*.json`, `src/data/sources.json`, `src/data/making*.{ts,json}`, `src/engine/*.ts`, `src/widgets/masterpiece.ts`, `src/three/masters3d.ts`, `src/three/simple3d.ts`, `tests/*.ts`.
3. Okuduktan sonra iki depoda gördüğün durumu bir tabloyla yaz. Varsayım yaptığın her yeri ASSUMED diye işaretle.

### 2. GearsGears nedir (taşınacak bilgi)

- **İçerik:** 6 çağda 39 istasyon, Tarih öncesi kaldıraçtan Curta'ya (1948) kadar. Her istasyonun TR/EN metni, tarihi, yeri, mekanizması, görevi, "o dönemde nasıl yapıldı" kaydı ve kaynakları var.
  - Her iddianın bir durum etiketi var: CONFIRMED, DISPUTED, rivayet.
  - Dosyalar: `stations.ts`, `content/era12|34|56.json`, `sources.json`, `making-sources.json`.
- **Motorlar (saf hesap, arayüzden bağımsız):**
  - `engine/model.ts` ve `solve.ts`: dişli dizisi çözücü. Hız oranını, dönüş yönünü, kuvvet kazancını ve kilitlenmeyi (çelişkili döngü) hesaplar.
  - `engine/masterpieces.ts`: başyapıt modelleri.
    - Pascaline elde zinciri.
    - Fark Makinesi x² tablosu.
    - Kademeli silindir (Leibniz, Arithmometre, Odhner, Curta).
    - Antikythera: Freeth 2014 epoch'u. Saros kadranının 1. ayı MÖ 205, 12 Mayıs. 51 glif (38 Ay, 27 Güneş tutulması; kadranda 28). Ay tutulmaları 5 veya 6 ay arayla gelir.
    - İntegratör (y' = −y), fuze, Jacquard dokuma, müzik kutusu, Kelvin gelgit toplamı.
  - Testler: `tests/` (61 test). Bunlar davranış sözleşmesidir.
- **3B modeller:** `three/masters3d.ts` içinde 10 başyapıt modeli, `three/simple3d.ts` içinde basit makineler var.
  - Hepsi kodla üretilir. Birim yaklaşık 1 mm, y yukarı.
  - Her model `apply(state, dt)` ile 2B hesap modelinin durumunu izler. `explode(e)` ile parçalarına ayrılır.
- **Kullanıcı özellikleri:**
  - Atölye: delikli tahtada dişli düzeneği kurma, görev kontrolü, paylaşım kodu, 3B önizleme.
  - Yapım Atlası, A4 sayfaları.
  - İlerleme ve yedek kodu (`GG1-…`).
  - Çevrimdışı kullanım (PWA), tam klavye denetimi, tema.

### 3. Temel kararlar (ibmpc ana gövde)

| Konu | Karar |
|---|---|
| Dil | Müze JavaScript. GearsGears motorları `.ts` olarak kalabilir (Vite derler) ya da JS'e çevrilir. Bir yol seç, gerekçesini yaz, bütün depoda aynı yolu kullan. |
| Yer | `src/museum/pre/` (veri + motorlar) ve `src/museum/devices/<id>.js` (cihaz modülleri). |
| Katalog | `catalog.js` başına yeni tür: `mekanik` ("Mekanik hesap", renk seç, kontrastı denetle). Ana sayfada 1972 öncesine "Bilgisayardan önce" giriş bölümü gelir. MÖ tarihleri onluk yıla bölünmez. Gruplama GearsGears'ın 6 çağı ile yapılır. |
| Oynatıcı | Bütün 3B görünüm müzenin `device.html` + `player.js` oynatıcısında açılır. GearsGears'ın `mount3d.ts` oynatıcısı taşınmaz. Eksik bir özellik (örnek: parçalara ayırma, PNG görüntü, klavyeyle döndürme) varsa müze oynatıcısına genel özellik olarak eklenir. O zaman 50 cihazın hepsi kazanır. |
| Cihaz sözleşmesi | `altair.js` düzeni uygulanır: `build()` → `{root, parts, tick}`, `createOS(ctx)` → durum `S`, `tour[]` (part, name, t, like, out, effect), `firstSteps[]`, `lessons[]` (her adımın `check(S)` denetimi var, gerekirse `doIt`, `why`), `views`, `noScreen: true`, `simNote`. |
| Ölçek | `kit3d.js` cm, y yukarı, masa üstü y = 0. GearsGears modelleri mm ölçeğinde: 0,1 ile ölçekle. Müzenin malzeme ve yardımcılarını (`mat`, `M`, `box`, `cyl`, `group`, `tag`) kullan. GearsGears'ın `kit3d.ts` yardımcıları ancak müzede karşılığı yoksa `kits/gears3d.js` olarak gelir. |
| Gerçeklik seviyesi | Müzenin A/B/C seviyelerine bir seviye ekle: **M · Mekanizma modeli**. Dişli oranları ve elde zinciri gerçekten hesaplanır. Fiziksel aşınma ve boşluk (oynama) yoktur. Arayüzde dürüstçe yazar. |
| Dersler | GearsGears görevleri müzenin ders adımlarına çevrilir. Her adım ekrandaki durumdan kendiliğinden tamamlanır. Örnek: "Pascaline'da 999 + 1 yap", `check: S => S.value === 1000 && S.carries >= 3`. |
| Dil (i18n) | Müzenin `i18n.js` düzeni uygulanır: anahtar Türkçe metindir, EN sözlük ayrı. GearsGears içeriği zaten TR/EN. Müzenin `muze-dil` anahtarı tek dil kaynağıdır. |
| Kalıcılık | Müzenin anahtarları uygulanır (`muze-bitti` vb.). GearsGears ilerlemesi (`gearsgears.done`) bir kez okunur, müze biçimine aktarılır. Eski anahtar silinmez. |
| Atölye | GearsGears dişli editörü `lab.html` Atölye sayfasına yeni bir araç olarak girer: "Dişli tezgâhı". |
| Kaynaklar | Her cihaz kartında GearsGears'ın kaynak listesi ve durum etiketi görünür. Müzenin "doğrulanmadı" etiketi ile aynı dil kullanılır. |

### 4. Aşamalar (sırayla, her biri ayrı PR ve sürüm)

Her aşama şu döngüyle ilerler: uygula → derle → test et → ekran görüntüsü al → PR aç → birleştir (squash) → Pages yayınını denetle.

| # | Aşama | Kabul ölçütü |
|---|---|---|
| E0 | Envanter ve karar kaydı (`docs/PLAN-ONCESI.md`) | İki deponun durumu tabloda. Dil kararı gerekçeli. |
| E1 | Katalog: `mekanik` türü, 39 istasyon kaydı (TR/EN), ana sayfada "Bilgisayardan önce" bölümü, 6 çağ başlığı, filtre düğmesi | Ana sayfa iki dilde açılır. Konsol hatası 0. 390 px'te yatay taşma yok. Hazır olmayan istasyon "Hazırlanıyor" gösterir. |
| E2 | Saf motorların taşınması (`src/museum/pre/engine/`) ve testleri | GearsGears testlerinin hepsi müze deposunda geçer (Vitest eklenir veya `node --test`). |
| E3 | Şablon cihaz: Pascaline (`devices/pascaline.js`): model, `createOS`, tur (en az 8 parça), 3 ders, parçaya ayırma | 999 + 1 = 1000 elde zinciri 3B'de görünür. Dersler kendiliğinden tamamlanır. Parça sökülünce açıklanan arıza oluşur. |
| E4 | Kalan 9 başyapıt: Antikythera, Güneyi gösteren araba, Fark Makinesi, Diferansiyel Analizör, yaylı saat (fuze), kademeli silindir (Leibniz/Arithmometre/Odhner/Curta tek modelde), Jacquard, müzik kutusu, Kelvin gelgit makinesi. Her biri ayrı PR. | Her cihazın kabul ölçütü GearsGears PLAN.md'deki ölçüttür. Örnek: Antikythera'da MÖ 208 Ay tutulması doğru Saros hücresinde. |
| E5 | Diğer 26 istasyon: hafif cihaz sayfası (model + kısa tur + 1 ders) veya müze tarzında istasyon sayfası. Hangisinin seçildiğini gerekçesiyle yaz. | 39 istasyonun hepsi açılır. Her birinde kaynak listesi var. |
| E6 | Atölye "Dişli tezgâhı" | Kullanıcı 5 parçalı düzenek kurar. Oran ve yön doğru. Kilitlenme uyarısı çıkar. |
| E7 | Müze geneline yayılan özellikler: oynatıcıda klavye denetimi, PNG görüntü, parçalara ayırma. Gerekirse A4 sayfaları. | Eski cihazlarda gerileme yok. Bütün cihaz sayfaları konsol hatasız. |
| E8 | GearsGears deposunu yönlendirme | **Önce Kaan'a sor.** Seçenekler: (a) gearsgears sitesine "Müzeye taşındı" bağlantısı ve yönlendirme, (b) iki site birlikte yaşar. |
| E9 | Son denetim | 50 + 39 cihaz taraması, erişilebilirlik (etiket, odak, kontrast ≥ 4,5:1), 390 px, 4× CPU yavaşlatma ölçümü (TBT). |

### 5. Kurallar

- **Dürüstlük:**
  - Sayı ve tarih kaynaktan gelir.
  - Ölçülmeyen kazanç iddia edilmez. Her sayı CONFIRMED (ölçüldü) ya da ESTIMATED (tahmin) etiketi alır.
  - Kopyalanmayan, test edilmeyen şey "yapıldı" diye yazılmaz.
- **Telif:** logo veya marka kopyası yok. Gerçek nesneler özgün kodla modellenir.
- **Kalite (her değişiklikten sonra):**
  - `npm run build` temiz.
  - Testler geçer.
  - Playwright ile masaüstü ve 390 px ekran görüntüsü alınır, görüntü açılıp okunur.
  - Konsol hatası 0.
- **Performans:**
  - 3B kod yalnız cihaz sayfasında yüklenir. Ana sayfa paketi büyümez.
  - Boyut bütçesi koy ve CI'da denetle. Örnek: gearsgears `scripts/size-check.mjs`.
- **Sürüm ve kayıt:**
  - Her aşama `package.json` sürümünü yükseltir: E1 → 0.2.0, E2 → 0.3.0 …
  - Her aşama `CHANGELOG.md` dosyasına iki dilli bir satır ekler.
  - Commit mesajı İngilizce, kısa.
  - Her PR açıklamasında ne yapıldığı, nasıl denetlendiği ve ölçüm sonuçları yazar.
- **Git:**
  - Her PR için `origin/main` dalından yeni bir dal açılır.
  - Force-push yok.
  - Varsayılan dal ayarına dokunma, Kaan'a bırak.
- **Yazım:** Kaan'a yazılan her rapor Türkçe ve ASD-STE100 kurallarında olur.
  - Önce sonuç yazılır.
  - Cümleler kısa olur, emoji kullanılmaz.
  - Rapor "Şimdi yapılacak ilk şey: …" cümlesiyle biter.
- **Ne zaman sor:**
  - Yalnız geri dönüşü zor işlerde Kaan'a sor: E8, veri biçimi değişikliği, büyük bağımlılık.
  - Diğer her şeyde onay bekleme. Aşamaları sırayla bitir.

### 6. Başla

1. Bölüm 1'i oku.
2. E0'ı yaz, birleştir.
3. E1'den başlayarak aşamaları sırayla yap.
4. Her aşamanın sonunda kısa bir durum raporu ver: sürüm, PR, commit, denetimler, açık kalanlar.

---

## Ek: GearsGears'ın bugünkü durumu (2026-12-10)

| Konu | Değer |
|---|---|
| Sürüm | 1.9.0 (main 502139c) |
| Canlı | https://kaansavukduran.github.io/gearsgears/ |
| Test | 61 test, tip kontrolü (`noUnusedLocals` açık) |
| Boyut | giriş JS 123 KB gzip (bütçe 140), 3B oynatıcı 93,5 KB gzip (bütçe 110) |
| Denetim | 39 istasyon taraması 0 hata, erişilebilirlik ve kontrast 0 sorun |
| Açık | Freeth Table S2 ile glif glif karşılaştırma (reCAPTCHA nedeniyle okunmadı). Carman ve Evans 2014 okunmadı. Gerçek telefonda 3B ölçümü yok. Varsayılan dal hâlâ `ccr-885a8e4f-2sno72`. |
