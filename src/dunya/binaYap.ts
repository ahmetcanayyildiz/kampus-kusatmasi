// Binaları binalar.json'daki görünüm tarifinden kurar: kat kat, aks aks cephe (atlas), kırma kiremit çatı,
// kolonlar, giriş saçağı, kuleler, bacalar ve binaya özel ayrıntılar (ozel.ts).
import * as THREE from 'three';
import { KAT, type Bina, type KatStil, type Nokta } from '../veri';
import { yuk } from '../arazi';
import { Yapici } from './geometri';
import { catiEkle, disaKaydir, sadelestir, type CatiSecenek } from './cati';
import { BEYAZ, cepheAtlasi, type Atlas } from './cephe';
import { ozelAyrinti } from './ozel';

export interface Tabela { metin: string; x: number; y: number; z: number; aci: number; yuk: number; enCok: number; stil: 'mavi' | 'harf' }
export interface Kurulum { D: Yapici; C: Yapici; G: Yapici; S: Yapici; atlas: Atlas; tabelalar: Tabela[]; engeller: { poly: Nokta[]; ust: number }[] }

const VARSAYILAN_CATI: CatiSecenek = { bicim: 'kirma', egim: 17, sacak: 0.8, tavan: 4.2, renk: '#c2603b' };
export const alanIsareti = (p: Nokta[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a > 0 ? 1 : -1; };
const beyazLin = new THREE.Color(BEYAZ);
export const ton = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Color(Math.min(1.15, c.r / beyazLin.r), Math.min(1.15, c.g / beyazLin.g), Math.min(1.15, c.b / beyazLin.b)); };
export const R = (hex: string) => new THREE.Color(hex);
export const rasgele = (tohum: number) => { let t = (Math.abs(Math.floor(tohum)) % 2147483646) + 1; return () => ((t = (t * 16807) % 2147483647) / 2147483647); };

/** Çokgen kesitli dik silindir (kolon, direk) */
export function silindir(y: Yapici, x: number, z: number, r: number, y0: number, y1: number, renk: THREE.Color, dilim = 10, ust = false) {
  for (let i = 0; i < dilim; i++) {
    const a0 = (i / dilim) * Math.PI * 2, a1 = ((i + 1) / dilim) * Math.PI * 2, am = (a0 + a1) / 2;
    const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
    y.dortgen([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], [Math.cos(am), 0, Math.sin(am)], 0, 0, 0, 0, renk);
    if (ust) y.ucgen([x, y1, z], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [0, 1, 0], [0, 0], [0, 0], [0, 0], renk);
  }
}

const stilAl = (k: KatStil | string | undefined, f: number, kat: number, ilk: number): string | undefined =>
  !k ? undefined : typeof k === 'string' ? k : f === ilk && k.alt ? k.alt : f < 0 ? k.bodrum ?? k.ust : f === 0 ? k.zemin ?? k.ust : f === kat - 1 ? k.son ?? k.ust : k.ust;

const pervaz = R('#e7e5de'), alti = R('#a4a29b'), metal = R('#b7bfbe'), koyuMetal = R('#38444b');

