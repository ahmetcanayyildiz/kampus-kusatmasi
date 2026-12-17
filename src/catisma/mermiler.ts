// Mermi havuzu: mermiler önceden oluşturulur, ateşte yeniden kullanılır (çöp toplayıcıya iş çıkmaz).
import * as THREE from 'three';
import type { HasarTuru, Kaynak, Takim, Hedef } from './temel';

const YUKARI = new THREE.Vector3(0, 1, 0);
export type MermiCesidi = 'atis' | 'sarjli' | 'plazma' | 'sacma';

export class Mermi {
  onceki = new THREE.Vector3();
  hiz = new THREE.Vector3();
  baslangic = new THREE.Vector3();
  aktif = false; omur = 0; hasar = 0; darbe = 0.3;
  tur: HasarTuru = 'enerji';
  kaynak: Kaynak | null = null;
  takim: Takim = 'oyuncu';
  delme = 0;
  vurulanlar = new Set<Hedef>();
  dusme: null | { bas: number; son: number; enAz: number } = null;
  alan: null | { yaricap: number; carpan: number } = null;
  /** hangi silahın mermisi (isabet efekti ve hissi buna göre seçilir) */
  cesit: MermiCesidi = 'atis';
  constructor(public mesh: THREE.Mesh) {}
  get konum() { return this.mesh.position; }
}

export interface AtesOpts {
  baslangic: THREE.Vector3; yon: THREE.Vector3; hiz: number; hasar: number; tur: HasarTuru; kaynak: Kaynak;
  omur?: number; darbe?: number; delme?: number; dusme?: Mermi['dusme']; alan?: Mermi['alan']; cesit?: MermiCesidi; olcek?: number;
}

export class MermiHavuzu {
  ogeler: Mermi[] = [];
  private geo = new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6);
  private parlamaGeo = new THREE.SphereGeometry(0.16, 8, 6);
  private mats: Record<string, THREE.MeshBasicMaterial> = {
    oyuncu: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.75, 0.35) }),
    dusman: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.25, 0.65) }),
    sarjli: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.6) }),
    plazma: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.95, 1) }),
    sacma: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.3) }),
  };
  private parlamaMats: Record<string, THREE.MeshBasicMaterial> = {};
  sayi = 0;
  constructor(ebeveyn: THREE.Object3D, boyut = 60) {
    for (const [k, m] of Object.entries(this.mats)) {
      this.parlamaMats[k] = new THREE.MeshBasicMaterial({ color: m.color.clone(), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    }
    for (let i = 0; i < boyut; i++) {
      const m = new THREE.Mesh(this.geo, this.mats.oyuncu);
      const p = new THREE.Mesh(this.parlamaGeo, this.parlamaMats.oyuncu);
      m.add(p);
      m.userData.parlama = p;
      m.visible = false;
      ebeveyn.add(m);
      this.ogeler.push(new Mermi(m));
    }
  }
  private al() {
    for (const p of this.ogeler) if (!p.aktif) return p;
    return this.ogeler[0];
  }
  ates(o: AtesOpts) {
    const p = this.al();
    const cesit = o.cesit ?? 'atis', olcek = o.olcek ?? 1;
    p.cesit = cesit;
    p.aktif = true; p.omur = o.omur ?? 1.8; p.hasar = o.hasar; p.darbe = o.darbe ?? 0.3; p.delme = o.delme ?? 0;
    p.vurulanlar.clear(); p.dusme = o.dusme ?? null; p.alan = o.alan ?? null; p.tur = o.tur; p.kaynak = o.kaynak; p.takim = o.kaynak.takim;
    p.baslangic.copy(o.baslangic); p.konum.copy(o.baslangic); p.onceki.copy(o.baslangic);
    p.hiz.copy(o.yon).multiplyScalar(o.hiz);
    const anahtar = p.takim === 'dusman' ? 'dusman' : cesit === 'atis' ? 'oyuncu' : cesit;
    p.mesh.material = this.mats[anahtar];
    (p.mesh.userData.parlama as THREE.Mesh).material = this.parlamaMats[anahtar];
    p.mesh.scale.set(olcek, olcek * (cesit === 'sacma' ? 0.5 : 1), olcek);
    p.mesh.quaternion.setFromUnitVectors(YUKARI, o.yon);
    p.mesh.visible = true;
    return p;
  }
  birak(p: Mermi) { p.aktif = false; p.mesh.visible = false; }
  /** carp true dönerse mermi yok olur */
  guncelle(dt: number, carp: (p: Mermi) => boolean) {
    let n = 0;
    for (const p of this.ogeler) {
      if (!p.aktif) continue;
      p.omur -= dt;
      if (p.omur <= 0) { this.birak(p); continue; }
      p.onceki.copy(p.konum);
      p.konum.addScaledVector(p.hiz, dt);
      if (carp(p)) this.birak(p); else n++;
    }
    this.sayi = n;
  }
  temizle() { for (const p of this.ogeler) this.birak(p); }
  dispose() {
    this.geo.dispose(); this.parlamaGeo.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
    for (const m of Object.values(this.parlamaMats)) m.dispose();
    for (const p of this.ogeler) p.mesh.removeFromParent();
  }
}
