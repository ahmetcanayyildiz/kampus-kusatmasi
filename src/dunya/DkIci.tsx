// DK (Derslik ve Konferans Salonu Binası) derslik katının içi. Giriş güneyden: ön merdivenle çıkılan sahanlıktan batı
// kanadının altındaki girintili sundurmaya, oradan cam cephe ve rüzgârlıktan lobiye. Kuzeydeki "DK" kapısı bir üst kattadır.
// Plan ve görünüş, binanın içinden çekilmiş 360° fotoğrafların konumları ve yönleri ölçülerek kodla kuruldu (fotoğraf kullanılmadı):
// lobiden doğuya uzanan ana koridor (kuzeyinde konferans salonunun uzun panel duvarı, güneyinde cam kutudaki atriuma bakan galeri),
// lobinin karşısında merdiven ve yeşil kat panosu, batısında posterli cam bölme ve cam kapılı batı koridoru.
// Koyu kafes tavan, çizgili gri mermer, delikli beyaz paneller, yeşil "EXIT" levhaları. Derslik D-105 açık ve döşeli.
// Dokular <canvas> ile çizilir; malzemeler ışıksızdır (MeshBasic), gölgeler köşe renklerine işlenmiştir.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useArayuz } from '../durum';
import * as THREE from 'three';
import { binalar, icinde, KAT as KAT_Y, type Bina, type Nokta } from '../veri';
import { icZeminEkle, yuk, dkKuzey } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import { Yapici, ucgenle } from './geometri';

import { dkHol, siniflar, X } from '../ic/yerlesim';

const TAVAN = 2.95;          // döşemeden ızgara tavana (m)
const ICE = 0.3;             // iç duvar, dış cepheden bu kadar içeride
const KALIN = 0.06;          // bölme duvarı yarı kalınlığı
const AKS = 3.6;             // binaYap ile aynı aks
const _c = new THREE.Color();

/** Işıksız malzeme için gölgeyi köşe rengine işler: döşeme tam, tavan koyu, duvarlar yönüne göre. */
class IcYapici extends Yapici {
  ucgen(a: number[], b: number[], c: number[], n: number[], ua: number[], ub: number[], uc: number[], r: THREE.Color) {
    const f = n[1] > 0.5 ? 1 : n[1] < -0.5 ? 0.8 : Math.abs(n[0]) > Math.abs(n[2]) ? 0.86 : 0.95;
    super.ucgen(a, b, c, n, ua, ub, uc, _c.copy(r).multiplyScalar(f));
  }
}

const R = (h: string) => new THREE.Color(h);
const RENK = {
  duvar: R('#ecebe6'), sicak: R('#e6dccb'), metal: R('#8b9196'), koyuMetal: R('#4b5157'), celik: R('#c4c9cd'),
  ahsap: R('#b77c45'), ahsapKoyu: R('#8f5a2e'), tas: R('#d9cfb9'), mermerKoyu: R('#34373b'), basamakAgiz: R('#cfc6b3'),
  yesil: R('#1f7a4a'), beyaz: R('#ffffff'), lamba: R('#f8fbff'), kirmizi: R('#c8312b'), kumas: R('#3c5a7a'),
  sira: R('#cfa56c'), siyah: R('#26292c'), saksi: R('#6d6a66'), yaprak: R('#3f7d3a'), yaprakAcik: R('#6aa84f'), pano: R('#c9a36b'),
};

// ---------------- dokular ----------------
function tuval(w: number, h: number, ciz: (g: CanvasRenderingContext2D) => void, tekrar = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  ciz(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
/** 32 bitlik tohumlu rasgele (her açılışta aynı desen) */
function rasgele(t: number) { return () => { t |= 0; t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

/** Çizgili gri mermer: boyuna uzanan açık-koyu damarlar (2.4 m'lik karo). */
const mermerDokusu = () => tuval(256, 256, (g) => {
  const r = rasgele(7);
  g.fillStyle = '#8f9398'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 1) {
    const k = 120 + Math.floor(r() * 70) + (r() < 0.08 ? 50 : 0);
    g.fillStyle = `rgba(${k},${k + 3},${k + 7},${0.35 + r() * 0.4})`;
    g.fillRect(0, y, 256, 1 + Math.floor(r() * 3));
  }
  for (let j=0;j<16;j++) {
    const k=100+Math.floor(r()*80);
    for(let i=-1;i<4;i++){
      const x=i*64+(j%3)*19;
      g.fillStyle='rgba('+k+','+(k+6)+','+(k+8)+',.45)';
      g.fillRect(x,j*16,64,16);
      g.strokeStyle='rgba(45,50,56,.22)';g.strokeRect(x,j*16,64,16);
    }
  }
  for (let i = 0; i < 15; i++) { g.fillStyle = `rgba(60,62,66,${0.15 + r() * 0.25})`; g.fillRect(0, Math.floor(r() * 256), 256, 1); }
  g.fillStyle = 'rgba(40,42,45,0.5)'; g.fillRect(0, 0, 256, 1); g.fillRect(0, 0, 1, 256); // derz
});
/** Kafes tavan: koyu boşluk üstünde açık gri ızgara (1.2 m'de 8 göz). */
const izgaraDokusu = () => tuval(128, 128, (g) => {
  g.fillStyle = '#2f3236'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#7d8287';
  for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 4, 128); g.fillRect(0, i * 16, 128, 4); }
  g.fillStyle = '#c3c7cb';
  for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 2, 128); g.fillRect(0, i * 16, 128, 2); }
});
/** Delikli beyaz duvar paneli (1.2 m × 1.2 m): ince nokta ızgarası, panel derzi. */
const panelDokusu = () => tuval(128, 128, (g) => {
  g.fillStyle = '#f3f3f0'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#b9bcbd';
  for (let y = 6; y < 128; y += 6) for (let x = 6; x < 124; x += 6) g.fillRect(x, y, 2, 2);
  g.fillStyle = '#9fa3a5'; g.fillRect(126, 0, 2, 128);
});
/** Tuğla vurgu duvarı (1.2 m × 0.6 m). */
const tuglaDokusu = () => tuval(128, 64, (g) => {
  const r = rasgele(3);
  g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, 128, 64);
  for (let s = 0; s < 8; s++) for (let i = -1; i < 4; i++) {
    const x = i * 32 + (s % 2) * 16, k = r();
    g.fillStyle = `rgb(${150 + k * 35},${62 + k * 18},${44 + k * 12})`;
    g.fillRect(x + 1, s * 8 + 1, 30, 6);
  }
});
/** Derslik döşemesi: açık gri karo, koyu derz (karo 0.6 m). */
const karoDokusu = () => tuval(64, 64, (g) => {
  g.fillStyle = '#c9cac6'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#8e908d'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64);
});

