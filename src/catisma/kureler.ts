// Can/enerji küreleri (Doom'daki "yakın dövüş, iyileş" döngüsü): ölen düşman küre saçar; küreler zıplayıp
// yere oturur, oyuncu yaklaşınca mıknatısla çekilir. Can tamken can küresi alınmaz, yerde kalır.
import * as THREE from 'three';
import { CATISMA } from './ayarlar';
import type { Istatistik, Olaylar } from './temel';

type Tur = 'can' | 'enerji';
const RENKLER: Record<Tur, { ic: THREE.Color; hale: THREE.Color }> = {
  can: { ic: new THREE.Color(0.45, 1, 0.55), hale: new THREE.Color(0.15, 0.7, 0.25) },
  enerji: { ic: new THREE.Color(0.5, 0.85, 1), hale: new THREE.Color(0.15, 0.4, 0.9) },
};
interface Kure { tur: Tur; mesh: THREE.Group; hiz: THREE.Vector3; t: number; miktar: number; duruyor: boolean; faz: number }
const _to = new THREE.Vector3();

export class Kureler {
  private icGeo = new THREE.IcosahedronGeometry(0.13, 1);
  private haleGeo = new THREE.IcosahedronGeometry(0.28, 1);
  private mat: Record<Tur, { ic: THREE.MeshBasicMaterial; hale: THREE.MeshBasicMaterial }>;
  private canli: Kure[] = [];
  private bos: Kure[] = [];
  private t = 0;
  constructor(private sahne: THREE.Object3D, private yerY: (x: number, z: number) => number, private ses: (ad: string, g?: number) => void, private olaylar: Olaylar) {
    const m = (c: THREE.Color, saydam: boolean) => new THREE.MeshBasicMaterial({ color: c, ...(saydam ? { transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false } : {}) });
    this.mat = {
      can: { ic: m(RENKLER.can.ic, false), hale: m(RENKLER.can.hale, true) },
      enerji: { ic: m(RENKLER.enerji.ic, false), hale: m(RENKLER.enerji.hale, true) },
    };
  }
  private al(tur: Tur): Kure {
    if (this.canli.length >= CATISMA.kure.enCok) { const e = this.canli.shift()!; e.mesh.visible = false; this.bos.push(e); }
    const i = this.bos.findIndex((o) => o.tur === tur);
    if (i >= 0) return this.bos.splice(i, 1)[0];
    const g = new THREE.Group();
    g.add(new THREE.Mesh(this.icGeo, this.mat[tur].ic), new THREE.Mesh(this.haleGeo, this.mat[tur].hale));
    this.sahne.add(g);
    return { tur, mesh: g, hiz: new THREE.Vector3(), t: 0, miktar: 0, duruyor: false, faz: 0 };
  }
  sac(kok: THREE.Vector3, { can = 0, enerji = 0 }: { can?: number; enerji?: number }) {
    for (const [tur, toplam] of [['can', can], ['enerji', enerji]] as [Tur, number][]) {
      let kalan = Math.round(toplam);
      while (kalan > 0) {
        const m = Math.min(CATISMA.kure.deger, kalan);
        kalan -= m;
        const o = this.al(tur);
        o.miktar = m; o.t = 0; o.duruyor = false; o.faz = Math.random() * Math.PI * 2;
        o.mesh.position.copy(kok); o.mesh.position.y += 0.6;
        const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5;
        o.hiz.set(Math.cos(a) * s, 3.5 + Math.random() * 2.5, Math.sin(a) * s);
        o.mesh.visible = true;
        this.canli.push(o);
      }
    }
  }
  guncelle(dt: number, ayak: THREE.Vector3, ist: Istatistik) {
    this.t += dt;
    const c = CATISMA.kure;
    for (let i = this.canli.length - 1; i >= 0; i--) {
      const o = this.canli[i], p = o.mesh.position;
      o.t += dt;
      const ister = !ist.oldu && (o.tur === 'can' ? ist.can < ist.maksCan : ist.enerji < ist.maksEnerji);
      _to.set(ayak.x - p.x, ayak.y + 1 - p.y, ayak.z - p.z);
      const d = _to.length();
      if (ister && d < c.toplama) {
        o.mesh.visible = false;
        if (o.tur === 'can') ist.iyiles(o.miktar); else ist.enerjiEkle(o.miktar);
        this.ses('toplama', 0.45);
        this.olaylar.emit('kure:alindi', { tur: o.tur, miktar: o.miktar });
        this.canli.splice(i, 1); this.bos.push(o);
        continue;
      }
      if (ister && d < c.miknatis && o.t > 0.35) {
        const cek = c.miknatisHiz * (1.4 - d / c.miknatis);
        o.hiz.lerp(_to.multiplyScalar(cek / Math.max(d, 0.001)), 1 - Math.exp(-10 * dt));
        p.addScaledVector(o.hiz, dt);
        o.duruyor = false;
      } else {
        const zemin = this.yerY(p.x, p.z) + 0.45;
        if (!o.duruyor) {
          o.hiz.y -= 14 * dt; o.hiz.x *= Math.exp(-1.5 * dt); o.hiz.z *= Math.exp(-1.5 * dt);
          p.addScaledVector(o.hiz, dt);
          if (p.y < zemin) { p.y = zemin; if (Math.abs(o.hiz.y) < 1.2) o.duruyor = true; o.hiz.y = -o.hiz.y * 0.35; }
        } else p.y = zemin + Math.sin(this.t * 3 + o.faz) * 0.08;
      }
      const kalan = c.omur - o.t;
      if (kalan <= 0) { o.mesh.visible = false; this.canli.splice(i, 1); this.bos.push(o); continue; }
      o.mesh.visible = kalan > 3 || Math.sin(o.t * (kalan < 1.2 ? 30 : 16)) > -0.2;
      o.mesh.children[1].scale.setScalar(1 + Math.sin(this.t * 6 + o.faz) * 0.15);
    }
  }
  temizle() { for (const o of this.canli) { o.mesh.visible = false; this.bos.push(o); } this.canli.length = 0; }
  dispose() {
    this.temizle();
    for (const o of this.bos) o.mesh.removeFromParent();
    this.icGeo.dispose(); this.haleGeo.dispose();
    for (const m of Object.values(this.mat)) { m.ic.dispose(); m.hale.dispose(); }
  }
}
