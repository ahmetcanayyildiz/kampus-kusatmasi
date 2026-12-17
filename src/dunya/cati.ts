// Kırma (dört yöne eğimli) kiremit çatı: herhangi bir bina çokgeninden.
// Yükseklik = saçak çizgisine uzaklık x eğim (tavan değeriyle sınırlı). Düzlemler arasındaki mahya ve
// oluklar, üçgenler iki düzlemin kesişim çizgisinden tam bölünerek düz çıkar.
import * as THREE from 'three';
import type { Nokta } from '../veri';
import { ucgenle, type Yapici } from './geometri';

export interface CatiSecenek { bicim: 'kirma' | 'duz'; egim: number; sacak: number; tavan: number; renk: string }

const alan = (p: Nokta[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

/** Kısa girinti-çıkıntıları at (çatı için sade çevre) */
export function sadelestir(poly: Nokta[], enKisa = 1.9): Nokta[] {
  let p = poly.map((q) => [q[0], q[1]] as Nokta);
  for (let tur = 0; tur < 40 && p.length > 4; tur++) {
    let en = -1, enU = enKisa;
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], u = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); if (u < enU) { enU = u; en = i; } }
    if (en < 0) break;
    const j = (en + 1) % p.length;
    p[en] = [(p[en][0] + p[j][0]) / 2, (p[en][1] + p[j][1]) / 2];
    p.splice(j, 1);
  }
  // neredeyse doğrusal köşeleri at
  p = p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; const c = (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]); return Math.abs(c) > 0.05 * Math.hypot(q[0] - a[0], q[1] - a[1]) * Math.hypot(b[0] - q[0], b[1] - q[1]); });
  return p;
}

/** Çokgeni dışa doğru d kadar genişlet (gönye birleşim) */
export function disaKaydir(poly: Nokta[], d: number): Nokta[] {
  const s = alan(poly) > 0 ? 1 : -1, n = poly.length;
  const nor = poly.map((a, i) => { const b = poly[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], u = Math.hypot(ex, ez) || 1; return [(s * ez) / u, (-s * ex) / u]; });
  return poly.map((v, i) => {
    const a = nor[(i + n - 1) % n], b = nor[i], k = Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [v[0] + ((a[0] + b[0]) * d) / k, v[1] + ((a[1] + b[1]) * d) / k] as Nokta;
  });
}

interface Kenar { ax: number; az: number; ex: number; ez: number; u: number; ix: number; iz: number }
interface Ornek { x: number; z: number; d: number; et: number; koni: boolean }