// Levha atlası (1024²): bölgeler [x, y, en, boy] piksel
const ATLAS = {
  pano: [0, 0, 256, 640], poster: [[256, 0, 192, 272], [448, 0, 192, 272], [640, 0, 192, 272], [832, 0, 192, 272]],
  exit: [256, 288, 256, 96], salon: [0, 832, 512, 80], yangin: [512, 832, 192, 64], tahta: [512, 288, 512, 256], kat: [256, 400, 128, 64], saat: [384, 400, 96, 96],
  plaka: (i: number) => [(i % 8) * 128, 704 + Math.floor(i / 8) * 64, 128, 48],
} as const;
const PLAKALAR = ['D-101', 'D-103', 'D-105', 'D-107', 'D-109', 'D-111', 'D-113', 'OFİS', 'WC', 'ASANSÖR', 'OFİS Z-02', 'OFİS Z-04', 'OFİS Z-06', 'OFİS Z-08'];
function atlasDokusu() {
  return tuval(1024, 1024, (g) => {
    const yazi = (t: string, x: number, y: number, boy: number, renk: string, hiza: CanvasTextAlign = 'left', kalin = 700) => {
      g.font = `${kalin} ${boy}px "Inter", Arial, sans-serif`; g.fillStyle = renk; g.textAlign = hiza; g.textBaseline = 'middle'; g.fillText(t, x, y);
    };
    // kat yönlendirme panosu: yeşil şeritler, beyaz kat adları
    const [px, py, pw, ph] = ATLAS.pano;
    g.fillStyle = '#e9ecea'; g.fillRect(px, py, pw, ph);
    g.fillStyle = '#1f7a4a'; g.fillRect(px + 8, py + 8, pw - 16, 70);
    yazi('DERSLİK VE KONFERANS', px + pw / 2, py + 30, 22, '#fff', 'center');
    yazi('SALONU BİNASI (D-K)', px + pw / 2, py + 56, 22, '#fff', 'center');
    const katlar: [string, string[]][] = [
      ['5. KAT', ['KÜTÜPHANE', 'KOLEKSİYON']], ['4. KAT', ['KÜTÜPHANE', 'OKUMA SALONU']], ['3. KAT', ['DERSLİKLER', 'OFİSLER']],
      ['2. KAT', ['SERGİ VE ATÖLYELER', 'KUZEY GİRİŞİ']], ['1. KAT', ['KONFERANS SALONU', 'DERSLİK 101-113']], ['ZEMİN KAT', ['GALERİ BALKONU']], ['-1. KAT', ['SANAT GALERİSİ']],
    ];
    katlar.forEach(([kat, satir], i) => {
      const y = py + 92 + i * 77;
      g.fillStyle = '#1f7a4a'; g.fillRect(px + 8, y, pw - 16, 26);
      yazi(kat, px + 16, y + 13, 22, '#fff');
      g.fillStyle = '#d7dcd9'; g.fillRect(px + 8, y + 28, pw - 16, 44);
      satir.forEach((s, j) => yazi(s, px + 16, y + 40 + j * 20, 17, '#24312b', 'left', 600));
    });
    // posterler: duyurular (genel, marka yok)
    const posterler: [string, string, string, string][] = [
      ['#f2c14e', '#1f4e8c', 'BAHAR', 'ŞENLİĞİ'], ['#1f4e8c', '#ffffff', 'KULÜP', 'TANITIM GÜNLERİ'],
      ['#e85d3f', '#ffffff', 'KARİYER', 'GÜNLERİ'], ['#2f8f6b', '#ffffff', 'SEMİNER', 'YAPAY ZEKÂ'],
    ];
    posterler.forEach(([zemin, renk, a, b], i) => {
      const [x, y, w, h] = ATLAS.poster[i];
      g.fillStyle = '#fff'; g.fillRect(x + 4, y + 4, w - 8, h - 8);
      g.fillStyle = zemin; g.fillRect(x + 12, y + 12, w - 24, h - 24);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x + w * 0.7, y + h * 0.35, 50, 0, Math.PI * 2); g.fill();
      yazi(a, x + w / 2, y + h * 0.42, 40, renk, 'center', 800);
      yazi(b, x + w / 2, y + h * 0.58, b.length > 10 ? 22 : 30, renk, 'center', 700);
      g.fillStyle = renk; g.fillRect(x + 30, y + h - 52, w - 60, 3);
      yazi('Sosyal Merkez · 14.00', x + w / 2, y + h - 34, 16, renk, 'center', 600);
    });
    // EXIT
    { const [x, y, w, h] = ATLAS.exit; g.fillStyle = '#18a05a'; g.fillRect(x, y, w, h); g.fillStyle = '#e8fff0'; g.fillRect(x + 6, y + 6, w - 12, h - 12); g.fillStyle = '#18a05a'; g.fillRect(x + 10, y + 10, w - 20, h - 20);
      yazi('← EXIT', x + 22, y + h / 2, 52, '#eafff1', 'left', 800);
      g.fillStyle = '#eafff1'; g.beginPath(); g.arc(x + 205, y + 26, 8, 0, Math.PI * 2); g.fill(); g.fillRect(x + 196, y + 36, 12, 26); g.fillRect(x + 184, y + 60, 40, 8); }
    // beyaz tahta: silinmemiş ders yazısı
    { const [x, y, w, h] = ATLAS.tahta; g.fillStyle = '#f7f8f8'; g.fillRect(x, y, w, h); g.strokeStyle = '#9aa0a3'; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
      yazi('MAT 101 · Türev', x + 30, y + 40, 34, '#1f4e8c', 'left', 700);
      yazi("f(x) = x² + 3x  →  f'(x) = 2x + 3", x + 30, y + 95, 30, '#2a2d30', 'left', 600);
      yazi('lim (h→0) [f(x+h) − f(x)] / h', x + 30, y + 145, 28, '#2a2d30', 'left', 600);
      g.strokeStyle = '#c8312b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 330, y + 200); g.quadraticCurveTo(x + 400, y + 120, x + 480, y + 215); g.stroke();
      yazi('Ödev: 3.2 / 1-12', x + 30, y + 210, 26, '#c8312b', 'left', 700); }
    // asansör kat göstergesi
    { const [x, y, w, h] = ATLAS.kat; g.fillStyle = '#111'; g.fillRect(x, y, w, h); yazi('▲ 0', x + w / 2, y + h / 2, 40, '#ff5a3c', 'center', 800); }
    // duvar saati
    { const [x, y, w] = ATLAS.saat, r = w / 2 - 4, cx = x + w / 2, cy = y + w / 2;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 5; g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 18, cy - 22); g.moveTo(cx, cy); g.lineTo(cx - 6, cy + 32); g.stroke(); }
    { const [x, y, w, h] = ATLAS.salon; g.fillStyle = '#1f7a4a'; g.fillRect(x, y, w, h); yazi('KONFERANS SALONU', x + w / 2, y + h / 2, 52, '#fff', 'center', 800); }
    { const [x, y, w, h] = ATLAS.yangin; g.fillStyle = '#c8312b'; g.fillRect(x, y, w, h); yazi('YANGIN DOLABI', x + w / 2, y + h / 2, 30, '#fff', 'center', 800); }
    // kapı plakaları
    PLAKALAR.forEach((t, i) => { const [x, y, w, h] = ATLAS.plaka(i); g.fillStyle = '#e9ecea'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = '#1f7a4a'; g.fillRect(x + 2, y + 2, 10, h - 4); yazi(t, x + w / 2 + 5, y + h / 2, t.length > 7 ? 22 : 30, '#24312b', 'center', 700); });
  }, false);
}
const atlasUv = (b: readonly number[]) => [b[0] / 1024, 1 - (b[1] + b[3]) / 1024, (b[0] + b[2]) / 1024, 1 - b[1] / 1024] as const;

// ---------------- yardımcı geometri ----------------
/** Çokgeni içe kaydırır (her kenar paralel kaydırılır, komşu doğruların kesişimi alınır). */
function iceKaydir(poly: Nokta[], d: number): Nokta[] {
  const n = poly.length;
  let alan = 0;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; alan += a[0] * b[1] - b[0] * a[1]; }
  const s = alan > 0 ? 1 : -1; // x-z düzleminde saat yönü işareti
  const dogru = (i: number) => {
    const a = poly[i], b = poly[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / L) * s, nz = ((b[0] - a[0]) / L) * s; // içe dönük normal
    return { px: a[0] + nx * d, pz: a[1] + nz * d, ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L };
  };
  const out: Nokta[] = [];
  for (let i = 0; i < n; i++) {
    const p = dogru((i - 1 + n) % n), q = dogru(i);
    const payda = p.ux * q.uz - p.uz * q.ux;
    if (Math.abs(payda) < 1e-4) { out.push([q.px, q.pz]); continue; }
    const t = ((q.px - p.px) * q.uz - (q.pz - p.pz) * q.ux) / payda;
    out.push([p.px + p.ux * t, p.pz + p.uz * t]);
  }
  return out;
}

interface Kur { Z: number; duz: IcYapici; mermer: IcYapici; tavan: IcYapici; panel: IcYapici; tugla: IcYapici; karo: IcYapici; levha: IcYapici; cam: IcYapici; buzlu: IcYapici; isik: IcYapici }

