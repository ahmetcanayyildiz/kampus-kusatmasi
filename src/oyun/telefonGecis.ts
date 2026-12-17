// Nizamiyede telefonla geçiş: E → telefon çıkar, görevliye uzatılır, görevli okur, bariyer açılır.
// Çizim: telefon TelefonEli.tsx, görevli src/dunya/Guvenlik.tsx. Zaman çizelgesi burada, Denetim her karede ilerletir.
import { MathUtils } from 'three';
import { oyun, useArayuz } from '../durum';
import { yuk } from '../arazi';
import { basildi, girdiTemizle } from './girdi';
import { DURUS, GUVENLIK, KAMPUS_KARTI, okuyucuMenzilde, qrOnayla } from './qrGecis';
import { qrOku } from './qrOku';
import { mesajSesi, okuyucuSesi } from './ses';
import { okuluKurtar } from '../icerik/okuluKurtar';

/** Saniye: telefon uzatılmaya başlar, lazer okur, sonuç çıkar, telefon iner, biter */
const UZAT = 1.15, LAZER = 1.75, SONUC = 2.8, INDIR = 4.1, SON = 4.6;
const AD = 'Güvenlik';

/** Her karede değişenler: 0..1 cikis (telefon elde), uzatma (görevliye doğru), lazer. */
export const telefon = { mod: 'kart' as 'kart' | 'mesaj', soz: '', t: 0, cikis: 0, uzatma: 0, lazer: 0, sonuc: 'yok' as 'yok' | 'gecerli' | 'gecersiz', onayT: 0 };

let resim: HTMLImageElement | undefined;
let kod: string | null | undefined; // undefined: okuma sürüyor
/** Telefonun ekranındaki kart; ilk istendiğinde yüklenir. */
export function kartResmi() {
  if (!resim) { resim = new Image(); resim.src = KAMPUS_KARTI; }
  return resim;
}
async function kartiCoz() {
  kod = undefined;
  try {
    const r = kartResmi();
    await r.decode();
    kod = await qrOku(r, r.naturalWidth, r.naturalHeight, document.createElement('canvas'));
  } catch {
    kod = null;
    resim = undefined; // bir dahaki denemede yeniden yüklensin
  }
}

const soyle = (soz: string | null) => {
  const A = useArayuz.getState();
  if ((A.konusma?.soz ?? null) !== soz) A.ayarla({ konusma: soz ? { ad: AD, soz } : null });
};

export function telefonuCikar() {
  const A = useArayuz.getState();
  if (A.faz !== 'oyun' || A.qrOnayli || A.telefon || A.buyukHarita || A.foto || !oyun.oyuncu.yerde || !okuyucuMenzilde()) return;
  Object.assign(telefon, { mod: 'kart', t: 0, uzatma: 0, lazer: 0, sonuc: 'yok' });
  oyun.oyuncu.hiz = 0;
  A.ayarla({ telefon: true, yardim: false });
  soyle('Tamamdır, ekranı bana doğru tut.');
  void kartiCoz();
}

/** Mesaj ekranı: kapanana kadar çatışma durur. surekli: kendi kendine kapanmaz (final). */
let mesaj = { surekli: false, kapT: -1, bitince: undefined as undefined | (() => void) };
export function mesajOku(soz: string, surekli = false, bitince?: () => void) {
  mesaj = { surekli, kapT: -1, bitince };
  Object.assign(telefon, { mod: 'mesaj', soz, t: 0, cikis: 0, uzatma: 0, lazer: 0 });
  oyun.oyuncu.hiz = 0;
  girdiTemizle();
  useArayuz.getState().ayarla({ telefon: true, yardim: false, buyukHarita: false, foto: false, konusma: { ad: okuluKurtar.hoca.toLocaleUpperCase('tr'), soz } });
  mesajSesi();
}
export function mesajKapat() {
  telefon.cikis = 0;
  girdiTemizle();
  useArayuz.getState().ayarla({ telefon: false, konusma: null });
  const f = mesaj.bitince;
  mesaj.bitince = undefined;
  f?.();
}
function mesajAdimi(dt: number) {
  telefon.t += dt;
  const bas = basildi('Space') || basildi('KeyE');
  if (mesaj.kapT < 0 && !mesaj.surekli && (telefon.t > 9 || (bas && telefon.t > 0.8))) mesaj.kapT = telefon.t;
  telefon.cikis = MathUtils.smoothstep(telefon.t, 0, 0.45) * (mesaj.kapT < 0 ? 1 : 1 - MathUtils.smoothstep(telefon.t, mesaj.kapT, mesaj.kapT + 0.35));
  if (mesaj.kapT >= 0 && telefon.t >= mesaj.kapT + 0.35) mesajKapat();
}

