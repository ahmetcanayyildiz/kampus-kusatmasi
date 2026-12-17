import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { oyun } from '../durum';
import { GEMI_AYAKLARI, inisZamani, TEMAS_ANI } from '../oyun/acilDurum';

const MENTESE_Y = -1.04;
const MOTORLAR = [
  [8, -3.025, -3.48, 1.35, 1], [-8, -3.025, -3.48, 1.35, 1],
  [2.1, -2.645, 0.15, 0.68, 0.64], [-2.1, -2.645, 0.15, 0.68, 0.64],
] as const;

type Kesit = [z: number, yariEn: number, tavan: number, alt: number];

/** +Z burnu gösterir. Kesitlerin köşeleri ışığı ayrı ayrı yakalayan paneller oluşturur. */
function kabuk(kesitler: Kesit[]) {
  const konumlar: number[] = [];
  const indisler: number[] = [];
  for (const [z, en, ust, alt] of kesitler) {
    konumlar.push(
      -en * 0.65, ust, z, -en, ust * 0.52, z,
      -en, alt * 0.48, z, -en * 0.65, alt, z,
      en * 0.65, alt, z, en, alt * 0.48, z,
      en, ust * 0.52, z, en * 0.65, ust, z,
    );
  }
  const son = (kesitler.length - 1) * 8;
  for (let halka = 0; halka < son; halka += 8) {
    for (let i = 0; i < 8; i++) {
      const a = halka + i, b = halka + (i + 1) % 8;
      indisler.push(a, b, b + 8, a, b + 8, a + 8);
    }
  }
  for (let i = 1; i < 7; i++) indisler.push(0, i + 1, i, son, son + i, son + i + 1);
  const iskelet = new THREE.BufferGeometry();
  iskelet.setAttribute('position', new THREE.Float32BufferAttribute(konumlar, 3));
  iskelet.setIndex(indisler);
  const geometri = iskelet.toNonIndexed();
  iskelet.dispose();
  geometri.computeVertexNormals();
  return geometri;
}

function levha(en: number, boy: number, derinlik: number, x: number, y: number, z: number, aci = 0) {
  return new THREE.BoxGeometry(en, boy, derinlik).rotateY(aci).translate(x, y, z);
}

type Uc = [number, number, number];
function serit(a: Uc, b: Uc, en: number, kalinlik = en) {
  const yon = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const parca = new THREE.BoxGeometry(en, kalinlik, yon.length());
  parca.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), yon.normalize()));
  return parca.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

