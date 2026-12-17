// Oyunun müzikleri (mekiğin gelişi, komutan savaşı, zafer): bu oyun için yazılmış özgün parçalar, WebAudio ile kodla bestelenip çizilir (dışarıdan alınmış ses yok).
// Geliş parçası re minör, 120 vuruş: ölçü 2 saniye, ilk ölçü 1,5. saniyede başlar; kamera kesmeleri ölçü başlarındadır.
// Oyun hazır dosyayı (public/ses/<ad>-muzigi.mp3) çalar; bu kod onu üretir ve dosya yüklenemezse yedektir.
// Parçayı değiştirince: `npm run dev` açıkken tarayıcı konsolunda
//   (await import('/src/oyun/muzikUret.ts')).muzikIndir('inis')   // ya da 'komutan', 'zafer'
// inen WAV dosyasını modelleme/muzik.py ile MP3'e çevirin.
import { SALDIRI_SURESI, TEMAS_ANI } from './inisUcusu';

export const MUZIK_SURE = 29;
const ILK = 1.5, OLCU = 2;
const TEMAS = SALDIRI_SURESI + TEMAS_ANI;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Müziğin hazır MP3'ü: public/ses/<ad>-muzigi.mp3 */
export type Parca = 'inis' | 'hikaye' | 'savas' | 'komutan' | 'zafer';

