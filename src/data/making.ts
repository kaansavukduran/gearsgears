// Yapım Atlası: parçalar her dönemde nasıl yapıldı.
// Sıra ve kaynaklar src/data/making-sources.json ile aynı indekstedir (39 kayıt).
import type { L } from "./stations";
import SRC from "./making-sources.json";

export type PartKind = "gear" | "spring" | "shaft-bearing" | "screw" | "lathe" | "rope-pulley" | "metalwork" | "wood" | "program-media";

export const PART_KINDS: { id: PartKind; name: L }[] = [
  { id: "gear", name: { tr: "Dişli çark", en: "Gear wheel" } },
  { id: "spring", name: { tr: "Yay", en: "Spring" } },
  { id: "shaft-bearing", name: { tr: "Mil ve yatak", en: "Shaft and bearing" } },
  { id: "screw", name: { tr: "Vida", en: "Screw" } },
  { id: "lathe", name: { tr: "Torna tezgâhı", en: "Lathe" } },
  { id: "rope-pulley", name: { tr: "İp ve makara", en: "Rope and pulley" } },
  { id: "metalwork", name: { tr: "Metal işleme", en: "Metalwork" } },
  { id: "wood", name: { tr: "Ahşap parçalar", en: "Wooden parts" } },
  { id: "program-media", name: { tr: "Program ortamı (pim, kart)", en: "Program media (pins, cards)" } },
];

export interface MakingStep {
  part: PartKind;
  date: L;
  title: L;
  method: L;
  changed: L;
}

const l = (tr: string, en: string): L => ({ tr, en });
const s = (part: PartKind, date: L, title: L, method: L, changed: L): MakingStep => ({ part, date, title, method, changed });

