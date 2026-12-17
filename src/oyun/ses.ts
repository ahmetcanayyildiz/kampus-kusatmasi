// Sesler: hepsi WebAudio ile kodla üretilir (indirilmiş ses dosyası yok)
let ctx: AudioContext | null = null;
let ana: GainNode;
let gurultu: AudioBuffer;
let ruzgarGain: GainNode;
let acik = true;
let gece = false;
let kusZaman: ReturnType<typeof setTimeout>;

export function sesBaslat() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new AudioContext();
  } catch { return; }
  ana = ctx.createGain(); ana.gain.value = 0.55; ana.connect(ctx.destination);
  gurultu = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = gurultu.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // rüzgâr: süzülmüş gürültü, yavaşça dalgalanır
  const k = ctx.createBufferSource(); k.buffer = gurultu; k.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.4;
  ruzgarGain = ctx.createGain(); ruzgarGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.025;
  lfo.connect(lfoG).connect(ruzgarGain.gain);
  k.connect(f).connect(ruzgarGain).connect(ana);
  k.start(); lfo.start();
  kusPlanla();
}
/** Oyun duraklayınca bütün sesler ve müzik oldukları yerde durur, sonra oradan sürer. */
export const sesDuraklat = (d: boolean) => { void (d ? ctx?.suspend() : ctx?.resume()); };
export const sesAcik = () => acik;
/** Müzik için ana düğüm: ses kapalıyken de çalar (duyulmaz), K ile açılınca yerinden sürer. */
export const sesDugumu = () => (ctx ? { ctx, ana } : null);
/** Çatışma sesleri (src/catisma/sesler.ts) aynı ana ses düğümüne bağlanır. */
export const sesBaglami = () => (ctx && acik && ctx.state === 'running' ? { ctx, ana, gurultu } : null);
export function sesAcKapat() {
  acik = !acik;
  if (ctx) ana.gain.setTargetAtTime(acik ? 0.55 : 0, ctx.currentTime, 0.05);
  return acik;
}
export const sesGece = (g: boolean) => { gece = g; };

function nota(frekans: number, bas: number, sure: number, guc: number, tur: OscillatorType = 'sine', bitis?: number) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + bas;
  o.type = tur; o.frequency.setValueAtTime(frekans, t);
  if (bitis) o.frequency.exponentialRampToValueAtTime(bitis, t + sure);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(ana); o.start(t); o.stop(t + sure + 0.05);
}
function kusPlanla() {
  clearTimeout(kusZaman);
  kusZaman = setTimeout(() => {
    if (ctx && acik && ctx.state === 'running') {
      if (gece) { for (let i = 0; i < 14; i++) nota(4300 + Math.random() * 60, i * 0.055, 0.03, 0.012, 'sine'); }
      else { const n = 2 + Math.floor(Math.random() * 4), f = 2300 + Math.random() * 1500; for (let i = 0; i < n; i++) nota(f, i * 0.13, 0.09, 0.022, 'sine', f * (1.15 + Math.random() * 0.3)); }
    }
    kusPlanla();
  }, 2500 + Math.random() * (gece ? 2500 : 6000));
}
export function adimSesi(kosu: boolean) {
  if (!ctx) return;
  const k = ctx.createBufferSource(); k.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 500; f.Q.value = 1.2;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(kosu ? 0.16 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  k.connect(f).connect(g).connect(ana); k.start(t, Math.random() * 1.5, 0.1);
}
export const toplamaSesi = () => { nota(988, 0, 0.12, 0.09, 'triangle'); nota(1480, 0.09, 0.22, 0.09, 'triangle'); };
export const basariSesi = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.11, 0.38, 0.1, 'triangle')); nota(1047, 0.62, 0.9, 0.07, 'sine'); };
export const basarisizSesi = () => { nota(392, 0, 0.3, 0.1, 'triangle'); nota(294, 0.25, 0.6, 0.1, 'triangle'); };
export const baslaSesi = () => { nota(440, 0, 0.14, 0.08, 'square'); nota(660, 0.14, 0.3, 0.08, 'square'); };
/** Nizamiyedeki el okuyucusu: kart geçerliyse kısa bip, değilse iki kalın ses */
export const okuyucuSesi = (gecerli: boolean) => {
  if (gecerli) { nota(1960, 0, 0.11, 0.08, 'square'); nota(1480, 0.16, 0.2, 0.07, 'triangle'); }
  else { nota(260, 0, 0.14, 0.07, 'square'); nota(220, 0.18, 0.2, 0.07, 'square'); }
};
/** Telefon mesajı: iki kısa titreşim, ardından çift zil */
export const mesajSesi = () => { nota(72, 0, 0.16, 0.2, 'square', 66); nota(72, 0.24, 0.16, 0.2, 'square', 66); nota(1175, 0.46, 0.16, 0.07, 'triangle'); nota(1568, 0.58, 0.34, 0.07, 'triangle'); };
/** Enerji kalkanının çökmesi: inen uğultu */
export const kalkanCokmeSesi = () => { nota(620, 0, 1.6, 0.12, 'sawtooth', 46); nota(1240, 0, 0.9, 0.05, 'square', 120); itkiSesi(1.8, 0.1, 0.45, 2200); };
export const hopSesi = () => { nota(520, 0, 0.14, 0.05, 'sine', 820); };

