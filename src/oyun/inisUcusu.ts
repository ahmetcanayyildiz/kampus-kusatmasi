// Uzay mekiğinin uçuşu: önce kampüse saldırı turu (0..SALDIRI_SURESI), ardından nizamiyenin önüne iniş.
// Her şey zamanın işlevidir: aynı t her zaman aynı konumu verir. Vuruş planı saldiri.ts'te.
import { Euler, MathUtils, Vector3 } from 'three';
import { yuk } from '../arazi';
import { nizamiye, nizamiyeNokta, nizamiyeYon } from '../veri';

/** Saldırı turunun süresi (sn). Müziğin ölçüleri ve kamera kesmeleri buna göredir (inisMuzigi.ts, inisKamerasi.ts). */
export const SALDIRI_SURESI = 15.5;
/** Sahnenin toplam süresi */
export const INIS_SURESI = SALDIRI_SURESI + 9.2;
/** Ayakların yere değdiği an; iniş bölümünün başından ölçülür */
export const TEMAS_ANI = 7.25;
/** Havanın kararma süresi; kamera kesmesine denk gelir */
export const KARARMA_SURESI = 5.5;
export const GEMI_AYAKLARI = [
  { x: -5.4, y: -3.3, z: -5.2 },
  { x: 5.4, y: -3.3, z: -5.2 },
  { x: 0, y: -3.3, z: 6.4 },
] as const;

// Yolun üst tarafındaki açıklık. Geminin oturduğu düzlemi üç ayak belirler.
const [iniX, iniZ] = nizamiyeNokta(54.5, 22);
const yon = nizamiyeYon + Math.PI + 0.55;
function inisDuzlemi() {
  const egim = new Euler(0, yon, 0, 'YXZ');
  const ayak = new Vector3();
  let merkezY = 0;
  // Yatış açısı ayakların zemine izdüşümünü de değiştirir.
  for (let i = 0; i < 4; i++) {
    const [sol, sag, on] = GEMI_AYAKLARI.map(({ x, y, z }) => {
      ayak.set(x, y, z).applyEuler(egim);
      return yuk(iniX + ayak.x, iniZ + ayak.z) - ayak.y;
    });
    const arka = (sol + sag) / 2;
    const fark = (on - arka) / (GEMI_AYAKLARI[2].z - GEMI_AYAKLARI[0].z);
    merkezY = on - fark * GEMI_AYAKLARI[2].z;
    egim.x -= Math.atan(fark);
    egim.z += Math.atan((sag - sol) / (GEMI_AYAKLARI[1].x - GEMI_AYAKLARI[0].x));
  }
  return { merkez: new Vector3(iniX, merkezY, iniZ), egim };
}

export const inisYeri = inisDuzlemi();
export const gemiKonumu = new Vector3();
export const gemiDonusu = new Euler(0, 0, 0, 'YXZ');
const { smoothstep, smootherstep, lerp, clamp } = MathUtils;
const [IX, IZ] = nizamiye.ic;

/** Nizamiye eksenine göre dünya noktası: u içeri doğru, v yana, h iniş düzleminden yukarı. */
export const sahneNokta = (u: number, v: number, h: number, c = new Vector3()) =>
  c.set(nizamiye.x + IX * u + IZ * v, inisYeri.merkez.y + h, nizamiye.z + IZ * u - IX * v);

/** İniş. Yatay hız frenle sıfıra iner. Son yaklaşmada itki düşey hızı keser. */
function inis(t: number, yer: Vector3, donus: Euler) {
  const fren = smootherstep(t, 2.2, 5.45);
  const kalan = Math.max(0, 1 - t / 5.6);
  const ileri = 116 * kalan * kalan;
  const yan = -51 * kalan * kalan * kalan + Math.sin(Math.PI * kalan) ** 2 * 7;
  const alcalma = smoothstep(t, 5.3, TEMAS_ANI);
  const yukseklik = 80 * kalan * kalan + 9.5 * (1 - alcalma);
  const temas = Math.max(0, t - TEMAS_ANI);
  const esneme = 0.15 * Math.sin(temas * 13) * Math.exp(-temas * 5);
  yer.set(iniX + IX * ileri + IZ * yan, inisYeri.merkez.y + yukseklik - esneme, iniZ + IZ * ileri - IX * yan);
  const otur = smoothstep(t, 4.8, TEMAS_ANI);
  const burun = 0.22 * (1 - fren) - 0.145 * Math.sin(Math.PI * fren);
  const yatis = -0.34 * Math.sin(Math.PI * smoothstep(t, 0, 4.85));
  donus.set(lerp(burun, inisYeri.egim.x, otur) + esneme * 0.13,
    yon - 1.05 * (1 - smootherstep(t, 0.35, 5.4)), lerp(yatis, inisYeri.egim.z, otur));
}

