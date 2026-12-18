// Mekiğin komuta odası: komutan savaşının yeri. Kampüsün dışında, yüksekte durur (src/oyun/kurtarma.ts KOMUTA);
// yalnızca oyuncu içerideyken çizilir. Çarpışma duvarları da kurtarma.ts'te, aynı ölçülerle.
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { oyun } from '../durum';
import { KOMUTA, kurtarma, SUTUNLAR } from '../oyun/kurtarma';
import { birlestir } from './EnerjiKaynaklari';

const R = KOMUTA.r, H = 8.5;
const tuval = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d')! }; };
const doku = (c: HTMLCanvasElement) => { const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; return d; };

/** Zemin: ışınsal metal levhalar; ikinci tuval yalnızca parlayan çizgiler (emissive) */
function zeminDokulari() {
  const N = 1024, M = N / 2, a = tuval(N, N), b = tuval(N, N);
  a.g.fillStyle = '#2c3346'; a.g.fillRect(0, 0, N, N); b.g.fillStyle = '#000'; b.g.fillRect(0, 0, N, N);
  const halkalar = [0, 96, 200, 320, 430, 512];
  let h = 5;
  const r = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (let i = 1; i < halkalar.length; i++) {
    const n = [0, 6, 12, 18, 24, 24][i];
    for (let k = 0; k < n; k++) {
      const x = (k / n) * Math.PI * 2, y = ((k + 1) / n) * Math.PI * 2;
      a.g.beginPath(); a.g.arc(M, M, halkalar[i] - 3, x + 0.012, y - 0.012); a.g.arc(M, M, halkalar[i - 1] + 3, y - 0.012, x + 0.012, true); a.g.closePath();
      const p = 46 + r() * 22;
      a.g.fillStyle = `rgb(${p | 0},${(p * 1.12) | 0},${(p * 1.5) | 0})`; a.g.fill();
      if (r() < 0.3) { a.g.fillStyle = '#0000002e'; a.g.fill(); }
    }
  }
  for (const [ra, w, renk] of [[200, 7, '#58ff8a'], [430, 5, '#2fd0ff'], [92, 4, '#58ff8a']] as const) { b.g.strokeStyle = renk; b.g.lineWidth = w; b.g.beginPath(); b.g.arc(M, M, ra, 0, Math.PI * 2); b.g.stroke(); }
  b.g.strokeStyle = '#1f8a55'; b.g.lineWidth = 3;
  for (let k = 0; k < 12; k++) { const x = (k / 12) * Math.PI * 2 + 0.13; b.g.beginPath(); b.g.moveTo(M + Math.cos(x) * 206, M + Math.sin(x) * 206); b.g.lineTo(M + Math.cos(x) * 424, M + Math.sin(x) * 424); b.g.stroke(); }
  return [doku(a.c), doku(b.c)];
}
/** Duvar: dikey paneller ve aralarda ışıklı yarıklar */
function duvarDokulari() {
  const a = tuval(512, 512), b = tuval(512, 512);
  a.g.fillStyle = '#252b3d'; a.g.fillRect(0, 0, 512, 512); b.g.fillStyle = '#000'; b.g.fillRect(0, 0, 512, 512);
  for (const [x, y, w, h, renk] of [[14, 16, 230, 130, '#39425c'], [268, 16, 230, 130, '#333b54'], [14, 166, 484, 190, '#2e364d'], [14, 376, 150, 122, '#3b4560'], [182, 376, 316, 122, '#333b54']] as const) {
    a.g.fillStyle = renk; a.g.fillRect(x, y, w, h); a.g.fillStyle = '#ffffff12'; a.g.fillRect(x, y, w, 5); a.g.fillStyle = '#00000055'; a.g.fillRect(x, y + h - 6, w, 6);
  }
  for (let i = 0; i < 7; i++) { a.g.fillStyle = '#151a28'; a.g.fillRect(300, 46 + i * 12, 160, 5); }
  b.g.fillStyle = '#36e07a'; b.g.fillRect(40, 252, 432, 10);
  b.g.fillStyle = '#2fb8e8'; for (let i = 0; i < 5; i++) b.g.fillRect(44 + i * 20, 410, 10, 24);
  b.g.fillStyle = '#ff8a3a'; b.g.fillRect(206, 470, 60, 8);
  const d = [doku(a.c), doku(b.c)];
  for (const x of d) { x.wrapS = THREE.RepeatWrapping; x.repeat.set(12, 1); }
  return d;
}
/** Komutanın arkasındaki ekran: uzaylıların işgal planı */
function planDokusu() {
  const { c, g } = tuval(1024, 512);
  g.fillStyle = '#04140e'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = '#0d3d29'; g.lineWidth = 2;
  for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.moveTo(0, i * 64); g.lineTo(1024, i * 64); g.stroke(); }
  const y = (m: string, yy: number, boy: number, renk: string, x = 60, en = 1024 - 2 * x) => { g.font = `800 ${boy}px "Inter", Arial, sans-serif`; g.fillStyle = renk; g.textBaseline = 'middle'; g.fillText(m, x, yy, en); };
  y('İŞGAL PLANI', 74, 84, '#7dffac');
  for (const [i, [m, d, renk]] of ([['1. OTOPARKTA YER BUL', '3 SAATTİR SÜRÜYOR', '#ff9a5a'], ['2. YEMEKHANEYİ ELE GEÇİR', 'SIRA ÇOK UZUN', '#ff9a5a'], ['3. OBS ŞİFRESİNİ KIR', 'SİTE ÇÖKTÜ', '#ff6a5a'], ['4. DERSLERİ İPTAL ET', 'ÖĞRENCİLER SEVİNDİ', '#7dffac']] as const).entries()) {
    y(m, 180 + i * 82, 46, '#d6ffe4', 60, 600); y(d, 180 + i * 82, 32, renk, 680, 310);
  }
  g.strokeStyle = '#45ff96'; g.lineWidth = 8; g.strokeRect(6, 6, 1012, 500);
  return doku(c);
}