/** Ortak çalgılar: yaylar, pirinç, davul, koro, pes ses ve efektler. */
function studyo(C: OfflineAudioContext, oran: number) {
  const ana = C.createGain(), kisici = C.createDynamicsCompressor();
  kisici.threshold.value = -16; kisici.ratio.value = 4; kisici.attack.value = 0.004; kisici.release.value = 0.2;
  ana.gain.value = 0.5;
  ana.connect(kisici).connect(C.destination);
  // salon yankısı: sönen gürültüden dürtü yanıtı
  const durtu = C.createBuffer(2, oran * 3, oran), gurultu = C.createBuffer(1, oran * 2, oran);
  let h = 12345;
  const rast = () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x3fffffff - 1; };
  for (let k = 0; k < 2; k++) { const d = durtu.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = rast() * (1 - i / d.length) ** 3.2; }
  { const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rast(); }
  const yanki = C.createConvolver(), yankiG = C.createGain();
  yanki.buffer = durtu; yankiG.gain.value = 0.5;
  yanki.connect(yankiG).connect(ana);

  const kanal = (pan: number, gonder: number) => {
    const g = C.createGain(), p = C.createStereoPanner();
    p.pan.value = pan; g.connect(p); p.connect(ana);
    if (gonder > 0) { const s = C.createGain(); s.gain.value = gonder; p.connect(s).connect(yanki); }
    return g;
  };
  const osc = (tur: OscillatorType, f: number, t: number, son: number, hedef: AudioNode, akort = 0) => {
    const o = C.createOscillator();
    o.type = tur; o.frequency.value = f; o.detune.value = akort;
    o.connect(hedef); o.start(t); o.stop(son);
    return o;
  };
  const hisirti = (t: number, sure: number, hedef: AudioNode) => {
    const s = C.createBufferSource(); s.buffer = gurultu; s.loop = true; s.connect(hedef); s.start(t, (t * 0.37) % 1.5); s.stop(t + sure);
  };
  const suzgec = (tur: BiquadFilterType, f: number, q: number, hedef: AudioNode) => {
    const b = C.createBiquadFilter(); b.type = tur; b.frequency.value = f; b.Q.value = q; b.connect(hedef); return b;
  };

  const yayK = [kanal(-0.45, 0.25), kanal(0.4, 0.25)], altK = kanal(0, 0.05), prK = kanal(0, 0.4), koK = kanal(0, 0.6), vuK = kanal(0, 0.22), efK = kanal(0, 0.35);
  const bukme = C.createWaveShaper();
  { const e = new Float32Array(513); for (let i = 0; i < 513; i++) e[i] = Math.tanh(((i - 256) / 256) * 2.6); bukme.curve = e; }
  bukme.connect(prK);

  /** Kısa yay notası (ostinato) */
  const yay = (t: number, n: number, g: number, sure = 0.12, yan = 0) => {
    const k = C.createGain(), f = suzgec('lowpass', 900 + g * 5200, 0.8, k);
    k.connect(yayK[yan]);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.008); k.gain.exponentialRampToValueAtTime(0.0008, t + sure + 0.1);
    osc('sawtooth', hz(n), t, t + sure + 0.12, f, -7); osc('sawtooth', hz(n), t, t + sure + 0.12, f, 8);
  };
  /** Uzun yay sesi: yavaş girer, titrer */
  const uzunYay = (t: number, sure: number, n: number, g: number, yan = 0) => {
    const k = C.createGain(), f = suzgec('lowpass', 2600, 0.5, k);
    k.connect(yayK[yan]);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + sure * 0.4); k.gain.linearRampToValueAtTime(0, t + sure);
    const v = C.createOscillator(), vg = C.createGain();
    v.frequency.value = 5.6; vg.gain.value = 9; v.connect(vg); v.start(t); v.stop(t + sure);
    for (const d of [-9, 6]) vg.connect(osc('sawtooth', hz(n), t, t + sure, f, d).detune);
  };
  /** Pirinç: süzgeci açılıp kapanan, bükülmüş testere dişleri */
  const pirinc = (t: number, sure: number, notalar: number[], g: number, parlak = 1500) => {
    const k = C.createGain(), f = suzgec('lowpass', 160, 1.4, k);
    k.connect(bukme);
    f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(parlak, t + Math.min(0.16, sure * 0.3)); f.frequency.exponentialRampToValueAtTime(220, t + sure);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.035); k.gain.setValueAtTime(g, t + sure * 0.45); k.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    for (const n of notalar) for (const d of [-11, 0, 10]) osc('sawtooth', hz(n), t, t + sure, f, d);
  };
  const davul = (t: number, g: number, f0 = 105) => {
    const k = C.createGain(); k.connect(vuK);
    k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
    const o = osc('sine', f0, t, t + 0.8, k); o.frequency.setValueAtTime(f0 * 1.7, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.42, t + 0.22);
    const c = C.createGain(); c.gain.setValueAtTime(g * 0.55, t); c.gain.exponentialRampToValueAtTime(0.0008, t + 0.09); c.connect(vuK);
    hisirti(t, 0.1, suzgec('bandpass', 900, 0.7, c));
  };
  const tik = (t: number, g: number) => {
    const k = C.createGain(); k.connect(yayK[1]); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
    hisirti(t, 0.06, suzgec('highpass', 6500, 0.7, k));
  };
  const koro = (t: number, sure: number, notalar: number[], g: number) => {
    const k = C.createGain(); k.connect(koK);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + sure * 0.3); k.gain.setValueAtTime(g, t + sure * 0.75); k.gain.linearRampToValueAtTime(0, t + sure + 0.35);
    const a = suzgec('bandpass', 720, 2.2, k), b = suzgec('bandpass', 1150, 3, k);
    for (const n of notalar) for (const d of [-13, 4, 12]) { const o = osc('sawtooth', hz(n), t, t + sure + 0.4, a, d); o.connect(b); }
  };
  const pes = (t: number, sure: number, n: number, g: number) => {
    const k = C.createGain(), f = suzgec('lowpass', 240, 1, k); k.connect(altK);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.06); k.gain.setValueAtTime(g, t + sure * 0.8); k.gain.linearRampToValueAtTime(0, t + sure);
    osc('sawtooth', hz(n), t, t + sure, f, -4); osc('sawtooth', hz(n), t, t + sure, f, 5); osc('sine', hz(n), t, t + sure, k);
  };
  const yukselis = (t0: number, t1: number, g: number) => {
    const k = C.createGain(), f = suzgec('bandpass', 300, 1.6, k); k.connect(efK);
    f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(5200, t1);
    k.gain.setValueAtTime(0.0008, t0); k.gain.exponentialRampToValueAtTime(g, t1 - 0.02); k.gain.linearRampToValueAtTime(0, t1 + 0.02);
    hisirti(t0, t1 - t0 + 0.05, f);
    const k2 = C.createGain(); k2.connect(efK); k2.gain.setValueAtTime(0.0008, t0); k2.gain.exponentialRampToValueAtTime(g * 0.35, t1 - 0.02); k2.gain.linearRampToValueAtTime(0, t1 + 0.02);
    const o = osc('sawtooth', hz(50), t0, t1 + 0.05, suzgec('lowpass', 1400, 1, k2)); o.frequency.exponentialRampToValueAtTime(hz(74), t1);
  };
  const darbe = (t: number, g: number) => {
    davul(t, g, 78); davul(t + 0.012, g * 0.7, 58);
    const k = C.createGain(); k.connect(efK); k.gain.setValueAtTime(g * 0.4, t); k.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
    const f = suzgec('lowpass', 3000, 0.6, k); f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(140, t + 1.5);
    hisirti(t, 1.9, f);
  };

  return { yay, uzunYay, pirinc, davul, tik, koro, pes, yukselis, darbe };
}
type Calgilar = ReturnType<typeof studyo>;

