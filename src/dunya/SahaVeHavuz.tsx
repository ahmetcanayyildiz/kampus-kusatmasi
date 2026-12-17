// Mevcut saha ve havuz tabanlarının üstündeki çizgiler, donanımlar ve su ayrıntıları.
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { duzAlanlar, yerY } from '../arazi';
import { alanlar, binalar, icinde, type Nokta } from '../veri';
import { carpisma } from '../oyun/carpisma';
import { Yapici, ucgenle } from './geometri';

const beyaz = new THREE.Color('#f5f2e2'), yesil = new THREE.Color('#28534b');
const metal = new THREE.Color('#516974'), kirmizi = new THREE.Color('#e55832');
const beton = new THREE.Color('#9e968b'), tas = new THREE.Color('#e0d6c5');
const yukari = [0, 1, 0], PI = Math.PI;
type Engel = [Nokta, Nokta, number];

// Uzun kenarı bul ve bütün köşeleri bu eksene izdüşür. Bir kenarın üzerindeki
// fazladan OSM noktaları sahanın orta çizgisini kaydırmasın.
function sahaOlculeri(poly: Nokta[]) {
  let aci = 0, uzun = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x, z] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const boy = Math.hypot(bx - x, bz - z);
    if (boy > uzun) { aci = Math.atan2(bx - x, bz - z); uzun = boy; }
  }
  const c = Math.cos(aci), s = Math.sin(aci);
  const u = poly.map(([x, z]) => c * x - s * z), v = poly.map(([x, z]) => s * x + c * z);
  const en = (Math.max(...u) - Math.min(...u)) / 2, boy = (Math.max(...v) - Math.min(...v)) / 2;
  const nokta = (a: number, b: number): Nokta => {
    const x = a + en + Math.min(...u), z = b + boy + Math.min(...v);
    return [x * c + z * s, -x * s + z * c];
  };
  return { aci, en, boy, nokta };
}