/** Taşan denizlik, beton kuşak ve balkonların alt yüzleri de yoldan görünür. */
function cepheDetayi(K: Kurulum, a: Nokta, u: Nokta, n: Nokta, yAlt: number, katlar: string[], sinir: number[], kapiAks: number, kapiKat: number, uzunBalkon: boolean) {
  const aci = Math.atan2(n[0], n[1]);
  const konum = (s: number, mesafe: number): Nokta => [a[0] + u[0] * s + n[0] * mesafe, a[1] + u[1] * s + n[1] * mesafe];
  const serit = (s0: number, s1: number, y: number, derinlik: number, kalinlik: number, renk = pervaz) => {
    const [x, z] = konum((s0 + s1) / 2, derinlik / 2);
    K.G.kutu(x, z, (s1 - s0) / 2, derinlik / 2, y, y + kalinlik, aci, renk);
    const p = (s: number, d: number) => [a[0] + u[0] * s + n[0] * d, y, a[1] + u[1] * s + n[1] * d];
    K.G.dortgen(p(s0, 0), p(s1, 0), p(s1, derinlik), p(s0, derinlik), [0, -1, 0], 0, 0, 0, 0, alti);
  };
  const son = sinir[sinir.length - 1];
  katlar.forEach((stil, f) => {
    const alt = yAlt + f * KAT, ust = alt + KAT;
    const kapi = f === kapiKat ? kapiAks : -1;
    if (stil === 'bant' || stil === 'bantZemin' || stil === 'dk') {
      const denizlik = ust - KAT * (stil === 'dk' ? 0.462 : stil === 'bantZemin' ? 0.666 : 0.618);
      serit(sinir[0], son, ust - 0.11, 0.17, 0.11);
      if (kapi < 0) serit(sinir[0], son, denizlik, 0.18, 0.085);
      else {
        if (kapi > 0) serit(sinir[0], sinir[kapi], denizlik, 0.18, 0.085);
        if (sinir[kapi + 1] < son) serit(sinir[kapi + 1], son, denizlik, 0.18, 0.085);
      }
    } else if (stil === 'cam' || stil === 'camKoyu' || stil === 'kafe' || stil === 'dukkan') {
      const renk = stil === 'cam' || stil === 'dukkan' ? metal : koyuMetal;
      serit(sinir[0], son, ust - 0.1, 0.105, 0.1, renk);
      if (stil === 'cam' || stil === 'camKoyu') serit(sinir[0], son, alt + KAT * 0.5 - 0.035, 0.08, 0.07, renk);
      for (const s of sinir) {
        const [x, z] = konum(s, 0.055);
        K.G.kutu(x, z, stil === 'dukkan' ? 0.15 : 0.045, stil === 'dukkan' ? 0.17 : 0.065, alt, ust, aci, renk);
      }
    } else if (uzunBalkon && stil === 'yurtBalkon') {
      const bas = sinir[0] + 0.16, bit = son - 0.16;
      serit(bas, bit, alt + 0.11, 1.06, 0.22);
      for (const yuk of [0.67, 0.95, 1.23]) {
        K.G.kutu(...konum((bas + bit) / 2, 0.99), (bit - bas) / 2, 0.032, alt + yuk, alt + yuk + 0.054, aci, metal);
      }
      const adet = Math.ceil((bit - bas) / 1.68);
      for (let i = 0; i <= adet; i++) K.G.kutu(...konum(bas + (bit - bas) * i / adet, 0.99), 0.035, 0.035, alt + 0.33, alt + 1.23, aci, metal);
    } else if (stil.startsWith('yurt') || stil === 'digerTugla') {
      for (let j = 0; j < sinir.length - 1; j++) {
        if (kapi === j) continue;
        const orta = (sinir[j] + sinir[j + 1]) / 2, en = sinir[j + 1] - sinir[j];
        if (stil === 'yurtBalkon') {
          const yari = en * 0.29;
          serit(orta - yari, orta + yari, alt + 0.28, 0.54, 0.12);
          K.G.kutu(...konum(orta, 0.48), yari, 0.031, alt + 1.29, alt + 1.35, aci, metal);
          for (let i = -3; i <= 3; i++) K.G.kutu(...konum(orta + (yari - 0.035) * i / 3, 0.48), 0.021, 0.021, alt + 0.4, alt + 1.29, aci, metal);
        } else {
          const yari = en * (stil === 'yurtCumba' ? 0.36 : 0.23);
          const y = alt + KAT * (stil === 'yurtTugla' ? 0.34 : stil === 'yurtCumba' ? 0.4 : 0.37);
          serit(orta - yari, orta + yari, y, 0.135, 0.075);
        }
      }
    }
  });
}