function inisParcasi({ yay, uzunYay, pirinc, davul, tik, koro, pes, yukselis, darbe }: Calgilar) {
  // --- giriş: alçak uğultu, kalp atışı, yükseliş
  pes(0, 1.6, 26, 0.16); uzunYay(0, 1.7, 81, 0.03, 1); davul(0.25, 0.2, 70); davul(0.5, 0.14, 70); davul(1.0, 0.28, 70); davul(1.25, 0.2, 70);
  yukselis(0.2, ILK, 0.3);

  // --- saldırı: yedi ölçü. [pes nota, akor, ostinato basamakları]
  const OLCULER: [number, number[], number[]][] = [
    [38, [50, 53, 57], [0, 7, 3]], [38, [50, 53, 57], [0, 7, 3]], [34, [46, 50, 53], [0, 7, 4]], [31, [43, 46, 50], [0, 7, 3]],
    [33, [45, 49, 52], [0, 7, 4]], [38, [50, 53, 57, 62], [0, 7, 3]], [34, [46, 50, 53, 58], [0, 7, 4]],
  ];
  const DESEN = [0, 0, 1, 0, 2, 0, 1, 0, 0, 3, 1, 0, 2, 0, 1, 2];
  OLCULER.forEach(([kok, akor, bas], i) => {
    const t = ILK + i * OLCU, guc = 0.6 + i * 0.065;
    pes(t, OLCU, kok, 0.42); pes(t, OLCU, kok - 12, 0.3);
    for (let k = 0; k < 16; k++) {
      const b = DESEN[k], n = kok + 12 + (b === 3 ? 12 : bas[b]), v = (k % 4 === 0 ? 0.2 : 0.12) * guc;
      yay(t + k * 0.125, n, v, 0.1, 0);
      if (i >= 1) yay(t + k * 0.125, n + 12, v * 0.6, 0.09, 1);
      if (i >= 2) tik(t + k * 0.125, k % 2 ? 0.05 : 0.09);
    }
    // davullar: ağır bir-iki, sonra sıklaşır
    for (const [v, g] of i < 2 ? [[0, 1], [0.75, 0.55], [1, 0.8], [1.5, 0.5]] : [[0, 1], [0.375, 0.5], [0.75, 0.7], [1, 0.9], [1.375, 0.5], [1.5, 0.7], [1.75, 0.6]]) davul(t + v, g * 0.75 * guc);
    pirinc(t, 1.5, [kok, kok + 12, ...akor.slice(0, 2)], 0.1 * guc, 1300 + i * 190);
    if (i % 2 === 1) pirinc(t + 1.5, 0.45, [kok + 12, kok + 19], 0.08 * guc, 1700);
    if (i >= 3) koro(t, OLCU, akor.map((n) => n + 12), 0.16 * guc);
  });
  for (const t of [1.5, 3.5, 5.5, 7.5, 11.5]) darbe(t, 0.85); // kamera kesmeleri
  // ezgi: ana ışın taramasında yüksek yaylar
  for (const [t, s, n] of [[7.5, 1, 74], [8.5, 1, 77], [9.5, 1.5, 76], [11, 0.5, 73], [11.5, 1.5, 81], [13, 0.5, 79], [13.5, 1, 77], [14.5, 1, 82]]) uzunYay(t, s + 0.25, n, 0.15, n % 2);
  yukselis(14, SALDIRI_SURESI, 0.55);
  for (let k = 0; k < 8; k++) davul(14.5 + k * 0.125, 0.3 + k * 0.06, 120);

  // --- iniş: boşluk, asılı tiz ses, ağır nabız; temasta son vuruş
  const S = SALDIRI_SURESI;
  darbe(S, 1); pirinc(S, 2.4, [26, 38, 45, 50], 0.13, 2100);
  pes(S, TEMAS - S, 26, 0.4); uzunYay(S + 0.3, 4.2, 81, 0.07, 1); uzunYay(S + 3.6, TEMAS - S - 3.6, 82, 0.09, 0);
  for (let t = S + 1; t < TEMAS - 1.3; t += 1) { davul(t, 0.55, 66); davul(t + 0.25, 0.34, 66); }
  for (const [t, s, n] of [[1.5, 1.1, 50], [2.5, 1.1, 53], [3.5, 2, 52], [5.5, 1.6, 49]]) pirinc(S + t, s, [n - 12, n], 0.085, 1000);
  koro(S + 2.5, 2.2, [62, 65, 69], 0.16); koro(S + 4.9, TEMAS - S - 5, [61, 64, 69], 0.2);
  yukselis(TEMAS - 1.9, TEMAS, 0.5);
  for (let k = 0; k < 10; k++) davul(TEMAS - 1.25 + k * 0.125, 0.22 + k * 0.06, 112);
  darbe(TEMAS, 1.1); pirinc(TEMAS, 3.2, [26, 38, 45, 50, 57], 0.15, 2300); koro(TEMAS, 2.6, [62, 65, 69, 74], 0.22); pes(TEMAS, 3.4, 26, 0.5);
}

