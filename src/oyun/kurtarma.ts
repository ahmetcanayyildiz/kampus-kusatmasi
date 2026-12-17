// "Okulu Kurtar" görevinin durum makinesi: hangi bölümdeyiz, sıradaki hedef, kontrol noktası, final zaman çizelgesi.
// Yazılar ve dalgalar src/icerik/okuluKurtar.ts dosyasından gelir. Çatışma tarafı src/catisma/gorevSavasi.ts (kaynaklar,
// komutan), çizim src/dunya/EnerjiKaynaklari.tsx ve MekikIci.tsx, arayüz src/arayuz/KurtarmaArayuzu.tsx.
// Yalnızca hikâye modunda çalışır. Denetim her karede `kurtarmaAdimi` çağırır.
import { create } from 'zustand';
import { MathUtils, Vector3 } from 'three';
import { icZeminEkle, yuk } from '../arazi';
import { oyun, useArayuz } from '../durum';
import { okuluKurtar as G } from '../icerik/okuluKurtar';
import { yerBul } from '../veri';
import { catismaOlaylari } from '../catisma/baglanti';
import { carpisma } from './carpisma';
import { girdiTemizle } from './girdi';
import { gorevMuzigi, muzigiKes, muzikleriHazirla } from './gorevMuzigi';
import { gemiKonumu, INIS_SURESI, inisYeri } from './inisUcusu';
import { basariSesi, mesajSesi, patlamaSesi, sesGece } from './ses';
import { mesajKapat, mesajOku } from './telefonGecis';

export type Bolum = 'yok' | 'mesaj' | 'kaynak' | 'mekik' | 'komutan' | 'final' | 'bitti';

/** Mekiğin içi: haritanın boş bir köşesinde, yerden yüksekte kurulu oda (merkez, taban yüksekliği, yarıçap). */
export const KOMUTA = { x: -200, y: 300, z: 500, r: 15 };

/** Gemi ekseninden (x sağ, y yukarı, z burun) dünyaya */
export const gemiNokta = (x: number, y: number, z: number) => new Vector3(x, y, z).applyEuler(inisYeri.egim).add(inisYeri.merkez);
/** Rampanın yerdeki ucu (geminin arkası) */
export const RAMPA = gemiNokta(0, 0, -16.5);
RAMPA.y = yuk(RAMPA.x, RAMPA.z);
/** Patlamadan sonra oyuncunun düştüğü yer */
const DUSUS: [number, number] = [-84, 12];

export const kaynaklar = G.kaynaklar.map((k) => {
  const [x, z] = yerBul(k.yer);
  return { k, x, y: yuk(x, z), z, can: 1, kalkan: 1, kirik: false, kirilmaT: 0 };
});

/** Her karede değişen değerler */
export const kurtarma = {
  bolum: 'yok' as Bolum,
  /** sıradaki kaynağın numarası (0..2) */
  kaynak: 0,
  t: 0,
  icerde: false,
  gemiYok: false,
  /** mekiğin kalkanı: 1 tam, kaynaklar kırıldıkça zayıflar, 0 yok */
  kalkan: 1,
  kontrol: { x: 0, z: 0, yaw: 0 },
  /** finalin saati; -1: başlamadı */
  finalT: -1,
  /** 0 gece, 1 gündüz: finalde gökyüzü */
  gunduz: 0,
  /** yangınların gücü */
  yangin: 1,
  patlamaIsigi: 0,
  sarsinti: 0,
};

interface Ekran {
  bolum: Bolum; kaynak: number; yazi: string;
  mesaj: null | { n: number; soz: string };
  ekran: 'yok' | 'transkript' | 'damga' | 'karanlik' | 'yazi1' | 'yazi2' | 'son';
  flas: null | { n: number; renk: string; ani: boolean };
  icerde: boolean;
}
export const useKurtarma = create<Ekran>(() => ({ bolum: 'yok', kaynak: 0, yazi: '', mesaj: null, ekran: 'yok', flas: null, icerde: false }));
const yaz = (p: Partial<Ekran>) => useKurtarma.setState(p);

/** Görev sürüyor mu (kontrol noktası, R tuşu ve devriyeler buna bakar) */
export const gorevde = () => kurtarma.bolum !== 'yok' && kurtarma.bolum !== 'bitti';
/** Oyuncu girdisi tamamen kapalı: final */
export const finalde = () => kurtarma.finalT >= 0;

