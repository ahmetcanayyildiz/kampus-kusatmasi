import { Mekanlar } from './ic/Mekan';
import * as gecis from './ic/gecis';
import * as yerlesim from './ic/yerlesim';
import { katKur } from './ic/kat';
import { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Dunya } from './dunya/Dunya';
import { Agaclar } from './dunya/Agaclar';
import { Gok } from './dunya/Gok';
import { HataSiniri, Nizamiye } from './dunya/Nizamiye';
import { Afisler } from './dunya/Afisler';
import { AcilDurum } from './dunya/AcilDurum';
import { MekikIci } from './dunya/MekikIci';
import * as kurtarma from './oyun/kurtarma';
import * as gorevMuzigi from './oyun/gorevMuzigi';
import { TelefonEli } from './oyun/TelefonEli';
import { Denetim, GOZ_ACISI } from './oyun/Denetim';
import { Gorevler } from './oyun/Gorevler';
import { FotoKaydet } from './oyun/FotoKaydet';
import { OtomatikGrafik, grafikElleSecildi } from './oyun/otomatikGrafik';
import { Catisma } from './catisma/Catisma';
import { GRAFIK, oyun, useArayuz } from './durum';
import { Arayuz } from './arayuz/Arayuz';
import * as veri from './veri';
import * as arazi from './arazi';
import { carpisma } from './oyun/carpisma';

/** Duraklatılmışken pencere boyu ya da grafik ayarı değişirse tuval silinir: aynı kare bir kez yeniden çizilir. */
function DurakKaresi() {
  const { gl, scene, camera, size, viewport } = useThree();
  useEffect(() => { if (useArayuz.getState().durdu) gl.render(scene, camera); }, [gl, scene, camera, size, viewport.dpr]);
  return null;
}

export default function App() {
  const durdu = useArayuz((s) => s.durdu);
  const dis=gecis.useIc(s=>!s.plan||s.plan.zemin);
  const grafik = useArayuz((s) => s.grafik);
  const mekikte = kurtarma.useKurtarma((s) => s.icerde); // komutan savaşı: kampüs çizilmez, gök ve ışık kalır
  useEffect(() => {
    // test ve hata ayıklama için
    (window as unknown as Record<string, unknown>).__oyun = {
      oyun, ic: {...gecis,...yerlesim,katKur}, arayuz: useArayuz, veri, arazi, carpisma, kurtarma, gorevMuzigi,
      otomatikGrafigiKapat: grafikElleSecildi,
      isinla: (x: number, z: number, bakX?: number, bakZ?: number) => {
        gecis.sifirla();
        Object.assign(oyun.oyuncu, { x, z, y: 0, zy: arazi.yuk(x, z), vy: 0, hiz: 0, yerde: true });
        oyun.kamera.zemin = oyun.oyuncu.zy;
        if (bakX !== undefined && bakZ !== undefined) { oyun.kamera.yaw = Math.atan2(bakX - x, bakZ - z); oyun.oyuncu.yon = oyun.kamera.yaw; }
      },
    };
  }, []);
  return (
    <>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        flat
        frameloop={durdu ? 'never' : 'always'}
        dpr={GRAFIK[grafik].dpr}
        camera={{ fov: GOZ_ACISI, near: 0.14, far: 9000, position: [300, 140, 300] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <group visible={dis}>
        <Gok />
        <MekikIci />
        <group visible={!mekikte}>
        <AcilDurum />
        <Dunya />
        <Agaclar />
        <Nizamiye />
        <Afisler />
        <Gorevler />
        </group>
        </group>
        <Mekanlar />
        <Denetim />
        <HataSiniri><Suspense fallback={null}><TelefonEli /></Suspense></HataSiniri>
        {/* çatışma Denetim'den sonra çalışmalı (kamera sarsıntısı) */}
        <Catisma />
        <FotoKaydet />
        <OtomatikGrafik />
        <DurakKaresi />
      </Canvas>
      <Arayuz />
    </>
  );
}
