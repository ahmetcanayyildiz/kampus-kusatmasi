// "Okulu Kurtar" görevinin dış sahnesi: üç enerji kaynağı, mekiğe giden ışınları, mekiğin kalkanı, rampası ve patlaması.
// Durum src/oyun/kurtarma.ts'ten okunur; burası yalnızca çizer.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { oyun } from '../durum';
import { FINAL, gemiNokta, kaynaklar, kurtarma, RAMPA, useKurtarma } from '../oyun/kurtarma';
import { inisYeri } from '../oyun/acilDurum';
import { Isaret } from '../oyun/Gorevler';
import type { Isabet } from '../oyun/saldiri';
import { patlamaYap } from './SaldiriEfektleri';

const { damp, smoothstep } = THREE.MathUtils;

export function birlestir(l: THREE.BufferGeometry[]) {
  const d = l.map((g) => { const y = g.index ? g.toNonIndexed() : g; y.deleteAttribute('uv'); return y; });
  const s = mergeGeometries(d)!;
  for (const g of [...l, ...d]) g.dispose();
  return s;
}

const KALKAN_V = `varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`;
/** Enerji kalkanı: kenarda parlak, içte petek çizgili; guc azalınca delik deşik söner. */
export const kalkanMat = (renk: string, olcek: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { renk: { value: new THREE.Color(renk) }, guc: { value: 1 }, t: { value: 0 } },
  vertexShader: KALKAN_V,
  fragmentShader: `uniform vec3 renk; uniform float guc; uniform float t; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    float petek(vec2 p){ p *= ${olcek.toFixed(1)}; vec2 r = vec2(1.0, 1.732), h = r * 0.5; vec2 a = mod(p, r) - h, b = mod(p - h, r) - h; vec2 g = dot(a,a) < dot(b,b) ? a : b; g = abs(g); return max(dot(g, normalize(r)), g.x); }
    float kar(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){
      vec3 n = normalize(vP);
      vec2 q = vec2(atan(n.z, n.x) * 1.9, n.y * 2.4);
      float cizgi = smoothstep(0.43, 0.5, petek(q));
      float kenar = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      float serit = smoothstep(0.9, 1.0, sin(n.y * 9.0 - t * 2.2));
      float delik = step(kar(n * 14.0 + 40.0), guc * 1.15 + 0.02);
      float a = (0.05 + kenar * 0.6 + cizgi * (0.16 + 0.3 * serit)) * (0.55 + 0.45 * guc) * delik * smoothstep(0.0, 0.08, guc);
      a *= guc < 0.95 ? 0.85 + 0.15 * sin(t * 23.0) : 1.0;
      gl_FragColor = vec4(renk, a);
    }`,
});

/** Direğin parçaları (metre, taban y=0) */
function direkGeo() {
  const koyu: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(1.15, 1.5, 0.5, 6).translate(0, 0.1, 0), new THREE.CylinderGeometry(0.75, 1.1, 0.35, 6).translate(0, 0.5, 0)];
  const kirik: THREE.BufferGeometry[] = [], ust: THREE.BufferGeometry[] = [], isik: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, kol = (l: THREE.BufferGeometry[], h: number, egim: number, r: number, y: number, boy: number) =>
      l.push(new THREE.CylinderGeometry(r * 0.55, r, boy, 5).rotateZ(egim).translate(h, y, 0).rotateY(a));
    // pençe: dışa açılıp yukarıda içe kapanır
    kol(koyu, 1.15, -0.42, 0.24, 1.1, 1.6);
    kol(ust, 1.32, 0.12, 0.19, 2.6, 1.8);
    kol(ust, 0.86, 0.52, 0.14, 4.1, 1.7);
    kirik.push(new THREE.CylinderGeometry(0.05, 0.2, 0.7, 4).rotateZ(-0.7).translate(1.55, 1.8, 0).rotateY(a + 0.2));
    isik.push(new THREE.BoxGeometry(0.07, 1.2, 0.12).rotateZ(0.12).translate(1.14, 2.6, 0).rotateY(a), new THREE.BoxGeometry(0.1, 0.1, 0.9).translate(1.33, 0.2, 0).rotateY(a + Math.PI / 3));
  }
  ust.push(new THREE.CylinderGeometry(0.3, 0.42, 0.7, 6).translate(0, 5.1, 0), new THREE.ConeGeometry(0.22, 1.5, 6).translate(0, 6.2, 0));
  isik.push(new THREE.TorusGeometry(0.52, 0.06, 5, 12).rotateX(Math.PI / 2).translate(0, 5.1, 0), new THREE.OctahedronGeometry(0.2).translate(0, 7.05, 0));
  return { koyu: birlestir([...koyu, ...kirik]), ust: birlestir(ust), isik: birlestir(isik), oz: new THREE.OctahedronGeometry(0.78).scale(1, 1.75, 1) };
}
const ISIN_V = 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const isinMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, guc: { value: 1 } }, vertexShader: ISIN_V,
  fragmentShader: `uniform float t; uniform float guc; varying vec2 v;
    void main(){ float akis = smoothstep(0.62, 1.0, sin(v.x * 70.0 - t * 9.0)); gl_FragColor = vec4(mix(vec3(0.25, 1.0, 0.35), vec3(0.85, 1.0, 0.8), akis), (0.3 + 0.7 * akis) * guc * smoothstep(0.0, 0.02, v.x)); }`,
});