function saha(poly: Nokta[], h: number, spor: string, y: Yapici, ag: Yapici, engeller: Engel[]) {
  const { aci, en, boy, nokta } = sahaOlculeri(poly);
  // Uzun tenis kortunda oyun alanını servis çizgisinin gerisindeki boşluk içinde kaydır.
  const kayma = spor === 'tennis' ? -1.4 : 0;
  const p = (x: number, z: number, t: number) => {
    const [a, b] = nokta(x, z + kayma);
    return [a, h + t, b];
  };
  const kutu = (x: number, z: number, w: number, d: number, alt: number, ust: number, r: THREE.Color) =>
    y.kutu(...nokta(x, z + kayma), w / 2, d / 2, h + alt, h + ust, aci, r);
  function ciz(x: number, z: number, a: number, b: number, kalinlik = 0.085, renk = beyaz, kot = 0.014) {
    const carp = kalinlik / (2 * Math.hypot(a - x, b - z));
    const i = (b - z) * carp, j = (x - a) * carp;
    y.dortgen(p(x - i, z - j, kot), p(a - i, b - j, kot), p(a + i, b + j, kot), p(x + i, z + j, kot),
      yukari, 0, 0, 0, 0, renk);
  }
  function yay(x: number, z: number, r: number, taraf = 0, pota = false) {
    const n = pota ? 20 : 40;
    const nokta = (i: number): Nokta => {
      const t = (taraf ? PI : 2 * PI) * i / n;
      return [x + Math.cos(t) * r, z + Math.sin(t) * r * (taraf || 1)];
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = nokta(i), [c, d] = nokta(i + 1);
      if (pota) ciz(a, b, c, d, 0.05, kirmizi, 3.05);
      else ciz(a, b, c, d);
    }
  }
  function file(x: number, z: number, a: number, b: number, alt: number, ust: number, r: THREE.Color) {
    const gen = Math.hypot(x - a, z - b);
    ag.dortgen(p(x, z, alt), p(a, b, alt), p(a, b, ust), p(x, z, ust),
      [(b - z) / gen, 0, (x - a) / gen], 0, 0, gen * 8, (ust - alt) * 8, r);
    engeller.push([nokta(x, z + kayma), nokta(a, b + kayma), h + ust]);
  }

  const basket = spor === 'basketball', tenis = spor === 'tennis';
  const voleybol = spor === 'genel' && boy < 18;
  const e = basket ? 7.5 : tenis ? 5.49 : voleybol ? 4.5 : en - 1.2;
  const b = basket ? 14 : tenis ? 11.89 : voleybol ? 9 : boy - 2.4;
  ciz(-e, 0, e, 0);
  if (basket || (!tenis && !voleybol)) yay(0, 0, basket ? 1.8 : e * 0.33);
  if (tenis || voleybol) {
    const ust = tenis ? 1 : 2.43;
    file(-e - 0.9, 0, e + 0.9, 0, tenis ? 0.04 : 1.43, ust, metal);
    kutu(0, 0, e * 2 + 1.8, 0.04, ust, ust + 0.055, beyaz);
  }
  for (const s of [-1, 1]) {
    ciz(s * e, -b, s * e, b);
    ciz(-e, s * b, e, s * b);
    if (basket) {
      ciz(-2.45, s * 8.2, 2.45, s * 8.2);
      yay(0, s * 8.2, 1.8);
      yay(0, s * 12.4, 6.75, -s);
      for (const k of [-1, 1]) {
        ciz(k * 2.45, s * 8.2, k * 2.45, s * b);
        ciz(k * 6.75, s * 12.4, k * 6.75, s * b);
      }
      kutu(0, s * 14.8, 0.16, 0.18, 0, 3.44, metal);
      kutu(0, s * 13.8, 0.14, 2, 3.32, 3.46, metal);
      kutu(0, s * 12.8, 1.8, 0.09, 2.9, 3.98, beyaz);
      kutu(0, s * 12.74, 0.64, 0.035, 3.05, 3.55, kirmizi);
      kutu(0, s * 12.72, 0.54, 0.04, 3.1, 3.5, beyaz);
      kutu(0, s * 12.61, 0.14, 0.23, 3, 3.05, kirmizi);
      yay(0, s * 12.3, 0.23, 0, true);
      engeller.push([nokta(-0.08, s * 14.8), nokta(0.08, s * 14.8), h + 3.44]);
    } else if (tenis || voleybol) {
      kutu(s * (e + 0.9), 0, 0.11, 0.11, 0, tenis ? 1.11 : 2.55, yesil);
      if (tenis) {
        ciz(s * 4.12, -b, s * 4.12, b);
        ciz(-4.12, s * 6.4, 4.12, s * 6.4);
        ciz(0, 0, 0, s * 6.4);
      } else ciz(-e, s * 3, e, s * 3);
    } else {
      // Çim saha ve mini sahada kale, ağ ve ceza alanı.
      const buyuk = en > 15;
      const w = buyuk ? 3.66 : 1.5, t = buyuk ? 2.44 : 2;
      const ceza = e * 0.62, derinlik = b * 0.3;
      ciz(-ceza, s * (b - derinlik), ceza, s * (b - derinlik));
      for (const k of [-1, 1]) {
        ciz(k * ceza, s * b, k * ceza, s * (b - derinlik));
        kutu(k * w, s * b, 0.12, 0.12, 0, t, beyaz);
        file(k * w, s * b, k * w, s * (b + 1.15), 0, t, beyaz);
      }
      kutu(0, s * b, 2 * w + 0.12, 0.12, t, t + 0.12, beyaz);
      file(-w, s * (b + 1.15), w, s * (b + 1.15), 0, t, beyaz);
    }
    // Uçlarda top tutucu çit, yanlarda serbest giriş.
    const z = s * (boy - 0.28) - kayma, u = en - 0.3;
    const n = Math.ceil(2 * u / 4);
    for (let i = 0; i <= n; i++) kutu(-u + 2 * u * i / n, z, 0.085, 0.085, 0, 2.86, yesil);
    kutu(0, z, u * 2, 0.09, 2.76, 2.84, yesil);
    file(-u, z, u, z, 0.08, 2.8, yesil);
  }
}

