// Çatışma ile oyunun geri kalanı (Denetim, arayüz, radar) arasındaki ince köprü.
// Her karede değişen düz değerler; React'e bağlı değildir (arayüz kendi döngüsünde okur).
import { Olaylar } from './temel';

/** Çatışma olayları: arayüz buradan dinler (stil:yenme, arena:basladi, oyuncu:hasar ...). */
export const catismaOlaylari = new Olaylar();

export const catismaBag = {
  /** atılma hızı (m/s); Denetim yürümeye ekler */
  itX: 0, itZ: 0,
  /** bitirici ya da bayılma: yürüme girdisi kapalı */
  kilit: false,
  /** arena duvarı: oyuncuyu içeride tutar */
  sinirla: null as null | ((x: number, z: number, r: number, cikti: { x: number; z: number }) => void),
  /** radar için: etkin düşmanların konumu */
  /** Hayatta Kal sonuç ekranındaki "Yeniden dene" */
  hayattaKalYeniden: null as null | (() => void),
  dusmanlar: [] as { aktif: boolean; konum: { x: number; z: number }; ist: { oldu: boolean } }[],
};

/** Arayüzün okuduğu anlık görüntü. */
export const catismaHud = {
  hazir: false,
  can: 100, maksCan: 100, enerji: 100, maksEnerji: 100,
  silah: 0, silahlar: [] as string[], gosterge: 0, gostergeAd: '', asiri: false,
  derece: 'D', dereceAd: 'Dağınık', stil: 0, puan: 0, seri: 0, carpan: 1, seriKalan: 0,
  bitirici: false, blok: false,
  isabet: 0, olumIsabet: 0, hasar: 0, bayildi: 0,
  atilmaSarj: 2,
  /** X isabet işareti (1'den söner) ve öldürmede kırmızı büyük hali */
  vurusIsareti: 0, oldurmeIsareti: 0,
  arena: null as null | { ad: string; dalga: number; toplam: number; kalan: number },
  dusmanSayi: 0,
  /** Komutan savaşı: 0..1 can ve kalkan */
  patron: null as null | { ad: string; can: number; kalkan: number; asama: number },
  /** Hayatta Kal: süren oyunun dalgası ve süresi; bitince sonuç */
  hk: null as null | { dalga: number; sure: number; nefes: number },
  sonuc: null as null | { puan: number; dalga: number; yenilen: number; sure: number; sira: number; liste: { puan: number; dalga: number; yenilen: number; sure: number; tarih: string }[] },
};
