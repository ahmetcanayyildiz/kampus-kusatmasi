// Silahlar (göz hizası görünümü): enerji kılıcı, blaster (şarjlı atış), pompalı ve plazma tüfeği.
// Modeller public/catisma/silahlar/*.glb dosyalarından gelir (Blender'da yapıldı: modelleme/silahlar.py, tutan
// eller dahil); dosya yüklenemezse kodla çizilen yedek model kullanılır. Kameraya bağlı "el" grubunda durur,
// namlu kameranın önüne bakar (-Z).
// Kılıç: 3 vuruşluk kombo, sağ tıkla blok / savuşturma, savuşturma sırasında sol tık karşı saldırı.
import * as THREE from 'three';
import type { HasarTuru, Kaynak, Olaylar } from './temel';
import type { AtesOpts } from './mermiler';
import { Iz, Isima, type Efektler, type ParlamaHavuzu } from './efektler';
import type { Istatistik } from './temel';

/** Silahların dış dünyadan gördüğü her şey (CatismaYoneticisi kurar). */
export interface SilahBaglam {
  ist: Istatistik;
  kaynak: Kaynak;                         // oyuncu (takım + ayak konumu)
  ileri: THREE.Vector3;                   // yatay bakış yönü (her kare güncellenir)
  kamera: THREE.PerspectiveCamera;
  sahne: THREE.Object3D;
  nisan(menzil: number, cikti: THREE.Vector3): THREE.Vector3; // nişangâhın gösterdiği dünya noktası
  ates(o: AtesOpts): void;
  yakinTarama(o: { menzil: number; yay: number; hasar: number; darbe: number; tur: HasarTuru }): number;
  parlama: ParlamaHavuzu;
  efekt: Efektler;
  ses(ad: string, guc?: number): void;
  olaylar: Olaylar;
  sarsinti(x: number): void;
  tekme(x: number): void;                 // nişanın yukarı kayması (radyan)
}

const lam = (renk: number, opts: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: renk, flatShading: true, ...opts });
const kutu = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); return k;
};
const silindir = (r0: number, r1: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, yatay = true) => {
  const k = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 7), m);
  if (yatay) k.rotation.x = Math.PI / 2;
  k.position.set(x, y, z);
  return k;
};

export abstract class Silah {
  model = new THREE.Group();
  namlu = new THREE.Object3D();
  bekleme = 0;
  /** 0..1 göstergesi (şarj ya da ısı) ve adı; HUD okur */
  gosterge = 0; gostergeAd = '';
  otomatik = false;
  geriTepme = 0;         // görünüm modeli için (0..1, söner)
  /** GLB modeli kuruldu mu (tutucunun ölçeği ve yeri buna göre seçilir) */
  glb = false;
  constructor(public id: string, public ad: string, public tur: 'yakin' | 'uzak', public enerjiMaliyet: number, public beklemeSure: number) {
    this.model.visible = false;
    this.model.add(this.namlu);
  }
  get hazir() { return this.bekleme <= 0; }
  /** Blender'dan gelen modeli kodla çizilenin yerine koyar. Malzemeler oyunun ışığına uysun diye Lambert'e,
   *  adı isik_ ile başlayanlar ışıktan etkilenmeyen MeshBasicMaterial'a çevrilir. 'namlu' boş nesnesi mermi çıkışıdır. */
  modelKur(kaynak: THREE.Object3D) {
    for (const c of [...this.model.children]) {
      if (this.korunan(c)) continue;
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
      this.model.remove(c);
    }
    const obj = kaynak.clone(true);
    const cevrilen = new Map<string, THREE.Material>();
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const cevir = (x: THREE.Material) => {
        let y = cevrilen.get(x.name);
        if (!y) {
          const renk = (x as THREE.MeshStandardMaterial).color ?? new THREE.Color(1, 1, 1);
          y = this.malzemeCevir(x.name, renk);
          cevrilen.set(x.name, y);
        }
        return y;
      };
      m.material = Array.isArray(m.material) ? m.material.map(cevir) : cevir(m.material);
    });
    const n = obj.getObjectByName('namlu');
    if (n) this.namlu.position.copy(n.position);
    this.model.add(obj);
    this.glb = true;
    this.glbKuruldu(obj);
  }
  protected korunan(o: THREE.Object3D) { return o === this.namlu; }
  protected malzemeCevir(ad: string, renk: THREE.Color): THREE.Material {
    return ad.startsWith('isik_') ? new THREE.MeshBasicMaterial({ color: renk }) : new THREE.MeshLambertMaterial({ color: renk, flatShading: true });
  }
  protected glbKuruldu(_obj: THREE.Object3D) { /* alt sınıf */ }
  etkin(acik: boolean) { this.model.visible = acik; }
  dene(b: SilahBaglam) {
    if (!this.hazir) return false;
    if (!b.ist.enerjiHarca(this.enerjiMaliyet)) {
      b.ses('red', 0.5);
      b.olaylar.emit('silah:enerji-yok', {});
      this.bekleme = 0.25;
      return false;
    }
    this.bekleme = this.beklemeSure;
    this.kullan(b);
    return true;
  }
  abstract kullan(b: SilahBaglam): void;
  ikincil(_b: SilahBaglam, _basili: boolean, _dt: number) { /* alt sınıf */ }
  tetik(_basili: boolean, _dt: number) { /* seri atış */ }
  guncelle(dt: number) {
    if (this.bekleme > 0) this.bekleme -= dt;
    this.geriTepme = Math.max(0, this.geriTepme - dt * 7);
  }
  dispose() {
    this.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    });
    this.model.removeFromParent();
  }
}

