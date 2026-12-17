# Komutan Zevrak: mekiğin içindeki son düşman → public/catisma/modeller/komutan.glb
# Çalıştır: "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P modelleme/komutan.py
#
# Dört bacaklı, tek kollu kılıç, tek kollu top: insana benzemeyen bir uzaylı (AGENTS.md kural 4). Yaklaşık 3,3 m boyunda.
# Oyunun aradığı düğümler: 'kalkan' (enerji kalkanı, kırılınca gizlenir), 'zirh_*' (ikinci aşamada gizlenir).
# Klipler: Idle, Run (döngü); Attack (kılıç), Fire (top), Dash (atılma), Slam (yer dalgası), Roar (aşama geçişi).
# Saldırı kliplerinde vuruş anı 12. karedir (0,5 sn): src/catisma/komutan.ts klibi uyarı süresine göre hızlandırır ya da yavaşlatır.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dusmanlar import basla, bagla, bitir, iskelet, klip
from ortak import cubuk, disari, halka, kaydet, kure, kutu, mat, onizle, silindir

basla()
deri, deri2 = mat('deri', (0.42, 0.28, 0.56)), mat('deri2', (0.29, 0.19, 0.42))
koyu, metal = mat('koyu', (0.2, 0.21, 0.28)), mat('metal', (0.5, 0.54, 0.62))
zirh, zirh2 = mat('zirh', (0.9, 0.62, 0.2)), mat('zirh2', (0.66, 0.2, 0.2))
goz = mat('goz', (1.0, 0.85, 0.2), parlama=2.2)
oz = mat('oz', (1.0, 0.3, 0.12), parlama=2.2)
bicak = mat('bicak', (1.0, 0.32, 0.2), parlama=2.4)

# bacak kökleri: ön sağ, ön sol, arka sağ, arka sol
BACAK = [('os', -1, -1), ('ol', 1, -1), ('as', -1, 1), ('al', 1, 1)]
arm = iskelet('iskelet', [
    ('kok', (0, 0, 1.05), 0.2, None),
    ('govde', (0, 0, 1.25), 0.4, 'kok'),
    ('bas', (0, -0.25, 2.35), 0.3, 'govde'),
    ('kol_sag', (-0.82, -0.05, 2.1), 0.2, 'govde'),
    ('kol_sol', (0.82, -0.05, 2.1), 0.2, 'govde'),
] + [(f'bacak_{a}', (0.42 * x, 0.34 * y, 1.1), 0.15, 'kok') for a, x, y in BACAK])

# karın: boğumlu, altında parlayan öz
bagla(arm, 'kok', [
    kure('karin', 0.62, (0, 0.12, 1.1), deri2, (1.0, 1.15, 0.68), 2),
    kure('kuyruk', 0.42, (0, 0.82, 1.18), deri, (0.85, 1.2, 0.7), 1),
    kure('kuyruk2', 0.26, (0, 1.3, 1.34), deri2, (0.8, 1.2, 0.75), 1),
    cubuk('igne', (0, 1.5, 1.42), (0, 1.95, 1.85), 0.1, goz, 5, r2=0.005),
    halka('kemer', 0.5, 0.07, (0, 0, 1.3), 'Z', metal, 12, 5),
], 'p_kok')
govde = [
    kure('gogus', 0.62, (0, -0.02, 1.85), deri, (1.12, 0.8, 1.0), 2),
    silindir('bel', 0.36, 0.4, (0, 0, 1.4), 'Z', deri2, 8, r2=0.5),
    kure('cekirdek', 0.2, (0, -0.48, 1.82), oz, (1, 0.6, 1.25), 1),
    halka('cekirdek_halka', 0.25, 0.05, (0, -0.47, 1.82), 'Y', metal, 8, 4),
    silindir('boyun', 0.24, 0.34, (0, -0.14, 2.35), 'Z', deri2, 7),
]
for i, x in enumerate((-1, 1)):  # sırttan çıkan dikenler
    for k in range(3):
        govde.append(cubuk(f'diken{i}{k}', (0.2 * x, 0.36, 1.6 + k * 0.28), (0.42 * x, 0.86 - k * 0.08, 1.9 + k * 0.36), 0.09, deri2, 5, r2=0.005))
