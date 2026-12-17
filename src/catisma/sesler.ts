// Çatışma sesleri: hepsi WebAudio ile kodla üretilir (indirilmiş ses dosyası yok).
// Oyunun ana ses düğümüne bağlanır; K tuşu bunları da susturur.
import { sesBaglami } from '../oyun/ses';

let sonCalma = new Map<string, number>();

export function catismaSesi(ad: string, guc = 1) {
  const b = sesBaglami();
  if (!b) return;
  const { ctx, ana, gurultu } = b;
  const t = ctx.currentTime;
  // aynı sesin aynı anda yığılmasını sınırla (pompalı saçması, seri atış)
  const once = sonCalma.get(ad) ?? -1;
  if (t - once < 0.03) return;
  sonCalma.set(ad, t);
  if (sonCalma.size > 64) sonCalma = new Map();
  const cikis = ctx.createGain();
  cikis.gain.value = guc * 0.8;
  cikis.connect(ana);
  const ton = (tur: OscillatorType, f0: number, f1: number, sure: number, g = 0.2, gecikme = 0) => {
    const o = ctx.createOscillator(), k = ctx.createGain(), t0 = t + gecikme;
    o.type = tur;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + sure);
    k.gain.setValueAtTime(g, t0);
    k.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    o.connect(k).connect(cikis);
    o.start(t0); o.stop(t0 + sure + 0.02);
  };
  const hisirti = (sure: number, f: number, q: number, g = 0.3, sonF: number | null = null, tur: BiquadFilterType = 'bandpass') => {
    const s = ctx.createBufferSource();
    s.buffer = gurultu;
    const fl = ctx.createBiquadFilter();
    fl.type = tur; fl.frequency.setValueAtTime(f, t);
    if (sonF) fl.frequency.exponentialRampToValueAtTime(sonF, t + sure);
    fl.Q.value = q;
    const k = ctx.createGain();
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(g, t + Math.min(0.03, sure * 0.2));
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    s.connect(fl).connect(k).connect(cikis);
    s.start(t, Math.random()); s.stop(t + sure + 0.05);
  };
  switch (ad) {
    case 'sec': ton('triangle', 520, 780, 0.14, 0.1); break;
    case 'blaster': ton('sawtooth', 1400, 180, 0.16, 0.09); hisirti(0.08, 3000, 1, 0.08); break;
    // enerji kılıcı savuruşu: alçak "vuuum" (yükselip inen filtreli hışırtı + düşen testere)
    case 'kilic': hisirti(0.3, 420, 1.8, 0.3, 1500); ton('sawtooth', 150, 82, 0.3, 0.05); ton('sine', 250, 120, 0.28, 0.1); break;
    // açılma: kısa çıtırtı, sonra yükselen gövde
    case 'kilic-ac': hisirti(0.12, 5000, 0.8, 0.25, 1200, 'highpass'); ton('sawtooth', 55, 112, 0.4, 0.07); ton('sine', 110, 210, 0.35, 0.12); break;
    // bıçak bir şeyi yakarak keser: cızırtı + vızıltı
    case 'kilic-vurus': hisirti(0.22, 3800, 0.7, 0.38, 900); ton('square', 72, 48, 0.22, 0.1); ton('sawtooth', 1400, 260, 0.1, 0.05); break;
    case 'vurus': hisirti(0.1, 2500, 1.5, 0.2); ton('square', 220, 90, 0.08, 0.05); break;
    // isabet onayı: kuru bir "tok" (alçak gövde) + parlak tık; oyuncunun her isabetinde
    case 'isabet': ton('sine', 160, 55, 0.09, 0.32); ton('square', 2400, 1500, 0.035, 0.07); hisirti(0.06, 5200, 2.5, 0.22); break;
    // öldürme: derin vuruş + yükselen iki parlak nota
    case 'oldurme': ton('sine', 120, 38, 0.28, 0.4); hisirti(0.18, 1600, 0.9, 0.25, 400, 'lowpass'); ton('triangle', 1320, 1320, 0.07, 0.09, 0.03); ton('triangle', 1980, 1980, 0.12, 0.09, 0.09); break;
    case 'patlama': hisirti(0.9, 900, 0.6, 0.5, 60, 'lowpass'); ton('sine', 90, 35, 0.7, 0.25); break;
    case 'toplama': ton('triangle', 660, 1320, 0.18, 0.1); ton('sine', 990, 1980, 0.25, 0.05); break;
    case 'red': ton('square', 180, 140, 0.15, 0.05); break;
    case 'blok': ton('triangle', 1250, 900, 0.12, 0.08); hisirti(0.06, 4200, 2, 0.12); break;
    case 'atilma': hisirti(0.3, 1400, 1.2, 0.22, 3200); break;
    case 'sarj': ton('sawtooth', 180, 720, 0.6, 0.05); ton('sine', 360, 1440, 0.6, 0.04); break;
    case 'hazir': ton('sine', 1320, 1760, 0.12, 0.07); break;
    case 'sarjli-atis': ton('sawtooth', 900, 60, 0.4, 0.16); hisirti(0.35, 1800, 0.8, 0.3, 200, 'lowpass'); ton('sine', 110, 40, 0.35, 0.25); break;
    case 'pompali': hisirti(0.45, 1400, 0.6, 0.55, 90, 'lowpass'); ton('square', 140, 45, 0.25, 0.18); ton('sine', 80, 30, 0.3, 0.3); break;
    case 'plazma': ton('sine', 1100, 420, 0.1, 0.08); ton('triangle', 2200, 900, 0.06, 0.03); break;
    case 'asiri-isinma': hisirti(0.8, 3000, 0.8, 0.25, 500); ton('square', 420, 120, 0.5, 0.06); break;
    case 'bitirici': ton('sawtooth', 220, 880, 0.3, 0.08); hisirti(0.4, 600, 1.4, 0.3, 3600); break;
    case 'isinlanma': hisirti(1.2, 200, 0.7, 0.3, 2400); break;
    case 'arena': ton('square', 620, 880, 0.45, 0.05); ton('square', 880, 620, 0.45, 0.05, 0.5); break;
    case 'temiz': ton('sine', 440, 880, 0.22, 0.12); ton('sine', 660, 1320, 0.3, 0.08, 0.15); break;
    case 'bayilma': ton('sawtooth', 220, 55, 1.2, 0.12); hisirti(1.0, 500, 0.6, 0.25, 60, 'lowpass'); break;
    case 'oyuncu-hasar': ton('sine', 140, 60, 0.18, 0.18); hisirti(0.12, 900, 1, 0.12); break;
  }
}