/** Çatıyı ekle. h: saçak (duvar üstü) yüksekliği. Dönen değer: mahya yüksekliği */
export function catiEkle(cati: Yapici, beyaz: Yapici, hamPoly: Nokta[], h: number, o: CatiSecenek, alin = 0.3): number {
  const beyazR = new THREE.Color('#f4f1ea'), renk = new THREE.Color(o.renk);
  const Q = disaKaydir(sadelestir(hamPoly), o.sacak);
  const n = Q.length, s = alan(Q) > 0 ? 1 : -1;
  const K: Kenar[] = Q.map((a, i) => { const b = Q[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], u = Math.hypot(ex, ez) || 1; return { ax: a[0], az: a[1], ex: ex / u, ez: ez / u, u, ix: (-s * ez) / u, iz: (s * ex) / u }; });
  // Geniş beton saçağın altında gölge derzi, üstte ince damlalık.
  const uc = ucgenle(Q);
  const tavanR = new THREE.Color('#d5d2c7'), golgeR = new THREE.Color('#827a70'), damlalikR = new THREE.Color('#b5b1a7');
  for (let i = 0; i < uc.length; i += 3) beyaz.ucgen([uc[i][0], h, uc[i][1]], [uc[i + 1][0], h, uc[i + 1][1]], [uc[i + 2][0], h, uc[i + 2][1]], [0, -1, 0], [0, 0], [0, 0], [0, 0], tavanR);
  const y0 = h + alin;
  const dis = disaKaydir(Q, 0.063);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, normal = [-K[i].ix, 0, -K[i].iz];
    const kenarBandi = (alt: Nokta[], ust: Nokta[], altY: number, ustY: number, renk: THREE.Color) => {
      beyaz.dortgen([alt[i][0], altY, alt[i][1]], [alt[j][0], altY, alt[j][1]], [ust[j][0], ustY, ust[j][1]], [ust[i][0], ustY, ust[i][1]], normal, 0, 0, 0, 0, renk);
    };
    kenarBandi(Q, dis, h, h + 0.042, golgeR);
    kenarBandi(dis, dis, h + 0.042, y0 - 0.068, beyazR);
    kenarBandi(dis, Q, y0 - 0.068, y0, damlalikR);
  }
  if (o.bicim === 'duz') {
    const gri = new THREE.Color('#9a958b');
    for (let i = 0; i < uc.length; i += 3) beyaz.ucgen([uc[i][0], y0, uc[i][1]], [uc[i + 1][0], y0, uc[i + 1][1]], [uc[i + 2][0], y0, uc[i + 2][1]], [0, 1, 0], [0, 0], [0, 0], [0, 0], gri);
    return y0;
  }
  const t = Math.tan((o.egim * Math.PI) / 180), sek = Math.sqrt(1 + t * t), TAVAN = -1, KONI = 1000; // KONI + köşe no: en yakın nokta içbükey bir köşe (koni yüzeyi)
  let mahya = 0;
  const onbellek = new Map<string, Ornek>();
  const ornek = (x: number, z: number): Ornek => {
    const a = Math.round(x * 512) + ':' + Math.round(z * 512);
    let r = onbellek.get(a);
    if (r) return r;
    let d = Infinity, et = 0, koni = false;
    for (let j = 0; j < n; j++) {
      const k = K[j], px = x - k.ax, pz = z - k.az, w = px * k.ex + pz * k.ez;
      const wk = Math.max(0, Math.min(k.u, w)), dd = Math.hypot(px - wk * k.ex, pz - wk * k.ez);
      if (dd < d - 1e-6) { d = dd; koni = w < -0.02 || w > k.u + 0.02; et = koni ? KONI + (w < 0 ? j : (j + 1) % n) : j; }
    }
    if (d * t >= o.tavan) { et = TAVAN; koni = false; }
    r = { x, z, d, et, koni };
    onbellek.set(a, r);
    return r;
  };
  const f = (et: number, x: number, z: number) => (et === TAVAN ? o.tavan : t * ((x - K[et].ax) * K[et].ix + (z - K[et].az) * K[et].iz));
  const orta = (a: Ornek, b: Ornek) => ornek((a.x + b.x) / 2, (a.z + b.z) / 2);
  const nokta = (et: number, x: number, z: number): [number[], number[]] => {
    const yy = Math.max(0, f(et, x, z));
    if (yy > mahya) mahya = yy;
    if (et === TAVAN) return [[x, y0 + yy, z], [x * 0.9, z * 0.9]];
    const k = K[et];
    return [[x, y0 + yy, z], [((x - k.ax) * k.ex + (z - k.az) * k.ez) * 0.9, ((yy / t) * sek) * 0.9]];
  };
  const duzlem = (et: number, p: [number, number][]) => {
    const nrm = et === TAVAN ? [0, 1, 0] : (() => { const k = K[et], u = Math.hypot(t, 1); return [(-t * k.ix) / u, 1 / u, (-t * k.iz) / u]; })();
    const v = p.map(([x, z]) => nokta(et, x, z));
    for (let i = 1; i < v.length - 1; i++) cati.ucgen(v[0][0], v[i][0], v[i + 1][0], nrm, v[0][1], v[i][1], v[i + 1][1], renk);
  };
  const yuzey = (a: Ornek, b: Ornek, c: Ornek) => {
    const P = (q: Ornek) => { const yy = Math.min(o.tavan, q.d * t); if (yy > mahya) mahya = yy; return [q.x, y0 + yy, q.z]; };
    const pa = P(a), pb = P(b), pc = P(c);
    const ex = pb[0] - pa[0], ey = pb[1] - pa[1], ez = pb[2] - pa[2], fx = pc[0] - pa[0], fy = pc[1] - pa[1], fz = pc[2] - pa[2];
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const u = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    cati.ucgen(pa, pb, pc, [nx / u, ny / u, nz / u], [a.x * 0.9, a.z * 0.9], [b.x * 0.9, b.z * 0.9], [c.x * 0.9, c.z * 0.9], renk);
  };
  /** iki düzlemin kesiştiği nokta (a -> b boyunca) */
  const kesisim = (a: Ornek, b: Ornek, e1: number, e2: number): [number, number] => {
    const ga = f(e1, a.x, a.z) - f(e2, a.x, a.z), gb = f(e1, b.x, b.z) - f(e2, b.x, b.z);
    const q = Math.abs(ga - gb) < 1e-9 ? 0.5 : Math.max(0, Math.min(1, ga / (ga - gb)));
    return [a.x + (b.x - a.x) * q, a.z + (b.z - a.z) * q];
  };
  const isle = (a: Ornek, b: Ornek, c: Ornek, derinlik: number) => {
    const boy = Math.max(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(c.x - b.x, c.z - b.z), Math.hypot(a.x - c.x, a.z - c.z));
    const ab = orta(a, b), bc = orta(b, c), ca = orta(c, a);
    if (boy <= 7 || derinlik > 9) {
      const hepsi = [a, b, c, ab, bc, ca], koni = hepsi.some((q) => q.koni);
      const set = new Set(hepsi.map((q) => q.et));
      if (!koni && set.size === 1) { duzlem(a.et, [[a.x, a.z], [b.x, b.z], [c.x, c.z]]); return; }
      if (!koni && set.size === 2 && !(a.et === b.et && b.et === c.et)) {
        // tek kalan köşeyi bul: (tek, x, y) sırası korunur
        const [p, q, r] = a.et !== b.et && a.et !== c.et ? [a, b, c] : b.et !== a.et && b.et !== c.et ? [b, c, a] : [c, a, b];
        const k1 = kesisim(p, q, p.et, q.et), k2 = kesisim(p, r, p.et, q.et);
        duzlem(p.et, [[p.x, p.z], k1, k2]);
        duzlem(q.et, [k1, [q.x, q.z], [r.x, r.z], k2]);
        return;
      }
      // koni yüzeyi pürüzsüzdür: iri üçgenler yeter
      // koni ile komşu iki düzlem arasında kırık yoktur (teğet geçiş): orada da iri üçgenler yeter
      const kn = [...set].filter((q) => q >= KONI);
      const yumusak = kn.length === 1 && [...set].every((q) => q === kn[0] || q === kn[0] - KONI || q === (kn[0] - KONI + n - 1) % n);
      const esik = yumusak || (koni && set.size === 1) ? 2.9 : 1.05;
      if (boy <= esik || derinlik > 9) { yuzey(a, ab, ca); yuzey(ab, b, bc); yuzey(ca, bc, c); yuzey(ab, bc, ca); return; }
    }
    isle(a, ab, ca, derinlik + 1); isle(ab, b, bc, derinlik + 1); isle(ca, bc, c, derinlik + 1); isle(ab, bc, ca, derinlik + 1);
  };
  for (let i = 0; i < uc.length; i += 3) isle(ornek(uc[i][0], uc[i][1]), ornek(uc[i + 1][0], uc[i + 1][1]), ornek(uc[i + 2][0], uc[i + 2][1]), 0);
  return y0 + mahya;
}

