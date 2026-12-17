// Arazi: yükseklik ızgaraları (scripts/arazi-uret.mjs üretir) + yol / merdiven şeritlerinin yürüme yüzeyi
import ham from './veri/arazi.json';
import kampus from './veri/kampus.json';

export type Nokta3 = [number, number, number];
export type YolTuru = 'asfalt' | 'kaldirim' | 'toprak' | 'merdiven';
export interface AraziYol { tur: YolTuru; gen: number; cizgi: boolean; pts: Nokta3[] }
interface IzgaraHam { n: number; hucre: number; bas: number; veri: string }
export interface Izgara { n: number; hucre: number; bas: number; v: Float32Array }

const a = ham as unknown as {
  ic: IzgaraHam; dis: IzgaraHam; yollar: AraziYol[];
  binalar: Record<string, { zemin: number; taban: number }>;
  duzAlanlar: { i: number; y: number }[];
  meydanlar: { ad: string; kaplama: 'tugla' | 'tas'; poly: [number, number][]; y: number }[];
  /** istinat duvarı dizileri: [önX, önZ, altY, üstY, arkaX, arkaZ, arkaY] */
  duvarlar: number[][][];
  kapiY: number[];
};

function coz(g: IzgaraHam): Izgara {
  const ikili = atob(g.veri);
  const bayt = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) bayt[i] = ikili.charCodeAt(i);
  const d = new Int16Array(bayt.buffer);
  const v = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) v[i] = d[i] / 100;
  return { n: g.n, hucre: g.hucre, bas: g.bas, v };
}
export const icIzgara = coz(a.ic);
export const disIzgara = coz(a.dis);
export const IC_YARI = -icIzgara.bas;
export const DIS_YARI = -disIzgara.bas;
export const DENIZ_Y = 0.35;

/** Izgaradan yükseklik; çizilen üçgenlerle birebir aynı */
function al(g: Izgara, x: number, z: number) {
  const gx = (x - g.bas) / g.hucre, gz = (z - g.bas) / g.hucre;
  const ix = Math.max(0, Math.min(g.n - 2, Math.floor(gx))), iz = Math.max(0, Math.min(g.n - 2, Math.floor(gz)));
  const fx = Math.max(0, Math.min(1, gx - ix)), fz = Math.max(0, Math.min(1, gz - iz));
  const i = iz * g.n + ix;
  const p = g.v[i], q = g.v[i + 1], r = g.v[i + g.n], s = g.v[i + g.n + 1];
  return fx + fz <= 1 ? p + (q - p) * fx + (r - p) * fz : s + (r - s) * (1 - fx) + (q - s) * (1 - fz);
}
/** Çıplak arazi yüksekliği */
export const yerY = (x: number, z: number) => (Math.abs(x) <= IC_YARI && Math.abs(z) <= IC_YARI ? al(icIzgara, x, z) : al(disIzgara, x, z));

export const araziYollar = a.yollar;
export const binaZemin = a.binalar;
export const duzAlanlar = a.duzAlanlar;
export const meydanlar = a.meydanlar;
// DK kuzey merdiveni ile istinat duvarı aynı sınırda biter.
// Son kesitin 2,52 metresi kapının ve yaklaşma yolunun üstüne taşıyordu.
export const istinat = a.duvarlar.map(d=>{
  const u=d[d.length-1];
  return u&&Math.hypot(u[0]-74.49,u[1]+17.76)<.12 ? d.slice(0,-1) : d;
});
export const dkKuzey = {
  x:74.5, z:-18.22, yari:2.14, adet:12, adim:.5,
  y:a.binalar['1004670892'].zemin+.04, riht:.142
};
// Merdiven altında kalan yükseklik örnekleri taşın üstüne çıkmasın.
for(let x=72;x<=78;x+=3){
  const {v,n,bas,hucre}=icIzgara;
  const i=(-21-bas)/hucre*n+(x-bas)/hucre;
  v[i]=Math.min(v[i],dkKuzey.y+.60);
}
export const kapiY = a.kapiY;