// ---------------- uzak silahlar ----------------
const _nisan = new THREE.Vector3(), _namlu = new THREE.Vector3(), _yon = new THREE.Vector3();
const _sag = new THREE.Vector3(), _ust = new THREE.Vector3(), _d = new THREE.Vector3();

abstract class UzakSilah extends Silah {
  constructor(id: string, ad: string, enerji: number, bekleme: number, public menzil: number, public tepme: { sarsinti: number; tekme: number }) {
    super(id, ad, 'uzak', enerji, bekleme);
  }
  /** namludan nişangâhın gösterdiği noktaya birim yön (paylaşılan vektör) */
  protected nisanAl(b: SilahBaglam) {
    b.nisan(this.menzil, _nisan);
    this.model.updateWorldMatrix(true, true);
    this.namlu.getWorldPosition(_namlu);
    return _yon.copy(_nisan).sub(_namlu).normalize();
  }
  protected tep(b: SilahBaglam, carpan = 1) {
    b.sarsinti(this.tepme.sarsinti * carpan);
    b.tekme(this.tepme.tekme * carpan);
    this.geriTepme = Math.min(1, 0.6 * carpan);
  }
}

const NAMLU_RENK = new THREE.Color(1, 0.6, 0.25);
const SARJ_RENK = new THREE.Color(1, 0.9, 0.5);
const SARJ = { sure: 0.6, enerji: 20, hasar: 55, hiz: 80, delme: 3 };

