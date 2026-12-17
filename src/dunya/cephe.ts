// Cephe atlası: her hücre bir aks (yatay) x bir kat (düşey). Tümü kodla çizilir; fotoğraf kullanılmaz.
// Gündüz atlası duvar rengiyle (köşe rengi) çarpılır; gece atlası ışıklı pencerelerdir.
import * as THREE from 'three';

export const HUCRE = 256, SUTUN = 8, ATLAS = HUCRE * SUTUN;

export const TUGLA = '#ac543e', BEYAZ = '#f6f3ec', SIVA = '#e9e5dc';

type Ciz = (c: Cizer) => void;

/** Tek hücreye çizen yardımcı: gündüz gerçek renkler, gece yalnızca pencere ışığı */
class Cizer {
  g: CanvasRenderingContext2D; gece: boolean; isikli: boolean; x0 = 0; y0 = 0; tohum = 1;
  constructor(g: CanvasRenderingContext2D, gece: boolean, isikli: boolean) { this.g = g; this.gece = gece; this.isikli = isikli; }
  r() { this.tohum = (this.tohum * 16807) % 2147483647; return this.tohum / 2147483647; }
  /** düz boya (gece çizilmez) */
  b(renk: string, x: number, y: number, w: number, h: number) { if (this.gece) return; this.g.fillStyle = renk; this.g.fillRect(this.x0 + x, this.y0 + y, w, h); }
  zemin(renk = BEYAZ) { this.b(renk, 0, 0, HUCRE, HUCRE); }
  /** Çıkıntı altındaki gölge. Yön ve derinlik aynı yüzeyin bütün akslarında süreklidir. */
  golge(x: number, y: number, w: number, h: number, guc = 0.32) {
    if (this.gece) return;
    const g = this.g;
    const golge = g.createLinearGradient(0, this.y0 + y, 0, this.y0 + y + h);
    golge.addColorStop(0, `rgba(33,29,26,${guc})`);
    golge.addColorStop(0.3, `rgba(33,29,26,${guc * 0.44})`);
    golge.addColorStop(1, 'rgba(33,29,26,0)');
    g.fillStyle = golge;
    g.fillRect(this.x0 + x, this.y0 + y, w, h);
  }
  /** tuğla yüzey: derzli, hafif ton farklı */
  tugla(x: number, y: number, w: number, h: number, renk = TUGLA) {
    if (this.gece) return;
    this.b(renk, x, y, w, h);
    for (let yy = 0; yy < h; yy += 6) {
      const kay = yy % 12 === 0 ? 0 : 8;
      for (let xx = -kay; xx < w; xx += 16) {
        const xa = Math.max(0, xx), xb = Math.min(w, xx + 16), yuk = Math.min(6, h - yy);
        const ton = this.r();
        if (ton < 0.42) this.b('rgba(72,22,18,0.16)', x + xa, y + yy, xb - xa, yuk);
        if (ton > 0.62) this.b('rgba(255,198,137,0.15)', x + xa, y + yy, xb - xa, yuk);
        if (xx >= 0) this.b('rgba(233,201,177,0.32)', x + xx, y + yy, 0.85, yuk);
      }
      this.b('rgba(245,221,186,0.42)', x, y + yy, w, 0.8);
      this.b('rgba(63,25,14,0.18)', x, y + yy + 0.8, w, 0.65);
    }
    this.golge(x, y, w, Math.min(h, 17), 0.3);
  }
  /** pencere: çerçeve + cam; bolme = düşey kayıt sayısı, vasistas = üstte yatay kayıt oranı (0 yok) */
  cam(x: number, y: number, w: number, h: number, o: { bolme?: number; vasistas?: number; cerceve?: string; renk?: [string, string]; ince?: boolean } = {}) {
    if (this.gece && !this.isikli) return;
    const g = this.g, k = o.ince ? 2.3 : 4, n = o.bolme ?? 2;
    const cerceve = this.gece ? '#000' : o.cerceve ?? '#dadeda';
    const [ust, alt] = o.renk ?? ['#7392a5', '#344c5b'];
    g.save();
    g.translate(this.x0 + x, this.y0 + y);
    g.beginPath(); g.rect(0, 0, w, h); g.clip();
    const fon = g.createLinearGradient(0, 0, 0, h);
    if (this.gece) {
      const sicak = this.r() > 0.3;
      fon.addColorStop(0, sicak ? '#a57e55' : '#929187');
      fon.addColorStop(0.26, sicak ? '#ffd799' : '#fff4d4');
      fon.addColorStop(0.73, sicak ? '#dca369' : '#c7b695');
      fon.addColorStop(1, '#715740');
    } else {
      fon.addColorStop(0, '#344758');
      fon.addColorStop(0.32, ust);
      fon.addColorStop(0.63, o.renk ? ust : '#90a9b6');
      fon.addColorStop(0.79, alt);
      fon.addColorStop(1, '#293740');
    }
    g.fillStyle = fon; g.fillRect(0, 0, w, h);
    // Camdaki ağaç çizgisi, kısmen indirilmiş storlar ve tavandaki ışık.
    if (!this.gece) {
      g.fillStyle = 'rgba(30,61,55,0.36)';
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, h * (0.72 + this.r() * 0.12 + 0.08 * Math.sin(x / 37)));
      g.lineTo(w, h); g.closePath(); g.fill();
    }
    for (let i = 0; i < n; i++) {
      const u = (w * i) / n, gen = w / n;
      g.fillStyle = `rgba(22,33,38,${this.r() * 0.24})`; g.fillRect(u, 0, gen, h);
      if (this.gece) {
        g.fillStyle = 'rgba(255,253,216,0.85)'; g.fillRect(u + gen * 0.18, h * 0.18, gen * 0.49, 3);
      } else if (this.isikli && this.r() < 0.55) {
        const perde = h * (0.14 + this.r() * 0.42);
        g.fillStyle = 'rgba(221,213,189,0.54)'; g.fillRect(u, 0, gen, perde);
        g.fillStyle = 'rgba(60,66,68,0.24)';
        for (let j = 5; j < perde; j += 5) g.fillRect(u, j, gen, 1.2);
      }
    }
    const kayit = (a: number, b: number, en: number, boy: number) => {
      g.fillStyle = this.gece ? '#000' : '#334149'; g.fillRect(a - 1.4, b - 1.4, en + 2.8, boy + 2.8);
      g.fillStyle = cerceve; g.fillRect(a, b, en, boy);
      if (this.gece) return;
      g.fillStyle = 'rgba(255,255,255,0.39)'; g.fillRect(a, b, en > boy ? en : 1.2, en > boy ? 1.2 : boy);
    };
    for (let i = 1; i < n; i++) kayit((w * i) / n - k / 2, 0, k, h);
    if (o.vasistas) kayit(0, h * o.vasistas - k / 2, w, k);
    kayit(0, 0, w, k); kayit(0, h - k, w, k);
    kayit(0, 0, k, h); kayit(w - k, 0, k, h);
    g.restore();
    this.golge(x, y, w, Math.min(18, h * 0.23), 0.42);
    this.golge(x - 2, y + h, w + 4, 9, 0.23);
  }
  daire(x: number, y: number, r: number) {
    const g = this.g, X = this.x0 + x, Y = this.y0 + y;
    if (this.gece) { if (this.isikli) { g.fillStyle = '#ffc66d'; g.beginPath(); g.arc(X, Y, r - 5, 0, 7); g.fill(); } return; }
    g.fillStyle = '#d9d5cb'; g.beginPath(); g.arc(X, Y, r + 3, 0, 7); g.fill();
    g.fillStyle = '#fbfaf6'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
    const gr = g.createLinearGradient(0, Y - r, 0, Y + r); gr.addColorStop(0, '#7d9bae'); gr.addColorStop(1, '#4d6578');
    g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r - 5, 0, 7); g.fill();
    g.fillStyle = '#fbfaf6'; g.fillRect(X - 1.5, Y - r, 3, 2 * r); g.fillRect(X - r, Y - 1.5, 2 * r, 3);
  }
  baklava(x: number, y: number, r: number) {
    const g = this.g, X = this.x0 + x, Y = this.y0 + y;
    const yol = (q: number) => { g.beginPath(); g.moveTo(X, Y - q); g.lineTo(X + q * 0.8, Y); g.lineTo(X, Y + q); g.lineTo(X - q * 0.8, Y); g.closePath(); g.fill(); };
    if (this.gece) { if (this.isikli) { g.fillStyle = '#ffc66d'; yol(r - 6); } return; }
    g.fillStyle = '#fbfaf6'; yol(r); g.fillStyle = '#6c8a9d'; yol(r - 6);
    g.fillStyle = '#fbfaf6'; g.fillRect(X - 1.5, Y - r, 3, 2 * r); g.fillRect(X - r, Y - 1.5, 2 * r, 3);
  }
}