/** Bir duvar yüzünü kat kat, aks aks yazar. katlar: alttan üste stil adları. Dönen: aks sınırları (kenar boyunca metre) */
export function yuzYaz(K: Kurulum, a: Nokta, c: Nokta, n: [number, number], yAlt: number, katlar: string[], aks: number, renk: THREE.Color, rnd: () => number, kapiAks = -1, kapiKat = 0, tekAks = false, uzunBalkon = false, kapiAcik = false, bosKat: number[] = []) {
  const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez), ux = ex / L, uz = ez / L, N = [n[0], 0, n[1]];
  let nb = Math.round(L / aks), w = nb ? L / nb : 0;
  if (!nb || w / aks < 0.86 || w / aks > 1.2) { nb = Math.floor(L / aks); w = aks; }
  if (tekAks) { nb = 1; w = Math.min(L, aks); }
  if (L < 1.7) nb = 0;
  const m = (L - nb * w) / 2, sinir: number[] = [];
  for (let k = 0; k <= nb; k++) sinir.push(m + k * w);
  const P = (s: number, y: number) => [a[0] + ux * s, y, a[1] + uz * s];
  const kare = (s0: number, s1: number, y0: number, y1: number, stil: string, secim: number) => {
    const [u0, v0, u1, v1] = K.atlas.hucre(stil, secim);
    K.D.dortgen(P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1), N, u0, v0, u1, v1, renk);
  };
  katlar.forEach((stil, f) => {
    if (bosKat.includes(f)) return; // oyuk: bu kat bandı açık (içini iç mekân bileşeni kurar)
    const y0 = yAlt + f * KAT, y1 = y0 + KAT;
    const dolgu = stil === 'tugla' || stil === 'siva' || stil === 'cam' || stil === 'camKoyu' || stil === 'camBlok' ? stil : 'duz';
    if (!nb) { kare(0, L, y0, y1, dolgu, 0); return; }
    if (m > 0.02) { kare(0, m, y0, y1, dolgu, 0); kare(L - m, L, y0, y1, dolgu, 0); }
    for (let k = 0; k < nb; k++) {
      const pencere = uzunBalkon && stil === 'yurtBalkon' && k % 3 !== 1 ? 'yurtCumba' : stil;
      if (kapiAcik && k === kapiAks && f === kapiKat) {
        // içine girilen bina: kapı yeri boşluk (girisKur'un kasası ±w*0.36, üstü 2.61 m), çevresi düz duvar
        const o = (sinir[k] + sinir[k + 1]) / 2, kh = w * 0.36;
        kare(sinir[k], o - kh, y0, y1, 'duz', 0); kare(o + kh, sinir[k + 1], y0, y1, 'duz', 0); kare(o - kh, o + kh, y0 + 2.61, y1, 'duz', 0);
        continue;
      }
      kare(sinir[k], sinir[k + 1], y0, y1, k === kapiAks && f === kapiKat ? 'kapi' : pencere, Math.floor(rnd() * 3));
    }
  });
  if (nb > 0) cepheDetayi(K, a, [ux, uz], n, yAlt, katlar, sinir, kapiAks, kapiKat, uzunBalkon);
  return { sinir, L, ux, uz, nb, w, m };
}