bagla(arm, 'govde', govde, 'p_govde')
# zırh: göğüs levhası, omuzluklar, sırt pelerini
bagla(arm, 'govde', [
    kutu('gogus_levha_sag', (0.5, 0.14, 0.62), (-0.34, -0.5, 1.94), zirh, pah=0.05, don=(0.12, 0, -0.35)),
    kutu('gogus_levha_sol', (0.5, 0.14, 0.62), (0.34, -0.5, 1.94), zirh, pah=0.05, don=(0.12, 0, 0.35)),
    kutu('karinlik', (0.5, 0.12, 0.3), (0, -0.46, 1.46), zirh2, pah=0.04),
    kutu('pelerin', (1.05, 0.07, 1.25), (0, 0.56, 1.62), zirh2, pah=0.03, don=(0.22, 0, 0)),
    kutu('pelerin_kenar', (1.1, 0.1, 0.1), (0, 0.69, 1.03), zirh, don=(0.22, 0, 0)),
    halka('yaka', 0.42, 0.09, (0, -0.06, 2.3), 'Z', zirh, 10, 5),
], 'zirh_govde')
for ad, x in (('sag', -1), ('sol', 1)):
    bagla(arm, 'govde', [
        kure(f'omuzluk_{ad}', 0.4, (0.84 * x, -0.02, 2.2), zirh, (1.05, 1.0, 0.72), 1),
        cubuk(f'omuz_boynuz_{ad}', (0.95 * x, 0, 2.35), (1.35 * x, 0.05, 2.78), 0.12, zirh2, 5, r2=0.01),
    ], f'zirh_omuz_{ad}')

# baş: geniş kubbe, üç göz, dokunaç sakal, boynuz taç
bas = [
    kure('kafa', 0.4, (0, -0.32, 2.66), deri, (1.12, 1.05, 0.82), 2),
    kure('kafa_arka', 0.34, (0, 0.05, 2.82), deri2, (0.9, 1.35, 0.75), 1),
    kure('goz_orta', 0.12, (0, -0.71, 2.74), goz, (1.2, 0.5, 0.8), 1),
    kure('goz_sag', 0.095, (-0.24, -0.64, 2.66), goz, (1.2, 0.5, 0.65), 1),
    kure('goz_sol', 0.095, (0.24, -0.64, 2.66), goz, (1.2, 0.5, 0.65), 1),
    kutu('kas', (0.66, 0.16, 0.08), (0, -0.66, 2.87), deri2, pah=0.02, don=(0.3, 0, 0)),
]
for i in range(5):
    x = (i - 2) * 0.13
    z = 2.12 - 0.1 * (2 - abs(i - 2))
    bas.append(cubuk(f'sakal{i}', (x, -0.6, 2.5), (x * 1.25, -0.74, z + 0.16), 0.065, deri2, 5, r2=0.045))
    bas.append(cubuk(f'sakal_uc{i}', (x * 1.25, -0.74, z + 0.17), (x * 1.4, -0.66, z - 0.06), 0.045, deri, 5, r2=0.01))
bagla(arm, 'bas', bas, 'p_bas')
tac = [halka('tac', 0.35, 0.05, (0, -0.22, 2.93), 'Z', zirh, 10, 4)]
for i, a in enumerate((-60, -20, 20, 60)):
    r = math.radians(a)
    x, y = math.sin(r) * 0.36, -0.22 - math.cos(r) * 0.36
    tac.append(cubuk(f'tac_dis{i}', (x, y, 2.93), (x * 1.25, y * 1.06, 3.28), 0.07, zirh, 4, r2=0.005))
bagla(arm, 'bas', tac, 'zirh_tac')

# sağ kol: plazma topu (namlu ağzı: x -0,95, ileri 1,0, yukarı 1,75)
bagla(arm, 'kol_sag', [
    kure('omuz_sag', 0.24, (-0.82, -0.05, 2.1), deri2, bolum=1),
    cubuk('ust_sag', (-0.84, -0.05, 2.08), (-0.96, 0.02, 1.72), 0.17, deri, 7, r2=0.14),
    silindir('top', 0.22, 0.72, (-0.95, -0.38, 1.75), 'Y', koyu, 8),
    silindir('top_agiz', 0.27, 0.16, (-0.95, -0.82, 1.75), 'Y', metal, 8),
    silindir('top_isik', 0.18, 0.06, (-0.95, -0.9, 1.75), 'Y', oz, 8),
    halka('top_halka', 0.24, 0.04, (-0.95, -0.5, 1.75), 'Y', oz, 8, 4),
    halka('top_halka2', 0.24, 0.04, (-0.95, -0.3, 1.75), 'Y', oz, 8, 4),
    kutu('top_tank', (0.18, 0.4, 0.2), (-0.95, -0.2, 2.02), metal, pah=0.04),
], 'p_kol_sag')
# sol kol: enerji kılıcı
kol = [
    kure('omuz_sol', 0.24, (0.82, -0.05, 2.1), deri2, bolum=1),
    cubuk('ust_sol', (0.84, -0.05, 2.08), (1.02, 0.02, 1.7), 0.17, deri, 7, r2=0.13),
    cubuk('alt_sol', (1.02, 0.02, 1.7), (0.98, -0.48, 1.5), 0.14, deri2, 7, r2=0.12),
    kure('yumruk', 0.16, (0.98, -0.54, 1.48), deri, bolum=1),
    cubuk('kabza', (0.98, -0.5, 1.28), (0.98, -0.62, 1.74), 0.055, koyu, 6),
    kutu('siper', (0.34, 0.12, 0.09), (0.98, -0.64, 1.8), metal, pah=0.02, don=(0.25, 0, 0)),
    cubuk('bicak_govde', (0.98, -0.66, 1.84), (0.98, -1.08, 3.3), 0.1, bicak, 4, r2=0.02),
]
bagla(arm, 'kol_sol', kol, 'p_kol_sol')

