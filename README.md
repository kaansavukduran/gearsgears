# GearsGears

Kaldıraçtan mekanik bilgisayara: makineleri icat sırasıyla kur, parçalarının nasıl yapıldığını öğren.
From the lever to the mechanical computer: build machines in the order they were invented, and learn how their parts were made.

Canlı / Live: https://kaansavukduran.github.io/gearsgears/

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