// mekiğin içi: zemin ve duvarlar yalnızca oyuncu içerideyken vardır
icZeminEkle((x, z) => kurtarma.icerde && Math.hypot(x - KOMUTA.x, z - KOMUTA.z) < KOMUTA.r + 8, KOMUTA.y);
const oda = carpisma.yeniOda();
/** Odadaki dört sütun: siper olur */
export const SUTUNLAR = [45, 135, 225, 315].map((a) => [KOMUTA.x + Math.cos(MathUtils.degToRad(a)) * 9.2, KOMUTA.z + Math.sin(MathUtils.degToRad(a)) * 9.2] as const);
for (let i = 0; i < 24; i++) {
  const p = (k: number) => [KOMUTA.x + Math.cos((k / 24) * Math.PI * 2) * KOMUTA.r, KOMUTA.z + Math.sin((k / 24) * Math.PI * 2) * KOMUTA.r] as const;
  const [ax, az] = p(i), [bx, bz] = p(i + 1);
  oda.ekleParca(ax, az, bx, bz, KOMUTA.y + 9);
}
for (const [x, z] of SUTUNLAR) for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2, b = ((i + 1) / 6) * Math.PI * 2, r = 0.85;
  oda.ekleParca(x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r, KOMUTA.y + 9);
}

// ---------------- yardımcılar ----------------
/** Mesaj simgesindeki baş harfler: "Şahin Hoca" → "ŞH" */
export const harfler = (ad: string) => ad.split(' ').map((k) => k[0]).join('');
let sayac = 0;
/** Kısa zamanlayıcı: kurtarma saatiyle ilerler (oyun durunca o da durur) */
let sonra: { t: number; f: () => void }[] = [];

/** Köşede çıkan telefon bildirimi; savaşı durdurmaz. */
export function bildir(soz: string | undefined, sure = 6) {
  if (!soz) return;
  const n = ++sayac;
  yaz({ mesaj: { n, soz } });
  mesajSesi();
  sonra.push({ t: sure, f: () => { if (useKurtarma.getState().mesaj?.n === n) yaz({ mesaj: null }); } });
}
/** Ekran parlaması. ani: bir anda açılıp söner; değilse 0,4 saniyede dolar (arkasında yer değiştirilir). */
export function flas(renk = '#eafff2', ani = false) { yaz({ flas: { n: ++sayac, renk, ani } }); }

export function oyuncuyuKoy(x: number, z: number, yaw: number) {
  const zy = yuk(x, z);
  Object.assign(oyun.oyuncu, { x, z, zy, y: 0, vy: 0, hiz: 0, yerde: true, yon: yaw });
  Object.assign(oyun.kamera, { yaw, pitch: 0, zemin: zy });
}
function kontrolKaydet() {
  const o = oyun.oyuncu;
  Object.assign(kurtarma.kontrol, { x: o.x, z: o.z, yaw: oyun.kamera.yaw });
}
function bolumeGec(b: Bolum, yazi = '') {
  kurtarma.bolum = b; kurtarma.t = 0;
  yaz({ bolum: b, kaynak: kurtarma.kaynak, yazi });
}
function iceriAl(icerde: boolean) {
  kurtarma.icerde = icerde;
  carpisma.oda = icerde ? oda : null;
  yaz({ icerde });
}

// ---------------- bölümler ----------------
function kaynagaGec(i: number) {
  kurtarma.kaynak = i;
  const k = kaynaklar[i];
  oyun.hedef = { x: k.x, z: k.z };
  bolumeGec('kaynak', k.k.yazi);
}
function mekigeGec() {
  kurtarma.kaynak = kaynaklar.length;
  oyun.hedef = { x: RAMPA.x, z: RAMPA.z };
  bolumeGec('mekik', G.mekikYazisi);
}
function iceriGir() {
  flas();
  girdiTemizle();
  kurtarma.t = -99; // ikinci kez tetiklenmesin
  sonra.push({ t: 0.4, f: komutanaGec });
}
/** İçeride oyuncunun durduğu yer: kapının önü, komutana dönük */
export const KAPI_YERI = { x: KOMUTA.x, z: KOMUTA.z + 11.5, yaw: Math.PI };
function komutanaGec() {
  iceriAl(true);
  oyun.hedef = null;
  oyuncuyuKoy(KAPI_YERI.x, KAPI_YERI.z, KAPI_YERI.yaw);
  Object.assign(kurtarma.kontrol, KAPI_YERI);
  bolumeGec('komutan', G.komutan.yazi);
  catismaOlaylari.emit('kurtarma:komutan', {});
}

