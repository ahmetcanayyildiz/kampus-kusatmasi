// Düşman tipleri. Her tip: görsel (GLB ya da kodla çizilen model), istatistik ve yapay zekâ ayarları.
// Yeni bir düşman: buraya bir giriş ekle; GLB'si varsa public/catisma/modeller/ altına koy ve `model` alanına yaz.
//
// Vuruş tepkisi: kutle (geri itmeyi böler), denge (sendeleme eşiği, birikimli hasar), sendelemeSure (sn),
// olumFx (sprite efekti adı), olumFxYukseklik (m) ve dusurur (ölünce saçılan can/enerji küreleri).
import { rad } from './ayarlar';
import type { HasarTuru } from './temel';
import { okuluKurtar } from '../icerik/okuluKurtar';

export interface YzAyar {
  yakin?: boolean;
  gorme: number; kaybetme: number; saldiriMenzil: number;
  devriyeYaricap: number; devriyeHiz: number; kovalamaHiz: number;
  // yakın dövüş
  saldiriAralik?: number; hazirlik?: number; vurusAni?: number; vurusMenzil?: number; vurusYay?: number;
  // uzaktan atış
  atisAralik?: number; atisAni?: number; mermiHiz?: number; isabetsizlik?: number;
  hasar: number;
  /** uzaktan atışın mermisi (yazılmazsa enerji atışı) */
  mermi?: { tur: HasarTuru; cesit?: 'atis' | 'sacma' | 'plazma'; olcek?: number };
  patlama?: { yaricap: number; hasar: number; fitil: number };
}

export interface DusmanTipi {
  ad: string;
  model?: string;            // public/catisma/modeller/ içindeki GLB
  kit?: 'muhafiz' | 'bocek' | 'dron';
  yerde: boolean;
  olcek?: number;
  yaricap: number;
  can: number;
  kutle: number; denge: number; sendelemeSure: number;
  olumFx: 'death-ground' | 'death-energy'; olumFxYukseklik: number;
  dusurur: { can: number; enerji: number };
  direnc: Partial<Record<HasarTuru, number>>;
  govdeYukseklik?: number;   // model biriminde gövde merkezi (vuruş/nişan noktası)
  suzulme?: number;          // uçanlar: yerden yükseklik
  namlu?: [number, number, number];
  klipler?: { bekle: string; hareket: string; saldiri: string };
  klipHizi?: number;         // hareket klibi 1× hızda bu hıza (m/s) karşılık gelir
  kalkan?: { can: number; yay: number; yenilenme: number };
  olumSure?: number;         // gövdenin patlamadan önce ayakta kaldığı süre (sn)
  puan: number;              // stil sayacı
  yz: YzAyar;
}

