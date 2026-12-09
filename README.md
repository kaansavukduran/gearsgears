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
