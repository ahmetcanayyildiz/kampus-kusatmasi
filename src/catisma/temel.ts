// Çatışmanın temel taşları: olay yolu, can/enerji istatistiği, hasar sistemi ve ortak türler.
import * as THREE from 'three';

type Dinleyici = (veri: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Küçük olay yolu: sistemler birbirini bilmeden haberleşir (vuruş hissi, stil, HUD, ses). */
export class Olaylar {
  private d = new Map<string, Set<Dinleyici>>();
  on(ad: string, f: Dinleyici) {
    let s = this.d.get(ad);
    if (!s) this.d.set(ad, (s = new Set()));
    s.add(f);
    return () => { s!.delete(f); };
  }
  emit(ad: string, veri: unknown = {}) {
    const s = this.d.get(ad);
    if (s) for (const f of s) f(veri);
  }
  temizle() { this.d.clear(); }
}

export type Takim = 'oyuncu' | 'dusman' | 'tehlike';
export type HasarTuru = 'enerji' | 'kinetik' | 'yakin';

/** Can ve enerji. Enerji silah kullanımıyla azalır, kısa bir gecikmeden sonra dolar. */
export class Istatistik {
  can: number; enerji: number; koruma = 0;
  private bekle = 0;
  constructor(private olaylar: Olaylar, public maksCan: number, public maksEnerji = 0, private sahip: Takim = 'dusman',
    public enerjiDolum = 16, public dolumGecikme = 0.9, public hasarSonrasiKoruma = 0) {
    this.can = maksCan; this.enerji = maksEnerji;
  }
  get oldu() { return this.can <= 0; }
  hasarAl(miktar: number) {
    if (this.oldu || this.koruma > 0 || miktar <= 0) return 0;
    const once = this.can;
    this.can = Math.max(0, this.can - miktar);
    if (this.hasarSonrasiKoruma) this.koruma = this.hasarSonrasiKoruma;
    const verilen = once - this.can;
    this.olaylar.emit(`${this.sahip}:hasar`, { miktar: verilen, can: this.can });
    if (this.oldu) this.olaylar.emit(`${this.sahip}:oldu`, {});
    return verilen;
  }
  iyiles(m: number) { if (!this.oldu) this.can = Math.min(this.maksCan, this.can + m); }
  enerjiHarca(m: number) {
    if (this.enerji < m) return false;
    this.enerji -= m; this.bekle = 0;
    return true;
  }
  enerjiEkle(m: number) { if (!this.oldu) this.enerji = Math.min(this.maksEnerji, this.enerji + m); }
  sifirla() { this.can = this.maksCan; this.enerji = this.maksEnerji; this.bekle = 0; this.koruma = 0; }
  guncelle(dt: number) {
    if (this.koruma > 0) this.koruma -= dt;
    this.bekle += dt;
    if (this.bekle > this.dolumGecikme && this.enerji < this.maksEnerji) this.enerji = Math.min(this.maksEnerji, this.enerji + this.enerjiDolum * dt);
  }
}

export interface HasarBilgi {
  hedef: Hedef; miktar: number; tur: HasarTuru; kaynak: Kaynak | null; nokta: THREE.Vector3 | null; darbe: number;
}
/** Hasarın kaynağı: oyuncu, düşman ya da patlama. zincir: oyuncunun patlattığı böceğin hasarı. */
export interface Kaynak { takim: Takim; konum: THREE.Vector3; zincir?: boolean; sendelet?: () => void }

/** Hasar alabilen her şey (oyuncu, düşman gövdesi). */
export interface Hedef {
  takim: Takim;
  konum: THREE.Vector3;
  yaricap: number;
  ist: Istatistik;
  direnc?: Partial<Record<HasarTuru, number>>;
  hasarDegistir?: (miktar: number, b: Omit<HasarBilgi, 'hedef' | 'miktar'>) => number;
  vuruldu?: (b: HasarBilgi) => void;
  oldu?: (b: HasarBilgi) => void;
}

/** Hasar uygulamanın tek noktası. darbe (0..1): vuruşun ağırlığı → geri itme, sendeleme, his. */
export class HasarSistemi {
  constructor(private olaylar: Olaylar) {}
  uygula(hedef: Hedef, miktar: number, { tur = 'enerji', kaynak = null, nokta = null, darbe = 0.3 }: Partial<Omit<HasarBilgi, 'hedef' | 'miktar'>> = {}) {
    if (hedef.ist.oldu) return 0;
    if (kaynak && kaynak.takim === hedef.takim) return 0; // dost ateşi yok
    let son = miktar * (hedef.direnc?.[tur] ?? 1);
    if (hedef.hasarDegistir) son = hedef.hasarDegistir(son, { tur, kaynak, nokta, darbe });
    const verilen = hedef.ist.hasarAl(son);
    if (verilen <= 0) return 0;
    const b: HasarBilgi = { hedef, miktar: verilen, tur, kaynak, nokta, darbe };
    hedef.vuruldu?.(b);
    this.olaylar.emit('catisma:hasar', b);
    if (hedef.ist.oldu) {
      hedef.oldu?.(b);
      this.olaylar.emit('catisma:olum', b);
    }
    return verilen;
  }
}

// --- küçük matematik yardımcıları ---
export const sonum = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));
export function aciSonum(a: number, b: number, l: number, dt: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-l * dt));
}
