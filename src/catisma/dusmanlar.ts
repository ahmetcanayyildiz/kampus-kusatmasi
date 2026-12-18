// Düşman, yapay zekâ durum makinesi ve havuzlu üretici.
// Durumlar: bekle → devriye → kovala → saldır → sendele → ölüm. Yakın dövüşçüler oyuncunun çevresine açılır
// (aynı anda en çok iki kişi vurur, diğerleri sırasını beklerken çevrede döner); uzaktan atanlar yana kayarak ateş eder.
import * as THREE from 'three';
import { CATISMA } from './ayarlar';
import { DUSMAN_TIPLERI, YEDEK_KIT, type DusmanTipi, type DusmanTurAdi, type YzAyar } from './dusmanTipleri';
import { KITLER, type Kit } from './dusmanModelleri';
import { Istatistik, sonum, aciSonum, type Olaylar, type Hedef, type HasarBilgi, type Kaynak, type HasarTuru, type HasarSistemi } from './temel';
import type { AtesOpts } from './mermiler';
import type { ParlamaHavuzu } from './efektler';

/** Düşmanlar gölge haritasına çizilsin mi? Düşük grafikte kapalı: her düşman parçası gölge için bir kez daha çizilir.
 *  Kapalıyken her düşmanın altına tek çizimlik yuvarlak bir taban gölgesi konur (DusmanHavuzu). */
let dusmanGolgesi = true;

export interface YzBaglam {
  oyuncu: THREE.Vector3;       // ayak
  gogus: THREE.Vector3;
  canli: boolean;              // oyuncu hedeflenebilir mi
  jetonlar: Set<Dusman>;
  yakinTarama(o: { kaynak: Kaynak; konum: THREE.Vector3; ileri: THREE.Vector3; menzil: number; yay: number; hasar: number; darbe?: number; tur?: HasarTuru }): number;
  ates(o: AtesOpts): void;
  parlama: ParlamaHavuzu;
  ses(ad: string, guc?: number): void;
  hasar: HasarSistemi;
  hedefler: Set<Hedef>;
}

type Durum = 'bekle' | 'devriye' | 'kovala' | 'saldir' | 'sendele' | 'olum';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _kus = new THREE.Vector3(), _coz = { x: 0, z: 0 };
const DUSMAN_RENK = new THREE.Color(1, 0.2, 0.6);

export class Dusman {
  readonly takim = 'dusman' as const;
  kok = new THREE.Group();
  gorsel = new THREE.Group();
  konum = this.kok.position;
  hiz = new THREE.Vector3();
  ev = new THREE.Vector3();
  itme = new THREE.Vector3();
  yon = 0; hedefYon = 0;
  aktif = false; dusuyor = false;
  private golgeli: THREE.Object3D[] = [];
  golgeAyarla(acik: boolean) { for (const o of this.golgeli) o.castShadow = acik; }
  tip: DusmanTipi; yz: YzAyar;
  yaricap: number; yerde: boolean; suzulme: number; nisanYuk = 0;
  ist: Istatistik;
  direnc: Partial<Record<HasarTuru, number>>;
  hedef: Hedef;
  /** Kaynak (hasar veren olarak): konum + sendelet (savuşturulunca) */
  kaynak: Kaynak;
  _t = Math.random() * 10;
  private parlama = 0; private denge = 0; private aciT = 0; private parcalaT = 0;
  sendeliyor = false; sendelerkenOldu = false;
  kalkanCan = 0; maksKalkan = 0; kalkanYenile = 0; kalkanVurusT = 0; kalkanTitreme = 0;
  fitil = 0; fitilSure = 0.55; private patlamaT = 0; private patladi = false; private oldurenKaynak: Kaynak | null = null;
  // yapay zekâ
  durum: Durum | null = null;
  zaman = 0; uyku = 0; nokta = new THREE.Vector3(); bitti = false;
  aci = (Math.random() * 2 - 1) * 1.3; yanYon = Math.random() < 0.5 ? -1 : 1; yanT = 0; bekleyenAtis = -1;
  salinim: null | { t: number; sure: number; vurdu: boolean } = null;
  karsilasma: unknown = null;
  /** Doluysa kararları sıradan yapay zekâ yerine bu verir (komutan.ts); sendeleme ve ölüm yine burada işler. */
  beyin: null | ((dt: number, c: YzBaglam) => void) = null;
  /** Kalkandan geçen hasarı son kez süzer (komutanın aşama sınırı) */
  suzgec: null | ((miktar: number) => number) = null;
  bitirilemez = false; sarsilmaz = false;
  /** GLB'de adı 'zirh' ile başlayan parçalar */
  private zirh: THREE.Object3D[] = [];
  private namlu = new THREE.Object3D();
  private malzemeler: (THREE.MeshStandardMaterial | THREE.MeshLambertMaterial)[] = [];
  private kit: Kit | null = null;
  private mikser: THREE.AnimationMixer | null = null;
  /** GLB modelde 'kalkan' adlı parça: kalkan kırılınca gizlenir */
  private glbKalkan: THREE.Object3D | null = null;
  private klipler: Record<string, THREE.AnimationAction> = {};
  private klip: THREE.AnimationAction | null = null;
  private saldiriKlipT = 0;
  bitince: () => void = () => {};
  uyar: () => void = () => {};