for ad, x, y in BACAK:
    kx, ky = 0.42 * x, 0.34 * y
    dx, dy = 1.02 * x, 0.8 * y
    ux, uy = 1.22 * x, 1.12 * y
    bagla(arm, f'bacak_{ad}', [
        kure(f'kalca_{ad}', 0.2, (kx, ky, 1.1), deri2, bolum=1),
        cubuk(f'uyluk_{ad}', (kx, ky, 1.1), (dx, dy, 1.42), 0.15, deri, 6, r2=0.11),
        kure(f'diz_{ad}', 0.15, (dx, dy, 1.42), metal, bolum=1),
        cubuk(f'baldir_{ad}', (dx, dy, 1.42), (ux, uy, 0.12), 0.12, deri2, 6, r2=0.06),
        cubuk(f'tirnak_{ad}', (ux, uy, 0.22), (ux * 1.04, uy * 1.1, 0.0), 0.1, koyu, 5, r2=0.02),
        kutu(f'bacak_isik_{ad}', (0.05, 0.05, 0.34), ((dx + ux) / 2, (dy + uy) / 2 - 0.09, 0.85), oz),
    ], f'p_bacak_{ad}')

# enerji kalkanı: saydam kabuk
saydam = mat('enerji', (0.45, 1.0, 0.62), parlama=0.5)
bsdf = next(n for n in saydam.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Alpha'].default_value = 0.2
saydam.surface_render_method = 'BLENDED'
bagla(arm, 'kok', [kure('kalkan', 1.95, (0, 0, 1.7), saydam, (1, 1, 1.02), 2)])


def yuruyus(genlik, sure):
    """Çapraz bacaklar birlikte: (kare, açı) dizileri; adım atan bacak kalkar."""
    c = {}
    for ad, x, y in BACAK:
        f = 1 if x * y > 0 else -1
        c[f'bacak_{ad}'] = [(1, (genlik * f, 0, 0), None), (1 + sure // 4, (0, 10 * x * (f < 0), 0), None), (1 + sure // 2, (-genlik * f, 0, 0), None),
                            (1 + 3 * sure // 4, (0, 10 * x * (f > 0), 0), None), (1 + sure, (genlik * f, 0, 0), None)]
    return c


DUR = (0, 0, 0)
a = []
a.append(klip(arm, 'Idle', {
    'kok': [(1, DUR, (0, 0, 0)), (24, DUR, (0, -0.05, 0)), (48, DUR, (0, 0, 0))],
    'govde': [(1, DUR, None), (24, (4, 0, 0), None), (48, DUR, None)],
    'bas': [(1, (0, -12, 0), None), (24, (4, 12, 0), None), (48, (0, -12, 0), None)],
    'kol_sag': [(1, DUR, None), (24, (4, 0, 0), None), (48, DUR, None)],
    'kol_sol': [(1, DUR, None), (24, (-6, 0, 0), None), (48, DUR, None)],
}))
a.append(klip(arm, 'Run', {
    **yuruyus(24, 16),
    'kok': [(1, DUR, (0, 0, 0)), (5, DUR, (0, 0.08, 0)), (9, DUR, (0, 0, 0)), (13, DUR, (0, 0.08, 0)), (17, DUR, (0, 0, 0))],
    'govde': [(1, (-9, 4, 0), None), (9, (-9, -4, 0), None), (17, (-9, 4, 0), None)],
    'kol_sol': [(1, (8, 0, 0), None), (9, (-8, 0, 0), None), (17, (8, 0, 0), None)],
}))
# kılıç: geriye kurulur, yana savurur
a.append(klip(arm, 'Attack', {
    'govde': [(1, DUR, None), (8, (8, 42, 0), None), (10, (8, 46, 0), None), (13, (-16, -38, 0), None), (17, (-12, -44, 0), None), (26, DUR, None)],
    'kol_sol': [(1, DUR, None), (8, (55, 0, 35), None), (10, (60, 0, 40), None), (13, (-70, 0, -10), None), (17, (-60, 0, -25), None), (26, DUR, None)],
    'bas': [(1, DUR, None), (9, (0, -30, 0), None), (14, (0, 24, 0), None), (26, DUR, None)],
    'bacak_ol': [(1, DUR, None), (8, (18, 0, 0), None), (13, (-18, 0, 0), None), (26, DUR, None)],
}, dongu=False))
# top: nişan alır, geri teper
a.append(klip(arm, 'Fire', {
    'govde': [(1, DUR, None), (6, (3, 10, 0), None), (11, (3, 10, 0), None), (14, (12, 18, 0), None), (24, DUR, None)],
    'kol_sag': [(1, DUR, None), (6, (-6, 0, 0), None), (11, (-6, 0, 0), None), (13, (16, 0, 0), None), (24, DUR, None)],
    'bas': [(1, DUR, None), (6, (-4, -8, 0), None), (24, DUR, None)],
}, dongu=False))
# atılma: çömelir, öne fırlar
a.append(klip(arm, 'Dash', {
    'kok': [(1, DUR, (0, 0, 0)), (9, (8, 0, 0), (0, -0.28, 0)), (11, (8, 0, 0), (0, -0.3, 0)), (13, (-16, 0, 0), (0, -0.05, 0)), (22, (-14, 0, 0), (0, -0.05, 0)), (32, DUR, (0, 0, 0))],
    'kol_sol': [(1, DUR, None), (10, (40, 0, 20), None), (13, (-85, 0, 0), None), (22, (-85, 0, 0), None), (32, DUR, None)],
    'bacak_os': [(1, DUR, None), (10, (14, 0, 0), None), (14, (34, 0, 0), None), (22, (30, 0, 0), None), (32, DUR, None)],
    'bacak_ol': [(1, DUR, None), (10, (14, 0, 0), None), (14, (34, 0, 0), None), (22, (30, 0, 0), None), (32, DUR, None)],
}, dongu=False))
# yer dalgası: ön bacaklarla şahlanır, yere çakılır
a.append(klip(arm, 'Slam', {
    'kok': [(1, DUR, (0, 0, 0)), (8, (26, 0, 0), (0, 0.35, 0)), (10, (28, 0, 0), (0, 0.4, 0)), (12, (-10, 0, 0), (0, -0.25, 0)), (16, (-8, 0, 0), (0, -0.25, 0)), (28, DUR, (0, 0, 0))],
    'kol_sol': [(1, DUR, None), (9, (110, 0, 0), None), (12, (-45, 0, 0), None), (17, (-45, 0, 0), None), (28, DUR, None)],
    'bacak_os': [(1, DUR, None), (9, (-45, 0, 0), None), (12, (6, 0, 0), None), (28, DUR, None)],
    'bacak_ol': [(1, DUR, None), (9, (-45, 0, 0), None), (12, (6, 0, 0), None), (28, DUR, None)],
}, dongu=False))
# aşama geçişi: kollar açılır, başını kaldırıp kükrer
a.append(klip(arm, 'Roar', {
    'kok': [(1, DUR, (0, 0, 0)), (8, (-8, 0, 0), (0, -0.3, 0)), (14, (10, 0, 0), (0, 0.15, 0)), (38, (10, 0, 0), (0, 0.15, 0)), (48, DUR, (0, 0, 0))],
    'bas': [(1, DUR, None), (8, (-25, 0, 0), None), (14, (32, 0, 0), None)] + [(16 + k * 2, (30 + 4 * (k % 2), 7 * (-1) ** k, 0), None) for k in range(11)] + [(48, DUR, None)],
    'kol_sag': [(1, DUR, None), (14, (10, 0, 45), None), (38, (10, 0, 45), None), (48, DUR, None)],
    'kol_sol': [(1, DUR, None), (14, (10, 0, -45), None), (38, (10, 0, -45), None), (48, DUR, None)],
}, dongu=False))
bitir(arm, a)
disari('public/catisma/modeller/komutan.glb', animasyon=True)
onizle('komutan.png', (0, 0, 1.6), 9.0, (-28, 10))
import bpy
bpy.data.objects['kalkan'].hide_render = True
onizle('komutan-on.png', (0, 0, 1.6), 8.0, (-20, 8))
for o in bpy.data.objects:
    if o.name.startswith('zirh'):
        o.hide_render = True
for ad, kare in (('Attack', 10), ('Attack', 13), ('Slam', 10), ('Run', 5)):
    arm.animation_data.action = bpy.data.actions[ad]
    bpy.context.scene.frame_set(kare)
    onizle(f'komutan-{ad}{kare}.png', (0, 0, 1.6), 8.5, (-30, 10))
for o in bpy.data.objects:
    o.hide_render = False
bitir(arm, a)
kaydet('komutan.blend')
