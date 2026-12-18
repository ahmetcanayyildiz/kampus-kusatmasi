import { sifirla as binadanAyril, useIc } from '../ic/gecis';
// Çatışma yöneticisi: bütün çatışma sistemlerini kurar ve her karede sırayla çalıştırır.
// Hedef kaydı, mermi çarpışması (düşman, bina duvarı, arazi), yakın dövüş taraması, oyuncunun canı,
// atılma, blok/savuşturma, bitirici, bayılma ve kamera sarsıntısı burada.
import * as THREE from 'three';
import { oyun, useArayuz } from '../durum';
import { yuk, yerY, DENIZ_Y } from '../arazi';
import { nizamiyeNokta } from '../veri';
import { carpisma } from '../oyun/carpisma';
import { basildi, tus, fareBasildi, fareTus } from '../oyun/girdi';
import { CATISMA } from './ayarlar';
import { HasarSistemi, Istatistik, type Hedef, type HasarBilgi, type HasarTuru, type Kaynak } from './temel';
import { ParcacikSistemi, ParlamaHavuzu, Efektler, SpriteFx, RENK, type PixelfxVeri } from './efektler';
import { MermiHavuzu, type Mermi, type AtesOpts } from './mermiler';
import { Silah, Kilic, Blaster, Pompali, Plazma, EL, EL_GLB, kilicPozu, type SilahBaglam } from './silahlar';
import { DusmanHavuzu, type Dusman, type Modeller, type YzBaglam } from './dusmanlar';
import { Kureler } from './kureler';
import { StilSayaci, VurusHissi } from './stil';
import { Karsilasmalar } from './karsilasma';
import { catismaSesi, KilicUgultusu } from './sesler';
import { catismaBag, catismaHud, catismaOlaylari } from './baglanti';
import { HAYATTA_KAL, skorKaydet, skorlar } from './hayattaKal';
import { fareyiBirak } from '../oyun/girdi';
import { finalde, kontrolNoktasi, kurtarma, oyuncuyuKoy } from '../oyun/kurtarma';
import { calanParca, gorevMuzigi, muzigiKes } from '../oyun/gorevMuzigi';
import { GorevSavasi } from './gorevSavasi';

const BITIRICI = { menzil: 2.8, sure: 0.8, koruma: 1.1 };
const _to = new THREE.Vector3(), _seg = new THREE.Vector3(), _yakin = new THREE.Vector3(), _v = new THREE.Vector3();
const _kolA = new THREE.Vector3(), _kolB = new THREE.Vector3(), _asagi = new THREE.Vector3(0, -1, 0);
/** kılıç ön kolunun dirseği, "el" grubuna göre: ekranın sağ altının dışında, biraz arkada */
const DIRSEK = new THREE.Vector3(0.12, -0.31, 0.32);
const KIVILCIM_BEYAZ = new THREE.Color(1.6, 1.7, 1.8), ERIMIS = new THREE.Color(1.6, 0.75, 0.25);
const _kamPos = new THREE.Vector3(), _kamYon = new THREE.Vector3(), _coz = { x: 0, z: 0 };
const YUKARI = new THREE.Vector3(0, 1, 0);
const dusmanOf = (h: Hedef) => (h as Hedef & { dusman?: Dusman }).dusman;

export interface CatismaVarliklari { modeller: Modeller; silahlar: Record<string, THREE.Object3D>; fx: Record<string, { doku: THREE.Texture; veri: PixelfxVeri }> }

/** Silahların ele geliş sırası: [saniye, silah]; plazma 0. anda gelir */
const GELIS: [number, number][] = [[0.55, 2], [1.1, 1], [1.65, 0]], GELIS_SURE = 1.7;

export class CatismaYoneticisi {
  olaylar = catismaOlaylari;
  grup = new THREE.Group();
  hasar = new HasarSistemi(this.olaylar);
  hedefler = new Set<Hedef>();
  parcacik = new ParcacikSistemi(700);
  duman = new ParcacikSistemi(220, true);
  private ugultu = new KilicUgultusu();
  parlama = new ParlamaHavuzu(this.grup, 16);
  efekt = new Efektler(this.parcacik, this.duman, this.parlama);
  fx = new SpriteFx(this.grup);
  mermiler = new MermiHavuzu(this.grup, 60);
  ist = new Istatistik(this.olaylar, CATISMA.oyuncu.can, CATISMA.oyuncu.enerji, 'oyuncu', CATISMA.oyuncu.enerjiDolum, CATISMA.oyuncu.dolumGecikme, CATISMA.oyuncu.hasarSonrasiKoruma);
  ayak = new THREE.Vector3();
  gogus = new THREE.Vector3();
  ileri = new THREE.Vector3(0, 0, 1);
  oyuncuKaynak: Kaynak = { takim: 'oyuncu', konum: this.ayak };
  oyuncuHedef: Hedef;
  havuz: DusmanHavuzu;
  kureler: Kureler;
  stil = new StilSayaci(this.olaylar);
  his = new VurusHissi(this.olaylar);
  arenalar: Karsilasmalar;
  silahlar: Silah[] = [new Kilic(), new Blaster(), new Pompali(), new Plazma()];
  sira = 0;
  el = new THREE.Group();
  private tutucular: THREE.Group[] = [];
  /** konsoldan el konumu denemek için: __oyun.catisma.elAyar.x = ... */
  elAyar = EL_GLB;
  /** kılıç savuruşunun ekrandaki hilali (pixelfx) */
  private baglam: SilahBaglam;
  private yz: YzBaglam;
  private jetonlar = new Set<Dusman>();
  // oyuncu durumu
  blok = false; private blokA = 0;
  savusturma = false;
  private atilma: null | { t: number; x: number; z: number } = null;
  private atilmaBekle = 0; private atilmaSarj = CATISMA.atilma.sarj; private atilmaDolum = 0;
  private bitirici: null | { t: number; hedef: Dusman; vurus: number; vurdu: boolean } = null;
  private bayilmaT = 0;
  private sallanma = 0; private tepme = 0;
  private hudT = 0;
  private savasT = 0;
  /** Silahlar uzaylılar inince gelir. -1: henüz yok; sonra geçen süre: sırayla çekilir, kılıçta biter. */
  private gelis = -1; private gelisBitti = false;
  /** Ana görev: enerji kaynakları ve komutan */
  gorev: GorevSavasi;
  ses = catismaSesi;
  private kapat: (() => void)[] = [];
  // Hayatta Kal
  private hk: null | { t: number; yenilen: number; temiz: number; nefes: number; bitti: boolean } = null;