/** Görev sürerken bayılınca ya da R'ye basınca dönülecek yer; görev yoksa null. */
export function kontrolNoktasi() {
  return gorevde() && kurtarma.bolum !== 'mesaj' && !finalde() ? kurtarma.kontrol : null;
}
/** Sırası gelen kaynağın arenası mı? (karsilasma.ts sorar) */
export const arenaAcik = (i: number) => kurtarma.bolum === 'kaynak' && kurtarma.kaynak === i && !kaynaklar[i].kirik;

let dogrudan = false;
/** Başlıktaki "Komutanla savaş": mekik inmiş, kaynaklar kırılmış sayılır. Oyuncu rampanın önünde silahlanır, hemen içeri alınır. */
export function dogrudanKomutana() {
  dogrudan = true;
  kurtarma.kalkan = 0;
  for (const k of kaynaklar) Object.assign(k, { can: 0, kalkan: 0, kirik: true, kirilmaT: 9 });
  oyun.acilDurumYasi = INIS_SURESI - 0.05; // son adım gemiyi yerine koyar, havayı karartır
  const x = RAMPA.x + 7, z = RAMPA.z - 9;
  oyuncuyuKoy(x, z, Math.atan2(inisYeri.merkez.x - x, inisYeri.merkez.z - z));
}
catismaOlaylari.on('silahlar:hazir', () => {
  const A = useArayuz.getState();
  if (A.gezi || A.hayattaKal || kurtarma.bolum !== 'yok') return;
  muzikleriHazirla();
  if (dogrudan) { mekigeGec(); kontrolKaydet(); iceriGir(); return; }
  kontrolKaydet();
  bolumeGec('mesaj');
});
catismaOlaylari.on('arena:basladi', (e: { gorev?: number }) => {
  if (e.gorev === undefined) return;
  kontrolKaydet();
  if (G.kaynaklar[e.gorev].varinca) sonra.push({ t: 1.2, f: () => bildir(G.kaynaklar[e.gorev!].varinca) });
});
catismaOlaylari.on('kaynak:kirildi', (e: { i: number }) => {
  if (!arenaAcik(e.i)) return;
  kaynaklar[e.i].kirik = true;
  kontrolKaydet();
  bildir(G.kaynaklar[e.i].kirilinca);
  if (e.i + 1 < kaynaklar.length) kaynagaGec(e.i + 1); else mekigeGec();
});
catismaOlaylari.on('komutan:asama2', () => { bildir(G.komutan.ikinciAsama); yaz({ yazi: G.komutan.yazi2 }); });
catismaOlaylari.on('komutan:yenildi', () => {
  if (kurtarma.bolum !== 'komutan') return;
  bolumeGec('final');
  kurtarma.finalT = 0;
  finalIlerleme = 0;
  girdiTemizle();
  muzigiKes(1.6);
});

