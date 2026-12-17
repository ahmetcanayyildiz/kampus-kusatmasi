# Kampüse özel düşman modelleri (iskeletli, animasyonlu) → public/catisma/modeller/*.glb
# Çalıştır: "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P modelleme/dusmanlar.py [-- guvenlik cim otomat]
#
# Hepsi robot (AGENTS.md kural 4). Ölçü metre, ayaklar z=0'da, ön yüz Blender -Y (oyunda +Z).
# Klipler oyunun beklediği adlarla: Idle (döngü), Run (döngü), Attack (bir kez). Ölüm efekti oyunda sprite ile.
# Parçalar kemiklere sert bağlıdır (deri ağırlığı yok): three.js'te kemik düğümleri hareket ettirilir.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib

import ortak

importlib.reload(ortak)
import bpy
from mathutils import Matrix, Vector
from ortak import (birlestir, cubuk, disari, halka, kaydet, kure, kutu, mat, onizle, silindir, temizle)

FPS = 24


def basla():
    temizle()
    ortak._mats.clear()
    bpy.context.scene.render.fps = FPS


def iskelet(ad, kemikler):
    """kemikler: [(ad, bas, uzunluk, ebeveyn)]; her kemik +Z yönünde (yerel X = dünya X: öne/arkaya sallanma,
    yerel Y = dünya Z: kendi çevresinde dönme)."""
    veri = bpy.data.armatures.new(ad)
    o = bpy.data.objects.new(ad, veri)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for k, bas, boy, ebeveyn in kemikler:
        b = veri.edit_bones.new(k)
        b.head = Vector(bas)
        b.tail = Vector(bas) + Vector((0, 0, boy))
        b.roll = 0
        if ebeveyn:
            b.parent = veri.edit_bones[ebeveyn]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in o.pose.bones:
        pb.rotation_mode = 'XYZ'
    return o


def bagla(arm, kemik, parcalar, ad=None):
    """Parçaları birleştirip kemiğe sert bağlar (dünyadaki yeri değişmez)."""
    n = birlestir(ad or kemik, parcalar) if len(parcalar) > 1 or ad else parcalar[0]
    bpy.context.view_layer.update()
    mw = n.matrix_world.copy()
    n.parent = arm
    n.parent_type = 'BONE'
    n.parent_bone = kemik
    bpy.context.view_layer.update()
    n.matrix_world = mw
    return n


def klip(arm, ad, kareler, dongu=True):
    """kareler: {kemik: [(kare, (rx, ry, rz) derece, (x, y, z) konum ya da None)]}"""
    arm.animation_data_create()
    act = bpy.data.actions.new(ad)
    act.use_fake_user = True
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    for kemik, liste in kareler.items():
        pb = arm.pose.bones[kemik]
        for kare, rot, loc in liste:
            pb.rotation_euler = tuple(math.radians(a) for a in rot)
            pb.keyframe_insert('rotation_euler', frame=kare)
            if loc is not None:
                pb.location = loc
                pb.keyframe_insert('location', frame=kare)
    # doğrusal değil yumuşak; döngülerde ilk kare = son kare olmalı (kareler öyle yazıldı)
    return act


def bitir(arm, aksiyonlar):
    # dışa aktarıcı her aksiyonu ayrı klip olarak yazar; dinlenme pozuna dön
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    for a in aksiyonlar:
        a.use_fake_user = True