  constructor(private sahne: THREE.Scene, private kamera: THREE.PerspectiveCamera, v: CatismaVarliklari) {
    sahne.add(this.grup);
    this.grup.add(this.parcacik.points, this.duman.points);
    for (const [ad, { doku, veri }] of Object.entries(v.fx)) {
      const yukseklik = { 'death-ground': 4, 'death-energy': 3.4, 'parry-clash': 1.6, 'spawn-warp': 5.5, 'vurus-camgobegi': 1.5, 'vurus-turuncu': 1.3, 'vurus-kritik': 2.8 }[ad] ?? 3;
      const havuz = ad === 'vurus-turuncu' || ad === 'vurus-camgobegi' ? 12 : 6;
      this.fx.kaydet(ad, doku, veri, yukseklik, havuz);
    }
    const ben = this;
    this.oyuncuHedef = {
      takim: 'oyuncu',
      konum: this.gogus,
      yaricap: 0.5,
      ist: this.ist,
      hasarDegistir: (m, b) => this.oyuncuHasarDegistir(m, b),
      vuruldu: (b) => {
        if (b.miktar > 0) { catismaHud.hasar = Math.min(1, catismaHud.hasar + 0.35 + b.miktar / 60); catismaSesi('oyuncu-hasar', 0.8); }
      },
      oldu: () => ben.bayil(),
    };
    this.hedefler.add(this.oyuncuHedef);
    this.havuz = new DusmanHavuzu(this.grup, this.olaylar, v.modeller, (h) => this.hedefler.add(h), (h) => this.hedefler.delete(h), yuk);
    catismaBag.dusmanlar = this.havuz.havuz;
    this.kureler = new Kureler(this.grup, yuk, catismaSesi, this.olaylar);
    this.arenalar = new Karsilasmalar({
      sahne: this.grup, havuz: this.havuz, olaylar: this.olaylar, fx: this.fx, kureler: this.kureler, yerY: yuk,
      yurunur: (x, z, r) => this.yurunur(x, z, r), oyuncu: this.ayak, ses: catismaSesi,
    });
    this.gorev = new GorevSavasi(this);
    catismaBag.sinirla = (x, z, r, o) => this.arenalar.sinirla(x, z, r, o);
    catismaBag.hayattaKalYeniden = () => this.hayattaKalBasla();

    this.baglam = {
      ist: this.ist, kaynak: this.oyuncuKaynak, ileri: this.ileri, kamera, sahne: this.grup,
      nisan: (m, c) => this.nisan(m, c),
      ates: (o) => this.ates(o),
      yakinTarama: (o) => this.yakinTarama({ ...o, kaynak: this.oyuncuKaynak, konum: this.ayak, ileri: this.ileri }),
      parlama: this.parlama, efekt: this.efekt, ses: catismaSesi, olaylar: this.olaylar,
      sarsinti: (x) => this.his.sars(x),
      tekme: (x) => { oyun.kamera.pitch = Math.max(-1.48, oyun.kamera.pitch - x); },
    };
    this.yz = {
      oyuncu: this.ayak, gogus: this.gogus, canli: true, jetonlar: this.jetonlar,
      yakinTarama: (o) => this.yakinTarama(o),
      ates: (o) => this.ates(o), parlama: this.parlama, ses: catismaSesi, hasar: this.hasar, hedefler: this.hedefler,
    };

    // görünüm modelleri kameraya bağlı "el" grubunda
    if (!kamera.parent) sahne.add(kamera);
    kamera.add(this.el);
    this.el.position.set(EL.x, EL.y, EL.z);
    for (const s of this.silahlar) {
      const glb = v.silahlar[s.id];
      if (glb) s.modelKur(glb);
      const t = new THREE.Group();
      if (s.tur === 'uzak') { t.rotation.y = Math.PI; t.scale.setScalar(s.glb ? 1 : EL.olcek); }
      else t.scale.setScalar(s.glb ? 1 : EL.kilicOlcek);
      t.add(s.model);
      s.model.traverse((o) => { o.frustumCulled = false; (o as THREE.Mesh).renderOrder = 8; });
      this.el.add(t);
      this.tutucular.push(t);
    }
    this.sec(0, true);
    this.silahlar[0].etkin(false);

    this.kapat.push(
      this.olaylar.on('catisma:olum', (b: HasarBilgi) => this.olumOlayi(b)),
      this.olaylar.on('kurtarma:don', () => {
        const k = kontrolNoktasi();
        if (!k || kurtarma.bolum === 'komutan' || this.ist.oldu) return;
        this.arenalar.sifirla();
        binadanAyril();
        oyuncuyuKoy(k.x, k.z, k.yaw);
      }),
      this.olaylar.on('kilic:savurus', (e: { bicim: number; guclu: boolean }) => {
        if (e.guclu) this.his.sars(0.06);
      }),
      this.olaylar.on('hayattakal:dalga-bitti', (e: { nefes: number }) => { if (this.hk) { this.hk.temiz++; this.hk.nefes = e.nefes; } }),
      this.olaylar.on('arena:basladi', () => { if (calanParca() !== 'komutan') gorevMuzigi('savas'); }),
      this.olaylar.on('arena:bitti', () => {
        if (calanParca() !== 'savas') return;
        this.savasT = 0;
        if (!this.hk && !useArayuz.getState().gezi && !finalde() && kurtarma.bolum !== 'bitti') gorevMuzigi('hikaye');
        else muzigiKes(1.2);
      }),
      this.olaylar.on('arena:sifirlandi', () => {
        if (calanParca() !== 'savas') return;
        this.savasT = 0;
        if (!this.hk && !useArayuz.getState().gezi && !finalde() && kurtarma.bolum !== 'bitti') gorevMuzigi('hikaye');
        else muzigiKes(0.9);
      }),
      this.olaylar.on('hayattakal:bitti', () => { if (calanParca() === 'savas') muzigiKes(1.2); }),
      this.olaylar.on('catisma:hasar', (b: HasarBilgi) => {
        if (b.kaynak?.takim === 'oyuncu' && b.hedef.takim === 'dusman') { catismaHud.isabet = 0.14; this.savasT = 6; }
        else if (b.hedef.takim === 'oyuncu' && b.miktar > 0) this.savasT = 6;
      }),
      this.olaylar.on('dusman:kalkan', (e: { nokta?: THREE.Vector3; kirildi?: boolean; geri?: boolean }) => {
        if (e.geri) { catismaSesi('hazir', 0.4); return; }
        if (!e.nokta) return;
        this.efekt.vurus(e.nokta, 'enerji', RENK.kalkan);
        catismaSesi('blok', e.kirildi ? 1 : 0.55);
        if (e.kirildi) {
          this.parlama.uret(e.nokta, RENK.kalkan, 0.8, 0.16);
          this.fx.oynat('parry-clash', e.nokta, 2.2);
          this.his.sars(0.18);
        }
      }),
      this.olaylar.on('dusman:patladi', (e: { konum: THREE.Vector3; yaricap: number }) => {
        this.fx.oynat('death-ground', _v.copy(e.konum).setY(yuk(e.konum.x, e.konum.z)), e.yaricap * 2.2);
        this.parlama.uret(e.konum, RENK.ates, e.yaricap * 1.2, 0.2);
        catismaSesi('patlama', 0.9);
        const d = e.konum.distanceTo(this.gogus);
        this.his.sars(Math.max(0, 0.45 * (1 - d / (e.yaricap * 4))));
      }),
    );
  }

