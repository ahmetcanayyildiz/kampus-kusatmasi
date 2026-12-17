# Kampüs Kuşatması

**Tarayıcıda oyna:** https://ahmetcanayyildiz.github.io/kampus-kusatmasi/

Işık Üniversitesi Şile kampüsünün tarayıcıda oynanan açık dünya demosu.
Harita OpenStreetMap verisinden, arazi Mapzen Terrain Tiles yüksekliklerinden üretildi. Kampüs ve binaların içi Three.js ile göz hizasında gezilebilir.

## Kampüste gezinti

- **Kampüsü gez** ile kampüsü gündüz, çatışma olmadan keşfet. Nizamiyede güvenlik görevlisine yaklaş ve **E** tuşuyla telefonundaki kampüs kartını okut, ardından bariyerden yürü. **O** tuşu, kodu kendi telefonundan bilgisayarın kamerasına göstermek içindir. Bu modda iniş sahnesi ve görevler yoktur.
- **Oyuna başla** ile aynı geçişten sonra uzay mekiğinin gelişini izle: mekik kampüsün üstünden geçerken binalara ateş eder, hava kararır, yangınlar çıkar ve gemi iner (yaklaşık 25 saniye, müzikli). **Boşluk** sahneyi geçer. Silahlar ancak uzaylılar indikten sonra eline gelir; **1-4** ile değiştirirsin.
- Ardından **Okulu Kurtar** görevi başlar: Şahin Hoca telefondan yazar, mekiği koruyan üç enerji kaynağını (DMF önü, otopark, yurt avlusu) sırayla yok edersin, rampadan mekiğe girip Komutan Zevrak'la iki aşamalı savaşa girersin. Süre sınırı yoktur; bayılınca son kontrol noktasından devam edersin, yenilen kaynaklar kırık kalır. Mesajlar, dalgalar ve zorluk `src/icerik/okuluKurtar.ts` dosyasındadır. Başlıktaki **Komutanla savaş** düğmesi doğrudan mekiğin içindeki savaşa götürür.
- **WASD** ile yürü, **Shift** ile koş. Ekrana tıklayıp fareyle çevrene bak veya yön tuşlarını kullan. **Esc** oyunu duraklatır. **M** haritayı, **H** tuşları, **G** grafik ayarını gösterir. **N** geçişten sonra gece ve gündüzü değiştirir.

Nizamiye, DK ve fakülte yolundaki ayrıntılarda Mayıs 2016 tarihli Google Street View panoramaları görsel referans alındı. Fotoğraflar oyuna eklenmedi. Bina yükseklikleri, bitkiler ve dış donatılar yaklaşık olarak modellendi. İnsan ve otomobil modelleri sahnede ve dağıtımda yer almaz.

## Binalar ve katlar

