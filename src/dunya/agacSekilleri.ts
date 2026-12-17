import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type BitkiTuru = 'cam' | 'mese' | 'cali';

export function rastgeleUret(tohum: number) {
  return () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
}

type Rastgele = ReturnType<typeof rastgeleUret>;
type Nokta = [number, number, number];
type Palet = readonly [alt: string, ust: string];
const KABUK = ['#4b3a2c', '#796048'] as const;
const IGNE = [
  ['#25382a', '#49673a'], ['#2e432d', '#617b49'], ['#314332', '#57724a'], ['#233929', '#4f6f42'],
] as const;
const YAPRAK = [
  ['#344525', '#657b3c'], ['#344729', '#75854a'], ['#3e4b27', '#8a914e'], ['#2c412c', '#567445'],
] as const;
const FUNDA = [
  ['#323c26', '#748050'], ['#3a482c', '#7c8855'], ['#435333', '#8f985a'],
] as const;
const YUKARI = new THREE.Vector3(0, 1, 0);

function boya(g: THREE.BufferGeometry, [alt, ust]: Palet, tohum: number) {
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  const koyu = new THREE.Color(alt), acik = new THREE.Color(ust), renk = new THREE.Color();
  g.computeBoundingBox();
  const taban = g.boundingBox!.min.y, yukseklik = g.boundingBox!.max.y - taban || 1;
  for (let i = 0; i < p.count; i++) {
    const yukari = (p.getY(i) - taban) / yukseklik;
    const dalga = 0.10 * Math.sin(p.getX(i) * 7.8 + p.getZ(i) * 12.7 + p.getY(i) * 4.1 + tohum);
    renk.copy(koyu).lerp(acik, THREE.MathUtils.clamp(0.12 + yukari * 0.78 + dalga, 0, 1));
    renk.toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}

function dal(a: Nokta, b: Nokta, alt: number, ust: number, kenar = 5) {
  const bas = new THREE.Vector3(...a), son = new THREE.Vector3(...b);
  const yon = son.clone().sub(bas);
  const q = new THREE.Quaternion().setFromUnitVectors(YUKARI, yon.clone().normalize());
  return boya(new THREE.CylinderGeometry(ust, alt, yon.length(), kenar, 1, true)
    .applyQuaternion(q).translate(...bas.lerp(son, 0.5).toArray()), KABUK, 1.3);
}

function tac(merkez: Nokta, [sx, sy, sz]: Nokta, aci: number, palet: Palet, r: Rastgele, detay: boolean) {
  const g = new THREE.SphereGeometry(1, detay ? 7 : 4, detay ? 4 : 3);
  const p = g.getAttribute('position');
  const faz = r() * 7;
  // Kaynağı küresel, dış hat düzensiz. Dalların boyuna göre basık ve üstü kabarıktır.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const yumru = 1 + 0.14 * Math.sin(7.1 * x + 4.5 * y + 6.2 * z + faz) + 0.09 * Math.sin(11 * z + 7.4 * y - faz);
    p.setXYZ(i, sx * x * yumru + y * sy * 0.13, sy * y * yumru, sz * z * yumru);
  }
  g.computeVertexNormals();
  g.rotateY(aci).translate(...merkez);
  return boya(g, palet, faz);
}

function birlestir(parcalar: THREE.BufferGeometry[]) {
  const birlesik = mergeGeometries(parcalar);
  for (const parca of parcalar) parca.dispose();
  if (!birlesik) throw new Error('Bitki geometrisi birleştirilemedi.');
  return birlesik;
}

