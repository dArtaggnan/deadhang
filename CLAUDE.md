# Deadhang

Tek kullanıcılı, Türkçe calisthenics ve günlük hedef takip uygulaması. Giriş, hesap, sosyal özellik ve sunucu yok.

## Çalışma kuralları
- Aşamalar sırayla yapılır. Her aşamanın sonunda: test et, commit at, nasıl deneneceğini yaz, **dur**. Kullanıcı onaylamadan sonrakine geçme.
- İstenmeyen özellik ekleme. Fikir varsa öner, yapma.
- Arayüz metinleri Türkçe; kod adları İngilizce, yorumlar Türkçe.
- Git kimliği GitHub noreply adresidir; repo herkese açık, gerçek e-posta commit'e girmesin.

## Aşamalar
1. Temel yapı, tasarım, günlük hedefler, Bugün ekranı, PWA, JSON yedekleme, GitHub Pages yayını.
2. İskelet sistemi ve 6 hareket (şınav, barfiks, squat, plank, lunge, leg raise), `#/onizleme`. Animasyon kalitesi onaylanmadan diğer hareketlere geçilmez.
3. Haftalık program, şablonlar ve süreli oturum, bu 6 hareketle uçtan uca.
4. Kalan 54 hareket, onarlı gruplar.
5. Geçmiş, grafikler, ilerleme önerileri.

Sekmeler ancak ekranları hazır olunca görünür.

## Teknik
- React + TypeScript + Vite, Dexie, vite-plugin-pwa, Vitest, Playwright. Yönlendirici ve grafik kütüphanesi yok.
- GitHub Pages: `base` `/deadhang/`; adresler `#/...` biçiminde (yenilemede 404 olmasın).
- `main`'e her push testleri çalıştırır ve yayınlar.
- Yeni sürüm kendiliğinden yenilenmez; kullanıcıya sorulur (antrenman ortasında sayfa yenilenmesin).

### Komutlar
- `npm run dev`, `npm test`, `npm run build`, `npm run e2e`
- `npm run icons`: ikonları `scripts/icon.svg` dosyasından üretir.

## Veri kuralları
- Gün, cihazın yerel tarihine göre `YYYY-MM-DD` metnidir. `toISOString()` ile gün hesaplama (UTC'ye kayar).
- Hedef sayısı ve günleri `goalVersions` tablosunda yürürlük tarihiyle tutulur. Değişiklik bugünden başlar, geçmişi etkilemez.
- Günün toplamı saklanmaz, kayıtlardan hesaplanır. 3. aşamada antrenman tekrarları da set kayıtlarından okunur, `entries` tablosuna **kopyalanmaz**; çift sayım böyle önlenir.
- Hareket hedefine hangi hareketlerin sayılacağını kullanıcı hedefte seçer (`exerciseIds`).
- Hedef kaldırılınca silinmez, `archivedFrom` alır; geçmiş kayıtları durur.
- Kalori: hedefi kullanıcı girer, varsayılan sayı önerilmez. Kilo verme veya düşük kalori önerisi yok.
- İçe aktarma önce doğrular, onay alır, sonra cihazdaki verinin **yerine geçer** (birleştirme yok).
- Şema değişince Dexie sürümünü artır ve eski yedeklerin açıldığını test et.

## Tasarım
- Doğal kırmızı, siyah ve gri. Neon, parlama, renk geçişi, cam efekti yok. Renkler `src/styles/tokens.css` içinde.
- Kırmızı ilerlemeyi ve ana eylemi gösterir, süs için kullanılmaz.
- Yazı tipi Barlow, sayılar ve başlıklar Barlow Condensed; paketle gelir, internet gerekmez.
- Önce iPhone: tek elle kullanım, dokunma alanı en az 48 px, giriş alanlarında yazı en az 16 px (iOS yakınlaştırmasın).
- Kaçırılan gün veya eksik hedef için suçlayıcı metin yok.

## Animasyon (2. aşamadan itibaren)
- Figür gri, yüzsüz, atletik kaslı bir insan; vücut geliştirici kadar iri değil. İnce çizgi çöp adam değil, ortak iskeletin üstüne giydirilmiş gövde.
- Pozlar veri dosyasında yalnızca eklem açılarıdır; ara kareler hesaplanır.
- Uzuv boyu sabit, temas eden el/ayak kaymaz, eklem ters bükülmez. Üçü de her harekette otomatik test edilir.
- Çalışan kas doğal kırmızıyla vurgulanır. `prefers-reduced-motion` ayarına uyulur.

## Tuzaklar
- `useEffect(() => window.scrollTo(...))` yazma: Chromium'da Promise döner, React onu temizleme işlevi sanıp çöker. Gövdeyi süslü parantezle yaz.
- Akış testleri hem WebKit (iPhone) hem Chromium'da çalışmalı; hatalar motora göre değişiyor.
- iOS klavyesi sayfayı küçültmez, üstünü örter. Alttaki pencereler `visualViewport` ile klavyenin üstüne taşınır (`EntrySheet`).