export const MAKING: MakingStep[] = [
  s("gear", l("MÖ 2. yy sonu (tartışmalı)", "Late 2nd c. BC (debated)"), l("Antikythera bronz çarkları", "Antikythera bronze wheels"),
    l("Küçük bronz çarklar. Üçgen dişler elle yapıldı. Dişler yaklaşık 1,5 mm uzunlukta ve tam eşit değil.", "Small bronze wheels. The triangular teeth were made by hand. The teeth are about 1.5 mm long and not fully even."),
    l("Bilinen ilk dişli çark örneği.", "The first known example of gear wheels.")),
  s("gear", l("MÖ ~40–10 (Vitruvius); Ortaçağ değirmenleri", "c. 40–10 BC (Vitruvius); medieval mills"), l("Ahşap çark ve fener dişli", "Wooden cog wheel and lantern pinion"),
    l("Büyük ahşap çarka tek tek ahşap dişler (cog) takıldı. Dişler, iki diskin arasına dizilen çubuklardan oluşan fener dişliyi döndürdü.", "Wooden cogs were set one by one into a large wooden wheel. The cogs turned a lantern pinion: rods set between two discs."),
    l("Malzeme bronzdan ahşaba geçti. Çarklar metre boyutuna büyüdü.", "Material changed from bronze to wood. Wheels grew to a metre and more.")),
  s("gear", l("1386 veya önce (Salisbury, tartışmalı); örnekler ~1520", "1386 or earlier (Salisbury, disputed); examples c. 1520"), l("Demirci saat çarkı", "Blacksmith's clock wheel"),
    l("Demirciler dövme demirden çember ve kolları dövdü. Her diş elle işaretlendi ve tek tek biçimlendirildi.", "Smiths forged the rim and the crossings from wrought iron. Each tooth was marked by hand and shaped one by one."),
    l("Ahşaptan dövme demire geçiş. Saat için daha küçük ve sağlam çark.", "From wood to wrought iron. Smaller, stronger wheels for clocks.")),
  s("gear", l("1668–1672 (Humphrey Marsh, en eski örnek)", "1668–1672 (Humphrey Marsh, oldest surviving)"), l("Çark kesme makinesi", "Wheel-cutting engine"),
    l("Delikli bölme plakası çark taslağını eşit adımlarla döndürür. Dönen bir kesici her diş boşluğunu sırayla keser.", "A divided plate turns the wheel blank in equal steps. A rotating cutter cuts each tooth space in turn."),
    l("Diş aralığını artık göz değil makine belirler. Dişler eşitlenir.", "A machine, not the eye, now sets the tooth spacing. Teeth become even.")),
  s("gear", l("1751 tarihli örnek; 1750–1770'ler kataloglar", "Dated example 1751; catalogues 1750s–1770s"), l("Katalogla satılan kesme makineleri", "Catalogue-sold cutting engines"),
    l("Lancashire atölyeleri çark kesme makinelerini üretti. Saatçiler bu makineleri katalogdan satın aldı.", "Lancashire workshops made wheel-cutting engines. Clockmakers bought them from catalogues."),
    l("Hassas alet bir ticaret malı oldu.", "The precision tool became a trade product.")),
  s("gear", l("~1774–1775 (yayın 1777)", "c. 1774–1775 (published 1777)"), l("Ramsden bölme makinesi", "Ramsden's dividing engine"),
    l("Hassas bir sonsuz vida büyük bir çarkı çok küçük adımlarla döndürür. Ramsden vidayı kendi vida torna tezgâhında kesti.", "A precise endless screw turns a large wheel in very small steps. Ramsden cut the screw on his own screw-cutting lathe."),
    l("Bölme hassasiyeti çok arttı. Önce bilimsel aletler için kullanıldı.", "Dividing accuracy rose sharply. It served scientific instruments first.")),
  s("gear", l("Sikloid: kaşifi bilinmiyor; Euler 1754–55 ve 1765; Willis ~1838", "Cycloid: inventor unknown; Euler 1754–55 and 1765; Willis c. 1838"), l("Diş biçimi teorisi", "Theory of tooth shape"),
    l("Sikloid dişler yuvarlanan bir daireyle çizildi. Daha sonra evolvent (involute) diş yaygınlaştı. Evolvent dişler eksen mesafesi biraz değişse de düzgün döner.", "Cycloidal teeth were drawn with a rolling circle. Later the involute tooth spread. Involute teeth run smoothly even when the centre distance changes a little."),
    l("Diş biçimi artık deneme ile değil, geometri ile seçildi.", "Tooth shape was now chosen by geometry, not by trial.")),
  s("gear", l("1864 patent, 1865 freze (J. R. Brown)", "1864 patent, 1865 milling machine (J. R. Brown)"), l("Biçimli freze çakısı", "Formed milling cutter"),
    l("Bir diş boşluğu biçimindeki freze çakısı her boşluğu sırayla keser. Bölme başlığı taslağı bir sonraki boşluğa çevirir.", "A cutter shaped like one tooth space cuts each space in turn. An indexing head turns the blank to the next space."),
    l("Fabrika üretimi başladı. Çakı bilenince biçimi bozulmaz.", "Factory production began. The cutter keeps its shape after sharpening.")),
  s("gear", l("1856 (Schiele patenti); 1897 (Pfauter)", "1856 (Schiele patent); 1897 (Pfauter)"), l("Azdırma (hobbing)", "Hobbing"),
    l("Vida biçimli bir kesici (azdırma çakısı) ve çark taslağı birlikte döner. Dişler sürekli olarak oluşur.", "A screw-shaped cutter (hob) and the blank turn together. The teeth form continuously."),
    l("Diş tek tek değil, sürekli üretilir. Bugün de ana yöntemdir.", "Teeth are generated continuously, not one by one. It is still the main method today.")),
  s("gear", l("1896 (Fellows)", "1896 (Fellows)"), l("Dişli planyası", "Gear shaper"),
    l("Çark biçimli sert bir kesici aşağı yukarı gider. Kesici ve taslak birlikte yuvarlanır.", "A hard cutter shaped like a gear moves up and down. The cutter and the blank roll together."),
    l("İç dişliler ve omuzlu çarklar da kesilebildi.", "Internal gears and shouldered wheels could also be cut.")),
  s("gear", l("1913–1918 (Maag, kaynaklar farklı)", "1913–1918 (Maag, sources differ)"), l("Dişli taşlama", "Gear grinding"),
    l("Sertleştirilmiş dişlerin yüzeyi taşlama taşıyla düzeltilir.", "The flanks of hardened teeth are trued with a grinding wheel."),
    l("Sertleştirmeden sonra hassasiyet korunur.", "Accuracy is kept after hardening.")),

  s("spring", l("Tunç Çağı (erken mi geç mi, tartışmalı; bileşik yay)", "Bronze Age (early or late, debated; composite bow)"), l("Yay (silah) ve ahşap yaylar", "Bows and wooden springs"),
    l("Enerji ahşabı bükerek depolanır. Bileşik yay boynuz, ahşap ve sinirin tutkalla yapıştırılmasıyla yapılır.", "Energy is stored by bending wood. A composite bow glues horn, wood and sinew together."),
    l("İlk enerji depolayan parça.", "The first part that stores energy.")),
  s("spring", l("~1430–1435 (Burgonya saati)", "c. 1430–1435 (Burgundy clock)"), l("Çelik zemberek ve fuze", "Steel mainspring and fusee"),
    l("Sarmal çelik zemberek saati sürer. Fuze, yayın azalan kuvvetini dengeler. Kaynağa göre ilk zemberekler sertleştirilmeden ve menevişlenmeden yapıldı.", "A coiled steel mainspring drives the clock. The fusee evens out the weakening force. The first mainsprings were made of steel without tempering or hardening."),
    l("Ağırlık yerine yay: taşınabilir saat mümkün oldu.", "Spring instead of weight: portable clocks became possible.")),
  s("spring", l("1780 kitabı ve 19. yy el kitapları", "1780 text and 19th-c. manuals"), l("Elle yay yapımı", "Hand spring making"),
    l("Yuvarlak çelik tel ölçüye kadar dövülür. Uçlar delinir ve eğelenir. Yay sarılır, yağda sertleştirilir, mavi renge kadar menevişlenir (temper).", "Round steel wire is hammered to a gauge. The ends are punched and filed. The spring is coiled, hardened in oil and tempered until blue."),
    l("Bu yöntem belgelenmiş en eski yay yapım tarifidir.", "This is the oldest documented recipe for making springs.")),
  s("spring", l("1675 (Huygens yayımladı; Hooke iddiası tartışmalı)", "1675 (Huygens published; Hooke's claim disputed)"), l("Kıl yay (balans yayı)", "Balance spring (hairspring)"),
    l("İnce çelik tel çekilir, yassılaştırılır ve spiral sarılır. Balans çarkının salınımını düzenler.", "Fine steel wire is drawn, flattened and coiled into a spiral. It regulates the swing of the balance wheel."),
    l("Cep saatinin doğruluğu çok arttı.", "Watch accuracy rose sharply.")),
  s("spring", l("1740'lar (Huntsman)", "1740s (Huntsman)"), l("Pota çeliği", "Crucible steel"),
    l("Huntsman çeliği kil potalarda eritti. Böylece yay için düzgün çelik elde etti.", "Huntsman melted steel in clay crucibles. This gave uniform steel for springs."),
    l("Yay çeliği her yerde aynı kalitede oldu.", "Spring steel became uniform throughout.")),
  s("spring", l("~1830–1834; ısıl işlem patenti 1853/1854", "c. 1830–1834; heat-treatment patent 1853/1854"), l("Çekme yay teli", "Drawn spring wire"),
    l("Çelik tel kalıplardan çekilir. Özel ısıl işlem teli çok sağlam yapar.", "Steel wire is drawn through dies. A special heat treatment makes it very strong."),
    l("Yay teli fabrikada, uzun ve eşit üretildi.", "Spring wire was made in factories, long and even.")),
  s("spring", l("17. yy ortası; Elliott patenti 1804 (eliptik yay)", "Mid-17th c.; Elliott's 1804 patent (elliptical springs)"), l("Yaprak yay", "Leaf spring"),
    l("Üst üste dizilen çelik yapraklar arabayı taşır. Elliott'un 1804 patenti eliptik yayı kapsar: uçlarından birleşen iki yay yayı.", "Stacked steel leaves carry the carriage. Elliott's 1804 patent covered the elliptical spring: two arcs joined at their tips."),
    l("Yay, saatten taşıtlara geçti.", "Springs moved from clocks to vehicles.")),

  s("shaft-bearing", l("Roma dönemi", "Roman period"), l("Ahşap dingil ve gres", "Wooden axle and grease"),
    l("Ahşap dingil, içi demir burçlu ahşap göbekte döner. Kaynatılmış zeytin tortusu veya domuz yağı ile yağlanırdı.", "A wooden axle turns in a wooden hub lined with iron bushings. It was greased with boiled olive lees or pig fat."),
    l("Bronz burç iddiası kaynakla doğrulanmadı.", "The claim of bronze bushings was not confirmed.")),
  s("shaft-bearing", l("1704 (İngiliz patenti 371)", "1704 (English patent 371)"), l("Mücevher yatak", "Jewel bearing"),
    l("Delinmiş ve parlatılmış doğal yakut, saat milinin ucunu tutar.", "A drilled and polished natural ruby holds the pivot of a watch arbor."),
    l("Sürtünme ve aşınma çok azaldı.", "Friction and wear fell sharply.")),
  s("shaft-bearing", l("1902–1904 (Verneuil)", "1902–1904 (Verneuil)"), l("Sentetik yakut", "Synthetic ruby"),
    l("Alümina tozu alevde eritilir. Kristal yavaşça büyür.", "Alumina powder is melted in a flame. The crystal grows slowly."),
    l("Mücevher yatak ucuzladı ve yaygınlaştı.", "Jewel bearings became cheap and common.")),
  s("shaft-bearing", l("1794 (Vaughan); 1883 (Fischer)", "1794 (Vaughan); 1883 (Fischer)"), l("Bilyalı rulman", "Ball bearing"),
    l("1794: derin oluklarda dönen demir bilyeler. 1883: Fischer'in taşlama makinesi eşit boyda ve tam yuvarlak bilyeler üretti.", "1794: iron balls running in deep grooves. 1883: Fischer's machine ground balls of equal size and exact roundness."),
    l("Kayma yerine yuvarlanma: sürtünme azaldı.", "Rolling instead of sliding: less friction.")),

  s("screw", l("MÖ 1. yy (Vitruvius X.6)", "1st c. BC (Vitruvius X.6)"), l("Arşimet vidası yapımı", "Making an Archimedes' screw"),
    l("Yuvarlak bir kütüğün iki ucu 8 parçaya bölünür. Kütüğe boyuna ve enine çizgiler çizilir. Söğüt çubukları çapraz noktaları izleyerek sarmal biçimde çakılır. Üzerine tahta kaplanır.", "The two ends of a round log are divided into 8 parts. Lines are drawn along and around the log. Willow strips are nailed in a helix along the diagonal points. Boards cover them."),
    l("Sarmal, ilk kez ölçülü bir ızgarayla çizildi.", "The helix was first laid out with a measured grid.")),
  s("screw", l("~1775 (Ramsden); ~1797–1800 (Maudslay)", "c. 1775 (Ramsden); c. 1797–1800 (Maudslay)"), l("Vida açma tornası", "Screw-cutting lathe"),
    l("Ana vida, değişken dişlilerle iş miline bağlanır. Takım kızağı eşit hızla ilerler ve düzgün diş açar.", "A leadscrew is geared to the spindle by change wheels. The slide rest moves at an even rate and cuts a uniform thread."),
    l("Önce her vida elle ve farklıydı. Şimdi vidalar aynı oldu.", "Before, each screw was hand-made and different. Now screws matched.")),
  s("screw", l("1841 (Whitworth); 1864 (Sellers)", "1841 (Whitworth); 1864 (Sellers)"), l("Vida standardı", "Thread standard"),
    l("Whitworth 55° diş açısı ve sabit adımlar önerdi. ABD'de Sellers 60° standardını önerdi.", "Whitworth proposed a 55° thread angle and fixed pitches. In the US, Sellers proposed a 60° standard."),
    l("Bir fabrikanın vidası başka fabrikanın somununa uydu.", "One factory's bolt fitted another factory's nut.")),

  s("lathe", l("~MÖ 300 (Petosiris kabartması)", "c. 300 BC (Petosiris relief)"), l("İki kişilik kayışlı torna", "Two-person strap lathe"),
    l("Bir kişi kayışı çekerek parçayı ileri geri döndürür. İkinci kişi kesici aleti tutar.", "One person pulls a strap and turns the work back and forth. The second person holds the cutting tool."),
    l("Bilinen en eski torna resmi. Daha eski dönem kanıtları dolaylıdır (MÖ 8.–7. yy).", "The oldest known picture of a lathe. Earlier evidence is indirect (8th–7th c. BC).")),
  s("lathe", l("En geç 13. yy", "By the 13th c."), l("Sırıklı torna", "Pole lathe"),
    l("Pedala bağlı ip parçaya sarılır. Esnek bir sırık ipi geri çeker. Tek kişi çalışır.", "A cord from a treadle wraps the work. A springy pole pulls it back. One person works alone."),
    l("İki kişilik iş tek kişiye indi.", "A two-person task became a one-person task.")),
  s("lathe", l("17. yy (Moxon)", "17th c. (Moxon)"), l("Pedallı volanlı torna", "Treadle lathe with flywheel"),
    l("Pedal ve krank bir volanı döndürür. Parça sürekli aynı yönde döner.", "A treadle and a crank turn a flywheel. The work turns continuously in one direction."),
    l("İleri-geri dönmeden sürekli dönmeye geçiş.", "From back-and-forth to continuous rotation.")),
  s("lathe", l("1772 (Fransa); ~1775 (Ramsden); ~1797–1800 (Maudslay)", "1772 (France); c. 1775 (Ramsden); c. 1797–1800 (Maudslay)"), l("Takım kızağı ve metal torna", "Slide rest and all-metal lathe"),
    l("Kesici takım elle değil, vidalarla hareket eden kızakta tutulur. Maudslay kızağı ana vida ve değişken dişlilerle birleştirdi.", "The tool is held in a slide moved by screws, not by hand. Maudslay combined the slide rest with a leadscrew and change wheels."),
    l("Makine yapan makine: takım tezgâhı çağı başladı.", "Machines that make machines: the machine-tool age began.")),

  s("rope-pulley", l("~MÖ 4000–3500 (Mısır)", "c. 4000–3500 BC (Egypt)"), l("İp bükme", "Rope twisting"),
    l("Lifler bükülerek iplik, iplikler bükülerek kol, kollar bükülerek halat olur. Ağır halatlar papirüs saplarından yapıldı.", "Fibres are twisted into yarn, yarn into strands, strands into rope. Heavy ropes were made from papyrus stems."),
    l("İlk çekme elemanı.", "The first tension element.")),
  s("rope-pulley", l("18. yy (Chatham, tarih tartışmalı); buhar 1836", "18th c. (Chatham, date disputed); steam 1836"), l("Halat yolu (ropewalk)", "Ropewalk"),
    l("Kollar ~346 m uzunluğundaki bir yolda serilir ve bükülür. Büyük bir halat için 200'den fazla işçi gerekirdi.", "Strands are laid along a walk of about 346 m and twisted. A large cable needed more than 200 workers."),
    l("Halat boyu ve kalitesi standart oldu. Sonra buhar gücü geldi.", "Rope length and quality became standard. Steam power came later.")),
  s("rope-pulley", l("1803–1808 (Portsmouth)", "1803–1808 (Portsmouth)"), l("Makara bloğu fabrikası", "Block mills"),
    l("Brunel tasarladı, Maudslay yaptı. Her makine tek bir işlem yapar: kesme, delme, oyma, biçimlendirme. 1808'de 130.000 blok üretildi.", "Brunel designed and Maudslay built them. Each machine does one step: sawing, boring, mortising, shaping. 130,000 blocks were made in 1808."),
    l("Seri üretimin ilk örneklerinden biri.", "One of the first examples of mass production.")),

  s("metalwork", l("MÖ 5. binyıl ortası; Nahal Mişmar ~MÖ 4500–3800", "Mid-5th millennium BC; Nahal Mishmar c. 4500–3800 BC"), l("Kayıp mum döküm", "Lost-wax casting"),
    l("Mumdan model yapılır ve kille kaplanır. Mum eritilip akıtılır. Boşluğa erimiş metal dökülür. Kalıp kırılır.", "A wax model is made and covered with clay. The wax is melted out. Molten metal is poured into the space. The mould is broken."),
    l("Karmaşık metal biçimler mümkün oldu.", "Complex metal shapes became possible.")),
  s("metalwork", l("Yüzyıllarca elle; makine ~1750; yaygınlık 19. yy ortası", "By hand for centuries; machine c. 1750; common by mid-19th c."), l("Eğe", "File"),
    l("Dövülmüş bir çubuğa her diş keski ve çekiçle tek tek vurulur. Sonra eğe sertleştirilir.", "Each tooth is struck into a forged blank with a chisel and hammer. Then the file is hardened."),
    l("Eğe, el yapımı çarkın ana aletiydi.", "The file was the main tool for hand-made wheels.")),
  s("metalwork", l("1351 Augsburg, 1360 Nürnberg; 14. yy su gücü", "1351 Augsburg, 1360 Nuremberg; water power 14th c."), l("Tel çekme", "Wire drawing"),
    l("Metal, gittikçe daralan deliklerden çekilir. Ağır çekmeyi su değirmenleri yaptı.", "Metal is pulled through holes that get smaller. Water mills did the heavy drawing."),
    l("Uzun ve eşit tel: yay ve pim için ham madde.", "Long, even wire: raw material for springs and pins.")),
  s("metalwork", l("1740'lar (Huntsman)", "1740s (Huntsman)"), l("Pota çeliği", "Crucible steel"),
    l("Çelik kil potada tamamen eritilir. Sonuç her yerde aynı sertlikte çeliktir.", "Steel is fully melted in a clay crucible. The result has the same hardness throughout."),
    l("Yay, eğe ve kesici takım kalitesi arttı.", "The quality of springs, files and cutting tools rose.")),

  s("wood", l("Ortaçağ – 19. yy", "Middle Ages – 19th c."), l("Değirmen ahşap dişleri", "Millwright's wooden cogs"),
    l("Elma, kiraz, gürgen, kayın veya armut ağacından dişler kesilir. Dişler ahşap veya dökme demir çarka geçirilir. Kırılan diş tek başına değiştirilir.", "Cogs are cut from apple, cherry, hornbeam, beech or pear. They are set into a wooden or cast-iron wheel. A broken cog is replaced on its own."),
    l("Demir ile ahşap diş birlikte çalıştı: ahşap sessiz ve değiştirilebilir.", "Iron and wooden teeth worked together: wood is quiet and replaceable.")),

  s("program-media", l("1796 (Favre, tartışmalı)", "1796 (Favre, contested)"), l("Müzik kutusu silindiri", "Music box cylinder"),
    l("Pirinç silindire delikler açılır. Pimler deliklere çakılır. Pimler tornada aynı yüksekliğe getirilir. Silindirin içi reçineyle doldurulur.", "Holes are drilled in a brass cylinder. Pins are driven into the holes. The pins are trued to one height on a lathe. The cylinder is filled with cement."),
    l("Program, metale çakılan pimlerle saklandı.", "The program was stored as pins in metal.")),
  s("program-media", l("1804 patent; 1815 sonrası güvenilir", "1804 patent; reliable after 1815"), l("Jacquard kartları", "Jacquard cards"),
    l("Mukavva kartlar zincir gibi birbirine bağlanır. Her kart bir sıra dokumadır. Delikler, çengellerin hangi ipleri kaldıracağını seçer. Kartların nasıl delindiği kaynaklarda bulunamadı.", "Pasteboard cards are laced into a chain. Each card is one row of weave. The holes select which hooks lift which threads. Sources found do not say how the cards were punched."),
    l("Program değiştirilebilir oldu: kartı değiştir, deseni değiştir.", "The program became replaceable: change the card, change the pattern.")),
];

