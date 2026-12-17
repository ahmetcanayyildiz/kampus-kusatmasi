# Silah + tutan el modelleri → public/catisma/silahlar/*.glb
# Çalıştır: "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P modelleme/silahlar.py [-- kilic blaster ...]
#
# Ölçü metre (oyunda tutucu ölçeği 1). Blender'da -Y ileri (oyunda +Z, namlu yönü), Z yukarı.
# Kod için adlandırılmış parçalar:
#   namlu (boş)             menzilli silahın mermi çıkış noktası
#   bicak (nesne)           kılıcın bıçağı: kod parlak malzemeyle boyar ve açılırken boyuna büyütür
#   bicak_taban, bicak_uc   kılıç izinin iki ucu
#   isik_* malzemeler       oyunda ışıktan etkilenmeyen parlak renk (MeshBasicMaterial)
#   isik_bobin malzemesi    plazmanın ısındıkça renk değiştiren halkaları
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib

import ortak

importlib.reload(ortak)
from ortak import (bos, birlestir, cubuk, disari, el_kol, gorus_onizle, halka, kaydet, kutu, mat, onizle,
                   silindir, temizle)

# Tabanca kabzası 0,25 rad geriye yatık: kabzanın ekseni ve parmakların sardığı ön yüzü
KAVRA = (0, 0.247, 0.969)
ON = (0, -0.969, 0.247)
SAG_KOL = (-0.55, 0.45, -0.7)   # sağ kol ekranın sağ altına iner
SOL_KOL = (0.55, 0.4, -0.72)    # destek eli sol alta

# Oyundaki kameranın, menzilli silah tutucusuna göre yeri (yonetici.ts: EL = {x .2, y -.2, z -.34}, y ekseninde 180°)
GORUS = (0.2, 0.34, 0.2)
NAMLU_ISIK = (1.0, 0.6, 0.25)


def basla():
    temizle()
    ortak._mats.clear()


def blaster():
    basla()
    koyu, gri, vurgu = mat('koyu'), mat('gri'), mat('mercan')
    p = [
        kutu('kabza', (0.032, 0.042, 0.1), (0, 0.006, -0.052), mat('kaucuk'), pah=0.006, don=(-0.25, 0, 0)),
        kutu('govde', (0.046, 0.21, 0.058), (0, -0.075, 0), koyu, pah=0.008),
        kutu('ust', (0.048, 0.12, 0.014), (0, -0.07, 0.03), vurgu, pah=0.003),
        kutu('nisangah', (0.012, 0.03, 0.016), (0, -0.015, 0.04), koyu),
        kutu('nisangah_on', (0.008, 0.012, 0.014), (0, -0.165, 0.035), koyu),
        kutu('kilif', (0.04, 0.05, 0.046), (0, -0.195, 0.0), gri, pah=0.006),
        silindir('namlu_boru', 0.013, 0.08, (0, -0.25, 0.004), 'Y', gri, 8),
        silindir('namlu_agiz', 0.011, 0.012, (0, -0.292, 0.004), 'Y', mat('agiz', NAMLU_ISIK, isik=True), 8),
        silindir('hucre', 0.012, 0.07, (0.026, -0.07, -0.006), 'Y', mat('hucre', (1.0, 0.7, 0.3), isik=True), 6),
        kutu('tetik_koruma', (0.01, 0.05, 0.008), (0, -0.035, -0.045), koyu),
        kutu('tetik', (0.006, 0.008, 0.02), (0, -0.03, -0.035), gri),
    ]
    p += el_kol('el', (0, 0.006, -0.052), KAVRA, ON, SAG_KOL, uzunluk=0.4)
    birlestir('blaster', p)
    bos('namlu', (0, -0.3, 0.004))
    disari('public/catisma/silahlar/blaster.glb')
    onizle('blaster.png', (0, -0.08, -0.02), 0.75, (-55, 20))
    gorus_onizle('blaster-gorus.png', GORUS)
    kaydet('blaster.blend')


