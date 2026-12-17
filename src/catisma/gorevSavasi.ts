// "Okulu Kurtar" görevinin çatışma tarafı: enerji kaynaklarının canı ve kalkanı, komutan, final.
// Görevin hangi bölümde olduğunu src/oyun/kurtarma.ts bilir; ikisi catismaOlaylari üzerinden konuşur.
import * as THREE from 'three';
import { okuluKurtar } from '../icerik/okuluKurtar';
import { carpisma } from '../oyun/carpisma';
import { kaynaklar, KOMUTA, kurtarma } from '../oyun/kurtarma';
import { gorevMuzigi } from '../oyun/gorevMuzigi';
import { kalkanCokmeSesi } from '../oyun/ses';
import { yuk } from '../arazi';
import { catismaHud } from './baglanti';
import { Istatistik, type Hedef } from './temel';
import { RENK } from './efektler';
import { Komutan } from './komutan';
import type { CatismaYoneticisi } from './yonetici';
import type { Dusman } from './dusmanlar';

/** Direğin vurulan bölümünün yerden yüksekliği */
const GOVDE = 2.3;
const _v = new THREE.Vector3();

export class GorevSavasi {
  komutan: Komutan;
  private hedefler: Hedef[];
  private acik = kaynaklar.map(() => false);
  private direkler = false;
  private patlamaT = 0;
  private kalanlar: Dusman[] = [];
  private cokT = -1;
  private hud = { ad: okuluKurtar.komutan.ad, can: 1, kalkan: 0, asama: 1 };
  private kapat: (() => void)[];

  constructor(private y: CatismaYoneticisi) {
    this.komutan = new Komutan(y);
    this.hedefler = kaynaklar.map((k, i) => ({
      takim: 'dusman' as const,
      konum: new THREE.Vector3(k.x, k.y + GOVDE, k.z),
      yaricap: 1.55,
      ist: new Istatistik(y.olaylar, k.k.can, 0, 'dusman'),
      hasarDegistir: (m: number, b: { nokta: THREE.Vector3 | null }) => {
        if (this.acik[i]) return m;
        if (b.nokta) y.olaylar.emit('dusman:kalkan', { nokta: b.nokta.clone() });
        return 0;
      },
      vuruldu: () => { k.can = this.hedefler[i].ist.can / k.k.can; },
      oldu: () => this.kirildi(i),
    }));
    const on = (ad: string, f: (e: never) => void) => y.olaylar.on(ad, f as (v: unknown) => void);
    this.kapat = [
      on('arena:bitti', (e: { gorev?: number }) => { if (e.gorev !== undefined) { this.acik[e.gorev] = true; kalkanCokmeSesi(); } }),
      on('kurtarma:komutan', () => this.komutanGeldi()),
      on('kurtarma:disari', () => this.disari()),
      on('kurtarma:patlama', () => { y.his.sars(1); this.cokT = 0.5; }),
      on('kurtarma:atla', (e: { kaynak: number }) => this.atla(e.kaynak)),
      on('kurtarma:test', (e: { nereye: string }) => {
        this.komutan.ikinciAsama();
        if (e.nereye === 'final' && this.komutan.e) { this.komutan.e.ist.can = 1; setTimeout(() => { const k = this.komutan.e; if (k) y.hasar.uygula(k.hedef, 9999, { kaynak: y.oyuncuKaynak }); }, 2600); }
      }),
    ];
  }

  private kirildi(i: number) {
    const k = kaynaklar[i], p = this.hedefler[i].konum, y = this.y;
    y.hedefler.delete(this.hedefler[i]);
    k.can = 0; k.kirilmaT = 0;
    y.fx.oynat('death-energy', _v.set(k.x, k.y + 0.5, k.z), 11);
    y.efekt.patlama(p, 2.4);
    y.efekt.patlama(_v.set(k.x, k.y + 5.5, k.z), 1.8);
    y.parcacik.yay({ konum: p, sayi: 60, renk: RENK.plazma, hiz: 12, yukari: 0.7, omur: 1.1, boyut: 0.18, yercekimi: 10, surtunme: 1.2 });
    y.parlama.uret(p, RENK.plazma, 2.6, 0.35);
    y.his.sars(0.8);
    y.ses('patlama', 1);
    y.kureler.sac(_v.set(k.x, k.y, k.z), { can: 25, enerji: 25 });
    y.olaylar.emit('kaynak:kirildi', { i });
    if (kurtarma.kaynak >= kaynaklar.length) kalkanCokmeSesi();
  }

