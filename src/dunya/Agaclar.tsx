import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { alanlar, baslangic, binalar, duvarlar, kapilar, nizamiye, nizamiyeNokta, SINIR, yerBul, yollar, type Yol } from '../veri';
import { istinat, meydanlar, yerY } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import { inisYeri } from '../oyun/acilDurum';
import { gurultu } from './araziGeo';
import { KORIDORLAR } from './Koridor';
import { okuluKurtar } from '../icerik/okuluKurtar';
import { bitkiSekilleri, rastgeleUret, type BitkiTuru } from './agacSekilleri';

const HUCRE = 136;
const YUKARI = new THREE.Vector3(0, 1, 0);
const YONLER = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);

function dikimMaskesi() {
  const boy = SINIR * 2;
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = boy;
  const g = tuval.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, boy, boy);
  g.translate(SINIR, SINIR);
  g.lineJoin = g.lineCap = 'round';
  const ciz = (poly: number[][], kapali: boolean) => {
    g.beginPath();
    for (const [i, [x, z]] of poly.entries()) {
      if (i) g.lineTo(x, z); else g.moveTo(x, z);
    }
    if (kapali) g.closePath();
  };
  const koru = (poly: number[][], kapali: boolean, pay: number) => {
    ciz(poly, kapali);
    if (kapali) g.fill();
    g.lineWidth = pay;
    g.stroke();
  };
  const daire = (x: number, z: number, r: number) => {
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };

  // Çim alanlar serbest kalır. Yol kenarı dikimleri bu alanın yalnızca yol tarafına girebilir.
  g.fillStyle = g.strokeStyle = '#888';
  for (const a of alanlar) if (a.tur === 'cim') koru(a.poly, true, 1.5);

  g.fillStyle = g.strokeStyle = '#fff';
  for (const a of alanlar) {
    if (a.tur !== 'cayir' && a.tur !== 'cim') koru(a.poly, true, 2.2);
  }
  for (const b of binalar) koru(b.poly, true, 4.2);
  for (const y of yollar) koru(y.pts, false, y.gen + (y.tur === 'asfalt' ? 2.5 : 1.4));
  for (const k of KORIDORLAR) koru([k.a, k.b], false, 8.4);
  for (const m of meydanlar) koru(m.poly, true, 2.8);
  for (const d of duvarlar) koru(d.pts, false, 2.1);
  for (const d of istinat) {
    const on = d.map(([x, z]) => [x, z]);
    const arka = d.map(([, , , , x, z]) => [x, z]).reverse();
    koru([...on, ...arka], true, 1.25);
  }

  const kutu = nizamiye.kutu;
  if (kutu) koru([
    nizamiyeNokta(kutu.u0 - 2.6, kutu.v0 - 1.3), nizamiyeNokta(kutu.u1 + 3.6, kutu.v0 - 1.3),
    nizamiyeNokta(kutu.u1 + 3.6, kutu.v1 + 1.3), nizamiyeNokta(kutu.u0 - 2.6, kutu.v1 + 1.3),
  ], true, 2);
  daire(baslangic.x, baslangic.z, 9);
  for (const k of kapilar) daire(k.x, k.z, 7.5);
  daire(inisYeri.merkez.x, inisYeri.merkez.z, 24);
  // Son çekimde hem yolun kenarındaki kamera hem mekiğin tamamı görünür.
  koru([nizamiyeNokta(13.5, -4), nizamiyeNokta(44, -5.2), nizamiyeNokta(54.5, 22)], false, 12);

  const veri = g.getImageData(0, 0, boy, boy).data;
  tuval.width = tuval.height = 1;
  const piksel = (x: number, z: number) => {
    const ix = Math.floor(x + SINIR), iz = Math.floor(z + SINIR);
    return ix >= 0 && iz >= 0 && ix < boy && iz < boy ? veri[(iz * boy + ix) * 4] : 0;
  };
  return (x: number, z: number, cap: number, bakimli: boolean) => {
    const esik = bakimli ? 160 : 82;
    return piksel(x, z) > esik || YONLER.some(([dx, dz]) => piksel(x + dx * cap, z + dz * cap) > esik);
  };
}

