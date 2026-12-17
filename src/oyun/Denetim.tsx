import { mekanAdimi, useIc, konum, sifirla, katY } from '../ic/gecis';
import { X, Z } from '../ic/yerlesim';
// Tek oyun döngüsü: bakış, yürüme ve göz hizasındaki kamera.
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { oyun, useArayuz } from '../durum';
import { carpisma } from './carpisma';
import { basildi, fare, girdiKur, tus } from './girdi';
import { baslangic, SINIR } from '../veri';
import { adimSesi } from './ses';
import { DENIZ_Y, yerY, yuk } from '../arazi';
import { bariyerCarpismasi, nizamiyedenGecildi, okuyucuMenzilde } from './qrGecis';
import { gorevliSozu, telefonAdimi, telefonuCikar } from './telefonGecis';
import { INIS_SURESI, inisiBaslat } from './acilDurum';
import { inisCekimi } from './inisKamerasi';
import { catismaBag } from '../catisma/baglanti';
import { finalde, finalKamerasi, kalkanItmesi, kurtarmaAdimi } from './kurtarma';
import { gorevMuzigi } from './gorevMuzigi';

let adimMesafe = 0;

const YURU = 3.7, KOS = 7.8, ZIPLA = 7.2, YERCEKIMI = 21;
export const GOZ_ACISI = 66;
const GOZ_YUKSEKLIGI = 1.65;
const R_OYUNCU = 0.42;
const tmp = { x: 0, z: 0 };
const azaltHareket = window.matchMedia('(prefers-reduced-motion: reduce)');

function oyuncuGuncelle(dt: number) {
  const o = oyun.oyuncu, k = oyun.kamera;
  // çatışma: bitirici ve bayılma sırasında yürüme kapalı (src/catisma/)
  const serbest = !catismaBag.kilit;
  const ileri = serbest ? (tus('KeyW', 'ArrowUp') ? 1 : 0) - (tus('KeyS', 'ArrowDown') ? 1 : 0) : 0;
  const yan = serbest ? (tus('KeyD') ? 1 : 0) - (tus('KeyA') ? 1 : 0) : 0;
  const s = Math.sin(k.yaw), c = Math.cos(k.yaw);
  let mx = s * ileri - c * yan, mz = c * ileri + s * yan;
  const mu = Math.hypot(mx, mz);
  const hedefHiz = mu > 0 ? (tus('ShiftLeft', 'ShiftRight') ? KOS : YURU) : 0;
  o.hiz = THREE.MathUtils.damp(o.hiz, hedefHiz, hedefHiz > o.hiz ? 12 : 20, dt);
  if (o.hiz < 0.01) o.hiz = 0;
  if (mu > 0) {
    mx /= mu; mz /= mu;
    o.yon = Math.atan2(mx, mz);
  } else { mx = Math.sin(o.yon); mz = Math.cos(o.yon); }
  const ex = o.x, ez = o.z;
  // çatışma: atılma (C) hızı eklenir, arena duvarı oyuncuyu içeride tutar
  let nx = o.x + (mx * o.hiz + catismaBag.itX) * dt, nz = o.z + (mz * o.hiz + catismaBag.itZ) * dt;
  carpisma.coz(nx, nz, R_OYUNCU, tmp);
  nx = tmp.x; nz = tmp.z;
  if (catismaBag.sinirla) { catismaBag.sinirla(nx, nz, R_OYUNCU, tmp); nx = tmp.x; nz = tmp.z; }
  kalkanItmesi(nx, nz, tmp); nx = tmp.x; nz = tmp.z;
  if (bariyerCarpismasi(ex, ez, nx, nz, R_OYUNCU, tmp)) { nx = tmp.x; nz = tmp.z; }
  // deniz ve bir adımda çıkılamayacak kadar dik basamaklar (duvar, kaide) geçilmez
  if (carpisma.icindeMi(nx, nz) || yerY(nx, nz) < DENIZ_Y + 0.25 || yuk(nx, nz) - (o.zy + o.y) > 0.9) { nx = ex; nz = ez; }
  const L = SINIR - 15;
  o.x = Math.max(-L, Math.min(L, nx)); o.z = Math.max(-L, Math.min(L, nz));
  const zemin = yuk(o.x, o.z);
  // zemin ayağın altından çekilirse (duvar üstünden, merdiven yanından) ışınlanma yok: aradaki fark düşüşe döner
  if (zemin < o.zy - 0.3) { o.y += o.zy - zemin; if (o.yerde && o.zy - zemin > 0.45) { o.yerde = false; o.vy = Math.min(o.vy, 0); } }
  else if (zemin > o.zy && o.y > 0) o.y = Math.max(0, o.y - (zemin - o.zy));
  o.zy = zemin;
  if (o.yerde && serbest && basildi('Space')) { o.vy = ZIPLA; o.yerde = false; }
  if (!o.yerde) {
    o.vy -= YERCEKIMI * dt; o.y += o.vy * dt;
    if (o.y <= 0) { o.y = 0; o.vy = 0; o.yerde = true; }
  } else if (o.y > 0) o.y = Math.max(0, o.y - dt * 4); // küçük kot farkları yumuşakça kapanır
  if (o.yerde && o.hiz > 0.5) {
    adimMesafe += Math.hypot(o.x - ex, o.z - ez);
    const adim = o.hiz > 5.2 ? 1.75 : 1.05;
    if (adimMesafe >= adim) { adimMesafe -= adim; adimSesi(o.hiz > 5.2); }
  }
}

