// Duraklatma ekranı (Esc). Çizim döngüsü (App.tsx, frameloop) ve ses motoru birlikte donar; devam edince her şey kaldığı yerden sürer.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GRAFIK, grafikKaydet, useArayuz } from '../durum';
import { grafikElleSecildi } from '../oyun/otomatikGrafik';
import { fareyiBirak, fareyiKilitle, girdiTemizle, kilit } from '../oyun/girdi';
import { sesAcik, sesAcKapat, sesDuraklat } from '../oyun/ses';

let durmaAni = 0;
export function duraklat() {
  const A = useArayuz.getState();
  if (A.durdu || A.faz === 'baslik' || document.querySelector('.ca-sonuc')) return; // Hayatta Kal sonuç kartı zaten bir menü
  durmaAni = performance.now();
  girdiTemizle();
  sesDuraklat(true);
  A.ayarla({ durdu: true });
  fareyiBirak();
}
export function devamEt() {
  const A = useArayuz.getState();
  if (!A.durdu) return;
  girdiTemizle();
  sesDuraklat(false);
  A.ayarla({ durdu: false });
  fareyiKilitle();
}

export function Duraklat({ tuslar }: { tuslar: ReactNode }) {
  const durdu = useArayuz((s) => s.durdu);
  useEffect(() => {
    // Yakalama aşamasında dinlenir: oyun durmuşken hiçbir tuş oyuna geçmez.
    const bas = (e: KeyboardEvent) => {
      const A = useArayuz.getState();
      if (A.durdu) {
        e.stopImmediatePropagation();
        // aynı Esc basışı hem fareyi bırakıp durdurur hem tuş olarak gelebilir
        if (e.code === 'Escape' && !e.repeat && performance.now() - durmaAni > 250) devamEt();
        return;
      }
      if (e.code !== 'Escape' || e.repeat || A.faz === 'baslik') return;
      if (A.faz === 'oyun' && (A.buyukHarita || A.foto || A.yardim)) return; // önce açık olan kapanır (Tuslar)
      duraklat();
    };
    // Fare kilitliyken Esc'yi tarayıcı tüketir, sayfaya tuş gelmez: kilidin açılması duraklatır (Alt+Tab da).
    const kilitDegisti = () => {
      if (document.pointerLockElement) return;
      if (!kilit.bilerek) duraklat();
      kilit.bilerek = false;
    };
    const gizlendi = () => { if (document.hidden) duraklat(); };
    window.addEventListener('keydown', bas, true);
    document.addEventListener('pointerlockchange', kilitDegisti);
    document.addEventListener('visibilitychange', gizlendi);
    return () => {
      window.removeEventListener('keydown', bas, true);
      document.removeEventListener('pointerlockchange', kilitDegisti);
      document.removeEventListener('visibilitychange', gizlendi);
    };
  }, []);
  return durdu ? <Menu tuslar={tuslar} /> : null;
}

function Menu({ tuslar }: { tuslar: ReactNode }) {
  const grafik = useArayuz((s) => s.grafik);
  const [ses, setSes] = useState(sesAcik);
  const [tusAcik, setTusAcik] = useState(false);
  const [emin, setEmin] = useState(false);
  const ilk = useRef<HTMLButtonElement>(null);
  useEffect(() => { ilk.current?.focus(); }, []);
  return (
    <div className="duraklat" role="dialog" aria-modal="true" aria-label="Oyun duraklatıldı">
      <div className="duraklat-kart">
        <h2>DURAKLATILDI</h2>
        <div className="baslik-secim">
          <button ref={ilk} className="baslik-bas" onClick={devamEt}>Devam et</button>
          <button className="baslik-bas" onClick={() => setTusAcik(!tusAcik)}>{tusAcik ? 'Tuşları gizle' : 'Tuşlar'}</button>
          <button className="baslik-bas" onClick={() => setSes(sesAcKapat())}>Ses: {ses ? 'açık' : 'kapalı'}</button>
          <button className="baslik-bas" onClick={() => { grafikElleSecildi(); const g = GRAFIK[grafik].sonraki; useArayuz.getState().ayarla({ grafik: g }); grafikKaydet(g); }}>Grafik: {GRAFIK[grafik].ad.toLocaleLowerCase('tr')}</button>
          <button className="baslik-bas" onBlur={() => setEmin(false)} onClick={() => (emin ? location.reload() : setEmin(true))}>{emin ? 'Emin misin? İlerleme silinir' : 'Ana menü'}</button>
        </div>
        <p><kbd>Esc</kbd> devam et</p>
      </div>
      {tusAcik && tuslar}
    </div>
  );
}