export function MekikIci() {
  const s = useMemo(() => {
    const kok = new THREE.Group();
    kok.position.set(KOMUTA.x, KOMUTA.y, KOMUTA.z);
    const [z1, z2] = zeminDokulari(), [d1, d2] = duvarDokulari(), plan = planDokusu();
    const lam = (p: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(p);
    const zemin = new THREE.Mesh(new THREE.CircleGeometry(R + 0.6, 48).rotateX(-Math.PI / 2), lam({ map: z1, emissive: '#ffffff', emissiveMap: z2, emissiveIntensity: 1.1 }));
    zemin.receiveShadow = true;
    const duvar = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, H, 24, 1, true).rotateY(Math.PI / 24).translate(0, H / 2, 0), lam({ map: d1, emissive: '#ffffff', emissiveMap: d2, side: THREE.BackSide }));
    const metal = lam({ color: '#4d5874', emissive: '#10151f', flatShading: true }), koyu = lam({ color: '#232838', emissive: '#0a0d16', flatShading: true });
    const isik = new THREE.MeshBasicMaterial({ color: '#6dffa4', toneMapped: false }), mavi = new THREE.MeshBasicMaterial({ color: '#4fd2ff', toneMapped: false });
    const kaburga: THREE.BufferGeometry[] = [], tavan: THREE.BufferGeometry[] = [], lamba: THREE.BufferGeometry[] = [], mlamba: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      kaburga.push(new THREE.BoxGeometry(0.5, H, 0.7).translate(R - 0.15, H / 2, 0).rotateY(a), new THREE.BoxGeometry(R * 0.78, 0.45, 0.45).rotateZ(-0.3).translate(R * 0.62, H + 1.1, 0).rotateY(a));
      mlamba.push(new THREE.BoxGeometry(0.07, H * 0.62, 0.16).translate(R - 0.42, H * 0.46, 0).rotateY(a));
    }
    tavan.push(new THREE.CylinderGeometry(4.2, R + 0.4, 3.2, 24, 1, true).translate(0, H + 1.5, 0), new THREE.CircleGeometry(4.3, 24).rotateX(Math.PI / 2).translate(0, H + 3, 0));
    lamba.push(new THREE.TorusGeometry(4.1, 0.12, 6, 36).rotateX(Math.PI / 2).translate(0, H + 2.5, 0), new THREE.TorusGeometry(R - 0.1, 0.09, 5, 48).rotateX(Math.PI / 2).translate(0, H - 0.1, 0));
    // sütunlar: siper
    for (const [x, z] of SUTUNLAR) {
      const px = x - KOMUTA.x, pz = z - KOMUTA.z;
      kaburga.push(new THREE.CylinderGeometry(0.72, 0.85, H + 0.6, 6).translate(px, (H + 0.6) / 2, pz), new THREE.CylinderGeometry(0.95, 1.1, 0.5, 6).translate(px, 0.25, pz));
      lamba.push(new THREE.TorusGeometry(0.86, 0.06, 5, 12).rotateX(Math.PI / 2).translate(px, 1.1, pz), new THREE.TorusGeometry(0.8, 0.06, 5, 12).rotateX(Math.PI / 2).translate(px, 4.2, pz));
    }
    // komuta kürsüsü ve ekran ayakları, komutanın arkasında
    const kursu = [new THREE.BoxGeometry(8.5, 0.7, 1.6).translate(0, 0.35, -R + 1.5), new THREE.BoxGeometry(6, 0.5, 0.9).translate(0, 0.95, -R + 1.2), new THREE.BoxGeometry(0.3, 5, 0.3).translate(-4.7, 2.5, -R + 1.05), new THREE.BoxGeometry(0.3, 5, 0.3).translate(4.7, 2.5, -R + 1.05)];
    mlamba.push(new THREE.BoxGeometry(5.4, 0.06, 0.5).translate(0, 1.24, -R + 1.2));
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3).translate(0, 3.9, -R + 1), new THREE.MeshBasicMaterial({ map: plan, toneMapped: false }));
    // girişteki kapı
    kaburga.push(new THREE.BoxGeometry(0.5, 4, 0.8).translate(-2.1, 2, R - 0.3), new THREE.BoxGeometry(0.5, 4, 0.8).translate(2.1, 2, R - 0.3), new THREE.BoxGeometry(4.7, 0.5, 0.8).translate(0, 4.1, R - 0.3));
    const kapi = new THREE.Mesh(new THREE.BoxGeometry(3.7, 3.9, 0.2).translate(0, 1.95, R - 0.35), koyu);
    lamba.push(new THREE.BoxGeometry(3.7, 0.08, 0.1).translate(0, 2, R - 0.5), new THREE.BoxGeometry(0.08, 3.8, 0.1).translate(0, 1.95, R - 0.5));
    // ortada asılı güç çekirdeği
    const cekirdek = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: '#b8ffd0', toneMapped: false }));
    cekirdek.position.y = H + 0.6;
    const g = (l: THREE.BufferGeometry[], m: THREE.Material) => new THREE.Mesh(birlestir(l), m);
    koyu.side = THREE.DoubleSide;
    kok.add(zemin, duvar, g(kaburga, metal), g(tavan, koyu), g(lamba, isik), g(mlamba, mavi), g(kursu, metal), ekran, kapi, cekirdek);
    kok.visible = false;
    return { kok, isik, mavi, cekirdek, duvar, zemin, dokular: [z1, z2, d1, d2, plan] };
  }, []);
  useEffect(() => () => {
    s.kok.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    for (const d of s.dokular) d.dispose();
  }, [s]);
  useFrame(() => {
    s.kok.visible = kurtarma.icerde;
    if (!kurtarma.icerde) return;
    const t = oyun.zaman, alarm = kurtarma.finalT >= 0;
    // gemi dağılırken bütün ışıklar kırmızı yanıp söner
    const n = alarm ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9)) : 0.92 + 0.08 * Math.sin(t * 2.4);
    if (alarm) { s.isik.color.setRGB(n, 0.1 * n, 0.05 * n); s.mavi.color.setRGB(n, 0.2 * n, 0.05 * n); } else { s.isik.color.setRGB(0.3 * n, n, 0.5 * n); s.mavi.color.setRGB(0.2 * n, 0.72 * n, n); }
    s.duvar.material.emissive.copy(s.isik.color).multiplyScalar(alarm ? 1 : 0.9).addScalar(alarm ? 0 : 0.1);
    s.zemin.material.emissive.setRGB(alarm ? n : 1, alarm ? 0.15 * n : 1, alarm ? 0.1 * n : 1);
    s.cekirdek.rotation.y = t * 0.9; s.cekirdek.rotation.x = t * 0.5;
    s.cekirdek.scale.setScalar(1 + 0.07 * Math.sin(t * (alarm ? 30 : 3)));
  });
  return <primitive object={s.kok} />;
}
