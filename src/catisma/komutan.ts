// Komutan: mekiğin içindeki iki aşamalı son düşman. Gövdesi sıradan bir Dusman'dır (model, can, vurulma, sendeleme);
// kararları ve özel saldırıları burada. Sayıların çoğu src/icerik/okuluKurtar.ts içindeki `komutan` bölümünden gelir.
//
// 1. aşama: enerji kalkanı, ağır kılıç savuruşu, üçlü plazma. Can yarıya inince zırhı parçalanır.
// 2. aşama: daha hızlı; atılma (yerde kırmızı şerit uyarısı) ve üstünden zıplanan yer dalgası eklenir, iki kez koşucu çağırır.
import * as THREE from 'three';
import { oyun } from '../durum';
import { okuluKurtar } from '../icerik/okuluKurtar';
import { KOMUTA } from '../oyun/kurtarma';
import { sonum } from './temel';
import type { Dusman, YzBaglam } from './dusmanlar';
import type { CatismaYoneticisi } from './yonetici';
import { rad } from './ayarlar';
import { RENK } from './efektler';

const G = okuluKurtar.komutan;
type Ad = 'savur' | 'uclu' | 'atil' | 'dalga';
/** hazir: saldırıdan önceki uyarı süresi; toplam: yeniden hareket edene kadar (sn). [1. aşama, 2. aşama] */
const SALDIRI: Record<Ad, { hazir: [number, number]; toplam: [number, number]; klip: string }> = {
  savur: { hazir: [0.62, 0.48], toplam: [1.25, 1.0], klip: 'Attack' },
  uclu: { hazir: [0.6, 0.45], toplam: [1.15, 1.2], klip: 'Fire' },
  atil: { hazir: [0.8, 0.75], toplam: [2.0, 1.95], klip: 'Dash' },
  dalga: { hazir: [0.95, 0.85], toplam: [1.6, 1.5], klip: 'Slam' },
};
const HASAR = { savur: 22, uclu: 10, atil: 26, dalga: 22 };
const ATILMA = { sure: 0.42, hiz: 25 }, DALGA = { hiz: 10.5, son: 16, en: 0.75, asilan: 0.5 };
const BITIRICI_ESIGI = 0.14;
/** Komutan, canının her sekizde birini kaybettiğinde küre düşürür: saldıran oyuncu canını geri kazanır */
const KURE_ARALIGI = 0.125;
const KIRMIZI = new THREE.Color(1, 0.22, 0.12), ZEHIR = new THREE.Color(0.55, 1, 0.3);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

