// "Okulu Kurtar" görevinin arayüzü: hocanın mesaj bildirimi, komutanın can çubuğu, transkript ve kapanış ekranı.
// Yazılar src/icerik/okuluKurtar.ts dosyasından gelir.
import { useEffect, useRef } from 'react';
import { useArayuz } from '../durum';
import { okuluKurtar as G } from '../icerik/okuluKurtar';
import { catismaHud } from '../catisma/baglanti';
import { fareyiBirak } from '../oyun/girdi';
import { goreviKapat, harfler, useKurtarma } from '../oyun/kurtarma';

function Patron() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0;
    const el = ref.current!, can = el.querySelector<HTMLElement>('.kp-can')!, kalkan = el.querySelector<HTMLElement>('.kp-kalkan')!;
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      const p = catismaHud.patron;
      el.style.display = p ? '' : 'none';
      if (!p) return;
      can.style.transform = `scaleX(${p.can})`;
      kalkan.style.transform = `scaleX(${p.kalkan})`;
      el.dataset.asama = String(p.asama);
    };
    ciz();
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="k-patron" ref={ref} style={{ display: 'none' }}>
      <b>{G.komutan.ad.toLocaleUpperCase('tr')}</b>
      <div><i className="kp-can" /><i className="kp-kalkan" /><em /></div>
    </div>
  );
}

function Transkript({ damga }: { damga: boolean }) {
  const toplam = G.transkript.reduce((a, d) => a + d[2], 0);
  return (
    <div className="k-transkript-perde">
      <div className={`k-transkript${damga ? ' k-damgali' : ''}`} role="dialog" aria-label="Transkript">
        <header><h2>TRANSKRİPT</h2><span>Şile Kampüsü · Öğrenci İşleri</span></header>
        <table>
          <thead><tr><th>Kod</th><th>Ders</th><th>AKTS</th><th>Not</th></tr></thead>
          <tbody>
            {G.transkript.map(([kod, ad, akts, not], i) => (
              <tr key={kod} style={{ animationDelay: `${0.35 + i * 0.22}s` }}><td>{kod}</td><td>{ad}</td><td>{akts}</td><td>{not}</td></tr>
            ))}
          </tbody>
        </table>
        <footer><span>Toplam <b>{toplam}</b> AKTS</span><span>Genel ortalama <b>4,00</b></span></footer>
        {damga && <div className="k-damga">{G.damga}</div>}
      </div>
    </div>
  );
}

export function KurtarmaArayuzu() {
  const mesaj = useKurtarma((s) => s.mesaj), ekran = useKurtarma((s) => s.ekran), flas = useKurtarma((s) => s.flas), bolum = useKurtarma((s) => s.bolum);
  const telefon = useArayuz((s) => s.telefon), buyukHarita = useArayuz((s) => s.buyukHarita);
  useEffect(() => {
    if (ekran !== 'son') return;
    fareyiBirak();
    const bas = (e: KeyboardEvent) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); goreviKapat(); } };
    window.addEventListener('keydown', bas);
    return () => window.removeEventListener('keydown', bas);
  }, [ekran]);
  if (bolum === 'yok' || bolum === 'bitti') return null;
  const karanlik = ekran === 'karanlik' || ekran === 'yazi1' || ekran === 'yazi2' || ekran === 'son';
  return (
    <div className="kurtarma">
      {bolum === 'komutan' && <Patron />}
      {telefon && bolum === 'mesaj' && <div className="k-kapat"><kbd>Boşluk</kbd>kapat</div>}
      {(ekran === 'transkript' || ekran === 'damga') && <Transkript damga={ekran === 'damga'} />}
      {mesaj && !buyukHarita && (
        <div key={mesaj.n} className={`k-mesaj${bolum === 'komutan' ? ' k-alt' : ''}`} role="status">
          <span className="k-mesaj-harf">{harfler(G.hoca)}</span>
          <div><b>{G.hoca}</b><p>{mesaj.soz}</p></div>
        </div>
      )}
      {karanlik && (
        <div className="k-kapanis">
          {ekran !== 'karanlik' && <h2>{G.kapanis[0]}</h2>}
          {(ekran === 'yazi2' || ekran === 'son') && <h2 className="k-ikinci">{G.kapanis[1]}</h2>}
          {ekran === 'son' && <button onClick={goreviKapat}><kbd>Enter</kbd>kampüste gez</button>}
        </div>
      )}
      {flas && <div key={flas.n} className={`k-flas${flas.ani ? ' k-ani' : ''}`} style={{ background: flas.renk }} />}
    </div>
  );
}
