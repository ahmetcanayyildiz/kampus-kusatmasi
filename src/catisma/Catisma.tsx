// Çatışmayı sahneye bağlayan bileşen: düşman modellerini ve sprite efektlerini yükler, CatismaYoneticisi'ni
// kurar ve her karede çalıştırır. App.tsx içinde <Denetim /> bileşeninden SONRA durmalı: kamera sarsıntısı
// Denetim kamerayı yerleştirdikten sonra eklenir.
// Kare hızı için: modellerin renk parçaları yüklenirken birleştirilir (parcaBirlestir.ts), başlık ekranındayken her düşman
// türü bir kez kurulup gölgelendiricileri derlenir ve efekt dokuları ekran kartına yüklenir; böylece savaş başlarken takılmaz.
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CatismaYoneticisi, type CatismaVarliklari } from './yonetici';
import { parcalariBirlestir } from './parcaBirlestir';
import { GRAFIK, useArayuz } from '../durum';
import type { PixelfxVeri } from './efektler';
import type { DusmanTurAdi } from './dusmanTipleri';

const TABAN = `${import.meta.env.BASE_URL}catisma/`;
const MODELLER: Partial<Record<DusmanTurAdi, string>> = { kosucu: 'mars-runner.glb', goz: 'mars-sentinel.glb', titan: 'mars-titan.glb',
  guvenlikci: 'guvenlik-robotu.glb', cimci: 'cim-bicme.glb', otomat: 'otomat.glb', komutan: 'komutan.glb' };
const SILAHLAR = ['kilic', 'blaster', 'pompali', 'plazma'];
const FX = ['death-ground', 'death-energy', 'parry-clash', 'spawn-warp', 'vurus-camgobegi', 'vurus-turuncu', 'vurus-kritik'];

async function varliklariYukle(): Promise<CatismaVarliklari> {
  const gltf = new GLTFLoader(), doku = new THREE.TextureLoader();
  const v: CatismaVarliklari = { modeller: {}, silahlar: {}, fx: {} };
  await Promise.all([
    ...Object.entries(MODELLER).map(async ([tur, dosya]) => {
      try {
        const g = await gltf.loadAsync(TABAN + 'modeller/' + dosya);
        // Komutan birleştirilmez: koyu odada seçilsin diye her parçası kendi renginden parlar (dusmanlar.ts),
        // renk köşelere taşınınca bu parlama beyaza döner. Tek başına savaştığı için kazancı da küçük.
        if (tur !== 'komutan') parcalariBirlestir(g.scene, g.parser.associations as Map<THREE.Object3D, { nodes?: number }>);
        v.modeller[tur as DusmanTurAdi] = { scene: g.scene, animations: g.animations };
      } catch { console.warn(`Düşman modeli yüklenemedi (${dosya}); kodla çizilen yedek kullanılacak.`); }
    }),
    ...SILAHLAR.map(async (ad) => {
      try { v.silahlar[ad] = (await gltf.loadAsync(`${TABAN}silahlar/${ad}.glb`)).scene; }
      catch { console.warn(`Silah modeli yüklenemedi (${ad}.glb); kodla çizilen yedek kullanılacak.`); }
    }),
    ...FX.map(async (ad) => {
      try {
        const [d, j] = await Promise.all([doku.loadAsync(`${TABAN}fx/${ad}.png`), fetch(`${TABAN}fx/${ad}.json`).then((r) => r.json() as Promise<PixelfxVeri>)]);
        v.fx[ad] = { doku: d, veri: j };
      } catch { console.warn(`Efekt yüklenemedi: ${ad}`); }
    }),
  ]);
  return v;
}

/** Her düşman türünü bir kez kurar ve gölgelendiricilerini derler, efekt dokularını ekran kartına yükler.
 *  Eşzamanlı çalışır: arada kare çizilmez, kurulan düşmanlar hiç görünmez. */
function isit(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, y: CatismaYoneticisi, v: CatismaVarliklari) {
  for (const tur of Object.keys(v.modeller) as DusmanTurAdi[]) y.havuz.hazirla(tur);
  const bekleyen = y.havuz.havuz.filter((e) => !e.aktif);
  for (const e of bekleyen) e.kok.visible = true;
  try { gl.compile(scene, camera); } catch { /* derlenemezse ilk doğuşta derlenir */ }
  for (const e of bekleyen) e.kok.visible = false;
  for (const { doku } of Object.values(v.fx)) gl.initTexture(doku);
}

export function Catisma() {
  const { gl, scene, camera, size, viewport } = useThree();
  const grafik = useArayuz((s) => s.grafik);
  const y = useRef<CatismaYoneticisi | null>(null);
  useEffect(() => {
    let iptal = false;
    varliklariYukle().then((v) => {
      if (iptal) return;
      y.current = new CatismaYoneticisi(scene, camera as THREE.PerspectiveCamera, v);
      y.current.havuz.golgeAyarla(GRAFIK[useArayuz.getState().grafik].dusmanGolgesi);
      isit(gl, scene, camera, y.current, v);
      y.current.ekranYuksekligi(size.height * viewport.dpr);
      (window as unknown as { __oyun?: Record<string, unknown> }).__oyun ??= {};
      (window as unknown as { __oyun: Record<string, unknown> }).__oyun.catisma = y.current;
    });
    return () => { iptal = true; y.current?.dispose(); y.current = null; };
  }, [scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { y.current?.ekranYuksekligi(size.height * viewport.dpr); }, [size.height, viewport.dpr]);
  useEffect(() => { y.current?.havuz.golgeAyarla(GRAFIK[grafik].dusmanGolgesi); }, [grafik]);
  useFrame((_, dt) => { y.current?.guncelle(Math.min(dt, 0.05)); });
  return null;
}