/** Yolun gerçek eğrisi boyunca metre ile örnekler, çok kısa parçalarda bile aralık düzenini korur. */
function yolBoyunca(yol: Yol, aralik: number, basla: number, ekle: (x: number, z: number, nx: number, nz: number, mesafe: number) => void) {
  let yolMetresi = 0, siradaki = basla;
  for (let i = 1; i < yol.pts.length; i++) {
    const [ax, az] = yol.pts[i - 1], [bx, bz] = yol.pts[i];
    const dx = bx - ax, dz = bz - az, boy = Math.hypot(dx, dz);
    if (boy < 0.001) continue;
    const bas = yolMetresi;
    yolMetresi += boy;
    while (siradaki < yolMetresi) {
      const t = (siradaki - bas) / boy;
      ekle(ax + dx * t, az + dz * t, -dz / boy, dx / boy, siradaki);
      siradaki += aralik;
    }
  }
}

function cap(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position');
  let enBuyuk = 0;
  for (let i = 0; i < p.count; i++) enBuyuk = Math.max(enBuyuk, p.getX(i) ** 2 + p.getZ(i) ** 2);
  return Math.sqrt(enBuyuk);
}

interface Dikim {
  donus: THREE.Matrix4;
  renk: THREE.Color;
}
interface Bolge {
  ix: number;
  iz: number;
  tur: BitkiTuru;
  dikimler: Dikim[];
}

/** Görevdeki enerji kaynaklarının çevresi boş kalır. */
const KAYNAK_YERLERI = okuluKurtar.kaynaklar.map((k) => yerBul(k.yer));

