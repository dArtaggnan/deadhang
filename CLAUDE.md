# Deadhang

Tek kullanıcılı, Türkçe calisthenics ve günlük hedef takip uygulaması. Giriş, hesap, sosyal özellik yok. Kayıtlar cihazda durur; tek sunucu, yalnızca bildirimleri vaktinde gönderen küçük `server/` parçasıdır (kullanıcı seçti).

## Çalışma kuralları
- Aşamalar sırayla yapılır. Her aşamanın sonunda: test et, commit at, nasıl deneneceğini yaz, **dur**. Kullanıcı onaylamadan sonrakine geçme.
- İstenmeyen özellik ekleme. Fikir varsa öner, yapma.
- Arayüz metinleri Türkçe; kod adları İngilizce, yorumlar Türkçe.
- Git kimliği GitHub noreply adresidir; repo herkese açık, gerçek e-posta commit'e girmesin.

## Aşamalar
1. Temel yapı, tasarım, günlük hedefler, Bugün ekranı, PWA, JSON yedekleme, GitHub Pages yayını.
2. İskelet sistemi ve 6 hareket (şınav, barfiks, squat, plank, lunge, leg raise), `#/onizleme`. Animasyon kalitesi onaylanmadan diğer hareketlere geçilmez.
3. Haftalık program, şablonlar ve süreli oturum, bu 6 hareketle uçtan uca.
4. (Bitti: 60 hareket ve yeni hazır programlar.) Kalan 54 hareket, onarlı gruplar. 1. grup (duvar, eğimli, diz, geniş, elmas, decline, archer, pike şınav, bench dip, paralel dip); 2. grup (pseudo planche şınav, duvarda amuda duruş, dead hang, scapular pull-up, avustralya barfiksi, negatif barfiks, chin-up, geniş, L-sit ve archer barfiks); 3. grup (duvar oturuşu, sumo, jump, geri ve yan lunge, bulgarian split squat, destekli pistol, glute bridge, tek bacak glute bridge, calf raise). 4. grup (pistol squat, nordic curl negatifi, bird dog, crunch, dead bug, yan plank, russian twist, hollow hold, asılı diz çekme, asılı bacak kaldırma). 5. grup (superman, L-sit, tuck planche, jumping jack, high knees, mountain climber, burpee, bear crawl, kol çevirme, bilek ısınması). 6. grup (kedi-deve, kalça açma, hamstring, göğüs ve omuz esnetme).
5. (Bitti.) Geçmiş, grafikler, ilerleme önerileri.

Sekmeler ancak ekranları hazır olunca görünür.

## Teknik
- React + TypeScript + Vite, Dexie, vite-plugin-pwa, Vitest, Playwright. Yönlendirici ve grafik kütüphanesi yok.
- GitHub Pages: `base` `/deadhang/`; adresler `#/...` biçiminde (yenilemede 404 olmasın).
- `main`'e her push testleri çalıştırır ve yayınlar.
- Yeni sürüm kendiliğinden yenilenmez; kullanıcıya sorulur (antrenman ortasında sayfa yenilenmesin).

### Komutlar
- `npm run dev`, `npm test`, `npm run build`, `npm run e2e`
- `npm run icons`: ikonları `scripts/icon.svg` dosyasından üretir.
- `node scripts/poses.mjs [hareket]`: her hareketin başlangıç, orta ve bitiş pozunu `e2e/shots/pozlar-*.png` olarak çeker (önce `npm run build` ve `npm run preview -- --port 4173`).
- `node scripts/strip.mjs [hareket]`: bir turu eşit aralıklı karelere böler, `e2e/shots/serit-*.png` (sunucu gerekmez). `FROM`/`TO` (saniye) bir anı yakından gösterir. Akışı görmek için üç poz yetmez, buna bak.
- `npm run frames`: hareketlerin çerçevelerini `src/data/frames.ts` dosyasına yazar. Poz veya gövde çizimi değişince çalıştır; test eskisini yakalar.
- `node scripts/solve-pose.mjs`: el/ayak yerinden eklem açısı bulan yazım yardımcısı.

