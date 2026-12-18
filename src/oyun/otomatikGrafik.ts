// Kendini ayarlayan grafik: oyun sırasında kare hızını ölçer; 4 saniyelik ortalama 50 kare/sn'nin altındaysa
// grafik ayarını bir basamak indirir (Yüksek → Normal → Düşük → En düşük), ekranda kısaca söyler ve seçimi hatırlar.
// Oyun hiçbir zaman kendiliğinden yükseltmez. Oyuncu G tuşuyla ya da duraklatma ekranından kendisi seçerse
// o oturumda otomatik ayar devreden çıkar (grafikElleSecildi).
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { GRAFIK, grafikKaydet, useArayuz } from '../durum';

const ESIK = 50;          // kare/sn
const PENCERE = 4;        // saniye: ortalama bu süre boyunca alınır
const ISINMA = 4;         // saniye: oyuna girince ve her değişiklikten sonra beklenir (yükleme, gölgelendirici derleme)
const TAKILMA = 0.25;     // saniye: bundan uzun tek kare (sekme değişimi, yükleme) ölçüme girmez

let elle = false;
/** Oyuncu grafiği kendisi seçti: otomatik ayar bu oturumda dokunmaz. */
export function grafikElleSecildi() { elle = true; }

export function OtomatikGrafik() {
  const d = useRef({ bekle: ISINMA, kare: 0, sure: 0 });
  useFrame((_, dt) => {
    const s = d.current;
    const A = useArayuz.getState();
    if (elle || A.faz !== 'oyun' || A.durdu || A.telefon || A.buyukHarita || A.foto || document.hidden) {
      s.bekle = Math.max(s.bekle, 1); s.kare = 0; s.sure = 0;
      return;
    }
    if (dt > TAKILMA) return;
    if (s.bekle > 0) { s.bekle -= dt; return; }
    s.kare++; s.sure += dt;
    if (s.sure < PENCERE) return;
    const fps = s.kare / s.sure;
    s.kare = 0; s.sure = 0;
    if (fps >= ESIK) return;
    const alti = GRAFIK[A.grafik].alti;
    if (!alti) { elle = true; return; } // en alttayız: yapılacak bir şey kalmadı
    A.ayarla({ grafik: alti });
    grafikKaydet(alti);
    A.afisGoster({ tur: 'bilgi', ust: 'GRAFİK', baslik: GRAFIK[alti].ad, alt: `Kare hızı ${Math.round(fps)} olduğu için kendiliğinden düşürüldü · G ile değiştir` }, 3200);
    s.bekle = ISINMA;
  });
  return null;
}