// Komutan savaşı: mi minör, 150 vuruş (ölçü 1,6 sn). İki ölçü giriş, sonra 16 ölçülük döngü.
// MP3'ün başı ve sonu döngüyü bozmasın diye döngüden sonra bir ölçü daha çizilir.
const KO = 1.6;
export const DONGU = { bas: 2 * KO, son: 18 * KO };
function komutanParcasi({ yay, uzunYay, pirinc, davul, tik, koro, pes, yukselis, darbe }: Calgilar) {
  const kokler = [28, 28, 31, 27, 28, 28, 34, 33, 24, 26, 28, 28, 24, 27, 33, 35]; // mi mi sol re#...
  const DESEN = [0, 0, 12, 0, 0, 11, 0, 7, 0, 0, 12, 0, 13, 0, 11, 7];
  const ADIM = KO / 16;
  yukselis(0.1, 2 * KO, 0.5); pes(0, 2 * KO, 28, 0.4);
  for (let k = 0; k < 12; k++) davul(2 * KO - 1.2 + k * 0.1, 0.25 + k * 0.05, 115);
  for (let i = 0; i < 17; i++) {
    const t = (2 + i) * KO, b = i % 16, kok = kokler[b], yogun = b >= 8;
    if (b % 8 === 0) darbe(t, 0.8);
    pes(t, KO, kok, 0.5);
    for (let k = 0; k < 16; k++) {
      const n = kok + 12 + DESEN[k], g = k % 4 === 0 ? 0.24 : 0.15;
      yay(t + k * ADIM, n, g, 0.07, 0);
      if (yogun) yay(t + k * ADIM, n + 12, g * 0.55, 0.06, 1);
      tik(t + k * ADIM, k % 4 === 2 ? 0.13 : 0.055);
    }
    for (const [v, g] of [[0, 1], [3, 0.6], [4, 0.95], [6, 0.5], [8, 1], [10, 0.6], [12, 0.95], [14, 0.6], [15, 0.5]]) davul(t + v * ADIM, g * 0.72, v % 8 === 4 ? 190 : 100);
    // güç akorları: ölçü başında ve aksakta
    pirinc(t, 0.7, [kok, kok + 12, kok + 19], 0.12, 1900);
    if (b % 2) { pirinc(t + 6 * ADIM, 0.35, [kok + 12, kok + 19], 0.1, 2200); pirinc(t + 12 * ADIM, 0.38, [kok + 13, kok + 20], 0.1, 2200); }
    if (yogun) koro(t, KO - 0.1, [kok + 36, kok + 43, kok + 48], 0.15);
  }
  // üstte iki kez duyulan kısa ezgi
  for (const d of [8, 12]) for (const [o, s, n] of [[0, 1.5, 76], [1.5, 0.5, 79], [2, 1, 78], [3, 1, 71]]) uzunYay((2 + d + o) * KO, s * KO, n, 0.13, 1);
}
// Hikâye (savaş dışı dolaşma): savaş müziğiyle aynı dark-synthwave tınısı, daha yavaş ve sakin (100 vuruş, ölçü 2,4 sn, mi minör).
const HO = 2.4;
export const HIKAYE_DONGU = { bas: HO, son: 17 * HO };