// Düz döşeme, avludan aşağı inen yolları örtmeden havuzların çevresinde kalır.
meydanlar[0].poly = [[121,153],[184,151],[186,177],[171,181],[169,191.5],[156,192],[124,191]];
meydanlar[2].poly = [[56.6,76],[84,79.5],[84,90],[70,90],[57,91]];
// Kafe merdiveninin yanındaki bağlantı son sahanlıkta aynı yüksekliğe gelir.
const kafe = a.yollar[103].pts;
kafe[kafe.length-2][2] = 35.04;

// DK'nin güneyindeki tuğla kaldırım caddeyle aynı eğimdedir. Yamaçtan gelen
// yükseklik örneğini burada kullanmak, yolun önüne 2 m yüksekliğinde set koyuyordu.
const dkYol = [...a.yollar[62].pts, ...a.yollar[14].pts].filter(([x])=>x<112).sort((p,q)=>p[0]-q[0]);
function dkKot(x: number) {
  const i = Math.max(1, dkYol.findIndex(p => p[0] >= x));
  const p = dkYol[i-1], q = dkYol[i], t = Math.max(0,Math.min(1,(x-p[0]) / (q[0]-p[0] || 1)));
  return [p[1]+(q[1]-p[1])*t, p[2]+(q[2]-p[2])*t];
}
for (const no of [166,167]) {
  const yol = a.yollar[no];
  yol.gen = 4.2;
  const sol = no === 166;
  const xs = [...new Set(dkYol.map(p=>p[0]))].filter(x=>sol ? x>=36 && x<68.41 : x>69 && x<=101);
  yol.pts = [68.41,...(sol?xs.reverse():xs)].map(x=>{
    const [z,y] = dkKot(x);
    return [x,z-5.05,y+0.114];
  });
}
const bag = a.yollar[132].pts;
bag[bag.length - 1] = [...a.yollar[166].pts[0]];

// Karşılıklı iki merdiven tek bir sahanlığa açılıyor. Yakın iki yaya çizgisini
// farklı eğimlerle örneklemek ortalarında basamak şeklinde bir yarık bırakıyordu.
const sahanlik = a.yollar[86].pts;
for (const no of [86,88]) {
  for (const p of a.yollar[no].pts) {
    const t = (p[0]-63.4)/14.3;
    p[2] = 43.58 - t*0.09;
  }
}
for (const [i, j] of [[87,sahanlik.length-1],[89,0],[173,0]]) a.yollar[i].pts[0][2]=sahanlik[j][2];
for (let x = 33; x <= 105; x += icIzgara.hucre) {
  const [orta,y] = dkKot(x);
  for (let z = 24; z <= orta - 1; z += icIzgara.hucre) {
    const { v, n, hucre, bas } = icIzgara;
    const j = Math.round((z-bas)/hucre)*n + Math.round((x-bas)/hucre);
    v[j] = Math.min(v[j],y-0.035);
  }
}

// DK ile alt fakülte yolunu ayıran duvarın OSM hattı. Batı ucunda araziye
// gömülür, doğu ucunda merdiven sahanlığına kadar pay bırakır.
const hat = kampus.duvarlar[0].pts;
const cephe: number[][] = [];
for (let j = 1; j < hat.length; j++) {
  const [ax, az] = hat[j-1], [bx,bz] = hat[j];
  if (ax < -3 || bx > 66 || bx <= ax) continue;
  const adet = Math.ceil(bx-ax);
  for (let k = 0; k <= adet; k++) {
    const x = ax + (bx-ax) * k / adet;
    if (x > 57 || (k === 0 && cephe.length)) continue;
    const z = az + (bz-az) * k / adet;
    const arka = Math.max(40, z-7.8), ay = yerY(x,arka);
    const alt = yerY(x,z+2)-0.52;
    const tepe = Math.min(ay, alt + 1.45 + Math.min(3.25, (x+3)*0.16));
    cephe.push([x,z,alt,tepe,x,arka,ay-0.03]);
  }
}
if (cephe.length > 1) istinat.push(cephe);
export const fakulteDuvari = cephe;