/** Telefon elde: oyuncu görevlinin önüne geçer, ona bakar; süre ilerler. */
export function telefonAdimi(dt: number) {
  if (telefon.mod === 'mesaj') { mesajAdimi(dt); return; }
  const A = useArayuz.getState(), o = oyun.oyuncu, k = oyun.kamera;
  // kart çözülene kadar sonuç anında bekle
  telefon.t += dt;
  if (telefon.sonuc === 'yok' && kod === undefined) telefon.t = Math.min(telefon.t, SONUC - 0.01);
  const t = telefon.t;
  o.x = MathUtils.damp(o.x, DURUS[0], 5, dt); o.z = MathUtils.damp(o.z, DURUS[1], 5, dt);
  o.zy = yuk(o.x, o.z);
  const fark = Math.atan2(GUVENLIK[0] - o.x, GUVENLIK[1] - o.z) + 0.15 - k.yaw; // görevli biraz sağda kalsın: okuyucuyu tutan kolu yüzünü kapatmasın
  k.yaw += Math.atan2(Math.sin(fark), Math.cos(fark)) * (1 - Math.exp(-6 * dt));
  k.pitch = MathUtils.damp(k.pitch, t < INDIR ? 0.2 : 0.02, 5, dt);
  o.yon = k.yaw;
  const { smoothstep } = MathUtils;
  telefon.cikis = smoothstep(t, 0, 0.4) * (1 - smoothstep(t, INDIR, SON));
  telefon.uzatma = smoothstep(t, UZAT, LAZER) * (1 - smoothstep(t, INDIR - 0.5, SON));
  telefon.lazer = telefon.sonuc === 'yok' && t > LAZER ? Math.min(1, (t - LAZER) / (SONUC - LAZER)) : 0;
  if (t >= SONUC && telefon.sonuc === 'yok') {
    const gecerli = !!kod && qrOnayla(kod);
    telefon.sonuc = gecerli ? 'gecerli' : 'gecersiz';
    telefon.lazer = 0;
    okuyucuSesi(gecerli);
    if (gecerli) telefon.onayT = oyun.zaman;
    soyle(gecerli ? 'Kart geçerli. Bariyeri açıyorum, iyi dersler!' : 'Okumadı. Bir daha dener misin?');
  }
  if (t >= SON) {
    telefon.cikis = telefon.uzatma = telefon.lazer = 0;
    girdiTemizle();
    A.ayarla({ telefon: false });
    if (telefon.sonuc === 'gecerli') A.afisGoster({ tur: 'tamam', ust: 'NİZAMİYE', baslik: 'GEÇİŞ ONAYLANDI', alt: 'Bariyer açıldı' }, 2400);
  }
}

/** Telefon elde değilken görevlinin sözü: okuma sonucundan sonra kısa uğurlama. */
export function gorevliSozu() {
  const A = useArayuz.getState();
  if (A.qrOnayli) { if (A.konusma?.ad === AD && oyun.zaman - telefon.onayT > 4.5) soyle(null); return; }
  if (telefon.sonuc === 'gecersiz' && okuyucuMenzilde()) return; // "bir daha dener misin" kalsın
  if (A.konusma?.ad === AD) soyle(null);
}