// Kanat kenarlarında gökyüzü, gövdenin altında dört motorun soğuk yansıması.
// Renkleri yüzey üzerinde hesaplayarak sahneye dört ayrı ışık eklemekten kaçınırız.
function kaplama(malzeme: THREE.MeshStandardMaterial, itki: THREE.IUniform<number>) {
  malzeme.onBeforeCompile = (s) => {
    s.uniforms.itki = itki;
    s.vertexShader = 'varying vec3 yerel;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n yerel = position;');
    s.fragmentShader = 'varying vec3 yerel; uniform float itki;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float kenar = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
      vec3 p = vec3(abs(yerel.x), yerel.yz);
      vec3 d = p - vec3(8., -3.7, -3.48);
      vec3 e = p - vec3(2.1, -3.1, 0.15);
      float ay = smoothstep(-2.5, 1.8, p.y);
      float m = (1.0 / (1. + dot(d,d)) + 0.55 / (1. + dot(e,e))) * (1. - ay);
      outgoingLight += vec3(0.125,0.26,0.44) * kenar * (0.18 + ay);
      outgoingLight += vec3(0.04,0.52,0.94) * m * (0.08 + itki);
      #include <opaque_fragment>
    `);
  };
}

function birlestir(parcalar: THREE.BufferGeometry[]) {
  const yuzler = parcalar.map((parca) => {
    const yuz = parca.index ? parca.toNonIndexed() : parca;
    yuz.deleteAttribute('uv');
    return yuz;
  });
  const sonuc = mergeGeometries(yuzler)!;
  for (const yuz of yuzler) yuz.dispose();
  for (const parca of parcalar) if (parca.index) parca.dispose();
  return sonuc;
}

function inisTakimiYap() {
  const tabanY = GEMI_AYAKLARI[0].y - MENTESE_Y;
  const kovan = birlestir([
    new THREE.CylinderGeometry(0.37, 0.25, 0.8, 6).translate(0, -0.44, 0),
    new THREE.CylinderGeometry(0.27, 0.21, 0.28, 8).translate(0, -0.93, 0),
    new THREE.CylinderGeometry(0.55, 0.76, 0.24, 6).scale(1, 1, 1.18).translate(0, tabanY + 0.12, 0),
    new THREE.CylinderGeometry(0.23, 0.30, 0.23, 8).translate(0, -1.90, 0),
  ]);
  const mil = birlestir([
    new THREE.CylinderGeometry(0.13, 0.15, 1.04, 8).translate(0, -1.42, 0),
    new THREE.CylinderGeometry(0.21, 0.21, 0.12, 8).rotateZ(Math.PI / 2).translate(-0.34, -0.04, 0),
    new THREE.CylinderGeometry(0.21, 0.21, 0.12, 8).rotateZ(Math.PI / 2).translate(0.34, -0.04, 0),
    levha(0.14, 0.64, 0.16, -0.23, -0.55, 0.26),
    levha(0.14, 0.64, 0.16, 0.23, -0.55, 0.26),
  ]);
  const adet = GEMI_AYAKLARI.length;
  const govde = new THREE.InstancedMesh(kovan, new THREE.MeshStandardMaterial({ color: '#303745', metalness: 0.32, roughness: 0.71, emissive: '#253850', emissiveIntensity: 0.64 }), adet);
  const piston = new THREE.InstancedMesh(mil, new THREE.MeshStandardMaterial({ color: '#b8c3cd', metalness: 0.32, roughness: 0.43, emissive: '#8badcb', emissiveIntensity: 0.65 }), adet);
  govde.frustumCulled = piston.frustumCulled = false;
  govde.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  piston.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const parca = new THREE.Object3D();
  const gecikmeler = [0.1, 0.19, 0];
  let sonYas = -1;
  function guncelle(yas: number) {
    const t = THREE.MathUtils.clamp(yas, 3.4, 5.5);
    if (t === sonYas) return;
    sonYas = t;
    for (let i = 0; i < adet; i++) {
      const { x, z } = GEMI_AYAKLARI[i];
      const gecikme = gecikmeler[i];
      const aciklik = THREE.MathUtils.smootherstep(t, 3.4 + gecikme, 5.27 + gecikme);
      parca.position.set(x, THREE.MathUtils.lerp(0.21, MENTESE_Y, aciklik), z);
      parca.rotation.x = (z > 0 ? -1 : 1) * 1.49 * (1 - aciklik);
      parca.updateMatrix();
      govde.setMatrixAt(i, parca.matrix);
      piston.setMatrixAt(i, parca.matrix);
    }
    govde.instanceMatrix.needsUpdate = piston.instanceMatrix.needsUpdate = true;
  }
  guncelle(0);
  return { govde, piston, guncelle };
}

function motorHuzmeleriYap() {
  // Kamera hizalı dört levha tek çizimde, gerçek derinlik testiyle çizilir.
  const konum: number[] = [], koseler: number[] = [], boyutlar: number[] = [], indis: number[] = [];
  for (const [x, y, z, en, boy] of MOTORLAR) {
    const i = konum.length / 3;
    konum.push(x, y, z, x, y, z, x, y, z, x, y, z);
    koseler.push(-1, 0, 1, 0, -1, 1, 1, 1);
    boyutlar.push(en, boy, en, boy, en, boy, en, boy);
    indis.push(i, i + 2, i + 1, i + 2, i + 3, i + 1);
  }
  const geometri = new THREE.BufferGeometry();
  geometri.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
  geometri.setAttribute('kose', new THREE.Float32BufferAttribute(koseler, 2));
  geometri.setAttribute('boyut', new THREE.Float32BufferAttribute(boyutlar, 2));
  geometri.setIndex(indis);
  const malzeme = new THREE.ShaderMaterial({
    uniforms: { guc: { value: 0 }, zaman: { value: 0 }, uzunluk: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec2 kose;
      attribute vec2 boyut;
      uniform float uzunluk;
      varying vec2 yer;
      varying float faz;
      void main() {
        yer = kose;
        faz = position.x * 0.7 + position.z;
        vec3 taban = (modelViewMatrix * vec4(position, 1.0)).xyz;
        vec3 eksen = normalize(mat3(modelViewMatrix) * vec3(0.0, -1.0, 0.0));
        vec3 yan = cross(eksen, normalize(-taban + vec3(0.00001)));
        yan = length(yan) > 0.001 ? normalize(yan) : vec3(1.0, 0.0, 0.0);
        vec3 p = taban + eksen * kose.y * uzunluk * boyut.y + yan * kose.x * boyut.x;
        gl_Position = projectionMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float guc;
      uniform float zaman;
      varying vec2 yer;
      varying float faz;
      void main() {
        float mesafe = yer.y;
        float sal = sin(mesafe * 18.0 - zaman * 15.0 + faz) * mesafe * 0.08;
        float genislik = (0.90 - mesafe * 0.40) * (0.95 + 0.05 * sin(mesafe * 13.0 - zaman * 9.0 + faz));
        float yan = abs(yer.x + sal) / genislik;
        float dis = 1.0 - smoothstep(0.22, 1.0, yan);
        float ic = 1.0 - smoothstep(0.04, 0.45, yan);
        float boy = (1.0 - smoothstep(0.08, 1.0, mesafe)) * (0.90 + 0.10 * sin(mesafe * 27.0 - zaman * 14.0 + faz));
        vec3 renk = mix(vec3(0.025, 0.29, 1.0), vec3(0.79, 0.94, 1.0), ic * (1.0 - mesafe * 0.55));
        gl_FragColor = vec4(renk, guc * boy * (0.39 * dis + 0.58 * ic));
        #include <colorspace_fragment>
      }`,
  });
  const ag = new THREE.Mesh(geometri, malzeme);
  ag.frustumCulled = false;
  ag.renderOrder = 20;
  return ag;
}

