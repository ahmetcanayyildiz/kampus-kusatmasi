// ÇATIŞMALAR
// Kampüsteki arenalar ve dolaşan düşman grupları. Nizamiyeden geçince başlar (iki modda da).
// Alanların anlamı src/icerik/tipler.ts dosyasında "Arena" ve "Devriye" başlıklarının altında yazar.
//
// Düşman türleri:
//   kosucu   Kızıl Koşucu: hızlı, kırılgan, yakın dövüş
//   goz      Kanatlı Göz: uçar, uzaktan ateş eder
//   dron     Gözcü Dron: uçar, uzaktan ateş eder (kodla çizilir)
//   bocek    Patlayan Böcek: yanına gelip patlar; vurulunca da patlar ve çevresine hasar verir
//   muhafiz  Kalkanlı Muhafız: önden gelen mermiyi kalkanla durdurur; arkasına geç ya da kalkanı kır
//   titan    Kaya Titanı: yavaş, çok dayanıklı, ağır yumruk
//   guvenlikci  Bozuk Güvenlik Robotu: bariyer kalkanı ve cop; arkasına geç ya da kalkanı kır
//   cimci       Çılgın Çim Biçme Makinesi: alçak, hızlı, üstüne atılır
//   otomat      Yürüyen Otomat: yavaş, dayanıklı, teneke fırlatır; yenilince bolca küre bırakır
import type { Arena, Devriye } from './tipler';

export const arenalar: Arena[] = [
  // DMF önü, otopark ve yurt avlusundaki arenalar ana göreve aittir: src/icerik/okuluKurtar.ts
  {
    ad: 'Spor Sahası',
    yer: [250, -135],
    yaricap: 26,
    dalgalar: [{ kosucu: 5, dron: 2 }, { muhafiz: 2, goz: 2, bocek: 3 }, { titan: 1, kosucu: 4 }, { titan: 1, goz: 2, bocek: 4 }],
    odul: { can: 60, enerji: 60 },
  },
];

export const devriyeler: Devriye[] = [
  { tur: 'kosucu', sayi: 3, yer: [-91, 68] }, // mekikten inenler: iniş yerinin kampüs tarafı
  { tur: 'kosucu', sayi: 3, yer: { bina: 'LMF' } },
  { tur: 'dron', sayi: 2, yer: { bina: 'DMF' } },
  { tur: 'goz', sayi: 2, yer: { bina: 'AMF' } },
  { tur: 'bocek', sayi: 3, yer: { bina: 'SFL' } },
  { tur: 'otomat', sayi: 1, yer: { bina: 'SOSYAL MERKEZ' } },
  { tur: 'guvenlikci', sayi: 2, yer: { bina: 'DK' } },
  { tur: 'cimci', sayi: 2, yer: { bina: 'MAVİ YURT' } },
  { tur: 'kosucu', sayi: 3, yer: { bina: 'SPOR SALONU' } },
  { tur: 'dron', sayi: 2, yer: { bina: 'BORDO A' } },
];