const H = HUCRE;
/** Stil adı -> çizim. Ölçek: 256 px = bir kat (3,3 m) */
const STILLER: Record<string, Ciz> = {
  duz: (c) => { c.zemin(); },
  siva: (c) => { c.zemin(SIVA); c.b('rgba(120,110,95,0.10)', 0, 128, H, 2); },
  tugla: (c) => { c.zemin(); c.tugla(0, 0, H, H); },
  // akademik: pencere bandı + altında tuğla dolgu (kolonlar geometri)
  bant: (c) => {
    c.zemin(); c.cam(0, 7, H, 145, { bolme: 4, vasistas: 0.32, cerceve: '#c4cac9' });
    c.tugla(0, 157, H, 99);
    c.golge(0, 0, H, 28, 0.46);
  },
  bantZemin: (c) => {
    c.zemin(); c.cam(0, 7, H, 157, { bolme: 4, vasistas: 0.3, cerceve: '#c4cac9' });
    c.tugla(0, 169, H, 87);
    c.golge(0, 0, H, 28, 0.46);
  },
  // DK: ikiz pencere, arada beyaz pano, altında derin tuğla
  dk: (c) => {
    c.zemin(); c.b('#fdfcf8', 0, 0, H, 12);
    c.cam(14, 16, 96, 92, { bolme: 2, vasistas: 0.3 }); c.cam(146, 16, 96, 92, { bolme: 2, vasistas: 0.3 });
    c.b('#f3f0e8', 112, 20, 32, 86); c.b('#fdfcf8', 6, 110, H - 12, 10); c.tugla(6, 120, H - 12, 136);
  },
  dkZemin: (c) => {
    c.zemin(); c.tugla(0, 0, H, 232); c.b('#e9e5db', 0, 232, H, 24);
    c.b('#fbfaf6', 86, 60, 84, 120); c.cam(96, 70, 64, 56, { bolme: 1, ince: true }); c.cam(100, 134, 56, 38, { bolme: 1, ince: true });
  },
  lomboz: (c) => { c.zemin(); c.daire(128, 118, 46); c.b('rgba(120,110,95,0.12)', 0, 200, H, 3); },
  // yurt: tek pencere + altında küçük tuğla pano
  yurt: (c) => { c.zemin(); c.cam(76, 44, 104, 112, { bolme: 2, vasistas: 0.3 }); c.tugla(76, 164, 104, 50); },
  yurtBalkon: (c) => {
    c.zemin(); c.tugla(44, 30, 28, 196); c.tugla(184, 30, 28, 196); c.cam(74, 34, 108, 190, { bolme: 2, vasistas: 0.22 });
    c.golge(44, 30, 168, 30);
  },
  yurtTugla: (c) => { c.zemin(); c.tugla(0, 28, H, 228); c.b('#fdfcf8', 0, 18, H, 10); c.b('#fbfaf6', 68, 46, 120, 126); c.cam(76, 52, 104, 112, { bolme: 2, vasistas: 0.3 }); },
  yurtCumba: (c) => { c.zemin(); c.tugla(40, 150, 176, 70); c.cam(48, 36, 76, 112, { bolme: 1, vasistas: 0.3 }); c.cam(132, 36, 76, 112, { bolme: 1, vasistas: 0.3 }); },
  // giydirme cam cephe
  cam: (c) => {
    c.zemin('#eef0ee'); const r: [string, string] = ['#9fbcc4', '#6f95a2'];
    c.cam(0, 0, 128, 128, { bolme: 1, renk: r, ince: true }); c.cam(128, 0, 128, 128, { bolme: 1, renk: r, ince: true });
    c.cam(0, 128, 128, 128, { bolme: 1, renk: r, ince: true }); c.cam(128, 128, 128, 128, { bolme: 1, renk: r, ince: true });
  },
  camKoyu: (c) => {
    c.zemin('#384a54');
    c.cam(0, 0, H, H, { bolme: 1, renk: ['#66869b', '#375665'], cerceve: '#53717d', ince: true });
  },
  camBlok: (c) => {
    c.zemin();
    if (c.gece) { if (c.isikli) { c.g.fillStyle = '#b9a57a'; c.g.fillRect(c.x0 + 24, c.y0 + 20, 208, 216); } return; }
    c.b('#dfe6e6', 24, 20, 208, 216);
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) c.b((i + j) % 2 ? '#b9cdd2' : '#c8d8db', 26 + i * 16, 22 + j * 16.4, 13, 13.4);
  },
  // SFL uç bölmeleri: tuğla üstünde beyaz ızgaralı pencere
  tuglaIzgara: (c) => { c.zemin(); c.tugla(0, 0, H, H); c.b('#fbfaf6', 60, 28, 136, 200); c.cam(66, 34, 124, 188, { bolme: 3, vasistas: 0.5 }); c.b('#fbfaf6', 66, 94, 124, 4); c.b('#fbfaf6', 66, 160, 124, 4); },
  // merdiven kulesi: sıva üstünde tuğla şerit ve baklava pencere
  baklava: (c) => { c.zemin(SIVA); c.b('#fbfaf6', 86, 0, 84, H); c.tugla(92, 0, 72, H); c.baklava(128, 128, 44); },
  baklavaTek: (c) => { c.zemin(SIVA); c.baklava(128, 128, 56); },
  kapi: (c) => {
    c.zemin(); c.b('#fbfaf6', 30, 44, 196, 212);
    c.cam(38, 52, 180, 44, { bolme: 4, ince: true }); c.cam(38, 100, 44, 156, { bolme: 1, ince: true }); c.cam(174, 100, 44, 156, { bolme: 1, ince: true });
    c.cam(86, 100, 42, 156, { bolme: 1 }); c.cam(128, 100, 42, 156, { bolme: 1 });
    c.b('#8a8f92', 122, 170, 4, 30); c.b('#8a8f92', 130, 170, 4, 30);
  },
  // sosyal merkez: beyaz kolonlar arası camlı ön, üstte tuğla kuşak
  dukkan: (c) => { c.zemin(); c.tugla(0, 0, H, 40); c.b('#fdfcf8', 0, 40, H, 8); c.cam(14, 52, H - 28, 204, { bolme: 3, vasistas: 0.2 }); },
  kafe: (c) => {
    c.zemin('#33393d'); const r: [string, string] = ['#8aa3aa', '#5d7780'];
    c.cam(4, 24, 124, 232, { bolme: 1, renk: r, cerceve: '#2b3033', ince: true, vasistas: 0.28 }); c.cam(128, 24, 124, 232, { bolme: 1, renk: r, cerceve: '#2b3033', ince: true, vasistas: 0.28 });
  },
  diger: (c) => { c.zemin(); c.cam(72, 52, 112, 110, { bolme: 2 }); },
  digerTugla: (c) => { c.zemin(); c.cam(72, 44, 112, 110, { bolme: 2 }); c.tugla(72, 162, 112, 52); },
};
const PENCERESIZ = new Set(['duz', 'siva', 'tugla']);

