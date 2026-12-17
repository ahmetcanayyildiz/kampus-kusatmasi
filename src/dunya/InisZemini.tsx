import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { yerY, yuk } from '../arazi';
import { inisYeri, inisZamani, TEMAS_ANI } from '../oyun/acilDurum';

const { merkez, egim } = inisYeri;
const { smoothstep } = THREE.MathUtils;
const TOZ_ADEDI = 140;

/** Temas gölgesi ve motor ışığı eğimli arazi ile yol yüzeyini izler. */
function zeminYap() {
  const geo = new THREE.PlaneGeometry(36, 32, 60, 54);
  geo.rotateX(-Math.PI / 2).rotateY(egim.y);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = merkez.x + p.getX(i), z = merkez.z + p.getZ(i);
    p.setY(i, Math.max(yerY(x, z), yuk(x, z)) + 0.065);
  }
  return geo;
}

const zeminVs = `
  varying vec2 yer;
  void main() {
    yer = (uv - 0.5) * vec2(36.0, -32.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const zeminFs = `
  varying vec2 yer;
  uniform float itki;
  uniform float golge;
  void main() {
    float r = length((yer + vec2(0., 1.7)) / vec2(16., 14.));
    float a = (1.0 - smoothstep(0.28, 1., r)) * golge;
    vec2 p = vec2(abs(yer.x), yer.y);
    float m = length(p - vec2(8., -3.48));
    float n = length(p - vec2(2.1, 0.15));
    float isik = (exp(-0.075 * m * m) + 0.6 * exp(-0.13 * n * n)) * itki;
    vec3 renk = mix(vec3(0.001,0.002,0.006), vec3(0.12,0.65,1.), isik);
    gl_FragColor = vec4(renk, max(a, isik));
    #include <colorspace_fragment>
  }`;

// Aynı çizimde motorların kaldırdığı ince toz ile temas anındaki basınç dalgası.
function tozYap() {
  const geo = new THREE.BufferGeometry();
  const yer = new THREE.BufferAttribute(new Float32Array(TOZ_ADEDI * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const boyut = new THREE.BufferAttribute(new Float32Array(TOZ_ADEDI * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', yer);
  geo.setAttribute('boyut', boyut);
  const salimlar = Array.from({ length: TOZ_ADEDI }, (_, i) => {
    const dalga = i >= 90;
    const tohum = (i * 0.75487767) % 1;
    const aci = i * 2.39996;
    const motor = new THREE.Vector3(i % 2 ? 8 : -8, -2.99, -3.48).applyEuler(egim).add(merkez);
    const bas = dalga ? TEMAS_ANI + tohum * 0.1 : 4.9 + 2.43 * tohum;
    const uzaklik = (dalga ? 14 : 9) + 6 * ((i * 0.4181) % 1);
    return { bas, sure: 1.15 + (i * 0.243) % 1, motor, dx: Math.cos(aci) * uzaklik, dz: Math.sin(aci) * uzaklik, tohum, dalga };
  });
  return { geo, yer, boyut, salimlar };
}

const tozVs = `
  attribute vec3 boyut;
  uniform float ekran;
  varying vec2 veri;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * p;
    gl_PointSize = clamp(ekran * boyut.x / max(0.1, -p.z), 1., 220.);
    veri = boyut.yz;
  }`;

const tozFs = `
  varying vec2 veri;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    p.y *= 1.45;
    float sis = 1. - smoothstep(0.04, 0.99, dot(p,p) + sin(10. * p.x + veri.y) * sin(8. * p.y) * 0.07);
    vec3 renk = mix(vec3(0.13, 0.10, 0.11), vec3(0.26, 0.45, 0.62), veri.y);
    gl_FragColor = vec4(renk, sis * sis * veri.x);
    #include <colorspace_fragment>
  }`;

export function InisZemini() {
  const zemin = useMemo(zeminYap, []);
  const toz = useMemo(tozYap, []);
  const iz = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const bulut = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const isik = useMemo(() => ({ golge: { value: 0 }, itki: { value: 0 } }), []);
  const tozIsik = useMemo(() => ({ ekran: { value: 0 } }), []);

  useFrame(({ gl, size, camera }) => {
    const t = inisZamani();
    iz.current!.visible = t >= 4;
    bulut.current!.visible = t >= 4.9 && t < TEMAS_ANI + 2.3;
    if (t < 4) return;
    const zeminIsigi = iz.current!.material.uniforms;
    zeminIsigi.golge.value = 0.67 * smoothstep(t, 4.3, TEMAS_ANI);
    zeminIsigi.itki.value = smoothstep(t, 4, 6.8) * (1 - smoothstep(t, TEMAS_ANI, TEMAS_ANI + 1.1));
    if (!bulut.current!.visible) return;
    bulut.current!.material.uniforms.ekran.value = size.height * gl.getPixelRatio() * camera.projectionMatrix.elements[5] / 2;
    for (let i = 0; i < TOZ_ADEDI; i++) {
      const s = toz.salimlar[i];
      const p = (t - s.bas) / s.sure;
      if (p <= 0 || p >= 1) {
        toz.boyut.setXYZ(i, 0, 0, 0);
        continue;
      }
      const yol = 1 - (1 - p) ** 2;
      const x = s.motor.x + yol * s.dx, z = s.motor.z + yol * s.dz;
      const h = Math.sin(Math.PI * p);
      toz.yer.setXYZ(i, x, yuk(x, z) + 0.25 + h * (0.3 + s.tohum), z);
      const alfa = h * (s.dalga ? 0.36 : 0.25) * smoothstep(t, 4.9, 6.4);
      toz.boyut.setXYZ(i, 1.75 + p * 5.2 + s.tohum * 1.9, alfa, (1 - p) * zeminIsigi.itki.value);
    }
    toz.yer.needsUpdate = toz.boyut.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={iz} geometry={zemin} position={[merkez.x, 0, merkez.z]} renderOrder={10} visible={false}>
        <shaderMaterial uniforms={isik} vertexShader={zeminVs} fragmentShader={zeminFs} transparent depthWrite={false}
          polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
      </mesh>
      <points ref={bulut} geometry={toz.geo} frustumCulled={false} renderOrder={23} visible={false}>
        <shaderMaterial uniforms={tozIsik} vertexShader={tozVs} fragmentShader={tozFs} transparent depthWrite={false} />
      </points>
    </>
  );
}