/** Blaster: tek atış; sağ tık basılı tut → bırak: 0,6 sn dolan, düşmanların içinden geçen ağır mermi. */
export class Blaster extends UzakSilah {
  hasar = 18;
  private sarjT = 0; sarjda = false; private nabiz = 0;
  constructor() {
    super('blaster', 'Blaster', 7, 0.24, 90, { sarsinti: 0.06, tekme: 0.006 });
    this.gostergeAd = 'ŞARJ';
    const govde = lam(0x3b3f47), vurgu = lam(0xe0773a);
    this.model.add(
      kutu(0.06, 0.16, 0.08, govde, 0, -0.08, 0.02),
      kutu(0.08, 0.1, 0.32, govde, 0, 0, 0.1),
      kutu(0.082, 0.025, 0.2, vurgu, 0, 0.04, 0.08),
      silindir(0.022, 0.026, 0.16, govde, 0, 0, 0.33),
      silindir(0.018, 0.018, 0.02, new THREE.MeshBasicMaterial({ color: NAMLU_RENK }), 0, 0, 0.41),
    );
    this.namlu.position.set(0, 0, 0.44);
  }
  kullan(b: SilahBaglam) {
    const yon = this.nisanAl(b);
    b.ates({ baslangic: _namlu, yon, hiz: 60, hasar: this.hasar, tur: 'enerji', kaynak: b.kaynak, darbe: 0.3 });
    b.parlama.uret(_namlu, NAMLU_RENK, 0.12, 0.06);
    b.ses('blaster');
    this.tep(b);
  }
  ikincil(b: SilahBaglam, basili: boolean, dt: number) {
    if (basili && !this.sarjda && this.hazir && b.ist.enerji >= SARJ.enerji) {
      this.sarjda = true; this.sarjT = 0; this.nabiz = 0;
      b.ses('sarj', 0.6);
    }
    if (!this.sarjda) { this.gosterge = 0; return; }
    if (basili) {
      const once = this.sarjT;
      this.sarjT += dt;
      this.gosterge = Math.min(1, this.sarjT / SARJ.sure);
      if (once < SARJ.sure && this.sarjT >= SARJ.sure) b.ses('hazir', 0.55);
      this.nabiz -= dt;
      if (this.nabiz <= 0) {
        this.nabiz = 0.06;
        this.namlu.getWorldPosition(_namlu);
        b.parlama.uret(_namlu, SARJ_RENK, 0.04 + this.gosterge * 0.1, 0.07);
      }
      return;
    }
    this.sarjda = false;
    const dolu = this.sarjT >= SARJ.sure;
    this.gosterge = 0;
    if (!dolu || !b.ist.enerjiHarca(SARJ.enerji)) return;
    const yon = this.nisanAl(b);
    b.ates({ baslangic: _namlu, yon, hiz: SARJ.hiz, hasar: SARJ.hasar, tur: 'enerji', kaynak: b.kaynak, darbe: 1, delme: SARJ.delme, cesit: 'sarjli', olcek: 2.4, omur: 1.6 });
    b.parlama.uret(_namlu, SARJ_RENK, 0.3, 0.1);
    b.ses('sarjli-atis');
    this.tep(b, 3.5);
    this.bekleme = 0.45;
  }
  etkin(acik: boolean) { super.etkin(acik); if (!acik) { this.sarjda = false; this.gosterge = 0; } }
}

const SACMA = 8, KONI = THREE.MathUtils.degToRad(7);
const POMPALI_RENK = new THREE.Color(1, 0.65, 0.25);

/** Pompalı: tek atışta koni içinde 8 saçma; yakında yıkıcı, uzakta hasar düşer. */
export class Pompali extends UzakSilah {
  constructor() {
    super('pompali', 'Pompalı', 12, 0.85, 40, { sarsinti: 0.28, tekme: 0.03 });
    const govde = lam(0x2c2f35), ahsap = lam(0x6a4a32), isik = new THREE.MeshBasicMaterial({ color: POMPALI_RENK });
    this.model.add(
      kutu(0.06, 0.15, 0.08, ahsap, 0, -0.09, 0.02),
      kutu(0.1, 0.11, 0.34, govde, 0, 0, 0.12),
      kutu(0.085, 0.07, 0.16, ahsap, 0, -0.04, 0.36),
      silindir(0.026, 0.026, 0.36, govde, -0.024, 0.015, 0.42),
      silindir(0.026, 0.026, 0.36, govde, 0.024, 0.015, 0.42),
      kutu(0.104, 0.02, 0.12, isik, 0, 0.06, 0.1),
    );
    this.namlu.position.set(0, 0.015, 0.62);
  }
  kullan(b: SilahBaglam) {
    const yon = this.nisanAl(b);
    _sag.crossVectors(yon, THREE.Object3D.DEFAULT_UP).normalize();
    _ust.crossVectors(_sag, yon).normalize();
    for (let i = 0; i < SACMA; i++) {
      const r = i === 0 ? 0 : Math.sqrt(Math.random()) * Math.tan(KONI);
      const a = Math.random() * Math.PI * 2;
      _d.copy(yon).addScaledVector(_sag, Math.cos(a) * r).addScaledVector(_ust, Math.sin(a) * r).normalize();
      b.ates({
        baslangic: _namlu, yon: _d, hiz: 75 * (0.92 + Math.random() * 0.16), hasar: 9, tur: 'kinetik', kaynak: b.kaynak,
        darbe: 0.5, omur: 0.5, dusme: { bas: 5, son: 20, enAz: 0.25 }, cesit: 'sacma', olcek: 0.8,
      });
    }
    b.parlama.uret(_namlu, POMPALI_RENK, 0.3, 0.07);
    b.ses('pompali');
    this.tep(b);
  }
}