export type Atlas = { gunduz: THREE.CanvasTexture; gece: THREE.CanvasTexture; hucre: (stil: string, secim: number) => [number, number, number, number] };

let onbellek: Atlas | null = null;
export function cepheAtlasi(): Atlas {
  if (onbellek) return onbellek;
  const yer = new Map<string, number[]>();
  let sira = 0;
  const tuval = (boy: number) => { const c = document.createElement('canvas'); c.width = c.height = boy; return c; };
  const cg = tuval(ATLAS), cn = tuval(ATLAS / 2);
  const gg = cg.getContext('2d')!, gn = cn.getContext('2d')!;
  gg.fillStyle = BEYAZ; gg.fillRect(0, 0, ATLAS, ATLAS);
  gn.fillStyle = '#000'; gn.fillRect(0, 0, ATLAS / 2, ATLAS / 2);
  gn.scale(0.5, 0.5);
  for (const [ad, ciz] of Object.entries(STILLER)) {
    const adet = PENCERESIZ.has(ad) ? 1 : 3; // 0, 1: gece ışıklı; 2: karanlık
    const liste: number[] = [];
    for (let v = 0; v < adet; v++) {
      const no = sira++, x0 = (no % SUTUN) * HUCRE, y0 = Math.floor(no / SUTUN) * HUCRE;
      for (const [g, gece] of [[gg, false], [gn, true]] as const) {
        const c = new Cizer(g, gece, v < 2 && adet > 1);
        c.x0 = x0; c.y0 = y0; c.tohum = 97 + no * 131;
        g.save(); g.beginPath(); g.rect(x0, y0, HUCRE, HUCRE); g.clip(); ciz(c);
        if (!gece && (ad === 'bant' || ad === 'bantZemin' || ad === 'dk' || ad === 'dkZemin')) {
          const kenar = g.createLinearGradient(x0, 0, x0 + H, 0);
          kenar.addColorStop(0, 'rgba(44,35,28,0.51)');
          kenar.addColorStop(0.18, 'rgba(44,35,28,0)');
          kenar.addColorStop(0.82, 'rgba(44,35,28,0)');
          kenar.addColorStop(1, 'rgba(44,35,28,0.51)');
          g.fillStyle = kenar; g.fillRect(x0, y0, H, H);
        }
        g.restore();
      }
      liste.push(no);
    }
    yer.set(ad, liste);
  }
  if (sira > SUTUN * SUTUN) console.warn('cephe atlası doldu', sira);
  const doku = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // Kenardaki pikseli taşıyarak uzak mip seviyelerinde komşu aksların renk sızmasını azalt.
  function payBirak(t: HTMLCanvasElement, boyut: number) {
    const kopya = tuval(t.width);
    kopya.getContext('2d')!.drawImage(t, 0, 0);
    const g = t.getContext('2d')!, pay = boyut / 32;
    const dilimler = [[0, 1, 0, pay], [0, boyut, pay, boyut - 2 * pay], [boyut - 1, 1, boyut - pay, pay]];
    for (let i = 0; i < sira; i++) {
      const x = (i % SUTUN) * boyut, y = Math.floor(i / SUTUN) * boyut;
      for (const [u, w, dx, dw] of dilimler) for (const [v, h, dy, dh] of dilimler) {
        g.drawImage(kopya, x + u, y + v, w, h, x + dx, y + dy, dw, dh);
      }
    }
  }
  gn.resetTransform();
  payBirak(cg, HUCRE); payBirak(cn, HUCRE / 2);
  const pay = HUCRE / 32 / ATLAS;
  onbellek = {
    gunduz: doku(cg), gece: doku(cn),
    /** [u0, vAlt, u1, vÜst] */
    hucre: (stil, secim) => {
      const l = yer.get(stil) ?? yer.get('duz')!;
      const no = l[l.length === 1 ? 0 : secim % l.length];
      const x = no % SUTUN, y = Math.floor(no / SUTUN);
      return [x / SUTUN + pay, 1 - (y + 1) / SUTUN + pay, (x + 1) / SUTUN - pay, 1 - y / SUTUN - pay];
    },
  };
  return onbellek;
}
export const stilVar = (ad: string) => ad in STILLER;
