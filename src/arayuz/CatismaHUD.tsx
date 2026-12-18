// Çatışma arayüzü: nişangâh, can ve enerji, silahlar, şarj/ısı, stil derecesi, seri, arena durumu,
// yenme bildirimleri, hasar kızarıklığı ve bayılma perdesi.
// Sık değişen değerler React'e uğramadan kendi döngüsünde doğrudan yazılır (kare hızı).
import { useEffect, useRef, useState } from 'react';
import { catismaBag, catismaHud, catismaOlaylari } from '../catisma/baglanti';
import { gorevde, useKurtarma } from '../oyun/kurtarma';

const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
type Sonuc = NonNullable<typeof catismaHud.sonuc>;

interface Bildirim { n: number; metin: string; puan?: number; tur: 'yenme' | 'bonus' | 'arena' }
let sayac = 0;

export function CatismaHUD() {
  const kok = useRef<HTMLDivElement>(null);
  useKurtarma((s) => s.bolum); // bayılma yazısı göreve göre değişir
  const [bildirimler, setBildirimler] = useState<Bildirim[]>([]);
  const [sonuc, setSonuc] = useState<Sonuc | null>(catismaHud.sonuc);
  useEffect(() => {
    const ekle = (b: Omit<Bildirim, 'n'>, sure = 1800) => {
      const n = ++sayac;
      setBildirimler((l) => [...l.slice(-4), { ...b, n }]);
      setTimeout(() => setBildirimler((l) => l.filter((x) => x.n !== n)), sure);
    };
    const kapat = [
      catismaOlaylari.on('stil:yenme', (e: { puan: number; ad: string; bonuslar: string[]; tur: string }) =>
        ekle({ tur: 'yenme', metin: [e.ad, e.tur.toLocaleUpperCase('tr'), ...e.bonuslar].filter(Boolean).join(' · '), puan: e.puan })),
      catismaOlaylari.on('stil:bonus', (e: { ad: string; puan: number }) => ekle({ tur: 'bonus', metin: e.ad, puan: e.puan })),
      catismaOlaylari.on('arena:basladi', (e: { ad: string }) => ekle({ tur: 'arena', metin: `${e.ad.toLocaleUpperCase('tr')} · ARENA KAPANDI` }, 2600)),
      catismaOlaylari.on('arena:dalga', (e: { dalga: number; toplam: number; ad: string }) => {
        if (e.dalga > 1 || e.ad === 'Hayatta Kal') ekle({ tur: 'arena', metin: e.ad === 'Hayatta Kal' ? `DALGA ${e.dalga}` : `DALGA ${e.dalga}/${e.toplam}` }, 1600);
      }),
      catismaOlaylari.on('hayattakal:dalga-bitti', (e: { dalga: number }) => ekle({ tur: 'arena', metin: `DALGA ${e.dalga} ATLATILDI · +250` }, 2400)),
      catismaOlaylari.on('hayattakal:bitti', (e: Sonuc) => setSonuc({ ...e })),
      catismaOlaylari.on('arena:bitti', (e: { ad: string }) => ekle({ tur: 'arena', metin: `${e.ad.toLocaleUpperCase('tr')} TEMİZLENDİ` }, 2800)),
      catismaOlaylari.on('silah:enerji-yok', () => ekle({ tur: 'bonus', metin: 'ENERJİ YOK' }, 900)),
      catismaOlaylari.on('silah:asiri-isindi', () => ekle({ tur: 'bonus', metin: 'AŞIRI ISINDI' }, 1200)),
    ];
    return () => kapat.forEach((f) => f());
  }, []);

  useEffect(() => {
    let id = 0;
    const el = kok.current!;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
    const can = q('.ca-can i'), canYazi = q('.ca-can b'), enerji = q('.ca-enerji i'), enerjiYazi = q('.ca-enerji b');
    const vurusX = q('.ca-vurus'),
      nisan = q('.ca-nisan'), hasar = q('.ca-hasar'), bayil = q('.ca-bayil');
    const gosterge = q('.ca-gosterge'), gostergeI = q('.ca-gosterge i'), gostergeB = q('.ca-gosterge b');
    const derece = q('.ca-derece b'), dereceAd = q('.ca-derece span'), stil = q('.ca-derece i'), puan = q('.ca-puan');
    const seri = q('.ca-seri'), seriI = q('.ca-seri i'), seriB = q('.ca-seri b');
    const bitir = q('.ca-bitir'), arena = q('.ca-arena'), hk = q('.ca-hk'), slotlar = el.querySelectorAll<HTMLElement>('.ca-slot');
    const atilma = el.querySelectorAll<HTMLElement>('.ca-atilma i');
    let son = '';
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      const h = catismaHud;
      el.style.display = h.hazir ? '' : 'none';
      if (!h.hazir) return;
      can.style.transform = `scaleX(${h.can / h.maksCan})`;
      canYazi.textContent = String(Math.ceil(h.can));
      el.classList.toggle('ca-az', h.can / h.maksCan < 0.3);
      enerji.style.transform = `scaleX(${h.enerji / h.maksEnerji})`;
      enerjiYazi.textContent = String(Math.floor(h.enerji));
      // X isabet işareti: vuruşta büyük çıkıp hızla küçülür; öldürmede kırmızı ve daha büyük
      const vx = Math.max(h.vurusIsareti, h.oldurmeIsareti);
      vurusX.style.opacity = vx > 0 ? String(Math.min(1, vx * 1.6)) : '0';
      vurusX.style.transform = `translate(-50%, -50%) rotate(45deg) scale(${(h.oldurmeIsareti > 0 ? 1.45 : 1) * (0.85 + vx * 0.5)})`;
      vurusX.classList.toggle('ca-vurus-oldurme', h.oldurmeIsareti > 0);
      nisan.classList.toggle('ca-isabet', h.isabet > 0);
      nisan.classList.toggle('ca-oldurdu', h.olumIsabet > 0);
      nisan.classList.toggle('ca-blok', h.blok);
      hasar.style.opacity = String(Math.min(1, h.hasar));
      bayil.style.opacity = String(h.bayildi);
      bayil.style.display = h.bayildi > 0 ? '' : 'none';
      gosterge.style.visibility = h.gostergeAd && h.gosterge > 0.01 ? 'visible' : 'hidden';
      gostergeI.style.transform = `scaleX(${h.gosterge})`;
      gostergeB.textContent = h.asiri ? 'AŞIRI ISINDI' : h.gostergeAd;
      gosterge.classList.toggle('ca-dolu', h.gostergeAd === 'ŞARJ' && h.gosterge >= 1);
      gosterge.classList.toggle('ca-asiri', h.asiri);
      const d = `${h.derece}${h.dereceAd}`;
      if (d !== son) { son = d; derece.textContent = h.derece; dereceAd.textContent = h.dereceAd; derece.parentElement!.dataset.d = h.derece; }
      stil.style.transform = `scaleX(${h.stil / 100})`;
      puan.textContent = h.puan.toLocaleString('tr-TR');
      seri.style.visibility = h.seri >= 2 ? 'visible' : 'hidden';
      seriB.textContent = `${h.seri} SERİ · ×${h.carpan.toFixed(1)}`;
      seriI.style.transform = `scaleX(${h.seriKalan})`;
      bitir.style.display = h.bitirici ? '' : 'none';
      slotlar.forEach((s, i) => s.classList.toggle('ca-secili', i === h.silah));
      atilma.forEach((a, i) => a.classList.toggle('ca-dolu', i < h.atilmaSarj));
      if (h.hk) {
        arena.style.display = 'none';
        hk.style.display = '';
        hk.textContent = h.hk.nefes > 0 ? `NEFES AL · ${Math.ceil(h.hk.nefes)} · DALGA ${h.hk.dalga + 1} GELİYOR` : `HAYATTA KAL · DALGA ${h.hk.dalga} · KALAN ${h.arena?.kalan ?? 0} · ${sureYaz(h.hk.sure)}`;
      } else {
        hk.style.display = 'none';
        if (h.arena) { arena.style.display = ''; arena.textContent = `${h.arena.ad.toLocaleUpperCase('tr')} · DALGA ${h.arena.toplam ? `${h.arena.dalga}/${h.arena.toplam}` : h.arena.dalga} · KALAN ${h.arena.kalan}`; }
        else arena.style.display = 'none';
      }
    };
    ciz();
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="catisma-hud" ref={kok}>
      <div className="ca-hasar" />
      <div className="ca-nisan"><i /><i /><i /><i /></div>
      <div className="ca-vurus"><i /><i /><i /><i /></div>
      <div className="ca-bitir"><kbd>E</kbd> BİTİR</div>
      <div className="ca-gosterge"><b /><i /></div>
      <div className="ca-arena" />
      <div className="ca-arena ca-hk" style={{ display: 'none' }} />
      <div className="ca-bilgi">
        <div className="ca-can"><span>CAN</span><b /><div><i /></div></div>
        <div className="ca-enerji"><span>ENERJİ</span><b /><div><i /></div></div>
        <div className="ca-atilma"><span><kbd>C</kbd>ATILMA</span><i /><i /></div>
      </div>
      <div className="ca-silahlar">
        {['Kılıç', 'Blaster', 'Pompalı', 'Plazma'].map((ad, i) => (
          <div key={ad} className="ca-slot"><kbd>{i + 1}</kbd>{ad}</div>
        ))}
      </div>
      <div className="ca-stil">
        <div className="ca-derece"><b>D</b><span>Dağınık</span><div><i /></div></div>
        <div className="ca-puan">0</div>
        <div className="ca-seri"><b /><div><i /></div></div>
      </div>
      <div className="ca-bildirimler">
        {bildirimler.map((b) => (
          <div key={b.n} className={`ca-bildirim ca-${b.tur}`}>{b.metin}{b.puan !== undefined && <em>+{b.puan}</em>}</div>
        ))}
      </div>
      {sonuc && (
        <div className="ca-sonuc">
          <div className="ca-sonuc-kart">
            <div className="ca-sonuc-ust">HAYATTA KAL · OYUN BİTTİ</div>
            <h2>{sonuc.puan.toLocaleString('tr-TR')}</h2>
            <div className="ca-sonuc-sayilar">
              <span><b>{sonuc.dalga}</b>dalga</span><span><b>{sonuc.yenilen}</b>yenilen</span><span><b>{sureYaz(sonuc.sure)}</b>süre</span>
            </div>
            {sonuc.sira === 0 && sonuc.puan > 0 && <div className="ca-rekor">YENİ REKOR</div>}
            <ol className="ca-liste">
              {sonuc.liste.map((s, i) => (
                <li key={i} className={i === sonuc.sira ? 'ca-sen' : ''}><b>{s.puan.toLocaleString('tr-TR')}</b><span>dalga {s.dalga} · {s.yenilen} yenilen · {s.tarih}</span></li>
              ))}
            </ol>
            <div className="ca-sonuc-dugmeler">
              <button className="baslik-bas" onClick={() => { setSonuc(null); catismaBag.hayattaKalYeniden?.(); }}>Yeniden dene</button>
              <button className="baslik-bas gezi-bas" onClick={() => location.reload()}>Başlık ekranı</button>
            </div>
          </div>
        </div>
      )}
      <div className="ca-bayil" style={{ display: 'none' }}><b>BAYILDIN</b><span>{gorevde() ? 'Kaldığın yerden devam ediyorsun…' : 'Nizamiyede kendine geliyorsun…'}</span></div>
    </div>
  );
}
