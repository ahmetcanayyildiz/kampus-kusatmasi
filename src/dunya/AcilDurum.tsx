import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group } from 'three';
import { oyun, useArayuz } from '../durum';
import { yanginlar } from '../oyun/saldiri';
import { acilDurumGuncelle, gemiDonusu, gemiKonumu } from '../oyun/acilDurum';
import { KampusYanginlari, UzayGemisi } from './AcilDurumEfektleri';
import { InisZemini } from './InisZemini';
import { SaldiriEfektleri } from './SaldiriEfektleri';
import { EnerjiKaynaklari } from './EnerjiKaynaklari';
import { kurtarma } from '../oyun/kurtarma';

/** Yangınlar saldırının isabet ettiği yerlerde, isabet anında başlar (src/oyun/saldiri.ts). */
const konumlar = yanginlar.map((y) => ({ ...y, gecikme: y.t + 0.1 }));

const yas = () => oyun.acilDurumYasi;
const yanginGucu = () => kurtarma.yangin;
function gemininKonumu(gemi: Group) {
  if (yas() < 0 || kurtarma.gemiYok) return false;
  gemi.position.copy(gemiKonumu);
  gemi.rotation.copy(gemiDonusu);
  return true;
}

export function AcilDurum() {
  const { gl, scene, camera } = useThree();
  const kapida = useArayuz((s) => !s.gezi && (s.faz === 'oyun' ? !s.nizamiyedenGecti : s.faz === 'gecis' && s.nizamiyedenGecti));
  // Sahnede ilk kez görünecek malzemeler oyuncu kapıdayken derlenir; yoksa geliş sırasında görüntü takılır.
  useEffect(() => {
    if (!kapida) return;
    const z = setTimeout(() => { gl.compileAsync(scene, camera).catch(() => { /* ilk çizimde derlenir */ }); }, 600);
    return () => clearTimeout(z);
  }, [kapida, gl, scene, camera]);
  useFrame((_, dt) => acilDurumGuncelle(dt), -2);
  return (
    <>
      <UzayGemisi gemininKonumu={gemininKonumu} />
      <InisZemini />
      <SaldiriEfektleri />
      <KampusYanginlari konumlar={konumlar} yas={yas} guc={yanginGucu} />
      <EnerjiKaynaklari />
    </>
  );
}