export function basaDon() {
  sifirla();
  const o = oyun.oyuncu;
  Object.assign(o, { x: baslangic.x, y: 0, zy: yuk(baslangic.x, baslangic.z), z: baslangic.z, vy: 0, yon: baslangic.yon, hiz: 0, yerde: true });
  oyun.kamera.yaw = baslangic.yon;
  oyun.kamera.pitch = 0;
  oyun.kamera.zemin = o.zy;
  adimMesafe = 0;
  fare.dx = fare.dy = 0;
}

export function Denetim() {
  const { camera, gl } = useThree();
  const kam = camera as THREE.PerspectiveCamera;
  const d = useRef({ baslikT: 0, kareler: 0, sure: 0, gecisBas: new THREE.Vector3(), gecisQ: new THREE.Quaternion(), gecisKuruldu: false });
  const v = useRef({ pos: new THREE.Vector3(), bak: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() });
  useEffect(() => { girdiKur(gl.domElement); }, [gl]);

  useFrame((durum, dtHam) => {
    const dt = Math.min(dtHam, 0.05);
    { const w = window as unknown as { __oyun?: Record<string, unknown> }; if (w.__oyun && !w.__oyun.three) w.__oyun.three = durum; } // test: gerçek çizim süresini ölçmek için
    const A = useArayuz.getState();
    const D = d.current, V = v.current;
    D.kareler++; D.sure += dtHam;
    if (D.sure >= 0.5) { oyun.fps = D.kareler / D.sure; oyun.kareMs = (D.sure / D.kareler) * 1000; D.kareler = 0; D.sure = 0; }
    oyun.zaman += dt;

    if (A.faz === 'baslik') {
      // başlık uçuşu: nizamiye tarafından başlar, kampüsün güneyinde, deniz arkada kalacak şekilde (hava fotoğrafındaki bakış) biter
      D.baslikT += dtHam;
      const q = Math.min(1, D.baslikT / 24), e = q * q * (3 - 2 * q), sal = Math.sin(D.baslikT * 0.16) * 0.025;
      const aci = 3.25 + (1.72 - 3.25) * e + sal, yari = 330 + (480 - 330) * e, yuks = 120 + (225 - 120) * e;
      kam.position.set(20 + Math.cos(aci) * yari, yuks, 30 + Math.sin(aci) * yari);
      kam.lookAt(-60 + 100 * e, 36 - 16 * e, 40 - 80 * e);
      D.gecisKuruldu = false;
      fare.dx = fare.dy = 0;
      return;
    }

    if (A.buyukHarita) return;

    const o = oyun.oyuncu, k = oyun.kamera;
    if (A.faz === 'oyun') {
      kurtarmaAdimi(dt);
      const qrYakin = !A.qrOnayli && okuyucuMenzilde();
      if (qrYakin !== A.qrYakin) A.ayarla({ qrYakin });
      if (!A.qrOnayli && !A.telefon) {
        // tuşlar uzakta da tüketilir: yolda basılmış E, görevlinin yanına gelince kendiliğinden çalışmasın
        const telefonTusu = basildi('KeyE');
        if (qrYakin && !A.foto && telefonTusu) telefonuCikar();
      }
      const telefonda = useArayuz.getState().telefon;
      if (telefonda) { telefonAdimi(dt); fare.dx = fare.dy = 0; } else gorevliSozu();
      // Oklarla fare kullanmadan dön. Yürüme de aynı karedeki bakış yönünü izler.
      const final = finalde();
      if (final) fare.dx = fare.dy = 0;
      const donus = telefonda || final ? 0 : (tus('ArrowLeft') ? 1 : 0) - (tus('ArrowRight') ? 1 : 0);
      k.yaw += donus * dt * 1.9 - fare.dx * 0.0026;
      k.pitch = THREE.MathUtils.clamp(k.pitch + fare.dy * 0.0021, -1.48, 1.48);
      const eskiX = o.x, eskiZ = o.z;
      if (!telefonda && !final && !mekanAdimi(dt)) oyuncuGuncelle(dt);
      if (A.qrOnayli && !A.nizamiyedenGecti && nizamiyedenGecildi(eskiX, eskiZ, o.x, o.z)) {
        if (A.gezi) {
          oyun.hedef = null;
          A.ayarla({ nizamiyedenGecti: true, yardim: false, afis: null });
        } else inisiBaslat();
        return;
      }
    }
    fare.dx = fare.dy = 0;

    const p = useIc.getState().plan;
    if(p&&(!p.zemin||konum.merdiven)){
      const x=X+konum.x,z=Z+konum.z,y=katY(p)+konum.h+GOZ_YUKSEKLIGI;
      kam.position.set(x,y,z);
      kam.lookAt(x+Math.sin(k.yaw),y-Math.tan(k.pitch),z+Math.cos(k.yaw));
      return;
    }

    // Basamaklarda yalnızca zemindeki küçük kot farklarını yumuşat.
    // Zıplamayı ve düşüşü fizik döngüsü belirler, göz yatayda konumdan kopmaz.
    k.zemin = o.yerde && Math.abs(k.zemin - o.zy) < 0.85
      ? THREE.MathUtils.damp(k.zemin, o.zy, 19, dt) : o.zy;
    V.pos.set(o.x, k.zemin + o.y + GOZ_YUKSEKLIGI, o.z);
    V.bak.set(o.x + Math.sin(k.yaw), V.pos.y - Math.tan(k.pitch), o.z + Math.cos(k.yaw));

    if (A.faz === 'gecis') {
      if (!D.gecisKuruldu) { D.gecisKuruldu = true; D.baslikT = 0; D.gecisBas.copy(kam.position); D.gecisQ.copy(kam.quaternion); oyun.gecisT = 0; }
      oyun.gecisT = azaltHareket.matches ? 1 : Math.min(1, oyun.gecisT + Math.min(dtHam, 0.12) / 2.4);
      const gecis = THREE.MathUtils.smoothstep(oyun.gecisT, 0, 1);
      kam.position.lerpVectors(D.gecisBas, V.pos, gecis);
      kam.position.y += Math.sin(gecis * Math.PI) * 18;
      V.m.lookAt(V.pos, V.bak, kam.up);
      V.q.setFromRotationMatrix(V.m);
      kam.quaternion.slerpQuaternions(D.gecisQ, V.q, gecis);
      if (oyun.gecisT >= 1) A.ayarla({ faz: 'oyun' });
      return;
    }
    if (A.faz === 'inis') {
      V.m.lookAt(V.pos, V.bak, kam.up);
      V.q.setFromRotationMatrix(V.m);
      inisCekimi(kam, V.pos, V.q, GOZ_ACISI);
      if (oyun.acilDurumYasi >= INIS_SURESI) { A.ayarla({ faz: 'oyun' }); if (!A.gezi && !A.hayattaKal) gorevMuzigi('hikaye'); }
      return;
    }
    kam.position.copy(V.pos);
    kam.lookAt(V.bak);
    if (finalde()) finalKamerasi(kam, V.pos);
  });
  return null;
}
