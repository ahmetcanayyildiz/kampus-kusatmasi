# WAV → public/ses/<aynı ad>.mp3 (parçaları src/oyun/muzikUret.ts üretir: inis, hikaye, savas, komutan, zafer)
# Çalıştır: "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P modelleme/muzik.py -- inis-muzigi.wav
import os
import sys

import aud

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kaynak = sys.argv[sys.argv.index('--') + 1]
hedef = os.path.join(KOK, 'public', 'ses', os.path.splitext(os.path.basename(kaynak))[0] + '.mp3')
os.makedirs(os.path.dirname(hedef), exist_ok=True)
aud.Sound(kaynak).write(hedef, 44100, aud.CHANNELS_STEREO, aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, 160000)
print('YAZILDI', hedef, os.path.getsize(hedef), 'bayt')