/** Yaklaşan motor ve itkinin yere yayılması için süzülmüş rüzgâr. */
function itkiSesi(sure: number, tepe: number, guc: number, frekans: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const k = ctx.createBufferSource();
  k.buffer = gurultu;
  k.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(125, t);
  f.frequency.exponentialRampToValueAtTime(frekans, t + tepe);
  f.frequency.exponentialRampToValueAtTime(88, t + sure);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(guc, t + tepe);
  g.gain.exponentialRampToValueAtTime(0.001, t + sure);
  k.connect(f).connect(g).connect(ana);
  k.start(t);
  k.stop(t + sure);
}

/** Mekiğin alçak geçişi: yükselip geçince alçalan gürleme */
export function gemiGecisSesi() {
  itkiSesi(5.4, 3, 0.75, 1500);
  nota(150, 0.4, 2.7, 0.1, 'sawtooth', 210);
  nota(205, 3, 2, 0.12, 'sawtooth', 62);
  nota(52, 0.2, 4.8, 0.2, 'sine', 40);
}
/** Plazma atışı. guc: 0..1 (uzaklık) */
export function gemiAtisSesi(guc: number) {
  nota(1500, 0, 0.26, 0.1 * guc + 0.025, 'sawtooth', 190);
  nota(620, 0, 0.2, 0.09 * guc + 0.02, 'square', 90);
}
/** Patlama: kuru çatırtı, alçak gövde, uzun gürleme */
export function patlamaSesi(guc: number) {
  if (!ctx) return;
  const t = ctx.currentTime, g0 = Math.min(1, 0.2 + guc);
  for (const [sure, f0, f1, g] of [[0.16, 5200, 900, 0.5], [1.9, 1300, 55, 0.85]]) {
    const k = ctx.createBufferSource(); k.buffer = gurultu;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + sure);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(g * g0 * 0.8, t); g2.gain.exponentialRampToValueAtTime(0.0006, t + sure);
    k.connect(f).connect(g2).connect(ana); k.start(t, Math.random() * 0.1); k.stop(t + sure);
  }
  nota(92, 0, 0.9, 0.34 * g0, 'sine', 30);
}
/** Ana ışın: dolma ıslığı ve vızıltı */
export function isinSesi(sure: number) {
  nota(98, 0, sure, 0.13, 'sawtooth', 74); nota(99.4, 0, sure, 0.13, 'sawtooth', 75); nota(784, 0, sure, 0.035, 'square', 560);
  itkiSesi(sure, 0.15, 0.3, 2600);
}

export function acilDurumSesi() {
  itkiSesi(4.5, 2.68, 0.64, 1190);
  nota(91, 0, 4.3, 0.16, 'triangle', 42);
  nota(137, 0.12, 3.2, 0.08, 'sine', 67);
  nota(63, 2.55, 1.8, 0.19, 'sine', 39);
}

export function frenSesi() {
  itkiSesi(5.12, 3.47, 0.76, 745);
  nota(54, 0, 4.9, 0.14, 'triangle', 81);
  nota(105, 0.3, 4.4, 0.055, 'sine', 156);
  nota(310, 1.78, 0.25, 0.045, 'triangle', 135);
}

export function temasSesi() {
  itkiSesi(1.4, 0.045, 0.8, 1820);
  nota(107, 0, 1.8, 0.31, 'sine', 28);
  nota(195, 0.035, 0.32, 0.083, 'triangle', 54);
  nota(68, 0.15, 1.4, 0.135, 'triangle', 33);
}