// ---------------- final ----------------
/** Saniyeler: dışarı atılma, patlama, göze dönüş, mesaj, transkript; 3 sn sonra müzik kesilir, telefona ters köşe mesajı gelir; ardından damgalı transkript */
export const FINAL = { atil: 2.6, dus: 3.9, patla: 4.3, gun: 5.2, goz: 9.2, mesaj: 10.4, transkript: 15.4, kes: 18.4, damga: 23, karart: 26.2, yazi1: 27.6, yazi2: 29.6, son: 31.4 };
let finalIlerleme = 0;
const FINAL_ADIMLARI: [number, () => void][] = [
  [FINAL.atil, () => {
    flas('#fff4dc', true);
    iceriAl(false);
    catismaOlaylari.emit('kurtarma:disari', {});
    oyuncuyuKoy(...DUSUS, Math.atan2(inisYeri.merkez.x - DUSUS[0], inisYeri.merkez.z - DUSUS[1]));
  }],
  [FINAL.patla, () => {
    kurtarma.gemiYok = true;
    flas('#ffedc4', true);
    catismaOlaylari.emit('kurtarma:patlama', {});
    patlamaSesi(1);
  }],
  [FINAL.patla + 0.5, () => patlamaSesi(0.9)],
  [FINAL.gun, () => { patlamaSesi(0.7); gorevMuzigi('zafer'); }],
  [FINAL.gun + 2, () => { useArayuz.getState().ayarla({ gece: false }); sesGece(false); }],
  [FINAL.mesaj, () => mesajOku(G.sonMesaj, true)],
  [FINAL.transkript, () => { mesajKapat(); basariSesi(); yaz({ ekran: 'transkript' }); }],
  [FINAL.kes, () => { muzigiKes(0); yaz({ ekran: 'yok', mesaj: null }); mesajOku(G.tersKose, true); }],
  [FINAL.damga, () => { mesajKapat(); yaz({ ekran: 'damga' }); }],
  [FINAL.karart, () => yaz({ ekran: 'karanlik', mesaj: null })],
  [FINAL.yazi1, () => yaz({ ekran: 'yazi1' })],
  [FINAL.yazi2, () => yaz({ ekran: 'yazi2' })],
  [FINAL.son, () => yaz({ ekran: 'son' })],
];
function finalAdimi(dt: number) {
  const t = kurtarma.finalT += dt;
  while (finalIlerleme < FINAL_ADIMLARI.length && t >= FINAL_ADIMLARI[finalIlerleme][0]) FINAL_ADIMLARI[finalIlerleme++][1]();
  kurtarma.gunduz = MathUtils.smoothstep(t, FINAL.gun, FINAL.gun + 3.6);
  kurtarma.yangin = 1 - MathUtils.smoothstep(t, FINAL.gun, FINAL.gun + 3);
  const p = t - FINAL.patla;
  kurtarma.patlamaIsigi = p >= 0 ? Math.exp(-p * 1.6) : 0;
  kurtarma.sarsinti = t < FINAL.atil ? 0.25 + 0.3 * (t / FINAL.atil) : p >= 0 ? Math.exp(-p * 1.3) : 0.35;
}
/** Kapanış ekranında Enter: gündüz kampüsünde serbest dolaşım. */
export function goreviKapat() {
  if (useKurtarma.getState().ekran !== 'son') return;
  Object.assign(kurtarma, { finalT: -1, gunduz: 1, yangin: 0, patlamaIsigi: 0, sarsinti: 0 });
  oyun.hedef = null;
  girdiTemizle();
  bolumeGec('bitti');
  yaz({ ekran: 'yok', mesaj: null, flas: null });
}

const _a = new Vector3(), _b = new Vector3();
const GENIS = { x: inisYeri.merkez.x, z: inisYeri.merkez.z + 58 }; // önü açık: ağaçlar ve DMF patlamayı örtmez
const azalt = window.matchMedia('(prefers-reduced-motion: reduce)');
/** Finalin kamera çekimleri. false dönerse oyuncunun kendi gözü kullanılır. */
export function finalKamerasi(kam: { position: Vector3; lookAt: (v: Vector3) => void; rotateZ: (a: number) => void; rotateX: (a: number) => void }, goz: Vector3) {
  const t = kurtarma.finalT, { smoothstep, lerp } = MathUtils;
  const titre = azalt.matches ? 0 : kurtarma.sarsinti;
  if (t < FINAL.atil || t >= FINAL.goz) {
    if (t >= FINAL.atil) return false;
    kam.rotateX(Math.sin(t * 37) * 0.012 * titre); kam.rotateZ(Math.sin(t * 29) * 0.016 * titre);
    return false;
  }
  if (t < FINAL.patla + 0.7) {
    // oyuncunun gözünden: rampadan dışarı savrulur, sırtüstü düşer, gemi karşısında patlar
    const s = Math.min(1, (t - FINAL.atil) / (FINAL.dus - FINAL.atil)), e = azalt.matches ? 1 : 1 - (1 - s) ** 2;
    _a.copy(RAMPA).setY(inisYeri.merkez.y);
    kam.position.lerpVectors(_a, goz, e);
    kam.position.y += Math.sin(e * Math.PI) * 5 - (1 - smoothstep(t, FINAL.dus, FINAL.dus + 0.8)) * smoothstep(t, FINAL.dus - 0.2, FINAL.dus) * 0.9;
    kam.lookAt(_b.copy(gemiKonumu).setY(gemiKonumu.y + 1));
    if (!azalt.matches) kam.rotateZ((1 - e) * 1.1);
  } else {
    // geniş plan: patlama, duman ve ağaran gökyüzü
    const s = smoothstep(t, FINAL.patla + 0.7, FINAL.goz);
    kam.position.set(GENIS.x - 6 * s, inisYeri.merkez.y + lerp(16, 24, s), GENIS.z + 6 * s);
    kam.lookAt(_b.copy(inisYeri.merkez).setY(inisYeri.merkez.y + lerp(7, 13, s)));
  }
  kam.position.y += Math.sin(t * 53) * 0.22 * titre;
  kam.rotateX(Math.sin(t * 41) * 0.014 * titre); kam.rotateZ(Math.cos(t * 33) * 0.014 * titre);
  return true;
}