const isaretMat = (renk: THREE.Color, parca: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { renk: { value: renk }, guc: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 renk; uniform float guc; uniform float t; varying vec2 v; void main(){ ${parca} gl_FragColor = vec4(renk, a * guc); }`,
});

export class Komutan {
  e: Dusman | null = null;
  asama: 1 | 2 = 1;
  /** Bu savaşta kaç kez bayıldı: her seferinde komutan biraz yumuşar */
  bayilma = 0;
  private get carpan() { return G.hasar * Math.max(0.5, 1 - 0.15 * this.bayilma); }
  /** Canı bu orana inince can ve enerji küresi düşürür */
  private kureOrani = 1;
  private s: null | { ad: Ad; t: number; vuruldu: number; x: number; z: number } = null;
  private sonAd: Ad | null = null;
  private bekle = 0;
  private gecisT = 0;
  private gecisIstek = false;
  private cagrilar = 0;
  private dizCoktu = false;
  private yan = 1; private yanT = 0;
  private dalga = { r: -1, x: 0, z: 0, vurdu: false };
  private serit: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private halka: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(private y: CatismaYoneticisi) {
    // atılmanın yönünü gösteren yer şeridi ve genişleyen yer dalgası
    this.serit = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 10.5).rotateX(-Math.PI / 2).translate(0, 0, 5.2),
      isaretMat(KIRMIZI, 'float kenar = smoothstep(0.34, 0.5, abs(v.x - 0.5)); float ok = smoothstep(0.4, 0.5, abs(fract(v.y * 5.0 + abs(v.x - 0.5) * 1.2 + t * 2.4) - 0.5)); float a = (0.22 + kenar * 0.9 + ok * 0.55) * smoothstep(0.0, 0.12, v.y);'));
    this.halka = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.95, 64, 1, true),
      isaretMat(ZEHIR, 'float a = pow(1.0 - v.y, 1.5) * (0.75 + 0.35 * sin(v.x * 180.0 + t * 30.0));'));
    for (const m of [this.serit, this.halka]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 5; y.grup.add(m); }
  }

  /** Odanın dibinde belirir; asama 2 ise ikinci aşamanın başından (bayılınca). */
  dogur(asama: 1 | 2 = 1) {
    this.kaldir();
    const e = this.y.havuz.dogur(_a.set(KOMUTA.x, KOMUTA.y, KOMUTA.z - 5.5), 'komutan');
    if (!e) return;
    this.e = e;
    this.asama = asama; this.s = null; this.sonAd = null; this.gecisT = 0; this.gecisIstek = false; this.cagrilar = asama === 2 ? 1 : 0; this.dizCoktu = false;
    this.bekle = asama === 2 ? 1.6 : 2.6; // oyuncu odayı görsün
    e.yon = e.hedefYon = 0; // oyuncuya (+Z) dönük
    e.durumAyarla('kovala');
    e.bitirilemez = true; e.sarsilmaz = false;
    e.zirhGoster(asama === 1);
    if (asama === 2) { e.ist.can = e.ist.maksCan / 2; e.kalkanCan = 0; e.kalkanYenile = Infinity; }
    e.beyin = (dt, c) => this.dusun(dt, c);
    e.suzgec = (m) => this.suz(m);
    // savuşturma kalkanı düşürür
    e.kaynak.sendelet = () => {
      if (e.kalkanCan > 0) { e.kalkanCan = 0; e.kalkanYenile = e.tip.kalkan!.yenilenme; this.y.olaylar.emit('dusman:kalkan', { dusman: e, nokta: e.hedef.konum.clone(), kirildi: true }); }
      e.sendelet();
    };
    this.kureOrani = e.ist.can / e.ist.maksCan - KURE_ARALIGI;
    this.serit.visible = this.halka.visible = false; this.dalga.r = -1;
  }
  kaldir() {
    if (this.e?.aktif) this.y.havuz.birak(this.e);
    this.e = null; this.s = null; this.dalga.r = -1;
    this.serit.visible = this.halka.visible = false;
  }
  /** Birinci aşamada can yarının altına inmez: zırh parçalanır. Geçiş sürerken hasar almaz. */
  private suz(m: number) {
    const e = this.e!;
    if (this.gecisT > 0 || this.gecisIstek) return 0;
    if (this.asama === 1) {
      const pay = e.ist.can - e.ist.maksCan / 2;
      if (m >= pay) { this.gecisIstek = true; return Math.max(0, pay); }
    }
    return m;
  }
  ikinciAsama() {
    const e = this.e!;
    this.gecisIstek = false;
    this.asama = 2; this.gecisT = 2; this.s = null; this.cagrilar = 0;
    e.ist.can = e.ist.maksCan / 2;
    e.durumAyarla('kovala');
    e.sarsilmaz = true;
    e.kalkanCan = 0; e.kalkanYenile = Infinity;
    e.zirhGoster(false);
    e.oyna('Roar');
    const p = e.hedef.konum.clone(), y = this.y;
    y.efekt.patlama(p, 1.6);
    y.parcacik.yay({ konum: p, sayi: 70, renk: KIRMIZI, hiz: 11, yukari: 0.6, omur: 1, boyut: 0.16, yercekimi: 12, surtunme: 1.2 });
    y.parlama.uret(p, RENK.ates, 1.6, 0.3);
    y.his.sars(0.7); y.his.donma(0.12);
    y.ses('patlama', 1); y.ses('arena', 0.6);
    y.olaylar.emit('komutan:asama2', {});
  }

  private koy(ad: Ad, c: YzBaglam) {
    const e = this.e!, a = SALDIRI[ad];
    this.s = { ad, t: 0, vuruldu: 0, x: c.oyuncu.x, z: c.oyuncu.z };
    this.sonAd = ad;
    e.oyna(a.klip, a.hazir[this.asama - 1]);
    c.ses(ad === 'savur' ? 'kilic-ac' : 'sarj', ad === 'savur' ? 0.8 : 0.7);
  }
  private sec(d: number): Ad {
    const agirlik: [Ad, number][] = this.asama === 1
      ? (d < 5 ? [['savur', 3], ['uclu', 1]] : [['uclu', 1]])
      : (d < 5 ? [['savur', 3], ['dalga', 2], ['uclu', 0.6]] : [['atil', 2.4], ['dalga', 1.6], ['uclu', 1.4]]);
    let top = 0;
    for (const x of agirlik) { if (x[0] === this.sonAd && agirlik.length > 1) x[1] *= 0.35; top += x[1]; }
    let r = Math.random() * top;
    for (const [ad, w] of agirlik) if ((r -= w) <= 0) return ad;
    return agirlik[0][0];
  }
  private hasarVer(miktar: number, darbe: number) {
    const e = this.e!;
    return this.y.hasar.uygula(this.y.oyuncuHedef, miktar * this.carpan, { tur: 'yakin', kaynak: e.kaynak, nokta: e.hedef.konum.clone(), darbe });
  }

  private dusun(dt: number, c: YzBaglam) {
    const e = this.e!;
    const dx = c.oyuncu.x - e.konum.x, dz = c.oyuncu.z - e.konum.z, d = Math.hypot(dx, dz) || 1;
    if (this.gecisT > 0) {
      e.hiz.multiplyScalar(0.8);
      e.hedefYon = Math.atan2(dx, dz);
      if ((this.gecisT -= dt) <= 0) { e.sarsilmaz = false; this.bekle = 0.5; this.cagir(); }
      return;
    }
    if (this.s) { this.saldir(dt, c, dx, dz, d); return; }
    e.hedefYon = Math.atan2(dx, dz);
    // yürüyüş: kılıç mesafesine yaklaşır, yakındayken yana açılır
    const hiz = this.asama === 1 ? 3.3 : 5;
    if ((this.yanT -= dt) <= 0) { this.yanT = 1 + Math.random() * 1.4; this.yan = Math.random() < 0.5 ? -1 : 1; }
    const ileri = d > 3.6 ? 1 : d < 2.6 ? -0.4 : 0, yana = d < 7 ? 0.5 * this.yan : 0;
    _a.set((dx / d) * ileri - (dz / d) * yana, 0, (dz / d) * ileri + (dx / d) * yana).multiplyScalar(c.canli ? hiz : 0);
    e.hiz.lerp(_a, 1 - Math.exp(-5 * dt));
    if ((this.bekle -= dt) > 0 || !c.canli) return;
    if (this.asama === 1 && d > 5 && Math.random() < 0.35) { this.bekle = 0.7; return; } // bazen ateş etmek yerine yürür
    this.koy(this.sec(d), c);
  }

  private saldir(dt: number, c: YzBaglam, dx: number, dz: number, d: number) {
    const e = this.e!, s = this.s!, i = this.asama - 1, hazir = SALDIRI[s.ad].hazir[i];
    s.t += dt;
    const u = s.t - hazir; // saldırı anından beri
    if (s.ad !== 'atil') e.hiz.multiplyScalar(Math.exp(-7 * dt));
    if (u < -0.12) e.hedefYon = Math.atan2(dx, dz);
    switch (s.ad) {
      case 'savur': {
        if (u < 0 && d > 2.6) { _a.set(dx / d, 0, dz / d).multiplyScalar(4.2); e.hiz.lerp(_a, 1 - Math.exp(-6 * dt)); } // son adımı atarak vurur
        // ikinci aşamada art arda iki savuruş
        const vuruslar = this.asama === 2 ? 2 : 1;
        if (s.vuruldu < vuruslar && u >= s.vuruldu * 0.42) {
          s.vuruldu++;
          if (s.vuruldu === 2) e.oyna('Attack', 0.12);
          c.ses('kilic', 1);
          c.yakinTarama({ kaynak: e.kaynak, konum: e.konum, ileri: _a.set(Math.sin(e.yon), 0, Math.cos(e.yon)), menzil: 3.9, yay: rad(140), hasar: HASAR.savur * this.carpan, darbe: 0.9, tur: 'yakin' });
        }
        break;
      }
      case 'uclu': {
        const salvo = this.asama === 2 ? 2 : 1;
        if (s.vuruldu < salvo && u >= s.vuruldu * 0.3) {
          s.vuruldu++;
          e.namluKonumu(_n);
          for (const a of this.asama === 2 && s.vuruldu === 2 ? [-0.24, -0.08, 0.08, 0.24] : [-0.15, 0, 0.15]) {
            _b.subVectors(c.gogus, _n).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
            c.ates({ baslangic: _n, yon: _b, hiz: 21, hasar: HASAR.uclu * this.carpan, tur: 'enerji', kaynak: e.kaynak, omur: 2.4, cesit: 'plazma', olcek: 3 });
          }
          c.parlama.uret(_n, KIRMIZI, 0.5, 0.12);
          c.ses('sarjli-atis', 0.7);
        }
        break;
      }
      case 'atil': {
        const m = this.serit.material.uniforms;
        if (u < 0) {
          e.hiz.multiplyScalar(Math.exp(-8 * dt));
          if (u < -0.22) { s.x = dx / d; s.z = dz / d; } // son 0,22 saniyede yön kilitlenir
          e.hedefYon = Math.atan2(s.x, s.z);
          this.serit.visible = true;
          this.serit.position.set(e.konum.x, KOMUTA.y + 0.06, e.konum.z);
          this.serit.rotation.y = Math.atan2(s.x, s.z);
          m.guc.value = 0.35 + 0.65 * (s.t / hazir); m.t.value = oyun.zaman;
        } else if (u < ATILMA.sure) {
          this.serit.visible = false;
          if (s.vuruldu === 0) { s.vuruldu = 1; c.ses('atilma', 1); c.ses('sarjli-atis', 0.5); }
          e.hiz.set(s.x * ATILMA.hiz, 0, s.z * ATILMA.hiz);
          this.y.parcacik.yay({ konum: e.hedef.konum, sayi: 3, renk: KIRMIZI, hiz: 2, yukari: 0.2, omur: 0.4, boyut: 0.2, yercekimi: 0, surtunme: 2 });
          if (s.vuruldu === 1 && d < e.yaricap + 1.1) { s.vuruldu = 2; this.hasarVer(HASAR.atil, 1); }
        } else e.hiz.multiplyScalar(Math.exp(-9 * dt)); // soluklanır: vurmak için en iyi an
        break;
      }
      case 'dalga':
        if (s.vuruldu === 0 && u >= 0) {
          s.vuruldu = 1;
          Object.assign(this.dalga, { r: 1.6, x: e.konum.x, z: e.konum.z, vurdu: false });
          this.y.duman.yay({ konum: e.konum, sayi: 14, renk: RENK.duman, hiz: 4, yukari: 0.6, omur: 0.9, boyut: 0.8, yercekimi: -0.4, surtunme: 2, buyume: 1 });
          this.y.parlama.uret(_a.copy(e.konum).setY(KOMUTA.y + 0.5), ZEHIR, 1.2, 0.2);
          this.y.his.sars(0.5); c.ses('patlama', 0.9);
        }
        break;
    }
    if (s.t >= SALDIRI[s.ad].toplam[i]) { this.s = null; this.serit.visible = false; this.bekle = (this.asama === 1 ? 1.1 : 0.55) * (0.8 + Math.random() * 0.5); }
  }
  private cagir() {
    this.cagrilar++;
    for (let i = 0; i < G.cagri; i++) this.y.arenalar.cagir('kosucu', _a.set(KOMUTA.x, KOMUTA.y, KOMUTA.z), 6, KOMUTA.r - 2);
  }

  guncelle(dt: number) {
    const e = this.e;
    if (!e) return;
    if (this.gecisIstek) this.ikinciAsama();
    if (e.durum === 'sendele' && this.s) { this.s = null; this.serit.visible = false; this.bekle = 0.4; }
    const oran = e.ist.can / e.ist.maksCan;
    if (oran <= this.kureOrani && !e.ist.oldu) {
      this.kureOrani = oran - KURE_ARALIGI;
      this.y.kureler.sac(e.konum, { can: 22, enerji: 25 });
    }
    e.bitirilemez = this.asama === 1 || oran > BITIRICI_ESIGI;
    if (this.asama === 2 && !e.ist.oldu) {
      if (this.cagrilar === 1 && oran < 0.27 && this.gecisT <= 0) { this.cagir(); this.y.ses('arena', 0.5); }
      if (oran <= BITIRICI_ESIGI && !this.dizCoktu) { this.dizCoktu = true; e.sendelet(4); } // diz çöker: BİTİR
    }
    // yer dalgası: halka geçerken havada değilsen vurur
    const w = this.dalga, p = this.y.ayak;
    if (w.r > 0) {
      w.r += DALGA.hiz * dt;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (!w.vurdu && Math.abs(d - w.r) < DALGA.en && p.y - KOMUTA.y < DALGA.asilan) { w.vurdu = true; this.hasarVer(HASAR.dalga, 0.8); }
      this.halka.visible = true;
      this.halka.position.set(w.x, KOMUTA.y + 0.48, w.z);
      this.halka.scale.set(w.r, 1, w.r);
      this.halka.material.uniforms.guc.value = 1.3 * (1 - THREE.MathUtils.smoothstep(w.r, DALGA.son * 0.7, DALGA.son));
      this.halka.material.uniforms.t.value = oyun.zaman;
      if (w.r > DALGA.son) { w.r = -1; this.halka.visible = false; }
    }
    if (this.gecisT > 0) e.gorsel.position.y = sonum(e.gorsel.position.y, 0.35, 4, dt);
    else if (e.gorsel.position.y !== 0) e.gorsel.position.y = sonum(e.gorsel.position.y, 0, 12, dt);
  }
  get kalkanOrani() { return this.e && this.e.maksKalkan ? this.e.kalkanCan / this.e.maksKalkan : 0; }
  dispose() {
    for (const m of [this.serit, this.halka]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); }
  }
}
