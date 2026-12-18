// Düşman modellerinde çizim çağrısını azaltır. Blender'dan gelen bir model parçası (örneğin koşucunun gövdesi)
// her renk için ayrı bir alt parça (primitive) taşır; three.js her birini ayrı çizer. Kızıl Koşucu böyle 30 çizim tutuyordu.
// Burada aynı model parçasının, dokusu olmayan ve parlaması aynı olan alt parçaları tek geometride birleştirilir;
// renkleri köşe rengine (vertex color) yazılır, görünüş değişmez. Model parçaları (düğümler) ayrı kalır, çünkü
// animasyon onları ayrı ayrı oynatır; adla aranan parçalar ('kalkan', 'zirh...') da düğümdür, onlara dokunulmaz.
// Model yüklendiğinde bir kez çalışır (src/catisma/Catisma.tsx).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Iliskiler = Map<THREE.Object3D, { nodes?: number }>;

/** Bir alt parçanın hangi grupla birleşebileceği; birleşemezse null */
function anahtar(m: THREE.Mesh): string | null {
  const mat = m.material as THREE.MeshStandardMaterial;
  if (Array.isArray(m.material) || !mat.isMeshStandardMaterial) return null;
  if (mat.map || mat.emissiveMap || mat.alphaMap || mat.vertexColors) return null;
  if (m.morphTargetInfluences?.length || m.children.length) return null;
  m.updateMatrix();
  if (!m.matrix.equals(BIRIM)) return null;
  const s = m as THREE.SkinnedMesh;
  const iskelet = s.isSkinnedMesh ? s.skeleton.bones.map((b) => b.uuid).join(',') + s.bindMatrix.elements.join(',') : '-';
  return [mat.emissive.getHex(), mat.emissiveIntensity, mat.transparent, mat.opacity, mat.side, mat.flatShading, iskelet].join('|');
}
const BIRIM = new THREE.Matrix4();

/** Özniteliği düz Float32 diziye çevirir: birleştirme aynı dizi türünü ister (iç içe ve normalize edilmiş veriler dahil). */
function duzle(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, boyut: number) {
  const d = new Float32Array(a.count * boyut);
  for (let i = 0; i < a.count; i++) {
    d[i * boyut] = a.getX(i);
    if (boyut > 1) d[i * boyut + 1] = a.getY(i);
    if (boyut > 2) d[i * boyut + 2] = a.getZ(i);
    if (boyut > 3) d[i * boyut + 3] = a.getW(i);
  }
  return new THREE.BufferAttribute(d, boyut);
}

function hazirla(m: THREE.Mesh, indeksli: boolean) {
  let g = m.geometry;
  if (!indeksli && g.index) g = g.toNonIndexed();
  const yeni = new THREE.BufferGeometry();
  if (indeksli && g.index) yeni.setIndex(Array.from(g.index.array));
  yeni.setAttribute('position', duzle(g.attributes.position, 3));
  if (!g.attributes.normal) { g = g.clone(); g.computeVertexNormals(); }
  yeni.setAttribute('normal', duzle(g.attributes.normal, 3));
  if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
    yeni.setAttribute('skinIndex', duzle(g.attributes.skinIndex, 4));
    yeni.setAttribute('skinWeight', duzle(g.attributes.skinWeight, 4));
  }
  // malzemenin rengi köşe rengine (three.js köşe rengini doğrusal renk uzayında okur; Color da doğrusal saklar)
  const c = (m.material as THREE.MeshStandardMaterial).color;
  const renk = new Float32Array(yeni.attributes.position.count * 3);
  for (let i = 0; i < renk.length; i += 3) { renk[i] = c.r; renk[i + 1] = c.g; renk[i + 2] = c.b; }
  yeni.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  return yeni;
}

/** Modelin alt parçalarını birleştirir. Döndürdüğü: [önceki çizim sayısı, sonraki çizim sayısı] */
export function parcalariBirlestir(kok: THREE.Object3D, iliskiler?: Iliskiler): [number, number] {
  let once = 0;
  const ebeveynler = new Set<THREE.Object3D>();
  kok.traverse((o) => { if ((o as THREE.Mesh).isMesh) { once++; if (o.parent) ebeveynler.add(o.parent); } });
  for (const ebeveyn of ebeveynler) {
    const gruplar = new Map<string, THREE.Mesh[]>();
    for (const c of ebeveyn.children) {
      const m = c as THREE.Mesh;
      if (!m.isMesh) continue;
      if (iliskiler?.get(m)?.nodes !== undefined) continue; // kendisi bir düğüm: animasyon ya da ad onu arıyor olabilir
      const k = anahtar(m);
      if (k === null) continue;
      gruplar.set(k, [...(gruplar.get(k) ?? []), m]);
    }
    for (const parcalar of gruplar.values()) {
      if (parcalar.length < 2) continue;
      const indeksli = parcalar.every((p) => p.geometry.index);
      const geo = mergeGeometries(parcalar.map((p) => hazirla(p, indeksli)));
      if (!geo) continue;
      const ilk = parcalar[0];
      const mat = (ilk.material as THREE.MeshStandardMaterial).clone();
      mat.color.set(0xffffff);
      mat.vertexColors = true;
      const s = ilk as THREE.SkinnedMesh;
      let yeni: THREE.Mesh;
      if (s.isSkinnedMesh) { const y = new THREE.SkinnedMesh(geo, mat); y.bind(s.skeleton, s.bindMatrix); yeni = y; }
      else yeni = new THREE.Mesh(geo, mat);
      yeni.name = ilk.name;
      yeni.castShadow = ilk.castShadow; yeni.receiveShadow = ilk.receiveShadow;
      yeni.frustumCulled = parcalar.every((p) => p.frustumCulled);
      ebeveyn.add(yeni);
      for (const p of parcalar) { ebeveyn.remove(p); p.geometry.dispose(); }
    }
  }
  let sonra = 0;
  kok.traverse((o) => { if ((o as THREE.Mesh).isMesh) sonra++; });
  return [once, sonra];
}