function yerlesimKur() {
  const sekiller = bitkiSekilleri();
  const yariCap = { cam: Math.max(cap(sekiller.cam.yakin), cap(sekiller.cam.uzak)), mese: Math.max(cap(sekiller.mese.yakin), cap(sekiller.mese.uzak)), cali: Math.max(cap(sekiller.cali.yakin), cap(sekiller.cali.uzak)) };
  const dolu = dikimMaskesi();
  const r = rastgeleUret(20261204);
  const bolgeler = new Map<string, Bolge>();
  const agacKokleri = new Map<string, [x: number, z: number][]>();
  const govdeler: [x: number, z: number, yaricap: number][] = [];
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const dik = (tur: BitkiTuru, x: number, z: number, irilik: number, bakimli: boolean, en = 1, boy = 1, aci = r() * Math.PI * 2) => {
    const zemin = yerY(x, z);
    if (zemin < 1.75 || dolu(x, z, yariCap[tur] * irilik * Math.max(en, 1) + 0.3, bakimli)) return;
    const xEgilim = yerY(x + 1, z) - yerY(x - 1, z), zEgilim = yerY(x, z + 1) - yerY(x, z - 1);
    if (Math.hypot(xEgilim, zEgilim) > (bakimli && tur === 'cali' ? 1.3 : 2.3)) return;
    // dikim yine de sayılır (rastgele dizi değişmesin), yalnızca çizilmez ve çarpmaz
    const kaynakta = KAYNAK_YERLERI.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < (4.5 + (tur === 'cali' ? 0.5 : 3 * irilik)) ** 2);
    if (tur !== 'cali') {
      const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
      const bosluk = (bakimli ? 6.8 : 4.9) * Math.max(0.86, irilik);
      for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
        const komsular = agacKokleri.get(`${ix},${iz}`);
        if (komsular?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < bosluk * bosluk)) return;
      }
      const kok = `${cx},${cz}`;
      if (!agacKokleri.has(kok)) agacKokleri.set(kok, []);
      agacKokleri.get(kok)!.push([x, z]);
      if (!kaynakta && Math.abs(x) < 430 && Math.abs(z) < 430) govdeler.push([x, z, (tur === 'cam' ? 0.25 : 0.33) * irilik]);
    }

    const ix = Math.floor(x / HUCRE), iz = Math.floor(z / HUCRE), anahtar = `${ix},${iz},${tur}`;
    if (!bolgeler.has(anahtar)) bolgeler.set(anahtar, { ix, iz, tur, dikimler: [] });
    q.setFromAxisAngle(YUKARI, aci);
    pos.set(x, zemin - (tur === 'cali' ? 0.08 : 0.18), z);
    s.set(en * irilik, boy * irilik, irilik);
    const ton = 0.80 + 0.32 * r();
    const renk = new THREE.Color().setRGB(ton * (0.89 + r() * 0.22), ton * (0.95 + r() * 0.11), ton * (0.87 + r() * 0.19));
    if (!kaynakta) bolgeler.get(anahtar)!.dikimler.push({ donus: new THREE.Matrix4().compose(pos, q, s), renk });
    return true;
  };

  const nizamiyeDikimi = (tur: BitkiTuru, u: number, vler: number[], irilik: number, en: number, boy: number, aci?: number) => {
    for (const v of vler) {
      const [x, z] = nizamiyeNokta(u, v);
      if (dik(tur, x, z, irilik, true, en, boy, aci)) return;
    }
  };

  // Karşılıklı iki yol kenarı farklı: sağda seyrek sedirler ve kesintili alçak çit,
  // solda Bordo'nun istinat duvarının üstünde yükselen yoğun iğne yapraklılar.
  for (const u of [-53, -44, -35, -25, -10, 17, 28]) {
    const irilik = 0.51 + r() * 0.06;
    nizamiyeDikimi('cam', u, [-10.3, -9.4, -8.5, -8.0, -11.2, -12.8, -14.9, -16.8, -21.7], irilik, 0.91, (0.88 + r() * 0.15) / irilik);
  }
  for (let u = -46; u < -3; u += 1.52) {
    if ((u + 50) % 12 > 9.4) continue;
    nizamiyeDikimi('cali', u, [-9.4, -10, -10.6, -11.2, -11.9, -8.75, -8.1, -12.8, -13.65, -14.3], 0.48 + r() * 0.09, 1.22, 0.87, Math.atan2(-nizamiye.ic[1], nizamiye.ic[0]));
  }
  for (const u of [-53, -43, -33, -23, -13, -6, 1, 8, 16, 24, 32]) {
    const irilik = 0.61 + r() * 0.09;
    nizamiyeDikimi('cam', u, [12.2, 13.6, 15.1, 16.6, 18.5, 19.1, 20.2, 21.6, 23.1, 25.9, 27.8], irilik, 0.94, (0.86 + r() * 0.13) / irilik);
  }

  // DK önündeki yaya kotu ile aşağıdaki cadde arasında kalan yeşil teras.
  for (const [i, x] of [-16, -4, 8, 21, 34, 47, 62, 75, 88].entries()) {
    const tur = i % 3 === 1 ? 'mese' : 'cam';
    for (const z of [43.7, 40.5, 45.4, 47.2, 38.7]) {
      if (dik(tur, x, z, 0.72 + r() * 0.28, true, 0.91, 0.97 + r() * 0.12)) break;
    }
  }

  // Ana yolların kenarında düzensiz aralıklı, alçak çitlerle ayrılan ağaç dizileri.
  for (const yol of yollar) {
    if (yol.tur !== 'asfalt' || yol.gen < 4.6) continue;
    yolBoyunca(yol, 16.8, 7.1 + r() * 8, (x, z, nx, nz) => {
      if (Math.abs(x) > 240 || Math.abs(z) > 220) return;
      for (const yan of [-1, 1]) {
        if (r() > 0.79) continue;
        const ofset = yol.gen / 2 + 5.6 + r() * 1.4;
        const tur = r() > 0.22 ? 'mese' : 'cam';
        dik(tur, x + nx * ofset * yan, z + nz * ofset * yan, 0.69 + r() * 0.27, true, 0.87 + r() * 0.21, 0.91 + r() * 0.18);
      }
    });
    yolBoyunca(yol, 1.95, 5.8, (x, z, nx, nz, m) => {
      if (Math.abs(x) > 228 || Math.abs(z) > 189) return;
      for (const yan of [-1, 1]) {
        if (gurultu(x + yan * 38, z, 52) > 0.47 || (m % 21 > 12 && r() > 0.16)) continue;
        const ofset = yol.gen / 2 + 2.55 + r() * 0.3;
        dik('cali', x + nx * ofset * yan, z + nz * ofset * yan, 0.63 + r() * 0.26, true, 1.16, 0.78 + r() * 0.19, Math.atan2(nx, -nz));
      }
    });
  }

  const kume = (x: number, z: number) => THREE.MathUtils.clamp((gurultu(x, z, 78) * 0.71 + gurultu(x + 300, z - 90, 29) * 0.29 - 0.39) * 3.5 + Math.max(0, x - 185) / 760, 0, 1);
  const orman = (x: number, z: number, cevre: boolean) => {
    const yogunluk = kume(x, z);
    if (r() > (cevre ? 0.08 + yogunluk * 0.72 : 0.17 + yogunluk * 0.57)) return;
    const genisYaprak = r() < (cevre ? 0.22 : 0.30 + gurultu(x - 80, z, 75) * 0.25);
    const irilik = cevre ? 0.80 + r() * 0.72 : 0.67 + r() * 0.63;
    dik(genisYaprak ? 'mese' : 'cam', x, z, irilik, false, 0.86 + r() * 0.25, 0.87 + r() * 0.30);
  };
  for (let i = -421; i < 422; i += 11) for (let j = -421; j < 422; j += 11) {
    orman(i + r() * 10, j + r() * 10, false);
  }
  for (let i = -SINIR; i < SINIR; i += 15) for (let j = -SINIR; j < SINIR; j += 15) {
    const x = i + r() * 14, z = j + r() * 14;
    if (Math.abs(x) >= 430 || Math.abs(z) >= 430) orman(x, z, true);
  }
  for (let i = 0; i < 1100; i++) {
    const aci = r() * Math.PI * 2, uzak = SINIR + 14 + r() ** 2 * 460;
    const x = Math.cos(aci) * uzak * 1.15, z = Math.sin(aci) * uzak * 1.15;
    if (Math.abs(x) >= SINIR || Math.abs(z) >= SINIR) orman(x, z, true);
  }

  // Açık yamaçların arasında tek tük fundalık. Kıyı çizgisi ve açık düzlükler korunur.
  for (let i = 0; i < 860; i++) {
    const x = (r() * 2 - 1) * 292, z = (r() * 2 - 1) * 268;
    if (r() > 0.35 + 0.50 * kume(x, z)) continue;
    dik('cali', x, z, 0.66 + r() * 0.66, false, 0.82 + r() * 0.31, 0.67 + r() * 0.37);
  }

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const aglar = [...bolgeler.values()].map(({ ix, iz, tur, dikimler }) => {
    const ag = new THREE.InstancedMesh(sekiller[tur].uzak, mat, dikimler.length);
    for (let i = 0; i < dikimler.length; i++) {
      ag.setMatrixAt(i, dikimler[i].donus);
      ag.setColorAt(i, dikimler[i].renk);
    }
    ag.instanceMatrix.needsUpdate = true;
    ag.instanceColor!.needsUpdate = true;
    ag.computeBoundingSphere();
    ag.boundingSphere!.radius += 4;
    ag.matrixAutoUpdate = false;
    ag.name = `Bitki · ${tur} ${ix},${iz}`;
    return { ag, tur, yakin: sekiller[tur].yakin, uzak: sekiller[tur].uzak };
  });
  return { aglar, govdeler, mat, sekiller };
}