/** Dikey yüzey: (a → b) boyunca, y0..y1; normal n; doku dünya ölçüsünde tekrar eder (tile metre). */
function yuz(Y: IcYapici, a: Nokta, b: Nokta, y0: number, y1: number, n: [number, number], renk: THREE.Color, tile = 1.2, tileY = tile) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s0 = (a[0] + a[1]) / tile;
  Y.dortgen([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [n[0], 0, n[1]], s0, y0 / tileY, s0 + L / tile, y1 / tileY, renk);
}
/** Yatay çokgen (döşeme ya da tavan), doku dünya x-z'sine göre. */
function yatay(Y: IcYapici, poly: Nokta[], y: number, yukari: boolean, renk: THREE.Color, tile: number) {
  const u = ucgenle(poly);
  for (let i = 0; i < u.length; i += 3) {
    const p = [u[i], u[i + 1], u[i + 2]];
    Y.ucgen([p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], [p[2][0], y, p[2][1]], [0, yukari ? 1 : -1, 0], [p[0][0] / tile, p[0][1] / tile], [p[1][0] / tile, p[1][1] / tile], [p[2][0] / tile, p[2][1] / tile], renk);
  }
}
/** Eksene hizalı kutu (x0..x1, z0..z1, y0..y1) */
const kutu = (Y: IcYapici, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, r: THREE.Color, ust?: THREE.Color) =>
  Y.kutu((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1, 0, r, ust);
/** Duvara asılı levha: merkez, bakış normali, en, boy, atlas bölgesi */
function levha(Y: IcYapici, x: number, y: number, z: number, n: [number, number], en: number, boy: number, bolge: readonly number[]) {
  const rx = n[1], rz = -n[0], [u0, v0, u1, v1] = atlasUv(bolge);
  const a = [x - rx * en / 2, y - boy / 2, z - rz * en / 2], b = [x + rx * en / 2, y - boy / 2, z + rz * en / 2];
  Y.dortgen(a, b, [b[0], y + boy / 2, b[2]], [a[0], y + boy / 2, a[2]], [n[0], 0, n[1]], u0, v0, u1, v1, RENK.beyaz);
}

// ---------------- kurulum ----------------
// Plan (oyun koordinatı, x doğu, z güney). Bu kat, kuzeydeki "DK" kapısının bir kat altındadır; girişi güneydedir.
// Yerler binanın içinden çekilmiş 360° fotoğrafların enlem-boylamından ölçüldü: lobi ~(50, 9), koridor doğuya
// x 66 ve 80'den geçer, x 66'da güneyindeki galeri cam kutudaki (fuaye) atriuma bakar; sundurma ~(53, 21).
const PLAN = {
  korZ0: 4.6, korZ1: 7.45,          // ana koridor (doğu-batı)
  lobiX0: 46.4, lobiX1: 53.6,       // lobi, rüzgârlık ve sundurma bu x aralığında
  ruzgarZ: 13.5, vitrinZ: 17.5,     // iç cam bölme (rüzgârlık) ve dış cam cephe
  merZ0: -3.0,                      // merdiven holünün kuzey duvarı (koridorun kuzeyinde, lobinin karşısı)
  galX0: 54.3, galX1: 70.5,         // atriuma bakan galeri
  ders: { x0: 35, x1: 45.7 },       // açık derslik D-105 (batı kanadı, güneye pencereli)
};

function kur(b: Bina) {
  const Z = b.zemin - KAT_Y, T = Z + TAVAN;
  const K: Kur = { Z, duz: new IcYapici(), mermer: new IcYapici(), tavan: new IcYapici(), panel: new IcYapici(), tugla: new IcYapici(), karo: new IcYapici(), levha: new IcYapici(), cam: new IcYapici(), buzlu: new IcYapici(), isik: new IcYapici() };
  const P = PLAN;
  const ic = iceKaydir(b.poly, ICE);
  const engel = (pts: Nokta[]) => carpisma.ekleCizgi(pts, Z + 40);
  /** iç sınırın x'teki kuzey ya da güney duvarı (z0'dan o yöne ilk kesişim) */
  const sinirZ = (x: number, z0: number, yon: -1 | 1) => {
    let en = z0 + yon * 99;
    for (let i = 0; i < ic.length; i++) {
      const a = ic[i], c = ic[(i + 1) % ic.length];
      if ((a[0] - x) * (c[0] - x) > 0 || a[0] === c[0]) continue;
      const z = a[1] + ((x - a[0]) / (c[0] - a[0])) * (c[1] - a[1]);
      if ((z - z0) * yon > 0 && Math.abs(z - z0) < Math.abs(en - z0)) en = z;
    }
    return en;
  };
  for(const s of [-1,1]){
    const m=dkKuzey, x=m.x+s*(m.yari-.06);
    engel([[x,m.z],[x,m.z-m.adet*m.adim]]);
  }
  const kzM = (P.korZ0 + P.korZ1) / 2;
  const KX0 = sinirIcX(ic, kzM, -1), KX1 = sinirIcX(ic, kzM, 1);

  // --- döşeme ve tavan: binanın içi; cam kutunun (atrium) üstü ve merdiven kuyusu hariç ---
  const atrium = { x0: 54.9, x1: 69.9, z0: P.korZ1 + 0.02, z1: 27.0 };
  const disari = (x: number, z: number) => x > atrium.x0 - 0.6 && x < atrium.x1 + 0.6 && z > P.korZ1;
  const tavanBos = (x: number, z: number) => x > 46.4 && x < 50.6 && z > P.merZ0 && z < 4.1;
  const sundurmaMi = (x: number, z: number) => x > P.lobiX0 && x < P.lobiX1 && z > P.vitrinZ;
  // çokgen, sınırları bu boşlukların kenarlarına oturan hücrelere bölünür; her hücre kendi merkezine göre seçilir
  const izgara = (min: number, max: number, kir: number[]) => {
    const d = [min, max, ...kir.filter((v) => v > min && v < max)];
    for (let v = Math.ceil(min / 4.8) * 4.8; v < max; v += 4.8) d.push(v);
    return [...new Set(d)].sort((a, c) => a - c);
  };
  const xs = izgara(Math.min(...ic.map((p) => p[0])), Math.max(...ic.map((p) => p[0])), [46.4, 46.6, 50.6, 53.6, 54.3, 70.5]);
  const zs = izgara(Math.min(...ic.map((p) => p[1])), Math.max(...ic.map((p) => p[1])), [P.merZ0, 4.1, P.korZ0, P.korZ1 + 0.02, P.vitrinZ]);
  const uv = (p: Nokta, t: number) => [p[0] / t, p[1] / t];
  for (let a = 0; a < xs.length - 1; a++) for (let c = 0; c < zs.length - 1; c++) {
    const cx = (xs[a] + xs[a + 1]) / 2, cz = (zs[c] + zs[c + 1]) / 2;
    if (disari(cx, cz)) continue;
    const parca = dikdortgeneKirp(ic, xs[a], xs[a + 1], zs[c], zs[c + 1]);
    if (parca.length < 3) continue;
    const u = ucgenle(parca);
    for (let i = 0; i < u.length; i += 3) {
      const q = [u[i], u[i + 1], u[i + 2]] as Nokta[];
      if (!tavanBos(cx,cz)) K.mermer.ucgen([q[0][0], Z, q[0][1]], [q[1][0], Z, q[1][1]], [q[2][0], Z, q[2][1]], [0, 1, 0], uv(q[0], 2.4), uv(q[1], 2.4), uv(q[2], 2.4), RENK.beyaz);
      if (!tavanBos(cx, cz) && !sundurmaMi(cx, cz)) K.tavan.ucgen([q[0][0], T, q[0][1]], [q[1][0], T, q[1][1]], [q[2][0], T, q[2][1]], [0, -1, 0], uv(q[0], 1.2), uv(q[1], 1.2), uv(q[2], 1.2), RENK.beyaz);
    }
  }

  // --- dış duvarların iç yüzü (pencereler yalnızca görünen hacimlerde; kuzey cephe bu katta toprak altında) ---
  const gorunur = (x: number, z: number) =>
    (x > P.ders.x0 + 0.5 && x < P.ders.x1 - 0.5 && z > P.korZ1 + 3) || ((x < KX0 + 1.2 || x > KX1 - 1.2) && z > P.korZ0 && z < P.korZ1);
  for (let i = 0; i < ic.length; i++) {
    const a = ic[i], c = ic[(i + 1) % ic.length], el = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (el < 0.05) continue;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    // açık kenarlar: galeri (atriuma bakar), sundurma ve lobinin doğu yanı (kendi bölmeleri var)
    if (mz > 7 && mz < 9.5 && mx > 54 && mx < 71) continue;
    if (mz > 22 && mx > 46 && mx < 54) continue;
    if (Math.abs(mx - 53.6) < 0.6 && mz > 8) continue;
    const eux = (c[0] - a[0]) / el, euz = (c[1] - a[1]) / el;
    let nx = -euz, nz = eux;
    if (!icinde(mx + nx * 0.2, mz + nz * 0.2, b.poly)) { nx = -nx; nz = -nz; }
    const Pt = (s: number): Nokta => [a[0] + eux * s, a[1] + euz * s];
    const delik: [number, number][] = [];
    const adet = Math.floor(el / AKS);
    for (let k = 0; k < adet; k++) {
      const s = (el - adet * AKS) / 2 + (k + 0.5) * AKS, [px, pz] = Pt(s);
      if (gorunur(px + nx * 0.6, pz + nz * 0.6)) delik.push([s - 0.85, s + 0.85]);
    }
    const dikey = (s0: number, s1: number, y0: number, y1: number) => { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) yuz(K.duz, Pt(s0), Pt(s1), y0, y1, [nx, nz], RENK.duvar); };
    let s = 0;
    const y0 = Z + 0.9, y1 = Z + 2.5;
    for (const [d0, d1] of delik) {
      dikey(s, d0, Z, T); dikey(d0, d1, Z, y0); dikey(d0, d1, y1, T);
      const k0 = Pt(d0), k1 = Pt(d1), ox = -nx * ICE, oz = -nz * ICE;
      K.duz.dortgen([k0[0], y0, k0[1]], [k0[0] + ox, y0, k0[1] + oz], [k0[0] + ox, y1, k0[1] + oz], [k0[0], y1, k0[1]], [eux, 0, euz], 0, 0, 0, 0, RENK.beyaz);
      K.duz.dortgen([k1[0], y0, k1[1]], [k1[0] + ox, y0, k1[1] + oz], [k1[0] + ox, y1, k1[1] + oz], [k1[0], y1, k1[1]], [-eux, 0, -euz], 0, 0, 0, 0, RENK.beyaz);
      K.duz.dortgen([k0[0], y1, k0[1]], [k1[0], y1, k1[1]], [k1[0] + ox, y1, k1[1] + oz], [k0[0] + ox, y1, k0[1] + oz], [0, -1, 0], 0, 0, 0, 0, RENK.beyaz);
      K.duz.dortgen([k0[0], y0, k0[1]], [k1[0], y0, k1[1]], [k1[0] + ox, y0, k1[1] + oz], [k0[0] + ox, y0, k0[1] + oz], [0, 1, 0], 0, 0, 0, 0, RENK.beyaz);
      const g0 = [k0[0] + ox * 0.5, k0[1] + oz * 0.5], g1 = [k1[0] + ox * 0.5, k1[1] + oz * 0.5];
      K.cam.dortgen([g0[0], y0, g0[1]], [g1[0], y0, g1[1]], [g1[0], y1, g1[1]], [g0[0], y1, g0[1]], [nx, 0, nz], 0, 0, 0, 0, R('#cfe6ee'));
      const om = Pt((d0 + d1) / 2);
      K.duz.kutu(om[0] + ox * 0.5, om[1] + oz * 0.5, 0.03, 0.03, y0, y1, Math.atan2(eux, euz), RENK.beyaz);
      K.duz.kutu(om[0] + nx * 0.06, om[1] + nz * 0.06, 0.6, 0.04, Z + 0.15, Z + 0.75, Math.atan2(-euz, eux), RENK.beyaz); // petek
      s = d1;
    }
    dikey(s, el, Z, T);
    yuz(K.duz, a, c, Z, Z + 0.08, [nx, nz], RENK.koyuMetal);
  }
  // dış duvar çarpışması: sundurmanın açık güney kenarı dışında binanın çokgeni
  for (let i = 0; i < b.poly.length; i++) {
    const a = b.poly[i], c = b.poly[(i + 1) % b.poly.length];
    if ((a[1] + c[1]) / 2 > 22 && (a[0] + c[0]) / 2 > 46 && (a[0] + c[0]) / 2 < 54) continue;
    engel([a, c]);
  }

  // --- bölme duvarı yardımcıları ---
  type Doku = 'panel' | 'tugla' | 'duz';
  const dokuY = (d: Doku) => (d === 'panel' ? K.panel : d === 'tugla' ? K.tugla : K.duz);
  /** z = zEks boyunca (x0..x1) duvar; bosluk: kapı aralıkları [x0, x1, kapı üstü]; yuzler: dokulu yüzler (+1 güneye, -1 kuzeye bakan) */
  const duvarX = (x0: number, x1: number, zEks: number, bosluk: [number, number, number?][], yuzler: { yon: 1 | -1; doku: Doku }[]) => {
    let x = x0;
    const parca = (a: number, c: number, ust = Z) => {
      if (c - a < 0.01) return;
      kutu(K.duz, a, c, zEks - KALIN, zEks + KALIN, ust, T, RENK.duvar);
      for (const { yon, doku } of yuzler) {
        const zf = zEks + yon * (KALIN + 0.004);
        const sira: [Nokta, Nokta] = yon > 0 ? [[c, zf], [a, zf]] : [[a, zf], [c, zf]];
        yuz(dokuY(doku), sira[0], sira[1], Math.max(ust, Z + 0.08), T, [0, yon], RENK.beyaz, 1.2, doku === 'tugla' ? 0.6 : 1.2);
        if (ust === Z) yuz(K.duz, sira[0], sira[1], Z, Z + 0.08, [0, yon], RENK.koyuMetal);
      }
      if (ust === Z) engel([[a, zEks], [c, zEks]]);
    };
    for (const [b0, b1, ust] of bosluk) { parca(x, b0); if (ust) parca(b0, b1, ust); x = b1; }
    parca(x, x1);
  };
  const duvarZ = (z0: number, z1: number, xEks: number, yuzler: { yon: 1 | -1; doku: Doku }[]) => {
    kutu(K.duz, xEks - KALIN, xEks + KALIN, z0, z1, Z, T, RENK.duvar);
    for (const { yon, doku } of yuzler) {
      const xf = xEks + yon * (KALIN + 0.004);
      const sira: [Nokta, Nokta] = yon > 0 ? [[xf, z0], [xf, z1]] : [[xf, z1], [xf, z0]];
      yuz(dokuY(doku), sira[0], sira[1], Z + 0.08, T, [yon, 0], RENK.beyaz, 1.2, doku === 'tugla' ? 0.6 : 1.2);
      yuz(K.duz, sira[0], sira[1], Z, Z + 0.08, [yon, 0], RENK.koyuMetal);
    }
    engel([[xEks, z0], [xEks, z1]]);
  };
  const KAPI_UST = Z + 2.15;

  // --- ana koridor ---
  // kuzey duvarı: derslikler | merdiven holü açıklığı | konferans salonu (uzun boş panel duvar, çift kapı) | derslikler
  for (const yon of [-1,1] as const) {
    for (const [a,c] of [[KX0,P.lobiX0],[yon===1?P.galX1:P.lobiX1,KX1]]) {
      const bosluklar=siniflar.filter(o=>o.yon===yon && o.kapi+X>a && o.kapi+X<c).map(o=>{
        const x=o.kapi+X, w=o.tur==='salon'?1.06:.71;
        return [x-w,x+w,KAPI_UST] as [number,number,number];
      });
      if(yon<0&&a===KX0)bosluklar.push([X+dkHol.bati,X+dkHol.dogu,T-.08]);
      duvarX(a,c,yon===1?P.korZ1:P.korZ0,bosluklar,[{yon:yon===1?-1:1,doku:a===KX0?(yon===1?'tugla':'duz'):'panel'},{yon,doku:'duz'}]);
    }
  }
  duvarX(P.lobiX1, P.galX0, P.korZ1, [], [{ yon: -1, doku: 'duz' }]);

  // --- kapılar (koridor yüzünde) ---
  const kapi = (x: number, zf: number, yon: 1 | -1, plaka: number, acik = false) => {
    kutu(K.duz, x - 0.76, x + 0.76, zf - 0.02, zf + 0.02, KAPI_UST, KAPI_UST + 0.07, RENK.metal);
    for (const s of [-1, 1]) kutu(K.duz, x + s * 0.73 - 0.03, x + s * 0.73 + 0.03, zf - 0.02, zf + 0.02, Z, KAPI_UST, RENK.metal);
    if (!acik) {
      kutu(K.duz, x - 0.5, x + 0.5, zf - 0.015 * yon - 0.01, zf - 0.015 * yon + 0.01, Z + 0.01, KAPI_UST, RENK.ahsap);
      kutu(K.duz, x + 0.32, x + 0.42, zf + yon * 0.02 - 0.015, zf + yon * 0.02 + 0.015, Z + 1.02, Z + 1.06, RENK.celik);
      K.cam.dortgen([x - 0.3, Z + 1.3, zf + yon * 0.012], [x - 0.18, Z + 1.3, zf + yon * 0.012], [x - 0.18, Z + 1.95, zf + yon * 0.012], [x - 0.3, Z + 1.95, zf + yon * 0.012], [0, 0, yon], 0, 0, 0, 0, R('#9fb8c2'));
    } else kutu(K.duz, x - 0.72, x - 0.68, Math.min(zf, zf - yon * 0.98), Math.max(zf, zf - yon * 0.98), Z + 0.01, KAPI_UST, RENK.ahsap); // içe açılmış kanat
    levha(K.levha, x + 0.85, Z + 1.6, zf + yon * 0.012, [0, yon], 0.42, 0.16, ATLAS.plaka(plaka));
  };
  const kzF = P.korZ0 + KALIN, gzF = P.korZ1 - KALIN;
  for (const [x, p] of [[21.75, 0], [26.7, 1], [31.52, 3], [36.55, 4], [90.4, 5], [97.6, 6], [103.6, 7]] as [number, number][]) kapi(x, kzF, 1, p, true);
  kapi(P.ders.x1 - 1.1, gzF, -1, 2, true);
  for (const [x, p] of [[24.4, 10], [31.2, 11], [75.2, 12], [82.4, 13], [89.6, 7], [96.8, 7]] as [number, number][]) kapi(x, gzF, -1, p, true);
  // konferans salonu çift kapısı ve levhası
  {
    const x = 70.3;
    for (const s of [-1,1]) kutu(K.duz,x+s*1.03-.03,x+s*1.03+.03,kzF-1,kzF,Z,KAPI_UST,RENK.ahsapKoyu);
    levha(K.levha, x, Z + 2.55, kzF + 0.012, [0, 1], 1.6, 0.26, ATLAS.salon);
  }
  // yangın dolapları (kırmızı levhalı)
  for (const x of [60.2, 80.6, 33.2]) {
    kutu(K.duz, x - 0.35, x + 0.35, kzF, kzF + 0.16, Z + 0.9, Z + 1.75, RENK.kirmizi);
    kutu(K.duz, x - 0.3, x + 0.3, kzF + 0.16, kzF + 0.17, Z + 0.95, Z + 1.7, R('#e8edf0'));
    levha(K.levha, x + 0.75, Z + 1.75, kzF + 0.012, [0, 1], 0.36, 0.12, ATLAS.yangin);
  }
  for (const x of [94]) { bank(K, x, gzF - 0.3); engel([[x-1,gzF-.53],[x+1,gzF-.53]]); }

  // --- lobi: batısı posterli cam bölme, doğusu beyaz duvar + koyu kırmızı panel; güneyde rüzgârlık ve dış cam cephe ---
  camBolme(K, P.lobiX0, P.korZ1, P.vitrinZ, engel);
  duvarZ(P.korZ1, P.vitrinZ, P.lobiX1, [{ yon: -1, doku: 'duz' }]);
  kutu(K.duz, P.lobiX1 - KALIN - 0.03, P.lobiX1 - KALIN, 8.4, 12.6, Z + 0.1, Z + 2.7, R('#8e2d25'));
  vitrin(K, P.lobiX0 + KALIN, P.lobiX1 - KALIN, P.ruzgarZ, engel, false);
  vitrin(K, P.lobiX0 + KALIN, P.lobiX1 - KALIN, P.vitrinZ, engel, true);
  kutu(K.duz, 48.4, 51.6, P.ruzgarZ + 0.6, P.vitrinZ - 0.6, Z, Z + 0.012, R('#3b3e42')); // paspas
  saksi(K, 52.8, 9.2);
  levha(K.levha, 50, T - 0.3, P.ruzgarZ - 0.08, [0, -1], 0.7, 0.26, ATLAS.exit);
  for (const [x, z] of [[48.2, 10.5], [51.8, 10.5]] as Nokta[]) kutu(K.isik, x - 0.3, x + 0.3, z - 0.3, z + 0.3, T - 0.03, T - 0.005, RENK.lamba);

  // --- sundurma (dışarı açık, üst katların altında) ---
  sundurma(K, P.lobiX0, P.lobiX1, P.vitrinZ, sinirZ(50, 10, 1) + ICE, engel);

  // --- merdiven holü (koridorun kuzeyi, lobinin karşısı): çift kollu merdiven ---
  duvarZ(P.merZ0, P.korZ0, P.lobiX0, [{ yon: 1, doku: 'tugla' }]);
  duvarZ(P.merZ0, P.korZ0, P.lobiX1, [{ yon: -1, doku: 'panel' }]);
  duvarX(P.lobiX0, P.lobiX1, P.merZ0, [], [{ yon: 1, doku: 'duz' }]);
  // Ortak merdiven ve asansör src/ic/kat.ts içinde. Açık eşikten yürüyerek geçilir.
  engel([[46.5,4.14],[46.5,-2.94]]);
  engel([[50.6,4.14],[50.6,-2.94]]);
  engel([[48.55,4.14],[48.55,.1]]);
  kutu(K.duz,46.5,50.6,4.05,4.11,T-.5,T,RENK.duvar);


  // --- galeri: koridorun güneyi, aşağıdaki atriuma bakar ---
  galeriVeAtrium(K, P.galX0, P.galX1, P.korZ1, atrium, engel);

  // --- açık derslik D-105 (batı kanadı): tahta koridor duvarında, pencereler güneyde ---
  {
    const z1 = sinirZ((P.ders.x0 + P.ders.x1) / 2, 10, 1);
    duvarZ(P.korZ1, z1, P.ders.x0, [{ yon: 1, doku: 'duz' }]);
    duvarZ(P.korZ1, z1, P.ders.x1, [{ yon: -1, doku: 'duz' }]);
    derslik(K, P.ders.x0 + KALIN, P.ders.x1 - KALIN, P.korZ1 + KALIN, z1);
  }

  // --- tavan aydınlatması, tavan altı EXIT levhaları, koridorun doğu ucu ---
  for (const x of [36, 88]) {
    kutu(K.duz, x - 0.02, x + 0.02, kzM - 0.36, kzM + 0.36, T - 0.32, T - 0.04, RENK.metal);
    levha(K.levha, x - 0.025, T - 0.18, kzM, [-1, 0], 0.7, 0.26, ATLAS.exit);
    levha(K.levha, x + 0.025, T - 0.18, kzM, [1, 0], 0.7, 0.26, ATLAS.exit);
  }
  {
    const x = KX1 - 0.02;
    for (const s of [-0.9, 0.02]) kutu(K.duz, x - 0.03, x, kzM + s, kzM + s + 0.86, Z, KAPI_UST, RENK.ahsap);
    levha(K.levha, x - 0.04, T - 0.35, kzM, [-1, 0], 0.7, 0.26, ATLAS.exit);
  }

  // --- sundurmanın önündeki sahanlık: ön merdivenin tepesinden çıkılır ---
  const sh = { x0: 45.6, x1: 54.5, z0: 22.4, z1: 24.55 };
  kutu(K.duz, sh.x0, sh.x1, sh.z0, sh.z1, Z - 4.8, Z, R('#c9c3b5'), R('#bdb7aa'));
  K.mermer.dortgen([sh.x0, Z + 0.004, sh.z1], [sh.x1, Z + 0.004, sh.z1], [sh.x1, Z + 0.004, sh.z0], [sh.x0, Z + 0.004, sh.z0], [0, 1, 0], sh.x0 / 2.4, sh.z1 / 2.4, sh.x1 / 2.4, sh.z0 / 2.4, RENK.beyaz);
  // beyaz dolu korkuluk: batı ve güneyde; güneyde merdivenin tepesine açık bir boşluk
  kutu(K.duz, sh.x0, sh.x0 + 0.2, sh.z0, sh.z1, Z, Z + 1.0, RENK.beyaz);
  kutu(K.duz, sh.x0, 52.6, sh.z1 - 0.2, sh.z1, Z, Z + 1.0, RENK.beyaz);
  kutu(K.duz, sh.x1 - 0.2, sh.x1, sh.z0, sh.z1, Z, Z + 1.0, RENK.beyaz);
  engel([[sh.x0 + 0.1, sh.z0], [sh.x0 + 0.1, sh.z1 - 0.1], [52.6, sh.z1 - 0.1]]);
  engel([[sh.x1 - 0.1, sh.z0], [sh.x1 - 0.1, sh.z1]]);
  icZeminEkle((x, z) => (icinde(x, z, b.poly) && !disari(x, z)) || (x > sh.x0 && x < sh.x1 && z > sh.z0 - 0.3 && z < sh.z1), Z);
  // ön merdiven (ozel.ts 'kanat' ayrıntısının çizdiği 26 basamak): doğuya doğru çıkılır, tepesinden sahanlığa geçilir
  const kanat = b.g.ayrinti?.find((ay) => ay.tip === 'kanat');
  if (kanat) {
    const kz = (kanat.a as Nokta)[1], kx = (kanat.a as Nokta)[0], h = yuk(kx + 2, kz), mx0 = kx + 1.6 - 0.17;
    engel([[mx0+8.84,kz-3.42],[mx0+8.84,kz-.51]]);
    engel([[mx0,kz-3.42],[52.55,kz-3.42]]);
    icZeminEkle((x, z) => x >= mx0 && x <= mx0 + 26 * 0.34 && z > kz - 3.47 && z < kz - 0.57, (x) => h + Math.min(25, Math.floor((x - mx0) / 0.34)) * ((Z - h) / 25));
  }
  return K;
}