  // ---------------- yardımcılar ----------------
  /** Bina içi değil, deniz değil, çok dik değil: düşman ve doğuş noktaları için. */
  yurunur(x: number, z: number, r: number) {
    if (carpisma.icindeMi(x, z, true) || yerY(x, z) < DENIZ_Y + 0.25) return false;
    carpisma.coz(x, z, r, _coz);
    return Math.hypot(_coz.x - x, _coz.z - z) < 0.05;
  }
  private dusmanHareketi = (x: number, z: number, r: number, cikti: { x: number; z: number }) => {
    carpisma.coz(x, z, r, cikti);
    if (carpisma.icindeMi(cikti.x, cikti.z, true) || yerY(cikti.x, cikti.z) < DENIZ_Y + 0.25) return false;
    return true;
  };

  /** Nişangâhın gösterdiği nokta: kameranın merkez ışını boyunca ilk düşman, duvar ya da zemin. */
  nisan(menzil: number, cikti: THREE.Vector3) {
    this.kamera.getWorldPosition(_kamPos);
    this.kamera.getWorldDirection(_kamYon);
    let en = menzil;
    // düşmanlar (ışın-küre)
    for (const t of this.hedefler) {
      if (t.takim !== 'dusman' || t.ist.oldu) continue;
      _to.subVectors(t.konum, _kamPos);
      const izd = _to.dot(_kamYon);
      if (izd < 0 || izd > en) continue;
      const d2 = _to.lengthSq() - izd * izd, r2 = t.yaricap * t.yaricap;
      if (d2 > r2) continue;
      en = Math.min(en, izd - Math.sqrt(r2 - d2));
    }
    // duvar
    const ex = _kamPos.x + _kamYon.x * en, ey = _kamPos.y + _kamYon.y * en, ez = _kamPos.z + _kamYon.z * en;
    const k = carpisma.parcaKesisim(_kamPos.x, _kamPos.y, _kamPos.z, ex, ey, ez);
    if (k >= 0) en *= k;
    // zemin
    for (let d = 1; d <= en; d += 1) {
      if (_kamPos.y + _kamYon.y * d <= yuk(_kamPos.x + _kamYon.x * d, _kamPos.z + _kamYon.z * d)) { en = Math.max(0.5, d - 0.5); break; }
    }
    return cikti.copy(_kamPos).addScaledVector(_kamYon, Math.max(en, 1.5));
  }

  ates(o: AtesOpts) { this.mermiler.ates(o); }

  /** Yay biçimli yakın dövüş taraması; vurulan sayısı döner. */
  yakinTarama({ kaynak, konum, ileri, menzil, yay, hasar, darbe = 0.5, tur = 'yakin' }: { kaynak: Kaynak; konum: THREE.Vector3; ileri: THREE.Vector3; menzil: number; yay: number; hasar: number; darbe?: number; tur?: HasarTuru }) {
    let n = 0;
    const cos = Math.cos(yay / 2);
    for (const t of this.hedefler) {
      if (t.takim === kaynak.takim || t.ist.oldu) continue;
      _to.subVectors(t.konum, konum);
      const dy = _to.y;
      _to.y = 0;
      const d = _to.length();
      if (d > menzil + t.yaricap || dy > 3.5 || dy < -1.5) continue;
      if (d > 0.001 && _to.divideScalar(d).dot(ileri) < cos) continue;
      const nokta = t.konum.clone();
      if (this.hasar.uygula(t, hasar, { tur, kaynak, nokta, darbe })) {
        if (kaynak.takim !== 'oyuncu') this.efekt.vurus(nokta, tur);
        else { this.kilicVurusFx(nokta, darbe >= 1); catismaSesi('kilic-vurus', darbe >= 1 ? 1 : 0.8); catismaSesi('isabet', 0.6); catismaHud.vurusIsareti = 1; }
        n++;
      }
    }
    if (n) catismaSesi('vurus');
    this.olaylar.emit('catisma:tarama', { oyuncu: kaynak.takim === 'oyuncu', isabet: n, darbe });
    return n;
  }