def yazi(ad, metin, boyut, konum, malzeme, kalinlik=0.004):
    cu = bpy.data.curves.new(ad, 'FONT')
    cu.body = metin
    cu.size = boyut
    cu.extrude = kalinlik
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    o = bpy.data.objects.new(ad + '_egri', cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    m = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(m)
    me.materials.clear()
    me.materials.append(malzeme)
    m.location = konum
    m.rotation_euler = (math.radians(90), 0, 0)  # yüzü -Y'ye (öne)
    return m


# ---------------------------------------------------------------- Bozuk Güvenlik Robotu
def guvenlik():
    basla()
    lac, gri, koyu, sari = mat('lacivert'), mat('gri'), mat('koyu'), mat('sari')
    goz = mat('vizor', (1.0, 0.18, 0.12), parlama=2.0)
    arm = iskelet('iskelet', [
        ('kok', (0, 0, 0.92), 0.15, None),
        ('govde', (0, 0, 1.05), 0.3, 'kok'),
        ('bas', (0, 0, 1.6), 0.2, 'govde'),
        ('kol_sag', (-0.33, 0, 1.48), 0.1, 'govde'),
        ('kol_sol', (0.33, 0, 1.48), 0.1, 'govde'),
        ('bacak_sag', (-0.13, 0, 0.9), 0.1, 'kok'),
        ('bacak_sol', (0.13, 0, 0.9), 0.1, 'kok'),
    ])
    bagla(arm, 'kok', [kutu('kalca', (0.38, 0.26, 0.18), (0, 0, 0.95), koyu, pah=0.03),
                       kutu('kemer', (0.4, 0.28, 0.05), (0, 0, 1.03), sari)], 'p_kok')
    govde = [
        kutu('gogus', (0.56, 0.36, 0.5), (0, 0, 1.3), lac, pah=0.05),
        kutu('yelek_serit', (0.57, 0.37, 0.05), (0, 0, 1.2), sari),
        kutu('omuz_sag', (0.16, 0.3, 0.12), (-0.33, 0, 1.52), gri, pah=0.03),
        kutu('omuz_sol', (0.16, 0.3, 0.12), (0.33, 0, 1.52), gri, pah=0.03),
        kutu('levha', (0.36, 0.02, 0.12), (0, -0.185, 1.38), mat('levha', (0.95, 0.95, 0.9))),
        kutu('anten_kutu', (0.1, 0.08, 0.1), (0.16, 0.16, 1.58), koyu),
        cubuk('anten', (0.16, 0.16, 1.6), (0.16, 0.16, 1.9), 0.008, koyu, 5),
        kure('anten_ucu', 0.025, (0.16, 0.16, 1.9), goz),
        yazi('yazi', 'GÜVENLİK', 0.065, (0, -0.197, 1.38), lac),
    ]
    bagla(arm, 'govde', govde, 'p_govde')
    bas = [
        kutu('kafa', (0.3, 0.3, 0.26), (0, 0, 1.72), gri, pah=0.04),
        kutu('kask', (0.34, 0.34, 0.1), (0, 0.01, 1.86), lac, pah=0.03),
        kutu('siperlik', (0.34, 0.12, 0.03), (0, -0.2, 1.82), lac),
        kutu('vizor', (0.24, 0.02, 0.06), (0, -0.152, 1.73), goz),
        kutu('kulak_sag', (0.04, 0.1, 0.1), (-0.17, 0, 1.72), koyu),
        kutu('kulak_sol', (0.04, 0.1, 0.1), (0.17, 0, 1.72), koyu),
    ]
    bagla(arm, 'bas', bas, 'p_bas')
    for yan, ad in ((-1, 'sag'), (1, 'sol')):
        x = 0.36 * yan
        kol = [
            cubuk(f'ust_{ad}', (x, 0, 1.48), (x, 0, 1.2), 0.06, gri, 7),
            kure(f'dirsek_{ad}', 0.065, (x, 0, 1.2), koyu),
            cubuk(f'alt_{ad}', (x, 0, 1.2), (x, -0.08, 0.95), 0.055, lac, 7),
            kutu(f'el_{ad}', (0.1, 0.1, 0.1), (x, -0.09, 0.9), koyu, pah=0.02),
        ]
        if ad == 'sag':  # cop
            kol.append(cubuk('cop', (x, -0.09, 0.9), (x, -0.5, 0.82), 0.025, mat('kaucuk'), 6))
            kol.append(kure('cop_ucu', 0.035, (x, -0.5, 0.82), goz))
        bagla(arm, f'kol_{ad}', kol, f'p_kol_{ad}')
        bacak = [
            cubuk(f'uyluk_{ad}', (0.13 * yan, 0, 0.9), (0.13 * yan, 0, 0.5), 0.075, gri, 7),
            kure(f'diz_{ad}', 0.08, (0.13 * yan, 0, 0.5), koyu),
            cubuk(f'baldir_{ad}', (0.13 * yan, 0, 0.5), (0.13 * yan, 0, 0.1), 0.07, lac, 7),
            kutu(f'ayak_{ad}', (0.15, 0.28, 0.1), (0.13 * yan, -0.05, 0.05), koyu, pah=0.025),
        ]
        bagla(arm, f'bacak_{ad}', bacak, f'p_bacak_{ad}')
    # bariyer kalkanı (sol kolda): oyunda 'kalkan' kırılınca gizlenir
    kalkan = birlestir('kalkan', [
        kutu('kalkan_govde', (0.62, 0.04, 0.95), (0.3, -0.36, 1.08), mat('kalkan', (0.45, 0.7, 0.95)), pah=0.03),
        kutu('kalkan_serit', (0.63, 0.05, 0.08), (0.3, -0.365, 1.25), sari),
        kutu('kalkan_serit2', (0.63, 0.05, 0.08), (0.3, -0.365, 0.92), sari),
        kutu('kalkan_pencere', (0.36, 0.05, 0.12), (0.3, -0.366, 1.42), mat('pencere', (0.15, 0.2, 0.28))),
    ])
    bagla(arm, 'kol_sol', [kalkan])

    a = []
    # bekleme: nefes alır, başı sağa sola tarar
    a.append(klip(arm, 'Idle', {
        'govde': [(1, (0, 0, 0), (0, 0, 0)), (24, (3, 0, 0), (0, 0.015, 0)), (48, (0, 0, 0), (0, 0, 0))],
        'bas': [(1, (0, 0, -25), None), (16, (0, 0, -25), None), (28, (0, 0, 25), None), (40, (0, 0, 25), None), (48, (0, 0, -25), None)],
        'kol_sol': [(1, (-35, 0, 0), None), (48, (-35, 0, 0), None)],
        'kol_sag': [(1, (8, 0, 0), None), (24, (4, 0, 0), None), (48, (8, 0, 0), None)],
    }))
    # koşu (0,5 sn)
    a.append(klip(arm, 'Run', {
        'kok': [(1, (0, 0, 0), (0, 0, 0)), (4, (0, 0, 0), (0, 0, 0.06)), (7, (0, 0, 0), (0, 0, 0)), (10, (0, 0, 0), (0, 0, 0.06)), (13, (0, 0, 0), (0, 0, 0))],
        'govde': [(1, (-10, 0, 0), None), (13, (-10, 0, 0), None)],
        'bacak_sag': [(1, (-35, 0, 0), None), (7, (35, 0, 0), None), (13, (-35, 0, 0), None)],
        'bacak_sol': [(1, (35, 0, 0), None), (7, (-35, 0, 0), None), (13, (35, 0, 0), None)],
        'kol_sag': [(1, (30, 0, 0), None), (7, (-30, 0, 0), None), (13, (30, 0, 0), None)],
        'kol_sol': [(1, (-40, 0, 0), None), (13, (-40, 0, 0), None)],
    }))
    # saldırı: copu kaldırır ve indirir (vuruş anı ~0,38 sn = 9. kare)
    a.append(klip(arm, 'Attack', {
        'govde': [(1, (0, 0, 0), None), (7, (6, 0, -15), None), (10, (-18, 0, 12), None), (20, (0, 0, 0), None)],
        'kol_sag': [(1, (0, 0, 0), None), (7, (-150, 0, 0), None), (10, (-60, 0, 0), None), (13, (-50, 0, 0), None), (20, (0, 0, 0), None)],
        'kol_sol': [(1, (-35, 0, 0), None), (20, (-35, 0, 0), None)],
        'bacak_sag': [(1, (0, 0, 0), None), (9, (-12, 0, 0), None), (20, (0, 0, 0), None)],
    }, dongu=False))
    bitir(arm, a)
    disari('public/catisma/modeller/guvenlik-robotu.glb', animasyon=True)
    onizle('guvenlik-robotu.png', (0, 0, 1.0), 4.2, (-30, 12))
    kaydet('guvenlik-robotu.blend')


# ---------------------------------------------------------------- Çılgın Çim Biçme Makinesi
def cim():
    basla()
    yesil, koyu, gri, mercan, kau = mat('yesil'), mat('koyu'), mat('gri'), mat('mercan'), mat('kaucuk')
    goz = mat('far', (1.0, 0.25, 0.1), parlama=2.0)
    arm = iskelet('iskelet', [
        ('kok', (0, 0, 0.0), 0.1, None),
        ('govde', (0, 0, 0.3), 0.1, 'kok'),
        ('tekerlek_on', (0, -0.3, 0.13), 0.05, 'kok'),
        ('tekerlek_arka', (0, 0.32, 0.16), 0.05, 'kok'),
        ('bicak', (0, -0.02, 0.08), 0.04, 'kok'),
        ('sap', (0, 0.42, 0.48), 0.1, 'govde'),
    ])
    govde = [
        kutu('kasa', (0.68, 0.9, 0.22), (0, 0, 0.3), yesil, pah=0.06),
        kutu('kaput', (0.5, 0.5, 0.16), (0, 0.05, 0.47), yesil, pah=0.05),
        silindir('motor', 0.16, 0.14, (0, 0.08, 0.6), 'Z', koyu, 8),
        silindir('motor_kapak', 0.12, 0.04, (0, 0.08, 0.69), 'Z', mercan, 8),
        kutu('tampon', (0.72, 0.06, 0.1), (0, -0.47, 0.24), koyu),
        kutu('far_sag', (0.1, 0.03, 0.06), (-0.2, -0.46, 0.36), goz),
        kutu('far_sol', (0.1, 0.03, 0.06), (0.2, -0.46, 0.36), goz),
        kutu('agiz', (0.5, 0.03, 0.04), (0, -0.465, 0.28), mat('kaucuk')),
        kutu('yan_serit_sag', (0.02, 0.6, 0.06), (-0.345, 0, 0.33), mercan),
        kutu('yan_serit_sol', (0.02, 0.6, 0.06), (0.345, 0, 0.33), mercan),
        kutu('torba', (0.46, 0.3, 0.3), (0, 0.6, 0.38), mat('torba', (0.25, 0.33, 0.2)), pah=0.06),
    ]
    # dişler (önde testere gibi)
    for i in range(7):
        x = -0.3 + i * 0.1
        govde.append(silindir(f'dis{i}', 0.035, 0.09, (x, -0.52, 0.17), 'Y', gri, 4, r2=0.0, don=(0, 0, 0)))
    bagla(arm, 'govde', govde, 'p_govde')
    bagla(arm, 'sap', [cubuk('sap_sag', (-0.2, 0.42, 0.48), (-0.22, 0.85, 1.0), 0.022, koyu, 6),
                       cubuk('sap_sol', (0.2, 0.42, 0.48), (0.22, 0.85, 1.0), 0.022, koyu, 6),
                       cubuk('tutamak', (-0.25, 0.85, 1.0), (0.25, 0.85, 1.0), 0.03, kau, 6),
                       kure('sap_lamba', 0.04, (0, 0.85, 1.04), goz)], 'p_sap')
    for kemik, y, r in (('tekerlek_on', -0.3, 0.13), ('tekerlek_arka', 0.32, 0.16)):
        parca = []
        for x in (-0.38, 0.38):
            parca.append(silindir(f'{kemik}_{x}', r, 0.09, (x, y, r), 'X', kau, 10))
            parca.append(silindir(f'{kemik}_jant_{x}', r * 0.5, 0.095, (x, y, r), 'X', mercan, 6))
        bagla(arm, kemik, parca, 'p_' + kemik)
    bicak = [silindir('bicak_gobek', 0.06, 0.04, (0, -0.02, 0.09), 'Z', koyu, 8)]
    for i in range(3):
        aci = i * 2 * math.pi / 3
        bicak.append(kutu(f'bicak{i}', (0.5, 0.07, 0.015), (math.cos(aci) * 0.2, -0.02 + math.sin(aci) * 0.2, 0.07), gri,
                          don=(0, 0, aci)))
    bagla(arm, 'bicak', bicak, 'p_bicak')
    a = []
    a.append(klip(arm, 'Idle', {
        'bicak': [(1, (0, 0, 0), None), (24, (0, 360, 0), None)],
        'govde': [(1, (0, 0, 0), (0, 0, 0)), (3, (1.5, 0, 1), (0, 0, 0.008)), (5, (0, 0, 0), (0, 0, 0)), (7, (-1, 0, -1), (0, 0, 0.006)),
                  (9, (0, 0, 0), (0, 0, 0)), (24, (0, 0, 0), (0, 0, 0))],
    }))
    a.append(klip(arm, 'Run', {
        'tekerlek_on': [(1, (0, 0, 0), None), (12, (-360, 0, 0), None)],
        'tekerlek_arka': [(1, (0, 0, 0), None), (12, (-300, 0, 0), None)],
        'bicak': [(1, (0, 0, 0), None), (6, (0, 360, 0), None), (12, (0, 720, 0), None)],
        'govde': [(1, (-4, 0, 0), (0, 0, 0)), (4, (-2, 0, 2), (0, 0, 0.02)), (7, (-4, 0, 0), (0, 0, 0)), (10, (-2, 0, -2), (0, 0, 0.02)), (12, (-4, 0, 0), (0, 0, 0))],
        'sap': [(1, (0, 0, 0), None), (6, (6, 0, 0), None), (12, (0, 0, 0), None)],
    }))
    # saldırı: arka tekerlekler üstünde şahlanır, öne çarpar (vuruş ~0,41 sn = 10. kare)
    a.append(klip(arm, 'Attack', {
        'kok': [(1, (0, 0, 0), (0, 0, 0)), (6, (18, 0, 0), (0, 0.1, 0.05)), (10, (-6, 0, 0), (0, -0.45, 0)), (16, (0, 0, 0), (0, -0.2, 0)), (22, (0, 0, 0), (0, 0, 0))],
        'bicak': [(1, (0, 0, 0), None), (22, (0, 1440, 0), None)],
        'tekerlek_on': [(1, (0, 0, 0), None), (22, (-540, 0, 0), None)],
    }, dongu=False))
    bitir(arm, a)
    disari('public/catisma/modeller/cim-bicme.glb', animasyon=True)
    onizle('cim-bicme.png', (0, 0, 0.35), 2.8, (-35, 22))
    kaydet('cim-bicme.blend')


# ---------------------------------------------------------------- Yürüyen Otomat
def otomat():
    basla()
    bordo, koyu, gri, acik = mat('bordo'), mat('koyu'), mat('gri'), mat('acik')
    goz = mat('ekran', (1.0, 0.85, 0.25), parlama=2.0)
    kizgin = mat('goz', (1.0, 0.15, 0.1), parlama=2.0)
    cam = mat('cam')
    arm = iskelet('iskelet', [
        ('kok', (0, 0, 0.55), 0.1, None),
        ('govde', (0, 0, 0.6), 0.3, 'kok'),
        ('kapak', (0, -0.36, 0.72), 0.05, 'govde'),
        ('bacak_sag', (-0.22, 0, 0.58), 0.05, 'kok'),
        ('bacak_sol', (0.22, 0, 0.58), 0.05, 'kok'),
    ])
    govde = [
        # kasa önü açık bir kutu: camın arkasındaki teneke rafları görünsün
        kutu('kasa_arka', (0.82, 0.44, 1.4), (0, 0.12, 1.3), bordo, pah=0.04),
        kutu('sol_duvar', (0.1, 0.26, 1.4), (-0.36, -0.22, 1.3), bordo),
        kutu('sag_blok', (0.2, 0.26, 1.4), (0.31, -0.22, 1.3), bordo),
        kutu('ust_blok', (0.82, 0.26, 0.03), (0, -0.22, 1.908), bordo),
        kutu('alt_blok', (0.82, 0.26, 0.35), (0, -0.22, 0.77), bordo),
        kutu('ic', (0.52, 0.02, 0.95), (-0.08, -0.1, 1.42), mat('ic', (0.12, 0.13, 0.16))),
        kutu('cerceve_ust', (0.56, 0.04, 0.03), (-0.08, -0.345, 1.9), koyu),
        kutu('cerceve_alt', (0.56, 0.04, 0.03), (-0.08, -0.345, 0.94), koyu),
        kutu('parilti1', (0.03, 0.01, 0.5), (-0.25, -0.34, 1.55), cam, don=(0, 0.5, 0)),
        kutu('parilti2', (0.015, 0.01, 0.35), (-0.18, -0.34, 1.5), cam, don=(0, 0.5, 0)),
        kutu('panel', (0.18, 0.03, 0.95), (0.3, -0.345, 1.42), koyu),
        kutu('ekran', (0.12, 0.01, 0.07), (0.3, -0.362, 1.72), goz),
        kutu('tuslar', (0.1, 0.01, 0.18), (0.3, -0.362, 1.5), gri),
        kutu('para', (0.04, 0.01, 0.08), (0.3, -0.362, 1.3), mat('kaucuk')),
        kutu('alt_bant', (0.84, 0.7, 0.12), (0, 0, 0.66), koyu),
        kutu('ust_tabela', (0.84, 0.7, 0.16), (0, 0, 2.0), mat('sari')),
        kutu('goz_sag', (0.16, 0.02, 0.06), (-0.2, -0.36, 2.0), kizgin, don=(0, -0.2, 0)),
        kutu('goz_sol', (0.16, 0.02, 0.06), (0.2, -0.36, 2.0), kizgin, don=(0, 0.2, 0)),
    ]
    # camın arkasında sıra sıra renkli kutular
    renkler = [mat('kutu1', (0.9, 0.2, 0.15)), mat('kutu2', (0.2, 0.55, 0.9)), mat('kutu3', (0.95, 0.75, 0.2)), mat('kutu4', (0.3, 0.75, 0.35))]
    for sira in range(4):
        z = 1.1 + sira * 0.21
        kutu_raf = kutu(f'raf{sira}', (0.5, 0.25, 0.015), (-0.08, -0.18, z - 0.085), gri)
        govde.append(kutu_raf)
        for i in range(4):
            govde.append(silindir(f'teneke{sira}_{i}', 0.04, 0.14, (-0.27 + i * 0.125, -0.25, z), 'Z', renkler[(sira + i) % 4], 7))
    bagla(arm, 'govde', govde, 'p_govde')
    bagla(arm, 'kapak', [kutu('haznekapak', (0.5, 0.04, 0.14), (-0.08, -0.36, 0.8), koyu, pah=0.01)], 'p_kapak')
    for yan, ad in ((-1, 'sag'), (1, 'sol')):
        x = 0.22 * yan
        bagla(arm, f'bacak_{ad}', [
            cubuk(f'uyluk_{ad}', (x, 0, 0.6), (x, 0.06, 0.3), 0.06, gri, 7),
            kure(f'diz_{ad}', 0.075, (x, 0.06, 0.3), koyu),
            cubuk(f'baldir_{ad}', (x, 0.06, 0.3), (x, 0, 0.08), 0.055, acik, 7),
            kutu(f'ayak_{ad}', (0.2, 0.32, 0.08), (x, -0.05, 0.04), koyu, pah=0.025),
        ], f'p_bacak_{ad}')
    a = []
    a.append(klip(arm, 'Idle', {
        'govde': [(1, (0, 0, 0), (0, 0, 0)), (12, (0, 0, 2), (0, 0, 0.02)), (24, (0, 0, 0), (0, 0, 0)), (36, (0, 0, -2), (0, 0, 0.02)), (48, (0, 0, 0), (0, 0, 0))],
    }))
    # paytak yürüyüş (0,75 sn)
    a.append(klip(arm, 'Run', {
        'kok': [(1, (0, 0, 0), (0, 0, 0)), (5, (0, 0, 0), (0, 0, 0.07)), (10, (0, 0, 0), (0, 0, 0)), (14, (0, 0, 0), (0, 0, 0.07)), (19, (0, 0, 0), (0, 0, 0))],
        'govde': [(1, (-4, 8, 0), None), (10, (-4, -8, 0), None), (19, (-4, 8, 0), None)],
        'bacak_sag': [(1, (-30, 0, 0), None), (10, (30, 0, 0), None), (19, (-30, 0, 0), None)],
        'bacak_sol': [(1, (30, 0, 0), None), (10, (-30, 0, 0), None), (19, (30, 0, 0), None)],
    }))
    # saldırı: geriye yaslanır, öne eğilip hazneden kutu fırlatır (atış ~0,55 sn = 14. kare)
    a.append(klip(arm, 'Attack', {
        'govde': [(1, (0, 0, 0), None), (9, (10, 0, 0), None), (14, (-14, 0, 0), None), (24, (0, 0, 0), None)],
        'kapak': [(1, (0, 0, 0), None), (11, (0, 0, 0), None), (14, (-80, 0, 0), None), (20, (-80, 0, 0), None), (24, (0, 0, 0), None)],
    }, dongu=False))
    bitir(arm, a)
    disari('public/catisma/modeller/otomat.glb', animasyon=True)
    onizle('otomat.png', (0, 0, 1.1), 4.4, (-30, 12))
    kaydet('otomat.blend')


HEPSI = {'guvenlik': guvenlik, 'cim': cim, 'otomat': otomat}
if __name__ == '__main__':  # komutan.py yalnızca yardımcıları içe aktarır
    istek = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(HEPSI)
    for ad in istek:
        HEPSI[ad]()