/** Çokgeni eksene hizalı dikdörtgenle kırpar (Sutherland-Hodgman; kırpan dışbükey olduğundan içbükey çokgende de çalışır). */
function dikdortgeneKirp(poly: Nokta[], x0: number, x1: number, z0: number, z1: number): Nokta[] {
  let p = poly;
  const kenar = (ic: (q: Nokta) => boolean, kes: (a: Nokta, b: Nokta) => Nokta) => {
    const o: Nokta[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], ia = ic(a), ib = ic(b);
      if (ia) o.push(a);
      if (ia !== ib) o.push(kes(a, b));
    }
    p = o;
  };
  const kx = (x: number) => (a: Nokta, b: Nokta): Nokta => [x, a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])];
  const kz = (z: number) => (a: Nokta, b: Nokta): Nokta => [a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), z];
  kenar((q) => q[0] >= x0, kx(x0)); if (p.length) kenar((q) => q[0] <= x1, kx(x1));
  if (p.length) kenar((q) => q[1] >= z0, kz(z0)); if (p.length) kenar((q) => q[1] <= z1, kz(z1));
  return p;
}

/** iç çokgenin z hattındaki batı (yon -1) ya da doğu (yon 1) sınırı */
function sinirIcX(ic: Nokta[], z: number, yon: -1 | 1) {
  const xs: number[] = [];
  for (let i = 0; i < ic.length; i++) {
    const a = ic[i], c = ic[(i + 1) % ic.length];
    if ((a[1] - z) * (c[1] - z) > 0 || a[1] === c[1]) continue;
    xs.push(a[0] + ((z - a[1]) / (c[1] - a[1])) * (c[0] - a[0]));
  }
  return yon > 0 ? Math.max(...xs) - 0.02 : Math.min(...xs) + 0.02;
}