function Kaynaklar() {
  const s = useMemo(() => {
    const g = direkGeo();
    const koyu = new THREE.MeshLambertMaterial({ color: '#39324a', emissive: '#120d20', flatShading: true });
    const kalkanGeo = new THREE.SphereGeometry(1, 28, 18);
    const tepe = gemiNokta(0, 3.2, 0);
    const kok = new THREE.Group();
    const l = kaynaklar.map((k) => {
      const grup = new THREE.Group();
      grup.position.set(k.x, k.y, k.z);
      const isikMat = new THREE.MeshBasicMaterial({ color: '#7dff5c', toneMapped: false }), ozMat = new THREE.MeshBasicMaterial({ color: '#c8ffb4', toneMapped: false });
      const taban = new THREE.Mesh(g.koyu, koyu), ust = new THREE.Mesh(g.ust, koyu), isik = new THREE.Mesh(g.isik, isikMat), oz = new THREE.Mesh(g.oz, ozMat);
      taban.castShadow = ust.castShadow = true;
      oz.position.y = 2.5;
      const kalkan = new THREE.Mesh(kalkanGeo, kalkanMat('#8dff6a', 5));
      kalkan.position.y = 2.7; kalkan.scale.set(2.3, 3.6, 2.3); kalkan.renderOrder = 5;
      grup.add(taban, ust, isik, oz, kalkan);
      // direğin tepesinden mekiğe kavis çizen ışın: binaların üstünden geçer
      const a = new THREE.Vector3(k.x, k.y + 7, k.z), o = a.clone().lerp(tepe, 0.5);
      o.y = Math.max(a.y, tepe.y) + 46;
      const isin = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, o, tepe), 60, 0.26, 5), isinMat());
      isin.frustumCulled = false; isin.renderOrder = 6;
      kok.add(grup, isin);
      return { k, grup, ust, isik, oz, isikMat, ozMat, kalkan, isin };
    });
    kok.visible = false;
    return { kok, l, g, koyu, kalkanGeo };
  }, []);
  useEffect(() => () => {
    for (const x of Object.values(s.g)) x.dispose();
    s.koyu.dispose(); s.kalkanGeo.dispose();
    for (const x of s.l) { x.isikMat.dispose(); x.ozMat.dispose(); x.kalkan.material.dispose(); x.isin.geometry.dispose(); x.isin.material.dispose(); }
  }, [s]);
  useFrame(() => {
    s.kok.visible = kurtarma.bolum !== 'yok';
    if (!s.kok.visible) return;
    const t = oyun.zaman;
    for (const x of s.l) {
      const { k } = x, canli = !k.kirik;
      x.ust.visible = x.isik.visible = x.oz.visible = canli;
      x.kalkan.visible = canli && k.kalkan > 0.02;
      x.isin.visible = canli;
      if (!canli) continue;
      // canı azaldıkça titrer ve kızarır
      const zarar = 1 - k.can, n = 1 + Math.sin(t * (4 + zarar * 22)) * (0.05 + zarar * 0.1);
      x.oz.rotation.y = t * (0.8 + zarar * 5); x.oz.scale.setScalar(n);
      x.oz.position.y = 2.5 + Math.sin(t * 1.7) * 0.12;
      x.ozMat.color.setRGB(0.6 + zarar * 0.4, 1 - zarar * 0.55, 0.5 - zarar * 0.3);
      x.isikMat.color.setRGB(0.25 + zarar * 0.75, 1 - zarar * 0.6, 0.2);
      const u = x.kalkan.material.uniforms;
      u.guc.value = k.kalkan; u.t.value = t;
      x.isin.material.uniforms.t.value = t;
      x.isin.material.uniforms.guc.value = 0.8 * n;
    }
  });
  return <primitive object={s.kok} />;
}

