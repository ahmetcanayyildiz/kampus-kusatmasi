// Mekiğin saldırısı: plazma mermileri, ana ışın, patlamalar (tek çizim), cephedeki yanıklar ve motor izi.
// Patlamaların bütün taneleri baştan hazırdır; köşe gölgelendiricisi yerlerini saatten hesaplar, işlemci her kare bir şey yazmaz.
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { yuk } from '../arazi';
import { oyun } from '../durum';
import { gemiDonusu, gemiKonumu, INIS_SURESI, SALDIRI_SURESI } from '../oyun/acilDurum';
import { ISIN, isabetler, isinUcu, mermiler, type Isabet } from '../oyun/saldiri';

const { smoothstep } = THREE.MathUtils;
// 0 alev topu · 1 duman · 2 kıvılcım · 3 parlama · 4 moloz
const TANE = [[0, 13], [1, 10], [2, 14], [3, 1], [4, 12]] as const;
const YERCEKIMI = 13;

/** Verilen isabetlerin patlamaları; `zaman` ve `ekran` uniform'larını çağıran yazar. */
export function patlamaYap(isabetler: readonly Isabet[]) {
  const n = isabetler.length * TANE.reduce((a, [, k]) => a + k, 0);
  const yer = new Float32Array(n * 3), hiz = new Float32Array(n * 3), veri = new Float32Array(n * 4), tohumlar = new Float32Array(n);
  let h = 99, i = 0;
  const r = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (const p of isabetler) for (const [tur, adet] of TANE) for (let k = 0; k < adet; k++, i++) {
    const b = p.boyut, a = r() * Math.PI * 2, y = r() * 2 - 1, d = Math.sqrt(1 - y * y);
    let v = [0, 5.5, 2.6, 17, 0, 12][tur + 1] * (0.5 + r() * 0.8) * b;
    if (tur === 3) v = 0;
    // duvardan dışarı, çatıdan yukarı saçılır
    const duvar = p.nx || p.nz ? 1 : 0;
    yer.set([p.x + p.nx * 0.6 * b, p.y, p.z + p.nz * 0.6 * b], i * 3);
    hiz.set([Math.cos(a) * d * v + p.nx * v * 0.9, Math.abs(y) * v * (duvar ? 0.55 : 1) + (tur === 1 ? 3.2 : tur === 4 ? 4 : 1), Math.sin(a) * d * v + p.nz * v * 0.9], i * 3);
    let sure = [0.75 + r() * 0.5, 2.6 + r() * 1.9, 0.6 + r() * 0.8, 0.2, 0][tur] * (0.8 + b * 0.25);
    if (tur === 4) {
      // moloz yere değince kaybolur
      const vy = hiz[i * 3 + 1], dus = Math.max(0.5, p.y - yuk(p.x + p.nx * 8, p.z + p.nz * 8));
      sure = Math.min(4, (vy + Math.sqrt(vy * vy + 2 * YERCEKIMI * dus)) / YERCEKIMI);
    }
    veri.set([p.t + (tur === 0 ? r() * 0.12 : tur === 1 ? 0.1 + r() * 0.5 : 0), sure, [3.6, 5.2, 0.34, 17, 0.75][tur] * (0.6 + r() * 0.7) * b, tur], i * 4);
    tohumlar[i] = r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(yer, 3));
  geo.setAttribute('hiz', new THREE.BufferAttribute(hiz, 3));
  geo.setAttribute('veri', new THREE.BufferAttribute(veri, 4));
  geo.setAttribute('tohum', new THREE.BufferAttribute(tohumlar, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    // önceden çarpılmış alfa: ateş ışık ekler, duman arkayı örter; hepsi tek çizimde
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { zaman: { value: 0 }, ekran: { value: 1 } },
    vertexShader: `
      attribute vec3 hiz; attribute vec4 veri; attribute float tohum;
      uniform float zaman; uniform float ekran;
      varying vec3 v; // tür, yaş oranı, tohum
      void main() {
        float yas = zaman - veri.x, p = yas / veri.y, tur = veri.w;
        v = vec3(tur, p, tohum);
        if (p < 0.0 || p > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        vec3 k = position;
        if (tur > 3.5) k += hiz * yas - vec3(0.0, ${(YERCEKIMI / 2).toFixed(1)} * yas * yas, 0.0);
        else if (tur > 1.5 && tur < 2.5) k += hiz * yas * (1.0 - 0.25 * p) - vec3(0.0, 4.5 * yas * yas, 0.0);
        else { float s = tur < 0.5 ? 3.4 : 1.3; k += hiz * (1.0 - exp(-s * yas)) / s; k += vec3(1.1, tur < 0.5 ? 1.2 : 2.4, 0.5) * yas; }
        vec4 m = modelViewMatrix * vec4(k, 1.0);
        gl_Position = projectionMatrix * m;
        // derinlik kameraya doğru kaydırılır: alev topu duvarın ve çatının içinde kesilmesin
        vec4 on = projectionMatrix * vec4(m.xyz * (1.0 - min(0.5, veri.z * 0.8 / max(1.0, -m.z))), 1.0);
        if (tur < 3.5) gl_Position.z = on.z / on.w * gl_Position.w;
        float boy = veri.z * (tur < 0.5 ? 0.45 + 0.9 * sqrt(p) : tur < 1.5 ? 0.5 + 1.2 * p : tur > 2.5 && tur < 3.5 ? 0.6 + 0.6 * p : 1.0);
        gl_PointSize = clamp(boy * ekran / max(1.0, -m.z), 1.0, 460.0);
      }`,
    fragmentShader: `
      varying vec3 v;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float tur = v.x, p = v.y, s = v.z * 12.0, sondur = 1.0 - p;
        float d = length(q), girinti = sin(q.x * 7.0 + s) * sin(q.y * 8.0 - s * 1.7) * 0.16 + sin(q.x * 15.0 - s) * sin(q.y * 13.0 + s) * 0.07;
        vec3 r; float guc, ort; // renk, katkı, örtme
        if (tur < 0.5) {
          float a = (1.0 - smoothstep(0.3, 0.95, d + girinti)) * sondur;
          float sicak = clamp((1.0 - d) * 1.5 - p * 1.25 + 0.25, 0.0, 1.0);
          r = mix(vec3(0.55, 0.06, 0.01), vec3(1.0, 0.42, 0.05), smoothstep(0.0, 0.5, sicak));
          r = mix(r, vec3(1.0, 0.93, 0.66), smoothstep(0.5, 1.0, sicak));
          guc = a; ort = a * (0.35 + 0.5 * p);
        } else if (tur < 1.5) {
          float a = (1.0 - smoothstep(0.2, 0.98, d + girinti)) * smoothstep(0.0, 0.12, p) * sondur * 0.62;
          r = mix(vec3(0.03, 0.026, 0.028), vec3(0.007, 0.008, 0.012), 0.5 + 0.5 * q.y) + vec3(0.5, 0.12, 0.015) * max(0.0, 0.4 - p) * (1.0 - d);
          guc = ort = a;
        } else if (tur < 2.5) {
          float a = (1.0 - smoothstep(0.1, 1.0, d)) * sondur;
          r = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.9, 0.6), sondur); guc = a * 1.5; ort = 0.0;
        } else if (tur < 3.5) {
          float a = exp(-3.4 * d) * (1.0 - smoothstep(0.6, 1.0, d)) * sondur;
          r = vec3(1.0, 0.74, 0.42); guc = a * 1.15; ort = 0.0;
        } else {
          float w = p * 14.0 + s; vec2 u = mat2(cos(w), -sin(w), sin(w), cos(w)) * q;
          if (max(abs(u.x) * (1.1 + v.z), abs(u.y) * 1.5) > 0.8) discard;
          r = mix(vec3(0.17, 0.06, 0.045), vec3(0.24, 0.22, 0.21), step(0.5, v.z)) * (u.y > 0.0 ? 1.0 : 0.6) + vec3(0.9, 0.25, 0.03) * max(0.0, 0.35 - p);
          guc = ort = 1.0;
        }
        if (guc < 0.004) discard;
        gl_FragColor = vec4(r, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * guc, ort);
      }`,
  });
  const n2 = new THREE.Points(geo, mat);
  n2.frustumCulled = false; n2.renderOrder = 24; n2.visible = false;
  return n2;
}