/** Enerji kılıcının savuruş ve blok uğultusu (yürürken çalmaz, bkz. yonetici.ts): iki hafif ayrık testere dişi (vuruntu yapar) + alçak geçiren süzgeç.
 *  Her kare `ayarla` çağrılır; çağrı kesilirse (oyun durdu, silah değişti) ses kendiliğinden söner.
 *  Savuruş hızı (`hiz`, m/sn) arttıkça ses yükselir, perdesi ve parlaklığı artar. */
export class KilicUgultusu {
  private o: OscillatorNode[] = [];
  private suzgec: BiquadFilterNode | null = null;
  private kazanc: GainNode | null = null;
  ayarla(acik: boolean, hiz: number) {
    const b = sesBaglami();
    if (!b) return;
    const { ctx, ana } = b;
    if (!this.kazanc) {
      this.kazanc = ctx.createGain(); this.kazanc.gain.value = 0;
      this.suzgec = ctx.createBiquadFilter(); this.suzgec.type = 'lowpass'; this.suzgec.Q.value = 3;
      this.suzgec.connect(this.kazanc).connect(ana);
      for (const [tur, f, g] of [['sawtooth', 91, 0.5], ['sawtooth', 92.6, 0.5], ['sine', 183, 0.6]] as [OscillatorType, number, number][]) {
        const o = ctx.createOscillator(), k = ctx.createGain();
        o.type = tur; o.frequency.value = f; k.gain.value = g;
        o.connect(k).connect(this.suzgec);
        o.start();
        this.o.push(o);
      }
    }
    const t = ctx.currentTime, s = Math.min(1, hiz / 9);
    const g = this.kazanc.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(acik ? 0.05 + 0.2 * s : 0, t, acik ? 0.03 : 0.06);
    g.setTargetAtTime(0, t + 0.25, 0.08); // ayarla bir daha çağrılmazsa sön
    this.suzgec!.frequency.setTargetAtTime(260 + 1300 * s, t, 0.03);
    const p = 1 + 0.14 * s;
    this.o[0].frequency.setTargetAtTime(91 * p, t, 0.04);
    this.o[1].frequency.setTargetAtTime(92.6 * p, t, 0.04);
    this.o[2].frequency.setTargetAtTime(183 * p, t, 0.04);
  }
  dispose() {
    for (const o of this.o) { try { o.stop(); } catch { /* zaten durdu */ } o.disconnect(); }
    this.o = [];
    this.kazanc?.disconnect(); this.suzgec?.disconnect();
    this.kazanc = null; this.suzgec = null;
  }
}
