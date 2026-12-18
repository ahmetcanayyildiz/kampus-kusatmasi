// Gökyüzü, sis ve ışık (ikindi güneşi / gece)
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { yerY } from '../arazi';
import { GRAFIK, oyun, useArayuz } from '../durum';
import { kurtarma } from '../oyun/kurtarma';
import { KARARMA_SURESI, patlamaEtkisi } from '../oyun/acilDurum';

const GUNDUZ = {
  ufuk: '#e4ebeb', tepe: '#438ed0', gunes: '#fff1cd', yon: new THREE.Vector3(-0.74, 0.8, 0.44).normalize(),
  isik: '#ffebce', isikGuc: 2.55, gokIsik: '#cee4fc', yerIsik: '#c3b698', ortamGuc: 1.55,
};
const GECE = {
  ufuk: '#22314f', tepe: '#060914', gunes: '#9fb6e6', yon: new THREE.Vector3(0.5, 0.62, -0.42).normalize(),
  isik: '#9db3e6', isikGuc: 0.85, gokIsik: '#5568a0', yerIsik: '#232838', ortamGuc: 0.95,
};
const renkler = (a: typeof GUNDUZ) => ({
  ufuk: new THREE.Color(a.ufuk), tepe: new THREE.Color(a.tepe), gunes: new THREE.Color(a.gunes),
  isik: new THREE.Color(a.isik), gokIsik: new THREE.Color(a.gokIsik), yerIsik: new THREE.Color(a.yerIsik),
});
const ALEV = new THREE.Color('#ff9a4d');
const GR = renkler(GUNDUZ), NR = renkler(GECE);