export const MAKING_SOURCES = SRC as { status: "SOURCED" | "DISPUTED" | "ASSUMED"; sources: { title: string; org: string | null; year: number | string | null; url: string; type: string }[] }[];

// İstasyon → ilgili yapım kayıtları (MAKING indeksleri). Tarih sırası korunur.
export const STATION_MAKING: Record<string, number[]> = {
  "bow-drill": [11, 29], wheel: [18], shaduf: [29], pulley: [29], windlass: [29, 18],
  "archimedes-screw": [22], ctesibius: [32], "first-gears": [0], saqiya: [1, 36], antikythera: [0, 32, 33],
  "water-mill": [1, 36], "trip-hammer": [36], odometer: [0], "hero-cart": [29],
  "su-song": [1], windmill: [1, 36], "al-jazari": [32, 25],
  "verge-clock": [2, 33], astrarium: [2, 32], "spring-clock": [12, 13], geneva: [3], schickard: [2, 33], pascaline: [2, 33],
  "pendulum-clock": [3, 33], leibniz: [2, 33], orrery: [4], "music-box": [37, 15], jacquard: [38], arithmometer: [4],
  "difference-engine": [7, 27], "analytical-engine": [7], "tide-predictor": [29], odhner: [7], "differential-analyzer": [8, 9], curta: [8],
};

/** Yapım kaydı → etkileşimli figür. */
export const MAKING_WIDGET: Record<number, "dividing" | "helix" | "temper" | "lostwax"> = { 3: "dividing", 13: "temper", 22: "helix", 32: "lostwax" };
