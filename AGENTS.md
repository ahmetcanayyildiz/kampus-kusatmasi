# AGENTS.md: Kampüs Kuşatması

Bu dosya, bu projede çalışan yapay zekâ kodlama ajanı (Antigravity, Claude Code, Codex...) için yazıldı. Projeyi
geliştiren öğrenci de okuyabilsin diye Türkçe ve sade tutuldu. Bir değişikliğe başlamadan önce bu dosyanın tamamını okuyun.

## Bu proje ne?

Işık Üniversitesi'nin Şile kampüsünde geçen, tarayıcıda oynanan, üçüncü şahıs kameralı bir açık dünya oyunu.
Oyuncu nizamiyeden girer, kampüste yürür, arabaya biner, görev yapar.
Kampüsün binaları ve yolları OpenStreetMap verisinden, yamaçlar gerçek yükseklik verisinden kodla üretilir; elle modelleme yoktur.

- Kitaplıklar: Vite, React 19, TypeScript, three.js, react-three-fiber, drei, zustand.
- Oyunun bütün yazıları Türkçedir. Koddaki adlar da Türkçedir (örneğin `binalar`, `gorevler`, `oyuncu`).
- Öğrenci bu oyunu proje olarak geliştiriyor: en az üç yeni görev ve kendi ürettiği görseller ekleyecek.

## Kurallar (bunlara her zaman uyun)

1. **Yalnızca açık lisanslı varlık.** Dışarıdan alınan her model, doku, ses ya da yazı tipi CC0 ya da açıkça ücretsiz
   ve serbest lisanslı olmalı. Eklediğiniz her varlığı kaynağı ve lisansıyla `CREDITS.md` dosyasına yazın.
   Lisansı belirsiz bir şeyi (Google Görseller'den bir resim, bir oyundan çıkarılmış model) eklemeyin.
2. **Öğrencinin kendi görselleri `public/ogrenci/` klasörüne** girer. Afişler, dokular, kendi çizdiği her şey orada durur.
   Dosya adlarında boşluk ve Türkçe harf kullanmayın (`afisim.png` olur, `Afişim 1.png` olmaz).
3. **Kare hızını koruyun.** Oyun laboratuvar bilgisayarlarında da akıcı çalışmalı. Oyun "Düşük" grafik ayarıyla açılır;
   H tuşuyla açılan kartta kare/sn yazar. Bir değişiklikten sonra Düşük ayarda 50 kare/sn'nin altına düşmeyin.
   Çok sayıda aynı nesne için `InstancedMesh` ya da birleştirilmiş geometri kullanın; her karede yeni nesne
   (`new THREE.Vector3()` gibi) oluşturmayın; gölge atan ikinci bir ışık eklemeyin.
4. **Çatışma yalnızca robot ve yaratıklarla.** 2026-12-17'de oyuna çatışma eklendi (`src/catisma/`, NOVA RIFT
   projesinden uyarlandı); hikâyede ve Hayatta Kal'da vardır, gezi modunda yoktur. Düşmanlar yalnızca robot ve yaratıklardır; insan karakterler
   (öğrenciler, yayalar) hiçbir zaman hedef olmaz ve zarar görmez. Araba bir yayaya yaklaşırsa yaya kenara zıplar.
5. **Marka yok, gerçek kişi yok.** Marka adı ya da logosu (kafeler yalnızca "Kafe", "Yemek"), üniversitenin logosu,
   gerçek bir kişinin adı ya da yüzü oyuna girmez. Tek istisna: "Okulu Kurtar" görevindeki "Şahin Hoca" gerçek bir hocadır ve
   adının kullanılmasına izin vermiştir (proje sahibinin beyanı, 2026-12-17); yüzü, soyadı ve fotoğrafı eklenmez. Başka oyunların adları, logoları, karakterleri, müzikleri ve sesleri kullanılmaz.
6. **Kaynak gösterimi kalır.** Ekranın sağ altındaki "© OpenStreetMap katkıda bulunanlar · Yükseklik: Mapzen Terrain Tiles"
   yazısı ve başlık ekranındaki "Katkılar" ekranı silinmez, gizlenmez.
7. **Üretilmiş dosyaları elle değiştirmeyin:** `src/veri/kampus.json` ve `src/veri/arazi.json` betiklerle üretilir.
8. **Önce `src/icerik/`.** Görev, konuşan öğrenci, afiş ve yeni bina eklemek için yalnızca `src/icerik/`
   klasöründeki listelere satır ekleyin. Oyun motorunu (`src/oyun/`, `src/dunya/`) ancak listelerle yapılamayan
   bir şey için değiştirin ve öğrenciye neyi neden değiştirdiğinizi söyleyin.