  /** Oyuncunun mermisi düşmana değdi: silaha göre isabet efekti, kısa donma, sarsıntı ve isabet sesi.
   *  Pompalının saçmaları aynı karede aynı hedefe birden çok değer: efekt hedef başına bir kez çıkar. */
  private karedeVurulan = new Set<Hedef>();
  private uzakIsabetHissi(nokta: THREE.Vector3, cesit: string, t: Hedef) {
    const a = CATISMA.his.isabet[cesit] ?? CATISMA.his.isabet.atis;
    this.his.donma(a.donma);
    if (this.karedeVurulan.has(t)) return;
    this.karedeVurulan.add(t);
    this.his.sars(a.sarsinti);
    // efektin parlak merkezi pivotun (zemin) bu kadar üstünde: hit-spark ~boyun 1/4'ü, crit-hit ~1/5'i
    const oran = a.fx === 'vurus-kritik' ? 0.19 : 0.25;
    this.fx.oynat(a.fx, _v.copy(nokta).setY(nokta.y - oran * a.boy), a.boy);
    catismaSesi('isabet', a.ses);
    catismaHud.vurusIsareti = 1;
  }

  /** Enerji kılıcı değdi: bıçağın yaktığı yerden beyaz-sıcak kıvılcım yağmuru, erimiş turuncu damlalar ve
   *  kısa mavi parlama (sprite değil, parçacık). Ağır vuruşta hepsi iki katı. */
  private kilicVurusFx(nokta: THREE.Vector3, agir: boolean) {
    const k = agir ? 2 : 1;
    this.parcacik.yay({ konum: nokta, sayi: 16 * k, renk: KIVILCIM_BEYAZ, hiz: 7 + 3 * k, yukari: 0.45, omur: 0.36, boyut: 0.1, yercekimi: 14, surtunme: 1.5 });
    this.parcacik.yay({ konum: nokta, sayi: 8 * k, renk: RENK.yakin, hiz: 5 + 2 * k, yukari: 0.3, omur: 0.42, boyut: 0.11, yercekimi: 9, surtunme: 2.5 });
    this.parcacik.yay({ konum: nokta, sayi: 5 * k, renk: ERIMIS, hiz: 2.5, yukari: 0.5, omur: 0.75, boyut: 0.09, yercekimi: 11, surtunme: 1 });
    this.parlama.uret(nokta, RENK.yakin, agir ? 0.22 : 0.12, 0.06);
    if (agir) this.duman.yay({ konum: nokta, sayi: 6, renk: RENK.duman, hiz: 1.2, yukari: 0.8, omur: 0.9, boyut: 0.5, yercekimi: -0.6, surtunme: 1.5, buyume: 0.8 });
  }

  private mermiHasari(p: Mermi, at: THREE.Vector3) {
    if (!p.dusme) return p.hasar;
    const d = at.distanceTo(p.baslangic), f = p.dusme;
    return p.hasar * (d <= f.bas ? 1 : Math.max(f.enAz, 1 - ((d - f.bas) / (f.son - f.bas)) * (1 - f.enAz)));
  }
  private alanHasari(p: Mermi, at: THREE.Vector3, haric: Hedef | null) {
    const s = p.alan!;
    for (const t of this.hedefler) {
      if (t === haric || t.takim === p.takim || t.ist.oldu) continue;
      const d = t.konum.distanceTo(at) - t.yaricap;
      if (d > s.yaricap) continue;
      this.hasar.uygula(t, p.hasar * s.carpan * (1 - Math.max(0, d) / s.yaricap), { tur: p.tur, kaynak: p.kaynak, nokta: t.konum.clone(), darbe: 0.15 });
    }
    this.parlama.uret(at, RENK.plazma, s.yaricap * 0.7, 0.12);
  }
  private mermiCarp = (p: Mermi) => {
    _seg.subVectors(p.konum, p.onceki);
    const l2 = _seg.lengthSq();
    const renk = p.takim === 'dusman' ? RENK.dusman : null;
    for (const t of this.hedefler) {
      if (t.takim === p.takim || t.ist.oldu || p.vurulanlar.has(t)) continue;
      _to.subVectors(t.konum, p.onceki);
      const k = l2 > 0 ? Math.max(0, Math.min(1, _to.dot(_seg) / l2)) : 0;
      _yakin.copy(p.onceki).addScaledVector(_seg, k);
      if (_yakin.distanceToSquared(t.konum) <= t.yaricap * t.yaricap) {
        const nokta = _yakin.clone();
        this.hasar.uygula(t, this.mermiHasari(p, nokta), { tur: p.tur, kaynak: p.kaynak, nokta, darbe: p.darbe });
        this.efekt.vurus(nokta, p.tur, renk);
        if (p.takim === 'oyuncu') this.uzakIsabetHissi(nokta, p.cesit, t);
        else catismaSesi('vurus', 0.6);
        if (p.alan) this.alanHasari(p, nokta, t);
        if (p.delme > 0) { p.delme--; p.vurulanlar.add(t); continue; }
        return true;
      }
    }
    // bina duvarı
    const k = carpisma.parcaKesisim(p.onceki.x, p.onceki.y, p.onceki.z, p.konum.x, p.konum.y, p.konum.z);
    if (k >= 0) {
      p.konum.lerpVectors(p.onceki, p.konum, Math.max(0, k - 0.02));
      _v.copy(_seg).setY(0).normalize().negate();
      this.efekt.vurus(p.konum, 'kinetik', renk, _v);
      if (p.alan) this.alanHasari(p, p.konum, null);
      return true;
    }
    // zemin
    const h = yuk(p.konum.x, p.konum.z);
    if (p.konum.y <= h) {
      p.konum.y = h + 0.05;
      this.efekt.vurus(p.konum, 'kinetik', renk, YUKARI);
      if (p.alan) this.alanHasari(p, p.konum, null);
      return true;
    }
    return false;
  };

