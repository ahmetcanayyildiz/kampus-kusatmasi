// Hayatta Kal modu (NOVA RIFT'ten uyarlandı): spor sahasında kapalı tek arena, giderek zorlaşan sonsuz dalgalar.
// Dalga arası kısa nefes ve küre yağmuru; puan = stil puanı + dalga bonusu. Bayılınca oyun biter,
// sonuç bu tarayıcıdaki en iyi 10 listesine yazılır.
import type { DusmanTuru, Yer } from '../icerik/tipler';

export const HAYATTA_KAL = {
  yer: [250, -135] as Yer,   // spor sahası
  yaricap: 26,
  nefes: 6,                  // dalga arası (sn)
  dalgaBonusu: 250,
  enCokDalgaDusmani: 22,
  enIyi: 10,
};

/** Düşman bütçe maliyetleri ve açıldıkları dalga. */
const HAVUZ: { tur: DusmanTuru; maliyet: number; den: number; agirlik: number }[] = [
  { tur: 'kosucu', maliyet: 1, den: 1, agirlik: 5 },
  { tur: 'bocek', maliyet: 1, den: 2, agirlik: 2 },
  { tur: 'goz', maliyet: 1.5, den: 3, agirlik: 2 },
  { tur: 'cimci', maliyet: 1, den: 2, agirlik: 2 },
  { tur: 'guvenlikci', maliyet: 2.5, den: 3, agirlik: 2 },
  { tur: 'muhafiz', maliyet: 3, den: 4, agirlik: 1 },
  { tur: 'otomat', maliyet: 3, den: 6, agirlik: 1 },
];

/** n. dalganın düşmanları (her oyunda biraz farklı). Her 5. dalgada titan gelir. */
export function hayattaKalDalgasi(n: number): Partial<Record<DusmanTuru, number>> {
  let butce = 5 + n * 2.5, toplam = 0;
  const d: Partial<Record<DusmanTuru, number>> = {};
  if (n % 5 === 0) { d.titan = Math.floor(n / 5); toplam += d.titan; butce -= 6 * d.titan; }
  const h = HAVUZ.filter((p) => n >= p.den);
  const ag = h.reduce((s, p) => s + p.agirlik, 0);
  while (butce >= 1 && toplam < HAYATTA_KAL.enCokDalgaDusmani) {
    let r = Math.random() * ag, sec = h[0];
    for (const p of h) if ((r -= p.agirlik) <= 0) { sec = p; break; }
    if (sec.maliyet > butce) sec = h[0];
    d[sec.tur] = (d[sec.tur] ?? 0) + 1;
    butce -= sec.maliyet;
    toplam++;
  }
  return d;
}

export interface Skor { puan: number; dalga: number; yenilen: number; sure: number; tarih: string }
const ANAHTAR = 'sile-hikayeleri-hayatta-kal';

export function skorlar(): Skor[] {
  try { const s = JSON.parse(localStorage.getItem(ANAHTAR) ?? '[]'); return Array.isArray(s) ? s : []; } catch { return []; }
}
/** Skoru listeye yazar; listedeki sırasını (0'dan) ya da -1 döndürür. */
export function skorKaydet(s: Skor) {
  const l = [...skorlar(), s].sort((a, b) => b.puan - a.puan).slice(0, HAYATTA_KAL.enIyi);
  try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); } catch { /* gizli pencere */ }
  return l.indexOf(s);
}