let carpismaKurulu = false;

export function Agaclar() {
  const { aglar, govdeler, mat, sekiller } = useMemo(yerlesimKur, []);
  const birikim = useRef(1);
  useEffect(() => {
    if (!carpismaKurulu) {
      for (const [x, z, yari] of govdeler) carpisma.ekleDaire(x, z, yari);
      carpismaKurulu = true;
    }
    return () => {
      for (const { ag } of aglar) ag.dispose();
      for (const { yakin, uzak } of Object.values(sekiller)) { yakin.dispose(); uzak.dispose(); }
      mat.dispose();
    };
  }, [aglar, govdeler, mat, sekiller]);

  useFrame(({ camera }, dt) => {
    birikim.current += dt;
    if (birikim.current < 0.24) return;
    birikim.current = 0;
    for (const { ag, tur, yakin, uzak } of aglar) {
      const { center, radius } = ag.boundingSphere!;
      const mesafe = Math.max(0, center.distanceTo(camera.position) - radius * 0.72);
      const sinir = tur === 'cali' ? 53 : 65;
      ag.geometry = mesafe < sinir + (ag.geometry === yakin ? 10 : 0) ? yakin : uzak;
      ag.castShadow = tur !== 'cali' && mesafe < 120;
    }
  });

  return <>{aglar.map(({ ag }) => <primitive key={ag.name} object={ag} />)}</>;
}
