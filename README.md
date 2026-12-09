# GearsGears

Kaldıraçtan mekanik bilgisayara: makineleri icat sırasıyla kur, parçalarının nasıl yapıldığını öğren.
From the lever to the mechanical computer: build machines in the order they were invented, and learn how their parts were made.

Canlı / Live: https://kaansavukduran.github.io/gearsgears/

## Neler var / What is inside

- 39 istasyon, 6 çağ, icat sırası. Her istasyonda canlı figür, adımlar, "ilkel yazılım" karşılığı, görev ve kaynaklar.
  39 stations in 6 eras, in order of invention. Each has a live figure, steps, a "primitive programming" link, a task and sources.
- Atölye: çark, kremayer, sonsuz vida, Malta haçı, kam, kayış, eşapman ve sayaç ile serbest kurulum.
  Workshop: free building with gears, racks, worms, Geneva drives, cams, belts, escapements and counters.
- Yapım Atlası: her parçanın o dönemde nasıl yapıldığı ve yöntemin sonra nasıl değiştiği.
  Making Atlas: how each part was made in its era, and how the method changed later.
- Başyapıt figürleri: Antikythera kadranları, güneyi gösteren araba, Pascaline elde zinciri, Fark Makinesi, kademeli tambur, Jacquard kartı, müzik kutusu, fuze, gelgit makinesi, disk-tekerlek integratör.
  Masterpiece figures: Antikythera dials, south-pointing chariot, Pascaline carry chain, Difference Engine, stepped drum, Jacquard card, music box, fusee, tide predictor, wheel-and-disc integrator.

- 3B izometrik figürler: her düzenek ve her basit makine bir tezgâh üstünde, aynı modelle hareket eder. 2B görünüm de seçilebilir.
  3D isometric figures: every machine and simple machine stands on a bench and moves by the same model. The 2D view can still be chosen.
- 3B masa oynatıcısı (Three.js): istasyonlar, basit makineler ve 10 başyapıt (Pascaline, Fark Makinesi, Antikythera, Jacquard ve diğerleri) döndürülebilir, yakınlaştırılabilir ve parçalarına ayrılabilir. WebGL yoksa izometrik görünüm açılır.
  3D desk player (Three.js): stations, simple machines and 10 masterpieces can be orbited, zoomed and opened up. Without WebGL the isometric view opens.
- A4 sayfaları: her istasyon için bir sayfa (`#/print/all`). Hazır PDF: `public/pdf/`.
  A4 sheets: one page per station (`#/print/all`). Ready PDFs: `public/pdf/`.

## Geliştirme / Development

```
npm ci
npm run dev     # yerel sunucu / local server
npm test        # testler / tests
npm run build   # dist/ (GitHub Pages)
```

`main` dalına her push GitHub Actions ile GitHub Pages'e yayınlanır.
Every push to `main` is deployed to GitHub Pages by GitHub Actions.

Plan: [docs/PLAN.md](docs/PLAN.md)

## Lisans / License

MIT — [LICENSE](LICENSE). `kit/` klasörü Anatomy kitinden alınmıştır ve kendi MIT lisansı vardır: [kit/LICENSE](kit/LICENSE).