  /** Blok, savuşturma ve atılma: hasar azalır ya da tamamen boşa çıkar. */
  private oyuncuHasarDegistir(m: number, { kaynak, nokta }: Omit<HasarBilgi, 'hedef' | 'miktar'>) {
    if (this.atilma || this.bitirici || finalde()) return 0;
    if (m <= 0 || (!this.blok && !this.savusturma)) return m;
    const k = kaynak?.konum || nokta;
    if (k) {
      const dx = k.x - this.ayak.x, dz = k.z - this.ayak.z, l = Math.hypot(dx, dz) || 1;
      if ((this.ileri.x * dx + this.ileri.z * dz) / l < 0.15) return m; // arkadan, yandan: tutmaz
    }
    if (this.savusturma) {
      (this.silahlar[0] as Kilic).savusturuldu();
      this.olaylar.emit('oyuncu:savusturma', { kaynak });
      const orta = _v.copy(this.gogus).lerp(k ?? this.gogus, 0.45);
      // iki enerjinin çarpışması: geniş beyaz kıvılcım halkası
      this.parcacik.yay({ konum: orta, sayi: 26, renk: KIVILCIM_BEYAZ, hiz: 9, yukari: 0.2, omur: 0.3, boyut: 0.07, yercekimi: 6, surtunme: 3 });
      this.parcacik.yay({ konum: orta, sayi: 10, renk: RENK.yakin, hiz: 5, yukari: 0.2, omur: 0.4, boyut: 0.12, yercekimi: 4, surtunme: 3 });
      this.parlama.uret(orta, RENK.yakin, 0.35, 0.1);
      if (kaynak?.sendelet && kaynak.konum.distanceTo(this.ayak) < 5) kaynak.sendelet();
      return 0;
    }
    if (!this.ist.enerjiHarca(m * 0.6)) return m;
    catismaSesi('blok', 0.7);
    this.parlama.uret(_v.copy(this.gogus).addScaledVector(this.ileri, 0.6), RENK.yakin, 0.3, 0.1);
    return m * 0.15;
  }

  private olumOlayi({ hedef, tur, kaynak }: HasarBilgi) {
    const d = dusmanOf(hedef);
    if (!d) return;
    const t = d.tip;
    const p = _v.copy(d.konum);
    if (!d.yerde) p.y += d.nisanYuk - 0.4;
    this.fx.oynat(t.olumFx, p, t.olumFxYukseklik);
    this.efekt.patlama(d.hedef.konum, Math.max(0.6, d.yaricap * 0.9));
    catismaSesi('patlama', 0.7);
    if (kaynak?.takim === 'oyuncu') {
      let c = 1;
      if (tur === 'yakin') c *= CATISMA.kure.yakinCarpan;
      if (d.sendelerkenOldu) c *= CATISMA.kure.sendelemeCarpan;
      this.kureler.sac(d.konum, { can: t.dusurur.can * c, enerji: t.dusurur.enerji * c });
      catismaHud.olumIsabet = 0.3;
      catismaHud.vurusIsareti = 1; catismaHud.oldurmeIsareti = 1;
      catismaSesi('oldurme', 0.9);
      if (this.hk) this.hk.yenilen++;
    }
    this.arenalar.dusmanOldu(d);
  }

  // ---------------- oyuncu eylemleri ----------------
  sec(i: number, sessiz = false) {
    if (i === this.sira && !sessiz) return;
    if (!this.silahlar[i]) return;
    this.silahlar[this.sira]?.etkin(false);
    this.tutucular[this.sira].visible = false;
    this.sira = i;
    this.silahlar[i].etkin(true);
    this.tutucular[i].visible = true;
    this.sallanma = 1; // değiştirme: el aşağıdan gelir
    this.blok = false;
    if (!sessiz) catismaSesi(i === 0 ? 'kilic-ac' : 'sec', i === 0 ? 0.9 : 0.5);
    catismaHud.silahlar = this.silahlar.map((s) => s.ad);
  }
  /** Uzaylılar indi: dört silah sırayla ele gelir, en son kılıç açılır. Oyuncu bir silah seçerse gösteri biter. */
  private silahlariVer() {
    this.gelis = 0;
    this.sec(3);
    useArayuz.getState().afisGoster({ tur: 'basla', ust: 'UZAYLILAR KAMPÜSTE', baslik: 'SİLAHLANDIN', alt: 'Silah değiştir: 1 2 3 4' }, 3600);
  }
  private silahGelisi(dt: number) {
    if (this.gelis >= GELIS_SURE && !this.gelisBitti) { this.gelisBitti = true; this.olaylar.emit('silahlar:hazir', {}); }
    if (this.gelis < 0 || this.gelis >= GELIS_SURE) return;
    const once = this.gelis;
    this.gelis += dt;
    for (const [t, i] of GELIS) if (once < t && this.gelis >= t) this.sec(i);
  }
  get aktifSilah() { return this.silahlar[this.sira]; }

  private bitiriciHedefi() {
    let en: Dusman | null = null, ed = BITIRICI.menzil;
    for (const e of this.havuz.havuz) {
      if (!e.aktif || !e.sendeliyor || e.bitirilemez || e.ist.oldu) continue;
      const d = Math.hypot(e.konum.x - this.ayak.x, e.konum.z - this.ayak.z) - e.yaricap * 0.5;
      if (d < ed) { en = e; ed = d; }
    }
    return en;
  }
  private bitiriciBasla(e: Dusman) {
    if (this.sira !== 0) this.sec(0);
    const k = this.silahlar[0] as Kilic;
    e.zaman = Math.max(e.zaman, BITIRICI.sure + 0.5); // bitirici bitene kadar sendelemede kalsın
    _to.set(e.konum.x - this.ayak.x, 0, e.konum.z - this.ayak.z);
    const d = _to.length();
    oyun.kamera.yaw = Math.atan2(_to.x, _to.z);
    const dur = Math.max(0, d - (e.yaricap + 0.9));
    if (dur > 0.05) { oyun.oyuncu.x += (_to.x / d) * dur; oyun.oyuncu.z += (_to.z / d) * dur; }
    this.ist.koruma = Math.max(this.ist.koruma, BITIRICI.koruma);
    this.bitirici = { t: 0, hedef: e, vurus: k.bitiriciBasla(this.baglam), vurdu: false };
    catismaBag.kilit = true;
    catismaSesi('bitirici', 0.8);
    this.olaylar.emit('oyuncu:bitirici', {});
  }
  private bitiriciGuncelle(dt: number) {
    const b = this.bitirici!;
    b.t += dt;
    if (!b.vurdu && b.t >= b.vurus) {
      b.vurdu = true;
      const e = b.hedef;
      if (e.aktif && !e.ist.oldu) {
        const nokta = e.hedef.konum.clone();
        this.hasar.uygula(e.hedef, e.ist.can + 999, { tur: 'yakin', kaynak: this.oyuncuKaynak, nokta, darbe: 1 });
        this.kilicVurusFx(nokta, true);
        this.olaylar.emit('catisma:tarama', { oyuncu: true, isabet: 1, darbe: 1 });
        this.his.sars(0.35);
      }
    }
    if (b.t >= BITIRICI.sure) { this.bitirici = null; catismaBag.kilit = this.bayilmaT > 0; }
  }