/** x = sabit boyunca camlı bölme: koyu kayıtlar, posterler, arkası buzlu (lobinin batısı) */
function camBolme(K: Kur, x: number, z0: number, z1: number, engel: (p: Nokta[]) => void) {
  const Z = K.Z, T = Z + TAVAN, n = Math.round((z1 - z0) / 1.25);
  for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; kutu(K.duz, x - 0.04, x + 0.04, z - 0.035, z + 0.035, Z, T, RENK.koyuMetal); }
  kutu(K.duz, x - 0.04, x + 0.04, z0, z1, Z, Z + 0.1, RENK.koyuMetal);
  kutu(K.duz, x - 0.04, x + 0.04, z0, z1, Z + 2.4, Z + 2.46, RENK.koyuMetal);
  K.cam.dortgen([x, Z, z0], [x, Z, z1], [x, T, z1], [x, T, z0], [1, 0, 0], 0, 0, 0, 0, R('#bcd3da'));
  [0, 1, 2, 3].forEach((i) => { const z = z0 + 1.2 + i * ((z1 - z0 - 2.4) / 3); levha(K.levha, x + 0.05, Z + 1.5, z, [1, 0], 0.7, 0.99, ATLAS.poster[i]); });
  K.buzlu.dortgen([x - 0.6, Z, z1], [x - 0.6, Z, z0], [x - 0.6, T, z0], [x - 0.6, T, z1], [1, 0, 0], 0, 0, 0, 0, R('#eef3f4'));
  engel([[x, z0], [x, z1]]);
}

