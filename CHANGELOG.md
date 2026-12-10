# Değişiklik kaydı · Changelog

Sürüm numaraları [SemVer](https://semver.org/) kuralına uyar. Version numbers follow SemVer.

## 1.9.0 · 2026-12-10

- Tema ilk açılışta cihazın açık/koyu ayarını izler. Düğmeyle seçilen tema kaydedilir ve cihaz ayarından önce gelir.
  The theme follows the system setting until you pick one; your choice is saved and wins.
- Tema düğmesinin etiketi ne yapacağını söyler ("Açık temaya geç").
  The theme button says what it does ("Switch to light theme").
- Tarayıcı çubuğu rengi (theme-color) sayfa rengini izler.
  The browser bar colour follows the page.

## 1.8.0 · 2026-12-10

- "İçeriğe geç" bağlantısı: Tab ile ilk odaklanan öğe, menüyü atlar.
  "Skip to content" link as the first Tab stop.
- "/" tuşu zaman çizgisinde arama kutusuna gider.
  "/" focuses the station search on the timeline.
- Sayfa değişince odak yeni içeriğe geçer; ekran okuyucu yeni sayfayı okur.
  Focus moves to the new content on navigation.

## 1.7.0 · 2026-12-10

- İlerleme yedeği (ana sayfa): ilerleme kısa bir kod olur (örnek: `GG1-35x7`). Kodu kopyala, başka cihazda yapıştır ve yükle. Kodda denetim karakteri var: yanlış yazılan kod reddedilir.
  Progress backup: a short code you can copy and load on another device; a check character rejects typos.
- "İlerlemeyi sıfırla" düğmesi, onay sorusuyla.
  "Reset progress", with a confirmation.

## 1.6.0 · 2026-12-10

- Telefonda 3B araç çubuğu kısaldı: "Görünüm:" öneki gizli, düğmeler tek satıra sığar ve modeli daha az kapatır. Ekran okuyucu yine tam metni okur.
  On phones the 3D toolbar fits one row; the "View:" prefix is visually hidden but still read by screen readers.
- Görünüm düğmesi ekran okuyucuya seçili görünümü de söyler (önce yalnız "Görünüm" diyordu).
  The view button now announces the current view.

## 1.5.0 · 2026-12-10

- Site güncellenince alt kısımda "Yeni sürüm yüklendi" bildirimi ve "Yenile" düğmesi çıkar.
  When the site updates, a notice with a "Reload" button appears.
- Ağ kesilince "Çevrimdışısın" bildirimi çıkar. Ağ gelince kaybolur.
  An offline notice appears while the network is down.

## 1.4.0 · 2026-12-10

- Ana sayfada ilerleme çubuğu: kaç istasyonun tamamlandığını gösterir. Her çağ başlığında o çağın sayısı var.
  Progress bar on the timeline, with a count per era.
- "Devam et" bağlantısı ilk tamamlanmamış istasyonu açar.
  A "Continue" link opens the first station not yet done.
- İstasyon arama: ad, mekanizma, tarih veya numara ile süzer.
  Station search by name, mechanism, date or number.
- Ana sayfa ilerlemeyi bir kez okur (önce her kart için ayrı okuyordu).
  The timeline reads progress once instead of once per card.

## 1.3.0 · 2026-12-10

- Antikythera düzeneği çalışırken ana iş parçacığı daha az yüklenir. Ay adı biçimleyicisi her karede yeniden kurulmaz. Okuma satırı yalnız değişince yazılır. Ölçüm: 4× yavaşlatılmış mobil işlemci, 6 saniye animasyon, 5 tekrar, medyan. `read` süresi 473 ms'den 84 ms'ye indi. Toplam JS süresi 1227 ms'den 841 ms'ye indi.
  Antikythera runs lighter: the month formatter is built once per language and the readout is written only on change. Lab median of 5 runs, 4× CPU, 6 s: `read` 473 → 84 ms; total JS 1227 → 841 ms.
- Kullanılmayan kod silindi: `meshPoint`, `toScreen`, `axleAt`. TypeScript artık kullanılmayan değişken ve parametreyi hata sayar.
  Dead code removed; `noUnusedLocals` and `noUnusedParameters` are on.

## 1.2.0 · 2026-12-10

- Çevrimdışı kullanım: site ilk ziyaretten sonra internet olmadan açılır, 3B sahneler dahil. PDF dosyaları önbelleğe girmez.
  Offline use: after the first visit the site opens without a network, 3D scenes included. PDFs are not cached.
- Kurulabilir uygulama (PWA: Progressive Web App): simge, uygulama bildirimi (manifest), tema rengi.
  Installable app: icon, web app manifest, theme colour.

## 1.1.0 · 2026-12-10

- 3B oynatıcı klavyeyle tam kullanılır: oklar döndürür ve eğer, + ve − yakınlaştırır, R görünümü sıfırlar, O içini açar, F tam ekran yapar. Sol ve sağ ok zamanı kaydıran sahnelerde Shift ile döndürür.
  The 3D player works fully from the keyboard: arrows orbit and tilt, + and − zoom, R resets, O opens, F toggles full screen.
- 3B oynatıcıya "Görüntü" düğmesi: görünümü PNG olarak kaydeder.
  New "Image" button saves the current 3D view as PNG.
- Sayfa altında sürüm numarası ve bu kayıt.
  The page footer shows the version and links to this log.

## 1.0.0 · 2026-12-09

İlk tam sürüm. First complete release.

- 39 istasyon, TR/EN, Atölye, Yapım Atlası, A4 sayfaları.
- Masaüstü 3B oynatıcı (Three.js): basit makineler, 10 başyapıt, Atölye önizlemesi, açılır görünüm.
- Antikythera: Freeth 2014 epoch tarihi ve Saros glif şeması.
- CI boyut bütçesi.