export const DUSMAN_TIPLERI = {
  // Altı bacaklı dikenli örümcek: hızlı, kırılgan, yakın dövüş atılması.
  kosucu: {
    ad: 'Kızıl Koşucu', model: 'mars-runner.glb', yerde: true, olcek: 0.85, yaricap: 0.95, can: 45,
    kutle: 1, denge: 34, sendelemeSure: 1.2, olumFx: 'death-ground', olumFxYukseklik: 6.5,
    dusurur: { can: 10, enerji: 15 }, direnc: { yakin: 1.2 }, klipler: { bekle: 'Idle', hareket: 'Run', saldiri: 'Attack' }, klipHizi: 5.5, puan: 100,
    yz: { yakin: true, gorme: 24, kaybetme: 42, saldiriMenzil: 2.3, devriyeYaricap: 6, devriyeHiz: 2.2, kovalamaHiz: 6.4, saldiriAralik: 1.2, hazirlik: 0.3, hasar: 11, vurusAni: 0.41, vurusMenzil: 2.4, vurusYay: rad(80) },
  },
  // Kanatlı uçan göz: uzaktan enerji atışı.
  goz: {
    ad: 'Kanatlı Göz', model: 'mars-sentinel.glb', yerde: false, olcek: 0.7, yaricap: 0.9, can: 55,
    kutle: 0.8, denge: 28, sendelemeSure: 1.1, olumFx: 'death-energy', olumFxYukseklik: 3.6,
    dusurur: { can: 10, enerji: 15 }, direnc: { yakin: 1.1, kinetik: 0.9 }, suzulme: 1.3, govdeYukseklik: 2.0, namlu: [0, 2.02, 0.75],
    klipler: { bekle: 'Idle', hareket: 'Fly', saldiri: 'Attack' }, klipHizi: 3, puan: 120,
    yz: { gorme: 30, kaybetme: 48, saldiriMenzil: 14, devriyeYaricap: 12, devriyeHiz: 2, kovalamaHiz: 4.6, atisAralik: 2.0, atisAni: 0.58, mermiHiz: 24, hasar: 10, isabetsizlik: 0.06 },
  },
  // Kaya golem: yavaş, çok dayanıklı, iki yumrukla yere vuruş.
  titan: {
    ad: 'Kaya Titanı', model: 'mars-titan.glb', yerde: true, olcek: 0.8, yaricap: 1.5, can: 240,
    kutle: 5, denge: 150, sendelemeSure: 0.9, olumFx: 'death-ground', olumFxYukseklik: 11,
    dusurur: { can: 35, enerji: 40 }, direnc: { yakin: 0.85, enerji: 0.7, kinetik: 0.6 }, klipler: { bekle: 'Idle', hareket: 'Walk', saldiri: 'Attack' }, klipHizi: 1.6, puan: 500,
    yz: { yakin: true, gorme: 20, kaybetme: 36, saldiriMenzil: 3, devriyeYaricap: 6, devriyeHiz: 1.1, kovalamaHiz: 2.3, saldiriAralik: 2.4, hazirlik: 0.5, hasar: 28, vurusAni: 0.55, vurusMenzil: 3.4, vurusYay: rad(110) },
  },
  // Kalkanlı Muhafız: önden gelen mermiyi altıgen kalkanla emer. Arkasına geç ya da kalkanı kır → sendeler.
  muhafiz: {
    ad: 'Kalkanlı Muhafız', kit: 'muhafiz', yerde: true, yaricap: 1.0, can: 120, govdeYukseklik: 1.25,
    kutle: 2.5, denge: 70, sendelemeSure: 1.6, olumFx: 'death-ground', olumFxYukseklik: 7,
    dusurur: { can: 20, enerji: 20 }, direnc: {}, kalkan: { can: 90, yay: rad(130), yenilenme: 7 }, puan: 250,
    yz: { yakin: true, gorme: 40, kaybetme: 60, saldiriMenzil: 2.6, devriyeYaricap: 4, devriyeHiz: 1.4, kovalamaHiz: 2.9, saldiriAralik: 1.8, hazirlik: 0.45, hasar: 18, vurusAni: 0.38, vurusMenzil: 2.9, vurusYay: rad(90) },
  },
  // Patlayan Böcek: yakına gelince fitil yakar ve patlar; vurulunca da patlar (zincirleme patlama).
  bocek: {
    ad: 'Patlayan Böcek', kit: 'bocek', yerde: true, yaricap: 0.6, can: 20, govdeYukseklik: 0.5,
    kutle: 0.6, denge: 15, sendelemeSure: 0.6, olumFx: 'death-energy', olumFxYukseklik: 3.4,
    dusurur: { can: 5, enerji: 10 }, direnc: {}, puan: 60,
    yz: { yakin: true, gorme: 40, kaybetme: 60, saldiriMenzil: 1.9, devriyeYaricap: 5, devriyeHiz: 2.5, kovalamaHiz: 7.2, saldiriAralik: 1, hazirlik: 0.05, hasar: 0, vurusAni: 9, vurusMenzil: 0, vurusYay: 0, patlama: { yaricap: 3.4, hasar: 32, fitil: 0.55 } },
  },
  // Gözcü dron: alçakta süzülür, uzaktan ateş eder (kodla çizilir).
  dron: {
    ad: 'Gözcü Dron', kit: 'dron', yerde: false, yaricap: 0.85, can: 60, suzulme: 2.3, govdeYukseklik: 0,
    kutle: 0.8, denge: 28, sendelemeSure: 1.1, olumFx: 'death-energy', olumFxYukseklik: 3.2,
    dusurur: { can: 10, enerji: 10 }, direnc: { yakin: 1.2, kinetik: 0.8 }, puan: 80,
    yz: { gorme: 36, kaybetme: 44, saldiriMenzil: 13, devriyeYaricap: 14, devriyeHiz: 2.4, kovalamaHiz: 5.2, atisAralik: 1.4, mermiHiz: 32, hasar: 9, isabetsizlik: 0.05 },
  },
  // ---- Kampüse özel düşmanlar (modelleri Blender'da bu proje için yapıldı: modelleme/dusmanlar.py) ----
  // Bozuk Güvenlik Robotu: bariyer kalkanıyla önden gelen mermiyi durdurur, copla vurur. Arkasına geç ya da kalkanı kır.
  guvenlikci: {
    ad: 'Bozuk Güvenlik Robotu', model: 'guvenlik-robotu.glb', yerde: true, olcek: 1, yaricap: 0.75, can: 100, govdeYukseklik: 1.2,
    kutle: 2, denge: 60, sendelemeSure: 1.5, olumFx: 'death-ground', olumFxYukseklik: 6,
    dusurur: { can: 15, enerji: 15 }, direnc: {}, kalkan: { can: 70, yay: rad(120), yenilenme: 7 },
    klipler: { bekle: 'Idle', hareket: 'Run', saldiri: 'Attack' }, klipHizi: 3.2, puan: 200,
    yz: { yakin: true, gorme: 36, kaybetme: 55, saldiriMenzil: 2.2, devriyeYaricap: 5, devriyeHiz: 1.4, kovalamaHiz: 3.4, saldiriAralik: 1.6, hazirlik: 0.35, hasar: 15, vurusAni: 0.38, vurusMenzil: 2.5, vurusYay: rad(90) },
  },
  // Çılgın Çim Biçme Makinesi: alçak ve hızlı; şahlanıp dönen bıçaklarıyla üstüne atılır.
  cimci: {
    ad: 'Çılgın Çim Biçme Makinesi', model: 'cim-bicme.glb', yerde: true, olcek: 1, yaricap: 0.7, can: 40, govdeYukseklik: 0.4,
    kutle: 1, denge: 30, sendelemeSure: 1, olumFx: 'death-energy', olumFxYukseklik: 3.4,
    dusurur: { can: 10, enerji: 10 }, direnc: { kinetik: 0.9, yakin: 1.2 },
    klipler: { bekle: 'Idle', hareket: 'Run', saldiri: 'Attack' }, klipHizi: 5, puan: 110,
    yz: { yakin: true, gorme: 28, kaybetme: 45, saldiriMenzil: 2.0, devriyeYaricap: 7, devriyeHiz: 2.5, kovalamaHiz: 7, saldiriAralik: 1.3, hazirlik: 0.25, hasar: 13, vurusAni: 0.41, vurusMenzil: 2.3, vurusYay: rad(70) },
  },
  // Yürüyen Otomat: yavaş ve dayanıklı; haznesinden teneke fırlatır. Yenilince bolca küre bırakır.
  otomat: {
    ad: 'Yürüyen Otomat', model: 'otomat.glb', yerde: true, olcek: 1, yaricap: 0.75, can: 150, govdeYukseklik: 1.3,
    kutle: 3, denge: 90, sendelemeSure: 1.2, olumFx: 'death-ground', olumFxYukseklik: 7,
    dusurur: { can: 30, enerji: 30 }, direnc: { kinetik: 0.7, enerji: 1.1 }, namlu: [-0.08, 0.85, 0.45],
    klipler: { bekle: 'Idle', hareket: 'Run', saldiri: 'Attack' }, klipHizi: 1.6, puan: 260,
    yz: { gorme: 32, kaybetme: 50, saldiriMenzil: 13, devriyeYaricap: 5, devriyeHiz: 1, kovalamaHiz: 2.2, atisAralik: 2.4, atisAni: 0.55, mermiHiz: 22, hasar: 14, isabetsizlik: 0.07, mermi: { tur: 'kinetik', cesit: 'sacma', olcek: 2.2 } },
  },
  // Komutan: mekiğin içindeki son düşman (modelleme/komutan.py). Kararları komutan.ts'te; buradaki yz alanı kullanılmaz.
  komutan: {
    ad: okuluKurtar.komutan.ad, model: 'komutan.glb', yerde: true, olcek: 1, yaricap: 1.3, can: okuluKurtar.komutan.can, govdeYukseklik: 1.75,
    kutle: 12, denge: 420, sendelemeSure: 1.7, olumFx: 'death-energy', olumFxYukseklik: 7, olumSure: 1.9,
    dusurur: { can: 0, enerji: 0 }, direnc: { yakin: 1.15 }, kalkan: { can: okuluKurtar.komutan.kalkan, yay: rad(150), yenilenme: 9 }, namlu: [-0.95, 1.75, 1.0],
    klipler: { bekle: 'Idle', hareket: 'Run', saldiri: 'Attack' }, klipHizi: 3.4, puan: 2000,
    yz: { yakin: true, gorme: 60, kaybetme: 90, saldiriMenzil: 4, devriyeYaricap: 3, devriyeHiz: 1, kovalamaHiz: 3.3, hasar: 20 },
  },
} satisfies Record<string, DusmanTipi>;

export type DusmanTurAdi = keyof typeof DUSMAN_TIPLERI;
/** GLB yüklenemezse kullanılan kodla çizilmiş yedek */
export const YEDEK_KIT: Record<string, 'muhafiz' | 'bocek' | 'dron'> = { kosucu: 'bocek', goz: 'dron', titan: 'muhafiz', guvenlikci: 'muhafiz', cimci: 'bocek', otomat: 'muhafiz', komutan: 'muhafiz' };
