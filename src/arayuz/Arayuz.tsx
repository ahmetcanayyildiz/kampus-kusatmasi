import { KatBilgi } from '../ic/KatBilgi';
import { useIc, binadanCik } from '../ic/gecis';
// Ekran üstü arayüz: başlık ekranı, radar, görev kutusu, afişler, yardım, büyük harita, foto modu
import { useEffect, useState } from 'react';
import { GRAFIK, grafikKaydet, oyun, useArayuz } from '../durum';
import { grafikElleSecildi } from '../oyun/otomatikGrafik';
import { girdiTemizle, fareyiBirak } from '../oyun/girdi';
import { binalar, kenaraUzaklik, nizamiye, yerBul } from '../veri';
import { yuk } from '../arazi';
import { HAYATTA_KAL } from '../catisma/hayattaKal';
import { sesAcKapat, sesBaslat, sesGece } from '../oyun/ses';

// kendi-fotograflar/ klasöründe ne varsa (klasör yoksa boş): yakındaki binanın polaroid kartı olur
const fotoHam = import.meta.glob('/kendi-fotograflar/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const fotolar: Record<string, string> = {};
for (const [yol, url] of Object.entries(fotoHam)) fotolar[yol.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase()] = url;
import { Radar } from './Radar';
import { buyukHarf, gorevAl } from '../oyun/Gorevler';
import { Duraklat } from './Duraklat';
import { BuyukHarita } from './BuyukHarita';
import { Konusma, QrIstem } from './QrGecis';
import { INIS_SURESI, inisiAtla } from '../oyun/acilDurum';
import { muzigiHazirla } from '../oyun/inisMuzigi';
import { gorevMuzigi } from '../oyun/gorevMuzigi';
import { CatismaHUD } from './CatismaHUD';
import { KurtarmaArayuzu } from './KurtarmaArayuzu';
import { dogrudanKomutana, finalde, gorevde, kaynaklar, kurtarma, useKurtarma } from '../oyun/kurtarma';
import { okuluKurtar } from '../icerik/okuluKurtar';

const sureYaz = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function oyunaBasla(gezi = false, hayattaKal = false, komutan = false) {
  const a = useArayuz.getState();
  if (a.faz !== 'baslik' || a.nasil || a.katkilar) return;
  girdiTemizle();
  sesBaslat();
  if (hayattaKal) {
    // Hayatta Kal: nizamiye atlanır, kamera doğrudan spor sahasına iner (src/catisma/hayattaKal.ts)
    const [x, z] = yerBul(HAYATTA_KAL.yer);
    Object.assign(oyun.oyuncu, { x, z, y: 0, zy: yuk(x, z), vy: 0, hiz: 0, yerde: true });
    oyun.kamera.zemin = oyun.oyuncu.zy;
    a.ayarla({ faz: 'gecis', gezi: true, hayattaKal: true, qrOnayli: true, nizamiyedenGecti: true, yardim: false });
    return;
  }
  if (komutan) {
    // nizamiye, iniş ve üç kaynak atlanır
    dogrudanKomutana();
    a.ayarla({ faz: 'gecis', gezi: false, qrOnayli: true, nizamiyedenGecti: true, yardim: false });
    return;
  }
  if (!gezi) { muzigiHazirla(); gorevMuzigi('hikaye'); }
  a.ayarla({ faz: 'gecis', gezi, yardim: false });
}

function Tuslar() {
  useEffect(() => {
    const bas = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const A = useArayuz.getState();
      if (A.faz === 'baslik') {
        if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'F5', 'F11', 'F12'].includes(e.key)) return;
        if (A.nasil || A.katkilar) { A.ayarla({ nasil: false, katkilar: false }); return; }
        if (e.target instanceof HTMLButtonElement && ['Enter', ' '].includes(e.key)) return;
        oyunaBasla();
        return;
      }
      if (A.faz === 'inis') {
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); inisiAtla(); }
        else if (e.code === 'KeyK') sesAcKapat();
        return;
      }
      if (A.faz !== 'oyun' || A.telefon) return;
      if (finalde() && e.code !== 'KeyK') return; // kapanış sahnesi
      switch (e.code) {
        case 'Backspace':
          if (A.buyukHarita && useIc.getState().plan) {
            e.preventDefault();
            A.ayarla({buyukHarita:false});
            binadanCik();
          }
          break;
        case 'KeyM':
          if (kurtarma.icerde) break; // mekiğin içi haritada yok
          girdiTemizle();
          A.ayarla({ buyukHarita: !A.buyukHarita, foto: false });
          if (!A.buyukHarita) fareyiBirak();
          break;
        case 'KeyN':
          if (A.nizamiyedenGecti && !gorevde()) { A.ayarla({ gece: !A.gece }); sesGece(!A.gece); }
          break;
        case 'KeyK': { const acik = sesAcKapat(); A.afisGoster({ tur: 'bilgi', ust: 'SES', baslik: acik ? 'AÇIK' : 'KAPALI' }, 1200); break; }
        case 'KeyP': A.ayarla({ foto: !A.foto, buyukHarita: false, yardim: false }); break;
        case 'KeyH': A.ayarla({ yardim: !A.yardim }); break;
        case 'KeyG': { grafikElleSecildi(); const g = GRAFIK[A.grafik].sonraki; A.ayarla({ grafik: g }); grafikKaydet(g); A.afisGoster({ tur: 'bilgi', ust: 'GRAFİK', baslik: GRAFIK[g].ad, alt: GRAFIK[g].aciklama }, 1800); break; }
        case 'Escape': A.ayarla({ buyukHarita: false, foto: false, yardim: false }); break;
      }
    };
    window.addEventListener('keydown', bas);
    return () => window.removeEventListener('keydown', bas);
  }, []);
  return null;
}