function hikayeParcasi(C: OfflineAudioContext, oran: number) {
  const { kick, snare, hat, synthBas, fmArp } = savasStudyosu(C, oran);
  const ADIM = HO / 8;
  const KOKLER = [28, 28, 24, 26, 28, 31, 33, 35, 24, 26, 28, 31, 33, 24, 26, 35];
  const ARP = [0, 7, 12, 15, 19, 15, 12, 7];

  synthBas(0, HO * 0.85, 28, 0.24);
  fmArp(HO * 0.25, ADIM * 1.5, 52, 0.1, -0.25);
  fmArp(HO * 0.5, ADIM * 1.5, 59, 0.11, 0.25);

  for (let i = 0; i < 17; i++) {
    const t = (1 + i) * HO, b = i % 16, kok = KOKLER[b], yogun = b >= 8;
    for (let k = 0; k < 8; k++) {
      const tk = t + k * ADIM;
      if (k % 2 === 0) synthBas(tk, ADIM * 1.4, kok, k === 0 ? 0.26 : 0.22);
      fmArp(tk, ADIM * 0.9, kok + 24 + ARP[k], yogun ? 0.13 : 0.095, (k % 2 ? 1 : -1) * 0.35);
      if (k % 2 === 1) hat(tk, yogun ? 0.1 : 0.06, k === 7);
    }
    kick(t, 0.58);
    kick(t + 4 * ADIM, 0.45);
    if (yogun) snare(t + 4 * ADIM, 0.34);
    else snare(t + 4 * ADIM, 0.2);
  }
}

// Savaş (arena ve Hayatta Kal): tamamen farklı, sert cyberpunk/dark-synthwave savaş müziği (144 vuruş, mi minör).
const SO = 5 / 3; // 144 BPM -> ölçü 1,6667 sn
export const SAVAS_DONGU = { bas: SO, son: 17 * SO };

