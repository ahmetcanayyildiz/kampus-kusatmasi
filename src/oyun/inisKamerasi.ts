// Mekiğin gelişindeki kamera çekimleri. Kesmeler müziğin ölçü başlarına denk gelir (inisMuzigi.ts).
import * as THREE from 'three';
import { yuk } from '../arazi';
import { oyun } from '../durum';
import { gemiDonusu, gemiKonumu, INIS_SURESI, inisYeri, patlamaEtkisi, sahneKamerasi, SALDIRI_SURESI, TEMAS_ANI } from './acilDurum';
import { sahneNokta } from './inisUcusu';

const azaltHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
const { smoothstep, lerp } = THREE.MathUtils;

/** Nizamiye eksenine göre, yerden h metre yukarıda bir nokta */
function cekimNoktasi(u: number, v: number, h: number) {
  const p = sahneNokta(u, v, 0);
  p.y = yuk(p.x, p.z) + h;
  return p;
}
const sokak = cekimNoktasi(15.5, -3, 1.7), alcakPlan = cekimNoktasi(44, -5.2, 1.35), sonPlan = cekimNoktasi(33, -3, 2.25);
const kapiOnu = cekimNoktasi(31, -4.5, 1.1), kapiOnu2 = cekimNoktasi(35, -3, 1.3), kapiBakis = cekimNoktasi(5, 2, 9);
const dmfOnu = cekimNoktasi(34, -8, 1.8), dmfOnu2 = cekimNoktasi(38, -7, 2.2), dmfBakis = cekimNoktasi(76, 20, 13);
const fakulte = cekimNoktasi(317, 93, 1.9), fakulte2 = cekimNoktasi(312, 96, 2.3), amfBakis = cekimNoktasi(277, 104, 9);
const tepe = sahneNokta(215, -92, 44), tepe2 = sahneNokta(182, -84, 36), kampus = sahneNokta(255, 62, 10);
const yurt = cekimNoktasi(176, -48, 13), yurt2 = cekimNoktasi(164, -44, 10), yurtBakis = sahneNokta(214, 2, -6);
const kadraj = new THREE.Vector3(), ileri = new THREE.Vector3(), hedefQ = new THREE.Quaternion();

/** Saldırı bölümü. Dönüş: görüş açısı ve yatma. */
function saldiriCekimi(t: number, kam: THREE.PerspectiveCamera, oyuncuKonumu: THREE.Vector3) {
  if (t < 1.5) {
    // 1. Oyuncunun gözü: hava kararır, yer titrer, bakış göğe kalkar.
    const s = smoothstep(t, 0.15, 1.5);
    kam.position.copy(oyuncuKonumu);
    sahneNokta(120, 10, lerp(6, 48, s), kadraj);
    return { fov: lerp(66, 58, s), yatma: 0 };
  }
  if (t < 3.5) {
    // 2. Alçak açı, kapıya dönük: mekik çatının üstünden kameranın tepesine gelir, kapıyı vurur.
    const s = (t - 1.5) / 2;
    kam.position.lerpVectors(kapiOnu, kapiOnu2, s);
    kadraj.copy(gemiKonumu).sub(kam.position).normalize().multiplyScalar(60).add(kam.position);
    kadraj.lerp(kapiBakis, 0.62 - 0.3 * smoothstep(t, 2.6, 3.5));
    return { fov: lerp(62, 74, s), yatma: 0.05 * s };
  }
  if (t < 4.6) {
    // 3a. Yerden: gemi başın üstünden geçer, DMF'nin cephesi sırayla patlar.
    const s = (t - 3.5) / 1.1;
    kam.position.lerpVectors(dmfOnu, dmfOnu2, s);
    kadraj.copy(dmfBakis); kadraj.y += 5 * s;
    return { fov: lerp(58, 52, s), yatma: -0.04 };
  }
  if (t < 5.5) {
    // 3b. Geminin yan arkasından takip: mermiler LMF'ye iner.
    const s = (t - 4.6) / 0.9;
    ileri.set(Math.sin(gemiDonusu.y), 0, Math.cos(gemiDonusu.y));
    kam.position.copy(gemiKonumu).addScaledVector(ileri, lerp(-50, -40, s));
    kam.position.x += ileri.z * 24; kam.position.z -= ileri.x * 24; kam.position.y += lerp(16, 12, s);
    kadraj.copy(gemiKonumu).addScaledVector(ileri, 45); kadraj.y -= 24;
    kadraj.x += ileri.z * 17; kadraj.z -= ileri.x * 17;
    return { fov: 60, yatma: -gemiDonusu.z * 0.3 };
  }
  if (t < 7.5) {
    // 4. Yerden AMF: cephe patlar, gemi üstünden geçer.
    const s = (t - 5.5) / 2;
    kam.position.lerpVectors(fakulte, fakulte2, s);
    kadraj.copy(amfBakis); kadraj.y += 5 * s;
    return { fov: lerp(64, 56, s), yatma: 0.03 };
  }
  if (t < 11.5) {
    // 5. Uzaktan geniş plan: yanan kampüsün üstünde dönen gemi.
    const s = smoothstep(t, 7.5, 11.5);
    kam.position.lerpVectors(tepe, tepe2, s);
    kadraj.lerpVectors(kampus, gemiKonumu, 0.3);
    return { fov: lerp(52, 45, s), yatma: 0 };
  }
  // 6. Yurtların üstünde: gemi ana ışınla çatıları tarayarak kameraya gelir.
  const s = (t - 11.5) / 4;
  kam.position.lerpVectors(yurt, yurt2, s);
  kadraj.copy(gemiKonumu).sub(kam.position).normalize().multiplyScalar(70).add(kam.position);
  kadraj.lerp(yurtBakis, 0.66 - 0.58 * smoothstep(t, 13.7, 15.3));
  return { fov: 72, yatma: -0.04 * s };
}