// ---------------- her kare ----------------
export function kurtarmaAdimi(dt: number) {
  const K = kurtarma;
  if (K.bolum === 'yok' || K.bolum === 'bitti') return;
  const A = useArayuz.getState();
  if (A.foto && !finalde()) return;
  K.t += dt;
  if (sonra.length) for (const z of [...sonra]) if ((z.t -= dt) <= 0) { sonra = sonra.filter((x) => x !== z); z.f(); }
  if (finalde()) { finalAdimi(dt); return; }
  // kalkan kaynakların gücüyle beslenir; üçü de kırılınca titreyerek söner
  const hedef = K.kaynak >= kaynaklar.length ? 0 : 1 - 0.2 * K.kaynak;
  K.kalkan = MathUtils.damp(K.kalkan, hedef, hedef ? 3 : 1.6, dt);
  for (const k of kaynaklar) if (k.kirik) k.kirilmaT += dt;
  if (K.bolum === 'mesaj') {
    if (K.t > 1.6 && K.t < 1000 && !A.telefon && oyun.oyuncu.yerde) {
      K.t = 1000; // bir kez
      mesajOku(G.ilkMesaj, false, () => {
        kaynagaGec(0);
        useArayuz.getState().afisGoster({ tur: 'basla', ust: 'GÖREV', baslik: G.ad.toLocaleUpperCase('tr'), alt: 'Üç enerji kaynağını yok et, mekiğe gir' }, 3800);
      });
    }
  } else if (K.bolum === 'mekik' && K.t > 0.5) {
    const o = oyun.oyuncu;
    if (Math.hypot(o.x - RAMPA.x, o.z - RAMPA.z) < 3) iceriGir();
  }
}

/** Oyuncu kalkanın içine giremez (Denetim'in duvar denetiminden sonra) */
export function kalkanItmesi(x: number, z: number, cikti: { x: number; z: number }) {
  cikti.x = x; cikti.z = z;
  if (kurtarma.icerde || kurtarma.kalkan < 0.2 || kurtarma.bolum === 'yok' || kurtarma.gemiYok) return;
  const dx = x - inisYeri.merkez.x, dz = z - inisYeri.merkez.z, d = Math.hypot(dx, dz), r = 18.4;
  if (d < r && d > 0.01) { cikti.x = inisYeri.merkez.x + (dx / d) * r; cikti.z = inisYeri.merkez.z + (dz / d) * r; }
}

/** Test: konsoldan bir bölüme atla. __oyun.kurtarma.git('kaynak2' | 'mekik' | 'komutan' | 'komutan2' | 'final') */
export function git(nereye: string) {
  const A = useArayuz.getState();
  if (A.telefon) mesajKapat();
  if (kurtarma.icerde) iceriAl(false);
  kurtarma.finalT = -1;
  const no = nereye.startsWith('kaynak') ? Number(nereye.slice(6) || 1) - 1 : 3;
  for (let i = 0; i < kaynaklar.length; i++) kaynaklar[i].kirik = i < no;
  catismaOlaylari.emit('kurtarma:atla', { kaynak: no });
  sonra = [];
  yaz({ mesaj: null, ekran: 'yok' });
  if (no < 3) {
    kaynagaGec(no);
    const onceki = no ? kaynaklar[no - 1] : null;
    if (onceki) oyuncuyuKoy(onceki.x + 4, onceki.z + 4, Math.atan2(kaynaklar[no].x - onceki.x, kaynaklar[no].z - onceki.z));
    kontrolKaydet();
    return;
  }
  mekigeGec();
  if (nereye === 'mekik') { oyuncuyuKoy(RAMPA.x + 14, RAMPA.z, -Math.PI / 2); kontrolKaydet(); return; }
  kurtarma.kalkan = 0;
  komutanaGec();
  if (nereye !== 'komutan') catismaOlaylari.emit('kurtarma:test', { nereye });
}