const PLAZMA_RENK = new THREE.Color(0.5, 1, 1);
const ISI = { atis: 0.055, sogu: 0.45, gecikme: 0.25, kilit: 1.5 };
const HIZ = { yavas: 0.12, hizli: 0.07, isinma: 1.2 };

/** Plazma tüfeği: seri atış, basılı tuttukça hızlanır; ısınınca 1,5 sn kilitlenir. Plazma topu alan hasarı verir. */
export class Plazma extends UzakSilah {
  asiri = false;
  private kilitT = 0; private sonAtis = 1; private donus = 0;
  private bobin: THREE.MeshBasicMaterial;
  constructor() {
    super('plazma', 'Plazma Tüfeği', 2, HIZ.yavas, 80, { sarsinti: 0.035, tekme: 0.0025 });
    this.otomatik = true;
    this.gostergeAd = 'ISI';
    const govde = lam(0xd8dade), koyu = lam(0x24272d);
    this.bobin = new THREE.MeshBasicMaterial({ color: PLAZMA_RENK.clone() });
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 5, 10), this.bobin);
    halka.position.set(0, 0, 0.36);
    const halka2 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 5, 10), this.bobin);
    halka2.position.set(0, 0, 0.42);
    this.model.add(
      kutu(0.06, 0.15, 0.08, koyu, 0, -0.09, 0.02),
      kutu(0.09, 0.12, 0.4, govde, 0, 0, 0.14),
      halka, halka2,
      silindir(0.024, 0.03, 0.22, koyu, 0, 0, 0.42),
    );
    this.namlu.position.set(0, 0, 0.56);
  }
  get hazir() { return super.hazir && !this.asiri; }
  protected malzemeCevir(ad: string, renk: THREE.Color) { return ad === 'isik_bobin' ? this.bobin : super.malzemeCevir(ad, renk); }
  tetik(basili: boolean, dt: number) { this.donus = basili ? Math.min(HIZ.isinma, this.donus + dt) : 0; }
  kullan(b: SilahBaglam) {
    const yon = this.nisanAl(b);
    b.ates({ baslangic: _namlu, yon, hiz: 55, hasar: 8, tur: 'enerji', kaynak: b.kaynak, darbe: 0.2, omur: 1.6, alan: { yaricap: 1.5, carpan: 0.5 }, cesit: 'plazma', olcek: 1.5 });
    b.parlama.uret(_namlu, PLAZMA_RENK, 0.1, 0.05);
    b.ses('plazma', 0.55);
    this.tep(b);
    this.bekleme = HIZ.yavas + (HIZ.hizli - HIZ.yavas) * (this.donus / HIZ.isinma);
    this.sonAtis = 0;
    this.gosterge = Math.min(1, this.gosterge + ISI.atis);
    if (this.gosterge >= 1) {
      this.asiri = true; this.kilitT = ISI.kilit;
      b.ses('asiri-isinma', 0.7);
      b.olaylar.emit('silah:asiri-isindi', {});
    }
  }
  guncelle(dt: number) {
    super.guncelle(dt);
    this.sonAtis += dt;
    if (this.asiri) {
      this.kilitT -= dt;
      this.gosterge = Math.max(0, this.kilitT / ISI.kilit);
      if (this.kilitT <= 0) { this.asiri = false; this.gosterge = 0; }
    } else if (this.sonAtis > ISI.gecikme) this.gosterge = Math.max(0, this.gosterge - ISI.sogu * dt);
    const h = this.gosterge;
    this.bobin.color.setRGB(0.5 + h * 0.5, 1 - h * 0.6, 1 - h * 0.85);
  }
}