/** Mekiğin kalkanı, inen rampası ve finaldeki patlaması */
function Mekik() {
  const s = useMemo(() => {
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), kalkanMat('#62ff8a', 3));
    kubbe.position.copy(inisYeri.merkez); kubbe.scale.set(18.4, 11, 18.4); kubbe.renderOrder = 7;
    const ust = gemiNokta(0, -0.75, -10.4), alt = RAMPA.clone().setY(RAMPA.y + 0.06), boy = ust.distanceTo(alt);
    const rampa = new THREE.Group();
    rampa.position.copy(ust); rampa.lookAt(alt);
    const koyu = new THREE.MeshLambertMaterial({ color: '#4a5a72', emissive: '#1a2436', flatShading: true }), isik = new THREE.MeshBasicMaterial({ color: '#8dffc0', toneMapped: false });
    const levha = new THREE.Mesh(birlestir([new THREE.BoxGeometry(3.2, 0.16, boy).translate(0, 0, boy / 2), ...[0, 1, 2, 3, 4, 5].map((i) => new THREE.BoxGeometry(2.6, 0.06, 0.12).translate(0, 0.1, (boy * (i + 0.5)) / 6))]), koyu);
    const seritler = new THREE.Mesh(birlestir([-1.55, 1.55].map((x) => new THREE.BoxGeometry(0.1, 0.1, boy).translate(x, 0.12, boy / 2))), isik);
    const kapi = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5).translate(0, 0.35, -0.1), new THREE.MeshBasicMaterial({ color: '#e6fff0', toneMapped: false, side: THREE.DoubleSide }));
    rampa.add(levha, seritler, kapi);
    const m = inisYeri.merkez, liste: Isabet[] = [];
    // önce gövdede küçük patlamalar, sonra büyük olan
    let h = 7;
    const r = () => ((h = (h * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < 9; i++) liste.push({ t: FINAL.patla - 0.9 + i * 0.1, x: m.x + r() * 8, y: m.y + r() * 1.5, z: m.z + r() * 8, nx: 0, nz: 0, boyut: 1.1 });
    for (const [t, x, y, z, b] of [[0, 0, 1, 0, 4.2], [0.08, 5, 0, 4, 3.2], [0.14, -6, 0, -3, 3.2], [0.5, 2, 4, -5, 3], [0.9, -3, 5, 4, 2.6], [1.4, 1, 3, 1, 2.4]]) liste.push({ t: FINAL.patla + t, x: m.x + x, y: m.y + y, z: m.z + z, nx: 0, nz: 0, boyut: b });
    const patlama = patlamaYap(liste);
    kubbe.visible = rampa.visible = false;
    return { kubbe, rampa, patlama, kapi };
  }, []);
  const acilma = useRef(0);
  useEffect(() => () => {
    for (const o of [s.kubbe, s.patlama]) { o.geometry.dispose(); o.material.dispose(); }
    s.rampa.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }, [s]);
  useFrame(({ gl, size, camera }, dt) => {
    const K = kurtarma;
    s.kubbe.visible = K.bolum !== 'yok' && !K.gemiYok && K.kalkan > 0.01;
    s.kubbe.material.uniforms.guc.value = K.kalkan; s.kubbe.material.uniforms.t.value = oyun.zaman;
    const acik = (K.bolum === 'mekik' || K.bolum === 'final') && !K.gemiYok;
    acilma.current = damp(acilma.current, acik ? 1 : 0, 2.2, dt);
    s.rampa.visible = acik;
    if (acik) s.rampa.scale.z = Math.max(0.02, acilma.current);
    const t = K.finalT;
    s.patlama.visible = t > FINAL.patla - 1 && t < FINAL.patla + 8;
    if (s.patlama.visible) {
      const u = s.patlama.material.uniforms;
      u.zaman.value = t;
      u.ekran.value = size.height * gl.getPixelRatio() * camera.projectionMatrix.elements[5] * 0.5;
    }
  });
  return <><primitive object={s.kubbe} /><primitive object={s.rampa} /><primitive object={s.patlama} /></>;
}

/** Sıradaki hedefin ışık huzmesi */
function Hedef() {
  const bolum = useKurtarma((s) => s.bolum), no = useKurtarma((s) => s.kaynak);
  const ref = useRef<THREE.Group>(null);
  const k = bolum === 'kaynak' ? kaynaklar[no] : null;
  useFrame(() => {
    // yakındayken huzme görüşü kapatmasın
    if (ref.current) ref.current.visible = !k || smoothstep(Math.hypot(oyun.oyuncu.x - k.x, oyun.oyuncu.z - k.z), 24, 26) > 0.5;
  });
  if (k) return <group ref={ref}><Isaret nokta={[k.x, k.z]} renk="#9dff5a" huzme /></group>;
  if (bolum === 'mekik') return <Isaret nokta={[RAMPA.x, RAMPA.z]} renk="#7dffc0" huzme />;
  return null;
}

export function EnerjiKaynaklari() {
  return <><Kaynaklar /><Mekik /><Hedef /></>;
}
