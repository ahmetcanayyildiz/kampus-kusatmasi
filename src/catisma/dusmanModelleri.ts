// Kodla çizilen düşman modelleri (low-poly; metre, ön +Z). Geometriler paylaşılır,
// malzemeler örnek başına (vuruş parlaması yalnızca vurulanı aydınlatsın).
import * as THREE from 'three';

export interface KitDusman {
  hiz: THREE.Vector3; _t: number; kalkanCan: number; kalkanTitreme: number; kalkanVurusT: number; fitil: number;
  fitilSure: number; maksKalkan: number; salinim: null | { t: number; sure: number };
}
export interface Kit { kok: THREE.Group; malzemeler: THREE.MeshLambertMaterial[]; ekstra: THREE.Material[]; canlandir(dt: number, e: KitDusman): void }

const G: Record<string, THREE.BufferGeometry> = {};
const geo = (k: string, f: () => THREE.BufferGeometry) => (G[k] ??= f());
const lam = (renk: number, isik: THREE.Color | number = 0x000000) => new THREE.MeshLambertMaterial({ color: renk, emissive: isik, flatShading: true });

function muhafiz(): Kit {
  const kok = new THREE.Group();
  const zirh = lam(0x5b4a3f), plaka = lam(0xb8492f), koyu = lam(0x24262b), goz = lam(0x111111, new THREE.Color(1, 0.4, 0.1));
  const kalkanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.8, 1), transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const cerceve = lam(0x2e3a40, new THREE.Color(0.05, 0.25, 0.35));
  const kalca = new THREE.Group(); kalca.position.y = 0.95; kok.add(kalca);
  const m = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.x = rx; return o; };
  kalca.add(
    m(geo('g_govde', () => new THREE.BoxGeometry(1.15, 0.85, 0.8)), zirh, 0, 0.5, -0.05, 0.18),
    m(geo('g_gogus', () => new THREE.BoxGeometry(0.9, 0.5, 0.2)), plaka, 0, 0.55, 0.36, 0.18),
    m(geo('g_kafa', () => new THREE.BoxGeometry(0.42, 0.3, 0.4)), koyu, 0, 1.02, 0.18),
    m(geo('g_vizor', () => new THREE.BoxGeometry(0.34, 0.07, 0.05)), goz, 0, 1.04, 0.39),
  );
  const bacaklar: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(0.32 * s, 0.95, 0);
    b.add(m(geo('g_uyluk', () => new THREE.BoxGeometry(0.26, 0.55, 0.3)), koyu, 0, -0.27, 0),
      m(geo('g_baldir', () => new THREE.BoxGeometry(0.3, 0.5, 0.34)), zirh, 0, -0.7, 0),
      m(geo('g_ayak', () => new THREE.BoxGeometry(0.34, 0.12, 0.5)), plaka, 0, -0.91, 0.08));
    kok.add(b); bacaklar.push(b);
  }
  const kolR = new THREE.Group(); kolR.position.set(-0.7, 1.5, 0.05);
  kolR.add(m(geo('g_yumruk', () => new THREE.BoxGeometry(0.32, 0.7, 0.32)), koyu, 0, -0.35, 0));
  const kolL = new THREE.Group(); kolL.position.set(0.62, 1.45, 0.25);
  const kalkan = new THREE.Group(); kalkan.position.set(-0.3, -0.15, 0.55);
  const alan = new THREE.Mesh(geo('g_alan', () => new THREE.CircleGeometry(0.85, 6)), kalkanMat);
  const cer = new THREE.Mesh(geo('g_cerceve', () => new THREE.TorusGeometry(0.85, 0.05, 4, 6)), cerceve);
  alan.rotation.z = cer.rotation.z = Math.PI / 6;
  kalkan.add(alan, cer); kolL.add(kalkan); kok.add(kolR, kolL);
  kok.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material !== kalkanMat) o.castShadow = true; });
  let yuru = 0;
  return {
    kok, malzemeler: [zirh, plaka, koyu, goz, cerceve], ekstra: [kalkanMat],
    canlandir(dt, e) {
      const hiz = Math.hypot(e.hiz.x, e.hiz.z);
      yuru += dt * (2 + hiz * 2.2);
      const a = Math.min(1, hiz / 2) * 0.55;
      bacaklar[0].rotation.x = Math.sin(yuru) * a; bacaklar[1].rotation.x = -Math.sin(yuru) * a;
      kalca.position.y = 0.95 + Math.abs(Math.cos(yuru)) * 0.05 * (a > 0.05 ? 1 : 0);
      const s = e.salinim, k = s ? s.t / (s.sure || 0.6) : 0;
      const it = s ? (k < 0.45 ? -0.35 * (k / 0.45) : 0.8 * Math.sin(Math.min(1, (k - 0.45) / 0.35) * Math.PI)) : 0;
      kolL.position.z = 0.25 + it * 0.7;
      kolR.rotation.x = s ? -it : Math.sin(yuru) * a * 0.6;
      const acik = e.kalkanCan > 0;
      kalkan.visible = acik || e.kalkanTitreme > 0;
      const vur = Math.max(0, e.kalkanVurusT) / 0.15, oran = acik ? e.kalkanCan / (e.maksKalkan || 1) : 0.15;
      kalkanMat.opacity = 0.1 + 0.2 * oran + 0.45 * vur;
      kalkanMat.color.setRGB(Math.min(1, 0.3 + 0.9 * vur + (1 - oran) * 0.6), 0.8 * oran + 0.2, oran + 0.15);
      alan.rotation.z += dt * 0.6;
    },
  };
}