  constructor(private olaylar: Olaylar, public tur: DusmanTurAdi, gltf: { scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null) {
    const t = DUSMAN_TIPLERI[tur] as DusmanTipi;
    this.tip = t; this.yz = t.yz;
    this.yerde = t.yerde; this.yaricap = t.yaricap; this.suzulme = t.yerde ? 0 : t.suzulme ?? 2.3;
    this.direnc = { ...t.direnc };
    this.kok.add(this.gorsel);
    if (gltf) this.glbKur(gltf);
    else this.kitKur(t.kit ?? YEDEK_KIT[tur] ?? 'dron');
    this.gorsel.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.castShadow) this.golgeli.push(o); });
    this.golgeAyarla(dusmanGolgesi);
    this.ist = new Istatistik(olaylar, t.can, 0, 'dusman');
    this.fitilSure = t.yz.patlama?.fitil ?? 0.55;
    const ben = this;
    const merkez = new THREE.Vector3();
    this.kaynak = { takim: 'dusman', konum: this.konum, sendelet: () => this.sendelet() };
    this.hedef = {
      takim: 'dusman',
      get konum() { return merkez.copy(ben.konum).setY(ben.konum.y + ben.nisanYuk); },
      get yaricap() { return ben.yaricap; },
      ist: this.ist,
      direnc: this.direnc,
      vuruldu: (b) => this.vuruldu(b),
      oldu: (b) => this.oldu(b),
      hasarDegistir: (m, b) => {
        const s = t.kalkan ? this.kalkanSuzgeci(m, b) : m;
        return this.suzgec ? this.suzgec(s) : s;
      },
    };
    (this.hedef as Hedef & { dusman: Dusman }).dusman = this;
  }

  private glbKur(gltf: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }) {
    const t = this.tip;
    const obj = gltf.scene.clone(true);
    obj.scale.setScalar(t.olcek ?? 1);
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = !(m.material as THREE.Material).transparent; // enerji kalkanı gölge düşürmez
      const kopya = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
        // Oyundaki karakterler gibi mat Lambert (src/oyun/Karakter.tsx): ışık ve renk dünyayla aynı görünür.
        const st = x as THREE.MeshStandardMaterial;
        const c = new THREE.MeshLambertMaterial({
          name: st.name, map: st.map ?? null, color: st.map ? 0xffffff : st.color, transparent: st.transparent, opacity: st.opacity,
          emissive: st.emissive ?? 0x000000, emissiveMap: st.emissiveMap ?? null, emissiveIntensity: st.emissiveIntensity ?? 1,
          flatShading: !st.map, vertexColors: st.vertexColors, // parcaBirlestir.ts renkleri köşelere yazar
        });
        // komutan koyu odada seçilsin: kendi renginden hafif ışık
        if (this.tur === 'komutan' && c.emissive.getHex() === 0) c.emissive.copy(c.color).multiplyScalar(0.32);
        c.userData.isik = c.emissive.clone();
        this.malzemeler.push(c);
        return c;
      });
      m.material = Array.isArray(m.material) ? kopya : kopya[0];
    });
    this.gorsel.add(obj);
    if (t.namlu) { this.namlu.position.fromArray(t.namlu); obj.add(this.namlu); }
    else { this.namlu.position.set(0, 1, 0.8); this.gorsel.add(this.namlu); }
    this.nisanYuk = (t.govdeYukseklik ?? (this.yerde ? 0.8 : 0)) * (t.olcek ?? 1);
    this.glbKalkan = obj.getObjectByName('kalkan') ?? null;
    obj.traverse((o) => { if (o.name.startsWith('zirh')) this.zirh.push(o); });
    this.mikser = new THREE.AnimationMixer(obj);
    for (const c of gltf.animations) this.klipler[c.name] = this.mikser.clipAction(c);
  }
  private kitKur(ad: keyof typeof KITLER) {
    const k = KITLER[ad]();
    this.kit = k;
    this.gorsel.add(k.kok);
    for (const m of k.malzemeler) { m.userData.isik = m.emissive.clone(); this.malzemeler.push(m); }
    this.nisanYuk = this.tip.govdeYukseklik ?? (this.yerde ? 0.8 : 0);
    if (ad === 'muhafiz' && (this.tur === 'titan' || this.tur === 'komutan')) { k.kok.scale.setScalar(1.7); this.nisanYuk = 2.1; }
    this.namlu.position.set(0, this.nisanYuk, 0.6);
    this.gorsel.add(this.namlu);
  }

  private klipOyna(ad: string, birKez = false, gecis = 0.15) {
    const a = this.klipler[ad];
    if (!a) return;
    a.reset();
    a.setLoop(birKez ? THREE.LoopOnce : THREE.LoopRepeat, birKez ? 1 : Infinity);
    a.clampWhenFinished = birKez;
    a.setEffectiveWeight(1);
    a.play();
    if (this.klip && this.klip !== a) a.crossFadeFrom(this.klip, gecis, false);
    this.klip = a;
  }
  /** Saldırı klibini bir kez oynatır; süresini döndürür. */
  saldiriBasla() {
    const ad = this.tip.klipler?.saldiri;
    const a = ad ? this.klipler[ad] : undefined;
    if (!a || !ad) return 0.6;
    this.klipOyna(ad, true, 0.08);
    this.saldiriKlipT = a.getClip().duration;
    return this.saldiriKlipT;
  }
  zirhGoster(acik: boolean) { for (const z of this.zirh) z.visible = acik; }
  /** Adı verilen klibi bir kez oynatır. vurusAni: klibin vuruş karesi (0,5. saniye) bu ana denk gelsin. */
  oyna(ad: string, vurusAni = 0.5) {
    const k = this.klipler[ad] ? ad : this.tip.klipler?.saldiri ?? '', a = this.klipler[k];
    if (!a) return;
    this.klipOyna(k, true, 0.1);
    a.timeScale = 0.5 / Math.max(0.1, vurusAni);
    this.saldiriKlipT = a.getClip().duration / a.timeScale;
  }
  private klipGuncelle(dt: number) {
    const c = this.tip.klipler;
    if (!c) return;
    if (this.saldiriKlipT > 0) { this.saldiriKlipT -= dt; if (this.saldiriKlipT > 0) return; }
    const h = Math.hypot(this.hiz.x, this.hiz.z);
    const ad = h > 0.4 ? c.hareket : c.bekle;
    if (this.klip !== this.klipler[ad]) this.klipOyna(ad, false, 0.2);
    if (ad === c.hareket && this.klip) this.klip.timeScale = THREE.MathUtils.clamp(h / (this.tip.klipHizi || 2), 0.5, 2.2);
  }

  /** Kalkan: önden gelen vuruş kalkana gider. Enerji ×0,5, saçma ×1, kılıç ×2, ağır vuruş ×3 aşındırır. */
  private kalkanSuzgeci(m: number, { tur, kaynak, nokta, darbe }: Omit<HasarBilgi, 'hedef' | 'miktar'>) {
    if (this.kalkanCan <= 0 || this.ist.oldu) return m;
    const k = kaynak?.konum || nokta;
    if (!k || !this.tip.kalkan) return m;
    const dx = k.x - this.konum.x, dz = k.z - this.konum.z;
    const cos = (dx * Math.sin(this.yon) + dz * Math.cos(this.yon)) / (Math.hypot(dx, dz) || 1);
    if (cos < Math.cos(this.tip.kalkan.yay / 2)) return m;
    const c = darbe >= 1 ? 3 : tur === 'yakin' ? 2 : tur === 'kinetik' ? 1 : 0.5;
    this.kalkanCan = Math.max(0, this.kalkanCan - m * c);
    this.kalkanVurusT = 0.15;
    const kirildi = this.kalkanCan <= 0;
    const at = nokta ? nokta.clone() : this.hedef.konum.clone();
    this.olaylar.emit('dusman:kalkan', { dusman: this, nokta: at, kirildi });
    if (kirildi) { this.kalkanYenile = this.tip.kalkan.yenilenme; this.sendelet(); }
    return 0;
  }

  fitilYak() {
    if (this.fitil > 0 || this.patladi || this.ist.oldu) return;
    this.fitil = this.fitilSure;
    this.ctx?.ses('sarj', 0.5);
  }
  private ctx: YzBaglam | null = null;

  /** Alan patlaması: oyuncuya ve diğer düşmanlara mesafeyle azalan hasar. Oyuncu patlattıysa zincir sayılır. */
  private patla() {
    if (this.patladi) return;
    this.patladi = true; this.fitil = 0;
    const p = this.tip.yz.patlama, c = this.ctx;
    if (!p || !c) return;
    const at = this.hedef.konum.clone();
    const tehlike: Kaynak = { takim: 'tehlike', konum: at };
    const pay: Kaynak = this.oldurenKaynak?.takim === 'oyuncu' ? { takim: 'oyuncu', konum: at, zincir: true } : tehlike;
    for (const t of [...c.hedefler]) {
      if (t === this.hedef || t.ist.oldu) continue;
      const d = Math.max(0, t.konum.distanceTo(at) - t.yaricap);
      if (d > p.yaricap) continue;
      const k = 1 - (d / p.yaricap) * 0.6, dus = t.takim === 'dusman';
      c.hasar.uygula(t, p.hasar * k * (dus ? 1.4 : 1), { tur: 'enerji', kaynak: dus ? pay : tehlike, nokta: t.konum.clone(), darbe: 0.9 });
    }
    this.olaylar.emit('dusman:patladi', { dusman: this, konum: at, yaricap: p.yaricap });
  }

  dogur(konum: THREE.Vector3, yerY: (x: number, z: number) => number) {
    this.yerYuk = yerY;
    this.saldiriKlipT = 0; this.klip = null;
    this.ev.copy(konum);
    this.konum.copy(konum);
    this.konum.y = yerY(konum.x, konum.z) + this.suzulme;
    this.hiz.set(0, 0, 0); this.itme.set(0, 0, 0);
    this.kok.rotation.set(0, 0, 0);
    this.gorsel.rotation.z = 0; this.gorsel.rotation.x = 0; this.darbeT = 0; this.gorsel.visible = true; this.gorsel.scale.setScalar(1);
    this.dusuyor = false; this.aciT = 0; this.denge = 0; this.sendeliyor = false; this.parcalaT = 0;
    this.maksKalkan = this.kalkanCan = this.tip.kalkan?.can ?? 0;
    this.kalkanYenile = 0; this.fitil = 0; this.patlamaT = 0; this.patladi = false; this.oldurenKaynak = null;
    this.ist.sifirla();
    this.aktif = true; this.kok.visible = true;
    this.karsilasma = null; this.beyin = null; this.suzgec = null; this.bitirilemez = false; this.sarsilmaz = false; this.gorsel.position.y = 0;
    this.yzSifirla();
    this.mikser?.stopAllAction();
    if (this.tip.klipler) this.klipOyna(this.tip.klipler.bekle, false, 0);
    this.parlamaAyarla(0);
  }
  private yerYuk: (x: number, z: number) => number = () => 0;

  private parlamaAyarla(k: number) {
    for (const m of this.malzemeler) {
      const b = m.userData.isik as THREE.Color;
      m.emissive.setRGB(b.r + 0.9 * k * this.parlamaRenk[0], b.g + 0.9 * k * this.parlamaRenk[1], b.b + 0.9 * k * this.parlamaRenk[2]);
    }
  }
  namluKonumu(c: THREE.Vector3) { this.kok.updateWorldMatrix(true, true); return this.namlu.getWorldPosition(c); }

  /** isabet parlaması beyaz, sendeleme nabzı turuncu */
  private parlamaRenk: [number, number, number] = [1, 0.5, 0.28];
  /** vurulma sarsılması (0..1, söner): gövde ezilir ve vuruşun tersine yatar */
  private darbeT = 0;
  vuruldu(b: HasarBilgi) {
    this.parlama = 0.12;
    this.parlamaRenk = [0.6, 0.6, 0.6];
    this.parlamaAyarla(1);
    this.darbeT = Math.min(1, 0.55 + b.darbe * 0.6);
    this.uyan();
    const k = b.kaynak?.konum || b.nokta;
    if (k) {
      const dx = this.konum.x - k.x, dz = this.konum.z - k.z, d = Math.hypot(dx, dz) || 1;
      const yakin = b.tur === 'yakin';
      const h = (yakin ? 5 + 13 * b.darbe : 3 + 6 * b.darbe) / this.tip.kutle;
      this.itme.x += (dx / d) * h; this.itme.z += (dz / d) * h;
      if (this.tip.kutle < 3 && !this.salinim) { this.aciT = Math.max(this.aciT, 0.16 + 0.2 * b.darbe); this.hiz.multiplyScalar(0.25); }
    }
    if (this.ist.oldu) return;
    this.denge += b.miktar * (b.tur === 'yakin' ? 1 : 0.7) * (0.6 + b.darbe);
    if (this.denge >= this.tip.denge) this.sendelet();
  }
  sendelet(sure = this.tip.sendelemeSure) {
    if (this.ist.oldu || !this.aktif || this.sarsilmaz) return;
    this.denge = 0; this.saldiriKlipT = 0;
    if (this.durum !== 'sendele') this.durumAyarla('sendele');
    this.zaman = sure;
  }
  oldu(b: HasarBilgi) {
    if (this.tip.yz.patlama && !this.patladi) {
      this.oldurenKaynak = b.kaynak;
      this.patlamaT = this.fitil > 0 ? 0.01 : 0.12;
      this.fitil = 0;
    }
    this.parcalaT = this.tip.olumSure ?? 0.1; // patlama efekti gövdeyi örterken model gizlenir
    this.sendelerkenOldu = this.sendeliyor;
    this.durumAyarla('olum');
  }

  // ---------------- yapay zekâ ----------------
  private yzSifirla() {
    this.jetonBirak();
    this.aci = (Math.random() * 2 - 1) * 1.3;
    this.bitti = false; this.uyku = 0; this.salinim = null; this.bekleyenAtis = -1;
    this.durum = null;
    this.durumAyarla('bekle');
  }
  durumAyarla(d: Durum) {
    if (this.durum === d) return;
    const sakindi = this.durum === 'bekle' || this.durum === 'devriye' || this.durum === null;
    // çıkış
    if (this.durum === 'saldir') this.jetonBirak();
    if (this.durum === 'sendele') { this.sendeliyor = false; this.gorsel.rotation.z = 0; this.parlamaAyarla(0); this.olaylar.emit('dusman:sendele', { dusman: this, acik: false }); }
    this.durum = d;
    // giriş
    if (d === 'bekle') this.zaman = 1 + Math.random() * 1.5;
    else if (d === 'devriye') {
      const a = Math.random() * Math.PI * 2, r = Math.random() * this.yz.devriyeYaricap;
      this.nokta.set(this.ev.x + Math.cos(a) * r, 0, this.ev.z + Math.sin(a) * r);
    } else if (d === 'saldir') { this.zaman = this.yz.yakin ? this.yz.hazirlik ?? 0.4 : 0.5; this.salinim = null; this.bekleyenAtis = -1; }
    else if (d === 'sendele') {
      this.salinim = null; this.bekleyenAtis = -1; this.jetonBirak();
      this.sendeliyor = true;
      this.olaylar.emit('dusman:sendele', { dusman: this, acik: true });
    } else if (d === 'olum') {
      this.zaman = (this.yerde ? 0.9 : 0.7) + (this.tip.olumSure ?? 0);
      this.jetonBirak();
      this.yanYon = Math.random() < 0.5 ? -1 : 1;
      this.hiz.set((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2);
      this.salinim = null;
    }
    if (sakindi && d === 'kovala') this.uyar();
  }
  /** Hasar alınca (görmese bile) oyuncuyu fark et. */
  uyan() {
    this.uyku = 0;
    if (this.durum === 'bekle' || this.durum === 'devriye') this.durumAyarla('kovala');
  }
  private mesafe(c: YzBaglam) { return Math.hypot(this.konum.x - c.oyuncu.x, this.konum.z - c.oyuncu.z); }
  private goruyor(c: YzBaglam) {
    if (!c.canli) return false;
    const d = this.mesafe(c);
    if (this.uyku > 0) {
      if (d >= this.yz.saldiriMenzil * 2) return false;
      this.uyku = 0;
      return true;
    }
    return d < this.yz.gorme;
  }
  private jetonAl(c: YzBaglam) {
    if (this.yz.patlama) return true;
    if (c.jetonlar.has(this)) return true;
    if (c.jetonlar.size >= CATISMA.yz.enCokYakinSaldiran) return false;
    c.jetonlar.add(this);
    return true;
  }
  private jetonBirak() { this.ctx?.jetonlar.delete(this); }
  private bak(h: THREE.Vector3) { this.hedefYon = Math.atan2(h.x - this.konum.x, h.z - this.konum.z); }
  private yonel(h: THREE.Vector3, hiz: number, dt: number) {
    _a.set(h.x - this.konum.x, 0, h.z - this.konum.z);
    const d = _a.length();
    if (d < 1) return true;
    _a.multiplyScalar(hiz / d);
    this.hiz.lerp(_a, 1 - Math.exp(-4 * dt));
    this.hedefYon = Math.atan2(_a.x, _a.z);
    return false;
  }
  private kusatmaNoktasi(c: YzBaglam, r: number, don = 0) {
    if (don) {
      this.aci += don * this.yanYon;
      if (Math.abs(this.aci) > 1.2) { this.aci = Math.sign(this.aci) * 1.2; this.yanYon = -Math.sign(this.aci); }
    }
    const p = c.oyuncu, a = Math.atan2(this.konum.x - p.x, this.konum.z - p.z) + this.aci * 0.5;
    return _kus.set(p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r);
  }
  private yanaKay(c: YzBaglam, d: number, dt: number) {
    this.yanT -= dt;
    if (this.yanT <= 0) { this.yanT = 1.2 + Math.random() * 1.4; if (Math.random() < 0.65) this.yanYon = -this.yanYon; }
    _a.set(this.konum.x - c.oyuncu.x, 0, this.konum.z - c.oyuncu.z);
    const l = _a.length() || 1;
    _a.divideScalar(l);
    const r = this.yz.saldiriMenzil, ic = d < r * 0.55 ? 1 : d > r * 0.95 ? -1 : 0, h = this.yz.kovalamaHiz * 0.6;
    _b.set(-_a.z * this.yanYon * h + _a.x * ic * h, 0, _a.x * this.yanYon * h + _a.z * ic * h);
    this.hiz.lerp(_b, 1 - Math.exp(-3 * dt));
  }
  private atesEt(c: YzBaglam) {
    this.namluKonumu(_a);
    const s = this.yz.isabetsizlik ?? 0.05;
    _b.subVectors(c.gogus, _a).normalize();
    _b.x += (Math.random() - 0.5) * s * 2; _b.y += (Math.random() - 0.5) * s; _b.z += (Math.random() - 0.5) * s * 2;
    _b.normalize();
    const m = this.yz.mermi;
    c.ates({ baslangic: _a, yon: _b, hiz: this.yz.mermiHiz ?? 30, hasar: this.yz.hasar, tur: m?.tur ?? 'enerji', kaynak: this.kaynak, omur: 2.5, cesit: m?.cesit, olcek: m?.olcek });
    c.parlama.uret(_a, DUSMAN_RENK, 0.25, 0.08);
    c.ses('blaster', 0.4);
  }
  private yakinGuncelle(dt: number, c: YzBaglam): Durum | null {
    const y = this.yz;
    if (!c.canli) return 'devriye';
    if (this.salinim) {
      const s = this.salinim;
      s.t += dt;
      this.hiz.multiplyScalar(0.8);
      if (!s.vurdu && s.t >= (y.vurusAni ?? 0.4)) {
        s.vurdu = true;
        c.yakinTarama({ kaynak: this.kaynak, konum: this.konum, ileri: _a.set(Math.sin(this.yon), 0, Math.cos(this.yon)), menzil: y.vurusMenzil ?? 2.4, yay: y.vurusYay ?? 1.4, hasar: y.hasar, tur: 'yakin' });
      }
      if (s.t >= s.sure) { this.salinim = null; this.zaman = (y.saldiriAralik ?? 1.2) * (0.8 + Math.random() * 0.4); this.jetonBirak(); }
      return null;
    }
    const d = this.mesafe(c);
    if (d > y.saldiriMenzil * 2.2) return 'kovala';
    this.zaman -= dt;
    const vurabilir = this.zaman <= 0 && this.jetonAl(c);
    if (!vurabilir && this.zaman <= 0 && !c.jetonlar.has(this)) {
      // sırası gelmedi: oyuncunun çevresinde döner (baskı kurar ama yığılmaz)
      this.yonel(this.kusatmaNoktasi(c, y.saldiriMenzil * 1.7, dt * 0.6), y.kovalamaHiz * 0.55, dt);
      this.bak(c.oyuncu);
      return null;
    }
    if (d > y.saldiriMenzil * 0.85) this.yonel(c.oyuncu, y.kovalamaHiz * 0.7, dt);
    else this.hiz.multiplyScalar(0.85);
    this.bak(c.oyuncu);
    if (vurabilir && d < y.saldiriMenzil * 1.2 && y.patlama) { this.fitilYak(); this.zaman = 99; return null; }
    if (vurabilir && d < y.saldiriMenzil * 1.2) {
      this.salinim = { t: 0, vurdu: false, sure: this.saldiriBasla() };
      c.ses('kilic', 0.3);
    } else if (vurabilir) this.jetonBirak();
    return null;
  }
  private yzGuncelle(dt: number, c: YzBaglam) {
    if (this.uyku > 0) this.uyku -= dt;
    let sonraki: Durum | null = null;
    const y = this.yz;
    switch (this.durum) {
      case 'bekle':
        this.hiz.multiplyScalar(0.9);
        if (this.goruyor(c)) sonraki = 'kovala';
        else if ((this.zaman -= dt) <= 0) sonraki = 'devriye';
        break;
      case 'devriye':
        if (this.goruyor(c)) sonraki = 'kovala';
        else if (this.yonel(this.nokta, y.devriyeHiz, dt)) sonraki = 'bekle';
        break;
      case 'kovala': {
        const d = this.mesafe(c);
        if (!c.canli || d > y.kaybetme) sonraki = 'devriye';
        else if (d < y.saldiriMenzil) sonraki = 'saldir';
        else if (y.yakin && d < CATISMA.yz.kusatmaMenzil) this.yonel(this.kusatmaNoktasi(c, y.saldiriMenzil * 0.85), y.kovalamaHiz, dt);
        else this.yonel(c.oyuncu, y.kovalamaHiz, dt);
        break;
      }
      case 'saldir': {
        if (y.yakin) { sonraki = this.yakinGuncelle(dt, c); break; }
        if (this.bekleyenAtis >= 0) {
          this.hiz.multiplyScalar(0.9);
          this.bak(c.oyuncu);
          this.bekleyenAtis -= dt;
          if (this.bekleyenAtis < 0 && c.canli) this.atesEt(c);
          break;
        }
        const d = this.mesafe(c);
        if (!c.canli) { sonraki = 'devriye'; break; }
        if (d > y.saldiriMenzil * 1.3) { sonraki = 'kovala'; break; }
        this.yanaKay(c, d, dt);
        this.bak(c.oyuncu);
        if ((this.zaman -= dt) <= 0) {
          this.zaman = (y.atisAralik ?? 1.4) * (0.8 + Math.random() * 0.4);
          if (y.atisAni) { this.saldiriBasla(); this.bekleyenAtis = y.atisAni; } else this.atesEt(c);
        }
        break;
      }
      case 'sendele':
        this.hiz.multiplyScalar(0.8);
        if ((this.zaman -= dt) <= 0) sonraki = 'kovala';
        break;
      case 'olum':
        this.dusuyor = true;
        if (this.yerde) {
          this.hiz.multiplyScalar(0.85);
          this.kok.rotation.z = THREE.MathUtils.lerp(this.kok.rotation.z, this.yanYon * 1.3, 1 - Math.exp(-8 * dt));
          if (this.zaman < 0.9) this.konum.y -= dt * 0.6;
        } else this.kok.rotation.z += dt * 4;
        if ((this.zaman -= dt) <= 0 && !this.bitti) { this.bitti = true; this.bitince(); }
        break;
    }
    if (sonraki) this.durumAyarla(sonraki);
  }

  guncelle(dt: number, c: YzBaglam, hareketEdebilir: (x: number, z: number, r: number, cikti: { x: number; z: number }) => boolean) {
    if (!this.aktif) return;
    this.ctx = c;
    this.ist.guncelle(dt);
    if (this.patlamaT > 0) { this.patlamaT -= dt; if (this.patlamaT <= 0) this.patla(); }
    if (this.fitil > 0 && !this.ist.oldu) {
      this.fitil -= dt;
      this.hiz.multiplyScalar(Math.exp(-6 * dt));
      if (this.fitil <= 0) {
        this.fitil = 0.001; this.oldurenKaynak = null;
        this.patla();
        c.hasar.uygula(this.hedef, 999, { tur: 'enerji', kaynak: null });
      }
    }
    if (this.kalkanVurusT > 0) this.kalkanVurusT -= dt;
    if (this.tip.kalkan && this.kalkanCan <= 0 && !this.ist.oldu) {
      this.kalkanYenile -= dt;
      this.kalkanTitreme = this.kalkanYenile < 1 ? (Math.sin(this._t * 30) > 0 ? 1 : 0) : 0;
      if (this.kalkanYenile <= 0) { this.kalkanCan = this.tip.kalkan.can; this.kalkanTitreme = 0; this.olaylar.emit('dusman:kalkan', { dusman: this, geri: true }); }
    }
    if (this.parcalaT > 0) { this.parcalaT -= dt; if (this.parcalaT <= 0) this.gorsel.visible = false; }
    if (this.aciT > 0 && !this.ist.oldu) { this.aciT -= dt; this.hiz.multiplyScalar(Math.exp(-10 * dt)); }
    else if (this.beyin && this.durum !== 'sendele' && this.durum !== 'olum') this.beyin(dt, c);
    else this.yzGuncelle(dt, c);
    this._t += dt;
    const ox = this.konum.x, oz = this.konum.z;
    let nx = ox + (this.hiz.x + this.itme.x) * dt, nz = oz + (this.hiz.z + this.itme.z) * dt;
    this.itme.multiplyScalar(Math.exp(-9 * dt));
    if (this.denge > 0) this.denge = Math.max(0, this.denge - this.tip.denge * 0.45 * dt);
    // binalar: yer düşmanı duvarı kayarak geçer; uçan da bina içine girmez
    if (!this.ist.oldu) {
      if (!hareketEdebilir(nx, nz, this.yaricap * 0.8, _coz)) { nx = ox; nz = oz; this.hiz.multiplyScalar(0.2); this.itme.set(0, 0, 0); }
      else { nx = _coz.x; nz = _coz.z; }
      // oyuncunun içine girme
      if (this.yerde) {
        const dx = nx - c.oyuncu.x, dz = nz - c.oyuncu.z, d = Math.hypot(dx, dz), en = this.yaricap + CATISMA.oyuncu.yaricap;
        if (d < en && d > 1e-4) { nx = c.oyuncu.x + (dx / d) * en; nz = c.oyuncu.z + (dz / d) * en; }
      }
    }
    this.konum.x = nx; this.konum.z = nz;
    const zemin = this.yerYuk(nx, nz);
    if (this.yerde) { if (!this.dusuyor) this.konum.y = sonum(this.konum.y, zemin, 18, dt); }
    else if (this.dusuyor) { this.hiz.y -= 14 * dt; this.konum.y = Math.max(zemin + 0.4, this.konum.y + this.hiz.y * dt); }
    else this.konum.y = sonum(this.konum.y, zemin + this.suzulme + Math.sin(this._t * 2.1) * 0.18, 4, dt);
    this.yon = aciSonum(this.yon, this.hedefYon, 6, dt);
    this.gorsel.rotation.y = this.yon;
    if (!this.yerde && !this.dusuyor) this.gorsel.rotation.z = sonum(this.gorsel.rotation.z, -this.hiz.x * 0.03, 5, dt);
    if (this.parlama > 0) {
      this.parlama -= dt;
      if (this.parlama <= 0) this.parlamaRenk = [1, 0.5, 0.28];
      this.parlamaAyarla(Math.max(0, this.parlama / 0.12));
    }
    if (this.darbeT > 0) {
      this.darbeT = Math.max(0, this.darbeT - dt * 7);
      const k = this.darbeT * this.darbeT;
      this.gorsel.scale.set(1 + 0.1 * k, 1 - 0.12 * k, 1 + 0.1 * k);
      this.gorsel.rotation.x = -0.32 * k;
    }
    else if (this.sendeliyor) {
      // sendeleme: turuncu nabız + sallanma (bitirici için okunur işaret)
      this.parlamaAyarla(0.35 + 0.3 * Math.sin(this._t * 14));
      this.gorsel.rotation.z = Math.sin(this._t * 18) * 0.07;
    }
    if (this.mikser) { if (!this.ist.oldu) this.klipGuncelle(dt); this.mikser.update(dt); }
    if (this.kit) this.kit.canlandir(dt, this);
    if (this.glbKalkan) this.glbKalkan.visible = this.kalkanCan > 0 || this.kalkanTitreme > 0;
  }
  kapat() { this.aktif = false; this.kok.visible = false; this.jetonBirak(); }
  dispose() {
    this.mikser?.stopAllAction();
    for (const m of this.malzemeler) m.dispose();
    for (const m of this.kit?.ekstra ?? []) m.dispose();
    this.kok.removeFromParent();
  }
}

