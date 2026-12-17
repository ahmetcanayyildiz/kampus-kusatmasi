// Çatışmayı sahneye bağlayan bileşen: düşman modellerini ve sprite efektlerini yükler, CatismaYoneticisi'ni
// kurar ve her karede çalıştırır. App.tsx içinde <Denetim /> bileşeninden SONRA durmalı: kamera sarsıntısı
// Denetim kamerayı yerleştirdikten sonra eklenir.
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CatismaYoneticisi, type CatismaVarliklari } from './yonetici';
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

export function Catisma() {
  const { scene, camera, size, viewport } = useThree();
  const y = useRef<CatismaYoneticisi | null>(null);
  useEffect(() => {
    let iptal = false;
    varliklariYukle().then((v) => {
      if (iptal) return;
      y.current = new CatismaYoneticisi(scene, camera as THREE.PerspectiveCamera, v);
      y.current.ekranYuksekligi(size.height * viewport.dpr);
      (window as unknown as { __oyun?: Record<string, unknown> }).__oyun ??= {};
      (window as unknown as { __oyun: Record<string, unknown> }).__oyun.catisma = y.current;
    });
    return () => { iptal = true; y.current?.dispose(); y.current = null; };
  }, [scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { y.current?.ekranYuksekligi(size.height * viewport.dpr); }, [size.height, viewport.dpr]);
  useFrame((_, dt) => { y.current?.guncelle(Math.min(dt, 0.05)); });
  return null;
}
