// Mekiğin geliş müziğini sahneyle eşzamanlı çalar. Parçanın kendisi muzikUret.ts'te kodla yazılı.
import { oyun } from '../durum';
import { MUZIK_SURE, muzikUret } from './muzikUret';
import { sesDugumu } from './ses';

const YOL = `${import.meta.env.BASE_URL}ses/inis-muzigi.mp3`;
let hazir: Promise<AudioBuffer | null> | undefined;
let calan: { kaynak: AudioBufferSourceNode; g: GainNode } | null = null;

async function yukle() {
  const d = sesDugumu();
  if (!d) return null;
  try {
    const y = await fetch(YOL);
    if (!y.ok) throw new Error(String(y.status));
    return await d.ctx.decodeAudioData(await y.arrayBuffer());
  } catch {
    return muzikUret().catch(() => null);
  }
}
/** Oyun başlarken çağrılır; oyuncu nizamiyedeyken arka planda yüklenir. */
export function muzigiHazirla() { hazir ??= yukle(); }

export async function muzigiBaslat() {
  muzigiHazirla();
  const parca = await hazir, d = sesDugumu(), t = oyun.acilDurumYasi;
  // geç yüklendiyse sahnenin olduğu yerden gir
  if (!parca || !d || calan || t < 0 || t > MUZIK_SURE - 4) return;
  const kaynak = d.ctx.createBufferSource(), g = d.ctx.createGain();
  kaynak.buffer = parca; g.gain.value = 0.85;
  kaynak.connect(g).connect(d.ana);
  kaynak.start(0, t);
  kaynak.onended = () => { calan = null; };
  calan = { kaynak, g };
}
/** Sahne atlanınca kısarak bitir. */
export function muzigiBitir(sure = 1) {
  const d = sesDugumu();
  if (!calan || !d) return;
  calan.g.gain.setTargetAtTime(0, d.ctx.currentTime, sure / 4);
  calan.kaynak.stop(d.ctx.currentTime + sure);
}