/** z = sabit boyunca cam cephe: ortada açık çift kapı (dis: dışa açılır, duyurular asılı), iki yanda sabit camlar */
function vitrin(K: Kur, x0: number, x1: number, z: number, engel: (p: Nokta[]) => void, dis: boolean) {
  const Z = K.Z, T = Z + TAVAN, xm = (x0 + x1) / 2, kh = 0.95, ust = Z + 2.35, cam = R('#bcd3da');
  const n = Math.round((x1 - x0) / 1.2);
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; if (Math.abs(x - xm) < kh + 0.1) continue; kutu(K.duz, x - 0.035, x + 0.035, z - 0.05, z + 0.05, Z, T, RENK.metal); }
  for (const x of [xm - kh, xm + kh]) kutu(K.duz, x - 0.05, x + 0.05, z - 0.06, z + 0.06, Z, T, RENK.metal);
  kutu(K.duz, x0, x1, z - 0.05, z + 0.05, ust, ust + 0.08, RENK.metal);
  for (const [a, c] of [[x0, xm - kh], [xm + kh, x1]]) {
    kutu(K.duz, a, c, z - 0.05, z + 0.05, Z, Z + 0.08, RENK.metal);
    K.cam.dortgen([a, Z, z], [c, Z, z], [c, T, z], [a, T, z], [0, 0, 1], 0, 0, 0, 0, cam);
    engel([[a, z], [c, z]]);
  }
  K.cam.dortgen([xm - kh, ust + 0.08, z], [xm + kh, ust + 0.08, z], [xm + kh, T, z], [xm - kh, T, z], [0, 0, 1], 0, 0, 0, 0, cam);
  const yon = dis ? 1 : -1, l = kh - 0.08, ac = 1.25;
  for (const [hx, s] of [[xm - kh + 0.06, 1], [xm + kh - 0.06, -1]] as const) {
    const ex = hx + s * l * Math.cos(ac), ez = z + yon * l * Math.sin(ac), aci = Math.atan2(-(ez - z), ex - hx);
    K.duz.kutu(ex, ez, 0.03, 0.03, Z + 0.01, ust - 0.03, aci, RENK.metal);
    K.duz.kutu((hx + ex) / 2, (z + ez) / 2, l / 2, 0.025, Z + 0.01, Z + 0.1, aci, RENK.metal);
    K.duz.kutu((hx + ex) / 2, (z + ez) / 2, l / 2, 0.025, ust - 0.1, ust - 0.03, aci, RENK.metal);
    K.cam.dortgen([hx, Z + 0.1, z], [ex, Z + 0.1, ez], [ex, ust - 0.1, ez], [hx, ust - 0.1, z], [-(ez - z), 0, ex - hx], 0, 0, 0, 0, cam);
  }
  if (dis) {
    for (let i = 0; i < 6; i++) { const x = x0 + 0.45 + (i % 3) * 0.26, y = Z + 1.3 + Math.floor(i / 3) * 0.34; kutu(K.duz, x, x + 0.22, z + 0.055, z + 0.06, y, y + 0.3, R('#f6f6f2')); }
    levha(K.levha, x1 - 1.0, Z + 1.55, z + 0.065, [0, 1], 0.6, 0.85, ATLAS.poster[0]);
    levha(K.levha, x0 + 1.9, Z + 1.55, z + 0.065, [0, 1], 0.6, 0.85, ATLAS.poster[2]);
  }
}

/** Girintili giriş sundurması: batıda yuvarlak pencereli beyaz duvar, gömme spotlu beyaz tavan, klima üniteleri, saksı. */
function sundurma(K: Kur, x0: number, x1: number, z0: number, z1: number, engel: (p: Nokta[]) => void) {
  const Z = K.Z, T = Z + TAVAN;
  K.duz.dortgen([x0, T, z0], [x1, T, z0], [x1, T, z1], [x0, T, z1], [0, -1, 0], 0, 0, 0, 0, RENK.beyaz);
  for (const [x, z] of [[48, 18.8], [50, 18.8], [52, 18.8], [48, 21.2], [50, 21.2], [52, 21.2]] as Nokta[]) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, b2 = ((k + 1) / 8) * Math.PI * 2;
      K.isik.ucgen([x, T - 0.005, z], [x + Math.cos(a) * 0.1, T - 0.005, z + Math.sin(a) * 0.1], [x + Math.cos(b2) * 0.1, T - 0.005, z + Math.sin(b2) * 0.1], [0, -1, 0], [0, 0], [0, 0], [0, 0], RENK.lamba);
    }
  }
  // tavan alnı: sundurmanın ağzında beyaz kiriş
  kutu(K.duz, x0, x1, z1 - 0.25, z1, T - 0.35, T + 0.3, RENK.beyaz);
  // batı duvarı: kalın beyaz duvar, iki yuvarlak pencere
  kutu(K.duz, x0 - 0.25, x0, z0, z1, Z, T, RENK.beyaz);
  for (const z of [19.0, 21.0]) {
    const y = Z + 1.6, r = 0.42, n = 16, xf = x0 + 0.005;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, b2 = ((k + 1) / n) * Math.PI * 2;
      const p = (t: number, rr: number) => [xf, y + Math.sin(t) * rr, z + Math.cos(t) * rr];
      K.duz.dortgen(p(a, r), p(b2, r), p(b2, r + 0.07), p(a, r + 0.07), [1, 0, 0], 0, 0, 0, 0, R('#d9d9d5'));
      K.cam.ucgen([xf, y, z], p(a, r), p(b2, r), [1, 0, 0], [0, 0], [0, 0], [0, 0], R('#5f7f86'));
    }
  }
  kutu(K.duz, x1, x1 + 0.25, z0, z1, Z, T, RENK.beyaz);
  for (const z of [18.3, 19.3]) kutu(K.duz, x0 + 0.05, x0 + 0.38, z - 0.42, z + 0.42, Z, Z + 0.62, R('#e4e5e3'));
  kutu(K.duz, x1 - 1.5, x1 - 0.05, z1 - 1.3, z1 - 0.15, Z, Z + 0.55, RENK.beyaz, R('#4d7f3f'));
  for (let i = 0; i < 6; i++) saksiYaprak(K, x1 - 1.3 + (i % 3) * 0.5, z1 - 1.05 + Math.floor(i / 3) * 0.5, Z + 0.55, i);
  engel([[x0, z0], [x0, z1]]); engel([[x1, z0], [x1, z1]]);
  engel([[x1 - 1.5, z1 - 1.3], [x1 - 0.05, z1 - 1.3], [x1 - 0.05, z1 - 0.15], [x1 - 1.5, z1 - 0.15], [x1 - 1.5, z1 - 1.3]]);
}