// ---------------- enerji kılıcı ----------------
/** enerji kılıcının ışıma rengi (çekirdek beyaz, çevresi bu renkte yanar) */
const KILIC_RENK = new THREE.Color(0.2, 0.78, 1);
const CEKIRDEK = new THREE.Color(0.93, 1, 1);
interface Adim { sure: number; vurus: number; sonraki: [number, number] | null; carpan: number; darbe: number; menzil: number; poz: number }
// poz: savuruş biçimi (0 sağdan sola, 1 soldan sağa, 2 yukarıdan aşağı)
const KOMBO: Adim[] = [
  { sure: 0.42, vurus: 0.15, sonraki: [0.1, 0.42], carpan: 1, darbe: 0.35, menzil: 2.6, poz: 0 },
  { sure: 0.42, vurus: 0.15, sonraki: [0.1, 0.42], carpan: 1.1, darbe: 0.55, menzil: 2.6, poz: 1 },
  { sure: 0.6, vurus: 0.24, sonraki: null, carpan: 1.6, darbe: 1, menzil: 3.0, poz: 2 },
];
const KARSI: Adim = { sure: 0.5, vurus: 0.18, sonraki: null, carpan: 1.3, darbe: 0.9, menzil: 3.0, poz: 2 };
const SAVUSTURMA = { sure: 0.42, pencere: [0.0, 0.2] as [number, number], girdi: [0.05, 0.4] as [number, number] };
const _t = new THREE.Vector3(), _u = new THREE.Vector3(), _onceUc = new THREE.Vector3();

export class Kilic extends Silah {
  hasar = 34;
  yay = THREE.MathUtils.degToRad(110);
  iz = new Iz(18, KILIC_RENK.clone().multiplyScalar(1.5));
  /** bıçak ışıması: içte dar parlak, dışta geniş hale */
  private isimalar: Isima[] = [];
  /** bıçak ucunun hızı (m/sn, sönümlü): uğultu sesi ve ışıma buna göre artar */
  ucHizi = 0;
  private ucVar = false; private titreme = 0;
  private taban = new THREE.Object3D();
  private uc = new THREE.Object3D();
  private bicak: THREE.Object3D;
  private adim = -1; private simdiki: Adim | null = null; private sira = false; private savT = -1; private vurusT = -1;
  private savusturmaT = -1; private savusturmaBasari = false; private karsiSira = false; private savusturmaBekle = 0;
  private acilma = 0;
  private savurmaYayildi = false;
  /** GLB'de kılıçtan ayrılan ön kol (yönetici bilekten dirseğe çevirir) ve bilek noktası */
  onkol: THREE.Object3D | null = null;
  bilek: THREE.Object3D | null = null;
  bitirici = false;      // bitirici sırasında süpürme yok (hasarı yönetici verir)
  /** görünüm modeli için savuruş durumu */
  poz = { aktif: false, t: 0, bicim: 0, blok: 0 };
  constructor() {
    super('kilic', 'Enerji Kılıcı', 'yakin', 6, 0.5);
    const koyu = lam(0x2b2e35);
    const kabza = silindir(0.035, 0.04, 0.3, lam(0xc9ccd2), 0, 0, 0, false);
    const yayici = silindir(0.045, 0.05, 0.08, koyu, 0, 0.17, 0, false);
    this.bicak = new THREE.Group();
    this.bicak.position.y = 0.2;
    const cekirdek = silindir(0.016, 0.016, 0.95, new THREE.MeshBasicMaterial({ color: CEKIRDEK }), 0, 0.475, 0, false);
    this.bicak.add(cekirdek);
    this.isimaKur(0.016, 0.95, new THREE.Vector3(0, 0.475, 0));
    this.model.add(kabza, yayici, this.bicak);
    this.taban.position.y = 0.2;
    this.uc.position.y = 1.12;
    this.model.add(this.taban, this.uc);
  }
  protected korunan(o: THREE.Object3D) { return o === this.namlu || o === this.taban || o === this.uc; }
  protected malzemeCevir(ad: string, renk: THREE.Color) {
    return ad === 'isik_bicak' ? new THREE.MeshBasicMaterial({ color: CEKIRDEK }) : super.malzemeCevir(ad, renk);
  }
  /** çekirdeğin çevresine iki ışıma katı koyar (r: çekirdek yarıçapı, boy: bıçak boyu, orta: bıçağın ortası) */
  private isimaKur(r: number, boy: number, orta: THREE.Vector3) {
    for (const x of this.isimalar) x.dispose();
    this.isimalar = [
      new Isima(r * 6, boy, KILIC_RENK, 1.8, 0, true),
      new Isima(r * 2.6, boy - r, KILIC_RENK, 1.2, 0.7),
    ];
    for (const x of this.isimalar) { x.mesh.position.copy(orta); this.bicak.add(x.mesh); }
  }
  /** GLB: bıçak 'bicak' nesnesi (kökü kabzada, boyuna büyür), iz uçları 'bicak_taban' ve 'bicak_uc'. */
  protected glbKuruldu(obj: THREE.Object3D) {
    const b = obj.getObjectByName('bicak') as THREE.Mesh | undefined;
    if (b) {
      this.bicak = b;
      b.geometry.computeBoundingBox();
      const k = b.geometry.boundingBox!, boy = new THREE.Vector3(), orta = new THREE.Vector3();
      k.getSize(boy); k.getCenter(orta);
      this.isimaKur(boy.x / 2, boy.y, orta);
    }
    const k = obj.getObjectByName('onkol');
    if (k) { k.removeFromParent(); this.onkol = k; }
    this.bilek = obj.getObjectByName('bilek') ?? null;
    const t = obj.getObjectByName('bicak_taban'), u = obj.getObjectByName('bicak_uc');
    if (t) this.taban.position.copy(t.position);
    if (u) this.uc.position.copy(u.position);
  }
  /** bıçak açık mı (uğultu için) */
  get acik() { return this.model.visible && this.acilma > 0.3; }
  get mesgul() { return this.adim >= 0; }
  get savusturuyor() { return this.savusturmaT >= 0; }
  get savusturmaPenceresi() { return this.savusturmaT >= SAVUSTURMA.pencere[0] && this.savusturmaT <= SAVUSTURMA.pencere[1]; }
  savusturabilir() { return !this.mesgul && !this.savusturuyor && this.savusturmaBekle <= 0; }