export function binalariKur(liste: Bina[]): { duvar: THREE.BufferGeometry; cati: THREE.BufferGeometry; govde: THREE.BufferGeometry; cam: THREE.BufferGeometry; tabelalar: Tabela[]; engeller: { poly: Nokta[]; ust: number }[] } {
  const K: Kurulum = { D: new Yapici(), C: new Yapici(), G: new Yapici(), S: new Yapici(), atlas: cepheAtlasi(), tabelalar: [], engeller: [] };
  const beyaz = R('#f4f1ea'), kaide = ton('#b9b3a6');
  for (const b of liste) {
    const g = b.g, rnd = rasgele(b.id), kat = b.kat;
    // bodrum verilmişse kat ızgarası alçak taraftan (taban) kurulur: giriş alt kottadır (ör. SFL meydanı)
    const bodrum = g.bodrum ?? Math.max(0, Math.floor((b.zemin - b.taban) / KAT));
    const z0 = g.bodrum != null ? b.taban + 0.05 + bodrum * KAT : b.zemin, h = z0 + b.yukseklik, bodrumY = z0 - bodrum * KAT;
    const renk = ton(g.duvar ?? BEYAZ), aks = g.aks ?? 3.6, s = alanIsareti(b.poly), n = b.poly.length;
    const sutunlar: Nokta[] = [];
    for (let i = 0; i < n; i++) {
      const a = b.poly[i], c = b.poly[(i + 1) % n];
      const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
      if (L < 0.05) continue;
      const nx = (s * ez) / L, nz = (-s * ex) / L;
      const yon = nz < -Math.abs(nx) ? 'K' : nz > Math.abs(nx) ? 'G' : nx > 0 ? 'D' : 'B';
      const tarif = g.kenarlar?.[String(i)] ?? g.yonler?.[yon] ?? g.cephe;
      const katlar: string[] = [];
      for (let f = -bodrum; f < kat; f++) katlar.push(stilAl(tarif, f, kat, -bodrum) ?? 'diger');
      const gir = g.giris && g.giris.kenar === i ? g.giris : null;
      // giriş aksı: önce aks düzenini öğrenmek için kuru hesap
      let kapiAks = -1;
      if (gir) { let nb = Math.round(L / aks), w = nb ? L / nb : 0; if (!nb || w / aks < 0.86 || w / aks > 1.2) { nb = Math.floor(L / aks); w = aks; } const m = (L - nb * w) / 2; kapiAks = Math.max(0, Math.min(nb - 1, Math.floor((gir.konum * L - m) / w))); }
      const y = yuzYaz(K, a, c, [nx, nz], bodrumY, katlar, aks, renk, rnd, kapiAks, gir?.alt ? 0 : bodrum, false, g.gorunum === 'bordo', !!gir?.acik, (g.oyuk ?? []).filter((o) => o.kenar === i).map((o) => o.kat + (gir?.alt ? 0 : bodrum)));
      if (b.taban < bodrumY - 0.05) { const [u0, v0, u1, v1] = K.atlas.hucre('duz', 0); K.D.dortgen([a[0], b.taban, a[1]], [c[0], b.taban, c[1]], [c[0], bodrumY, c[1]], [a[0], bodrumY, a[1]], [nx, 0, nz], u0, v0, u1, v1, kaide); }
      // kolonlar: aks sınırlarında, duvarın önünde
      if (g.sutun && y.nb && (!g.sutunYon || g.sutunYon.includes(yon)) && katlar.some((stil) => stil === 'bant' || stil === 'dk')) {
        for (const sk of y.sinir) {
          const d = g.sutun === 'payanda' ? 0.24 : 0.34;
          const px = a[0] + y.ux * sk + nx * d, pz = a[1] + y.uz * sk + nz * d;
          if (sutunlar.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 0.8)) continue;
          sutunlar.push([px, pz]);
          const alt = Math.min(bodrumY, yuk(px + nx * 0.5, pz + nz * 0.5)) - 0.3;
          const aci = Math.atan2(nx, nz);
          if (g.sutun === 'payanda') {
            K.G.kutu(px, pz, 0.27, d, alt, h, aci, beyaz);
            K.G.kutu(px, pz, 0.35, 0.33, h - 0.44, h, aci, pervaz);
          } else {
            silindir(K.G, px, pz, 0.32, alt, h - 0.21, beyaz, 14);
            K.G.kutu(px, pz, 0.37, 0.37, h - 0.21, h, aci, pervaz);
            const taban = yuk(px, pz);
            silindir(K.G, px, pz, 0.365, taban - 0.18, taban + 0.16, pervaz, 12, true);
          }
        }
      }
      if (gir && kapiAks >= 0 && y.nb) girisKur(K, gir.alt ? bodrumY : z0, a, [y.ux, y.uz], [nx, nz], y.sinir[kapiAks], y.w, gir.tip ?? 'sacak', gir.tabela ?? b.etiket);
    }
    // çatı
    const co: CatiSecenek = { ...VARSAYILAN_CATI, ...(g.cati ?? {}) };
    const mahya = catiEkle(K.C, K.G, b.poly, h, co, g.sutun ? 0.49 : 0.3);
    K.engeller.push({ poly: b.poly, ust: mahya });
    if (g.baca) bacalar(K, b, h + 0.3, co, g.baca, rnd);
    for (const ay of g.ayrinti ?? []) ozelAyrinti(K, b, ay, { h, bodrumY, renk, rnd, z0 });
    // girişi olmayan adlı binalar: en uzun duvara küçük mavi tabela
    if (b.etiket && !g.giris) {
      let en = -1, enU = 3;
      for (let i = 0; i < n; i++) { const a = b.poly[i], c = b.poly[(i + 1) % n], u = Math.hypot(c[0] - a[0], c[1] - a[1]); const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; const egim = yuk(mx, mz); if (u > enU && egim <= z0 + 1.2) { enU = u; en = i; } }
      if (en >= 0) {
        const a = b.poly[en], c = b.poly[(en + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (s * (c[1] - a[1])) / L, nz = (-s * (c[0] - a[0])) / L;
        const cekirdek = g.ayrinti?.find((o) => o.tip === 'cekirdek');
        const cik = typeof cekirdek?.cik === 'number' ? cekirdek.cik + 0.085 : 0.16;
        const tx = (a[0] + c[0]) / 2 + nx * cik, tz = (a[1] + c[1]) / 2 + nz * cik;
        const ty = z0 + Math.min(b.yukseklik - 0.5, 2.9), aci = Math.atan2(nx, nz);
        const enCok = Math.min(L * 0.8, Math.max(1.55, b.etiket.length * 0.31));
        K.G.kutu(tx - nx * 0.055, tz - nz * 0.055, enCok / 2 + 0.04, 0.047, ty - 0.35, ty + 0.35, aci, R('#1f4e8c'));
        K.tabelalar.push({ metin: b.etiket, x: tx, y: ty, z: tz, aci, yuk: 0.62, enCok, stil: 'mavi' });
      }
    }
  }
  return { duvar: K.D.bitir(), cati: K.C.bitir(), govde: K.G.bitir(), cam: K.S.bitir(), tabelalar: K.tabelalar, engeller: K.engeller };
}

/** Giriş: kapı aksının önünde iki kolonlu beyaz saçak, gerekiyorsa basamaklar, mavi tabela */
function girisKur(K: Kurulum, z0: number, a: Nokta, u: [number, number], n: [number, number], s0: number, w: number, tip: string, metin: string) {
  const beyaz = R('#f4f1ea'), tas = R('#bdb6a8'), mavi = R('#1f4e8c');
  const cx = a[0] + u[0] * (s0 + w / 2), cz = a[1] + u[1] * (s0 + w / 2), aci = Math.atan2(n[0], n[1]);
  const der = tip === 'camli' ? 1.8 : 3.0, yari = Math.max(w / 2 + 0.8, 2.6), ust = z0 + 3.05;
  const P = (yan: number, on: number): Nokta => [cx + u[0] * yan + n[0] * on, cz + u[1] * yan + n[1] * on];
  // saçak levhası + alın
  const [mx, mz] = P(0, der / 2);
  K.G.kutu(mx, mz, yari, der / 2, ust, ust + 0.32, aci, beyaz);
  const alt = (yan: number, on: number) => {
    const [x, z] = P(yan, on);
    return [x, ust, z];
  };
  K.G.dortgen(alt(-yari, 0), alt(yari, 0), alt(yari, der), alt(-yari, der), [0, -1, 0], 0, 0, 0, 0, pervaz);
  K.G.kutu(mx, mz, yari + 0.08, der / 2 + 0.08, ust + 0.32, ust + 0.405, aci, metal);
  // Kapı kasası ve sahanlığın kenarlarına çıkan iki ince küpeşte.
  const kapiYari = w * 0.36;
  for (const yon of [-1, 1]) {
    K.G.kutu(...P(yon * kapiYari, 0.07), 0.059, 0.075, z0, ust - 0.32, aci, metal);
    K.G.kutu(...P(yon * 0.076, 0.043), 0.018, 0.036, z0 + 0.86, z0 + 1.34, aci, koyuMetal);
  }
  K.G.kutu(...P(0, 0.07), kapiYari + 0.06, 0.075, ust - 0.44, ust - 0.32, aci, metal);
  if (tip !== 'camli') for (const yan of [-yari + 0.3, yari - 0.3]) { const [px, pz] = P(yan, der - 0.3); silindir(K.G, px, pz, 0.2, Math.min(z0, yuk(px, pz)) - 0.3, ust, beyaz, 10); }
  // sahanlık ve basamaklar: dış zemin alçaksa
  const [dx, dz] = P(0, der + 1.2), dis = yuk(dx, dz), fark = z0 - dis;
  K.G.kutu(mx, mz, yari - 0.15, der / 2, Math.min(dis, z0) - 0.5, z0 + 0.03, aci, tas);
  if (fark > 0.25) {
    const adet = Math.min(9, Math.ceil(fark / 0.17));
    for (let i = 0; i < adet; i++) { const [bx, bz] = P(0, der + 0.16 + i * 0.32); K.G.kutu(bx, bz, yari - 0.15, 0.17, dis - 0.5, z0 - ((i + 1) * fark) / (adet + 1), aci, tas); }
    for (const yon of [-1, 1]) {
      const yandaki = yon * (yari - 0.34);
      const ileri0 = der + 0.11, ileri1 = der + adet * 0.32 - 0.11;
      const y0 = z0 - fark / (adet + 1), y1 = z0 - fark * adet / (adet + 1);
      const bas = P(yandaki, ileri0), son = P(yandaki, ileri1);
      silindir(K.G, ...bas, 0.043, y0 - 0.05, y0 + 0.93, metal, 8);
      silindir(K.G, ...son, 0.043, y1 - 0.05, y1 + 0.93, metal, 8);
      const ray = (p: Nokta, y: number, yan: number) => [p[0] + u[0] * yan, y, p[1] + u[1] * yan];
      for (const r of [-0.044, 0.044]) {
        K.G.dortgen(ray(bas, y0 + 0.88, r), ray(son, y1 + 0.88, r), ray(son, y1 + 0.97, r), ray(bas, y0 + 0.97, r), [u[0] * Math.sign(r), 0, u[1] * Math.sign(r)], 0, 0, 0, 0, metal);
      }
      K.G.dortgen(ray(bas, y0 + 0.97, -0.044), ray(son, y1 + 0.97, -0.044), ray(son, y1 + 0.97, 0.044), ray(bas, y0 + 0.97, 0.044), [0, 1, 0], 0, 0, 0, 0, pervaz);
    }
  }
  // mavi tabela: saçağın alnında
  const [tx, tz] = P(0, der + 0.235);
  K.G.kutu(...P(0, der + 0.12), Math.min(yari, 0.9 + metin.length * 0.45), 0.12, ust + 0.02, ust + 1.22, aci, mavi);
  K.tabelalar.push({ metin, x: tx + n[0] * 0.06, y: ust + 0.62, z: tz + n[1] * 0.06, aci, yuk: 1.0, enCok: (yari - 0.25) * 2, stil: 'harf' });
}

/** Beyaz bacalar: çatı sırtına yakın, binanın uzun ekseni boyunca */
function bacalar(K: Kurulum, b: Bina, y0: number, co: CatiSecenek, adet: number, rnd: () => number) {
  const Q = disaKaydir(sadelestir(b.poly), co.sacak), beyaz = R('#f4f1ea'), kapak = R('#cfc9bc');
  const t = Math.tan((co.egim * Math.PI) / 180);
  // en uzun kenarın yönü = uzun eksen
  let ex = 1, ez = 0, enU = 0;
  for (let i = 0; i < Q.length; i++) { const q = Q[(i + 1) % Q.length], u = Math.hypot(q[0] - Q[i][0], q[1] - Q[i][1]); if (u > enU) { enU = u; ex = (q[0] - Q[i][0]) / u; ez = (q[1] - Q[i][1]) / u; } }
  const uzak = (x: number, z: number) => { let d = Infinity; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], vx = q[0] - p[0], vz = q[1] - p[1]; const k = Math.max(0, Math.min(1, ((x - p[0]) * vx + (z - p[1]) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - p[0] - k * vx, z - p[1] - k * vz)); } return d; };
  for (let i = 0; i < adet; i++) {
    const k = ((i + 0.5) / adet - 0.5) * enU * 0.72, yan = (rnd() - 0.5) * 2.4;
    const x = b.merkez[0] + ex * k - ez * yan, z = b.merkez[1] + ez * k + ex * yan, d = uzak(x, z);
    if (d < 1.5) continue;
    const yy = y0 + Math.min(co.tavan, d * t);
    K.G.kutu(x, z, 0.38, 0.5, yy - 0.5, yy + 1.0, Math.atan2(ex, ez), beyaz);
    K.G.kutu(x, z, 0.5, 0.62, yy + 1.0, yy + 1.14, Math.atan2(ex, ez), kapak);
  }
}