function savasStudyosu(C: OfflineAudioContext, oran: number) {
  const ana = C.createGain(), kisici = C.createDynamicsCompressor();
  kisici.threshold.value = -14; kisici.ratio.value = 5; kisici.attack.value = 0.002; kisici.release.value = 0.14;
  ana.gain.value = 0.65;
  ana.connect(kisici).connect(C.destination);

  const gurultu = C.createBuffer(1, oran * 2, oran);
  { const d = gurultu.getChannelData(0); let h = 98765; for (let i = 0; i < d.length; i++) { h = (h * 1103515245 + 12345) & 0x7fffffff; d[i] = h / 0x3fffffff - 1; } }

  const dist = C.createWaveShaper();
  { const e = new Float32Array(513); for (let i = 0; i < 513; i++) e[i] = Math.tanh(((i - 256) / 256) * 4.2); dist.curve = e; }
  const distG = C.createGain(); distG.gain.value = 0.7;
  dist.connect(distG).connect(ana);

  // 909 tarzı sert elektronik kick (tıklama + alt vuruş)
  const kick = (t: number, g = 0.9) => {
    const k = C.createGain(); k.connect(ana);
    k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    const o = C.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.08);
    o.connect(k); o.start(t); o.stop(t + 0.3);
    const c = C.createGain(); c.connect(ana);
    c.gain.setValueAtTime(g * 0.45, t); c.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2; f.connect(c);
    const s = C.createBufferSource(); s.buffer = gurultu; s.connect(f); s.start(t, 0.1, 0.03);
  };

  // Gated synthwave trampet + alkış
  const snare = (t: number, g = 0.75) => {
    const k = C.createGain(); k.connect(ana);
    k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    const f = C.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 950; f.connect(k);
    const s = C.createBufferSource(); s.buffer = gurultu; s.connect(f); s.start(t, (t * 0.7) % 1.2, 0.24);
    const b = C.createGain(); b.connect(ana);
    b.gain.setValueAtTime(g * 0.7, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    const o = C.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.09);
    o.connect(b); o.start(t); o.stop(t + 0.13);
  };

  // Keskin 16'lık hi-hat
  const hat = (t: number, g = 0.22, acik = false) => {
    const k = C.createGain(); k.connect(ana);
    const sure = acik ? 0.14 : 0.045;
    k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.001, t + sure);
    const f = C.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7800; f.connect(k);
    const s = C.createBufferSource(); s.buffer = gurultu; s.connect(f); s.start(t, (t * 1.1) % 1.3, sure + 0.01);
  };

  // Pompalayan analog synth bas (saw + sub square)
  const synthBas = (t: number, sure: number, n: number, g = 0.42) => {
    const k = C.createGain(), f = C.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 3.2;
    f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(260, t + sure);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.006); k.gain.exponentialRampToValueAtTime(0.001, t + sure);
    f.connect(k).connect(ana);
    for (const [tur, d] of [['sawtooth', -6], ['square', 6]] as [OscillatorType, number][]) {
      const o = C.createOscillator(); o.type = tur; o.frequency.value = hz(n); o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + sure + 0.02);
    }
  };

  // FM siber-arpej
  const fmArp = (t: number, sure: number, n: number, g = 0.18, panVal = 0) => {
    const k = C.createGain(), p = C.createStereoPanner();
    p.pan.value = panVal;
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.005); k.gain.exponentialRampToValueAtTime(0.001, t + sure);
    k.connect(p).connect(ana);
    const c = C.createOscillator(), m = C.createOscillator(), mg = C.createGain();
    c.type = 'triangle'; c.frequency.value = hz(n);
    m.type = 'sine'; m.frequency.value = hz(n) * 2;
    mg.gain.setValueAtTime(hz(n) * 2.4, t); mg.gain.exponentialRampToValueAtTime(20, t + sure);
    m.connect(mg).connect(c.frequency);
    c.connect(k); c.start(t); m.start(t); c.stop(t + sure + 0.02); m.stop(t + sure + 0.02);
  };

  // Distorsiyonlu elektro-synth lead (savaş rifi)
  const lead = (t: number, sure: number, n: number, g = 0.24) => {
    const k = C.createGain(), f = C.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1650; f.Q.value = 0.9;
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + 0.018);
    k.gain.setValueAtTime(g * 0.85, t + sure * 0.7); k.gain.exponentialRampToValueAtTime(0.001, t + sure);
    f.connect(k).connect(dist);
    for (const d of [-10, 0, 10]) {
      const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + sure + 0.02);
    }
  };

  // Yükselen siber siren/sweep
  const sweep = (t0: number, t1: number, g = 0.35) => {
    const k = C.createGain(), f = C.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(220, t0); f.frequency.exponentialRampToValueAtTime(4200, t1);
    k.gain.setValueAtTime(0.001, t0); k.gain.exponentialRampToValueAtTime(g, t1 - 0.03); k.gain.linearRampToValueAtTime(0, t1);
    f.connect(k).connect(ana);
    const s = C.createBufferSource(); s.buffer = gurultu; s.loop = true; s.connect(f); s.start(t0); s.stop(t1 + 0.02);
  };

  return { kick, snare, hat, synthBas, fmArp, lead, sweep };
}