  etkin(acik: boolean) {
    super.etkin(acik);
    if (acik) { this.acilma = 0; this.ucVar = false; this.ucHizi = 0; }
    else { this.bitir(); this.savusturmaBitir(); }
  }
  private izBaslat(b: SilahBaglam) {
    if (!this.iz.mesh.parent) b.sahne.add(this.iz.mesh);
    this.model.updateWorldMatrix(true, true);
    this.iz.baslat(this.taban.getWorldPosition(_t), this.uc.getWorldPosition(_u));
  }
  savusturmaBasla(b: SilahBaglam) {
    this.ctx = b;
    this.savusturmaT = 0; this.savusturmaBasari = false; this.karsiSira = false;
    b.ses('kilic', 0.45);
  }
  /** Oyuncu zamanlaması tutan bir saldırıyı karşıladı (yönetici çağırır). */
  savusturuldu() {
    if (!this.savusturuyor) return;
    this.savusturmaBasari = true;
    this.ctx?.ses('blok', 1);
  }
  private savusturmaBitir() {
    if (this.savusturmaT < 0) return;
    this.savusturmaBekle = this.savusturmaBasari ? 0 : 0.35; // boşa savuşturma: kısa bekleme
    this.savusturmaT = -1; this.karsiSira = false;
  }
  private ctx: SilahBaglam | null = null;

  dene(b: SilahBaglam) {
    if (this.savusturuyor) {
      if (this.savusturmaT > SAVUSTURMA.girdi[1]) return false;
      this.karsiSira = true;
      return true;
    }
    if (this.adim >= 0) {
      const s = this.simdiki;
      if (!s?.sonraki || this.savT > s.sonraki[1]) return false;
      this.sira = true;
      return true;
    }
    if (this.bekleme > 0) return false;
    return this.adimBasla(b, KOMBO[0], 0);
  }
  kullan() { /* dene() kendisi yönetir */ }

