// Oyuncunun elindeki telefon: kameraya bağlı model, ekranında kampüs kartı (QR) uygulaması.
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useArayuz } from '../durum';
import { TABAN } from './Karakter';
import { harfler } from './kurtarma';
import { okuluKurtar } from '../icerik/okuluKurtar';
import { kartResmi, telefon } from './telefonGecis';

const YOL = `${TABAN}varliklar/telefon/telefon.glb`;
useGLTF.preload(YOL);
const GEN = 420, YUK = 912;
/** Ekranın dünyadaki yeri; görevlinin okuyucusu buraya nişan alır. */
export const ekranYeri = new THREE.Vector3();

const yazi = (g: CanvasRenderingContext2D, m: string, y: number, boy: number, renk: string, x = GEN / 2) => {
  g.font = `800 ${boy}px "Inter", Arial, sans-serif`;
  g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(m, x, y);
};
function ekranCiz(g: CanvasRenderingContext2D, sonuc: typeof telefon.sonuc) {
  const onay = sonuc === 'gecerli', red = sonuc === 'gecersiz';
  g.fillStyle = onay ? '#12633f' : red ? '#7a2418' : '#17345f'; g.fillRect(0, 0, GEN, YUK);
  g.fillStyle = '#ffffff1f'; g.fillRect(0, 0, GEN, 52);
  yazi(g, '08:45', 28, 30, '#fff', 58);
  g.fillStyle = '#fff'; g.fillRect(338, 18, 46, 20); g.fillRect(386, 24, 5, 8);
  yazi(g, 'KAMPÜS KARTI', 116, 62, '#fff');
  yazi(g, 'ÖĞRENCİ GEÇİŞİ', 166, 34, '#ffd257');
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(24, 206, 372, 400, 26); g.fill();
  if (onay || red) {
    g.strokeStyle = onay ? '#1c9a5f' : '#cf3d2a'; g.lineWidth = 42; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    if (onay) { g.moveTo(112, 412); g.lineTo(184, 484); g.lineTo(312, 334); }
    else { g.moveTo(130, 326); g.lineTo(290, 486); g.moveTo(290, 326); g.lineTo(130, 486); }
    g.stroke();
  } else {
    const r = kartResmi();
    g.imageSmoothingEnabled = false;
    if (r.complete && r.naturalWidth) g.drawImage(r, 30, 226, 360, 360);
  }
  yazi(g, onay ? 'GEÇİŞ ONAYLANDI' : red ? 'OKUNAMADI' : 'GÜVENLİĞE GÖSTER', 690, 50, '#fff');
  yazi(g, onay ? 'İyi dersler' : red ? 'Yeniden dene' : 'Şile Kampüsü · Nizamiye', 746, 32, '#ffffffcc');
  g.fillStyle = '#ffffff99'; g.beginPath(); g.roundRect(140, 880, 140, 8, 4); g.fill();
}

/** Mesaj uygulaması: göndereni ve balon içinde mesajı. Gerçek bir uygulamanın adı ya da görünüşü değildir. */
function mesajCiz(g: CanvasRenderingContext2D, soz: string) {
  g.fillStyle = '#e9e2d3'; g.fillRect(0, 0, GEN, YUK);
  g.fillStyle = '#1f3a5f'; g.fillRect(0, 0, GEN, 168);
  yazi(g, '08:52', 28, 30, '#fff', 58);
  g.fillStyle = '#fff'; g.fillRect(338, 18, 46, 20); g.fillRect(386, 24, 5, 8);
  g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(62, 112, 38, 0, Math.PI * 2); g.fill();
  yazi(g, harfler(okuluKurtar.hoca), 115, 40, '#1d1a16', 62);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '800 42px "Inter", Arial, sans-serif'; g.fillText(okuluKurtar.hoca, 116, 100);
  g.fillStyle = '#ffffffb0'; g.font = '700 25px "Inter", Arial, sans-serif'; g.fillText('çevrimiçi', 116, 138);
  // balon: kelimeleri satırlara böl
  g.font = '700 47px "Inter", Arial, sans-serif';
  const satirlar: string[] = [''];
  for (const k of soz.split(' ')) {
    const s = satirlar[satirlar.length - 1], yeni = s ? `${s} ${k}` : k;
    if (g.measureText(yeni).width > 308) satirlar.push(k); else satirlar[satirlar.length - 1] = yeni;
  }
  const h = satirlar.length * 54 + 66;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(24, 214, 356, h, [6, 28, 28, 28]); g.fill();
  g.fillStyle = '#1d1a16'; g.textAlign = 'left';
  satirlar.forEach((s, i) => g.fillText(s, 46, 254 + i * 54));
  g.fillStyle = '#00000066'; g.font = '700 23px "Inter", Arial, sans-serif'; g.fillText('08:52', 318, 214 + h - 22);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(24, 800, 372, 58, 29); g.fill();
  g.fillStyle = '#00000055'; g.font = '700 28px "Inter", Arial, sans-serif'; g.fillText('Mesaj yaz', 50, 830);
  g.fillStyle = '#00000066'; g.beginPath(); g.roundRect(140, 884, 140, 8, 4); g.fill();
}

