// Seri ve stil sayacı (Doom/DMC tarzı) ve vuruş hissi (hitstop + kamera sarsıntısı).
// İkisi de savaş olaylarını dinler; silah ve düşman kodu bunlardan habersizdir.
import { CATISMA } from './ayarlar';
import { DUSMAN_TIPLERI, type DusmanTurAdi } from './dusmanTipleri';
import type { HasarBilgi, Hedef, Olaylar } from './temel';
import type { Dusman } from './dusmanlar';

const SERI_ADLARI: Record<number, string> = { 2: 'ÇİFTE', 3: 'ÜÇLÜ', 4: 'DÖRTLÜ', 6: 'KATLİAM', 10: 'DURDURULAMAZ', 15: 'EFSANE' };
export const DERECELER = [
  { id: 'D', at: 0, ad: 'Dağınık' },
  { id: 'C', at: 20, ad: 'Cüretkâr' },
  { id: 'B', at: 40, ad: 'Belalı' },
  { id: 'A', at: 62, ad: 'Acımasız' },
  { id: 'S', at: 85, ad: 'Süpernova' },
];
const dusmanOf = (h: Hedef) => (h as Hedef & { dusman?: Dusman }).dusman;

/** Seri: 3 sn içinde art arda yenmeler, çarpan ×5'e kadar. Stil (0..100) zamanla ve hasar alınca söner → D C B A S. */
export class StilSayaci {
  puan = 0; seri = 0; enIyiSeri = 0; yenilen = 0; stil = 0;
  derece = DERECELER[0];
  private seriT = 0;
  private delme = { n: 0, t: 0 };
  private kapat: (() => void)[];
  constructor(private olaylar: Olaylar) {
    this.kapat = [
      olaylar.on('catisma:olum', (e: HasarBilgi) => this.olum(e)),
      olaylar.on('catisma:hasar', (e: HasarBilgi) => this.hasar(e)),
      olaylar.on('oyuncu:bitirici', () => this.bonus('BİTİRİCİ', 150, 14)),
      olaylar.on('oyuncu:savusturma', () => this.bonus('SAVUŞTURMA', 100, 10)),
      olaylar.on('dusman:kalkan', (e: { kirildi?: boolean }) => { if (e.kirildi) this.bonus('KALKAN KIRILDI', 80, 8); }),
    ];
  }
  get carpan() { return Math.min(CATISMA.stil.enCokCarpan, 1 + 0.5 * Math.max(0, this.seri - 1)); }
  get seriKalan() { return this.seri > 0 ? Math.max(0, this.seriT / CATISMA.stil.seriPenceresi) : 0; }
  private ekle(p: number, stil: number) {
    const r = Math.round(p);
    this.puan += r;
    this.stil = Math.min(100, this.stil + stil);
    this.dereceGuncelle();
    return r;
  }
  private bonus(ad: string, p: number, stil: number) {
    this.olaylar.emit('stil:bonus', { ad, puan: this.ekle(p * this.carpan, stil) });
  }
  private olum({ hedef, kaynak, tur }: HasarBilgi) {
    if (kaynak?.takim !== 'oyuncu' || hedef.takim === 'oyuncu') return;
    const d = dusmanOf(hedef);
    this.seri = this.seriT > 0 ? this.seri + 1 : 1;
    this.seriT = CATISMA.stil.seriPenceresi;
    this.yenilen++;
    this.enIyiSeri = Math.max(this.enIyiSeri, this.seri);
    const bonuslar: string[] = [];
    let ek = 0;
    if (tur === 'yakin') { bonuslar.push('KILIÇ'); ek += 50; }
    if (kaynak.zincir) { bonuslar.push('ZİNCİR'); ek += 60; }
    if (d?.sendelerkenOldu || d?.sendeliyor) { bonuslar.push('SENDELEYEN'); ek += 40; }
    const taban = d ? DUSMAN_TIPLERI[d.tur as DusmanTurAdi].puan : 100;
    const puan = this.ekle((taban + ek) * this.carpan, 9 + 3 * Math.min(this.seri, 5) + bonuslar.length * 3);
    let ad = '';
    for (const [k, v] of Object.entries(SERI_ADLARI)) if (this.seri >= +k) ad = v;
    this.olaylar.emit('stil:yenme', { puan, seri: this.seri, carpan: this.carpan, bonuslar, ad, tur: d?.tip.ad ?? '' });
  }
  private hasar({ hedef, kaynak, darbe, tur }: HasarBilgi) {
    if (hedef.takim === 'oyuncu') {
      this.stil = Math.max(0, this.stil - CATISMA.stil.hasarCezasi);
      this.dereceGuncelle();
      return;
    }
    // şarjlı atış birden çok düşmanı delince "ÇOKLU DELME"
    if (kaynak?.takim !== 'oyuncu' || tur !== 'enerji' || darbe < 1) return;
    const simdi = performance.now();
    if (simdi - this.delme.t < 120) { if (++this.delme.n === 2) this.bonus('ÇOKLU DELME', 120, 10); }
    else this.delme.n = 1;
    this.delme.t = simdi;
  }
  private dereceGuncelle() {
    let r = DERECELER[0];
    for (const x of DERECELER) if (this.stil >= x.at) r = x;
    // aşağı inmek için eşiğin 5 puan altına düşmek gerekir (sınırda titremesin)
    if (DERECELER.indexOf(r) < DERECELER.indexOf(this.derece) && this.stil > this.derece.at - 5) r = this.derece;
    if (r !== this.derece) {
      const yukari = DERECELER.indexOf(r) > DERECELER.indexOf(this.derece);
      this.derece = r;
      this.olaylar.emit('stil:derece', { derece: r, yukari });
    }
  }
  guncelle(dt: number) {
    if (this.seriT > 0) {
      this.seriT -= dt;
      if (this.seriT <= 0) { this.seriT = 0; this.seri = 0; }
    }
    if (this.stil > 0) { this.stil = Math.max(0, this.stil - (CATISMA.stil.sonum + this.stil * 0.04) * dt); this.dereceGuncelle(); }
  }
  sifirla() { this.seri = 0; this.seriT = 0; this.stil = 0; this.derece = DERECELER[0]; }
  dispose() { for (const f of this.kapat) f(); }
}