  private adimBasla(b: SilahBaglam, a: Adim, i: number, enerjisiz = false) {
    if (!enerjisiz && !b.ist.enerjiHarca(this.enerjiMaliyet)) {
      b.ses('red', 0.5);
      b.olaylar.emit('silah:enerji-yok', {});
      this.bitir();
      this.bekleme = 0.25;
      return false;
    }
    this.ctx = b;
    this.adim = i; this.simdiki = a; this.sira = false; this.savT = 0; this.vurusT = a.vurus; this.savurmaYayildi = false;
    this.poz.aktif = true; this.poz.t = 0; this.poz.bicim = a.poz;
    b.ses('kilic', a.darbe >= 1 ? 1 : 0.85);
    this.izBaslat(b);
    b.olaylar.emit('silah:kullanildi', { silah: this, kombo: i + 1 });
    return true;
  }
  /** Bitirici: enerji harcamadan yukarıdan aşağı ağır savuruş; vuruş anı döner (hasarı yönetici verir). */
  bitiriciBasla(b: SilahBaglam) {
    this.savusturmaBitir(); this.bitir();
    this.bitirici = true;
    this.adimBasla(b, KARSI, 0, true);
    this.vurusT = -1;
    return KARSI.vurus;
  }
  private bitir() {
    if (this.adim < 0) return;
    this.adim = -1; this.simdiki = null; this.sira = false; this.savT = -1; this.vurusT = -1;
    this.poz.aktif = false; this.bitirici = false;
    this.iz.durdur();
    this.bekleme = 0.12;
  }
  guncelle(dt: number) {
    super.guncelle(dt);
    this.acilma = Math.min(1, this.acilma + dt * 5);
    this.bicak.scale.set(1, Math.max(0.01, this.acilma), 1);
    if (this.savusturmaBekle > 0) this.savusturmaBekle -= dt;
    // savuşturma → karşı saldırı
    if (this.savusturuyor) {
      this.savusturmaT += dt;
      if (this.karsiSira && this.savusturmaT >= SAVUSTURMA.sure * 0.6 && this.ctx) {
        const basari = this.savusturmaBasari;
        this.savusturmaBitir();
        this.adimBasla(this.ctx, { ...KARSI, carpan: basari ? 2 : KARSI.carpan, darbe: basari ? 1 : KARSI.darbe }, 0);
      } else if (this.savusturmaT >= SAVUSTURMA.sure) this.savusturmaBitir();
    }
    const b = this.ctx;
    if (this.adim >= 0 && this.simdiki && b) {
      const s = this.simdiki;
      this.savT += dt;
      this.poz.t = Math.min(1, this.savT / s.sure);
      // ekrandaki savuruş hilali vuruştan biraz önce başlar (efektin parlak karesi vuruşa denk gelsin)
      if (!this.savurmaYayildi && this.savT >= s.vurus - 0.07) {
        this.savurmaYayildi = true;
        b.olaylar.emit('kilic:savurus', { bicim: s.poz, guclu: s.darbe >= 1 || this.bitirici });
      }
      if (this.vurusT > 0 && this.savT >= this.vurusT) {
        this.vurusT = -1;
        b.yakinTarama({ menzil: s.menzil, yay: this.yay, hasar: this.hasar * s.carpan, darbe: s.darbe, tur: 'yakin' });
      }
      if (this.sira && s.sonraki && this.savT >= s.sure - 0.02) {
        const i = this.adim + 1;
        this.adim = -1;
        this.adimBasla(b, KOMBO[i], i);
      } else if (this.savT >= s.sure) this.bitir();
    }
    // bıçak ucunun hızı (kamera dönüşü de sayılır): uğultu ve ışıma savuruşta güçlenir
    this.model.updateWorldMatrix(true, true);
    this.uc.getWorldPosition(_u);
    if (this.ucVar && dt > 0) {
      const h = Math.min(_u.distanceTo(_onceUc) / dt, 30);
      this.ucHizi += (h - this.ucHizi) * Math.min(1, dt * 14);
    }
    _onceUc.copy(_u); this.ucVar = true;
    // titreşim: iki sinüs + savuruş parlaması
    this.titreme += dt;
    const t = this.titreme;
    const titr = 0.93 + 0.04 * Math.sin(t * 47) + 0.03 * Math.sin(t * 113 + 1.3);
    const savur = Math.min(1, this.ucHizi / 9);
    if (this.isimalar.length) {
      this.isimalar[0].guc = (0.55 + 0.3 * savur) * titr;
      this.isimalar[1].guc = (0.9 + 0.25 * savur) * titr;
    }
    if (this.iz.mesh.visible) this.iz.guncelle(dt, this.taban.getWorldPosition(_t), _u);
  }
  dispose() { super.dispose(); this.iz.dispose(); for (const x of this.isimalar) x.dispose(); this.onkol?.removeFromParent(); }
}