/** Katkılar: harita ve yükseklik verisinin istediği kaynak gösterimi, modeller, yazı tipi, kod */
function Katkilar() {
  const ayarla = useArayuz((s) => s.ayarla);
  return (
    <div className="nasil" onClick={() => ayarla({ katkilar: false })}>
      <div className="nasil-kart katki-kart">
        <h2>Katkılar</h2>
        <dl>
          <dt>Harita</dt>
          <dd>Binalar, yollar, kapılar ve alanlar: © OpenStreetMap katkıda bulunanlar. Veri ODbL 1.0 lisanslıdır: openstreetmap.org/copyright</dd>
          <dt>Yükseklik</dt>
          <dd>Mapzen Terrain Tiles (AWS Open Data). Kaynaklar: SRTM, GMTED2010 ve 3DEP, U.S. Geological Survey; ETOPO1, U.S. National Oceanic and Atmospheric Administration; EU-DEM, Copernicus verisiyle üretildi, Avrupa Birliği desteğiyle. Hizmetin istediği tam kaynak listesi CREDITS.md dosyasındadır.</dd>
          <dt>Modeller</dt>
          <dd>Binalar, bitkiler, spor sahaları ve diğer modeller Three.js ile üretildi. Dış mekân için Mayıs 2016 tarihli Google Street View görüntülerinden yararlanıldı.</dd>
          <dt>Yazı tipi</dt>
          <dd>Archivo Black, Inter ve Dancing Script (SIL Open Font License 1.1)</dd>
          <dt>Kod</dt>
          <dd>three.js, React, react-three-fiber, drei, zustand, Vite (MIT). Oyunun kodu MIT lisanslıdır; ayrıntılar LICENSE ve CREDITS.md dosyalarında.</dd>
        </dl>
        <div className="katki-imza">
          <p className="katki-imza-ad">Ahmet Can Ayyıldız</p>
          <svg className="katki-imza-cizgi" viewBox="0 0 300 24" aria-hidden="true"><path d="M4 16 C 60 4, 120 22, 180 12 S 270 6, 296 10" /></svg>
          <p className="katki-imza-alt">Tasarım ve geliştirme</p>
        </div>
        <span>Kapatmak için bir tuşa basın</span>
      </div>
    </div>
  );
}

