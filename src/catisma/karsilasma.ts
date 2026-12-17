// Arenalar (Doom tarzı) ve dolaşan düşman grupları.
// Arena: oyuncu tetik bölgesine girince enerji duvarı kapanır, düşmanlar dalga dalga ışınla iner,
// son dalga yenilince duvar kalkar ve ödül küreleri düşer. Oyuncu bayılırsa arena sıfırlanır.
import * as THREE from 'three';
import { arenalar, devriyeler } from '../icerik/catismalar';
import { okuluKurtar } from '../icerik/okuluKurtar';
import { arenaAcik, finalde, kurtarma } from '../oyun/kurtarma';
import type { DusmanTuru } from '../icerik/tipler';
import { yerBul } from '../veri';
import type { DusmanHavuzu, Dusman } from './dusmanlar';
import type { DusmanTurAdi } from './dusmanTipleri';
import type { Olaylar } from './temel';
import type { SpriteFx } from './efektler';
import type { Kureler } from './kureler';
import { HAYATTA_KAL, hayattaKalDalgasi } from './hayattaKal';

const ISIN_GECIKME = 0.42; // ışın yere çarpınca düşman belirir (spawn-warp karesi 6)
const DALGA_ARASI = 1.6;
const DEVRIYE_YENILE = 75; // sn: yenilen grup bu süre sonra (oyuncu uzaktaysa) yeniden çıkar