export type Modeller = Partial<Record<DusmanTurAdi, { scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null>>;

/** Düşman havuzu: ölen düşman havuza döner, yeniden kullanılır. */
export class DusmanHavuzu {
  havuz: Dusman[] = [];
  olduren = 0;
  constructor(private sahne: THREE.Object3D, private olaylar: Olaylar, private modeller: Modeller, private kaydet: (h: Hedef) => void, private sil: (h: Hedef) => void,
    private yerY: (x: number, z: number) => number, private enCok = CATISMA.enCokDusman) { this.taban = this.tabanKur(); }
  get aktifSayi() { let n = 0; for (const e of this.havuz) if (e.aktif) n++; return n; }
  /** Gölge haritası kapalıyken düşmanların altındaki yuvarlak gölgeler: hepsi tek çizim */
  private taban: THREE.InstancedMesh;
  private tabanKur() {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.enCok);
    m.frustumCulled = false; m.visible = false; m.renderOrder = 1;
    this.sahne.add(m);
    return m;
  }
  private tabanM = new THREE.Matrix4();
  private tabanS = new THREE.Vector3();
  private tabanQ = new THREE.Quaternion();
  private tabanP = new THREE.Vector3();
  /** Düşük grafikte düşman gölgelerini kapatır (src/catisma/Catisma.tsx çağırır). */
  golgeAyarla(acik: boolean) { dusmanGolgesi = acik; for (const e of this.havuz) e.golgeAyarla(acik); }
  private al(tur: DusmanTurAdi) {
    let e = this.havuz.find((x) => !x.aktif && x.tur === tur);
    if (!e && this.havuz.filter((x) => x.aktif).length < this.enCok) {
      const yeni = new Dusman(this.olaylar, tur, this.modeller[tur] ?? null);
      yeni.bitince = () => this.birak(yeni, true);
      yeni.uyar = () => this.yakiniUyar(yeni);
      this.sahne.add(yeni.kok);
      this.havuz.push(yeni);
      e = yeni;
    }
    return e ?? null;
  }
  /** Modeli önceden kurar (doğunca takılma olmasın). */
  hazirla(tur: DusmanTurAdi) { const e = this.al(tur); if (e && !e.aktif) e.kok.visible = false; }
  dogur(konum: THREE.Vector3, tur: DusmanTurAdi) {
    const e = this.al(tur);
    if (!e) return null;
    e.dogur(konum, this.yerY);
    this.kaydet(e.hedef);
    this.olaylar.emit('dusman:dogdu', { dusman: e });
    return e;
  }
  /** Grup uyarısı: biri fark edince çevresindekiler de saldırıya geçer. */
  yakiniUyar(kaynak: Dusman, r = CATISMA.yz.uyariYaricap) {
    for (const e of this.havuz) {
      if (e === kaynak || !e.aktif || e.ist.oldu) continue;
      if (e.konum.distanceTo(kaynak.konum) <= r) e.uyan();
    }
  }
  birak(e: Dusman, olduruldu = false) {
    if (olduruldu) { this.olduren++; this.olaylar.emit('dusman:bitti', { dusman: e }); }
    this.sil(e.hedef);
    e.kapat();
  }
  hepsiniKaldir() { for (const e of this.havuz) if (e.aktif) this.birak(e); }
  guncelle(dt: number, c: YzBaglam, hareket: (x: number, z: number, r: number, o: { x: number; z: number }) => boolean) {
    for (const e of this.havuz) if (e.aktif) e.guncelle(dt, c, hareket);
    // yer düşmanları birbirinin içine girmesin
    const l = this.havuz;
    for (let i = 0; i < l.length; i++) {
      const a = l[i];
      if (!a.aktif || !a.yerde || a.ist.oldu) continue;
      for (let j = i + 1; j < l.length; j++) {
        const b = l[j];
        if (!b.aktif || !b.yerde || b.ist.oldu) continue;
        const dx = b.konum.x - a.konum.x, dz = b.konum.z - a.konum.z, d = Math.hypot(dx, dz), en = a.yaricap + b.yaricap;
        if (d >= en || d < 1e-4) continue;
        const it = (en - d) / 2 / d;
        a.konum.x -= dx * it; a.konum.z -= dz * it; b.konum.x += dx * it; b.konum.z += dz * it;
      }
    }
    // taban gölgeleri
    let n = 0;
    if (!dusmanGolgesi) {
      for (const e of l) {
        if (!e.aktif || !e.kok.visible || !e.gorsel.visible || n >= this.enCok) continue;
        const r = e.yaricap * 1.15 * (e.ist.oldu ? 0.7 : 1);
        this.tabanP.set(e.konum.x, this.yerY(e.konum.x, e.konum.z) + 0.05, e.konum.z);
        this.tabanS.set(r, 1, r);
        this.taban.setMatrixAt(n++, this.tabanM.compose(this.tabanP, this.tabanQ, this.tabanS));
      }
    }
    this.taban.count = n;
    this.taban.visible = n > 0;
    if (n > 0) this.taban.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const e of this.havuz) e.dispose(); this.havuz.length = 0;
    this.taban.removeFromParent(); this.taban.geometry.dispose(); (this.taban.material as THREE.Material).dispose(); this.taban.dispose();
  }
}