function Baslik() {
  const nasil = useArayuz((s) => s.nasil);
  const katkilar = useArayuz((s) => s.katkilar);
  const ayarla = useArayuz((s) => s.ayarla);
  return (
    <div className="baslik">
      <img className="baslik-manzara" src={import.meta.env.BASE_URL + "ogrenci/sile-acilis.png"} alt="" />
      <div className="baslik-blok">
        <h1><span>KAMPÜS</span> KUŞATMASI</h1>
        <p className="baslik-alt">Işık Üniversitesi · Şile Kampüsü</p>
      </div>
      <div className="baslik-secim">
          <button className="baslik-bas" onClick={() => oyunaBasla()}>Oyuna başla</button>
          <button className="baslik-bas gezi-bas" onClick={() => oyunaBasla(true)}>Kampüsü gez</button>
          <button className="baslik-bas hk-bas" onClick={() => oyunaBasla(false, true)}>Hayatta kal</button>
          <button className="baslik-bas hk-bas" onClick={() => oyunaBasla(false, false, true)}>Komutanla savaş</button>
      </div>
      <div className="baslik-bilgi">
      <button className="nasil-dugme katki-dugme" onClick={(e) => { e.stopPropagation(); (e.currentTarget as HTMLButtonElement).blur(); ayarla({ katkilar: true }); }}>Katkılar</button>
      <button className="nasil-dugme" onClick={(e) => { e.stopPropagation(); (e.currentTarget as HTMLButtonElement).blur(); ayarla({ nasil: true }); }}>Nasıl yapıldı?</button>
      </div>
      {nasil && (
        <div className="nasil" onClick={() => ayarla({ nasil: false })}>
          <div className="nasil-kart">
            <h2>Nasıl yapıldı?</h2>
            <ol>
              <li>Kampüste göz hizasında gezinmek için Three.js kullandık.</li>
              <li>Binaların, yolların ve kapıların konumlarını OpenStreetMap verisinden aldık.</li>
              <li>Merdivenleri ve yolları Mapzen Terrain Tiles yükseklik verisinden üretilen araziye yerleştirdik.</li>
              <li>DK’nın katlarını Google Street View panoramalarından yararlanarak modelledik. Görünmeyen mekânları ve oda düzenlerini oyun için tasarladık.</li>
              <li>Uzay mekiğinin hareketini, motor ışıklarını ve iniş seslerini kodla oluşturduk.</li>
            </ol>
            {fotolar.genel && <img className="nasil-foto" src={fotolar.genel} alt="Kampüs" />}
            <span>Kapatmak için bir tuşa basın</span>
          </div>
        </div>
      )}
      {katkilar && <Katkilar />}
    </div>
  );
}

function Afis() {
  const afis = useArayuz((s) => s.afis);
  if (!afis) return null;
  return (
    <div key={afis.n} className={`afis afis-${afis.tur}`}>
      <div className="afis-ust">{afis.ust}</div>
      <div className="afis-baslik">{afis.baslik}</div>
      {afis.alt && <div className="afis-alt">{afis.alt}</div>}
    </div>
  );
}

function GorevKutusu() {
  const no = useArayuz((s) => s.gorevNo);
  const durum = useArayuz((s) => s.gorevDurum);
  const asama = useArayuz((s) => s.gorevAsama);
  const kalan = useArayuz((s) => s.kalan);
  const qrOnayli = useArayuz((s) => s.qrOnayli);
  const gecti = useArayuz((s) => s.nizamiyedenGecti);
  const okutmaIstemi = useArayuz((s) => s.qrYakin && !s.qrOnayli);
  const bolum = useKurtarma((s) => s.bolum), kaynakNo = useKurtarma((s) => s.kaynak), yazi = useKurtarma((s) => s.yazi);
  if (okutmaIstemi && !gecti) return null;
  if (!gecti) {
    const metin = qrOnayli ? 'Bariyerden geç ve kampüse gir.' : 'Güvenlik görevlisine yaklaş ve telefonundaki kampüs kartını okut.';
    return <div className="gorev"><div className="gorev-ust">KAMPÜS GİRİŞİ</div><div className="gorev-metin">{metin}</div></div>;
  }
  // görevlerin yazıları src/icerik/gorevler.ts dosyasından gelir
  if (bolum === 'kaynak' || bolum === 'mekik' || bolum === 'komutan') {
    const sira = bolum === 'kaynak' ? ` · ${kaynakNo + 1}/${kaynaklar.length}` : '';
    return <div className="gorev"><div className="gorev-ust">{okuluKurtar.ad.toLocaleUpperCase('tr')}{sira}</div><div className="gorev-metin">{yazi}</div></div>;
  }
  const h = gorevAl(no);
  if (!h && no === 1) return null;
  let ust = '', metin = '';
  if (h) {
    ust = `GÖREV ${no} · ${buyukHarf(h.g.ad)}`;
    metin = durum === 'bekliyor' ? h.g.baslangicYazisi ?? 'Sarı halkaya yürü'
      : durum === 'basarisiz' ? 'Süre doldu. R: yeniden dene'
      : durum === 'tamam' ? 'Tamamlandı'
      : asama === 0 && h.g.ugrak ? h.g.ugrak.yazi
      : h.g.hedefYazisi ?? 'Işık huzmesine git';
  } else {
    ust = 'SERBEST DOLAŞIM';
    metin = 'Görevler bitti. Kampüsü gezebilirsin.';
  }
  return (
    <div className="gorev">
      <div className="gorev-ust">{ust}</div>
      <div className="gorev-metin">{metin}</div>
      {!!h?.g.sure && durum === 'suruyor' && <div className={`sayac ${kalan < 10 ? 'sayac-az' : ''}`}>{sureYaz(kalan)}</div>}
    </div>
  );
}