// Sahanın son üçgenleri, kaba yükseklik ızgarasında komşu yamaçtan etkilenebiliyor.
// Sınıra değen hücreleri de temizle. Çizim ve yürüme aynı düz yüzeyi paylaşır.
const duzZeminler = duzAlanlar.filter(({i}) => i !== 8).map(({ i, y }) => {
  const { poly, tur } = kampus.alanlar[i];
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), x1 = Math.max(...xs), z1 = Math.max(...zs);
  const icinde = (x: number, z: number, pay = 0) => {
    if (x < x0 - pay || z < z0 - pay || x > x1 + pay || z > z1 + pay) return false;
    let ic = false;
    for (let j = 0, k = poly.length - 1; j < poly.length; k = j++) {
      const [ax, az] = poly[j], [bx, bz] = poly[k];
      const dx = bx - ax, dz = bz - az;
      if ((az > z) !== (bz > z) && x < ax + dx * (z - az) / dz) ic = !ic;
      if (pay) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= pay) return true;
      }
    }
    return ic;
  };
  const { v, n, hucre, bas } = icIzgara;
  for (let iz = Math.floor((z0 - bas) / hucre) - 1; iz <= Math.ceil((z1 - bas) / hucre) + 1; iz++) {
    for (let ix = Math.floor((x0 - bas) / hucre) - 1; ix <= Math.ceil((x1 - bas) / hucre) + 1; ix++) {
      if (icinde(bas + ix * hucre, bas + iz * hucre, tur === 'su' && i !== 34 ? hucre * 0.58 : hucre * Math.SQRT2)) {
        const j = iz * n + ix;
        v[j] = Math.min(v[j], y - 0.06);
      }
    }
  }
  return { icinde, ust: tur === 'su' ? y - 0.03 : y + 0.05 };
});

/** Şeritlerin araziden ne kadar yukarıda çizildiği (yürüme yüzeyi de bu kadar yukarıda) */
export const KALDIR: Record<YolTuru, number> = { asfalt: 0.05, toprak: 0.04, kaldirim: 0.09, merdiven: 0.02 };

// Avlu döşemesi yaya şeritleriyle çakışmasın.
function avlu(x:number, z:number) {
  for (const m of meydanlar) {
    let ic = false;
    for (let i=0,j=m.poly.length-1; i<m.poly.length; j=i++) {
      const [ax,az]=m.poly[i], [bx,bz]=m.poly[j];
      if ((az>z)!==(bz>z) && x<ax+(bx-ax)*(z-az)/(bz-az)) ic=!ic;
    }
    if (ic) return m;
  }
}
for (const y of a.yollar) if (y.tur==='kaldirim') for (const p of y.pts) {
  const m=avlu(p[0],p[1]);
  if (m && Math.abs(m.y-p[2])<0.65) p[2]=m.y-0.14;
}

// ---------- şerit araması ----------
const H = 10;
const hucreler = new Map<number, number[]>();
const P: number[] = []; // parça başına: ax, az, ay, bx, bz, by, yarıGenişlik, yolNo
const AL = 8;
const anahtar = (ix: number, iz: number) => (ix + 512) * 4096 + (iz + 512);
let ekNo = araziYollar.length;
/** Yürünebilir bir şerit ekle (ör. koridor döşemesi); yükseklikler yüzeyin kendisidir */
export function seritEkle(pts: Nokta3[], gen: number, kaldir = 0, yolNo = ekNo++) {
  const hw = gen / 2, k = kaldir;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    const no = P.length / AL;
    P.push(p[0], p[1], p[2] + k, q[0], q[1], q[2] + k, hw, yolNo);
    for (let ix = Math.floor((Math.min(p[0], q[0]) - hw) / H); ix <= Math.floor((Math.max(p[0], q[0]) + hw) / H); ix++)
      for (let iz = Math.floor((Math.min(p[1], q[1]) - hw) / H); iz <= Math.floor((Math.max(p[1], q[1]) + hw) / H); iz++) {
        const an = anahtar(ix, iz);
        let l = hucreler.get(an);
        if (!l) hucreler.set(an, (l = []));
        l.push(no);
      }
  }
}
araziYollar.forEach((y, yolNo) => seritEkle(y.pts, y.gen, KALDIR[y.tur], yolNo));

