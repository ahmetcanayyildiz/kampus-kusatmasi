# Nizamiyede gösterilen telefon + tutan sağ el → public/varliklar/telefon/telefon.glb
# Çalıştır: "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P modelleme/telefon.py
#
# Ölçü metre. Ekran oyuncuya bakar (Blender -Y, oyunda +Z). Ekranın görüntüsünü oyun çizer:
#   ekran (boş)   ekranın ortası; src/oyun/TelefonEli.tsx buraya 0,070 × 0,152 m'lik dokulu bir yüzey koyar
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import birlestir, bos, cubuk, disari, kutu, mat, onizle, silindir, temizle

temizle()
koyu, kaucuk, gri, ten, ten_koyu = mat('koyu'), mat('kaucuk'), mat('gri'), mat('ten'), mat('ten_koyu')
p = [
    kutu('govde', (0.079, 0.0095, 0.163), (0, 0, 0), koyu, pah=0.003),
    kutu('cerceve', (0.075, 0.002, 0.158), (0, -0.0046, 0), kaucuk),
    kutu('kilif', (0.082, 0.006, 0.166), (0, 0.0035, 0), mat('mercan'), pah=0.0025),
    kutu('kamera', (0.03, 0.004, 0.034), (0.02, 0.0075, 0.058), koyu, pah=0.0015),
    silindir('mercek1', 0.006, 0.003, (0.014, 0.0105, 0.065), 'Y', gri, 10),
    silindir('mercek2', 0.006, 0.003, (0.026, 0.0105, 0.052), 'Y', gri, 10),
    kutu('tus', (0.003, 0.004, 0.02), (0.0415, 0, 0.03), gri),
    # avuç telefonun arkasında, başparmak sağ kenardan öne, dört parmak sol kenarı kavrar
    kutu('avuc', (0.07, 0.03, 0.088), (0.013, 0.024, -0.05), ten, pah=0.011),
    cubuk('basparmak_kok', (0.047, 0.02, -0.078), (0.0505, 0.002, -0.032), 0.0125, ten, 8, r2=0.011),
    cubuk('basparmak', (0.0505, 0.002, -0.034), (0.034, -0.0145, 0.006), 0.011, ten, 8, r2=0.0085),
]
for i, z in enumerate((-0.012, -0.033, -0.054, -0.074)):
    m = ten_koyu if i % 2 else ten
    p.append(kutu(f'parmak{i}', (0.036, 0.018, 0.0195), (-0.032, 0.017, z), m, pah=0.006))
    p.append(kutu(f'uc{i}', (0.014, 0.026, 0.0185), (-0.0455, 0.0015, z), m, pah=0.005))
B, D = (0.02, 0.022, -0.085), (0.34, -0.32, -0.88)
n = lambda t: tuple(b + d * t for b, d in zip(B, D))
p += [
    cubuk('bilek', n(-0.02), n(0.06), 0.031, ten, 8),
    cubuk('manset', n(0.05), n(0.09), 0.044, mat('mercan'), 8),
    cubuk('kol', n(0.085), n(0.45), 0.048, mat('lacivert'), 8, r2=0.062),
]
birlestir('telefon', p)
bos('ekran', (0, -0.0059, 0))
disari('public/varliklar/telefon/telefon.glb')
onizle('telefon.png', (0.02, 0, -0.06), 0.75, (-18, 12))