function Fps() {
  const [f, setF] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setF(Math.round(oyun.fps)), 500);
    return () => clearInterval(id);
  }, []);
  return <>{f}</>;
}

/** Oyuncunun yeri, x ve z (metre). src/icerik/ dosyalarına yer yazarken bu sayılar kullanılır. */
function Konum() {
  const oku = () => { const o = oyun.oyuncu; return `[${o.x.toFixed(1)}, ${o.z.toFixed(1)}]`; };
  const [k, setK] = useState(oku);
  useEffect(() => {
    const id = setInterval(() => setK(oku()), 250);
    return () => clearInterval(id);
  }, []);
  return <div className="yardim-konum">Konumunuz (x, z): <b>{k}</b></div>;
}

function Yardim() {
  const savas=useArayuz(s=>(!s.gezi||s.hayattaKal)&&s.nizamiyedenGecti);
  const grafik = useArayuz((s) => s.grafik);
  const gecti = useArayuz((s) => s.nizamiyedenGecti);
  return (
    <div className="yardim">
      <h3>TUŞLAR</h3>
      <dl>
        <dt>W A S D</dt><dd>yürü</dd>
        <dt>↑ ↓ / ← →</dt><dd>ileri, geri / dön</dd>
        <dt>Fare</dt><dd>ekrana tıkla, etrafa bak</dd>
        <dt>Esc</dt><dd>oyunu duraklat</dd>
        <dt>Shift</dt><dd>koş</dd>
        <dt>Boşluk</dt><dd>zıpla</dd>
        {savas && <><dt>Sol tık / F</dt><dd>saldır, ateş et</dd>
        <dt>Sağ tık / V</dt><dd>kılıçla blok, savuştur · şarjlı atış</dd>
        <dt>1 2 3 4 / Q</dt><dd>silah seç / sonraki silah</dd>
        <dt>C</dt><dd>atıl (kısa kaçış)</dd>
        {gecti && <><dt>E</dt><dd>sendeleyen düşmanı bitir</dd></>}</>}
        {!gecti && <><dt>E</dt><dd>nizamiyede telefonu okut</dd></>}
        <dt>T / ⌫</dt><dd>kapıdan gir / binadan çık</dd>
        <dt>↑ / ↓</dt><dd>asansörde kat değiştir</dd>
        <dt>M</dt><dd>kampüs haritası / kat planı</dd>
        {gecti && <><dt>N</dt><dd>gündüz / gece</dd></>}
        <dt>P</dt><dd>fotoğraf modu</dd>
        <dt>G</dt><dd>grafik kalitesi</dd>
        <dt>K</dt><dd>sesi aç, kapat</dd>
        <dt>R</dt><dd>nizamiyeye (görevde son kontrol noktasına) dön</dd>
        <dt>H</dt><dd>bu kartı aç, kapat</dd>
      </dl>
      <Konum />
      <div className="yardim-fps"><Fps /> kare/sn · grafik: {GRAFIK[grafik].ad.toLocaleLowerCase('tr')}</div>
    </div>
  );
}