  private komutanGeldi() {
    const y = this.y;
    y.arenalar.temizle();
    y.kureler.temizle(); y.mermiler.temizle();
    y.ist.sifirla(); y.ist.koruma = 1.5;
    this.komutan.bayilma = 0;
    this.komutan.dogur(1);
    gorevMuzigi('komutan');
  }
  /** Finalin dış çekimi: mekikten arta kalan birkaç koşucu; patlamadan hemen sonra yığılırlar. */
  private disari() {
    const y = this.y;
    this.komutan.kaldir();
    y.arenalar.temizle();
    y.kureler.temizle(); y.mermiler.temizle();
    this.kalanlar = [];
    for (const [x, z] of [[-89, 26], [-83, 29], [-94, 22], [-78, 25], [-97, 30]]) {
      if (!y.yurunur(x, z, 1)) continue;
      const e = y.havuz.dogur(_v.set(x, yuk(x, z), z), 'kosucu');
      if (!e) continue;
      e.beyin = () => { e.hiz.set(0, 0, 0); };
      e.yon = e.hedefYon = 2.9;
      this.kalanlar.push(e);
    }
  }
  private atla(no: number) {
    const y = this.y;
    this.komutan.kaldir();
    y.arenalar.temizle();
    y.arenalar.gorevAtla(no);
    this.hedefler.forEach((h, i) => { h.ist.sifirla(); this.acik[i] = i < no; y.hedefler.delete(h); Object.assign(kaynaklar[i], { can: i < no ? 0 : 1, kalkan: i < no ? 0 : 1, kirilmaT: i < no ? 9 : 0 }); });
  }

  /** Bayılınca: komutan savaşı, kalınan aşamanın başından. */
  kalk() {
    if (kurtarma.bolum !== 'komutan') return;
    this.y.arenalar.temizle();
    this.y.mermiler.temizle();
    this.komutan.bayilma++;
    this.komutan.dogur(this.komutan.asama);
    this.y.olaylar.emit('komutan:yeniden', {});
  }

  guncelle(dt: number) {
    const K = kurtarma, y = this.y;
    if (K.bolum === 'yok' || K.bolum === 'bitti') { catismaHud.patron = null; return; }
    if (!this.direkler) {
      this.direkler = true;
      for (const k of kaynaklar) carpisma.ekleDaire(k.x, k.z, 1.3);
      y.havuz.hazirla('komutan');
    }
    if (K.bolum === 'kaynak') {
      const i = K.kaynak, k = kaynaklar[i];
      if (!k.kirik && !y.hedefler.has(this.hedefler[i])) y.hedefler.add(this.hedefler[i]);
      k.kalkan = THREE.MathUtils.damp(k.kalkan, this.acik[i] ? 0 : 1, 4, dt);
    }
    if (K.bolum === 'komutan') {
      const b = this.komutan;
      b.guncelle(dt);
      const e = b.e;
      catismaHud.patron = e ? this.hud : null;
      if (e) {
        this.hud.can = e.ist.can / e.ist.maksCan; this.hud.kalkan = b.kalkanOrani; this.hud.asama = b.asama;
        if (e.ist.oldu) {
          for (const d of y.havuz.havuz) if (d !== e && d.aktif && !d.ist.oldu) y.hasar.uygula(d.hedef, 9999, { kaynak: null });
          this.patlamaT = 0;
          y.olaylar.emit('komutan:yenildi', {});
        }
      }
    } else catismaHud.patron = null;
    if (K.finalT >= 0) {
      // komutan yıkılırken gövdesinde art arda patlamalar
      const e = this.komutan.e;
      if (K.icerde && e && (this.patlamaT -= dt) <= 0) {
        this.patlamaT = 0.24;
        _v.copy(e.konum); _v.x += (Math.random() - 0.5) * 2.4; _v.y = KOMUTA.y + 0.6 + Math.random() * 2.6; _v.z += (Math.random() - 0.5) * 2.4;
        y.efekt.patlama(_v, 1.1); y.parlama.uret(_v, RENK.ates, 1.1, 0.16); y.his.sars(0.22); y.ses('patlama', 0.7);
      }
      if (this.cokT >= 0 && (this.cokT -= dt) < 0) for (const e of this.kalanlar) if (e.aktif && !e.ist.oldu) y.hasar.uygula(e.hedef, 9999, { kaynak: null });
    }
  }
  dispose() { for (const f of this.kapat) f(); this.komutan.dispose(); catismaHud.patron = null; }
}