export function Gok() {
  const yakinda = useArayuz((s) => s.faz === 'oyun' || s.faz === 'inis');
  const grafik = useArayuz((s) => s.grafik);
  const { scene, camera } = useThree();
  const isik = useRef<THREE.DirectionalLight>(null);
  const ortam = useRef<THREE.HemisphereLight>(null);
  const kubbe = useRef<THREE.Mesh>(null);
  const yon = useMemo(() => new THREE.Vector3(), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { ufuk: { value: new THREE.Color() }, tepe: { value: new THREE.Color() }, gunes: { value: new THREE.Color() }, gunesYon: { value: new THREE.Vector3() }, yildiz: { value: 0 }, bulut: { value: 0 }, zaman: { value: 0 } },
        vertexShader: 'varying vec3 vYon; void main(){ vYon = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform vec3 ufuk; uniform vec3 tepe; uniform vec3 gunes; uniform vec3 gunesYon;
          uniform float yildiz; uniform float bulut; uniform float zaman; varying vec3 vYon;
          float karma(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          float gurultu(vec2 p){
            vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(karma(vec3(i,0.)),karma(vec3(i+vec2(1.,0.),0.)),f.x),
              mix(karma(vec3(i+vec2(0.,1.),0.)),karma(vec3(i+vec2(1.,1.),0.)),f.x),f.y);
          }
          void main(){
            vec3 d = normalize(vYon);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 c = mix(ufuk, tepe, pow(h, 0.38));
            if (h > 0.02 && bulut < 1.0) {
              vec2 p = d.xz / (0.14 + h) * vec2(1.6, 2.3) + vec2(zaman * 0.002, 0.0);
              float n = 0.51*gurultu(p) + 0.27*gurultu(p*2.13) + 0.15*gurultu(p*4.37) + 0.07*gurultu(p*9.4);
              float a = smoothstep(0.48,0.71,n) * smoothstep(0.02,0.18,h);
              c = mix(c,vec3(0.94,0.97,1.0)*(0.48+0.64*n),a*(1.0-bulut)*(1.0-smoothstep(0.0,0.6,yildiz)));
            }
            float g = max(dot(d, gunesYon), 0.0);
            c += gunes * (pow(g, 6.0) * 0.28 + pow(g, 60.0) * 0.35 + smoothstep(0.9993, 0.9996, g) * 1.2);
            if (yildiz > 0.0) { vec3 q = floor(d * 240.0); float s = step(0.9965, karma(q)) * smoothstep(0.05, 0.4, d.y); c += vec3(s) * yildiz; }
            if (bulut > 0.0 && d.y > 0.012) {
              vec2 p = d.xz / (0.36 + d.y) * 2.8 + vec2(zaman * 0.027, 0.0);
              float n = gurultu(p) * 0.68 + gurultu(p * 2.23 + 4.1) * 0.32;
              float a = smoothstep(0.33, 0.72, n) * smoothstep(0.012, 0.27, d.y) * bulut;
              vec3 r = mix(vec3(0.056, 0.018, 0.06), vec3(0.005, 0.009, 0.025), h);
              c = mix(c, r * (0.8 + n * 0.35), a * 0.88);
            }
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => {
    scene.fog = new THREE.Fog(GUNDUZ.ufuk, 70, 2300);
    scene.background = new THREE.Color(GUNDUZ.ufuk);
  }, [scene]);

  // gölge alanı: başlıkta bütün kampüs, oyunda oyuncunun çevresi
  useEffect(() => {
    const l = isik.current;
    if (!l) return;
    const yari = yakinda ? 85 : 440;
    const c = l.shadow.camera;
    c.left = -yari; c.right = yari; c.top = yari; c.bottom = -yari; c.near = 10; c.far = 900;
    c.updateProjectionMatrix();
    const boy = GRAFIK[grafik].golge || 512; // 0: gölge kapalı (ışık castShadow almaz)
    l.shadow.mapSize.set(boy, boy);
    l.shadow.map?.dispose();
    (l.shadow as unknown as { map: null }).map = null;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = yakinda ? 0.06 : 0.5;
    sonGolge.current.k = -1; // yeni harita ilk karede çizilsin
  }, [yakinda, grafik]);

  const golgeSayac = useRef(0);
  /** Gölge haritası en son hangi ışık yerinde ve gece oranında çizildi */
  const sonGolge = useRef({ x: NaN, y: NaN, z: NaN, k: -1 });
  useFrame(({ gl }) => {
    kubbe.current?.position.copy(camera.position);
    const l = isik.current, h = ortam.current;
    if (!l || !h) return;
    const { gece } = useArayuz.getState();
    const yas = oyun.acilDurumYasi;
    const k = yas >= 0 && yas < KARARMA_SURESI ? THREE.MathUtils.smoothstep(yas, 0.18, KARARMA_SURESI)
      : kurtarma.finalT >= 0 ? 1 - kurtarma.gunduz : Number(gece);
    const u = mat.uniforms;
    u.ufuk.value.copy(GR.ufuk).lerp(NR.ufuk, k);
    u.tepe.value.copy(GR.tepe).lerp(NR.tepe, k);
    u.gunes.value.copy(GR.gunes).lerp(NR.gunes, k);
    yon.copy(GUNDUZ.yon).lerp(GECE.yon, k).normalize();
    u.gunesYon.value.copy(yon);
    u.yildiz.value = k * 0.55;
    u.bulut.value = yas < 0 || kurtarma.bolum === 'bitti' ? 0 : k * THREE.MathUtils.smoothstep(yas, 0.25, 2.3);
    u.zaman.value = yas;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(u.ufuk.value);
      scene.fog.near = THREE.MathUtils.lerp(70, 40, k); scene.fog.far = THREE.MathUtils.lerp(2300, 1500, k);
    }
    if (scene.background instanceof THREE.Color) scene.background.copy(u.ufuk.value);
    l.color.copy(GR.isik).lerp(NR.isik, k);
    l.intensity = THREE.MathUtils.lerp(GUNDUZ.isikGuc, GECE.isikGuc, k);
    h.color.copy(GR.gokIsik).lerp(NR.gokIsik, k);
    h.groundColor.copy(GR.yerIsik).lerp(NR.yerIsik, k);
    h.intensity = THREE.MathUtils.lerp(GUNDUZ.ortamGuc, GECE.ortamGuc, k);
    // patlamalar çevreyi kısa süre turuncuya boyar (ek ışık kaynağı yok)
    const alev = patlamaEtkisi.isik * k;
    if (alev > 0.01) { h.color.lerp(ALEV, alev * 0.45); h.groundColor.lerp(ALEV, alev * 0.6); h.intensity += alev * 1.1; }
    let fx = 0, fz = 20, fy = 38;
    if (yakinda) {
      const o = oyun.oyuncu;
      fx = Math.round(o.x / 4) * 4; fz = Math.round(o.z / 4) * 4; fy = Math.round(kurtarma.icerde ? o.zy : yerY(fx, fz));
    }
    // Gölge haritası her karede değil, gerektiğinde çizilir (kampüs durağandır):
    // - başlıkta ve giriş uçuşunda 20 karede bir;
    // - oyunda ışık kaydığında ya da gece/gündüz değiştiğinde hemen, yoksa Normal ve Yüksek'te her karede (düşmanlar gölge atar),
    //   Düşük'te 3 karede bir (düşmanların gölgesi haritada değil, altlarındaki yuvarlak gölgededir: src/catisma/dusmanlar.ts).
    gl.shadowMap.autoUpdate = false;
    const sg = sonGolge.current;
    const aralik = !yakinda ? 20 : GRAFIK[useArayuz.getState().grafik].dusmanGolgesi ? 1 : 3;
    if (fx !== sg.x || fy !== sg.y || fz !== sg.z || Math.abs(k - sg.k) > 0.001 || ++golgeSayac.current >= aralik) {
      gl.shadowMap.needsUpdate = true;
      golgeSayac.current = 0; sg.x = fx; sg.y = fy; sg.z = fz; sg.k = k;
    }
    l.target.position.set(fx, fy, fz);
    l.position.set(fx + yon.x * 420, fy + yon.y * 420, fz + yon.z * 420);
    l.target.updateMatrixWorld();
  });

  return (
    <>
      <mesh ref={kubbe} material={mat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[5200, 24, 12]} />
      </mesh>
      <hemisphereLight ref={ortam} />
      <directionalLight ref={isik} castShadow={GRAFIK[grafik].golge > 0} />
    </>
  );
}
