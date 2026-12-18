# Kampüs Kuşatması

Link: https://ahmetcanayyildiz.github.io/kampus-kusatmasi/
Hazırlayan: Ahmet Can Ayyıldız

![Kampüs Kuşatması başlık görseli](public/resimler/paylasim.jpg)

## Fikir

Kampüs Kuşatması, Işık Üniversitesi Şile kampüsünde geçen ve tarayıcıda oynanan birinci şahıs bir aksiyon oyunu. Kampüsü tanıyan öğrenciler için yapıldı. Haritası uydurma değil: binalar ve yollar OpenStreetMap verisinden, yamaçlar gerçek yükseklik verisinden kodla üretildi. Bu yüzden oyuncu her gün yürüdüğü yollarda, tanıdığı binaların arasında bir uzaylı istilasına karşı savaşıyor.

## İmza etkileşimi

Oyunun hatırlanan anı nizamiye geçişi. Oyuncu güvenlik görevlisine yaklaşıp **E** tuşuna basınca eline bir telefon gelir ve ekrandaki kampüs kartı okutulur. Ekrandaki QR kod gerçekten jsQR ile çözülür. **O** tuşuyla kendi telefonundaki kodu bilgisayarın kamerasına gösterip de geçebilirsin. Bariyer açılır ve hikâye modunda mekik gelir. Yaklaşık 25 saniyelik müzikli sahnede binalara ateş eder, hava kararır, yangınlar çıkar ve mekik kampüse iner.

Ardından "Okulu Kurtar" görevi başlar. Şahin Hoca telefondan mesaj atar. Oyuncu mekiği koruyan üç enerji kaynağını (DMF önü, otopark, yurt avlusu) sırayla yok eder, rampadan mekiğe girer ve Komutan Zevrak'la iki aşamalı bir savaşa girer. Görev esprili, ters köşeli bir finalle biter.

Kısa kontroller: **WASD** yürü, **Shift** koş, fare bak, sol tık saldır, sağ tık blok veya şarjlı atış, **1-4** silah, **C** atılma, **E** bitirici, **M** harita, **Esc** duraklat. Bütün tuşlar ve binaların içi için: [GELISTIRME.md](GELISTIRME.md).

## Benim eklediklerim

Oyunun temeli hocamızın kampüs oyunu: OpenStreetMap'ten üretilen kampüs, arazi, binalar, nizamiye ve gezinti. Benim bu temelin üstüne eklediklerim:

**Nizamiyede telefonla geçiş:** Güvenlik görevlisine yaklaşınca ele telefon gelir, ekrandaki kampüs kartının QR kodu jsQR ile gerçekten okunur ve bariyer açılır. İstenirse kendi telefonundaki kodu bilgisayarın kamerasına göstermek de olur. Telefon modeli Blender'da yapıldı.

**Uzaylı istilası ve hikâye**
- **Uzay mekiğinin gelişi:** Mekik kampüsün üstünden geçerken binalara ateş eder, hava kararır, yangınlar çıkar ve mekik iner. Yaklaşık 25 saniyelik, kamera çekimleri müziğe denk gelen bir açılış sahnesi.
- **"Okulu Kurtar" ana görevi:** Şahin Hoca telefondan mesaj atar. Oyuncu mekiği koruyan üç enerji kaynağını (DMF önü, otopark, yurt avlusu) yok eder, rampadan mekiğe girer ve Komutan Zevrak'la iki aşamalı bir savaşa girer. Kontrol noktaları var, süre sınırı yok, final esprili ve ters köşeli. Finaldeki transkriptte gerçek programlama dersleri yer alıyor.
- **Mekiğin içi:** Komutanın savaştığı ayrı bir oda ve duvarındaki "İşgal Planı" panosu.