function cam(detay: boolean) {
  const r = rastgeleUret(detay ? 71029 : 92127);
  const parcalar = [dal([0, -0.48, 0], [0.10, 3.6, -0.08], 0.25, 0.17, 7), dal([0.10, 3.58, -0.08], [-0.09, 7.4, 0.16], 0.17, 0.10, 6)];
  if (detay) parcalar.push(dal([-0.09, 7.36, 0.16], [0.06, 9.75, 0.31], 0.11, 0.025));
  const katlar = detay
    ? [[3.28, 2.35, 5], [4.73, 2.43, 5], [6.06, 2.03, 5], [7.35, 1.61, 4], [8.39, 1.14, 4], [9.30, 0.65, 3]]
    : [[3.9, 2.45, 3], [6.24, 1.98, 3], [8.45, 1.24, 2]];
  for (const [y, yari, adet] of katlar) {
    const donus = r() * Math.PI * 2;
    for (let i = 0; i < adet; i++) {
      const aci = donus + Math.PI * 2 * (i + (r() - 0.5) * 0.42) / adet;
      const uzanma = yari * (0.45 + 0.36 * r());
      const x = Math.cos(aci), z = Math.sin(aci), dy = (r() - 0.6) * (detay ? 0.83 : 0.52);
      const hedef: Nokta = [x * uzanma, y + dy, z * uzanma];
      if (detay && i % 2 === 0 && y < 8) parcalar.push(dal([0, y - 0.31, 0], hedef, 0.09, 0.035));
      const palet = IGNE[Math.floor(r() * IGNE.length)];
      parcalar.push(tac(hedef, [yari * (detay ? 0.50 : 0.66), detay ? 0.48 + r() * 0.28 : 1.20, yari * (detay ? 0.36 : 0.59)], -aci, palet, r, detay));
      if (detay && i % 2 === 1 && y < 7.5) {
        parcalar.push(tac([hedef[0] * 1.19, hedef[1] + 0.18, hedef[2] * 1.19], [yari * 0.29, 0.36, yari * 0.20], -aci, IGNE[2], r, false));
      }
    }
  }
  parcalar.push(tac([0.07, 9.67, 0.29], [0.56, 0.95, 0.49], 0.5, IGNE[1], r, detay));
  return birlestir(parcalar);
}

function mese(detay: boolean) {
  const r = rastgeleUret(detay ? 62573 : 41721);
  const parcalar = [dal([0, -0.56, 0], [-0.14, 2.94, 0.14], 0.33, 0.23, 7), dal([-0.14, 2.89, 0.14], [0.27, 5.6, -0.12], 0.24, 0.13, 6)];
  const adet = detay ? 8 : 5;
  for (let i = 0; i < adet; i++) {
    const aci = (i + r() * 0.46) * 2 * Math.PI / adet;
    const x = Math.cos(aci), z = Math.sin(aci), mesafe = 1.34 + r() * 0.98;
    const y = 5.48 + r() * 1.52 - 0.22 * (i % 2);
    if (detay && i % 2 === 0) parcalar.push(dal([-0.04, 2.75 + r() * 1.64, 0.16], [mesafe * x, y + 0.04, mesafe * z], 0.14, 0.035));
    parcalar.push(tac([mesafe * x, y, mesafe * z], [1.45 + r() * 0.56, 0.93 + r() * 0.58, 1.17 + r() * 0.47], -aci, YAPRAK[i % YAPRAK.length], r, detay));
    if (detay && i % 2 === 1) parcalar.push(tac([x * (mesafe + 0.69), y + 0.62, z * (mesafe + 0.4)], [0.82, 0.66 + r() * 0.42, 0.81], -aci, YAPRAK[2], r, false));
  }
  parcalar.push(tac([0.24, 7.29, -0.38], [1.9, 1.48, 1.52], 0.66, YAPRAK[1], r, detay));
  if (detay) parcalar.push(tac([-0.83, 7.44, 0.65], [0.94, 1.10, 0.93], 1.75, YAPRAK[0], r, false));
  return birlestir(parcalar);
}

function cali(detay: boolean) {
  const r = rastgeleUret(7692);
  const parcalar = [tac([0, 0.55, 0], [0.72, 0.59, 0.61], 0, FUNDA[1], r, detay)];
  for (let i = 0; i < (detay ? 5 : 3); i++) {
    const aci = (i * 0.618034 + r() * 0.2) * Math.PI * 2, uzak = 0.29 + r() * 0.47;
    const y = 0.33 + r() * 0.53, irilik = 0.4 + r() * 0.31;
    parcalar.push(tac([Math.cos(aci) * uzak, y, Math.sin(aci) * uzak], [irilik, irilik * 0.89, irilik * 0.83], aci, FUNDA[i % FUNDA.length], r, false));
  }
  return birlestir(parcalar);
}

export function bitkiSekilleri() {
  return {
    cam: { yakin: cam(true), uzak: cam(false) },
    mese: { yakin: mese(true), uzak: mese(false) },
    cali: { yakin: cali(true), uzak: cali(false) },
  };
}