export function inisCekimi(kam: THREE.PerspectiveCamera, oyuncuKonumu: THREE.Vector3, oyuncuBakisi: THREE.Quaternion, oyunFov: number) {
  const sakin = azaltHareket.matches, toplam = oyun.acilDurumYasi, t = toplam - SALDIRI_SURESI;
  const donus = smoothstep(toplam, INIS_SURESI - 1.15, INIS_SURESI);
  kadraj.copy(gemiKonumu);
  let fov = 51, yatma = 0;
  if (sakin) {
    // az hareket: iki sabit kamera, sarsıntı yok
    if (t < 0) { kam.position.copy(tepe); kadraj.copy(kampus); } else kam.position.copy(sokak);
  } else if (t < 0) {
    ({ fov, yatma } = saldiriCekimi(toplam, kam, oyuncuKonumu));
  } else if (t < 2.65) {
    // Nizamiyenin içinden yukarı bakış. Mekik gökte büyürken açı daralır.
    const ilerleme = smoothstep(t, 0, 2.8);
    kam.position.lerpVectors(sokak, sonPlan, 0.35 * ilerleme);
    kadraj.y -= 24 * (1 - smoothstep(t, 0, 1.45)) + 3;
    fov = lerp(56, 36, ilerleme);
  } else if (t < 5.55) {
    // Kampüsü arkaya alıp mekiğin yanından burnuna doğru yay çiz.
    const yay = (t - 2.65) / 2.9;
    const aci = inisYeri.egim.y + lerp(1.68, 0.17, yay * (1.3 - 0.3 * yay));
    const mesafe = lerp(48, 42, yay);
    kam.position.set(kadraj.x + Math.sin(aci) * mesafe, kadraj.y + lerp(17, 2.7, yay), kadraj.z + Math.cos(aci) * mesafe);
    yatma = -0.055 * (1 - yay);
    kadraj.y -= lerp(1.9, 0.3, yay);
    fov = lerp(43, 40, yay);
  } else {
    // Yere yakın son çekim ve ayaklar yükü aldığında kısa, sönümlü sarsıntı.
    const sure = Math.max(0, t - TEMAS_ANI);
    const titresim = Math.exp(-5.2 * sure);
    kam.position.lerpVectors(alcakPlan, sonPlan, smoothstep(t, 5.55, 8.3));
    kam.position.y += 0.17 * titresim * Math.sin(sure * 42);
    yatma = 0.008 * titresim * Math.sin(sure * 30);
    kadraj.y -= 1.4;
    fov = 47 + 4 * smoothstep(t, 6.7, 8.25);
  }
  // Dar ekranlarda kanatları kadrajda tut.
  const dikeyAci = Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.max(1, 1.5 / kam.aspect));
  kam.fov = lerp(Math.min(100, THREE.MathUtils.radToDeg(dikeyAci) * 2), oyunFov, donus);
  kam.updateProjectionMatrix();
  kam.lookAt(kadraj);
  kam.rotateZ(yatma);
  // sahnenin başında oyuncunun bakışından kopmadan ayrıl
  if (!sakin && toplam < 1.1) { hedefQ.copy(kam.quaternion); kam.quaternion.copy(oyuncuBakisi).slerp(hedefQ, smoothstep(toplam, 0, 1.1)); }
  if (!sakin) {
    // birbirine karışmayan frekanslar: patlama ve alçak geçişte el kamerası titremesi
    const g = patlamaEtkisi.sarsinti ** 1.4 * (1 - donus), a = toplam * 31;
    kam.rotateX(0.02 * g * Math.sin(a) * Math.cos(a * 0.37 + 1)); kam.rotateY(0.018 * g * Math.sin(a * 1.31 + 2));
    kam.rotateZ(0.02 * g * Math.sin(a * 0.83 + 4));
    kam.position.y += 0.12 * g * Math.sin(a * 1.7);
  }
  kam.position.lerp(oyuncuKonumu, donus);
  kam.quaternion.slerp(oyuncuBakisi, donus);
  sahneKamerasi.x = kam.position.x; sahneKamerasi.y = kam.position.y; sahneKamerasi.z = kam.position.z;
}