- Kampüs haritasında yeşil noktalar girişleri gösterir. Kapıya yaklaş ve **T** tuşuna bas. **Geri Sil** ile dışarı dön. **R** nizamiyeye götürür.
- DK'nın güneyinde dış merdiveni çık, sola dön ve cam kapılardan geç. Bu yol doğrudan derslik katına açılır. Kuzeyde tabelalı kapı 2. kata açılır.
- Merdivene karşıdan bakarken sağ kol çıkar, sol kol iner. Ara sahanlıkta diğer kola geç ve geri dön. Merdivenin solundaki koridordan ilerle ve yeşil koltukların karşısındaki iki asansörden birine yaklaş. Kapının önünde **↑** ve **↓** ile de kat değiştirebilirsin. İçeride **M** bulunduğun katı ve yönünü gösterir.
- DK kat numaraları [Street View'daki kat seçimini](https://www.google.com/maps/@?api=1&map_action=pano&pano=Nqz-WVqUc97Zgeq83aF44A) izler. −1 sergi galerisi, 0 galeri balkonu, 1 derslik ve konferans, 2 sergi ve atölyeler, 3 derslikler ve ofisler, 4 ve 5 kütüphane olarak düzenlendi.
- Kütüphanenin iki katı (`src/ic/kutuphane.ts`), üniversitenin [360° sanal gezintisindeki](https://sanalgezinti.com/yeni/isik-universitesi/sile/tr.html) yedi kütüphane sahnesine bakılarak kuruldu: 5. katta danışma, genel bölüm, koleksiyon, Çalışma salonu 1 ve akıl oyunları salonu; 4. katta süreli yayınlar, ciltler, cam grup odaları, multimedya odası, sunum odası ve Çalışma salonu 2. Görüntüler yalnızca referanstır, oyuna fotoğraf girmedi.
- [Asansör holü](https://www.google.com/maps/@?api=1&map_action=pano&pano=TAZ2Tx8Y86TZIgz_FG7F3A&heading=130&pitch=0), [atölye geçidi](https://www.google.com/maps/@?api=1&map_action=pano&pano=-XjITgguwvoKICo1N7XNpA&heading=96&pitch=0) ve [kütüphane](https://www.google.com/maps/@?api=1&map_action=pano&pano=TNWplrc_wZINL7B2QlEG1w&heading=96&pitch=0) panoramaları görsel referans olarak kullanıldı. Oda sayıları, işlevleri ve dolaşım bağlantıları oynanış için yorumlandı. Diğer binalarda dış ölçü ve bina işlevine göre oluşturulan katlar kullanılır. Bu planlar gerçek bina içinde yön bulmak için kullanılmamalıdır.
- `src/ic/yerlesim.ts` planları ve girişleri, `src/ic/kat.ts`, `dkKat.ts` ve `doseme.ts` iç mekânları, `gecis.ts` hareketi yönetir. DK'nın güney girişi ve 1. katının ana geometrisi `src/dunya/DkIci.tsx` dosyasındadır.

## Çalıştırma

```
npm run oyna        # geliştirme sunucusu + tarayıcıyı açar (http://localhost:5173)
npm run build       # üretim derlemesi (dist/, göreli yollarla: her depo adında çalışır)
npm run preview     # derlemeyi yerelde sunar
npm run build:kampus  # ders sitesi için /kampus/ taban yoluyla derleme
```


## Veriyi yenileme

```
npm run osm         # Overpass'tan indir -> data/osm-raw.json
npm run dunya       # src/veri/kampus.json üret, binalar.json'u güncelle (elle düzeltmeler korunur), sonra araziyi yeniden üret
npm run arazi       # yalnızca arazi: data/terrarium-*.png + kampus.json + meydanlar.json -> src/veri/arazi.json
npm run plan        # hata ayıklama planı: test-ciktilari/plan.png (yollar türüne göre renkli)
npm run harita      # harita.png çiz
```

## Elle düzeltilecek dosyalar

- `ayarlar.json`: nizamiye kapısının numarası (`harita.png` üzerindeki numara), başlangıç noktası, görev süresi.
- `binalar.json`: binaların görünüşü. `gorunumler` ortak görünüşleri tutar (duvar ve çatı rengi, çatı biçimi, aks genişliği, kat kat cephe stili); her bina satırı `ad`, `etiket`, `kat` (yokuşun üst tarafından görünen), `gorunum`, `giris` (kenar no, konum, tabela), `kenarlar` (kenara özel cephe), `ayrinti` (kule, balkon, cam kutu, revak...) ve `taninma` (uzaktan neyle tanınır) ile bunları ezer. `renk` yalnızca harita ve radar rengidir. Kenar numaraları için: `node scripts/hata-ayiklama-harita.mjs <x0,z0,x1,z1> <ölçek> k <ad>`. Cephe stillerinin adları `src/dunya/cephe.ts` içindedir.
- `meydanlar.json`: haritada olmayan kaplamalı meydanlar (fotoğraflardan); değiştirince `npm run arazi`.
- `kendi-fotograflar/`: kendi çektiğiniz `nizamiye.jpg`, `lmf.jpg`, `dmf.jpg`, `amf.jpg`, `dk.jpg`, `sfl.jpg`, `kafe.jpg`, `genel.jpg` (isteğe bağlı; oyunda polaroid kart olur; klasör yoksa kart da yoktur). `fotograflar/` yalnızca bakmak içindir, oyuna girmez.
- `modeller/nizamiye.glb`: varsa kodla kurulan kapının yerine kullanılır (isteğe bağlı).

## Genişletmek

Görevler, afişler ve yeni binalar `src/icerik/` klasöründeki listelerdedir.
Ayrıntılar `AGENTS.md` (ajan ve geliştirici için) ve `OKU-BENI.md` (öğrenci için) dosyalarında.
`npm run build` göreli yollarla derler; `dist/` hangi klasörün altında açılırsa açılsın çalışır.

Lisanslar: kod MIT (`LICENSE`), varlıklar ve veri `CREDITS.md`'de.
