// Mekiğin gelişi: zamanı ilerletir, gemiyi yerleştirir, ses ve patlama olaylarını tetikler.
import { oyun, useArayuz } from '../durum';
import { gemiDonusu, gemiKonumu, gemiUcusu, INIS_SURESI, KARARMA_SURESI, SALDIRI_SURESI, TEMAS_ANI } from './inisUcusu';
import { ISIN, isabetler, mermiler } from './saldiri';
import { acilDurumSesi, frenSesi, gemiAtisSesi, gemiGecisSesi, isinSesi, patlamaSesi, temasSesi, sesGece } from './ses';
import { muzigiBaslat, muzigiBitir } from './inisMuzigi';
import { muzigiKes } from './gorevMuzigi';
import { kurtarma } from './kurtarma';

export { GEMI_AYAKLARI, gemiDonusu, gemiKonumu, INIS_SURESI, inisYeri, KARARMA_SURESI, SALDIRI_SURESI, TEMAS_ANI } from './inisUcusu';

/** İniş bölümünün kendi saati; saldırı sürerken eksidir. */
export const inisZamani = () => oyun.acilDurumYasi - SALDIRI_SURESI;
/** Patlamaların o anki etkisi (0..1): gökyüzü ışığı ve kamera sarsıntısı okur. Kameraya uzaklıkla azalır. */
export const patlamaEtkisi = { isik: 0, sarsinti: 0 };
/** Kameranın yeri; Denetim her karede yazar. */
export const sahneKamerasi = { x: 0, y: 0, z: 0 };

const kameraya = (i: { x: number; y: number; z: number }) => Math.hypot(i.x - sahneKamerasi.x, i.y - sahneKamerasi.y, i.z - sahneKamerasi.z);

export function inisiBaslat() {
  oyun.acilDurumYasi = 0;
  gemiUcusu(0, gemiKonumu, gemiDonusu);
  oyun.hedef = null;
  oyun.oyuncu.hiz = 0;
  oyun.oyuncu.anim = 'idle';
  useArayuz.getState().ayarla({ faz: 'inis', nizamiyedenGecti: true, afis: null, yardim: false, konusma: null });
  muzigiKes(0.8);
  muzigiBaslat();
  gemiGecisSesi();
}

function geceYap() {
  if (useArayuz.getState().gece) return;
  useArayuz.getState().ayarla({ gece: true });
  sesGece(true);
}

/** Sahneyi atla: gemi inmiş, yangınlar çıkmış, hava kararmış olur. */
export function inisiAtla() {
  if (useArayuz.getState().faz !== 'inis' || oyun.acilDurumYasi < 0.6 || oyun.acilDurumYasi > INIS_SURESI - 1.2) return;
  oyun.acilDurumYasi = INIS_SURESI - 0.9;
  geceYap();
  muzigiBitir(1.2);
}

export function acilDurumGuncelle(dt: number) {
  const once = oyun.acilDurumYasi;
  if (once < 0) return;
  const simdi = oyun.acilDurumYasi += Math.min(dt, 0.12);
  if (once >= INIS_SURESI) { patlamaEtkisi.isik = kurtarma.patlamaIsigi; patlamaEtkisi.sarsinti = 0; return; }
  gemiUcusu(simdi, gemiKonumu, gemiDonusu);
  const gecti = (t: number) => once < t && simdi >= t;
  for (const m of mermiler) if (gecti(m.t)) gemiAtisSesi(1 / (1 + kameraya(m.a) / 90));
  let isik = 0, sarsinti = 0;
  for (const i of isabetler) {
    if (i.t > simdi) break;
    const yas = simdi - i.t;
    if (yas > 2) continue;
    const yakin = i.boyut / (1 + kameraya(i) / 75);
    if (gecti(i.t)) patlamaSesi(yakin);
    isik = Math.max(isik, yakin * Math.exp(-yas * 5));
    sarsinti += yakin * Math.exp(-yas * 3.2);
  }
  if (gecti(ISIN.bas)) isinSesi(ISIN.son - ISIN.bas);
  const inis = simdi - SALDIRI_SURESI;
  if (gecti(SALDIRI_SURESI)) acilDurumSesi();
  if (gecti(SALDIRI_SURESI + 3.4)) frenSesi();
  if (gecti(SALDIRI_SURESI + TEMAS_ANI)) temasSesi();
  // geminin alçaktan geçişi ve yere değmesi de sarsar
  sarsinti += 0.5 / (1 + (kameraya(gemiKonumu) / 45) ** 2) * (inis < 5 ? 1 : 0) + (inis > TEMAS_ANI ? 0.5 * Math.exp(-4 * (inis - TEMAS_ANI)) : 0);
  patlamaEtkisi.isik = Math.min(1, isik);
  patlamaEtkisi.sarsinti = Math.min(1, sarsinti);
  if (simdi >= KARARMA_SURESI) geceYap();
}