function bocek(): Kit {
  const kok = new THREE.Group();
  const kabuk = lam(0x3a2f2a), plaka = lam(0x8c3a22), cekirdek = lam(0x220800, new THREE.Color(1, 0.35, 0.05));
  const govde = new THREE.Group(); govde.position.y = 0.45; kok.add(govde);
  const tekne = new THREE.Mesh(geo('b_tekne', () => new THREE.IcosahedronGeometry(0.42, 0)), kabuk); tekne.scale.set(1, 0.7, 1.15);
  const kapak = new THREE.Mesh(geo('b_kapak', () => new THREE.IcosahedronGeometry(0.3, 0)), plaka); kapak.position.set(0, 0.16, -0.05); kapak.scale.set(1.1, 0.6, 1.2);
  const kure = new THREE.Mesh(geo('b_kure', () => new THREE.OctahedronGeometry(0.17, 0)), cekirdek); kure.position.set(0, 0.32, -0.06);
  const gozler = new THREE.Mesh(geo('b_goz', () => new THREE.BoxGeometry(0.26, 0.06, 0.05)), cekirdek); gozler.position.set(0, 0.04, 0.47);
  govde.add(tekne, kapak, kure, gozler);
  const bacaklar: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sx = i < 2 ? -1 : 1, sz = i % 2 ? -1 : 1;
    const b = new THREE.Mesh(geo('b_bacak', () => { const g = new THREE.CylinderGeometry(0.035, 0.05, 0.6, 4); g.translate(0, -0.3, 0); return g; }), plaka);
    b.position.set(0.28 * sx, 0.5, 0.18 * sz); b.rotation.z = 0.65 * sx;
    kok.add(b); bacaklar.push(b);
  }
  kok.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  let yuru = Math.random() * 6;
  return {
    kok, malzemeler: [kabuk, plaka, cekirdek], ekstra: [],
    canlandir(dt, e) {
      const hiz = Math.hypot(e.hiz.x, e.hiz.z);
      yuru += dt * (4 + hiz * 3);
      bacaklar.forEach((b, i) => { b.rotation.x = Math.sin(yuru + i * Math.PI * 0.5) * Math.min(1, hiz / 3) * 0.7; });
      govde.position.y = 0.45 + Math.abs(Math.sin(yuru * 2)) * 0.04;
      const f = e.fitil > 0 ? 1 - e.fitil / (e.fitilSure || 0.55) : 0;
      const yan = f > 0 ? (Math.sin(e._t * (18 + f * 40)) > 0 ? 1 : 0.2) : 0.6 + 0.4 * Math.sin(e._t * 3);
      cekirdek.emissive.setRGB(Math.min(1, yan + f), 0.35 * yan + f * 0.4, 0.05);
      govde.scale.setScalar(1 + f * 0.35);
    },
  };
}

function dron(): Kit {
  const kok = new THREE.Group();
  const tekne = lam(0x2f3137), plaka = lam(0x6b5a4a), goz = lam(0x111111, new THREE.Color(1, 0.15, 0.4));
  const govde = new THREE.Mesh(geo('d_govde', () => new THREE.OctahedronGeometry(0.55, 0)), tekne); govde.scale.set(1, 0.7, 1.2);
  const halka = new THREE.Mesh(geo('d_halka', () => new THREE.TorusGeometry(0.75, 0.06, 4, 12)), plaka); halka.rotation.x = Math.PI / 2;
  const g = new THREE.Mesh(geo('d_goz', () => new THREE.IcosahedronGeometry(0.14, 0)), goz); g.position.set(0, 0, 0.62);
  const k1 = new THREE.Mesh(geo('d_kanat', () => new THREE.BoxGeometry(0.08, 0.5, 0.35)), plaka); k1.position.set(0.75, 0, -0.1);
  const k2 = k1.clone(); k2.position.x = -0.75;
  kok.add(govde, halka, g, k1, k2);
  kok.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return {
    kok, malzemeler: [tekne, plaka, goz], ekstra: [],
    canlandir(dt) { halka.rotation.z += dt * 2.5; },
  };
}

export const KITLER = { muhafiz, bocek, dron };
