// "Okulu Kurtar" görevinin müzikleri: komutan savaşı (döngü) ve zafer. Parçalar muzikUret.ts'te kodla yazılıdır;
// oyun hazır MP3'leri çalar, yüklenmezse aynı kod o anda üretir.
import { DONGU, HIKAYE_DONGU, SAVAS_DONGU, muzikUret, type Parca } from './muzikUret';
import { sesDugumu } from './ses';

const YOL = `${import.meta.env.BASE_URL}ses/`;
const hazir: Partial<Record<Parca, Promise<AudioBuffer | null>>> = {};
let calan: { ad: Parca; kaynak: AudioBufferSourceNode; g: GainNode } | null = null;
let istenen: Parca | null = null;
let istek = 0;

async function yukle(ad: Parca) {
  const d = sesDugumu();
  if (!d) return null;
  try {
    const y = await fetch(`${YOL}${ad}-muzigi.mp3`);
    if (!y.ok) throw new Error(String(y.status));
    return await d.ctx.decodeAudioData(await y.arrayBuffer());
  } catch {
    return muzikUret(ad).catch(() => null);
  }
}
/** Görev başlarken çağrılır; parçalar arka planda yüklenir. */
export function muzikleriHazirla() { hazir.hikaye ??= yukle('hikaye'); hazir.savas ??= yukle('savas'); hazir.komutan ??= yukle('komutan'); hazir.zafer ??= yukle('zafer'); }

const DONGULER: Partial<Record<Parca, { bas: number; son: number }>> = { hikaye: HIKAYE_DONGU, savas: SAVAS_DONGU, komutan: DONGU };
const SESLER: Partial<Record<Parca, number>> = { hikaye: 0.45, savas: 0.72, komutan: 0.62, zafer: 0.85 };

export async function gorevMuzigi(ad: Parca) {
  muzikleriHazirla();
  if (calan?.ad === ad || istenen === ad) return;
  istenen = ad;
  const n = ++istek;
  const parca = await hazir[ad], d = sesDugumu();
  if (!parca || !d || n !== istek || calan?.ad === ad) return; // beklerken başka parça istendi ya da kesildi
  istenen = null;
  const t = d.ctx.currentTime;
  if (calan) {
    const onceki = calan;
    onceki.g.gain.cancelScheduledValues(t);
    onceki.g.gain.setValueAtTime(onceki.g.gain.value, t);
    onceki.g.gain.linearRampToValueAtTime(0, t + 0.65);
    onceki.kaynak.stop(t + 0.7);
  }
  const kaynak = d.ctx.createBufferSource(), g = d.ctx.createGain();
  kaynak.buffer = parca;
  const hedef = SESLER[ad] ?? 0.58;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(hedef, t + 0.55);
  const dongu = DONGULER[ad];
  if (dongu) { kaynak.loop = true; kaynak.loopStart = dongu.bas; kaynak.loopEnd = dongu.son; }
  kaynak.connect(g).connect(d.ana);
  kaynak.start(t);
  const bu = calan = { ad, kaynak, g };
  kaynak.onended = () => { if (calan === bu) calan = null; };
}
/** sure 0: müzik bir anda susar (final şakası); değilse kısılarak biter. */
export function muzigiKes(sure = 1) {
  istek++;
  istenen = null;
  const d = sesDugumu();
  if (!calan || !d) return;
  const { kaynak, g } = calan, t = d.ctx.currentTime;
  calan = null;
  if (sure > 0) { g.gain.setTargetAtTime(0, t, sure / 4); kaynak.stop(t + sure); }
  else { g.gain.setValueAtTime(0, t); kaynak.stop(t); }
  sonKesilme = { t: performance.now(), sure };
}
/** Test: son kesilmenin anı */
export let sonKesilme = { t: 0, sure: 0 };
export const calanParca = () => calan?.ad ?? null;