  private atilmaBasla() {
    const a = CATISMA.atilma;
    if (this.atilma || this.atilmaBekle > 0 || this.atilmaSarj < 1 || this.blok || !oyun.oyuncu.yerde && oyun.oyuncu.y > 1.5) return;
    // yön: basılı hareket tuşları, yoksa ileri
    const f = (tus('KeyW', 'ArrowUp') ? 1 : 0) - (tus('KeyS', 'ArrowDown') ? 1 : 0), y = (tus('KeyD') ? 1 : 0) - (tus('KeyA') ? 1 : 0);
    const yaw = oyun.kamera.yaw, s = Math.sin(yaw), c = Math.cos(yaw);
    let x = s * f - c * y, z = c * f + s * y;
    const l = Math.hypot(x, z);
    if (l < 0.01) { x = s; z = c; } else { x /= l; z /= l; }
    this.atilma = { t: 0, x, z };
    this.atilmaSarj--;
    this.atilmaBekle = a.bekleme;
    this.ist.koruma = Math.max(this.ist.koruma, a.koruma);
    catismaSesi('atilma', 0.6);
    this.olaylar.emit('oyuncu:atilma', {});
  }

  /** Hayatta Kal'ı (yeniden) başlatır: can, stil ve küreler sıfırlanır, oyuncu sahanın ortasına gelir. */
  hayattaKalBasla() {
    this.ist.sifirla();
    this.stil.sifirla();
    this.stil.puan = 0;
    this.kureler.temizle();
    this.mermiler.temizle();
    this.bayilmaT = 0;
    catismaBag.kilit = false;
    catismaHud.hasar = 0; catismaHud.bayildi = 0; catismaHud.sonuc = null;
    const m = this.arenalar.hayattaKalBaslat();
    Object.assign(oyun.oyuncu, { x: m.x, z: m.z, y: 0, zy: yuk(m.x, m.z), vy: 0, hiz: 0, yerde: true });
    oyun.kamera.zemin = oyun.oyuncu.zy;
    this.ist.koruma = 1.5;
    this.hk = { t: 0, yenilen: 0, temiz: 0, nefes: 0, bitti: false };
  }
  private hayattaKalBitti() {
    const h = this.hk!;
    h.bitti = true;
    const s = { puan: this.stil.puan + h.temiz * HAYATTA_KAL.dalgaBonusu, dalga: h.temiz + 1, yenilen: h.yenilen, sure: Math.round(h.t), tarih: new Date().toLocaleDateString('tr-TR') };
    const sira = skorKaydet(s);
    catismaHud.sonuc = { ...s, sira, liste: skorlar() };
    fareyiBirak();
    this.olaylar.emit('hayattakal:bitti', catismaHud.sonuc);
  }

  private bayil() {
    if (this.hk) {
      catismaBag.kilit = true;
      this.blok = false;
      catismaSesi('bayilma', 0.9);
      this.bayilmaT = Infinity; // sonuç ekranından "Yeniden dene" ile döner
      catismaHud.bayildi = 0;
      this.hayattaKalBitti();
      return;
    }
    this.bayilmaT = CATISMA.bayilma.sure;
    catismaBag.kilit = true;
    this.blok = false;
    catismaSesi('bayilma', 0.9);
    this.stil.sifirla();
  }
  private kalk() {
    if (finalde()) { this.ist.sifirla(); catismaBag.kilit = false; return; } // komutanla aynı anda düştü: zafer sayılır, sahne bozulmaz
    this.arenalar.sifirla();
    const kontrol = kontrolNoktasi(); // ana görevde son bölümün başı, yoksa nizamiye
    if (kontrol) oyuncuyuKoy(kontrol.x, kontrol.z, kontrol.yaw);
    else {
      const [x, z] = nizamiyeNokta(30, -3);
      carpisma.coz(x, z, 0.5, _coz);
      Object.assign(oyun.oyuncu, { x: _coz.x, z: _coz.z, y: 0, zy: yuk(_coz.x, _coz.z), vy: 0, hiz: 0, yerde: true });
      oyun.kamera.zemin = oyun.oyuncu.zy;
    }
    this.ist.sifirla();
    this.ist.koruma = 2;
    catismaBag.kilit = false;
    catismaHud.hasar = 0;
    // yakındaki düşmanlar uzaklaşsın: kovalayanlar devriyeye döner
    for (const e of this.havuz.havuz) if (e.aktif && !e.ist.oldu && e.durum !== 'sendele') e.durumAyarla('devriye');
    this.gorev.kalk();
    this.olaylar.emit('oyuncu:kalkti', {});
  }