**Çatışma sistemi** (daha önce yaptığım uzay oyunu NOVA RIFT'ten uyarlandı)
- **Dört silah:** Kılıç (kombo, blok ve savuşturma), blaster (şarjlı atış), pompalı tüfek ve plazma tüfeği (ısınma). Silahlar mekik indikten sonra ele gelir.
- **Hareket:** Atılma (C) ve sendeleyen düşmanı bitirme (E).
- **Stil sayacı ve efektler:** Stil sayacı, can ve enerji küreleri, isabet, patlama ve ışınlanma efektleri.
- **Düşman yapay zekâsı ve arenalar:** Kampüste dolaşan düşman grupları.

**Düşmanlar** (yalnızca robot ve yaratık, insanlar hiçbir zaman hedef değil)
- **Uzaylılar:** Kızıl Koşucu, Kanatlı Göz, Kaya Titanı, Kalkanlı Muhafız, Patlayan Böcek, Gözcü Dron.
- **Uzaylıların ele geçirdiği kampüs makineleri:** Bozuk Güvenlik Robotu, Çılgın Çim Biçme Makinesi, Yürüyen Otomat.
- **Boss:** Komutan Zevrak. İkinci aşamada zırhı düşer.

**Yeni mod:** Hayatta Kal. Spor sahasında bitmeyen düşman dalgaları var ve en iyi 10 skor kaydediliyor.

**Modeller, müzik ve görseller**
- **Blender modelleri:** Silahlar ve onları tutan eller, telefon, kampüs düşmanları ve Komutan Zevrak, Blender'da Python betikleriyle yapıldı.
- **Müzikler:** Geliş, hikâye, savaş, komutan ve zafer müzikleri. Hepsi bu oyun için kodla bestelendi (`src/oyun/muzikUret.ts`), açılış müziğinde kamera kesmeleri ölçülere denk gelir.
- **Görseller:** Başlık ekranı çizimi ve bağlantı önizleme kartı.

**Kampüs ve arayüz**
- **Kütüphane:** DK'daki kütüphanenin iki katı, 360° sanal gezintiye bakılarak yeniden kuruldu.
- **Arayüz:** Esc ile duraklatma ekranı, Katkılar ekranında imzam.
- **Sadeleştirme:** Kullanılmayan araba, yaya ve konuşan öğrenci kodu kaldırıldı.

**Performans:** Zayıf bilgisayarlar için kare hızı iyileştirmeleri yapıldı (ayrıntılar aşağıda, "Zorluklar"da):
- Düşman parçalarını birleştirme
- Gerektiğinde çizilen gölge
- Kendini ayarlayan grafik ve "En düşük" ayarı

## Görsel dil

**Tarz:** Low-poly, düz gölgeli, sıcak ışıklı bir çizgi film kampüsü.
- Oyun laboratuvar bilgisayarlarında da akıcı çalışmalı. Az çokgen ve düz renk, binlerce ağacı ve binayı ucuza çizmeyi sağlar.
- Gerçek kampüs fotoğraflarını oyuna koymak hem lisans hem kişisel veri sorunu yaratırdı. Bu tarz, yerleri fotoğraf kullanmadan tanınır kılıyor.
- Düşmanlar canlı, doygun renkli robotlar ve yaratıklar. Böylece çatışma kanlı ya da korkutucu olmuyor.

**Renkler** (`src/stil.css`):

| Ad | Hex | Nerede |
| --- | --- | --- |
| Krem | `#f7f0e1` | Ana yazı rengi |
| Koyu | `#1d1a16` | Paneller, arka plan |
| Altın | `#ffcc33` | Vurgu, düğmeler |
| Mercan | `#e2553a` | Uyarı, imza, çatılar |
| Cam mavisi | `#2e4a5c` | İkincil yüzeyler |
| HUD levhası | `#102e38` | Görev ve kat tabelaları |
| HUD işareti | `#ffc253` | Hedef ve sayaçlar |
| Başarı | `#95e4b9` | "Tamamlandı" afişi |

**Yazı tipleri:**
- **Archivo Black:** Başlıklar ve HUD.
- **Inter:** Gövde metni.
- **Barlow Condensed:** Kampüs afişleri.
- **Dancing Script:** Katkılar ekranındaki imza.

**Görselleri nasıl ürettim:**
- **Başlık ekranı çizimi** (`public/ogrenci/sile-acilis.png`): Kampüs panoraması temel alınarak ImageGen ile üretildi. Bağlantı önizlemesi (`public/resimler/paylasim.jpg`) bu çizimden kırpıldı.
  - Stil cümlem: "Low-poly, düz gölgeli, sıcak gün batımı ışığında, doygun renkli çizgi film illüstrasyonu"
  - Örnek prompt: "Bu kampüs panoramasını low-poly illüstrasyon olarak yeniden çiz: denize bakan yamaçta kırmızı çatılı krem binalar, önde çam ağaçları, sağ tarafta yanmış, yıkılmış binalar ve dumanlar, turkuaz gökyüzü, alçak poligonlu bulutlar."
- **3B modeller:** Silahlar ve onları tutan eller, telefon, güvenlik robotu, çim biçme makinesi, yürüyen otomat ve Komutan Zevrak, Blender 5.2'de Python betikleriyle üretildi (`modelleme/*.py`). Hepsi tek bir renk paletini (`modelleme/ortak.py`, `RENK`) kullanıyor. Betik modeli kurar, GLB olarak dışa aktarır ve kontrol için önizleme görüntüsü çizer.
- **Binalar, yollar, ağaçlar, gökyüzü ve deniz:** Hiçbiri indirilmiş dosya değil, hepsi kodla çizildi. Bina cephe dokuları `src/dunya/cephe.ts` içinde üretilir.
- **Patlama ve isabet efektleri:** pixelfx kütüphanesinden sprite sheet olarak dışa aktarılıp oyunun renklerine boyandı.

## Teknolojiler ve kütüphaneler

| Kütüphane | Sitemde ne yapıyor? |
| --- | --- |
| [three.js](https://threejs.org) | Bütün 3B çizim: arazi, binalar, ışık, gölge, efektler. |
| [React](https://react.dev) | Arayüz: başlık ekranı, HUD, harita, duraklatma, Katkılar. |
| [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) | 3B sahneyi React bileşenleri olarak kurar (`<Binalar />`, `<Catisma />`...). |
| [@react-three/drei](https://github.com/pmndrs/drei) | `useGLTF` ile düşman, silah ve karakter modellerini yükler. |
| [zustand](https://github.com/pmndrs/zustand) | Oyun durumu: görev adımı, can, mod, ayarlar. React'le 3B sahne arasında paylaşılır. |
| [jsQR](https://github.com/cozmo/jsQR) | Nizamiyede telefon ekranındaki ve kameradaki QR kodu gerçekten okur. |
| [Fontsource](https://fontsource.org) | Yazı tiplerini internetsiz, projenin içinden sunar. |
| [Vite](https://vite.dev) + TypeScript | Geliştirme sunucusu ve yayın derlemesi. Tür denetimi hataları derlemeden önce yakalar. |
| [@resvg/resvg-js](https://github.com/thx/resvg-js) | Yalnız geliştirirken: kampüs haritasını ve hata ayıklama planını PNG'ye çizer (`scripts/`). |
| Blender 5.2 (Python) | Yalnız geliştirirken: 3B modelleri betikle üretir (`modelleme/`). |
| GitHub Actions + Pages | `main` dalına her gönderimde oyunu derleyip yayınlar. |

Harita verisi Overpass API ile OpenStreetMap'ten, yükseklik verisi Mapzen Terrain Tiles'tan alınıp `scripts/` içindeki Node betikleriyle oyunun JSON dosyalarına çevrildi. Oyun açılırken internete çıkmaz.

## Yapay zekâ ile nasıl çalıştım

**Kullandığım araçlar:**
- Claude Code (Claude Opus): Kod, Blender betikleri ve hata ayıklama.
- ImageGen: Başlık ekranı çizimi.
- Blender 5.2: Modelleri arka planda Python betikleriyle üretmek.
- pixelfx: Efektler.
- `AGENTS.md`: Ajanın her oturumda okuduğu kurallar. Örneğin yalnız açık lisanslı varlık kullanılır, Düşük ayarda 50 kare/sn'nin altına düşülmez ve gerçek kişi kullanılmaz.

**En çok işe yarayan üç prompt:**
1. "'Okulu Kurtar' adında bir ana görev yap: Şahin Hoca telefondan mesaj atsın, mekiği koruyan üç enerji kaynağını yok edeyim, sonra mekiğe girip komutanla savaşayım. Final esprili, ters köşe olsun."
2. "Silahları, onları tutan elleri ve kampüs düşmanlarını (güvenlik robotu, çim biçme makinesi, otomat) Blender'da Python betiğiyle yap, bana önizleme görüntüsü göster."
3. "Oyunu hocanın bilmediğim bilgisayarında sunacağım, orada 60 kare/sn çalışsın." Ajan "daha hızlı yap" demek yerine işlemciyi yavaşlatıp ölçtü ve önce/sonra sayıları verdi.

**Ajanın yanlış yaptığı ve benim düzelttiğim bir şey:**
- Hayatta Kal bitince üst bantta "DALGA 1/0" yazıyordu.
- 0 puanla bitirince bile "YENİ REKOR" çıkıyordu.
- Komutan odasındaki "İŞGAL PLANI" panosunda yazılar üst üste biniyordu.

**İlk hâlden son hâle en önemli tasarım değişikliği ve nedeni:**
Proje "Şile Hikâyeleri" adında, çatışması olmayan sakin bir kampüs gezisi olarak başladı. Kurallarda "silah ve şiddet yok" yazıyordu. Sonra daha önce yaptığım uzay oyunu NOVA RIFT'in çatışma sistemini buraya aktardım: dört silah, atılma, bitirici, düşman yapay zekâsı ve stil sayacı. Oyunun adı da "Kampüs Kuşatması" oldu. Gezinmek tek başına birkaç dakika sonra sıkıcı oluyordu. Kampüsü savunulacak bir yere çevirince oyuncunun her binaya gitmek için bir nedeni oldu. Şiddet kuralını tamamen kaldırmadım: düşmanlar yalnızca robot ve yaratık, insanlar hiçbir zaman hedef değil. Gezi modunda çatışma hiç yok.

**Yapay zekânın önerdiği ama kabul etmediğim bir şey ve nedeni:**
Görev için süre sınırı önerildi, kabul etmedim. Kampüsü tanıyan oyuncunun aceleye gelmeden gezmesini istedim. Ayrıca bayılınca son kontrol noktasından devam etmek yeterince gerilim veriyor.

## Zorluklar ve öğrendiklerim

- **Zayıf bilgisayarda kare hızı.** Oyun hocanın bilinmeyen bilgisayarında sunulacağı için, işlemciyi 4 kat yavaşlatarak ölçtüm. Sorunun ekran kartında değil, çizim çağrısı sayısında olduğunu öğrendim. Her düşman onlarca parçadan oluşuyordu. Aynı renkli parçaları yüklerken birleştirince bir düşman 30 çizimden 8'e indi. Gölgeyi her karede değil gerektiğinde çizmek ve kare hızı düşünce grafiği kendiliğinden bir basamak indirmek de işe yaradı. Düşük ayarda sonuçlar:

  | Bölüm | Önce (kare/sn) | Sonra (kare/sn) |
  | --- | --- | --- |
  | Kampüs | 54 | 60 |
  | Komutan savaşı | 51 | 60 |
  | Hayatta Kal | 30 | 52 |

- **Gerçek veriyle dünya kurmak.** OpenStreetMap'teki binaların yükseklikleri ve girişleri eksikti. Bunları `binalar.json` içinde elle düzelttim ve Street View'a bakarak tamamladım. Yolları ve binaları yokuşlu araziye oturtmak, binaları çizmekten daha uzun sürdü.
- **Binaların içi.** DK'nın içini ve kütüphaneyi, üniversitenin 360° sanal gezintisine bakarak kurdum. Fotoğrafları oyuna koymadım, yalnızca oda düzenini ve ölçüleri aldım.
- **Lisanslar.** Bir dosyayı internette bulmak, onu kullanabileceğim anlamına gelmiyor. Bu yüzden her varlığın kaynağını ve lisansını `CREDITS.md` dosyasına yazdım. Lisansı belirsiz olan hiçbir şeyi oyuna koymadım.

- Yapay zekâya "güzel yap" demek yerine örnek ve sayı vermeyi öğrendim.
- Bir oyunun yavaşlığının ekran kartından değil, çizim sayısından gelebileceğini öğrendim.

## Kaynaklar ve lisanslar

| Ne | Kaynak | Lisans |
| --- | --- | --- |
| Kampüs haritası | © OpenStreetMap katkıda bulunanlar | ODbL 1.0 |
| Arazi yüksekliği | Mapzen / Tilezen Terrain Tiles (AWS Open Data) | Açık veri, kaynak gösterimiyle |
| Yazı tipleri: Archivo Black, Inter, Barlow Condensed, Dancing Script | Google Fonts / Fontsource | SIL Open Font License 1.1 |
| İkonlar | Ayrı bir ikon paketi yok, arayüz işaretleri kodla çizildi | MIT |
| Güvenlik görevlisi modeli | Kenney, Mini Characters | CC0 1.0 |
| Silah, el, telefon, robot, otomat, çim biçme makinesi ve komutan modelleri | Bu proje için Blender betikleriyle yapıldı (`modelleme/`) | MIT |
| Mars düşman modelleri (`mars-*.glb`) | Kendi "Mars-Assets" paketim (NOVA RIFT'ten) | Bana ait |
| Patlama ve isabet efektleri | [pixelfx](https://github.com/patch-gg/pixelfx) | MIT |
| Müzikler (geliş, hikâye, savaş, komutan, zafer) | Bu oyun için kodla bestelendi (`src/oyun/muzikUret.ts`), örnek ses yok | MIT |
| Ses efektleri | Tarayıcıda kodla üretilir (Web Audio) | MIT |
| Başlık çizimi | ImageGen ile üretildi | Bana ait |
| QR kod | Görsel: [node-qrcode](https://github.com/soldair/node-qrcode). Okuma: jsQR | MIT, Apache-2.0 |

Görsel referans olarak bakılan ama oyuna girmeyenler: Google Street View panoramaları (Mayıs 2016) ve Işık Üniversitesi 360° sanal gezintisi. Üniversitenin logosu, marka adları ve gerçek kişiler kullanılmadı. Tek istisna Şahin Hoca'nın adı; kendisi izin verdi, yüzü ve soyadı oyunda yok. Ayrıntılı liste ve yükseklik verisinin zorunlu kaynak gösterimi: [CREDITS.md](CREDITS.md). Kodun lisansı MIT: [LICENSE](LICENSE).

## Çalıştırma

```
npm install         # bir kez
npm run oyna        # geliştirme sunucusu + tarayıcı (http://localhost:5173)
npm run build       # yayın derlemesi (dist/)
```

Veriyi yenileme, elle düzeltilen dosyalar ve binaların içi: [GELISTIRME.md](GELISTIRME.md). Oyunu geliştirmek isteyen öğrenciler için: [OKU-BENI.md](OKU-BENI.md).