/** Vuruş hissi: hitstop (çatışma simülasyonu kısa süre yavaşlar) ve kamera travması (trauma² modeli). */
export class VurusHissi {
  travma = 0;
  private donmaT = 0;
  private kapat: (() => void)[];
  constructor(olaylar: Olaylar) {
    const c = CATISMA.his;
    this.kapat = [
      olaylar.on('catisma:tarama', ({ oyuncu, isabet, darbe }: { oyuncu: boolean; isabet: number; darbe: number }) => {
        if (!isabet || !oyuncu) return;
        this.donma(c.yakinDonma[0] + c.yakinDonma[1] * darbe + Math.min(isabet - 1, 3) * 0.012);
        this.sars(c.yakinSarsinti[0] + c.yakinSarsinti[1] * darbe);
      }),
      olaylar.on('catisma:hasar', ({ hedef, miktar, tur, kaynak }: HasarBilgi) => {
        if (hedef.takim === 'oyuncu') {
          this.sars(Math.min(c.oyuncuHasarSarsinti[0] + miktar * c.oyuncuHasarSarsinti[1], 0.9));
          if (miktar >= c.agirDarbe) this.donma(0.05);
        }
      }),
      olaylar.on('catisma:olum', ({ hedef, kaynak }: HasarBilgi) => {
        if (hedef.takim !== 'oyuncu') this.sars(Math.min(0.12 + hedef.yaricap * 0.22, 0.6));
        if (hedef.takim !== 'oyuncu' && kaynak?.takim === 'oyuncu') this.donma(c.oldurmeDonma);
      }),
      olaylar.on('oyuncu:savusturma', () => { this.donma(c.savusturmaDonma); this.sars(0.32); }),
    ];
  }
  get zamanOlcek() { return this.donmaT > 0 ? CATISMA.his.donmaOlcek : 1; }
  donma(s: number) { this.donmaT = Math.max(this.donmaT, Math.min(s, CATISMA.his.donmaMaks)); }
  sars(x: number) { this.travma = Math.min(1, this.travma + x); }
  guncelle(gercekDt: number) {
    if (this.donmaT > 0) this.donmaT -= gercekDt;
    this.travma = Math.max(0, this.travma - CATISMA.sarsinti.sonum * gercekDt);
  }
  dispose() { for (const f of this.kapat) f(); }
}