  // ---------------- her kare ----------------
  guncelle(gercekDt: number) {
    const A = useArayuz.getState();
    const sakin = !!useIc.getState().plan || (A.gezi && !A.hayattaKal);
    this.grup.visible = !sakin;
    const oyunda = A.faz === 'oyun' && !sakin;
    const durdu = !oyunda || A.telefon || A.buyukHarita || A.foto;
    const final = finalde();
    const calisiyor = oyunda && A.nizamiyedenGecti && !durdu && !final;
    if (A.hayattaKal && oyunda && !this.hk) this.hayattaKalBasla();
    if (oyunda && A.nizamiyedenGecti && this.gelis < 0) this.silahlariVer();
    this.el.visible = oyunda && this.gelis >= 0 && !A.foto && !A.telefon && !final;
    if (durdu) { catismaBag.itX = catismaBag.itZ = 0; return; }
    if (this.savasT > 0) this.savasT = Math.max(0, this.savasT - gercekDt);
    if (!A.gezi && !this.hk && !final && kurtarma.bolum !== 'komutan' && kurtarma.bolum !== 'bitti') {
      const catismada = !!this.arenalar.aktif || this.savasT > 0;
      const calan = calanParca();
      if (catismada && calan !== 'savas' && calan !== 'komutan') gorevMuzigi('savas');
      else if (!catismada && calan === 'savas') gorevMuzigi('hikaye');
    }

    this.his.guncelle(gercekDt);
    this.karedeVurulan.clear();
    const dt = gercekDt * this.his.zamanOlcek;
    const o = oyun.oyuncu;
    this.ayak.set(o.x, o.zy + o.y, o.z);
    this.gogus.set(o.x, o.zy + o.y + CATISMA.oyuncu.gogus, o.z);
    this.ileri.set(Math.sin(oyun.kamera.yaw), 0, Math.cos(oyun.kamera.yaw));

    // bayılma
    if (this.hk && !this.hk.bitti) {
      this.hk.t += gercekDt;
      if (this.hk.nefes > 0) this.hk.nefes = Math.max(0, this.hk.nefes - dt);
    }
    if (this.bayilmaT > 0 && this.bayilmaT !== Infinity) {
      this.bayilmaT -= gercekDt;
      catismaHud.bayildi = 1 - Math.max(0, this.bayilmaT) / CATISMA.bayilma.sure;
      if (this.bayilmaT <= 0) { this.kalk(); catismaHud.bayildi = 0; }
    }
    const canli = !this.ist.oldu && this.bayilmaT <= 0;
    this.silahGelisi(gercekDt);
    this.ist.guncelle(dt);

    // girdi
    const kilitli = !!document.pointerLockElement;
    const saldiri = fareBasildi(0) || basildi('KeyF');
    const tutulan = (kilitli && fareTus(0)) || tus('KeyF');
    const altBasildi = fareBasildi(2) || basildi('KeyV');
    const alt = (kilitli && fareTus(2)) || tus('KeyV');
    const atil = basildi('KeyC');
    const eBasildi = basildi('KeyE');
    let secim = -1;
    if (basildi('Digit1')) secim = 0;
    if (basildi('Digit2')) secim = 1;
    if (basildi('Digit3')) secim = 2;
    if (basildi('Digit4')) secim = 3;
    if (basildi('KeyQ')) secim = (this.sira + 1) % this.silahlar.length;

    const a = CATISMA.atilma;
    if (this.atilmaBekle > 0) this.atilmaBekle -= dt;
    if (this.atilmaSarj < a.sarj) { this.atilmaDolum += dt; if (this.atilmaDolum >= a.sarjDolum) { this.atilmaDolum = 0; this.atilmaSarj++; } }

    const k = this.silahlar[0] as Kilic;
    if (this.bitirici) this.bitiriciGuncelle(dt);
    else if (canli && calisiyor) {
      if (secim >= 0) { this.gelis = GELIS_SURE; this.sec(secim); }
      if (atil) this.atilmaBasla();
      const hedef = this.bitiriciHedefi();
      catismaHud.bitirici = !!hedef;
      const w = this.aktifSilah;
      if (hedef && !this.atilma && (eBasildi || (saldiri && w === k))) this.bitiriciBasla(hedef);
      else if (w === k) {
        const blokabilir = !this.atilma && !k.mesgul;
        if (altBasildi && blokabilir && k.savusturabilir()) k.savusturmaBasla(this.baglam);
        this.blok = (alt && blokabilir) || k.savusturuyor;
        this.savusturma = k.savusturmaPenceresi;
        if (saldiri && (!this.blok || k.savusturuyor) && !this.atilma) k.dene(this.baglam);
      } else {
        this.blok = false; this.savusturma = false;
        w.ikincil(this.baglam, alt && !this.atilma, dt);
        if (w.otomatik) { w.tetik(tutulan, dt); if (tutulan && !this.atilma) w.dene(this.baglam); }
        else if (saldiri && !this.atilma && !(w as Blaster).sarjda) w.dene(this.baglam);
      }
    } else { this.blok = false; this.savusturma = false; catismaHud.bitirici = false; }

    // atılma hareketi
    if (this.atilma) {
      const t = this.atilma;
      t.t += dt;
      const h = a.hiz * (1 - 0.5 * (t.t / a.sure));
      catismaBag.itX = t.x * h; catismaBag.itZ = t.z * h;
      if (t.t >= a.sure) { this.atilma = null; catismaBag.itX = catismaBag.itZ = 0; }
    }

    for (const s of this.silahlar) s.guncelle(dt);
    this.elPozu(gercekDt);

    // dünya
    this.mermiler.guncelle(dt, this.mermiCarp);
    this.yz.canli = canli && calisiyor && !oyun.arabada;
    this.havuz.guncelle(dt, this.yz, this.dusmanHareketi);
    this.arenalar.guncelle(dt, calisiyor && canli);
    this.gorev.guncelle(dt);
    this.kureler.guncelle(dt, this.ayak, this.ist);
    this.stil.guncelle(dt);
    this.parcacik.guncelle(dt);
    { // uğultu yalnızca savururken, bloklarken ve bitiricide: yürürken ve dururken kılıç sessiz
      const k = this.silahlar[0] as Kilic;
      this.ugultu.ayarla(this.sira === 0 && k.acik && (k.mesgul || k.savusturuyor || this.blok || !!this.bitirici), k.ucHizi);
    }
    this.duman.guncelle(dt);
    this.parlama.guncelle(dt);
    this.fx.guncelle(dt);
    if (!final || kurtarma.icerde) this.sarsintiUygula();
    this.hudYaz(gercekDt);
  }

