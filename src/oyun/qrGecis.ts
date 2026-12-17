import { oyun, useArayuz } from '../durum';
import { nizamiye, nizamiyeNokta, SERIT_V } from '../veri';

export const BARIYER_U = (nizamiye.kutu?.u0 ?? 0) + 1.4;
export const BARIYER_YARI_GENISLIK = SERIT_V + 4.2;
/** Işıklı direk, güvenlik görevlisi ve oyuncunun telefonu gösterirken durduğu yer */
export const OKUYUCU = nizamiyeNokta(BARIYER_U - 2.4, -SERIT_V - 1.6);
export const GUVENLIK = nizamiyeNokta(BARIYER_U - 4.4, -SERIT_V - 1.35);
export const DURUS = nizamiyeNokta(BARIYER_U - 6.25, -SERIT_V - 0.2);
const CIKIS_U = nizamiye.kutu?.u1 ?? 9;
const [cikisX, cikisZ] = nizamiyeNokta(CIKIS_U, 0);
export const KAMPUS_GIRISI = nizamiyeNokta(CIKIS_U + 1, -SERIT_V);
/** Görevliye uzaklık (metre). Görevlinin bariyere uzaklığından (4,4) küçük kalmalı: kart bariyerin ardından okutulmasın. */
export const OKUYUCU_MENZIL = 4.1;
export const KAMPUS_KARTI = `${import.meta.env.BASE_URL}ogrenci/kampus-gecis-karti.png`;
const KAMPUS_KODU = 'ISIK-KAMPUS-GECIS-2026';

/** Nizamiyenin kampüs tarafındaki çıkışını şeritlerden içeri doğru geçme. */
export function nizamiyedenGecildi(x0: number, z0: number, x1: number, z1: number) {
  const [ix, iz] = nizamiye.ic;
  const once = (x0 - cikisX) * ix + (z0 - cikisZ) * iz;
  const sonra = (x1 - cikisX) * ix + (z1 - cikisZ) * iz;
  if (once >= 0 || sonra < 0) return false;
  const t = -once / (sonra - once);
  const yan = (x0 + t * (x1 - x0) - cikisX) * iz - (z0 + t * (z1 - z0) - cikisZ) * ix;
  return Math.abs(yan) <= BARIYER_YARI_GENISLIK;
}

export const gorevliyeUzaklik = () => Math.hypot(oyun.oyuncu.x - GUVENLIK[0], oyun.oyuncu.z - GUVENLIK[1]);
export const okuyucuMenzilde = () => gorevliyeUzaklik() <= OKUYUCU_MENZIL;

export function qrOnayla(kod: string) {
  const a = useArayuz.getState();
  if (kod !== KAMPUS_KODU || !a.telefon || !okuyucuMenzilde()) return false;
  a.ayarla({ qrOnayli: true });
  return true;
}

/** Kapalı kolun düzleminden geçişi engelle, kol boyunca harekete izin ver. */
export function bariyerCarpismasi(x0: number, z0: number, x1: number, z1: number, r: number, sonuc: { x: number; z: number }) {
  if (oyun.bariyerAcisi >= 1.14) return false;
  const [ix, iz] = nizamiye.ic;
  const eskiU = (x0 - nizamiye.x) * ix + (z0 - nizamiye.z) * iz;
  const yeniU = (x1 - nizamiye.x) * ix + (z1 - nizamiye.z) * iz;
  const yan = eskiU <= BARIYER_U ? -1 : 1;
  const fark = (yeniU - BARIYER_U) * yan;
  if (fark >= r || fark >= (eskiU - BARIYER_U) * yan) return false;
  const t = (BARIYER_U + r * yan - eskiU) / (yeniU - eskiU);
  const adim = Math.max(0, Math.min(1, t));
  const v = (x0 + (x1 - x0) * adim - nizamiye.x) * iz - (z0 + (z1 - z0) * adim - nizamiye.z) * ix;
  if (Math.abs(v) > BARIYER_YARI_GENISLIK + r) return false;
  sonuc.x = x1 + ix * (r - fark) * yan;
  sonuc.z = z1 + iz * (r - fark) * yan;
  return true;
}