/** Görünüm modelinin kameraya göre yeri ve savuruş pozları (yönetici her kare uygular). */
export const EL = { x: 0.2, y: -0.2, z: -0.34, olcek: 0.62, kilicOlcek: 0.3 };
/** GLB modelleri gerçek ölçüde (metre) yapıldı: tutucu ölçeği 1, el kameraya daha yakın. */
export const EL_GLB: Record<string, { x: number; y: number; z: number; rx: number; ry: number; rz: number }> = {
  blaster: { x: 0.15, y: -0.1, z: -0.3, rx: 0.08, ry: 0.04, rz: -0.2 },
  pompali: { x: 0.2, y: -0.13, z: -0.42, rx: 0.06, ry: 0.28, rz: -0.12 },
  plazma: { x: 0.2, y: -0.13, z: -0.42, rx: 0.06, ry: 0.28, rz: -0.12 },
  kilic: { x: 0.24, y: -0.21, z: -0.44, rx: 0, ry: 0, rz: 0 },
};

const _q = new THREE.Quaternion(), _e = new THREE.Euler();
/** Kılıç pozu: dinlenme, blok ve üç savuruş biçimi (sağdan sola, soldan sağa, yukarıdan aşağı). */
export function kilicPozu(k: Kilic, grup: THREE.Object3D, blok: number) {
  const p = k.poz;
  let rx = -0.35, ry = 0.15, rz = -0.55, x = 0.06, y = -0.02, z = 0;
  if (p.aktif) {
    const t = p.t;
    const e = t < 0.35 ? -(1 - t / 0.35) * 0.4 : Math.sin(Math.min(1, (t - 0.35) / 0.4) * Math.PI * 0.5); // hazırlık → savuruş
    const s = THREE.MathUtils.clamp(e, -0.4, 1);
    if (p.bicim === 0) { rz = THREE.MathUtils.lerp(-1.3, 1.1, (s + 0.4) / 1.4); rx = -1.15; x = THREE.MathUtils.lerp(0.18, -0.24, (s + 0.4) / 1.4); y = 0.06; }
    else if (p.bicim === 1) { rz = THREE.MathUtils.lerp(1.2, -1.4, (s + 0.4) / 1.4); rx = -1.05; x = THREE.MathUtils.lerp(-0.2, 0.22, (s + 0.4) / 1.4); y = 0.02; }
    else { rx = THREE.MathUtils.lerp(0.4, -2.0, (s + 0.4) / 1.4); rz = -0.12; x = -0.04; y = THREE.MathUtils.lerp(0.14, -0.1, (s + 0.4) / 1.4); }
  }
  // blok: kılıç yatay, göğüs önünde
  rx = THREE.MathUtils.lerp(rx, -0.25, blok);
  rz = THREE.MathUtils.lerp(rz, -1.45, blok);
  x = THREE.MathUtils.lerp(x, -0.1, blok);
  y = THREE.MathUtils.lerp(y, 0.08, blok);
  grup.position.set(x, y, z);
  _e.set(rx, ry, rz, 'YXZ');
  grup.quaternion.copy(_q.setFromEuler(_e));
}
