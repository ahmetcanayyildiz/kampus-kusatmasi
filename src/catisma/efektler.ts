// Çatışma efektleri: havuzlu parçacıklar, parlama küreleri, vuruş kıvılcımı, patlama, kılıç izi ve
// pixelfx sprite efektleri (ölüm patlaması, savuşturma çakışması, ışınla iniş).
// Hepsi önceden ayrılır; her karede yeni nesne oluşturulmaz. Işık eklenmez (gölge atan ikinci ışık yok).
import * as THREE from 'three';

const VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uScale;
  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = -mv.z;
    float near = smoothstep(0.4, 1.6, depth); // kameraya çok yakın parçacık ekranı kaplamasın
    vAlpha *= near;
    gl_PointSize = near > 0.001 ? aSize * uScale / depth : 0.0;
    gl_Position = projectionMatrix * mv;
  }
`;
const FRAG = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.0, length(p)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

export interface YayOpts {
  konum: THREE.Vector3; sayi?: number; renk: THREE.Color; hiz?: number; dagilim?: number; yukari?: number;
  omur?: number; boyut?: number; yercekimi?: number; surtunme?: number; yon?: THREE.Vector3 | null; buyume?: number;
}

/** Tek Points nesnesi = tek çizim çağrısı. Halka tampon: yeni parçacık en eskisinin yerini alır. */
export class ParcacikSistemi {
  readonly points: THREE.Points;
  private imlec = 0;
  private pos: Float32Array; private hiz: Float32Array; private renk: Float32Array; private boy: Float32Array; private alfa: Float32Array;
  private omur: Float32Array; private maksOmur: Float32Array; private yc: Float32Array; private sur: Float32Array; private ilkBoy: Float32Array; private buy: Float32Array;
  private mat: THREE.ShaderMaterial;
  canli = 0;
  constructor(private kapasite = 700, normalKarisim = false) {
    const n = kapasite;
    this.pos = new Float32Array(n * 3); this.hiz = new Float32Array(n * 3); this.renk = new Float32Array(n * 3);
    this.boy = new Float32Array(n); this.alfa = new Float32Array(n); this.omur = new Float32Array(n); this.maksOmur = new Float32Array(n);
    this.yc = new Float32Array(n); this.sur = new Float32Array(n); this.ilkBoy = new Float32Array(n); this.buy = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.renk, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.boy, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alfa, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uScale: { value: 300 } },
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
      blendDst: normalKarisim ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }
  ekranYuksekligi(h: number) { this.mat.uniforms.uScale.value = h * 0.5; }

  yay({ konum, sayi = 12, renk, hiz = 4, dagilim = 1, yukari = 0.3, omur = 0.6, boyut = 0.25, yercekimi = 6, surtunme = 2, yon = null, buyume = 0 }: YayOpts) {
    for (let k = 0; k < sayi; k++) {
      const i = this.imlec;
      this.imlec = (this.imlec + 1) % this.kapasite;
      const i3 = i * 3;
      let dx = Math.random() * 2 - 1, dy = Math.random() * 2 - 1, dz = Math.random() * 2 - 1;
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
      if (yon) { dx = yon.x + dx * dagilim; dy = yon.y + dy * dagilim; dz = yon.z + dz * dagilim; }
      const s = hiz * (0.4 + Math.random() * 0.6);
      this.pos[i3] = konum.x; this.pos[i3 + 1] = konum.y; this.pos[i3 + 2] = konum.z;
      this.hiz[i3] = dx * s; this.hiz[i3 + 1] = dy * s + yukari * hiz; this.hiz[i3 + 2] = dz * s;
      const c = 0.7 + Math.random() * 0.3;
      this.renk[i3] = renk.r * c; this.renk[i3 + 1] = renk.g * c; this.renk[i3 + 2] = renk.b * c;
      this.maksOmur[i] = this.omur[i] = omur * (0.6 + Math.random() * 0.6);
      this.ilkBoy[i] = boyut * (0.6 + Math.random() * 0.8);
      this.yc[i] = yercekimi; this.sur[i] = surtunme; this.buy[i] = buyume;
    }
  }

  guncelle(dt: number) {
    let canli = 0;
    for (let i = 0; i < this.kapasite; i++) {
      if (this.omur[i] <= 0) {
        if (this.alfa[i] !== 0) { this.alfa[i] = 0; this.boy[i] = 0; }
        continue;
      }
      canli++;
      this.omur[i] -= dt;
      const t = Math.max(0, this.omur[i] / this.maksOmur[i]);
      const i3 = i * 3, s = Math.exp(-this.sur[i] * dt);
      this.hiz[i3] *= s; this.hiz[i3 + 1] = this.hiz[i3 + 1] * s - this.yc[i] * dt; this.hiz[i3 + 2] *= s;
      this.pos[i3] += this.hiz[i3] * dt; this.pos[i3 + 1] += this.hiz[i3 + 1] * dt; this.pos[i3 + 2] += this.hiz[i3 + 2] * dt;
      this.alfa[i] = t * t;
      this.boy[i] = this.buy[i] > 0 ? this.ilkBoy[i] * (1 + this.buy[i] * (1 - t)) : this.ilkBoy[i] * (0.4 + 0.6 * t);
    }
    this.canli = canli;
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.aColor.needsUpdate = a.aSize.needsUpdate = a.aAlpha.needsUpdate = true;
    this.points.visible = canli > 0;
  }
  temizle() { this.omur.fill(0); }
  dispose() { this.points.geometry.dispose(); this.mat.dispose(); this.points.removeFromParent(); }
}

/** Kısa parlama küreleri (namlu ağzı, vuruş, patlama). Toplamalı karışım, havuzdan. */
export class ParlamaHavuzu {
  private ogeler: THREE.Mesh[] = [];
  private geo = new THREE.IcosahedronGeometry(1, 1);
  private imlec = 0;
  constructor(ebeveyn: THREE.Object3D, boyut = 14) {
    for (let i = 0; i < boyut; i++) {
      const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.visible = false;
      m.userData = { omur: 0, maks: 1, r: 1 };
      m.renderOrder = 6;
      ebeveyn.add(m);
      this.ogeler.push(m);
    }
  }
  uret(konum: THREE.Vector3, renk: THREE.Color, r = 0.5, omur = 0.15) {
    const m = this.ogeler[this.imlec];
    this.imlec = (this.imlec + 1) % this.ogeler.length;
    m.position.copy(konum);
    (m.material as THREE.MeshBasicMaterial).color.copy(renk);
    m.userData.omur = m.userData.maks = omur;
    m.userData.r = r;
    m.visible = true;
  }
  guncelle(dt: number) {
    for (const m of this.ogeler) {
      if (!m.visible) continue;
      m.userData.omur -= dt;
      const t = m.userData.omur / m.userData.maks;
      if (t <= 0) { m.visible = false; continue; }
      m.scale.setScalar(m.userData.r * (1.4 - t * 0.6));
      (m.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }
  temizle() { for (const m of this.ogeler) m.visible = false; }
  dispose() { this.geo.dispose(); for (const m of this.ogeler) { (m.material as THREE.Material).dispose(); m.removeFromParent(); } }
}

export const RENK = {
  yakin: new THREE.Color(1.0, 2.4, 2.2),
  enerji: new THREE.Color(2.4, 1.4, 0.6),
  dusman: new THREE.Color(2.6, 0.4, 0.9),
  ates: new THREE.Color(2.6, 1.3, 0.45),
  duman: new THREE.Color(0.32, 0.24, 0.2),
  kalkan: new THREE.Color(0.4, 1.8, 2.6),
  plazma: new THREE.Color(0.6, 2.2, 3.0),
};

/** Vuruş: kıvılcım patlaması + kısa parlama. Patlama: büyük parlama + ateş kıvılcımları + yavaş çöken toz. */
export class Efektler {
  constructor(public p: ParcacikSistemi, public duman: ParcacikSistemi, public parlama: ParlamaHavuzu) {}
  vurus(konum: THREE.Vector3, tur: string, renk: THREE.Color | null = null, normal: THREE.Vector3 | null = null) {
    const c = renk || (tur === 'yakin' ? RENK.yakin : RENK.enerji);
    this.p.yay({ konum, sayi: 14, renk: c, hiz: 6, yukari: 0.25, omur: 0.45, boyut: 0.18, yercekimi: 9, surtunme: 3, yon: normal, dagilim: normal ? 0.8 : 1 });
    this.parlama.uret(konum, c, 0.35, 0.12);
  }
  patlama(konum: THREE.Vector3, olcek = 1) {
    this.parlama.uret(konum, RENK.ates, 1.6 * olcek, 0.35);
    this.p.yay({ konum, sayi: 40, renk: RENK.ates, hiz: 9 * olcek, yukari: 0.4, omur: 0.7, boyut: 0.45 * olcek, yercekimi: 5, surtunme: 2.5 });
    this.duman.yay({ konum, sayi: 18, renk: RENK.duman, hiz: 3 * olcek, yukari: 0.6, omur: 1.6, boyut: 1.2 * olcek, yercekimi: -0.5, surtunme: 1.5, buyume: 1.2 });
  }
}

/** Kurdele iz: kılıcın kabzası ve ucunun son N konumundan sönen bir şerit. */
export class Iz {
  readonly mesh: THREE.Mesh;
  private taban: THREE.Vector3[] = []; private uc: THREE.Vector3[] = [];
  private konumlar: Float32Array; private alfalar: Float32Array;
  private mat: THREE.ShaderMaterial;
  private aktif = false; private opaklik = 0;
  constructor(private n = 14, renk = new THREE.Color(0.9, 2.4, 2.2)) {
    for (let i = 0; i < n; i++) { this.taban.push(new THREE.Vector3()); this.uc.push(new THREE.Vector3()); }
    this.konumlar = new Float32Array(n * 6);
    this.alfalar = new Float32Array(n * 2);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.konumlar, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alfalar, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: renk }, uOpacity: { value: 0 } },
      vertexShader: 'attribute float aAlpha; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      // yeni kısmı (vA yüksek) beyaza kaçar: enerji kılıcı izinin sıcak çekirdeği
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ float a = vA * uOpacity; vec3 c = mix(uColor, vec3(1.0), pow(vA, 5.0) * 0.8); gl_FragColor = vec4(c * a, a); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 7;
  }
  baslat(t: THREE.Vector3, u: THREE.Vector3) {
    for (let i = 0; i < this.n; i++) { this.taban[i].copy(t); this.uc[i].copy(u); }
    this.aktif = true; this.opaklik = 1; this.mesh.visible = true;
  }
  durdur() { this.aktif = false; }
  guncelle(dt: number, t: THREE.Vector3, u: THREE.Vector3) {
    if (!this.mesh.visible) return;
    if (this.aktif) {
      this.taban.unshift(this.taban.pop()!.copy(t));
      this.uc.unshift(this.uc.pop()!.copy(u));
    } else {
      this.opaklik -= dt * 5;
      if (this.opaklik <= 0) { this.mesh.visible = false; return; }
    }
    for (let i = 0; i < this.n; i++) {
      const f = 1 - i / (this.n - 1), a = this.taban[i], b = this.uc[i], k = i * 6;
      this.konumlar[k] = a.x; this.konumlar[k + 1] = a.y; this.konumlar[k + 2] = a.z;
      this.konumlar[k + 3] = b.x; this.konumlar[k + 4] = b.y; this.konumlar[k + 5] = b.z;
      this.alfalar[i * 2] = f * f * 0.35; this.alfalar[i * 2 + 1] = f * 1.0;
    }
    this.mat.uniforms.uOpacity.value = Math.max(0, this.opaklik);
    const at = this.mesh.geometry.attributes;
    at.position.needsUpdate = at.aAlpha.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.removeFromParent(); }
}

/** pixelfx JSON'unun bize gereken kısmı (meta.pixelfx). */
export interface PixelfxVeri { meta: { pixelfx: { fps: number; frames: number; frameSize: [number, number]; columns: number; pivot: [number, number] } } }
interface SpriteTanim {
  doku: THREE.Texture; fps: number; kare: number; sut: number; sat: number; olcek: THREE.Vector2; merkez: THREE.Vector2;
  yukseklik: number; havuz: number; bos: THREE.Sprite[]; kuyruk: number;
}
interface CanliSprite { s: THREE.Sprite; t: number; tanim: SpriteTanim }

/** Animasyonlu sprite efektleri: kameraya dönük billboard, kare kare oynar (piksel görünüm korunur). */
export class SpriteFx {
  private tanimlar = new Map<string, SpriteTanim>();
  private canli: CanliSprite[] = [];
  constructor(private sahne: THREE.Object3D) {}
  kaydet(ad: string, doku: THREE.Texture, veri: PixelfxVeri, yukseklik: number, havuz = 6, kuyruk = 0.3) {
    const px = veri?.meta?.pixelfx;
    if (!doku || !px) return;
    doku.magFilter = doku.minFilter = THREE.NearestFilter;
    doku.generateMipmaps = false;
    doku.colorSpace = THREE.SRGBColorSpace;
    doku.needsUpdate = true;
    const [fw, fh] = px.frameSize;
    this.tanimlar.set(ad, {
      doku, fps: px.fps, kare: px.frames, sut: px.columns, sat: Math.ceil(px.frames / px.columns),
      olcek: new THREE.Vector2((fw / fh) * yukseklik, yukseklik), merkez: new THREE.Vector2(px.pivot[0] / fw, 1 - px.pivot[1] / fh),
      yukseklik, havuz, bos: [], kuyruk,
    });
  }
  var(ad: string) { return this.tanimlar.has(ad); }
  private yap(t: SpriteTanim) {
    const doku = t.doku.clone();
    doku.repeat.set(1 / t.sut, 1 / t.sat);
    doku.needsUpdate = true;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, transparent: true, depthWrite: false, fog: false }));
    s.center.copy(t.merkez);
    s.renderOrder = 6;
    return s;
  }
  oynat(ad: string, konum: THREE.Vector3, yukseklik = 0) {
    const t = this.tanimlar.get(ad);
    if (!t) return;
    const olcek = yukseklik > 0 ? yukseklik / t.yukseklik : 1;
    let s = t.bos.pop();
    if (!s) {
      const benim = this.canli.filter((c) => c.tanim === t);
      if (benim.length >= t.havuz) { const eski = benim[0]; this.canli.splice(this.canli.indexOf(eski), 1); s = eski.s; }
      else s = this.yap(t);
    }
    s.position.copy(konum);
    s.scale.set(t.olcek.x * olcek, t.olcek.y * olcek, 1);
    s.material.opacity = 1;
    s.visible = true;
    if (!s.parent) this.sahne.add(s);
    const c = { s, t: 0, tanim: t };
    this.kare(c, 0);
    this.canli.push(c);
  }
  private kare(c: CanliSprite, i: number) {
    const t = c.tanim;
    c.s.material.map!.offset.set((i % t.sut) / t.sut, 1 - (Math.floor(i / t.sut) + 1) / t.sat);
  }
  guncelle(dt: number) {
    for (let i = this.canli.length - 1; i >= 0; i--) {
      const c = this.canli[i], t = c.tanim;
      c.t += dt;
      const k = Math.floor(c.t * t.fps);
      if (k >= t.kare) { c.s.visible = false; this.canli.splice(i, 1); t.bos.push(c.s); continue; }
      this.kare(c, k);
      const o = k / t.kare;
      c.s.material.opacity = t.kuyruk > 0 && o > 1 - t.kuyruk ? (1 - o) / t.kuyruk : 1;
    }
  }
  temizle() { for (const c of this.canli) { c.s.visible = false; c.tanim.bos.push(c.s); } this.canli.length = 0; }
  dispose() {
    this.temizle();
    for (const t of this.tanimlar.values()) {
      for (const s of t.bos) { s.removeFromParent(); s.material.map?.dispose(); s.material.dispose(); }
      t.doku.dispose();
    }
    this.tanimlar.clear();
  }
}

/** Enerji kılıcı ışıması: bıçağı saran kapsül, kenara doğru yumuşakça sönen (fresnel) toplamsal ışık.
 *  İki kat kullanılır: içte parlak dar ışıma, dışta geniş hale. `guc` titreşim ve savuruşla değişir.
 *  `ortu`: toplamsal yerine örten karışım; açık renkli gündüz arka planında da renk görünür (toplamsal ışık açık zeminde beyaza kaçar). */
export class Isima {
  readonly mesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  constructor(yaricap: number, boy: number, renk: THREE.Color, us = 1.6, beyaz = 0.5, ortu = false) {
    const g = new THREE.CapsuleGeometry(yaricap, boy, 6, 14);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uRenk: { value: renk }, uGuc: { value: 1 }, uUs: { value: us }, uBeyaz: { value: beyaz } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uRenk; uniform float uGuc; uniform float uUs; uniform float uBeyaz; varying vec3 vN; varying vec3 vV; void main(){ float f = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0); float a = pow(f, uUs) * uGuc; vec3 c = mix(uRenk, vec3(1.0), pow(f, 6.0) * uBeyaz); gl_FragColor = vec4(c * a, a); }',
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: ortu ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = ortu ? 9 : 10;
  }
  set guc(v: number) { this.mat.uniforms.uGuc.value = v; }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.removeFromParent(); }
}