function savasParcasi(C: OfflineAudioContext, oran: number) {
  const { kick, snare, hat, synthBas, fmArp, lead, sweep } = savasStudyosu(C, oran);
  const ADIM = SO / 16;
  // 1 ölçülük giriş: siber sweep + trampet yükselişi
  sweep(0.05, SO, 0.4);
  for (let k = 0; k < 8; k++) snare(SO * 0.5 + k * ADIM, 0.18 + k * 0.08);
  synthBas(0, SO, 28, 0.35);

  // Mi minör akor yürüyüşü: Em - Em - C - D | Em - G - Am - B | C - D - Em - G | Am - C - D - B
  const KOKLER = [28, 28, 24, 26, 28, 31, 33, 35, 24, 26, 28, 31, 33, 24, 26, 35];
  const ARP = [0, 7, 12, 15, 19, 15, 12, 7, 0, 7, 12, 15, 19, 24, 19, 15];

  for (let i = 0; i < 17; i++) {
    const t = (1 + i) * SO, b = i % 16, kok = KOKLER[b], yogun = b >= 8;
    for (let k = 0; k < 16; k++) {
      const tk = t + k * ADIM;
      // Pompalayan 16'lık synth bas (kick vuruşlarında hafif nefes alır)
      synthBas(tk, ADIM * 0.9, k % 4 === 2 ? kok + 12 : kok, k % 4 === 0 ? 0.3 : 0.44);
      // Sağ-sol gezen FM arpej
      fmArp(tk, ADIM * 0.85, kok + 24 + ARP[k], yogun ? 0.2 : 0.14, (k % 2 ? 1 : -1) * 0.45);
      // 16'lık hi-hat
      hat(tk, k % 4 === 2 ? 0.28 : 0.12, k === 14);
    }
    // Sıkı 4-on-the-floor + break kick & snare
    for (const v of [0, 4, 8, 12]) kick(t + v * ADIM, 0.95);
    if (b % 2 === 1) kick(t + 14 * ADIM, 0.72);
    snare(t + 4 * ADIM, 0.8);
    snare(t + 12 * ADIM, 0.82);
    if (b === 7 || b === 15) {
      for (const v of [13, 14, 15]) snare(t + v * ADIM, 0.65);
    }
    // 4..7. ölçülerde kısa lead dürtüleri
    if (b >= 4 && b < 8) {
      lead(t, ADIM * 3.5, kok + 36, 0.18);
      lead(t + 6 * ADIM, ADIM * 2, kok + 39, 0.16);
      lead(t + 12 * ADIM, ADIM * 3, kok + 43, 0.18);
    }
  }

  // 8..15. ölçüler: akılda kalıcı agresif siber-rock ana riff
  const RIFF: [number, number, number][] = [
    [0, 1.5, 64], [1.5, 0.5, 67], [2, 1, 69], [3, 1, 71],
    [4, 1.5, 72], [5.5, 0.5, 71], [6, 1, 69], [7, 1, 67],
    [8, 1.5, 71], [9.5, 0.5, 72], [10, 1, 76], [11, 1, 74],
    [12, 1.5, 72], [13.5, 0.5, 71], [14, 2, 71],
  ];
  for (const [o, s, n] of RIFF) {
    lead((1 + 8 + o) * SO, s * SO * 0.92, n, 0.28);
  }
}