/** Saksıdaki küçük çalı topağı */
function saksiYaprak(K: Kur, x: number, z: number, y: number, t: number) {
  const r = rasgele(t * 31 + 5);
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.15, s = 0.14 + r() * 0.1;
    K.duz.kutu(x + Math.cos(a) * d, z + Math.sin(a) * d, s, s, y, y + 0.2 + r() * 0.25, a, i % 2 ? RENK.yaprak : RENK.yaprakAcik);
  }
}

/** Koridorun güneyindeki galeri ve aşağıdaki atrium (cam kutunun içi): beyaz ayaklar arasında ahşap küpeşteli cam korkuluk;
 * atrium bir kat aşağıdan çatıya kadar yüksek, güneyi renkli cam şeritli cephe, tepesi ışıklık. */
function galeriVeAtrium(K: Kur, x0: number, x1: number, z: number, A: { x0: number; x1: number; z0: number; z1: number }, engel: (p: Nokta[]) => void) {
  const Z = K.Z, T = Z + TAVAN, alt = Z - KAT_Y, ust = Z + 2 * KAT_Y + 3.0;
  for(const [x,c] of [[58.8,'#e4a82a'],[62.6,'#3863a5'],[66.4,'#c45f3c']] as const){
    for(let j=0;j<8;j++)kutu(K.duz,x-.47,x+.47,15.8,16.74,alt+j*.78,alt+(j+1)*.78-.006,R(c));
  }
  const ayaklar = [x0, 62.4, x1];
  for (const x of ayaklar) kutu(K.duz, x - 0.35, x + 0.35, z - 0.3, z + 0.3, Z, T, RENK.beyaz);
  for (let i = 0; i < ayaklar.length - 1; i++) {
    const a = ayaklar[i] + 0.35, c = ayaklar[i + 1] - 0.35;
    K.cam.dortgen([a, Z, z], [c, Z, z], [c, Z + 1.0, z], [a, Z + 1.0, z], [0, 0, -1], 0, 0, 0, 0, R('#cfe3e8'));
    kutu(K.duz, a, c, z - 0.04, z + 0.04, Z + 1.0, Z + 1.06, RENK.ahsap);
    const adet = Math.max(1, Math.round((c - a) / 1.4));
    for (let k = 0; k <= adet; k++) { const x = a + ((c - a) * k) / adet; kutu(K.duz, x - 0.02, x + 0.02, z - 0.02, z + 0.02, Z, Z + 1.0, RENK.celik); }
    kutu(K.duz, a, c, z, z + 0.08, Z - 0.35, Z, RENK.beyaz); // döşeme alnı
  }
  engel([[x0, z], [x1, z]]);
  // atrium tabanı ve yan duvarlar
  K.mermer.dortgen([A.x0, alt, A.z1], [A.x1, alt, A.z1], [A.x1, alt, A.z0], [A.x0, alt, A.z0], [0, 1, 0], A.x0 / 2.4, A.z1 / 2.4, A.x1 / 2.4, A.z0 / 2.4, RENK.beyaz);
  K.duz.dortgen([A.x0, alt, A.z0], [A.x0, alt, A.z1], [A.x0, ust, A.z1], [A.x0, ust, A.z0], [1, 0, 0], 0, 0, 0, 0, RENK.duvar);
  K.duz.dortgen([A.x1, alt, A.z1], [A.x1, alt, A.z0], [A.x1, ust, A.z0], [A.x1, ust, A.z1], [-1, 0, 0], 0, 0, 0, 0, RENK.duvar);
  K.duz.dortgen([A.x1, alt, A.z0], [A.x0, alt, A.z0], [A.x0, Z - 0.35, A.z0], [A.x1, Z - 0.35, A.z0], [0, 0, 1], 0, 0, 0, 0, RENK.duvar);
  // üst katların galerileri (kuzey kenarda)
  for (let k = 1; k <= 2; k++) {
    const y = Z + k * KAT_Y;
    K.duz.dortgen([A.x1, y - KAT_Y + TAVAN, A.z0], [A.x0, y - KAT_Y + TAVAN, A.z0], [A.x0, y + 0.1, A.z0], [A.x1, y + 0.1, A.z0], [0, 0, 1], 0, 0, 0, 0, RENK.duvar);
    K.cam.dortgen([A.x0, y + 0.1, A.z0], [A.x1, y + 0.1, A.z0], [A.x1, y + 1.1, A.z0], [A.x0, y + 1.1, A.z0], [0, 0, 1], 0, 0, 0, 0, R('#cfe3e8'));
    kutu(K.duz, A.x0, A.x1, A.z0 - 0.04, A.z0 + 0.04, y + 1.1, y + 1.16, RENK.ahsap);
    K.duz.dortgen([A.x1, y + 1.16, A.z0], [A.x0, y + 1.16, A.z0], [A.x0, k === 2 ? ust : y + TAVAN, A.z0], [A.x1, k === 2 ? ust : y + TAVAN, A.z0], [0, 0, 1], 0, 0, 0, 0, R('#30343a'));
  }
  // güney cephe: dikmeler arasında cam; iki yanda renkli (sarı, yeşil, kırmızı) dikey şeritler
  const renkli = [R('#e9c23a'), R('#4caa4f'), R('#c7372f')], acik = R('#d6ecf2');
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = A.x0 + ((A.x1 - A.x0) * i) / n, c = A.x0 + ((A.x1 - A.x0) * (i + 1)) / n;
    const r = i < 2 ? renkli[i + 1] : i === n - 1 ? renkli[0] : i === n - 2 ? renkli[2] : acik;
    K.buzlu.dortgen([c, alt, A.z1], [a, alt, A.z1], [a, ust, A.z1], [c, ust, A.z1], [0, 0, -1], 0, 0, 0, 0, r);
    kutu(K.duz, a - 0.05, a + 0.05, A.z1 - 0.1, A.z1, alt, ust, RENK.metal);
  }
  for (let y = alt + 3; y < ust; y += 3) kutu(K.duz, A.x0, A.x1, A.z1 - 0.1, A.z1, y, y + 0.08, RENK.metal);
  K.isik.dortgen([A.x0, ust, A.z0], [A.x1, ust, A.z0], [A.x1, ust, A.z1], [A.x0, ust, A.z1], [0, -1, 0], 0, 0, 0, 0, R('#e8f4f8'));
  const kz = K.Z; K.Z = alt;
  saksi(K, A.x0 + 2, A.z1 - 3); saksi(K, A.x1 - 2.5, A.z1 - 2); bank(K, (A.x0 + A.x1) / 2, A.z1 - 4);
  K.Z = kz;
}

function saksi(K: Kur, x: number, z: number) {
  const Z = K.Z;
  K.duz.kutu(x, z, 0.22, 0.22, Z, Z + 0.45, 0, RENK.saksi);
  K.duz.kutu(x, z, 0.04, 0.04, Z + 0.45, Z + 1.0, 0, RENK.yaprak);
  const r = rasgele(Math.floor(x * 100 + z));
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, y = Z + 0.6 + r() * 0.75, d = 0.18 + r() * 0.2;
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, eg = 0.5 + r() * 0.5;
    // eğik yaprak: tek dörtgen, iki yüz
    const ux = Math.cos(a) * 0.28, uz = Math.sin(a) * 0.28, vx = -Math.sin(a) * 0.1, vz = Math.cos(a) * 0.1;
    const p0 = [px - ux * 0.5 - vx, y, pz - uz * 0.5 - vz], p1 = [px - ux * 0.5 + vx, y, pz - uz * 0.5 + vz];
    const p2 = [px + ux * 0.5 + vx, y + eg * 0.18, pz + uz * 0.5 + vz], p3 = [px + ux * 0.5 - vx, y + eg * 0.18, pz + uz * 0.5 - vz];
    const renk = i % 3 ? RENK.yaprak : RENK.yaprakAcik;
    K.duz.dortgen(p0, p1, p2, p3, [0, 1, 0], 0, 0, 0, 0, renk);
    K.duz.dortgen(p1, p0, p3, p2, [0, -1, 0], 0, 0, 0, 0, renk);
  }
}

