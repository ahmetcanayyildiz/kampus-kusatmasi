// Mekiğin saldırı planı: hangi binaya ne zaman ateş eder, mermi nereye varır, ana ışın nereyi tarar.
// Çizim src/dunya/SaldiriEfektleri.tsx, sesler ve sarsıntı acilDurum.ts. Yalnızca binalar hedeftir, insan yoktur.
import { Euler, Vector3 } from 'three';
import { yuk } from '../arazi';
import { binaBul, icinde, katiBinalar, type Bina } from '../veri';
import { gemiUcusu, sahneNokta } from './inisUcusu';

export interface Mermi { t: number; varis: number; a: Vector3; b: Vector3 }
/** Patlama. nx, nz: duvarın dışa bakan yönü (çatıda 0, 0). */
export interface Isabet { t: number; x: number; y: number; z: number; nx: number; nz: number; boyut: number }
/** Saldırıdan sonra da yanan yerler */
export interface Yangin { t: number; x: number; y: number; z: number; boyut: number }

const MERMI_HIZI = 330;
export const mermiler: Mermi[] = [];
export const isabetler: Isabet[] = [];
export const yanginlar: Yangin[] = [];

let tohum = 71;
const r = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yer = new Vector3(), donus = new Euler(0, 0, 0, 'YXZ');

/** Binanın, gemiye en çok bakan uzun cephesi: iki ucu ve dışa bakan yönü. */
function bakanCephe(b: Bina, a: Vector3) {
  let en = 0, sonuc: null | { x0: number; z0: number; x1: number; z1: number; nx: number; nz: number } = null;
  for (let i = 0; i < b.poly.length; i++) {
    const [x0, z0] = b.poly[i], [x1, z1] = b.poly[(i + 1) % b.poly.length], l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 4) continue;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    let nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    if (icinde(mx + nx * 0.5, mz + nz * 0.5, b.poly)) { nx = -nx; nz = -nz; }
    const puan = l * (((a.x - mx) * nx + (a.z - mz) * nz) / Math.hypot(a.x - mx, a.z - mz));
    if (puan > en) { en = puan; sonuc = { x0, z0, x1, z1, nx, nz }; }
  }
  return sonuc;
}

/** Yaylım ateşi: mermiler cephe boyunca yürür, sonuncusu büyük patlar ve üstündeki çatı tutuşur. */
function yayilim(t: number, adet: number, etiket: string, yangin: number) {
  const b = binaBul(etiket);
  if (!b) return;
  gemiUcusu(t, yer, donus);
  const c = bakanCephe(b, yer);
  if (!c) return;
  const ters = r() < 0.5;
  for (let i = 0; i < adet; i++) {
    const at = t + i * 0.15, son = i === adet - 1;
    gemiUcusu(at, yer, donus);
    const a = new Vector3((i % 2 ? 1 : -1) * 3.4, -1.3, 9).applyEuler(donus).add(yer);
    let k = 0.16 + (0.68 * (i + 0.2 + r() * 0.6)) / adet;
    if (ters) k = 1 - k;
    const bitis = new Vector3(c.x0 + (c.x1 - c.x0) * k, b.zemin + b.yukseklik * (son ? 0.72 : 0.35 + r() * 0.4), c.z0 + (c.z1 - c.z0) * k);
    const varis = at + a.distanceTo(bitis) / MERMI_HIZI;
    mermiler.push({ t: at, varis, a, b: bitis });
    isabetler.push({ t: varis, x: bitis.x, y: bitis.y, z: bitis.z, nx: c.nx, nz: c.nz, boyut: son ? 1.7 : 0.9 + r() * 0.25 });
    if (son) yanginlar.push({ t: varis, x: bitis.x - c.nx * 3.5, y: b.zemin + b.yukseklik + 1.2, z: bitis.z - c.nz * 3.5, boyut: yangin });
  }
}
/** Nizamiyenin kuzey kanadının çatısı: kulübe ve görevli öteki yanda kalır. */
function kapiyaAtis(t: number) {
  for (let i = 0; i < 2; i++) {
    const at = t + i * 0.16;
    gemiUcusu(at, yer, donus);
    const a = new Vector3((i % 2 ? 1 : -1) * 3.4, -1.3, 9).applyEuler(donus).add(yer);
    const b = sahneNokta(5.5 + i, 10.4 - i * 1.5, 0);
    b.y = yuk(...([sahneNokta(5.5, 0, 0).x, sahneNokta(5.5, 0, 0).z] as [number, number])) + 7.6;
    const varis = at + a.distanceTo(b) / MERMI_HIZI;
    mermiler.push({ t: at, varis, a, b });
    isabetler.push({ t: varis, x: b.x, y: b.y, z: b.z, nx: 0, nz: 0, boyut: i ? 1.25 : 0.8 });
    if (i) yanginlar.push({ t: varis, x: b.x, y: b.y, z: b.z, boyut: 1.3 });
  }
}

kapiyaAtis(2.35);
yayilim(3.65, 4, 'DMF', 2.3);
yayilim(4.45, 4, 'LMF', 2);
yayilim(5.75, 5, 'AMF', 2.4);
yayilim(6.95, 3, 'SFL', 1.4);
yayilim(9.6, 3, 'YEMEK', 1.3);
yayilim(10.35, 3, 'TURUNCU F', 1.5);

/** Ana ışın: geri dönüşte Turuncu yurtların çatılarını tarar. */
export const ISIN = { bas: 11.9, son: 14.3 };
const isinYolu = ['TURUNCU E', 'TURUNCU D', 'TURUNCU C', 'TURUNCU B'].flatMap((e) => { const b = binaBul(e); return b ? [b.merkez] : []; });
/** Noktanın üstündeki çatı ya da zemin yüksekliği */
const ustY = (x: number, z: number) => {
  for (const b of katiBinalar) if (icinde(x, z, b.poly)) return b.zemin + b.yukseklik + 0.8;
  return yuk(x, z);
};
export function isinUcu(t: number, c: Vector3) {
  const s = Math.min(0.9999, Math.max(0, (t - ISIN.bas) / (ISIN.son - ISIN.bas))) * (isinYolu.length - 1);
  const i = Math.floor(s), [x0, z0] = isinYolu[i], [x1, z1] = isinYolu[i + 1];
  c.set(x0 + (x1 - x0) * (s - i), 0, z0 + (z1 - z0) * (s - i));
  c.y = ustY(c.x, c.z);
  return c;
}
for (let i = 0; i < 9; i++) {
  const t = ISIN.bas + 0.1 + i * 0.27, c = isinUcu(t, new Vector3()), cati = c.y > yuk(c.x, c.z) + 3;
  isabetler.push({ t, x: c.x, y: c.y, z: c.z, nx: 0, nz: 0, boyut: i % 2 ? 1.05 : 1.4 });
  if (cati && i % 2 === 0) yanginlar.push({ t, x: c.x, y: c.y, z: c.z, boyut: 1.3 });
}
isabetler.sort((a, b) => a.t - b.t);
