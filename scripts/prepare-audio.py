"""Make the two small effect sounds, garden.mp3 and shape.mp3, from simple tones.

Usage: python scripts/prepare-audio.py <output folder, normally public/audio>

The spoken animal names are made by scripts/build-friend-names.py. There are no
animal sounds for now: they are planned for later, and when they arrive they will
be separate clips. Uses the Python standard library and ffmpeg; no network.
"""
import array
import math
import pathlib
import subprocess
import sys
import tempfile
import wave

output = pathlib.Path(sys.argv[1])
rate = 24000


def tone(kind, length):
    samples = []
    phase = 0.0
    frequency = 520 if kind == 'garden' else 390
    for n in range(int(rate * length)):
        t = n / rate
        envelope = min(1.0, t / .045, (length - t) / .09)
        signal = (math.sin(phase) + .35 * math.sin(phase * 1.5)) * math.exp(-t * 7)
        phase += 2 * math.pi * frequency / rate
        samples.append(int(max(-1, min(1, signal * envelope * .3)) * 32767))
    return samples


with tempfile.TemporaryDirectory() as scratch:
    for kind in ['garden', 'shape']:
        path = pathlib.Path(scratch) / f'{kind}.wav'
        with wave.open(str(path), 'wb') as clip:
            clip.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
            clip.writeframes(array.array('h', tone(kind, .3)).tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(path), '-codec:a', 'libmp3lame', '-b:a', '64k', str(output / f'{kind}.mp3')], check=True)
