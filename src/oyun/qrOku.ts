// Görüntüdeki QR kodunu çözer (jsQR yalnızca gerektiğinde yüklenir).
export async function qrOku(kaynak: CanvasImageSource, gen: number, yuk: number, tuval: HTMLCanvasElement) {
  const oran = Math.min(1, 900 / Math.max(gen, yuk));
  const w = Math.max(1, Math.round(gen * oran));
  const h = Math.max(1, Math.round(yuk * oran));
  if (tuval.width !== w) tuval.width = w;
  if (tuval.height !== h) tuval.height = h;
  const g = tuval.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(kaynak, 0, 0, w, h);
  const piksel = g.getImageData(0, 0, w, h).data;
  const { default: coz } = await import('jsqr');
  return coz(piksel, w, h)?.data ?? null;
}