9. **Bitirmeden önce kontrol edin:** `npm run build` hatasız bitmeli (TypeScript denetimi de bunun içindedir),
   oyun tarayıcıda açılmalı ve konsolda kırmızı hata olmamalı.

## Klasör düzeni

```
kampus-kusatmasi/
├── AGENTS.md            bu dosya
├── OKU-BENI.md          öğrenci için başlangıç rehberi
├── CREDITS.md           her varlığın ve verinin kaynağı ve lisansı
├── LICENSE              kod MIT; varlıklar ve veri kendi lisanslarıyla
├── index.html           tek sayfa; oyun src/main.tsx ile başlar
├── package.json         komutlar (npm run dev, npm run build...)
├── vite.config.ts       derleme ayarı (göreli taban yolu)
├── ayarlar.json         nizamiye kapısı, oyuncunun başladığı yer, kat yüksekliği
├── binalar.json         binaların adı, etiketi, kat sayısı ve görünüşü (elle düzeltilebilir)
├── meydanlar.json       haritada olmayan kaplamalı meydanlar
├── data/                ham veri: OpenStreetMap (osm-raw.json) ve yükseklik karoları (terrarium-*.png)
├── scripts/             veriyi indiren ve dünyayı üreten Node betikleri
├── modeller/            isteğe bağlı: nizamiye.glb (varsa kodla kurulan kapının yerine kullanılır)
├── modelleme/           Blender betikleri: silah ve düşman modellerini üretir, müziği MP3'e çevirir (oyuna girmez)
├── public/
│   ├── ses/             geliş, komutan ve zafer müzikleri (src/oyun/muzikUret.ts ile üretildi)
│   ├── varliklar/       Kenney karakter ve araba modelleri (CC0)
│   ├── resimler/        bağlantı önizleme görseli (paylasim.jpg, index.html içindeki og:image)
│   └── ogrenci/         ÖĞRENCİNİN GÖRSELLERİ (örnek: ornek-afis.png)
└── src/
    ├── icerik/          ÖĞRENCİNİN DEĞİŞTİRECEĞİ LİSTELER
    │   ├── okuluKurtar.ts   ana görev: mesajlar, enerji kaynakları, dalgalar, komutan, transkript
    │   ├── gorevler.ts      görevler
    │   ├── kisiler.ts       konuşan öğrenciler
    │   ├── afisler.ts       afiş panoları
    │   ├── yeniBinalar.ts   OpenStreetMap'te olmayan binalar
    │   └── tipler.ts        bu listelerdeki alanların açıklaması
    ├── veri/            üretilmiş veri (elle değiştirmeyin): kampus.json, arazi.json
    ├── veri.ts          veriyi okur: binalar, yollar, nizamiye, yerBul()
    ├── arazi.ts         yükseklik: yerY(x, z) arazi, yuk(x, z) yol ve merdiven dahil
    ├── durum.ts         oyun durumu: arayüz (zustand) ve her karede değişenler (oyun nesnesi)
    ├── App.tsx          sahne: dünyayı, karakteri, arabayı, görevleri bir araya koyar
    ├── dunya/           çizilen dünya: arazi, binalar, çatılar, ağaçlar, gökyüzü, nizamiye, afişler
    ├── oyun/            oynanış: karakter, araba, kamera ve tuşlar (Denetim), görev motoru, yayalar, sesler
    ├── catisma/         çatışma: silahlar, düşmanlar ve yapay zekâ, arenalar, küreler, stil sayacı, efektler (ayarlar.ts)
    └── arayuz/          ekran üstü: başlık ekranı, radar, büyük harita, görev kutusu, afişler, yardım kartı
```

## Dünya nasıl üretilir?

Oyun açılırken internete çıkmaz; her şey projenin içindeki dosyalardan okunur. Dosyalar şu sırayla üretildi:

1. `npm run osm`: `scripts/osm-al.mjs`, kampüsün çevresindeki kutunun OpenStreetMap verisini Overpass API'den indirir
   ve `data/osm-raw.json` dosyasına yazar (binalar, yollar, merdivenler, kapılar, otoparklar, sahalar).