/** Yakındaki binanın adı; fotoğrafı varsa "polaroid" kart olarak */
function YerKarti() {
  const [yer, setYer] = useState<null | { ad: string; foto?: string }>(null);
  useEffect(() => {
    const yerler = binalar.filter((b) => b.ad && b.tur !== 'nizamiye');
    const id = setInterval(() => {
      const o = oyun.oyuncu;
      let bulunan: null | { ad: string; foto?: string } = null, en = Infinity;
      if (Math.hypot(o.x - nizamiye.x, o.z - nizamiye.z) < 34) { bulunan = { ad: 'Nizamiye', foto: fotolar.nizamiye }; en = 0; }
      for (const b of yerler) {
        if (Math.hypot(o.x - b.merkez[0], o.z - b.merkez[1]) > 120) continue;
        const buyuk = b.tur === 'akademik' || b.tur === 'dk';
        const u = kenaraUzaklik(o.x, o.z, b.poly);
        if (u < (buyuk ? 24 : 11) && u < en) { en = u; bulunan = { ad: b.ad, foto: fotolar[b.etiket.toLowerCase()] }; }
      }
      setYer((eski) => (eski?.ad === bulunan?.ad ? eski : bulunan));
    }, 350);
    return () => clearInterval(id);
  }, []);
  if (!yer) return null;
  return yer.foto ? (
    <div key={yer.ad} className="polaroid">
      <img src={yer.foto} alt={yer.ad} />
      <div className="polaroid-ad">{yer.ad}</div>
    </div>
  ) : (
    <div key={yer.ad} className="yer-adi">{yer.ad}</div>
  );
}

export function Arayuz() {
  const ic=useIc(s=>!!s.plan);
  // hocanın mesajı telefonun altında da yazar (final sahnesinde diğer arayüz gizliyken bile)
  const telefonMesaji = useArayuz((s) => s.telefon && s.konusma?.ad === okuluKurtar.hoca.toLocaleUpperCase('tr'));
  const faz = useArayuz((s) => s.faz);
  const foto = useArayuz((s) => s.foto);
  const yardim = useArayuz((s) => s.yardim);
  const buyukHarita = useArayuz((s) => s.buyukHarita);
  const gezi = useArayuz((s) => s.gezi);
  const gecti = useArayuz((s) => s.nizamiyedenGecti);
  const hayattaKal = useArayuz((s) => s.hayattaKal);
  const final = useKurtarma((s) => s.bolum === 'final'), mekikte = useKurtarma((s) => s.icerde);
  const fpsGoster = typeof location !== 'undefined' && location.search.includes('fps');
  const durdu = useArayuz((s) => s.durdu);
  return (
    <div className={`arayuz${durdu ? ' durdu' : ''}`}>
      <Tuslar />
      <Duraklat tuslar={<Yardim />} />
      {faz === 'baslik' && <Baslik />}
      {faz === 'inis' && !foto && <div className="inis-perdesi" style={{ animationDuration: `${INIS_SURESI}s` }} role="status" aria-label="Uzay mekiği kampüse saldırıp iniyor" />}
      {faz === 'inis' && <button className="inis-atla" onClick={inisiAtla}><kbd>Boşluk</kbd>geç</button>}
      {faz === 'oyun' && !foto && !final && (
        <>
          <KatBilgi />
          {!ic && !buyukHarita && gecti && (!gezi||hayattaKal) && !telefonMesaji && <CatismaHUD />}
          {!ic && !buyukHarita && !mekikte && <Radar />}
          {!ic && !hayattaKal && <GorevKutusu />}
          {!buyukHarita && <QrIstem />}
          {!buyukHarita && !ic && !telefonMesaji && <Konusma />}
          {!buyukHarita && yardim && <Yardim />}
          {!buyukHarita && !yardim && !telefonMesaji && <div className="yardim-ipucu"><kbd>H</kbd> tuşlar</div>}
          {!buyukHarita && !ic && !yardim && !mekikte && <YerKarti />}
          {!ic && buyukHarita && <BuyukHarita />}
          {fpsGoster && <div className="fps-kose"><Fps /> kare/sn</div>}
        </>
      )}
      {faz === 'oyun' && foto && <div className="foto-ipucu"><kbd>P</kbd> fotoğraf modundan çık · <kbd>Enter</kbd> kaydet</div>}
      {faz === 'oyun' && !foto && !buyukHarita && <Afis />}
      {faz === 'oyun' && !foto && !ic && <KurtarmaArayuzu />}
      {telefonMesaji && <Konusma />}
      <div className="atif">© OpenStreetMap katkıda bulunanlar · Yükseklik: Mapzen Terrain Tiles</div>
    </div>
  );
}
