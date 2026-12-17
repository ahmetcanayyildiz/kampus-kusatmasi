// Düz zeminde 2B çarpışma: daire (oyuncu / araba) ile duvar parçaları ve ağaç gövdeleri.
import { katiBinalar, duvarlar, icinde, type Nokta } from '../veri';

const H = 8; // ızgara hücresi (m)
const anahtar = (ix: number, iz: number) => (ix + 2048) * 4096 + (iz + 2048);

class Carpisma {
  /** Doluysa bütün sorular bu ayrı mekâna sorulur (mekiğin içi); kampüsün duvarları ve ağaçları sayılmaz. */
  oda: Carpisma | null = null;
  yeniOda() { return new Carpisma(); }
  private sx: number[] = []; private sz: number[] = []; private ex: number[] = []; private ez: number[] = []; private sh: number[] = [];
  private segIzgara = new Map<number, number[]>();
  private dx: number[] = []; private dz: number[] = []; private dr: number[] = [];
  private daireIzgara = new Map<number, number[]>();
  private cokgenler: { poly: Nokta[]; x0: number; x1: number; z0: number; z1: number; ic: boolean }[] = [];

  ekleParca(ax: number, az: number, bx: number, bz: number, h: number) {
    const i = this.sx.length;
    this.sx.push(ax); this.sz.push(az); this.ex.push(bx); this.ez.push(bz); this.sh.push(h);
    const x0 = Math.floor(Math.min(ax, bx) / H), x1 = Math.floor(Math.max(ax, bx) / H);
    const z0 = Math.floor(Math.min(az, bz) / H), z1 = Math.floor(Math.max(az, bz) / H);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const a = anahtar(ix, iz);
      let l = this.segIzgara.get(a);
      if (!l) this.segIzgara.set(a, (l = []));
      l.push(i);
    }
  }
  ekleCokgen(poly: Nokta[], h: number) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) this.ekleParca(poly[j][0], poly[j][1], poly[i][0], poly[i][1], h);
    this.alanEkle(poly);
  }
  /** İçine girilebilen binanın alanı: duvarları ayrıca eklenir; oyuncu içine yürüyebilir, düşman orada doğmaz. */
  alanEkle(poly: Nokta[], ic = false) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    this.cokgenler.push({ poly, x0, x1, z0, z1, ic });
  }
  ekleCizgi(pts: Nokta[], h: number) {
    for (let i = 0; i < pts.length - 1; i++) this.ekleParca(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], h);
  }
  ekleDaire(x: number, z: number, r: number) {
    const i = this.dx.length;
    this.dx.push(x); this.dz.push(z); this.dr.push(r);
    const a = anahtar(Math.floor(x / H), Math.floor(z / H));
    let l = this.daireIzgara.get(a);
    if (!l) this.daireIzgara.set(a, (l = []));
    l.push(i);
  }
  /** Nokta bir binanın içinde mi? `icDahil`: içine girilebilen binaları da say (doğma noktası denetimi). */
  icindeMi(x: number, z: number, icDahil = false): boolean {
    if (this.oda) return this.oda.icindeMi(x, z, icDahil);
    for (const c of this.cokgenler) if ((icDahil || !c.ic) && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && icinde(x, z, c.poly)) return true;
    return false;
  }
  /** Daireyi engellerin dışına iter. Sonuç `cikti` içine yazılır; çarpma olduysa true. */
  coz(x: number, z: number, r: number, cikti: { x: number; z: number }): boolean {
    if (this.oda) return this.oda.coz(x, z, r, cikti);
    let carpti = false;
    for (let tur = 0; tur < 3; tur++) {
      let itildi = false;
      const x0 = Math.floor((x - r) / H), x1 = Math.floor((x + r) / H), z0 = Math.floor((z - r) / H), z1 = Math.floor((z + r) / H);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const a = anahtar(ix, iz);
        const l = this.segIzgara.get(a);
        if (l) for (const i of l) {
          const ax = this.sx[i], az = this.sz[i], ux = this.ex[i] - ax, uz = this.ez[i] - az;
          const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
          const px = x - (ax + t * ux), pz = z - (az + t * uz);
          const d = Math.hypot(px, pz);
          if (d < r) {
            if (d > 1e-5) { x += (px / d) * (r - d); z += (pz / d) * (r - d); }
            else { const n = Math.hypot(ux, uz) || 1; x += (-uz / n) * r; z += (ux / n) * r; }
            itildi = carpti = true;
          }
        }
        const dl = this.daireIzgara.get(a);
        if (dl) for (const i of dl) {
          const px = x - this.dx[i], pz = z - this.dz[i], rr = r + this.dr[i];
          const d = Math.hypot(px, pz);
          if (d < rr && d > 1e-5) { x += (px / d) * (rr - d); z += (pz / d) * (rr - d); itildi = carpti = true; }
        }
      }
      if (!itildi) break;
    }
    cikti.x = x; cikti.z = z;
    return carpti;
  }
  /**
   * Kısa bir 3B doğru parçası (mermi adımı, görüş hattı) bir bina duvarına çarpıyor mu?
   * Çarpıyorsa parçanın oranı (0..1), çarpmıyorsa -1. Bellek ayırmaz (çatışma her karede çağırır).
   */
  parcaKesisim(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    if (this.oda) return this.oda.parcaKesisim(ax, ay, az, bx, by, bz);
    const dx = bx - ax, dz = bz - az;
    let en = 2;
    const x0 = Math.floor(Math.min(ax, bx) / H), x1 = Math.floor(Math.max(ax, bx) / H);
    const z0 = Math.floor(Math.min(az, bz) / H), z1 = Math.floor(Math.max(az, bz) / H);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const l = this.segIzgara.get(anahtar(ix, iz));
      if (!l) continue;
      for (const i of l) {
        const sx = this.sx[i], sz = this.sz[i], ux = this.ex[i] - sx, uz = this.ez[i] - sz;
        const payda = dx * uz - dz * ux;
        if (Math.abs(payda) < 1e-9) continue;
        const t = ((sx - ax) * uz - (sz - az) * ux) / payda;
        const u = ((sx - ax) * dz - (sz - az) * dx) / payda;
        if (t >= 0 && t < en && u >= 0 && u <= 1 && ay + (by - ay) * t < this.sh[i]) en = t;
      }
    }
    return en <= 1 ? en : -1;
  }
  /** (ox,oz)'dan (dx,dz) birim yönünde ışın; en yakın duvara uzaklık (yoksa maks). yFn: o uzaklıktaki ışın yüksekliği */
  isin(ox: number, oz: number, dx: number, dz: number, maks: number, yFn: (t: number) => number): number {
    let en = maks;
    const adim = H * 0.75;
    const gorulen = new Set<number>();
    for (let s = 0; s <= maks + adim; s += adim) {
      const px = ox + dx * Math.min(s, maks), pz = oz + dz * Math.min(s, maks);
      const cx = Math.floor(px / H), cz = Math.floor(pz / H);
      for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
        const l = this.segIzgara.get(anahtar(ix, iz));
        if (!l) continue;
        for (const i of l) {
          if (gorulen.has(i)) continue;
          gorulen.add(i);
          const ax = this.sx[i], az = this.sz[i], ux = this.ex[i] - ax, uz = this.ez[i] - az;
          const payda = dx * uz - dz * ux;
          if (Math.abs(payda) < 1e-9) continue;
          const t = ((ax - ox) * uz - (az - oz) * ux) / payda;
          const u = ((ax - ox) * dz - (az - oz) * dx) / payda;
          if (t > 0 && t < en && u >= 0 && u <= 1 && yFn(t) < this.sh[i]) en = t;
        }
      }
    }
    return en;
  }
}

export const carpisma = new Carpisma();
for (const b of katiBinalar) {
  if (b.g.ic) carpisma.alanEkle(b.poly, true); // duvarlarını ve kapı boşluğunu iç bileşeni ekler
  else carpisma.ekleCokgen(b.poly, b.zemin + b.yukseklik);
}
void duvarlar; // istinat duvarları yalnızca görsel (yolu kesmesinler)