## Veri kuralları
- Gün, cihazın yerel tarihine göre `YYYY-MM-DD` metnidir. `toISOString()` ile gün hesaplama (UTC'ye kayar).
- Hedef sayısı ve günleri `goalVersions` tablosunda yürürlük tarihiyle tutulur. Değişiklik bugünden başlar, geçmişi etkilemez.
- Günün toplamı saklanmaz, kayıtlardan hesaplanır. 3. aşamada antrenman tekrarları da set kayıtlarından okunur, `entries` tablosuna **kopyalanmaz**; çift sayım böyle önlenir.
- Hareket hedefine hangi hareketlerin sayılacağını kullanıcı hedefte seçer (`exerciseIds`).
- Hedef kaldırılınca silinmez, `archivedFrom` alır; geçmiş kayıtları durur.
- Kalori: hedefi kullanıcı girer, varsayılan sayı önerilmez. Kilo verme veya düşük kalori önerisi yok.
- İçe aktarma önce doğrular, onay alır, sonra cihazdaki verinin **yerine geçer** (birleştirme yok).
- Şema değişince Dexie sürümünü artır ve eski yedeklerin açıldığını test et. Şu an Dexie 4, yedek biçimi 4; eski biçimli yedekler `parseBackup` içinde yükseltilir.

## Günlük seri
- `logic/streak.ts`: en az bir hedefin veya antrenmanın tamamlandığı gün seriyi uzatır. Programdaki dinlenme günü ve hiçbir şeyin planlı olmadığı gün seriyi ne uzatır ne bozar. Bugün bitmeden seri bozulmaz.
- Seri saklanmaz, kayıtlardan hesaplanır. Bugün ekranında sayı ve son 7 gün görünür; Geçmiş sekmesi aynı `historyOf`'u okur.

## Program ve oturum
- `planDays`: haftanın günü başına, yürürlük tarihiyle antrenman veya `null` (dinlenme). Her gün kendi bağımsız kopyasını taşır. Geçmiş program değişmez; seri ve haftalık oran buna dayanır.
- Blok türleri: `single`, `superset` (arada dinlenme yok), `circuit` (kısa geçiş). `buildSteps` antrenmanı ısınma/set/dinlenme adımlarına açar.
- Oturum `sessions` tablosunda durur ve her adımda yazılır; en çok bir tane `active` olabilir. Kalan süre saklanmaz, `logic/session.ts` içinde zaman damgasından hesaplanır.
- Oturumu yalnızca `changeSession(id, step, ...)` değiştirir: adım bu arada ilerlediyse işlem yok sayılır (çift dokunma).
- Setler `sets` tablosunda; kimliği `oturum:adım`, aynı set iki kez yazılamaz. Hedefler tekrarı buradan okur.
- Tekrar hedefine yalnızca tekrar, saniye hedefine yalnızca saniye ölçülü hareket bağlanır (`countableFor`).
- Bitişteki kolay/tam/zor saklanır; ilerleme önerisi bunu okur.
- Isınma süresi `WARMUP_MOVES` hareketlerine eşit bölünür ve animasyonla gösterilir (`templates.ts`, `Session.tsx`).
- iPhone'da kilitli ekranda ses çalmaz; süre yine doğru kalır.

## Geçmiş ve ilerleme önerileri
- `logic/history.ts`: ay ızgarası, haftalık oran, hareket başına günün en iyi seti ve rekor. Hiçbiri saklanmaz.
- Haftalık oran: her günün her planlı hedefi ve her planlı antrenman bir iş sayılır. Bugünün eksiği orana girmez; başka güne kayan antrenman o haftada yapılmış sayılır.
- `logic/progress.ts`: programdaki hareket, o hedefle son iki antrenmanda bütün setleriyle tamamlandıysa önerir. Araya eksik veya "zor" antrenman girerse önermez. Artış 1-2 tekrar veya 5 sn; hedef büyüyünce (itiş/çekiş 15, diğerleri 20 tekrar, 60 sn) zor alternatif öne geçer.
- Zor alternatif olmayan ekipmanı istemez, zorluğu en çok 2 basamak artırır, `isCalm` olana zıplama önermez.
- Program yalnızca kullanıcı onaylayınca değişir ve geri alınabilir. "Şimdi değil" oturumdaki `declined` alanına yazılır, sonraki antrenmandan sonra yeniden sorulabilir. Özette öneri ancak değerlendirme seçilince görünür.

## Hatırlatmalar ve bildirim sunucusu
- iPhone kapalı web uygulamasına zamanlayıcı vermez. `logic/reminders.ts` kayıtlardan "şu saatte şu metin" listesini üretir; `push.ts` her değişiklikte listeyi sunucuya gönderir, sunucu vakti gelince yollar. Yeni liste eskisinin yerine geçer.
- Sunucuya yalnızca liste ve bildirim adresi gider; kullanıcıya ekranda böyle söylendi, başka veri eklenmez. Sunucu hedefleri bilmez, kural yazılmaz.
- Su: son kayıttan `waterGap` sonra, 09:00-21:00 arası. Kalan hedefler `goalsAt`'ta tek bildirim, uyku 10:00. Kalori yalnızca hiç kayıt yoksa anılır. Antrenman: saatinden 5 dk önce. Uygulama açılmazsa hedefler 3, antrenmanlar 14 gün sonra susar.
- Başlama saati haftanın gününe aittir (`reminders.times`), antrenmana değil. Bildirimin açık olması ve cihaz kimliği localStorage'dadır, yedeğe girmez.
- `server/`: Cloudflare Workers, ücretsiz paket; her cihaz bir Durable Object. İmza anahtarını kendisi üretir, elle anahtar girilmez. Kurulum (hesap ve giriş kullanıcıda): `cd server && npm install && npm run login && npm run deploy`. Tarayıcı onayı komuta ulaşmazsa `npx wrangler login --device` (kodlu giriş) çalışır. Adres `.env` içindeki `VITE_PUSH_URL`'dedir (`deadhang-push.deadhang-push.workers.dev`); boşsa ekran bunu söyler. Uygulamayı yayınlamak sunucuyu güncellemez; `server/` değişince ayrıca `npm run deploy`.
- iPhone simülatörü web bildirimi alamaz (abonelik boş gelir). Sunucunun gönderimi Mozilla'nın gerçek servisiyle denendi.
- `npm run e2e` uygulamayı taklit sunucu adresiyle derler; `dist` yayın için kullanılmaz, yayını GitHub derler.

## Profil ve kişiye göre program
- `profile` tablosunda tek satır (`me`): yaş (girildiği günle), boy, ekipman, haftalık gün. Kilo ve en fazla tekrarlar `measurements` tablosunda gün gün durur; kimlik `gün:ölçü`, aynı gün ikinci giriş öncekinin yerine geçer.
- `pointsOf`: ilerleme çizgisi girilen ölçümlerden oluşur; antrenmanda son değeri **geçen** set de eklenir (saklanmaz, setlerden okunur). Geçmeyen set eklenmez.
- `logic/planner.ts` programı kurallarla üretir, rastgelelik yoktur. Hedefler en fazla tekrarın yaklaşık üçte ikisidir ve bilinen değeri asla aşmaz (test denetler). Bilinmeyen değer kolaydan başlar.
- Kilo ve boy yalnızca zıplamayı, ısınmayı ve dinlenmeyi ayarlar. BMI gösterilmez, kilodaki değişim iyi/kötü diye yorumlanmaz.
- Program önce önizlenir, kullanıcı onaylayınca haftanın yerine geçer ve geri alınabilir.

## Tasarım
- Doğal kırmızı, siyah ve gri. Neon, parlama, renk geçişi, cam efekti yok. Renkler `src/styles/tokens.css` içinde.
- Logo bara asılmış "D" harfidir. Logoda insan figürü kullanılmaz (kullanıcı istemedi).
- Her ekranın üstünde siyah alan (`.hero`) var; iPhone durum çubuğu (`black-translucent`) onun üstünde durur.
- Kırmızı ilerlemeyi ve ana eylemi gösterir, süs için kullanılmaz.
- Yazı tipi Barlow, sayılar ve başlıklar Barlow Condensed; paketle gelir, internet gerekmez.
- Yakınlaştırma kapalıdır: viewport, `touch-action: pan-x pan-y` (html ve dialog) ve `gesturestart`. Üçü birlikte durur; iOS yalnızca viewport'u dinlemeyebilir.
- Önce iPhone: tek elle kullanım, dokunma alanı en az 48 px, giriş alanlarında yazı en az 16 px (iOS yakınlaştırmasın).
- Kaçırılan gün veya eksik hedef için suçlayıcı metin yok.

## Animasyon
- Figür gri, yüzsüz, atletik kaslı bir insan; vücut geliştirici kadar iri değil. Ortak iskeletin üstüne giydirilmiş gövde.
- `src/skeleton/rig.ts` iskelet, açı tanımları, eklem sınırları ve ters kinematik; `motion.ts` ara kareler ve temas; `body.ts` gövde ve kas şekilleri; `Figure.tsx` oynatıcı.
- Pozlar `src/data/motions.ts` içinde yalnızca eklem açılarıdır. Yeni hareket: açıları yaz, `root` ve `contacts` ile sabit noktaları belirt, testleri çalıştır, üç pozun görüntüsüne **gözle bak**.
- Robot gibi görünmesin: figür ara pozlarda durmaz (hız korunur), serbest kollar ve baş gövdeyi biraz geriden izler, `hold` yalnızca dönüş noktalarında ve en çok 0,15 sn. Bir tekrar yaklaşık 2,5-3 sn; iniş çıkıştan yavaş.
- Her hareketi gerçek evreleriyle yaz (ör. lunge: topuk kalkışı, savurma, basış, dip, itiş, dönüş); iki uç poz yetmez.
- Yedi görünüm var: `side`, `back`, `front`, `stand`, `sit`, `tilt` ve `quarter` (çaprazdan ayakta duruş, üç boyutlu; kol çevirme). `stand` ayakta duran kişiye önden bakar (sumo, yan lunge): ayakların yeri `stance`, kalçanın yolu `shift`/`drop`/`depth` ile verilir, bacaklar üç boyutta çözülür. `tilt` yan plank içindir: önden bakılan gövde yana yatar.
- `front` (geniş, elmas, archer şınav) ve `sit` (russian twist) çaprazdan görünümdür ve gerçekten üç boyutludur: `solid.ts` gövdeyi kemik boyunca dizilmiş elips halkalarla kurar, kasları yüzeye açıyla yerleştirir. Düz önden bakış denendi, kullanıcı kalitesiz buldu; geri dönülmez. Kemik boyu derinlikle birlikte sabittir.
- Zıplama `jump: { up, down }` ile yazılır: kalça bu anlar arasında yerçekimi eğrisini izler. Anlar, kalkış ve inişte hız sıçramayacak biçimde seçilir; test denetler.
- Gövde yer değiştiriyorsa (burpee, bear crawl) `travel: true` ve kök `hip` kullanılır; yol pozdaki `shift`/`drop` ile yazılır, el ve ayaklar `contacts` + `during` ile basar. Aynı ayak iki ayrı yere basabilir.
- Kardiyo hareketleri `quick: true` alır: yumuşatma ve gecikme kısalır, testteki hız sınırı yükselir. Jumping jack'te ayakların açılması `step`, yükselmesi `rise` ile yazılır; ayak yalnızca havadayken açılır.
- Havada taşınan ayağın parmak ucu geriye uzar (`ankle` negatif), yoksa yere girer.
- Nesneler `props` ile verilir: `wall`, `bench`, `rail` (iki paralel bar; biri gövdenin arkasında, biri önünde), `barEnd` (ucundan görülen barfiks barı). Diz üstü hareketlerde kök nokta `knee`, topuk üstündekilerde `ankle` olur.
- Eller `src/skeleton/hands.ts` içinde: her harekette parmaklı, tutuşa göre seçilir (`hand`). Barı tutan el bara gerçekten değmeli, havada durmamalı.
- Yere basan el (`flat`) yandan alçalan bir kamadır: parmaklar birbirini örter, orta boğumda hafif kemerlidir, uçları yere değer. Parmaklar üst üste dizilmiş ayrı çubuklar gibi çizilmez (kullanıcı "uzaylı eli" dedi). `flatBack`'te başparmak izleyenin tarafındadır. Barı ucundan tutan el (`hook`) tek parça, yuvarlak bir yumruktur.
- Başparmak yönü: barı üstten tutan elde (`over`) içe, öbür ele bakar; önden ayakta serbest elde (`edge`) izleyene dönüktür. Yatarken gövdenin yanındaki eller yere değer.
- Üç boyutlu kolda kasların yönü kolun büküldüğü düzlemden bulunur (`hinge`), `pole`'dan değil; yoksa derin bükülmede kaslar ters yana sıçrar.
- Russian twist daha yandan görünür (`SIT_YAW`); kollar bir yanda bacakların önünde, öbür yanda arkasında çizilir. Komşu grupla birleşen şort `merge: true` alır, çevresine boşluk çizilmez.
- Arkadan görünümde sol yan sağın birebir aynasıdır (`mirrorBody`). Yatay hareketlerde `lying: true`.
- Uzuv boyu sabit, temas eden el/ayak kaymaz, eklem ters bükülmez, zemine batmaz, kareler arası sıçrama olmaz. Hepsi `skeleton.test.ts` ile her harekette denetlenir.
- Gerçekçilik ölçülü: uzuv kenarlarında ince gölge (`shade`), kas kenarında ara ton, yerde gölge (`shadow`). SVG filtresi veya renk geçişi kullanma, telefonda ağır kalır. Kulaklar başa yapışık ve küçük (kullanıcı kepçe kulak istemedi).
- Ana kas kırmızı, yardımcı kas soluk kırmızı. Yalnızca görünen figürler çalışır (IntersectionObserver).
- `prefers-reduced-motion` açıksa en zor pozda sabit durur; kullanıcı isterse oynatır.
- Önizleme: `#/onizleme`, sabit pozlar: `#/onizleme/pozlar`.

## Tuzaklar
- Geri dönüş `router.ts` içindedir: geri düğmesi `goBack`, kaydetme sonrası `returnTo` kullanır ve geçmişte geri gider; `go` ile üst sayfayı açma, yoksa kenardan kaydırınca kapanmış form geri gelir. Hedef türü listesi formla yer değiştirir (`replace`); yeni hedef kaydedilince Hedefler açılır.
- iPhone, ana ekrandan açılışta ekranı durum çubuğu kadar kısa sayabiliyor (WebKit 313800) ve alt sekmeler yukarıda kalıyor. `viewport.ts` gövdeyi gerçek ekran boyunda tutar (`--screen`) ve yerleşimi yeniden hesaplatır. iOS 18.1 simülatöründe hata görülmez.
- Hareketler ekranının süzgeci ve listedeki yeri `movesView` içinde durur; hareketten geri dönünce kaldığı yerden açılır (`App.tsx`).
- Düzenleme ekranında değişikliği render'daki eski değerden değil `latest` ref'inden türet; hızlı dokunuşta kayıp olur.
- E2E'de saat `page.clock` ile yönetilir; ana buton adım başında 600 ms basılamaz, önce `runFor(700)`.
- `useEffect(() => window.scrollTo(...))` yazma: Chromium'da Promise döner, React onu temizleme işlevi sanıp çöker. Gövdeyi süslü parantezle yaz.
- Akış testleri hem WebKit (iPhone) hem Chromium'da çalışmalı; hatalar motora göre değişiyor.
- iOS klavyesi sayfayı küçültmez, üstünü örter. Alttaki pencereler `visualViewport` ile klavyenin üstüne taşınır (`EntrySheet`).