/** Bir şeritte en yakın parçanın, kavşakta görünen en üst şeridin kotu.
 * Ardışık parçaların yuvarlak uçları eğimli yolda basamak oluşturmamalı. */
export function seritY(x: number, z: number, haric = -1, pay = 0): number {
  const l = hucreler.get(anahtar(Math.floor(x / H), Math.floor(z / H)));
  if (!l) return NaN;
  let h = NaN, yol = -1, en = Infinity, yerel = NaN;
  for (const no of l) {
    const o = no * AL;
    if (P[o + 7] === haric) continue;
    const ax = P[o], az = P[o + 1], dx = P[o + 3] - ax, dz = P[o + 4] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d > P[o + 6] + pay) continue;
    if (yol !== P[o+7]) {
      if (Number.isFinite(yerel) && !(yerel <= h)) h = yerel;
      yol = P[o+7]; en = Infinity;
    }
    if (d < en) { en = d; yerel = P[o + 2] + (P[o + 5] - P[o + 2]) * t; }
  }
  return yerel <= h ? h : yerel;
}

// Kotlar yolun ortasında ve iki kenarında ölçülür. Bir arazi üçgeni döşemeyi
// deliyorsa yalnız o üçgenin köşelerini gereken miktar kadar alçalt.
function yolAltiniDuzelt() {
  const { v, n, hucre, bas } = icIzgara;
  for (const yol of araziYollar) {
    if (yol.tur !== 'asfalt' || yol.cizgi) continue;
    for (let i = 1; i < yol.pts.length; i++) {
      const [x,z] = yol.pts[i-1], [a,b] = yol.pts[i];
      const dx = a-x, dz = b-z, boy = Math.hypot(dx,dz);
      if (boy<0.01 || Math.abs(x)>280 || Math.abs(z)>290) continue;
      const adet = Math.ceil(boy/0.6);
      for (let j=0; j<=adet; j++) for (let k=-5; k<=5; k++) {
        const d = yol.gen * k * 0.098 / boy;
        const px = x + dx*j/adet - dz*d, pz = z + dz*j/adet + dx*d;
        const fark = yerY(px,pz) - seritY(px,pz);
        if (!(fark>0.002)) continue;
        const gx = (px-bas)/hucre, gz = (pz-bas)/hucre, ix = Math.floor(gx), iz = Math.floor(gz);
        const id = iz*n + ix, pay = Math.min(fark+0.024,0.36);
        v[id+1] -= pay; v[id+n] -= pay;
        v[gx-ix+gz-iz<=1 ? id : id+n+1] -= pay;
      }
    }
  }
}
yolAltiniDuzelt();

/** Yürünen yüzeyin yüksekliği: yol / kaldırım / merdiven şeridi, yoksa arazi */
/** İçine girilebilen binaların düz döşemeleri: yürüme yüksekliği bunlarda her şeyden önce gelir. */
const icZeminler: { icinde: (x: number, z: number) => boolean; ust: number | ((x: number, z: number) => number) }[] = [];
/** Bina içi döşeme ya da basamak: icinde(x, z) doğruysa yükseklik ust (sabit ya da x, z'ye göre) olur. */
export function icZeminEkle(icinde: (x: number, z: number) => boolean, ust: number | ((x: number, z: number) => number)) { icZeminler.push({ icinde, ust }); }

export function yuk(x: number, z: number): number {
  const mK=dkKuzey;
  if (Math.abs(x-mK.x)<mK.yari && z>=mK.z-mK.adet*mK.adim && z<-15.34){
    const basamak=Math.min(mK.adet, Math.max(0,Math.ceil((mK.z-z)/mK.adim)));
    return mK.y+basamak*mK.riht;
  }
  for (const d of icZeminler) if (d.icinde(x, z)) return typeof d.ust === 'number' ? d.ust : d.ust(x, z);
  const s = seritY(x, z);
  for (const d of duzZeminler) if (d.icinde(x, z)) return d.ust;
  const y = Number.isNaN(s) ? yerY(x, z) : s;
  if (z < 75 || x < -35 || x > 191 || z > 199) return y;
  const m = avlu(x,z);
  return m ? Math.max(y,m.y+0.03) : y;
}