  /** Görünüm modeli: yürüme sallanması, geri tepme, kılıç pozları, blok. */
  private elPozu(dt: number) {
    const o = oyun.oyuncu, w = this.aktifSilah, tut = this.tutucular[this.sira];
    this.sallanma = Math.max(0, this.sallanma - dt * 4);
    const hiz = Math.min(1, o.hiz / 7.8), t = oyun.zaman;
    const bx = Math.sin(t * (6 + hiz * 6)) * 0.012 * hiz, by = -Math.abs(Math.cos(t * (6 + hiz * 6))) * 0.012 * hiz;
    this.tepme = Math.max(w.geriTepme, this.tepme - dt * 6);
    const e = w.glb ? EL_GLB[w.id] ?? EL : EL;
    // geri tepme: el geriye ve yukarı fırlar, namlu kalkar, hafif yana döner (silah başına tepme gücü Silah.tep içinde)
    const tp = this.tepme * this.tepme;
    this.el.position.set(e.x + bx + tp * 0.012, e.y + by - this.sallanma * this.sallanma * 0.25 - (o.yerde ? 0 : 0.02) + tp * 0.018, e.z + this.tepme * 0.085);
    this.el.rotation.set(this.tepme * 0.2, 0, -tp * 0.06);
    this.blokA += ((this.blok ? 1 : 0) - this.blokA) * (1 - Math.exp(-14 * dt));
    const kilic = this.silahlar[0] as Kilic;
    if (kilic.onkol) kilic.onkol.visible = w === kilic;
    if (w instanceof Kilic) { kilicPozu(w, tut, this.blokA); this.onKolYerlestir(w); }
    else if (w.glb) { const g = EL_GLB[w.id]; tut.position.set(0, 0, 0); tut.rotation.set(g.rx, Math.PI + g.ry, g.rz, 'YXZ'); }
    else { tut.position.set(0, 0, 0); tut.rotation.set(0, Math.PI, 0); }
  }

  /** Kılıcın ön kolu kılıçla dönmez: bilekten ekranın sağ altındaki sabit dirseğe uzanır (savuruşta kol ekrana kalkmasın). */
  private onKolYerlestir(k: Kilic) {
    const kol = k.onkol;
    if (!kol || !k.bilek) return;
    if (kol.parent !== this.el) { this.el.add(kol); kol.traverse((o) => { o.frustumCulled = false; (o as THREE.Mesh).renderOrder = 8; }); }
    this.el.updateMatrixWorld(true);
    const b = this.el.worldToLocal(k.bilek.getWorldPosition(_kolA));
    _kolB.copy(DIRSEK).sub(b);
    const boy = _kolB.length();
    kol.position.copy(b);
    kol.quaternion.setFromUnitVectors(_asagi, _kolB.divideScalar(boy));
    kol.scale.set(1, THREE.MathUtils.clamp(boy / 0.4, 0.5, 1.8), 1);
  }

  private sarsintiUygula() {
    const tr = this.his.travma;
    if (tr <= 0.001) return;
    const s = tr * tr, c = CATISMA.sarsinti, t = oyun.zaman * c.frekans;
    const n = (k: number) => Math.sin(t * (1 + k * 0.37) + k * 12.9) * Math.cos(t * 0.71 + k * 4.1);
    this.kamera.rotateY(n(1) * c.maksAci * s);
    this.kamera.rotateX(n(2) * c.maksAci * s);
    this.kamera.rotateZ(n(3) * c.maksAci * 0.5 * s);
    this.kamera.position.y += n(4) * c.maksKayma * s;
  }

  private hudYaz(dt: number) {
    const h = catismaHud;
    h.hazir = true;
    h.can = this.ist.can; h.maksCan = this.ist.maksCan; h.enerji = this.ist.enerji; h.maksEnerji = this.ist.maksEnerji;
    h.silah = this.sira;
    const w = this.aktifSilah;
    h.gosterge = w.gosterge; h.gostergeAd = w.gostergeAd; h.asiri = w instanceof Plazma && w.asiri;
    h.derece = this.stil.derece.id; h.dereceAd = this.stil.derece.ad; h.stil = this.stil.stil;
    h.puan = this.stil.puan; h.seri = this.stil.seri; h.carpan = this.stil.carpan; h.seriKalan = this.stil.seriKalan;
    h.blok = this.blok;
    h.vurusIsareti = Math.max(0, h.vurusIsareti - dt * 5); h.oldurmeIsareti = Math.max(0, h.oldurmeIsareti - dt * 2.2);
    h.isabet = Math.max(0, h.isabet - dt); h.olumIsabet = Math.max(0, h.olumIsabet - dt); h.hasar = Math.max(0, h.hasar - dt * 1.2);
    h.atilmaSarj = this.atilmaSarj;
    this.hudT += dt;
    if (this.hudT > 0.2) {
      this.hudT = 0;
      const a = this.arenalar.aktif;
      h.arena = a && !this.hk?.bitti ? { ad: a.ad, dalga: a.dalga + 1, toplam: a.sonsuz ? 0 : a.dalgalar.length, kalan: this.arenalar.kalan(a) } : null;
      h.hk = this.hk && !this.hk.bitti ? { dalga: (a?.dalga ?? 0) + 1, sure: this.hk.t, nefes: this.hk.nefes } : null;
      h.dusmanSayi = this.havuz.aktifSayi;
    }
  }

  ekranYuksekligi(h: number) { this.parcacik.ekranYuksekligi(h); this.duman.ekranYuksekligi(h); }

  dispose() {
    if (calanParca() === 'savas') muzigiKes(0.5);
    for (const f of this.kapat) f();
    this.stil.dispose(); this.his.dispose();
    this.gorev.dispose(); this.havuz.dispose(); this.kureler.dispose(); this.arenalar.dispose();
    this.mermiler.dispose(); this.parlama.dispose(); this.fx.dispose(); this.ugultu.dispose(); this.parcacik.dispose(); this.duman.dispose();
    for (const s of this.silahlar) s.dispose();
    this.el.removeFromParent();
    this.grup.removeFromParent();
    catismaBag.sinirla = null; catismaBag.hayattaKalYeniden = null; catismaBag.kilit = false; catismaBag.itX = catismaBag.itZ = 0; catismaBag.dusmanlar = [];
    catismaHud.hazir = false;
  }
}