const poz = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => ({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)) });
const GIZLI = poz(0.2, -0.52, -0.36, -0.7, -0.5, 0.2);
const GOSTER = poz(0.085, -0.06, -0.34, -0.08, -0.16, 0.03);
const OKU = poz(0.035, -0.012, -0.235, -0.05, -0.09, 0.015);
const UZATILI = poz(0.0, -0.145, -0.45, -0.8, -0.1, 0.05);

export function TelefonEli() {
  const { camera, scene } = useThree();
  const { scene: model } = useGLTF(YOL);
  const s = useMemo(() => {
    const grup = new THREE.Group(), kopya = model.clone(true);
    kopya.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = new THREE.MeshLambertMaterial({ color: (m.material as THREE.MeshStandardMaterial).color, flatShading: true });
    });
    const c = document.createElement('canvas'); c.width = GEN; c.height = YUK;
    const g = c.getContext('2d')!;
    const doku = new THREE.CanvasTexture(c); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 8;
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.152), new THREE.MeshBasicMaterial({ map: doku, toneMapped: false }));
    const yer = kopya.getObjectByName('ekran');
    if (yer) ekran.position.copy(yer.position); else ekran.position.z = 0.0059;
    const cizgi = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.0035), new THREE.MeshBasicMaterial({ color: '#ff2b1c', transparent: true, opacity: 0.85, toneMapped: false }));
    grup.add(kopya, ekran, cizgi);
    grup.traverse((o) => { o.frustumCulled = false; o.renderOrder = 8; });
    grup.visible = false;
    return { grup, g, doku, ekran, cizgi, cizilen: '' };
  }, [model]);

  useEffect(() => {
    if (!camera.parent) scene.add(camera);
    camera.add(s.grup);
    kartResmi();
    return () => { camera.remove(s.grup); s.doku.dispose(); };
  }, [camera, scene, s]);

  useFrame(() => {
    const acik = useArayuz.getState().telefon && telefon.cikis > 0;
    s.grup.visible = acik;
    if (!acik) { s.cizilen = ''; return; }
    const mesajda = telefon.mod === 'mesaj', anahtar = mesajda ? telefon.soz : `${telefon.sonuc}${kartResmi().complete}`;
    if (s.cizilen !== anahtar) { s.cizilen = anahtar; if (mesajda) mesajCiz(s.g, telefon.soz); else ekranCiz(s.g, telefon.sonuc); s.doku.needsUpdate = true; }
    const u = telefon.uzatma * telefon.cikis;
    const hedef = mesajda ? OKU : GOSTER;
    s.grup.position.lerpVectors(GIZLI.p, hedef.p, telefon.cikis).lerp(UZATILI.p, u);
    s.grup.quaternion.slerpQuaternions(GIZLI.q, hedef.q, telefon.cikis).slerp(UZATILI.q, u);
    // lazer çizgisi QR'ın üstünde iki kez gidip gelir
    s.cizgi.visible = telefon.lazer > 0;
    s.cizgi.position.set(s.ekran.position.x, s.ekran.position.y + 0.0085 + Math.cos(telefon.lazer * Math.PI * 4) * 0.03, s.ekran.position.z + 0.0008);
    camera.updateMatrixWorld();
    (telefon.lazer > 0 ? s.cizgi : s.ekran).getWorldPosition(ekranYeri);
  });
  return null;
}