// Saldırı turu: [saniye, u, v, yükseklik]. Nizamiyenin arkasından gelir, fakültelerin üstünden geçer,
// kampüsün ucunda döner, Turuncu yurtların üstünden geri gelip inişe bağlanır.
const YOL: [number, number, number, number][] = [
  [0, -430, -95, 190], [1.6, -215, -34, 92], [3, -30, -6, 50], [4.2, 95, 8, 47], [5.5, 205, 34, 56], [7, 330, 88, 66],
  [8.6, 428, 68, 92], [10.2, 432, -28, 98], [11.7, 356, -62, 84], [13.6, 250, -56, 88],
];
const noktalar = YOL.map(([, u, v, h]) => sahneNokta(u, v, h)), anlar = YOL.map((y) => y[0]);
// son nokta ve hızı, iniş uçuşunun başlangıcıyla birebir aynı
const sonNokta = new Vector3(), sonHiz = new Vector3();
inis(0, sonNokta, gemiDonusu); inis(0.02, sonHiz, gemiDonusu);
sonHiz.sub(sonNokta).divideScalar(0.02);
noktalar.push(sonNokta); anlar.push(SALDIRI_SURESI);
const hizlar = noktalar.map((p, i) => {
  if (i === noktalar.length - 1) return sonHiz;
  const a = Math.max(0, i - 1);
  return new Vector3().subVectors(noktalar[i + 1], noktalar[a]).divideScalar(anlar[i + 1] - anlar[a]);
});

function saldiriKonumu(t: number, c: Vector3) {
  t = clamp(t, 0, SALDIRI_SURESI);
  let i = 0;
  while (i < anlar.length - 2 && t > anlar[i + 1]) i++;
  const h = anlar[i + 1] - anlar[i], s = (t - anlar[i]) / h, s2 = s * s, s3 = s2 * s;
  return c.set(0, 0, 0)
    .addScaledVector(noktalar[i], 2 * s3 - 3 * s2 + 1).addScaledVector(hizlar[i], (s3 - 2 * s2 + s) * h)
    .addScaledVector(noktalar[i + 1], 3 * s2 - 2 * s3).addScaledVector(hizlar[i + 1], (s3 - s2) * h);
}

const _a = new Vector3(), _b = new Vector3(), _e = new Euler(), _s = new Vector3();
const aciFarki = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Geminin t anındaki yeri ve duruşu (sahnenin başından ölçülen saniye). */
export function gemiUcusu(t: number, yer: Vector3, donus: Euler) {
  if (t >= SALDIRI_SURESI) { inis(t - SALDIRI_SURESI, yer, donus); return; }
  const D = 0.2;
  const t0 = Math.max(0, t - D), t1 = Math.min(SALDIRI_SURESI, t + D);
  saldiriKonumu(t, yer);
  _a.copy(yer).sub(saldiriKonumu(t0, _s)).divideScalar(Math.max(0.01, t - t0));
  saldiriKonumu(t1, _b).sub(yer).divideScalar(Math.max(0.01, t1 - t));
  if (t - t0 < 0.02) _a.copy(_b);
  if (t1 - t < 0.02) _b.copy(_a);
  const vx = _a.x + _b.x, vy = _a.y + _b.y, vz = _a.z + _b.z;
  const bas = Math.atan2(vx, vz);
  const yanal = ((_b.x - _a.x) * Math.cos(bas) - (_b.z - _a.z) * Math.sin(bas)) / D;
  donus.set(Math.atan2(-vy, Math.hypot(vx, vz)) * 0.8, bas, clamp(-yanal / 60, -0.95, 0.95));
  const bag = smoothstep(t, SALDIRI_SURESI - 1.7, SALDIRI_SURESI);
  if (bag > 0) {
    inis(0, _s, _e);
    donus.set(lerp(donus.x, _e.x, bag), donus.y + aciFarki(donus.y, _e.y) * bag, lerp(donus.z, _e.z, bag));
  }
}