def pompali():
    basla()
    koyu, ahsap, gri = mat('koyu'), mat('ahsap'), mat('gri')
    p = [
        kutu('kabza', (0.034, 0.045, 0.1), (0, 0.012, -0.055), ahsap, pah=0.007, don=(-0.3, 0, 0)),
        kutu('govde', (0.056, 0.22, 0.066), (0, -0.07, 0.0), koyu, pah=0.008),
        kutu('kapak', (0.058, 0.08, 0.02), (0, -0.04, 0.036), gri, pah=0.004),
        kutu('isik', (0.06, 0.07, 0.012), (0, -0.1, 0.03), mat('serit', (1.0, 0.65, 0.25), isik=True)),
        silindir('namlu_sol', 0.015, 0.25, (-0.015, -0.29, 0.014), 'Y', gri, 8),
        silindir('namlu_sag', 0.015, 0.25, (0.015, -0.29, 0.014), 'Y', gri, 8),
        kutu('kopru', (0.06, 0.02, 0.032), (0, -0.39, 0.014), koyu),
        kutu('onkundak', (0.052, 0.11, 0.038), (0, -0.25, -0.022), ahsap, pah=0.008),
        kutu('tetik_koruma', (0.01, 0.05, 0.008), (0, -0.03, -0.045), koyu),
        silindir('agiz_sol', 0.011, 0.006, (-0.015, -0.416, 0.014), 'Y', mat('agiz', (1.0, 0.65, 0.25), isik=True), 8),
        silindir('agiz_sag', 0.011, 0.006, (0.015, -0.416, 0.014), 'Y', mat('agiz', (1.0, 0.65, 0.25), isik=True), 8),
    ]
    p += el_kol('sag', (0, 0.012, -0.055), KAVRA, ON, SAG_KOL, uzunluk=0.4)
    p += el_kol('sol', (0, -0.25, -0.03), (0, 1, 0), (-1, 0, 0), SOL_KOL, uzunluk=0.3)
    birlestir('pompali', p)
    bos('namlu', (0, -0.42, 0.014))
    disari('public/catisma/silahlar/pompali.glb')
    onizle('pompali.png', (0, -0.15, -0.02), 1.0, (-55, 20))
    gorus_onizle('pompali-gorus.png', GORUS)
    kaydet('pompali.blend')


def plazma():
    basla()
    beyaz, koyu = mat('acik'), mat('koyu')
    bobin = mat('bobin', (0.5, 1.0, 1.0), isik=True)
    p = [
        kutu('kabza', (0.032, 0.044, 0.1), (0, 0.012, -0.055), koyu, pah=0.006, don=(-0.25, 0, 0)),
        kutu('govde', (0.054, 0.25, 0.07), (0, -0.09, 0.0), beyaz, pah=0.012),
        kutu('kanal', (0.056, 0.16, 0.016), (0, -0.08, 0.03), mat('cekirdek', (0.45, 0.95, 1.0), isik=True)),
        kutu('kulak_sol', (0.012, 0.08, 0.05), (-0.032, -0.12, -0.002), koyu, pah=0.004),
        kutu('kulak_sag', (0.012, 0.08, 0.05), (0.032, -0.12, -0.002), koyu, pah=0.004),
        silindir('namlu_boru', 0.016, 0.14, (0, -0.27, 0.0), 'Y', koyu, 8, r2=0.02),
        halka('bobin1', 0.03, 0.008, (0, -0.235, 0.0), 'Y', bobin),
        halka('bobin2', 0.03, 0.008, (0, -0.285, 0.0), 'Y', bobin),
        kutu('tetik_koruma', (0.01, 0.05, 0.008), (0, -0.03, -0.047), koyu),
        kutu('alt_tutamak', (0.03, 0.035, 0.05), (0, -0.175, -0.055), koyu, pah=0.006),
    ]
    p += el_kol('sag', (0, 0.012, -0.055), KAVRA, ON, SAG_KOL, uzunluk=0.4)
    p += el_kol('sol', (0, -0.175, -0.065), (0, 0, 1), (0, -1, 0), SOL_KOL, uzunluk=0.3, sag=False)
    birlestir('plazma', p)
    bos('namlu', (0, -0.345, 0.0))
    disari('public/catisma/silahlar/plazma.glb')
    onizle('plazma.png', (0, -0.12, -0.02), 0.9, (-55, 20))
    gorus_onizle('plazma-gorus.png', GORUS)
    kaydet('plazma.blend')