function kenarlar(poly: Nokta[], h: number, havuz: boolean, y: Yapici, engeller: Engel[]) {
  const n = poly.length;
  // Ortak köşelerde komşu kenarların normallerini birleştirerek kapak taşlarını oturt.
  const normaller = poly.map(([x, z], i): Nokta => {
    const [a, b] = poly[(i + 1) % n], d = Math.hypot(a - x, b - z);
    return [(b - z) / d, (x - a) / d];
  });
  const kenar = poly.map(([x, z], i) => {
    const [a, b] = normaller[(i + n - 1) % n], [c, d] = normaller[i];
    const k = 0.275 / Math.max(0.6, 1 + a * c + b * d);
    return (s: number, t: number) => [x + s * k * (a + c), t, z + s * k * (b + d)];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [x, z] = poly[i], [a, b] = poly[j];
    const [nx, nz] = normaller[i], p = kenar[i], q = kenar[j];
    // Eğimli tarafta tabanın altı açık kalmasın.
    const alt = Math.min(h - 0.5, yerY(x, z), yerY(a, b), yerY((a + x) / 2, (b + z) / 2)) - 0.5;
    if (!havuz) {
      y.dortgen(p(0, alt), q(0, alt), q(0, h + 0.05), p(0, h + 0.05), [nx, 0, nz], 0, 0, 0, 0, beton);
      continue;
    }
    engeller.push([poly[i], poly[j], h + 0.39]);
    for (const s of [-1, 1]) {
      y.dortgen(p(s, alt), q(s, alt), q(s, h + 0.33), p(s, h + 0.33), [s * nx, 0, s * nz], 0, 0, 0, 0, beton);
      y.dortgen(p(s, h + 0.33), q(s, h + 0.33), q(s * 0.8, h + 0.39), p(s * 0.8, h + 0.39),
        [s * nx * 0.7, 0.71, s * nz * 0.7], 0, 0, 0, 0, tas);
    }
    y.dortgen(p(-0.8, h + 0.39), q(-0.8, h + 0.39), q(0.8, h + 0.39), p(0.8, h + 0.39), yukari, 0, 0, 0, 0, tas);
  }
}

let engellerKuruldu = false;
function donanim() {
  const y = new Yapici(), ag = new Yapici(), su = new Yapici();
  const engeller: Engel[] = [];
  for (const { i, y: h } of duzAlanlar) {
    const { poly, tur, spor } = alanlar[i];
    if (tur !== 'saha' && tur !== 'su') continue;
    // Bina içinde kalan küçük su alanı dış mekândan görünmüyor.
    if (tur === 'su' && binalar.some((b) => poly.every(([x, z]) => icinde(x, z, b.poly)))) continue;
    kenarlar(poly, h, tur === 'su', y, engeller);
    if (tur === 'saha') saha(poly, h + 0.05, spor ?? 'genel', y, ag, engeller);
    else {
      const yuz = ucgenle(poly);
      const p = ([x, z]: number[]) => [x, h - 0.01, z];
      const uv = ([x, z]: number[]) => [x / 5, z / 5];
      for (let j = 0; j < yuz.length; j += 3) {
        const a = yuz[j], b = yuz[j + 1], c = yuz[j + 2];
        su.ucgen(p(a), p(b), p(c), yukari, uv(a), uv(b), uv(c), beyaz);
      }
    }
  }
  if (!engellerKuruldu) {
    for (const [[x, z], [a, b], h] of engeller) carpisma.ekleParca(x, z, a, b, h);
    engellerKuruldu = true;
  }
  return { y: y.bitir(), ag: ag.bitir(), su: su.bitir() };
}

// Sık tel örgüler için her teli ayrı çizmek yerine tek tekrarlanan maske.
function doku(su: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = su ? 256 : 64;
  const g = c.getContext('2d')!;
  if (su) {
    g.fillStyle = '#3795ac'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 440; i++) {
      const x = (i * 73.3) % 256, z = (i * 35.1) % 256;
      g.fillStyle = i % 6 === 0 ? '#cbf7fba0' : i % 3 ? '#7dd8dd60' : '#1f6b863e';
      for (let k = 0; k < 2; k++) {
        g.beginPath(); g.ellipse(x - k * 256, z, 2 + i % 13, 1.1, 0.1 * Math.sin(i), 0, PI * 2); g.fill();
      }
    }
  } else {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 4, 64); g.fillRect(0, 0, 64, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (su) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function SahaVeHavuz() {
  const g = useMemo(donanim, []);
  const ag = useMemo(() => doku(false), []);
  const su = useMemo(() => doku(true), []);
  useEffect(() => () => { ag.dispose(); su.dispose(); }, [ag, su]);
  useFrame((_, dt) => { su.offset.x = (su.offset.x + dt * 0.018) % 1; });
  return (
    <>
      <mesh geometry={g.y} receiveShadow>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.ag}>
        <meshLambertMaterial vertexColors alphaMap={ag} transparent depthWrite={false} side={THREE.DoubleSide} forceSinglePass />
      </mesh>
      <mesh geometry={g.su} receiveShadow>
        <meshPhongMaterial map={su} specular="#b9e4ed" shininess={50} />
      </mesh>
    </>
  );
}