2. `npm run dunya`: `scripts/dunya-uret.mjs` ham veriyi oyunun koordinatlarına çevirir ve `src/veri/kampus.json`
   dosyasını yazar; `binalar.json` dosyasına yeni binaları ekler ama elle yazılmış değerleri korur.
   Ardından `scripts/arazi-uret.mjs` yükseklik karolarından (`data/terrarium-*.png`) araziyi üretir, yolları ve
   bina tabanlarını araziye oturtur ve `src/veri/arazi.json` dosyasını yazar.
3. Oyun çalışırken `src/veri.ts` ve `src/arazi.ts` bu dosyaları okur; `src/dunya/` içindeki bileşenler binaları,
   çatıları, yolları ve ağaçları bunlardan kurar.

Bu adımları yeniden çalıştırmanız gerekmez: veri pakettedir. OpenStreetMap'teki veri değişirse ya da `binalar.json`'a
yeni bir OSM binası gelmesi gerekirse çalıştırın.

**Koordinatlar:** metre cinsindendir; (0, 0) kampüsün ortasıdır (enlem 41.1690, boylam 29.5632).
x doğuya, z güneye doğru büyür; y yüksekliktir (deniz seviyesinden metre). Oyunda H tuşuna basınca açılan kartta
oyuncunun yeri `[x, z]` olarak yazar; `src/icerik/` dosyalarına yer yazarken bu sayıları kullanın.
Bir yerin yüksekliğini `yuk(x, z)` (`src/arazi.ts`) verir; bir şeyi yere oturtmak için bunu kullanın.

## Nasıl eklenir?

Alanların hepsi `src/icerik/tipler.ts` dosyasında yorumlarıyla açıklanmıştır.

### Yeni görev: `src/icerik/gorevler.ts`

Görevler listedeki sırayla oynanır. Listenin sonuna bir blok ekleyin:

```ts
{
  ad: 'Kütüphaneye yetiş',
  baslangic: { bina: 'SFL' },            // sarı halka burada; oyuncu girince görev başlar
  baslangicYazisi: 'SFL binasının önündeki sarı halkaya git',
  afis: '90 saniyede DK binasına ulaş',  // görev başlarken çıkan afişin alt satırı
  hedef: { bina: 'DK' },                 // ışık huzmesi burada yanar
  hedefYazisi: 'Işık huzmesine, DK binasına koş',
  sure: 90,                              // saniye; yazmazsanız süre sınırı yok
},
```

