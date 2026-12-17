// Nizamiyedeki güvenlik görevlisi: oyuncuya döner, uzatılan telefona el okuyucusunu doğrultur, kartı okuyunca başını sallar.
import { useCallback, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { oyun, useArayuz } from '../durum';
import { nizamiyeYon } from '../veri';
import { yuk } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import { Karakter, type KarakterDurum } from '../oyun/Karakter';
import { GUVENLIK } from '../oyun/qrGecis';
import { telefon } from '../oyun/telefonGecis';
import { ekranYeri } from '../oyun/TelefonEli';

const [GX, GZ] = GUVENLIK;
const OLCEK = 2.4, KOL = 0.25;
carpisma.ekleDaire(GX, GZ, 0.4);
const KOL_YONU = new THREE.Vector3(-1, 0, 0);
/** Kol inikken okuyucu kolun uzantısında durur */
const DINLEN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
const hedef = new THREE.Vector3(), uc = new THREE.Vector3(), q = new THREE.Quaternion();

/** El okuyucusu; ucu +z'ye bakar. Ölçüler karakterin kendi biriminde. */
function okuyucuYap() {
  const g = new THREE.Group();
  const koyu = new THREE.MeshLambertMaterial({ color: '#2b3036' }), sari = new THREE.MeshLambertMaterial({ color: '#f0b52e' });
  const isik = new THREE.MeshBasicMaterial({ color: '#ff5540', toneMapped: false });
  const parca = (y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    k.position.set(0, y, z); k.castShadow = true; g.add(k);
  };
  parca(0.005, 0, 0.042, 0.085, 0.045, koyu);
  parca(0.06, 0.02, 0.06, 0.045, 0.12, sari);
  parca(0.06, 0.083, 0.064, 0.05, 0.016, koyu);
  parca(0.06, 0.0925, 0.046, 0.026, 0.004, isik);
  return { g, isik };
}

export function Guvenlik() {
  const d = useMemo<KarakterDurum>(() => ({ x: GX, y: 0, zy: yuk(GX, GZ), z: GZ, yon: nizamiyeYon + Math.PI, anim: 'idle', gorunur: true }), []);
  const kol = useRef<THREE.Object3D | null>(null);
  const agirlik = useRef(0);
  const okuyucu = useMemo(okuyucuYap, []);
  const huzme = useMemo(() => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff3020', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.frustumCulled = false; m.visible = false;
    return m;
  }, []);

  const hazirla = useCallback((sahne: THREE.Object3D) => {
    const b = sahne.getObjectByName('arm-right');
    if (!b) return;
    okuyucu.g.position.set(-KOL, 0, 0);
    b.add(okuyucu.g);
    kol.current = b;
  }, [okuyucu]);

  // Karakter'in animasyonundan sonra çalışır: sağ kol telefona çevrilir.
  useFrame((_, dtHam) => {
    const A = useArayuz.getState(), o = oyun.oyuncu, dt = Math.min(dtHam, 0.05);
    const dx = o.x - GX, dz = o.z - GZ, uzak = Math.hypot(dx, dz);
    d.gorunur = A.faz !== 'oyun' || uzak < 120;
    huzme.visible = false;
    if (!d.gorunur) return;
    const fark = (A.faz === 'oyun' && uzak < 10 ? Math.atan2(dx, dz) : nizamiyeYon + Math.PI) - d.yon;
    d.yon += Math.atan2(Math.sin(fark), Math.cos(fark)) * (1 - Math.exp(-5 * dt));
    d.anim = telefon.sonuc === 'gecerli' && oyun.zaman - telefon.onayT < 1.6 ? 'emote-yes' : 'idle';
    const w = agirlik.current = THREE.MathUtils.damp(agirlik.current, A.telefon && telefon.sonuc === 'yok' ? telefon.uzatma : 0, 9, dt);
    okuyucu.isik.color.set(A.qrOnayli ? '#6dff9c' : '#ff5540');
    const b = kol.current;
    if (!b?.parent) return;
    okuyucu.g.quaternion.copy(DINLEN);
    if (w < 0.002) return;
    hedef.copy(ekranYeri); hedef.y += 0.75; // okuyucu telefonun üstünde dursun
    b.parent.updateWorldMatrix(true, false);
    b.parent.worldToLocal(hedef).sub(b.position).normalize();
    b.quaternion.slerp(q.setFromUnitVectors(KOL_YONU, hedef), w);
    b.updateWorldMatrix(true, true);
    okuyucu.g.lookAt(ekranYeri);
    q.copy(okuyucu.g.quaternion);
    okuyucu.g.quaternion.slerpQuaternions(DINLEN, q, w);
    if (telefon.lazer <= 0) return;
    okuyucu.g.updateWorldMatrix(false, true);
    okuyucu.g.localToWorld(uc.set(0, 0.06, 0.095));
    const c = Math.cos(oyun.kamera.yaw) * 0.034, s = -Math.sin(oyun.kamera.yaw) * 0.034; // ekranın yan yönü
    const p = huzme.geometry.attributes.position as THREE.BufferAttribute;
    p.setXYZ(0, uc.x, uc.y, uc.z);
    p.setXYZ(1, ekranYeri.x + c, ekranYeri.y, ekranYeri.z + s);
    p.setXYZ(2, ekranYeri.x - c, ekranYeri.y, ekranYeri.z - s);
    p.needsUpdate = true;
    huzme.visible = true;
  });

  return <><Karakter model="male-c" durum={d} olcek={OLCEK} hazirla={hazirla} /><primitive object={huzme} /></>;
}
