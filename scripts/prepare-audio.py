"""Combine spoken animal names with original, gentle synthesized animal imitations.

Usage: python scripts/prepare-audio.py <folder with cow.wav ... dog.wav> <output folder>

The names are any speech WAVs, one per animal. The current ones come from the
open Kokoro model, voice af_bella (see scripts/generate-voice-kokoro.py). The
imitations are generated here from simple tones: they are placeholders until
real animal recordings are built with scripts/build-animal-audio.py.

Writes <animal>.mp3 (name, short pause, call) and <animal>-call.mp3 (the call
alone, for Find the animal), plus the garden and shape effects. Human listening
review is still required. Uses the Python standard library and ffmpeg; no cloud
or runtime speech dependency.
"""
import array
import math
import pathlib
import random
import subprocess
import sys
import wave

scratch, output = map(pathlib.Path, sys.argv[1:])
rate = 24000
# Leading and trailing silence is trimmed from each name, and the name is scaled to a
# calm, even peak so every voice sits comfortably above the quieter call.
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse'
NAME_PEAK = 0.5
random.seed(7)

def tone(kind, length):
    samples = []
    phase = 0.0
    for n in range(int(rate * length)):
        t = n / rate
        envelope = min(1.0, t / .045, (length - t) / .09)
        if kind == 'cow':
            frequency = 130 + 28 * math.sin(t * math.pi / length)
            signal = .65 * math.sin(phase) + .23 * math.sin(phase * 2) + .12 * math.sin(phase * 3)
        elif kind == 'sheep':
            frequency = 210 + 27 * math.sin(t * 44)
            signal = (math.sin(phase) + .25 * math.sin(phase * 3)) * (.8 + .2 * math.sin(t * 30))
        elif kind == 'pig':
            frequency = 100 + 22 * math.sin(t * 24)
            signal = (math.sin(phase) + .4 * math.sin(phase * 4)) * (.55 + .45 * math.sin(t * 25) ** 2)
        elif kind == 'horse':
            frequency = 490 - 190 * t / length + 45 * math.sin(t * 36)
            signal = math.sin(phase) + .2 * math.sin(phase * 2)
        elif kind == 'duck':
            frequency = 255 - 60 * (t % .3) / .3
            signal = (math.sin(phase) + .45 * math.sin(phase * 3)) * max(0, math.sin(t * math.pi / .3))
        elif kind == 'dog':
            frequency = 195 - 65 * (t % .4) / .4
            signal = (math.sin(phase) + .4 * math.sin(phase * 2) + .1 * random.uniform(-1, 1)) * max(0, math.sin(t * math.pi / .4)) ** 2
        else:
            frequency = 520 if kind == 'garden' else 390
            signal = (math.sin(phase) + .35 * math.sin(phase * 1.5)) * math.exp(-t * 7)
        phase += 2 * math.pi * frequency / rate
        samples.append(int(max(-1, min(1, signal * envelope * .3)) * 32767))
    return samples

for kind in ['cow','sheep','pig','horse','duck','dog','garden','shape']:
    samples = []
    if kind not in ['garden','shape']:
        converted = scratch / f'{kind}-name.wav'
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(scratch / f'{kind}.wav'),'-af',TRIM,'-ar',str(rate),'-ac','1',str(converted)], check=True)
        with wave.open(str(converted), 'rb') as clip:
            samples = list(array.array('h', clip.readframes(clip.getnframes())))
        peak = max((abs(sample) for sample in samples), default=0)
        if peak:
            samples = [int(sample * NAME_PEAK * 32767 / peak) for sample in samples]
        samples += [0] * int(rate * .08)
    call = tone(kind, .88 if kind not in ['garden','shape'] else .3)
    samples += call
    path = scratch / f'{kind}-composite.wav'
    with wave.open(str(path),'wb') as clip:
        clip.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        clip.writeframes(array.array('h', samples).tobytes())
    if len(samples) / rate > 3:
        raise ValueError(f'{kind}: longer than the 3-second budget')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(path),'-codec:a','libmp3lame','-b:a','64k',str(output / f'{kind}.mp3')], check=True)
    if kind not in ['garden','shape']:
        call_path = scratch / f'{kind}-call.wav'
        with wave.open(str(call_path),'wb') as clip:
            clip.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
            clip.writeframes(array.array('h', call).tobytes())
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(call_path),'-codec:a','libmp3lame','-b:a','64k',str(output / f'{kind}-call.mp3')], check=True)