/** Cephedeki delikler: kararmış duvar, kor kenar. Sahneden sonra da kalır. */
function yanikYap() {
  const duvardakiler = isabetler.filter((p) => p.nx || p.nz);
  const yer: number[] = [], uv: number[] = [], an: number[] = [], indis: number[] = [];
  duvardakiler.forEach((p, i) => {
    const r = 2.9 * p.boyut, tx = p.nz, tz = -p.nx;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      yer.push(p.x + p.nx * 0.16 + tx * a * r, p.y + b * r, p.z + p.nz * 0.16 + tz * a * r);
      uv.push(a, b); an.push(p.t, i * 1.7);
    }
    indis.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('an', new THREE.Float32BufferAttribute(an, 2));
  geo.setIndex(indis);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { zaman: { value: 0 } },
    vertexShader: 'attribute vec2 an; varying vec2 q; varying vec2 v; void main(){ q = uv; v = an; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float zaman; varying vec2 q; varying vec2 v;
      float kar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float gur(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kar(i), kar(i + vec2(1.0, 0.0)), f.x), mix(kar(i + vec2(0.0, 1.0)), kar(i + 1.0), f.x), f.y); }
      void main() {
        float yas = zaman - v.x;
        if (yas < 0.0) discard;
        vec2 w = q * vec2(1.0, 0.86 + 0.2 * sin(v.y)) + v.y * 3.7;
        float d = length(q * vec2(0.9, 1.0 + 0.25 * sin(v.y * 2.0))) + 0.5 * (gur(w * 2.3) - 0.5) + 0.26 * (gur(w * 5.7) - 0.5) + 0.12 * (gur(w * 13.0) - 0.5);
        float delik = 1.0 - smoothstep(0.36, 0.42, d), is = (1.0 - smoothstep(0.35, 0.95, d)) * (1.0 - smoothstep(0.75, 1.0, max(abs(q.x), abs(q.y))));
        float kor = smoothstep(0.33, 0.41, d) * (1.0 - smoothstep(0.41, 0.47, d)) * (0.35 + gur(w * 9.0));
        float nabiz = (0.35 + 0.65 * exp(-yas * 0.25)) * (0.8 + 0.2 * sin(yas * 5.0 + w.x * 6.0));
        vec3 r = mix(vec3(0.012, 0.01, 0.012), vec3(0.004), delik) + vec3(1.0, 0.27, 0.03) * kor * nabiz + vec3(0.5, 0.11, 0.01) * delik * nabiz * 0.6 * gur(w * 4.0 + yas * 0.3);
        gl_FragColor = vec4(r, max(max(delik, is * 0.86), kor));
        #include <colorspace_fragment>
      }`,
  });
  const ag = new THREE.Mesh(geo, mat);
  ag.renderOrder = 12; ag.frustumCulled = false; ag.visible = false;
  return ag;
}

const ek = (renk: string, opacity: number) => new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const Y = new THREE.Vector3(0, 1, 0);

export function SaldiriEfektleri() {
  const s = useMemo(() => {
    const grup = new THREE.Group();
    const patlama = patlamaYap(isabetler), yanik = yanikYap();
    const silindir = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), damla = new THREE.SphereGeometry(1, 8, 6);
    const govde = new THREE.InstancedMesh(damla, ek('#f0ffe0', 1), mermiler.length), hale = new THREE.InstancedMesh(damla, ek('#5dff3a', 0.42), mermiler.length);
    const isinIc = new THREE.Mesh(silindir, ek('#f3ffe6', 0.95)), isinDis = new THREE.Mesh(silindir, ek('#63ff3d', 0.34)), isinHale = new THREE.Mesh(silindir, ek('#3fe02a', 0.13));
    const namlu = new THREE.Mesh(damla, ek('#b9ff8a', 0.8)), uc = new THREE.Mesh(damla, ek('#d8ff9a', 0.7));
    // arka motorların izi: sivrilen iki alev, geminin arkasına uzanır
    const alev = new THREE.ConeGeometry(1, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
    const motor = new THREE.Group();
    for (const [x, r, b, m] of [[-2, 0.9, 15, ek('#3f9dff', 0.5)], [2, 0.9, 15, ek('#3f9dff', 0.5)], [-2, 0.42, 9, ek('#e6f6ff', 0.9)], [2, 0.42, 9, ek('#e6f6ff', 0.9)]] as const) {
      const a = new THREE.Mesh(alev, m); a.position.set(x, -0.15, -11.3); a.scale.set(r, r, b); a.userData.boy = b; motor.add(a);
    }
    for (const o of [govde, hale]) { o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    grup.add(govde, hale, isinIc, isinDis, isinHale, namlu, uc, motor);
    grup.traverse((o) => { o.frustumCulled = false; o.renderOrder = 25; });
    grup.visible = false;
    return { grup, patlama, yanik, govde, hale, isinlar: [isinIc, isinDis, isinHale], namlu, uc, motor, silindir, damla, alev };
  }, []);
  useEffect(() => () => {
    s.patlama.geometry.dispose(); s.patlama.material.dispose(); s.yanik.geometry.dispose(); s.yanik.material.dispose();
    s.silindir.dispose(); s.damla.dispose(); s.alev.dispose(); s.govde.dispose(); s.hale.dispose();
  }, [s]);
  const g = useMemo(() => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), b: new THREE.Vector3(), o: new THREE.Object3D() }), []);

  useFrame(({ gl, size, camera }) => {
    const t = oyun.acilDurumYasi;
    s.yanik.visible = t >= 0;
    s.grup.visible = t >= 0 && t < SALDIRI_SURESI + 4;
    s.patlama.visible = t >= 0 && t < INIS_SURESI;
    if (t < 0) return;
    s.yanik.material.uniforms.zaman.value = t;
    if (s.patlama.visible) {
      s.patlama.material.uniforms.zaman.value = t;
      s.patlama.material.uniforms.ekran.value = size.height * gl.getPixelRatio() * camera.projectionMatrix.elements[5] * 0.5;
    }
    if (!s.grup.visible) return;
    // mermiler
    const { p, d, b, o } = g;
    let n = 0;
    for (const m of mermiler) {
      if (t < m.t || t > m.varis) continue;
      const k = (t - m.t) / (m.varis - m.t);
      o.position.lerpVectors(m.a, m.b, k);
      o.quaternion.setFromUnitVectors(Y, d.subVectors(m.b, m.a).normalize());
      o.scale.set(0.2, 3.4, 0.2); o.updateMatrix(); s.govde.setMatrixAt(n, o.matrix);
      o.scale.set(0.72, 5.2, 0.72); o.updateMatrix(); s.hale.setMatrixAt(n++, o.matrix);
    }
    s.govde.count = s.hale.count = n;
    if (n) s.govde.instanceMatrix.needsUpdate = s.hale.instanceMatrix.needsUpdate = true;
    // ana ışın: önce namluda dolar, sonra çatıları tarar
    const dolum = smoothstep(t, ISIN.bas - 0.8, ISIN.bas), acik = t >= ISIN.bas && t <= ISIN.son;
    const guc = acik ? smoothstep(t, ISIN.bas, ISIN.bas + 0.08) * (1 - smoothstep(t, ISIN.son - 0.15, ISIN.son)) : 0;
    p.set(0, -2.4, 5.5).applyEuler(gemiDonusu).add(gemiKonumu);
    s.namlu.visible = dolum > 0 && t < ISIN.son;
    s.namlu.position.copy(p); s.namlu.scale.setScalar((0.4 + 1.5 * dolum) * (0.9 + 0.1 * Math.sin(t * 60)));
    s.uc.visible = guc > 0;
    for (const i of s.isinlar) i.visible = guc > 0;
    if (guc > 0) {
      isinUcu(t, b);
      const boy = d.subVectors(b, p).length(), titre = 0.88 + 0.12 * Math.sin(t * 71) * Math.sin(t * 43);
      s.uc.position.copy(b); s.uc.scale.setScalar(2.6 * guc * titre);
      s.isinlar.forEach((i, k) => {
        i.position.copy(p).addScaledVector(d, 0.5);
        i.quaternion.setFromUnitVectors(Y, o.position.copy(d).divideScalar(boy));
        const r = [0.3, 0.85, 2.1][k] * guc * titre;
        i.scale.set(r, boy, r);
      });
    }
    // motor izi: hızlıyken uzun, inişte söner
    const itki = 1 - smoothstep(t, SALDIRI_SURESI - 0.5, SALDIRI_SURESI + 3);
    s.motor.visible = itki > 0.01;
    s.motor.position.copy(gemiKonumu); s.motor.rotation.copy(gemiDonusu);
    s.motor.children.forEach((a, i) => { a.scale.z = a.userData.boy * itki * (0.9 + 0.1 * Math.sin(t * 47 + i * 2)); });
  });

  return <><primitive object={s.grup} /><primitive object={s.patlama} /><primitive object={s.yanik} /></>;
}