// Zafer: do majör, 120 vuruş, 20 saniye. Finalde transkriptten 3 saniye sonra ortasında kesilir.
function zaferParcasi({ yay, uzunYay, pirinc, davul, tik, koro, pes, yukselis, darbe }: Calgilar) {
  yukselis(0, 0.9, 0.35);
  const AKOR: [number, number[]][] = [[36, [60, 64, 67]], [41, [60, 65, 69]], [43, [59, 62, 67]], [36, [60, 64, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [43, [62, 67, 71]], [36, [60, 64, 67, 72]], [36, [60, 64, 67, 72]]];
  AKOR.forEach(([kok, a], i) => {
    const t = 1 + i * 2;
    if (i % 4 === 0) darbe(t, 0.9);
    pes(t, 2, kok, 0.4); koro(t, 1.9, a.map((n) => n + 12), 0.15);
    pirinc(t, 1.7, [kok, kok + 12, ...a], 0.085, 2300);
    for (let k = 0; k < 16; k++) { yay(t + k * 0.125, a[k % 3] + (k % 4 === 0 ? 0 : 12), k % 4 === 0 ? 0.17 : 0.1, 0.1, k % 2); tik(t + k * 0.125, k % 2 ? 0.04 : 0.08); }
    for (const [v, g] of [[0, 1], [0.5, 0.45], [0.75, 0.6], [1, 0.9], [1.5, 0.5], [1.75, 0.65]]) davul(t + v, g * 0.6);
  });
  // ezgi: borular
  for (const [t, s, n] of [[1, 0.7, 67], [1.75, 0.25, 67], [2, 1, 72], [3, 0.75, 76], [3.75, 0.25, 74], [4, 1, 77], [5, 0.7, 74], [5.75, 0.25, 74], [6, 1, 79], [7, 1.7, 76], [9, 0.75, 76], [9.75, 0.25, 74], [10, 1, 72], [11, 0.75, 77], [11.75, 0.25, 76], [12, 1, 74], [13, 0.75, 79], [13.75, 0.25, 77], [14, 1, 74], [15, 3.6, 72]]) { pirinc(t, s + 0.1, [n, n - 12], 0.1, 3200); uzunYay(t, s + 0.2, n + 12, 0.08, 1); }
}
const PARCALAR: Record<Exclude<Parca, 'savas' | 'hikaye'>, [number, (c: Calgilar) => void]> = { inis: [MUZIK_SURE, inisParcasi], komutan: [19 * KO + 0.4, komutanParcasi], zafer: [20, zaferParcasi] };

/** Parçayı çizer (birkaç saniye sürer). */
export async function muzikUret(ad: Parca = 'inis', oran = 44100): Promise<AudioBuffer> {
  if (ad === 'savas' || ad === 'hikaye') {
    const sure = ad === 'savas' ? 18 * SO + 0.4 : 18 * HO + 0.4;
    const C = new OfflineAudioContext(2, Math.ceil(sure * oran), oran);
    if (ad === 'savas') savasParcasi(C, oran);
    else hikayeParcasi(C, oran);
    const sonuc = await C.startRendering();
    let tepe = 0;
    for (let k = 0; k < 2; k++) for (const x of sonuc.getChannelData(k)) if (Math.abs(x) > tepe) tepe = Math.abs(x);
    for (let k = 0; k < 2; k++) { const d = sonuc.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= 0.9 / (tepe || 1); }
    return sonuc;
  }
  const [sure, yaz] = PARCALAR[ad];
  const C = new OfflineAudioContext(2, Math.ceil(sure * oran), oran);
  yaz(studyo(C, oran));
  const sonuc = await C.startRendering();
  // tepe değeri 0,9'a getir
  let tepe = 0;
  for (let k = 0; k < 2; k++) for (const x of sonuc.getChannelData(k)) if (Math.abs(x) > tepe) tepe = Math.abs(x);
  for (let k = 0; k < 2; k++) { const d = sonuc.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= 0.9 / (tepe || 1); }
  return sonuc;
}

export function wavYap(b: AudioBuffer) {
  const n = b.length, v = new DataView(new ArrayBuffer(44 + n * 4)), a = b.getChannelData(0), c = b.getChannelData(1);
  const yaz = (yer: number, m: string) => { for (let i = 0; i < m.length; i++) v.setUint8(yer + i, m.charCodeAt(i)); };
  yaz(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); yaz(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); yaz(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, a[i] * 32767, true); v.setInt16(46 + i * 4, c[i] * 32767, true); }
  return new Blob([v.buffer], { type: 'audio/wav' });
}
export async function muzikIndir(ad: Parca = 'inis') {
  const l = document.createElement('a');
  l.href = URL.createObjectURL(wavYap(await muzikUret(ad))); l.download = `${ad}-muzigi.wav`; l.click();
}
