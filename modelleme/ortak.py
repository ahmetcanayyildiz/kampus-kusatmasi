# Şile Hikâyeleri: Blender modelleme yardımcıları (Blender 5.x, arka planda çalışır).
# Kullanım: blender -b -P modelleme/silahlar.py   (bu dosyayı içe aktarır)
#
# Eksenler: Blender Z yukarı. glTF'e (+Y yukarı) aktarınca Blender -Y → oyunda +Z (ileri) olur.
# Bu yüzden modeller Blender'da -Y yönüne bakar. Birimler metre.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Oyunun paleti, ekranda görünen (sRGB) renkler: Kenney karakterleri gibi canlı ve doygun.
# mat() bunları glTF'in istediği doğrusal (linear) değerlere çevirir; çevrilmezse oyunda soluk görünür.
RENK = {
    'koyu': (0.25, 0.27, 0.32), 'gri': (0.55, 0.58, 0.63), 'acik': (0.92, 0.93, 0.94),
    'mercan': (0.96, 0.45, 0.28), 'turuncu': (0.98, 0.6, 0.2), 'sari': (1.0, 0.82, 0.26),
    'lacivert': (0.2, 0.33, 0.62), 'bordo': (0.72, 0.18, 0.22), 'ahsap': (0.66, 0.43, 0.27),
    'ten': (0.96, 0.76, 0.6), 'ten_koyu': (0.86, 0.62, 0.47), 'deri': (0.45, 0.32, 0.25), 'yesil': (0.4, 0.78, 0.33),
    'kirmizi': (0.92, 0.22, 0.2), 'cam': (0.62, 0.86, 0.95), 'kaucuk': (0.16, 0.16, 0.18),
}


def dogrusal(r):
    """sRGB (ekrandaki) → doğrusal renk"""
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in r)


def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


_mats = {}


def mat(ad, renk=None, isik=False, parlama=0.0):
    """Düz renk malzeme. isik=True: oyunda MeshBasicMaterial (ışıktan etkilenmez) olur; adı 'isik_' ile başlar.
    parlama > 0: glTF'e kendi ışığı (emissive) olarak yazılır (düşman gözleri gibi)."""
    tam = ('isik_' if isik else '') + ad
    if tam in _mats:
        return _mats[tam]
    m = bpy.data.materials.new(tam)
    r = dogrusal(renk if renk is not None else RENK[ad])
    m.diffuse_color = (*r, 1)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*r, 1)
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Metallic'].default_value = 0.0
    if parlama > 0:
        p.inputs['Emission Color'].default_value = (*r, 1)
        p.inputs['Emission Strength'].default_value = parlama
    _mats[tam] = m
    return m


def _nesne(ad, bm, malzeme, ebeveyn=None):
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(o)
    if malzeme is not None:
        me.materials.append(malzeme)
    if ebeveyn is not None:
        o.parent = ebeveyn
    for p in me.polygons:
        p.use_smooth = False
    return o


def kutu(ad, boyut, konum=(0, 0, 0), malzeme=None, pah=0.0, don=(0, 0, 0), ebeveyn=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(boyut), verts=bm.verts)
    if pah > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=pah, segments=1, affect='EDGES', profile=0.5)
    o = _nesne(ad, bm, malzeme, ebeveyn)
    o.location = konum
    o.rotation_euler = don
    return o