function gemiYap() {
  const grup = new THREE.Group();
  const anaGovde = [kabuk([[-11.5, 3.6, 0.35, -0.62], [-7, 6.1, 1.45, -1.2], [-1.5, 6.6, 2.25, -1.6], [4.8, 4.75, 1.7, -1.05], [9.8, 2.55, 0.67, -0.6], [13, 0.52, 0.2, -0.18]])];
  const zirh = [kabuk([[-6.5, 2.2, 2.14, 0.48], [-2.1, 2.8, 3.05, 0.58], [2.1, 2.25, 3.3, 0.85], [7.9, 1.37, 1.71, 0.63], [9.2, 0.55, 1.18, 0.37]])];
  const koyu = [kabuk([[-8.4, 2.6, -0.15, -1.9], [-4.9, 3.25, 0.47, -2.45], [1.4, 3.1, 0.46, -2.3], [5.9, 1.7, 0.48, -1.5], [8.1, 0.64, 0.4, -0.7]])];
  for (const { x, z } of GEMI_AYAKLARI) {
    koyu.push(new THREE.CylinderGeometry(0.53, 0.44, 0.59, 6).scale(1, 1, 1.45).translate(x, MENTESE_Y + 0.18, z));
  }
  const cam = [kabuk([[1.4, 2.28, 3.1, 0.12], [3.1, 2.24, 3.03, -0.37], [6.6, 1.63, 2.2, -0.36], [7.9, 1.29, 1.63, -0.12]]).translate(0, 0.06, 0)];
  const isiklar: THREE.BufferGeometry[] = [];
  const ledler: THREE.BufferGeometry[] = [];
  const sari: THREE.BufferGeometry[] = [];
  for (const taraf of [-1, 1]) {
    // Kesintili seyir ışıkları, kokpit çerçevesi ve kanatların ön kenarları.
    const s = taraf;
    zirh.push(
      serit([s * 4.75, 0.38, 4.79], [s * 2.54, 0.13, 9.8], 0.19, 0.42),
      serit([s * 2.54, 0.13, 9.8], [s * 0.51, 0.02, 13], 0.17, 0.19),
      serit([s * 6.6, 0.4, -1.5], [s * 4.75, 0.38, 4.79], 0.18, 0.45),
      serit([s * 7.5, -0.19, 2.12], [s * 11.46, -0.19, 1.57], 0.24, 0.32),
      serit([s * 11.46, -0.19, 1.57], [s * 14.33, -0.19, -1.46], 0.21, 0.31),
      serit([s * 14.33, -0.19, -1.46], [s * 15.82, -0.19, -5.88], 0.19, 0.22),
    );
    koyu.push(
      serit([s * 1.49, 3.17, 3.1], [s * 2.27, 1.4, 3.1], 0.14),
      serit([s * 1.49, 3.17, 3.1], [0, 3.17, 3.1], 0.14),
      serit([s * 1.51, 3.14, 3.1], [s * 1.06, 2.29, 6.6], 0.11),
      serit([s * 1.06, 2.29, 6.6], [s * 1.67, 1.04, 6.6], 0.14),
    );
    sari.push(
      serit([s * 2.62, 0.12, 9.8], [s * 1.32, 0.06, 11.89], 0.085, 0.09),
      serit([s * 14.47, -0.19, -1.6], [s * 15.13, -0.19, -3.56], 0.14, 0.11),
      levha(0.28, 0.21, 0.5, s * 15.8, -0.12, -5.88, -s * 0.45),
    );
    isiklar.push(
      serit([s * 6.38, 0.4, -0.3], [s * 5.87, 0.39, 1.45], 0.11, 0.13),
      serit([s * 4.48, 0.36, 5.74], [s * 3.62, 0.24, 7.69], 0.14, 0.13),
      serit([s * 8.12, -0.2, 2.15], [s * 10.85, -0.2, 1.77], 0.19, 0.11),
    );
    for (let i = 0; i < 4; i++) {
      const x = s * (3.54 - 0.06 * i);
      koyu.push(levha(1.13, 0.15, 0.29, x, 2.04 - 0.086 * i, -3 - i * 0.59));
    }
    anaGovde.push(kabuk([[-9.8, 1.65, 0.35, -0.39], [-6.7, 3.85, 0.64, -0.67], [-2.1, 4.42, 0.82, -0.65], [1.9, 3.18, 0.48, -0.48], [4, 0.46, 0.12, -0.12]])
      .rotateY(-taraf * 0.45).translate(taraf * 9.4, -0.15, -1.5));
    zirh.push(kabuk([[-9.9, 0.72, 0.14, -0.28], [-6.8, 1.4, 0.57, -0.46], [-2.5, 1.26, 0.72, -0.29], [1.4, 0.24, 0.18, -0.12]])
      .rotateY(-taraf * 0.48).translate(taraf * 11.75, 0.43, -2.1));
    koyu.push(
      kabuk([[-8.7, 1.66, 0.58, -0.92], [-6.3, 2.24, 1.14, -1.29], [-1, 2, 1.25, -1.21], [2.9, 1.25, 0.42, -0.67], [4.6, 0.42, 0.17, -0.16]])
        .rotateY(-taraf * 0.14).translate(taraf * 8.1, -1.2, -2.07),
      new THREE.CylinderGeometry(1.03, 1.48, 0.42, 12).translate(taraf * 8, -2.65, -3.48),
      new THREE.CylinderGeometry(0.78, 1.1, 0.34, 12).translate(taraf * 2.1, -2.38, 0.15),
    );
    isiklar.push(
      new THREE.CylinderGeometry(0.74, 1.045, 0.1, 12).translate(taraf * 8, -2.89, -3.48),
      new THREE.CylinderGeometry(0.48, 0.76, 0.09, 12).translate(taraf * 2.1, -2.59, 0.15),
      levha(0.14, 0.09, 2.55, taraf * 3.47, -1.43, 1.15, -taraf * 0.14),
      levha(0.1, 0.09, 1.92, taraf * 3.18, -1.08, 5.45, -taraf * 0.23),
    );
    ledler.push(
      new THREE.CylinderGeometry(0.42, 0.58, 0.1, 12).translate(taraf * 8, -2.95, -3.48),
      levha(0.38, 0.12, 0.36, taraf * 13.15, -0.62, -5.6, taraf * 0.43),
      levha(0.38, 0.12, 0.25, taraf * 12.88, -0.62, -5.02, taraf * 0.43),
    );
    for (let i = 0; i < 5; i++) {
      koyu.push(levha(0.15, 0.27, 1.14, taraf * (4.55 + i * 0.31), -0.77, -4.65 + i * 0.28, taraf * 0.5));
      isiklar.push(levha(0.15, 0.12, 0.26, taraf * (5.72 - i * 0.072), -0.29, -1.62 + i * 0.68, taraf * 0.12));
    }
  }

  const motor = new THREE.MeshBasicMaterial({ color: '#49d6ff', toneMapped: false });
  const motorCekirdegi = new THREE.MeshBasicMaterial({ color: '#d8f7ff', toneMapped: false });
  const itki = { value: 0 };
  const parcalar: [THREE.BufferGeometry[], THREE.Material][] = [
    [anaGovde, new THREE.MeshStandardMaterial({ color: '#52647f', roughness: 0.68, metalness: 0.38, emissive: '#283957', emissiveIntensity: 0.38 })],
    [zirh, new THREE.MeshStandardMaterial({ color: '#bccbd4', roughness: 0.52, metalness: 0.32, emissive: '#8092aa', emissiveIntensity: 0.38 })],
    [koyu, new THREE.MeshStandardMaterial({ color: '#162131', roughness: 0.74, metalness: 0.2, emissive: '#111c2b', emissiveIntensity: 0.36 })],
    [cam, new THREE.MeshStandardMaterial({ color: '#214455', roughness: 0.18, metalness: 0.48, emissive: '#2d8fa2', emissiveIntensity: 0.42 })],
    [isiklar, motor],
    [ledler, motorCekirdegi],
    [sari, new THREE.MeshBasicMaterial({ color: '#ffac4d', toneMapped: false })],
  ];
  for (const [geometriler, malzeme] of parcalar) {
    if (malzeme instanceof THREE.MeshStandardMaterial) kaplama(malzeme, itki);
    grup.add(new THREE.Mesh(birlestir(geometriler), malzeme));
  }

  // Nozul ağzının parıltısı huzmelerden kısa ve daha yoğundur.
  const pariltiGeometri = birlestir([-1, 1].map((taraf) => new THREE.PlaneGeometry(5.6, 5.6)
    .rotateX(Math.PI / 2).translate(taraf * 8, -3.02, -3.48)));
  const pariltiUvs = new Float32Array(pariltiGeometri.getAttribute('position').count * 2);
  const konum = pariltiGeometri.getAttribute('position');
  for (let i = 0; i < konum.count; i++) {
    pariltiUvs[2 * i] = (Math.abs(konum.getX(i)) - 8) / 2.8;
    pariltiUvs[2 * i + 1] = (konum.getZ(i) + 3.48) / 2.8;
  }
  pariltiGeometri.setAttribute('uv', new THREE.BufferAttribute(pariltiUvs, 2));
  const parilti = new THREE.ShaderMaterial({
    uniforms: { guc: { value: 0.8 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `varying vec2 yer; void main() { yer = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 yer; uniform float guc;
      void main() {
        float a = 1.0 - smoothstep(0.10, 1.0, length(yer));
        gl_FragColor = vec4(0.08, 0.57, 1.0, guc * a * a);
        #include <colorspace_fragment>
      }`,
  });
  const pariltiAg = new THREE.Mesh(pariltiGeometri, parilti);
  const ayaklar = inisTakimiYap();
  const huzmeler = motorHuzmeleriYap();
  grup.add(ayaklar.govde, ayaklar.piston, pariltiAg, huzmeler);
  return { grup, pariltiAg, parilti, motor, motorCekirdegi, ayaklar, huzmeler, itki };
}

export function UzayGemisi({ gemininKonumu }: { gemininKonumu: (hedef: THREE.Group) => boolean }) {
  const gemi = useMemo(gemiYap, []);
  const tasiyici = useRef<THREE.Group>(null);
  useEffect(() => () => {
    gemi.grup.traverse((nesne) => {
      if (nesne instanceof THREE.InstancedMesh) nesne.dispose();
      if (!(nesne instanceof THREE.Mesh)) return;
      const ag = nesne as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      ag.geometry.dispose();
      ag.material.dispose();
    });
  }, [gemi]);
  useFrame(() => {
    const grup = tasiyici.current;
    if (!grup) return;
    const t = inisZamani(); // saldırı turunda eksi: ayaklar kapalı, motorlar orta güçte
    grup.visible = oyun.acilDurumYasi >= 0 && gemininKonumu(grup);
    if (!grup.visible) return;
    gemi.ayaklar.guncelle(t);
    const fren = THREE.MathUtils.smootherstep(t, 2.9, 4.82);
    const alcalma = THREE.MathUtils.smootherstep(t, 5.5, TEMAS_ANI);
    const kalanGuc = 1 - THREE.MathUtils.smoothstep(t, TEMAS_ANI, TEMAS_ANI + 1.1);
    const dalga = 0.95 + 0.04 * Math.sin(t * 7.4) + 0.01 * Math.sin(t * 20.1);
    const guc = (0.46 + 0.54 * fren) * kalanGuc * dalga;
    gemi.itki.value = guc;
    const u = gemi.huzmeler.material.uniforms;
    gemi.huzmeler.visible = gemi.pariltiAg.visible = guc > 0.004;
    u.guc.value = guc;
    u.zaman.value = t;
    u.uzunluk.value = THREE.MathUtils.lerp(4.8 + 5.6 * fren, 1.08, alcalma) * (0.52 + 0.48 * kalanGuc);
    gemi.parilti.uniforms.guc.value = guc * 0.91;
    gemi.motor.color.setRGB(0.032 + 0.10 * guc, 0.13 + 0.49 * guc, 0.26 + 0.74 * guc);
    gemi.motorCekirdegi.color.setRGB(0.10 + 0.77 * guc, 0.28 + 0.63 * guc, 0.47 + 0.53 * guc);
  });
  return <group ref={tasiyici} visible={false}><primitive object={gemi.grup} /></group>;
}

type YanginKonumu = { x: number; y: number; z: number; boyut: number; gecikme: number };

const kivilcimGlsl = `
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p * vec2(1.55, 0.84));
  float a = 1.0 - smoothstep(0.12, 0.93, d);
  vec3 renk = mix(vec3(1.0, 0.18, 0.012), vec3(1.0, 0.82, 0.38), a);
  gl_FragColor = vec4(renk, a * a * tanecik.y);
`;

const alevGlsl = `
  vec2 p = vec2(gl_PointCoord.x * 2.0 - 1.0, 1.0 - gl_PointCoord.y);
  float tohum = tanecik.z * 7.0;
  float sal = sin(p.y * 7.0 + tohum - zaman * 6.0) * p.y * 0.35;
  float kivrim = sin(p.y * 16.0 + tohum + zaman * -9.0 + p.x * 4.0) * 0.085;
  float govde = abs(p.x - sal + kivrim) / max(0.16, 0.59 - 0.46 * p.y);
  float taban = smoothstep(0.01, 0.19, p.y);
  float uc = 1.0 - smoothstep(0.55, 0.99, p.y + 0.05 * sin(tohum + p.x * 12.0 - zaman * 8.0));
  float a = (1.0 - smoothstep(0.24, 0.93, govde)) * taban * uc;
  float sicaklik = (1.0 - smoothstep(0.03, 0.72, govde)) * (1.0 - smoothstep(0.22, 0.78, p.y));
  vec3 renk = mix(vec3(1.0, 0.075, 0.006), vec3(1.0, 0.49, 0.028), a);
  renk = mix(renk, vec3(1.0, 0.86, 0.38), sicaklik);
  gl_FragColor = vec4(renk, a * tanecik.y);
`;

const dumanGlsl = `
  vec2 p = (gl_PointCoord * 2.0 - 1.0) * vec2(1.0, 0.91);
  float tohum = tanecik.z * 12.0;
  float girinti = sin(p.x * 11.0 + p.y * 5.0 + tohum + zaman * 0.64) * sin(p.y * 13.0 - p.x * 3.0 + tohum) * 0.065;
  float yogunluk = 1.0 - smoothstep(0.24, 0.98, length(p) + girinti);
  float acik = yogunluk * (0.75 + 0.25 * sin(p.x * 13.0 + p.y * 9.0 + tohum));
  vec3 renk = mix(vec3(0.047, 0.055, 0.078), vec3(0.013, 0.018, 0.029), acik);
  renk += vec3(0.073, 0.020, 0.004) * (1.0 - tanecik.w) * gl_PointCoord.y;
  gl_FragColor = vec4(renk, yogunluk * yogunluk * tanecik.y);
`;

function katmanYap(adet: number, konumAdedi: number, parcaGlsl: string, sira: number) {
  const konumlar = new Float32Array(adet * konumAdedi * 3);
  const veriler = new Float32Array(adet * konumAdedi * 4);
  const yer = new THREE.BufferAttribute(konumlar, 3).setUsage(THREE.DynamicDrawUsage);
  const veri = new THREE.BufferAttribute(veriler, 4).setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', yer);
  geo.setAttribute('parcacik', veri);
  const malzeme = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { zaman: { value: 0 }, ekran: { value: 1 } }]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float ekran;
      attribute vec4 parcacik;
      varying vec4 tanecik;
      void main() {
        tanecik = parcacik;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(parcacik.x * ekran / max(1.0, -mvPosition.z), 1.0, 144.0);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float zaman;
      varying vec4 tanecik;
      void main() {
        if (tanecik.y < 0.003) discard;
        ${parcaGlsl}
        if (gl_FragColor.a < 0.004) discard;
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const noktalar = new THREE.Points(geo, malzeme);
  noktalar.frustumCulled = false;
  noktalar.renderOrder = sira;
  return { adet, konumlar, veriler, yer, veri, geo, malzeme, noktalar };
}

function kesir(n: number) { return n - Math.floor(n); }

export function KampusYanginlari({ konumlar, yas, guc }: { konumlar: readonly YanginKonumu[]; yas: () => number; guc: () => number }) {
  const konumAdedi = konumlar.length;
  const katmanlar = useMemo(() => [
    katmanYap(11, konumAdedi, dumanGlsl, 21),
    katmanYap(13, konumAdedi, alevGlsl, 22),
    katmanYap(21, konumAdedi, kivilcimGlsl, 23),
  ], [konumAdedi]);
  useEffect(() => () => {
    for (const katman of katmanlar) {
      katman.geo.dispose();
      katman.malzeme.dispose();
    }
  }, [katmanlar]);

  useFrame(({ camera, gl, size }) => {
    const g = guc(), t = g > 0 ? yas() : -1;
    const ekran = size.height * gl.getPixelRatio() * (camera as THREE.PerspectiveCamera).projectionMatrix.elements[5] * 0.5;
    for (let tur = 0; tur < katmanlar.length; tur++) {
      const { adet, konumlar: yerler, veriler, yer, veri, malzeme, noktalar } = katmanlar[tur];
      noktalar.visible = t >= 0;
      if (t < 0) continue;
      malzeme.uniforms.zaman.value = t;
      malzeme.uniforms.ekran.value = ekran;
      for (let j = 0; j < konumAdedi; j++) {
        const { x, y, z, boyut, gecikme } = konumlar[j];
        const yas = t - gecikme;
        const dogus = THREE.MathUtils.smoothstep(yas, 0, tur === 0 ? 2.9 : 1.3);
        for (let i = 0; i < adet; i++) {
          const a = (j * adet + i) * 3, b = (j * adet + i) * 4;
          const s = kesir(0.61803399 * i + 0.2854 * j + 0.1041 * tur);
          const s2 = kesir(0.2763932 * i + 0.3819 * j + 0.3271 * tur);
          const aci = s * Math.PI * 2;
          const p = kesir(yas * (tur === 0 ? 0.11 + s2 * 0.048 : tur === 1 ? 0.69 + s2 * 0.34 : 0.36 + s2 * 0.2) + s);
          let ox: number, oy: number, oz: number, genislik: number, alfa: number;
          if (tur === 0) {
            ox = p * p * 6.2 + Math.cos(aci + p * 1.5) * (0.32 + p * 2.85);
            oy = 2.2 + p * (13.9 + 3.4 * s2) * (0.4 + 0.6 * dogus);
            oz = p * 1.4 + Math.sin(aci) * (0.18 + p * 2.35);
            genislik = 2.8 + p * (5.6 + s * 2.1);
            alfa = 0.84 * Math.sin(Math.PI * p) * (1.0 - p * 0.4);
          } else if (tur === 1) {
            ox = Math.cos(aci + p) * (0.3 + 1.25 * s2) + Math.sin(p * 5.4 + s * 3.2) * 0.21;
            oy = 0.58 + p * (2.33 + 1.24 * s2);
            oz = Math.sin(aci) * (0.3 + 1.4 * s2);
            genislik = (2.0 + s * 1.8) * (1.0 - 0.63 * p);
            alfa = 0.94 * (1.0 - p * p) * THREE.MathUtils.smoothstep(p, 0, 0.09);
          } else {
            ox = Math.cos(aci) * (0.42 + p * 2.5) + p * p * 1.2;
            oy = 0.65 + p * (3.9 + 4.9 * s2);
            oz = Math.sin(aci) * (0.36 + p * 2.53);
            genislik = (0.11 + 0.16 * s2) * (1.0 - 0.44 * p);
            alfa = (0.95 - 0.87 * p) * (0.78 + 0.22 * Math.sin(yas * 8.8 + i));
          }
          yerler[a] = x + ox * boyut;
          yerler[a + 1] = y + oy * boyut;
          yerler[a + 2] = z + oz * boyut;
          veriler[b] = genislik * boyut * (0.43 + 0.57 * dogus);
          veriler[b + 1] = alfa * dogus * g;
          veriler[b + 2] = s;
          veriler[b + 3] = p;
        }
      }
      yer.needsUpdate = veri.needsUpdate = true;
    }
  });

  return <>{katmanlar.map(({ noktalar }, i) => <primitive object={noktalar} key={i} visible={false} />)}</>;
}