function bank(K: Kur, x: number, z: number) {
  const Z = K.Z, yesil = R('#3f8a5a');
  kutu(K.duz, x - 0.9, x + 0.9, z - 0.2, z + 0.2, Z + 0.42, Z + 0.47, yesil);
  kutu(K.duz, x - 0.9, x + 0.9, z + 0.17, z + 0.21, Z + 0.47, Z + 0.85, yesil);
  for (const s of [-0.8, 0.8]) kutu(K.duz, x + s - 0.03, x + s + 0.03, z - 0.18, z + 0.18, Z, Z + 0.42, RENK.koyuMetal);
}

const uvSira = (b: readonly number[]) => { const [u0, v0, u1, v1] = atlasUv(b); return [u0, v0, u1, v1] as [number, number, number, number]; };

/** Derslik: tahta kuzey (koridor) duvarında, sıralar kuzeye bakar, pencereler güneyde. */
function derslik(K: Kur, x0: number, x1: number, z0: number, z1: number) {
  const Z = K.Z, T = Z + TAVAN, xm = (x0 + x1) / 2, tx = xm - 0.8;
  K.karo.dortgen([x0, Z + 0.004, z1], [x1, Z + 0.004, z1], [x1, Z + 0.004, z0], [x0, Z + 0.004, z0], [0, 1, 0], x0 / 0.6, z1 / 0.6, x1 / 0.6, z0 / 0.6, RENK.beyaz);
  // tahta ve perde (kuzey duvarı, güneye bakar)
  kutu(K.duz, tx - 1.9, tx + 1.9, z0, z0 + 0.03, Z + 0.85, Z + 2.15, R('#9aa0a3'));
  K.levha.dortgen([tx - 1.85, Z + 0.9, z0 + 0.035], [tx + 1.85, Z + 0.9, z0 + 0.035], [tx + 1.85, Z + 2.1, z0 + 0.035], [tx - 1.85, Z + 2.1, z0 + 0.035], [0, 0, 1], ...uvSira(ATLAS.tahta), RENK.beyaz);
  kutu(K.duz, tx - 1.8, tx + 1.8, z0 + 0.03, z0 + 0.1, Z + 0.86, Z + 0.89, R('#9aa0a3'));
  kutu(K.duz, tx - 1.4, tx + 1.4, z0 + 0.05, z0 + 0.15, T - 0.2, T - 0.08, R('#d9dcde'));
  levha(K.levha, x0 + 0.03, Z + 2.45, z0 + 2.4, [1, 0], 0.32, 0.32, ATLAS.saat);
  const carp = (x:number,z:number,w:number,d:number)=>carpisma.ekleCizgi([[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d],[x-w,z-d]],T);
  carp(tx,z0+1.38,.9,.5);
  // öğretmen masası, sandalyesi, dizüstü; tavanda projeksiyon
  kutu(K.duz, tx - 0.9, tx + 0.9, z0 + 0.9, z0 + 1.6, Z + 0.72, Z + 0.76, RENK.sira);
  kutu(K.duz, tx - 0.88, tx - 0.82, z0 + 0.92, z0 + 1.58, Z, Z + 0.72, RENK.koyuMetal);
  kutu(K.duz, tx + 0.82, tx + 0.88, z0 + 0.92, z0 + 1.58, Z, Z + 0.72, RENK.koyuMetal);
  kutu(K.duz, tx - 0.3, tx + 0.3, z0 + 1.72, z0 + 1.86, Z + 0.32, Z + 0.88, RENK.kumas);
  kutu(K.duz, tx - 0.25, tx, z0 + 1.25, z0 + 1.4, Z + 0.76, Z + 0.78, RENK.siyah);
  kutu(K.duz, tx - 0.2, tx + 0.2, z0 + 3.2, z0 + 3.6, T - 0.32, T - 0.18, R('#e9ebec'));
  kutu(K.duz, tx - 0.02, tx + 0.02, z0 + 3.38, z0 + 3.42, T - 0.18, T, RENK.metal);
  // sıralar: kuzeye bakan çift kişilik masalar
  for (let r = 0; r < 8; r++) {
    const z = z0 + 3.0 + r * 1.55;
    if (z + 0.9 > z1 - 0.9) break;
    for (const xc of [x0 + 1.4, xm, x1 - 1.4]) {
      carp(xc,z+.27,.62,.55);
      kutu(K.duz, xc - 0.62, xc + 0.62, z - 0.3, z + 0.3, Z + 0.72, Z + 0.75, RENK.sira);
      for (const s of [-0.55, 0.55]) kutu(K.duz, xc + s - 0.02, xc + s + 0.02, z - 0.26, z + 0.26, Z, Z + 0.72, RENK.koyuMetal);
      for (const s of [-0.3, 0.3]) {
        const cx = xc + s, cz = z + 0.62;
        kutu(K.duz, cx - 0.2, cx + 0.2, cz - 0.2, cz + 0.2, Z + 0.44, Z + 0.48, RENK.kumas);
        kutu(K.duz, cx - 0.19, cx + 0.19, cz + 0.17, cz + 0.21, Z + 0.48, Z + 0.86, RENK.kumas);
        for (const dx of [-0.17, 0.17]) kutu(K.duz, cx + dx - 0.02, cx + dx + 0.02, cz - 0.02, cz + 0.02, Z, Z + 0.44, RENK.koyuMetal);
      }
    }
  }
  for (let z = z0 + 2; z < z1 - 1; z += 3) for (const x of [x0 + 2.6, x1 - 2.6]) kutu(K.isik, x - 0.3, x + 0.3, z - 0.6, z + 0.6, T - 0.03, T - 0.005, RENK.lamba);
  kutu(K.duz, x1 - 0.03, x1, z0 + 4, z0 + 6.4, Z + 1.0, Z + 2.0, RENK.pano); // mantar pano
}

function malzemeler() {
  const harita = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, vertexColors: true });
  return {
    duz: new THREE.MeshBasicMaterial({ vertexColors: true }),
    mermer: harita(mermerDokusu()), tavan: harita(izgaraDokusu()), panel: harita(panelDokusu()), tugla: harita(tuglaDokusu()), karo: harita(karoDokusu()),
    levha: new THREE.MeshBasicMaterial({ map: atlasDokusu(), vertexColors: true }),
    cam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    buzlu: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false }),
    isik: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
}

const ADLAR = ['duz', 'mermer', 'tavan', 'panel', 'tugla', 'karo', 'levha', 'isik', 'cam', 'buzlu'] as const;

/** Arazinin çizilmediği dikdörtgenler [x0, z0, x1, z1]: DK'nın ana gövdesi, iki güney kanadı ve cam kutudaki atrium (dış cephenin biraz içinde). */
export const ARAZI_DELIKLERI: [number, number, number, number][] = [
  [18.8, -7.7, 106.6, 7.75], [22.4, 7.7, 53.5, 22.3], [71.1, 8.6, 102.4, 22.3], [54.9, 7.4, 69.9, 27.0],
];

/** Bina içi: oyuncu binaya 90 m'den yakınken çizilir. */
export function DkIci() {
  const ref = useRef<THREE.Group>(null);
  const g = useMemo(() => {
    const b = binalar.find((x) => x.g.ic === 'dk');
    if (!b) return null;
    const K = kur(b);
    const m = malzemeler();
    return { b, parcalar: ADLAR.map((ad) => ({ ad, geo: K[ad].bitir(), mat: m[ad] })) };
  }, []);
  useFrame(({ camera }) => {
    if (!ref.current || !g) return;
    // mekiğin geliş sahnesi yakından geçerken iç mekân yüklenmesin: dokuları o an ekran kartına gönderilir, görüntü takılır
    ref.current.visible = useArayuz.getState().faz !== 'inis' && Math.hypot(camera.position.x - g.b.merkez[0], camera.position.z - g.b.merkez[1]) < 90;
  });
  if (!g) return null;
  return (
    <group ref={ref}>
      {g.parcalar.map(({ ad, geo, mat }) => <mesh key={ad} geometry={geo} material={mat} renderOrder={ad === 'cam' || ad === 'buzlu' ? 2 : 0} />)}
    </group>
  );
}