def silindir(ad, r, h, konum=(0, 0, 0), eksen='Z', malzeme=None, kenar=8, r2=None, ebeveyn=None, don=None):
    """eksen: 'X', 'Y', 'Z' boyunca uzanan silindir (r2 verilirse koni)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=kenar, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if eksen == 'X':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif eksen == 'Y':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'))
    o = _nesne(ad, bm, malzeme, ebeveyn)
    o.location = konum
    if don:
        o.rotation_euler = don
    return o


def halka(ad, R, r, konum=(0, 0, 0), eksen='Y', malzeme=None, kenar=10, kesit=5, ebeveyn=None):
    bm = bmesh.new()
    for i in range(kenar):
        a = 2 * math.pi * i / kenar
        for j in range(kesit):
            b = 2 * math.pi * j / kesit
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            bm.verts.new((x, y, z))
    bm.verts.ensure_lookup_table()
    for i in range(kenar):
        for j in range(kesit):
            a = i * kesit + j
            b = ((i + 1) % kenar) * kesit + j
            c = ((i + 1) % kenar) * kesit + (j + 1) % kesit
            d = i * kesit + (j + 1) % kesit
            bm.faces.new((bm.verts[a], bm.verts[b], bm.verts[c], bm.verts[d]))
    if eksen == 'Y':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    elif eksen == 'X':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    o = _nesne(ad, bm, malzeme, ebeveyn)
    o.location = konum
    return o


def kure(ad, r, konum=(0, 0, 0), malzeme=None, olcek=(1, 1, 1), bolum=1, ebeveyn=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=bolum, radius=r)
    bmesh.ops.scale(bm, vec=Vector(olcek), verts=bm.verts)
    o = _nesne(ad, bm, malzeme, ebeveyn)
    o.location = konum
    return o


def cubuk(ad, a, b, r, malzeme=None, kenar=7, r2=None, ebeveyn=None):
    """a noktasından b noktasına uzanan silindir."""
    a, b = Vector(a), Vector(b)
    d = b - a
    o = silindir(ad, r, d.length, (0, 0, 0), 'Z', malzeme, kenar, r2, ebeveyn)
    o.location = (a + b) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


def bos(ad, konum, ebeveyn=None):
    e = bpy.data.objects.new(ad, None)
    e.empty_display_size = 0.03
    bpy.context.scene.collection.objects.link(e)
    e.location = konum
    if ebeveyn is not None:
        e.parent = ebeveyn
    return e


def el_kol(ad, merkez, kavrama, parmak, dirsek_yon, uzunluk=0.3, sag=True, kol=True):
    """Silahı kavrayan çıplak el (Kenney karakterleri gibi ten rengi, tıknaz) + mercan manşet + lacivert mont kolu.
    merkez: kabzanın elin ortasına gelen noktası; kavrama: kabzanın uzandığı yön (parmaklar bu eksende dizilir);
    parmak: kabzadan parmakların sardığı yüze doğru yön; dirsek_yon: bilekten dirseğe yön; sag: sağ el mi."""
    Z = Vector(kavrama).normalized()
    Y = -Vector(parmak).normalized()
    Y = (Y - Z * Y.dot(Z)).normalized()
    X = Y.cross(Z)
    M = Matrix((X, Y, Z)).transposed()  # sütunlar yerel eksenler
    m = 1 if sag else -1
    o = Vector(merkez)
    ten, ten_koyu = mat('ten'), mat('ten_koyu')

    def parca(isim, boyut, yer, malz, pah):
        k = kutu(ad + '_' + isim, boyut, (0, 0, 0), malz, pah=pah)
        k.matrix_world = Matrix.Translation(o + M @ Vector(yer)) @ M.to_4x4()
        return k

    p = [
        parca('avuc', (0.03, 0.075, 0.088), (-0.033 * m, 0.012, 0), ten, 0.01),
        parca('topuk', (0.05, 0.03, 0.08), (-0.012 * m, 0.032, -0.004), ten, 0.01),
        parca('basparmak', (0.022, 0.056, 0.022), (0.03 * m, -0.012, 0.04), ten, 0.007),
    ]
    for i, (z, w) in enumerate(((0.031, 0.062), (0.01, 0.064), (-0.011, 0.062), (-0.031, 0.056))):
        p.append(parca(f'parmak{i}', (w, 0.024, 0.0195), (0.004 * m, -0.031, z), ten_koyu if i % 2 else ten, 0.006))
    d = Vector(dirsek_yon).normalized()
    bilek = o + M @ Vector((-0.035 * m, 0.03, -0.035))
    if not kol:  # kolu oyun kendisi çizer (ör. kılıç): yalnız el ve bilek noktası
        return p, bilek
    p.append(cubuk(ad + '_bilek', bilek - d * 0.01, bilek + d * 0.05, 0.032, ten, 8))
    p.append(cubuk(ad + '_manset', bilek + d * 0.045, bilek + d * 0.085, 0.046, mat('mercan'), 8))
    p.append(cubuk(ad + '_kol', bilek + d * 0.08, bilek + d * uzunluk, 0.05, mat('lacivert'), 8, r2=0.062))
    return p


def on_kol(ad='onkol', uzunluk=0.4):
    """Bilekten (köken) aşağı (-Z, oyunda -Y) uzanan ayrı ön kol: kod onu her karede bilekten dirseğe çevirir."""
    p = [
        cubuk(ad + '_bilek', (0, 0, 0.012), (0, 0, -0.05), 0.032, mat('ten'), 8),
        cubuk(ad + '_manset', (0, 0, -0.045), (0, 0, -0.085), 0.046, mat('mercan'), 8),
        cubuk(ad + '_kol', (0, 0, -0.08), (0, 0, -uzunluk), 0.05, mat('lacivert'), 8, r2=0.062),
    ]
    return birlestir(ad, p)


def birlestir(ad, nesneler):
    bpy.ops.object.select_all(action='DESELECT')
    for o in nesneler:
        o.select_set(True)
    bpy.context.view_layer.objects.active = nesneler[0]
    # ebeveynler korunarak dünya dönüşümleri uygulanır
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = ad
    o.data.name = ad
    return o


def disari(dosya, secili=None, animasyon=False):
    yol = os.path.join(KOK, dosya)
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    if secili:
        for o in secili:
            o.select_set(True)
    kw = dict(filepath=yol, export_format='GLB', export_yup=True, export_apply=True, export_materials='EXPORT',
              export_extras=False, export_cameras=False, export_lights=False, export_texcoords=False,
              export_normals=True, export_draco_mesh_compression_enable=False, use_selection=bool(secili))
    if animasyon:
        kw.update(export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
                  export_frame_range=False, export_anim_single_armature=True, export_reset_pose_bones=True)
    else:
        kw.update(export_animations=False)
    bpy.ops.export_scene.gltf(**kw)
    print('YAZILDI', yol, os.path.getsize(yol), 'bayt')
    return yol


def onizle(dosya, hedef=(0, 0, 0), uzaklik=1.0, aci=(35, 25), boyut=(640, 480), nesneler=None):
    """Workbench ile hızlı önizleme PNG'si (modelleme/onizleme/ altına)."""
    sahne = bpy.context.scene
    sahne.render.engine = 'BLENDER_WORKBENCH'
    sh = sahne.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_shadows = False
    sh.show_cavity = True
    sh.cavity_type = 'WORLD'
    sahne.display.shading.show_object_outline = True
    sahne.render.resolution_x, sahne.render.resolution_y = boyut
    sahne.render.film_transparent = False
    if sahne.world is None:
        sahne.world = bpy.data.worlds.new('dunya')
    sahne.world.color = (0.55, 0.62, 0.7)
    kam = bpy.data.objects.get('_onizleme_kam')
    if kam is None:
        kd = bpy.data.cameras.new('_onizleme_kam')
        kd.lens = 50
        kd.clip_start = 0.01
        kam = bpy.data.objects.new('_onizleme_kam', kd)
        sahne.collection.objects.link(kam)
    h = Vector(hedef)
    yaw, pitch = math.radians(aci[0]), math.radians(aci[1])
    # yaw 0: önden (oyunda +Z, Blender -Y) bakar
    yon = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
    kam.location = h + yon * uzaklik
    kam.rotation_mode = 'QUATERNION'
    kam.rotation_quaternion = (-yon).to_track_quat('-Z', 'Y')
    sahne.camera = kam
    yol = os.path.join(KOK, 'modelleme', 'onizleme', dosya)
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    sahne.render.filepath = yol
    bpy.ops.render.render(write_still=True)
    print('ONIZLEME', yol)
    return yol


def kaydet(dosya):
    yol = os.path.join(KOK, 'modelleme', dosya)
    kam = bpy.data.objects.get('_onizleme_kam')
    if kam:
        bpy.data.objects.remove(kam)
    bpy.ops.wm.save_as_mainfile(filepath=yol)


def gorus_onizle(dosya, konum, yon=(0, -1, 0), fov=66, yakin=0.14, boyut=(960, 540)):
    """Oyundaki kameranın gördüğü gibi (dikey görüş açısı fov, yakın düzlem yakin) önizleme."""
    onizle(dosya, boyut=boyut)  # sahne ayarları için; sonra kamerayı yeniden yerleştir
    sahne = bpy.context.scene
    kam = bpy.data.objects['_onizleme_kam']
    kam.data.sensor_fit = 'VERTICAL'
    kam.data.angle_y = math.radians(fov)
    kam.data.clip_start = yakin
    kam.location = konum
    kam.rotation_quaternion = Vector(yon).to_track_quat('-Z', 'Y')
    bpy.ops.render.render(write_still=True)
    kam.data.sensor_fit = 'AUTO'
    kam.data.lens = 50
    kam.data.clip_start = 0.01
    print('GORUS', sahne.render.filepath)