const DUVAR_V = `varying vec2 vUv; varying float vD;
  void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DUVAR_F = `uniform float uTime; uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv; varying float vD;
  void main(){
    float v = clamp(1.0 - vUv.y, 0.0, 1.0);
    float taban = v * v * v;
    float serit = step(0.82, fract(vUv.x * 120.0 + uTime * 0.6));
    float tara = 1.0 - smoothstep(0.0, 0.04, abs(fract(vUv.y * 2.0 - uTime * 0.5) - 0.5));
    float yakin = smoothstep(1.0, 5.0, vD);
    float a = (0.04 + 0.5 * taban + 0.14 * serit * v + 0.1 * tara * v) * uAlpha * yakin;
    gl_FragColor = vec4(uColor * (0.5 + taban * 0.8), clamp(a, 0.0, 1.0));
  }`;

type Durum = 'bos' | 'suruyor' | 'bitti';
interface ArenaDurum {
  ad: string; merkez: THREE.Vector3; yaricap: number; tetik: number;
  dalgalar: Partial<Record<DusmanTuru, number>>[]; odul?: { can?: number; enerji?: number };
  durum: Durum; dalga: number; canli: Set<Dusman>; kuyruk: { tur: DusmanTurAdi; t: number }[]; bekleyen: number; araT: number;
  duvar: THREE.Mesh | null; duvarA: number;
  /** Hayatta Kal: dalgalar bitmez, her temizlenen dalgadan sonra nefes arası ve yenisi */
  sonsuz?: boolean;
  /** Ana görevin kaçıncı enerji kaynağı (0..2); sırası gelmeden başlamaz */
  gorev?: number;
}
interface DevriyeDurum { tur: DusmanTurAdi; sayi: number; merkez: THREE.Vector3; canli: Set<Dusman>; yenileT: number; ilk: boolean }

export interface ArenaBaglam {
  sahne: THREE.Object3D; havuz: DusmanHavuzu; olaylar: Olaylar; fx: SpriteFx; kureler: Kureler;
  yerY(x: number, z: number): number;
  yurunur(x: number, z: number, r: number): boolean;
  oyuncu: THREE.Vector3;
  ses(ad: string, g?: number): void;
}

export class Karsilasmalar {
  list: ArenaDurum[];
  devriyeler: DevriyeDurum[];
  aktif: ArenaDurum | null = null;
  /** Hayatta Kal modunda olağan arenalar ve devriyeler kapalı */
  hayattaKal = false;
  private zamanlayici: { t: number; f: () => void }[] = [];
  private t = 0;
  private geo: THREE.CylinderGeometry | null = null;
  constructor(private c: ArenaBaglam) {
    const gorevArenalari = okuluKurtar.kaynaklar.map((k, i) => ({ ad: k.ad, yer: k.yer, yaricap: k.yaricap, tetik: k.yaricap - 3, dalgalar: k.dalgalar, odul: k.odul, gorev: i }));
    this.list = [...arenalar.map((a) => ({ ...a, gorev: undefined as number | undefined })), ...gorevArenalari].map((a) => {
      const [x, z] = yerBul(a.yer);
      const yaricap = a.yaricap ?? 20;
      return {
        ad: a.ad, merkez: new THREE.Vector3(x, c.yerY(x, z), z), yaricap, tetik: a.tetik ?? yaricap - 4, dalgalar: a.dalgalar, odul: a.odul,
        durum: 'bos', dalga: -1, canli: new Set(), kuyruk: [], bekleyen: 0, araT: 0, duvar: null, duvarA: 0, gorev: a.gorev,
      };
    });
    this.devriyeler = devriyeler.map((d) => {
      const [x, z] = yerBul(d.yer);
      return { tur: d.tur, sayi: d.sayi, merkez: new THREE.Vector3(x, c.yerY(x, z), z), canli: new Set(), yenileT: 0, ilk: true };
    });
  }

  private sonra(t: number, f: () => void) { this.zamanlayici.push({ t, f }); }

  /** Merkezin çevresinde yürünebilir bir nokta (bina içi, deniz değil). */
  private nokta(merkez: THREE.Vector3, enAz: number, enCok: number, oyuncudanUzak: number) {
    const p = this.c.oyuncu;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, r = enAz + Math.random() * (enCok - enAz);
      const x = merkez.x + Math.cos(a) * r, z = merkez.z + Math.sin(a) * r;
      if (Math.hypot(x - p.x, z - p.z) < oyuncudanUzak) continue;
      if (!this.c.yurunur(x, z, 1)) continue;
      return new THREE.Vector3(x, this.c.yerY(x, z), z);
    }
    return null;
  }

  private duvarKur(a: ArenaDurum) {
    const h = 7;
    const geo = new THREE.CylinderGeometry(a.yaricap, a.yaricap, h, 72, 1, true);
    const mat = new THREE.ShaderMaterial({
      vertexShader: DUVAR_V, fragmentShader: DUVAR_F,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uColor: { value: new THREE.Color(1, 0.3, 0.1) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a.merkez);
    m.position.y += h / 2 - 2;
    m.renderOrder = 4;
    m.frustumCulled = false;
    this.c.sahne.add(m);
    a.duvar = m;
  }

  private basla(a: ArenaDurum) {
    a.durum = 'suruyor';
    this.aktif = a;
    if (!a.duvar) this.duvarKur(a);
    if (a.gorev !== undefined) this.uzaktakileriKaldir();
    a.duvar!.visible = true;
    this.c.ses('arena', 0.7);
    this.c.olaylar.emit('arena:basladi', { ad: a.ad, gorev: a.gorev, dalgalar: a.dalgalar.length });
    // arenadaki devriyeler de saldırır
    this.sonrakiDalga(a);
  }

  private sonrakiDalga(a: ArenaDurum) {
    a.dalga++;
    let gecikme = 0;
    for (const [tur, n] of Object.entries(a.dalgalar[a.dalga])) {
      for (let i = 0; i < (n ?? 0); i++) { a.kuyruk.push({ tur: tur as DusmanTurAdi, t: gecikme }); gecikme += 0.28; }
    }
    this.c.olaylar.emit('arena:dalga', { ad: a.ad, dalga: a.dalga + 1, toplam: a.dalgalar.length });
    this.bildir(a);
  }

  /** Görev arenası başlarken uzaktaki devriyeler çekilir: düşman sınırı dalgalara kalsın. */
  private uzaktakileriKaldir() {
    const p = this.c.oyuncu;
    for (const d of this.devriyeler) {
      for (const e of d.canli) if (Math.hypot(e.konum.x - p.x, e.konum.z - p.z) > 60) { this.c.havuz.birak(e); d.canli.delete(e); }
      if (d.canli.size === 0) d.yenileT = Math.max(d.yenileT, 20);
    }
  }
  /** Komutanın çağırdığı düşman: arenaya bağlı değil */
  cagir(tur: DusmanTurAdi, merkez: THREE.Vector3, enAz: number, enCok: number) {
    const p = this.nokta(merkez, enAz, enCok, 5);
    if (!p) return;
    this.c.fx.oynat('spawn-warp', p, 5.5);
    this.c.ses('isinlanma', 0.35);
    this.sonra(ISIN_GECIKME, () => {
      const e = this.c.havuz.dogur(p, tur);
      if (!e) return;
      e.uyan();
      e.durumAyarla('kovala');
    });
  }
  /** Bütün düşmanları ve süren arenayı kaldırır (mekiğe giriş ve çıkış). */
  temizle() {
    this.sifirla();
    for (const d of this.devriyeler) { d.canli.clear(); d.ilk = false; d.yenileT = DEVRIYE_YENILE; }
    this.c.havuz.hepsiniKaldir();
  }
  /** Test: görev arenalarını verilen kaynağa göre açar ya da bitmiş sayar. */
  gorevAtla(no: number) { for (const a of this.list) if (a.gorev !== undefined) { a.durum = a.gorev < no ? 'bitti' : 'bos'; a.dalga = -1; } }

  private isinla(a: ArenaDurum, tur: DusmanTurAdi) {
    const p = this.nokta(a.merkez, a.yaricap * 0.3, a.yaricap - 2, Math.min(10, a.yaricap * 0.5));
    if (!p) return false;
    this.c.fx.oynat('spawn-warp', p, tur === 'titan' ? 9 : 5.5);
    this.c.ses('isinlanma', 0.35);
    a.bekleyen++;
    this.sonra(ISIN_GECIKME, () => {
      a.bekleyen--;
      if (a.durum !== 'suruyor') return;
      const e = this.c.havuz.dogur(p, tur);
      if (!e) return;
      e.uyan();
      e.durumAyarla('kovala');
      e.hedefYon = e.yon = Math.atan2(this.c.oyuncu.x - p.x, this.c.oyuncu.z - p.z);
      e.karsilasma = a;
      a.canli.add(e);
      this.bildir(a);
    });
    return true;
  }

  kalan(a: ArenaDurum) { return a.canli.size + a.kuyruk.length + a.bekleyen; }
  private bildir(a: ArenaDurum) { this.c.olaylar.emit('arena:durum', { ad: a.ad, dalga: a.dalga + 1, toplam: a.dalgalar.length, kalan: this.kalan(a) }); }

  private bitir(a: ArenaDurum) {
    a.durum = 'bitti';
    this.aktif = null;
    if (a.odul) this.c.kureler.sac(a.merkez, a.odul);
    this.c.ses('temiz', 0.8);
    this.c.olaylar.emit('arena:bitti', { ad: a.ad, gorev: a.gorev });
  }

  /** Düşman öldü (yönetici çağırır). */
  dusmanOldu(e: Dusman) {
    const a = e.karsilasma as ArenaDurum | null;
    if (a && a.canli.delete(e)) { e.karsilasma = null; this.bildir(a); }
    for (const d of this.devriyeler) if (d.canli.delete(e) && d.canli.size === 0) d.yenileT = DEVRIYE_YENILE;
  }

  /** Oyuncu bayıldı: sürmekte olan arena sıfırlanır (sonra yeniden girilebilir). */
  sifirla() {
    const a = this.aktif;
    this.zamanlayici.length = 0;
    if (a) {
      for (const e of a.canli) this.c.havuz.birak(e);
      a.canli.clear(); a.kuyruk.length = 0; a.bekleyen = 0; a.dalga = -1; a.durum = 'bos'; a.araT = 0;
      this.aktif = null;
      this.c.olaylar.emit('arena:sifirlandi', { ad: a.ad });
    }
  }

  /** Hayatta Kal: spor sahasında sonsuz arenayı başlatır (önceki varsa temizler). */
  hayattaKalBaslat() {
    this.hayattaKal = true;
    this.sifirla();
    for (const d of this.devriyeler) { for (const e of d.canli) this.c.havuz.birak(e); d.canli.clear(); }
    let a = this.list.find((x) => x.sonsuz);
    if (!a) {
      const [x, z] = yerBul(HAYATTA_KAL.yer);
      a = {
        ad: 'Hayatta Kal', merkez: new THREE.Vector3(x, this.c.yerY(x, z), z), yaricap: HAYATTA_KAL.yaricap, tetik: 0, dalgalar: [hayattaKalDalgasi(1)],
        durum: 'bos', dalga: -1, canli: new Set(), kuyruk: [], bekleyen: 0, araT: 0, duvar: null, duvarA: 0, sonsuz: true,
      };
      this.list.push(a);
    }
    a.dalgalar = [hayattaKalDalgasi(1)];
    this.basla(a);
    return a.merkez;
  }

  /** Oyuncu duvarın içinde kalsın (Denetim çağırır). */
  sinirla(x: number, z: number, r: number, cikti: { x: number; z: number }) {
    const a = this.aktif;
    cikti.x = x; cikti.z = z;
    if (!a) return;
    const dx = x - a.merkez.x, dz = z - a.merkez.z, d = Math.hypot(dx, dz), en = a.yaricap - r - 0.2;
    if (d > en) { cikti.x = a.merkez.x + (dx / d) * en; cikti.z = a.merkez.z + (dz / d) * en; }
  }

  guncelle(dt: number, calisiyor: boolean) {
    this.t += dt;
    for (let i = this.zamanlayici.length - 1; i >= 0; i--) {
      const z = this.zamanlayici[i];
      if ((z.t -= dt) <= 0) { this.zamanlayici.splice(i, 1); z.f(); }
    }
    const p = this.c.oyuncu;
    // mekiğin içinde, finalde ve okul kurtulduktan sonra kampüste yeni düşman çıkmaz
    if (kurtarma.icerde || finalde() || kurtarma.bolum === 'bitti') calisiyor = false;
    // devriyeler: oyuncu uzaktayken (görmeden) çıkar
    if (calisiyor && !this.hayattaKal && this.aktif?.gorev === undefined) for (const d of this.devriyeler) {
      if (d.canli.size > 0) continue;
      if (!d.ilk) { if ((d.yenileT -= dt) > 0) continue; }
      if (Math.hypot(p.x - d.merkez.x, p.z - d.merkez.z) < 45) continue;
      d.ilk = false;
      for (let i = 0; i < d.sayi; i++) {
        const n = this.nokta(d.merkez, 0, 6, 0);
        const e = n && this.c.havuz.dogur(n, d.tur);
        if (e) { e.ev.copy(d.merkez); d.canli.add(e); }
      }
      d.yenileT = DEVRIYE_YENILE;
    }
    // arena tetikleri
    if (calisiyor && !this.aktif && !this.hayattaKal) {
      for (const a of this.list) {
        if (a.durum !== 'bos' || a.sonsuz || (a.gorev !== undefined && !arenaAcik(a.gorev))) continue;
        if (Math.hypot(p.x - a.merkez.x, p.z - a.merkez.z) < a.tetik) { this.basla(a); break; }
      }
    }
    const a = this.aktif;
    if (a) {
      // dalganın düşmanları da duvarın içinde kalır: erişilemeyen son düşman arenayı kilitlemesin
      for (const e of a.canli) {
        const dx = e.konum.x - a.merkez.x, dz = e.konum.z - a.merkez.z, d = Math.hypot(dx, dz), en = a.yaricap - 1.2;
        if (d > en) { e.konum.x = a.merkez.x + (dx / d) * en; e.konum.z = a.merkez.z + (dz / d) * en; }
      }
      for (let i = a.kuyruk.length - 1; i >= 0; i--) {
        const q = a.kuyruk[i];
        if ((q.t -= dt) > 0) continue;
        a.kuyruk.splice(i, 1);
        if (!this.isinla(a, q.tur)) a.kuyruk.push({ tur: q.tur, t: 0.3 });
      }
      if (a.kuyruk.length === 0 && a.bekleyen === 0 && a.canli.size === 0) {
        if (a.sonsuz) {
          // dalga temizlendi: nefes arası ve küre yağmuru, sonra daha zor bir dalga
          if (a.araT === 0) {
            this.c.kureler.sac(a.merkez, { can: 30, enerji: 30 });
            this.c.ses('temiz', 0.6);
            this.c.olaylar.emit('hayattakal:dalga-bitti', { dalga: a.dalga + 1, nefes: HAYATTA_KAL.nefes });
          }
          if ((a.araT += dt) >= HAYATTA_KAL.nefes) {
            a.araT = 0;
            a.dalgalar.push(hayattaKalDalgasi(a.dalga + 2));
            this.sonrakiDalga(a);
          }
        } else if (a.dalga >= a.dalgalar.length - 1) this.bitir(a);
        else if ((a.araT += dt) >= DALGA_ARASI) { a.araT = 0; this.sonrakiDalga(a); }
      }
    }
    // duvarların görünürlüğü
    for (const x of this.list) {
      if (!x.duvar) continue;
      const hedef = x.durum === 'suruyor' ? 1 : 0;
      x.duvarA += (hedef - x.duvarA) * (1 - Math.exp(-4 * dt));
      const m = x.duvar.material as THREE.ShaderMaterial;
      m.uniforms.uAlpha.value = x.duvarA;
      m.uniforms.uTime.value = this.t;
      x.duvar.visible = x.duvarA > 0.01;
    }
  }
  dispose() {
    for (const a of this.list) if (a.duvar) { a.duvar.geometry.dispose(); (a.duvar.material as THREE.Material).dispose(); a.duvar.removeFromParent(); }
    this.geo?.dispose();
  }
}