def kilic():
    basla()
    metal, koyu, kaucuk, vurgu = mat('acik'), mat('koyu'), mat('kaucuk'), mat('mercan')
    yayici_isik = mat('yayici', (0.75, 0.95, 1.0), isik=True)
    # enerji kılıcı kabzası: metal silindir, kauçuk kavrama halkaları, yayıcı ağzı, düğme; siper yok
    p = [
        silindir('kabza', 0.0165, 0.2, (0, 0, 0.0), 'Z', metal, 12),
        silindir('topuz', 0.019, 0.022, (0, 0, -0.105), 'Z', koyu, 12),
        silindir('topuz_ucu', 0.012, 0.01, (0, 0, -0.12), 'Z', metal, 12),
    ]
    for k in range(5):
        p.append(halka('kavrama%d' % k, 0.0172, 0.0032, (0, 0, -0.07 + k * 0.022), 'Z', kaucuk))
    p += [
        silindir('boyun', 0.0185, 0.018, (0, 0, 0.068), 'Z', koyu, 12),
        silindir('yayici_govde', 0.021, 0.045, (0, 0, 0.1), 'Z', metal, 12, r2=0.024),
        halka('yayici_agiz', 0.022, 0.004, (0, 0, 0.123), 'Z', koyu),
        silindir('yayici_ic', 0.012, 0.006, (0, 0, 0.122), 'Z', yayici_isik, 12),
        kutu('dugme', (0.008, 0.012, 0.016), (0, -0.018, 0.058), vurgu, pah=0.002),
        kutu('dugme_yuvasi', (0.012, 0.006, 0.03), (0, -0.0165, 0.058), koyu, pah=0.002),
    ]
    for k in range(3):
        p.append(kutu('kanat%d' % k, (0.004, 0.006, 0.03), (0.0225 * __import__('math').cos(k * 2.09 + 0.5), 0.0225 * __import__('math').sin(k * 2.09 + 0.5), 0.098), koyu))
    # kılıç tutucusu döndürülmez: oyuncuya doğru Blender -Y; kol oyuncuya ve aşağı uzanır
    # kol kılıçla dönmesin diye ayrı: 'onkol' kökü bilekte, oyun onu bilekten ekranın sağ altındaki dirseğe çevirir
    el, bilek_n = el_kol('el', (0, 0, -0.03), (0, 0, 1), (0.3, 1, 0), (0.25, -1, -0.55), kol=False)
    p += el
    birlestir('kilic', p)
    from ortak import on_kol
    on_kol('onkol', 0.4)
    bos('bilek', tuple(bilek_n))
    # bıçak çekirdeği: ince yuvarlak silindir, kökü yayıcıda (z .125); oyun beyaz çekirdek + renkli ışıma yapar
    # ve açılırken boyuna (Z) büyütür
    b = silindir('bicak', 0.0075, 0.56, (0, 0, 0.28), 'Z', mat('bicak', (0.9, 1.0, 1.0), isik=True), 10)
    b.data.transform(__import__('mathutils').Matrix.Translation((0, 0, 0.28)))
    b.location = (0, 0, 0.125)
    bos('bicak_taban', (0, 0, 0.15))
    bos('bicak_uc', (0, 0, 0.68))
    disari('public/catisma/silahlar/kilic.glb')
    onizle('kilic.png', (0, 0.1, 0.25), 1.4, (-60, 15))
    kaydet('kilic.blend')


HEPSI = {'blaster': blaster, 'pompali': pompali, 'plazma': plazma, 'kilic': kilic}
istek = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(HEPSI)
for ad in istek:
    HEPSI[ad]()