- Yer iki türlü yazılır: `[x, z]` ya da `{ bina: 'ETİKET' }` (etiketler aşağıda).
- `baslangic` yazılmazsa görev, önceki görev bittikten 7 saniye sonra kendiliğinden başlar.
- Yolda bir yere uğratmak için `ugrak` ekleyin (örnek: "Kahve molası" görevi önce kafeye uğratır, sonra DK'ya gönderir).
- Görev motoru `src/oyun/Gorevler.tsx`, görev kutusu `src/arayuz/Arayuz.tsx` içindeki `GorevKutusu`'dur.
  Şimdilik taşınan nesne yalnızca `'kahve'`; başka bir nesne (kitap, paket) için `tipler.ts` dosyasındaki `tasinan`
  türüne bir ad ekleyin ve `Gorevler.tsx` içindeki `Fincan` bileşenine benzer küçük bir model yazın.

### Yeni bina: `src/icerik/yeniBinalar.ts`

```ts
{ ad: 'Kulüpler Binası', etiket: 'KULÜP', merkez: [120, -95], en: 24, boy: 14, aci: 0, kat: 2, gorunum: 'sosyal' },
```

Dikdörtgen bir bina kurulur; çarpışma, radar, büyük harita ve ad tabelası kendiliğinden gelir. `gorunum`,
`binalar.json` içindeki `gorunumler` adlarından biridir: akademik, dk, turuncu, mavi, bordo, yurt, lojman, sosyal, kafe, spor, diger.
Boş bir yer seçin (yol, bina ve ağaç olmasın); yerini oyunda H kartındaki koordinatla bulun.
Var olan bir OpenStreetMap binasının görünüşünü değiştirmek için `binalar.json` içindeki satırını düzenleyin
(alanlar `README.md` dosyasında ve `src/veri.ts` içindeki `Gorunum` türünde açıklanır).

### Konuşan, yürüyen öğrenci: `src/icerik/kisiler.ts`

```ts
{ ad: 'Ali', model: 'male-b', yol: [[56, 28.8], [76, 28.2]], soz: 'Merhaba! Ben Ali, bu dönem web tasarımı alıyorum.' },
```

Öğrenci `yol` noktaları arasında gidip gelir (tek nokta yazarsanız orada durur). Oyuncu yanına gelince durur,
oyuncuya döner ve sözü ekranın altında bir konuşma kutusunda çıkar. Modeller: `female-a` … `female-f`, `male-a` … `male-f`
(`public/varliklar/karakter/`, Kenney, CC0). Noktaları kaldırımın ya da yolun üstünden seçin.
Kendi kendine dolaşan sessiz öğrenciler `src/oyun/Yayalar.tsx` içinde kendiliğinden seçilir (şimdilik 10 kişi);
sayıyı artırmak kare hızını düşürür.

### Kendi görselinizle afiş: `src/icerik/afisler.ts`

Görseli `public/ogrenci/` klasörüne koyun, sonra bir satır yazın:

```ts
{ resim: 'afisim.png', yer: [-138.1, 75.4], yon: 294, genislik: 3 },
```

`yon` afişin yüzünün baktığı yöndür, derece: 0 kuzey, 90 doğu, 180 güney, 270 batı. Yükseklik görselin oranından
hesaplanır. Dosya bulunamazsa pano çizilmez ve konsolda bir uyarı çıkar.
Bir binanın duvarına kendi dokunuzu koymak daha zordur: cephe dokuları `src/dunya/cephe.ts` içinde kodla çizilir
ve tek bir atlasta toplanır. Bunun yerine binanın önüne bir afiş koymak çoğu zaman yeterlidir.

### Kendi fotoğraflarınızla polaroid kart

Proje klasöründe `kendi-fotograflar/` adlı bir klasör açıp `lmf.jpg`, `dk.jpg`, `sfl.jpg` gibi dosyalar koyarsanız
oyuncu o binaya yaklaşınca fotoğraf sağ altta bir kart olarak çıkar (dosya adı binanın etiketidir, küçük harfle).
Yalnızca hakkı size ait fotoğraflar; içinde tanınan bir yüz ya da okunan bir plaka varsa önce bulanıklaştırın.

## Bina etiketleri

Görevlerde `{ bina: '...' }` ile kullanılır (büyük küçük harf fark etmez):

LMF, DMF, AMF, DK, SFL, KAFE, YEMEK, MARKET, SOSYAL MERKEZ, SPOR SALONU, MAVİ YURT, BORDO A, BORDO B, BORDO C,
BORDO D, TURUNCU A, TURUNCU B, TURUNCU C, TURUNCU D, TURUNCU E, TURUNCU F, TURUNCU G, TURUNCU H, ŞENOL YURDU.
Birden çok binanın aynı etiketi varsa (KAFE, MAVİ YURT) ilki seçilir; kesin bir yer için `[x, z]` yazın.
`yeniBinalar.ts` dosyasına eklediğiniz binaların etiketleri de kullanılabilir.

## Tuşlar

W A S D ya da oklar: yürü, sür · fare: kamera · Shift: koş · Boşluk: zıpla, el freni, geliş sahnesini geç · F: arabaya bin, in ·
Esc: duraklat (`src/arayuz/Duraklat.tsx`) · M: büyük harita · N: gündüz, gece · P: fotoğraf modu · G: grafik (düşük, normal, yüksek) · K: ses · R: nizamiyeye (ana görevde son kontrol noktasına) dön ·
H: tuş kartı ve konum · sol tık / F: saldır · sağ tık / V: blok, savuşturma, şarjlı atış · 1-4, Q: silah ·
C: atılma · E: nizamiyede telefonu okut ya da sendeleyen düşmanı bitir · O: nizamiyede kendi telefonunu kameraya göster. Boş tuşlar: Y, U, I, J, L, Z, X, B. Tuşlar `src/arayuz/Arayuz.tsx` (`Tuslar`)
ve `src/oyun/Denetim.tsx` içinde okunur; yeni bir oyun tuşunu `src/oyun/girdi.ts` içindeki `oyunTuslari` listesine de ekleyin.

## Çalıştırma ve derleme

```
npm install        bir kez: kitaplıkları indirir (node_modules/)
npm run dev        geliştirme sunucusu: http://localhost:5173 (dosyayı kaydedince oyun kendini yeniler)
npm run oyna       aynısı, tarayıcıyı da açar
npm run build      TypeScript denetimi + yayın derlemesi: dist/ klasörü
npm run preview    dist/ klasörünü yerelde sunar (yayından önce son kontrol)
```

`npm run build` göreli yollarla derler: `dist/` klasörünün içindekiler GitHub Pages'te hangi depo adının altına
yüklenirse yüklensin çalışır. `npm run build:kampus` yalnızca ders sitesi içindir (taban yolu `/kampus/`).

Test ve hata ayıklama için tarayıcı konsolunda `window.__oyun` vardır. Örneğin oyuncuyu bir yere ışınlamak için:
`__oyun.isinla(28, 55)`. Oyunun durumu: `__oyun.arayuz.getState()` (görev numarası).

## Çatışma (`src/catisma/`)

Göz hizasında Doom tarzı çatışma. Hikâyede mekik indikten sonra, Hayatta Kal'da hemen başlar; gezi modunda yoktur.
Silahlar o ana kadar elde görünmez: inişten sonra `yonetici.ts` (`silahlariVer`, `GELIS`) dört silahı sırayla ele getirir.

- Arenalar ve dolaşan düşman grupları `src/icerik/catismalar.ts` listesindedir; yeni arena için oraya bir satır ekleyin.
- Silahlar `silahlar.ts` (kılıç kombosu, blok ve savuşturma, blaster şarjı, pompalı, plazma ısınması),
  düşman tipleri `dusmanTipleri.ts`, yapay zekâ ve havuz `dusmanlar.ts`, oynanış sayıları `ayarlar.ts`.
- `yonetici.ts` her şeyi birleştirir; `Catisma.tsx` App.tsx içinde `<Denetim />`'den sonra durmalı.
- Motor dosyalarında yapılan küçük değişiklikler: `girdi.ts` (yeni tuşlar, fare tuşları), `Denetim.tsx` (atılma,
  bitirici kilidi, arena duvarı), `carpisma.ts` (`parcaKesisim`: mermi-duvar), `ses.ts` (`sesBaglami`), `Radar.tsx` (düşman noktaları).
- Varlıklar `public/catisma/`: düşman modelleri (`modeller/`), silah modelleri (`silahlar/`) ve pixelfx efektleri (`fx/`). Model yüklenemezse kodla çizilen yedek kullanılır.
- Hayatta Kal modu (başlık ekranındaki üçüncü düğme): `hayattaKal.ts` (dalga üretimi, en iyi 10 listesi `localStorage`), spor sahasında sonsuz arena. Ayarları `HAYATTA_KAL` içinde.
- Modelleme: silahlar (tutan ellerle) ve kampüs düşmanları (güvenlikçi, çimci, otomat) Blender'da Python betikleriyle
  üretilir: `modelleme/silahlar.py`, `modelleme/dusmanlar.py` (ortak yardımcılar `modelleme/ortak.py`, kaynak `.blend` dosyaları
  ve önizleme görüntüleri de orada). Renkler `ortak.py` içindeki `RENK` paletinde ekranda görünen (sRGB) değerlerle yazılır;
  `mat()` bunları glTF'in istediği doğrusal değerlere çevirir. Yeniden üretmek için:
  `"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup -P modelleme/dusmanlar.py -- otomat`
  Kodun bağlandığı adlar: silahta `namlu`, kılıçta `bicak` (ince çekirdek; oyun çevresine `Isima` ışıma katlarını koyar, `efektler.ts`), `bicak_taban`, `bicak_uc`; adı `isik_` ile başlayan malzeme parlak
  çizilir; kılıçta ön kol ayrı `onkol` nesnesidir (kökü bilekte, oyun onu `bilek` noktasından ekranın sağ altındaki dirseğe çevirir); düşmanda klipler `Idle`, `Run`, `Attack` ve kırılınca gizlenen parça `kalkan`. Silahın ekrandaki yeri
  `silahlar.ts` içindeki `EL_GLB` (konsolda `__oyun.catisma.elAyar` ile canlı denenebilir).
- İçine girilen bina: DK'nın zemin katı (`src/dunya/DkIci.tsx`), kuzeydeki "DK" kapısının bir kat altı. Giriş güneyden:
  ön merdivenle (yürünebilir) sahanlığa çıkılır, batı kanadının altındaki sundurmadan cam kapılar ve rüzgârlıkla lobiye girilir.
  Lobinin karşısında merdiven ve kat panosu, doğuya ana koridor, güneyde cam kutudaki atriuma bakan galeri, açık D-105 dersliği.
  Plan, binanın içinden çekilmiş 360° fotoğrafların konumları ölçülerek kodla kuruldu; fotoğraf kullanılmadı.
  `binalar.json`: `"ic": "dk"` çarpışmayı iç bileşene bırakır, `"oyuk"` cephedeki bir kat bandını açık bırakır (sundurma).
  İç döşeme ve merdiven yüksekliği `arazi.ts` içindeki `icZeminEkle` ile verilir; binanın altındaki arazi `ARAZI_DELIKLERI` ile çizilmez.
- Mekiğin gelişi (yaklaşık 25 sn; saat `oyun.acilDurumYasi`): ilk 15,5 saniye saldırı, sonrası iniş. Süreler ve uçuş yolu `src/oyun/inisUcusu.ts`,
  hangi binaya ne zaman ateş edildiği ve kalan yangınlar `saldiri.ts` (cepheler bina verisinden bulunur), kamera çekimleri `inisKamerasi.ts`,
  olayların tetiklenmesi ve sahneyi geçme `acilDurum.ts`; mermi, ışın, patlama ve duvar yanıkları `src/dunya/SaldiriEfektleri.tsx`.
  Kimse vurulmaz: yalnızca binalar hedeftir. Müzik `public/ses/inis-muzigi.mp3`; bestesi `muzikUret.ts` içinde kodla yazılıdır, kamera
  kesmeleri ölçülere denk gelir. Süreleri değiştirirseniz müziği yeniden üretin (adımlar o dosyanın başında).
- Ana görev "Okulu Kurtar" (yalnızca hikâye modu, yaklaşık 5 dakika): silahlar gelince başlar. Yazılar, dalgalar, canlar ve transkript
  `src/icerik/okuluKurtar.ts` içindedir; zorluk için önce oradaki `komutan.hasar`, `komutan.can` ve `dalgalar` değiştirilir.
  Durum makinesi, kontrol noktası ve final zaman çizelgesi (`FINAL`) `src/oyun/kurtarma.ts`; çatışma tarafı `src/catisma/gorevSavasi.ts`
  (kaynakların canı ve kalkanı), komutanın saldırıları `src/catisma/komutan.ts`. İkisi `catismaOlaylari` ile konuşur (`kaynak:kirildi`,
  `kurtarma:komutan`, `komutan:yenildi`...). Çizim `src/dunya/EnerjiKaynaklari.tsx` (direkler, ışınlar, mekik kalkanı, rampa, patlama) ve
  `MekikIci.tsx`; arayüz `src/arayuz/KurtarmaArayuzu.tsx`; telefondaki mesaj `telefonGecis.ts` (`mesajOku`).
  Mekiğin içi kampüsün dışında, y = 300'de kurulu ayrı bir odadır (`KOMUTA`); oyuncu içerideyken kampüs çizilmez ve `carpisma.oda` geçerlidir.
  Müzikler `gorevMuzigi.ts`. Komutan modeli `modelleme/komutan.py`: adı `zirh_` ile başlayan parçalar ikinci aşamada gizlenir,
  saldırı kliplerinin vuruş anı 12. karedir. Test: `__oyun.kurtarma.git('kaynak1' | 'kaynak2' | 'kaynak3' | 'mekik' | 'komutan' | 'komutan2' | 'final')`.
- Nizamiyede telefonla geçiş: zaman çizelgesi ve görevlinin sözleri `src/oyun/telefonGecis.ts`, eldeki telefon ve ekranı `src/oyun/TelefonEli.tsx`,
  görevli `src/dunya/Guvenlik.tsx`, yerler ve bariyer `src/oyun/qrGecis.ts`. Ekrandaki QR gerçekten jsQR ile çözülür (`qrOku.ts`).
  Telefon modeli `modelleme/telefon.py` ile üretilir. Görevli bir insandır: düşman listesine girmez, zarar görmez.
- Kütüphane (DK 4. ve 5. kat): `src/ic/kutuphane.ts`. Açık planlıdır; bölümlerin sınırları `src/ic/yerlesim.ts` içindeki
  `kutuphaneBolgeleri`'nde durur (kat planı, oda adı ve ışık grupları buradan gelir). Mobilya ve duvar işlevleri (`raf`, `uzunMasa`, `cephe`, `cam`...)
  çarpışmayı da kendileri ekler. Işık köşe renklerine işlenir: yeni lamba için `can`, `cizgi` ya da `spot` çağırmak yeterlidir.
- Konsolda: `__oyun.catisma` (yönetici), ör. `__oyun.catisma.ist.can`, `__oyun.catisma.havuz.aktifSayi`.