/** Kiremit dokusu: saçağa koşut sıralar */
export function kiremitDokusu() {
  const B = 256, c = document.createElement('canvas');
  c.width = c.height = B;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, B, B);
  let tohum = 5; const r = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  const SIRA = 4, ADET = 6;
  for (let j = 0; j < SIRA; j++) for (let i = 0; i < ADET; i++) {
    const x = (i * B) / ADET, y = (j * B) / SIRA, w = B / ADET, hh = B / SIRA, ton = 221 + Math.floor(r() * 34);
    const oluk = g.createLinearGradient(x, y, x + w, y);
    oluk.addColorStop(0, '#908982');
    oluk.addColorStop(0.11, '#e1d9d3');
    oluk.addColorStop(0.25, '#fffbf6');
    oluk.addColorStop(0.47, `rgb(${ton},${ton - 4},${ton - 8})`);
    oluk.addColorStop(0.84, '#bcb6ad');
    oluk.addColorStop(1, '#978e84');
    g.fillStyle = oluk; g.fillRect(x, y, w + 1, hh);
    g.fillStyle = `rgba(85,55,36,${r() * 0.14})`; g.fillRect(x, y, w, hh);
    g.fillStyle = 'rgba(53,30,21,0.35)'; g.fillRect(x, y, w, 3);
    g.fillStyle = 'rgba(255,245,212,0.25)'; g.fillRect(x, y + hh - 2, w, 2);
  }
  const d = new THREE.CanvasTexture(c);
  d.wrapS = d.wrapT = THREE.RepeatWrapping; d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8;
  return d;
}
