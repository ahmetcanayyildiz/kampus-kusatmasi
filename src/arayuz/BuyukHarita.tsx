import { kapilar } from '../ic/yerlesim';
// M: kampüs haritası, kuzey yukarıda. Beyaz ok bakış yönünü gösterir.
import { useEffect, useRef } from 'react';
import { oyun } from '../durum';
import { nizamiye, SINIR } from '../veri';
import { haritaTuvali, haritaEtiketleri, type HaritaEtiketi } from './haritaCiz';

const GORUNEN = 430; // merkezden ± metre
const oncelik = (e: HaritaEtiketi) => e.buyuk ? 0 : e.kisa === 'KAPI' ? 1 : e.uzun.includes('Yurt') || e.kisa === 'ŞENOL YURDU' ? 2 : 3;
const yerler = [...haritaEtiketleri].sort((a, b) => oncelik(a) - oncelik(b));

export function BuyukHarita() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const harita = haritaTuvali();
    const altlik = document.createElement('canvas');
    const z = altlik.getContext('2d')!;
    let B = 0, olcek = 1, dpr = 1;
    const px = (v: number) => (v + GORUNEN) * B / (GORUNEN * 2);
    // Harita açıkken konum değişmez. Etiketleri sadece açılışta ve boyut değişince yerleştir.
    const hazirla = () => {
      B = Math.max(100, Math.min(window.innerHeight - 150, window.innerWidth - 28, 980));
      olcek = Math.max(0.63, Math.min(1, B / 700));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = c.height = altlik.width = altlik.height = Math.round(B * dpr);
      c.style.width = c.style.height = B + 'px';
      z.setTransform(dpr, 0, 0, dpr, 0, 0);
      const k = harita.width / (SINIR * 2);
      z.drawImage(harita, (SINIR - GORUNEN) * k, (SINIR - GORUNEN) * k, GORUNEN * 2 * k, GORUNEN * 2 * k, 0, 0, B, B);
      z.textAlign = 'center'; z.textBaseline = 'middle'; z.lineJoin = 'round';
      const gx = px(nizamiye.x), gy = px(nizamiye.z);
      const dolu = [{ x: px(oyun.oyuncu.x), y: px(oyun.oyuncu.z), w: 17 * olcek, h: 17 * olcek }];
      if (oyun.hedef) dolu.push({ x: px(oyun.hedef.x), y: px(oyun.hedef.z), w: 12 * olcek, h: 12 * olcek });
      const kapida = dolu.some(r => Math.hypot(gx - r.x, gy - r.y) < r.w + 7);
      dolu.push({ x: gx, y: gy, w: 6, h: 6 });
      for (const q of [...kapilar,{x:50,z:22}]) {
        const x=px(q.x),y=px(q.z);
        z.fillStyle='#83ffcf';z.strokeStyle='#113531';z.lineWidth=1.5;
        z.beginPath();z.arc(x,y,3.3*olcek,0,Math.PI*2);z.fill();z.stroke();
        dolu.push({x,y,w:4,h:4});
      }
      const yazilar = [];
      for (const e of yerler) {
        const kapi = e.kisa === 'KAPI';
        const uzun = e.uzun.replace('Şenol Öğrenci Yurdu', 'Şenol Yurdu');
        const ad = kapi ? 'Giriş' : e.buyuk ? e.kisa : B < 400 ? uzun.replace(' Yurtlar', ' Yurt') : uzun;
        const boy = e.buyuk ? Math.round(19 * olcek) : Math.max(11, Math.round(14 * olcek));
        const font = `${e.buyuk ? 800 : 700} ${boy}px "Inter", sans-serif`;
        z.font = font;
        const w = z.measureText(ad).width / 2 + 3 + (kapi && kapida ? 8 : 0), h = boy / 2 + 2;
        const a = kapi ? gx : px(e.x), b = kapi ? gy : px(e.z);
        const uzaklik = kapi ? 21 * olcek : 3;
        const dx = w + uzaklik, dy = h + uzaklik;
        // Önce yapının üstünü dene. Dar alanda yakındaki boşluğa taşı.
        const adaylar = kapi ? [[-dx, 0], [-dx, dy], [-dx, -dy], [0, dy], [0, -dy], [-dx - 18, 0], [0, dy + 16]]
          : [[0, 0], [0, -dy], [0, dy], [-dx, 0], [dx, 0], [0, -2 * dy], [0, 2 * dy], [dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy]];
        for (const [i, j] of adaylar) {
          const x = a + i, y = b + j;
          if (x - w < 3 || x + w > B - 3 || y - h < 3 || y + h > B - 3) continue;
          if (dolu.some((r) => Math.abs(x - r.x) < w + r.w && Math.abs(y - r.y) < h + r.h)) continue;
          dolu.push({ x, y, w, h });
          yazilar.push({ x, y, w, h, font, ad, kapi });
          if (i || j) {
            z.beginPath(); z.moveTo(a, b); z.lineTo(x, y);
            z.strokeStyle = '#1d1a16'; z.lineWidth = 2.5; z.stroke();
            z.strokeStyle = '#f7f0e1'; z.lineWidth = 1; z.stroke();
          }
          break;
        }
      }
      // Ok veya hedef kapının üstündeyse simgeyi giriş yazısının yanına taşı.
      // Kılavuz çizgisi her zaman gerçek nizamiye koordinatından çıkar.
      const giris = yazilar.find(e => e.kapi);
      const ax = kapida && giris ? giris.x - 14 : gx, ay = kapida && giris ? giris.y : gy;
      z.fillStyle = '#1d1a16'; z.fillRect(ax - 6, ay - 5, 12, 10);
      z.strokeStyle = '#ffcc33'; z.lineWidth = 2;
      z.beginPath(); z.moveTo(ax - 4, ay + 4); z.lineTo(ax - 4, ay - 3);
      z.lineTo(ax + 4, ay - 3); z.lineTo(ax + 4, ay + 4); z.stroke();
      for (const { x: orta, y, w, h, font, ad, kapi } of yazilar) {
        const x = orta + (kapi && kapida ? 8 : 0);
        const yariEn = w - (kapi && kapida ? 8 : 0);
        z.fillStyle = kapi ? '#ffc253' : '#102e38';
        z.fillRect(x - yariEn, y - h, yariEn * 2, h * 2);
        z.font = font;
        z.fillStyle = kapi ? '#102e38' : '#fff5df';
        z.fillText(ad, x, y);
      }
    };
    let id = 0;
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.drawImage(altlik, 0, 0, B, B);
      if (oyun.hedef) {
        const nabiz = 1 + Math.sin(performance.now() / 200) * 0.2;
        g.fillStyle = '#ffcc33'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2;
        g.beginPath(); g.arc(px(oyun.hedef.x), px(oyun.hedef.z), 8 * olcek * nabiz, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.save(); g.translate(px(oyun.oyuncu.x), px(oyun.oyuncu.z)); g.rotate(Math.PI - oyun.kamera.yaw);
      g.scale(olcek, olcek); g.fillStyle = '#fff'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fill(); g.stroke();
      g.restore();
    };
    hazirla();
    ciz();
    window.addEventListener('resize', hazirla);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', hazirla); };
  }, []);
  return (
    <div className="buyuk-harita">
      <div className="bh-baslik">KAMPÜS HARİTASI <span>M · kapat</span></div>
      <canvas ref={ref} aria-label="Şile Kampüsü haritası" />
      <div className="bh-lejant"><i className="l-oyuncu" /> bakış yönün　·　<span style={{color:"#83ffcf"}}>●</span> giriş (T)　{oyun.hedef && <><i className="l-hedef" /> hedef </>}· © OpenStreetMap katkıda bulunanlar</div>
    </div>
  );
}
