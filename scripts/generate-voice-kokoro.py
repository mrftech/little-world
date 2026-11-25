"""Generate the spoken animal names with the open Kokoro voice model.

Kokoro (hexgrad/Kokoro-82M, Apache 2.0 weights) runs offline on an ordinary
CPU. This script only makes the audio; the app never loads the model. It
writes one WAV per animal name for each voice, plus an audition file per voice
with the names and a few game phrases, so a voice can be chosen by ear.

One-time setup, kept inside the project so nothing is installed globally:

    py -3.12 -m venv artifacts/tooling/kokoro/venv
    artifacts/tooling/kokoro/venv/Scripts/python -m pip install kokoro-onnx soundfile

and put kokoro-v1.0.onnx and voices-v1.0.bin (kokoro-onnx model-files-v1.0
release) in artifacts/tooling/kokoro/models. artifacts/ is not committed.

Usage (from the repository root):

    artifacts/tooling/kokoro/venv/Scripts/python scripts/generate-voice-kokoro.py \
        --voices am_michael,af_heart --speed 0.9 --out artifacts/voice-candidates

The finished clips are mixed with the animal calls by build-animal-audio.py.
"""
import argparse
import pathlib
import sys

import numpy as np
import soundfile
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODELS = ROOT / 'artifacts' / 'tooling' / 'kokoro' / 'models'
ANIMALS = ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog']
PHRASES = ['Who says this?', 'Found it!', 'Great listening!', 'That was all six!']
GAP_SECONDS = 0.7


def speak(kokoro: Kokoro, text: str, voice: str, speed: float):
    samples, rate = kokoro.create(text, voice=voice, speed=speed, lang='en-us')
    return samples, rate


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--voices', default='am_michael', help='comma-separated Kokoro voice names')
    parser.add_argument('--speed', type=float, default=0.9, help='1.0 is normal; lower is slower')
    parser.add_argument('--out', default=str(ROOT / 'artifacts' / 'voice-candidates'))
    args = parser.parse_args()

    model = MODELS / 'kokoro-v1.0.onnx'
    voices_file = MODELS / 'voices-v1.0.bin'
    for path in (model, voices_file):
        if not path.is_file():
            sys.exit(f'Missing {path}. See the setup notes at the top of this script.')
    kokoro = Kokoro(str(model), str(voices_file))
    known = set(kokoro.get_voices())
    out = pathlib.Path(args.out)

    for voice in [name.strip() for name in args.voices.split(',') if name.strip()]:
        if voice not in known:
            print(f'{voice}: not a Kokoro voice, skipped')
            continue
        folder = out / voice
        folder.mkdir(parents=True, exist_ok=True)
        audition = []
        rate = 24000
        for animal in ANIMALS:
            # A full stop gives the single word a natural, finished fall.
            samples, rate = speak(kokoro, f'{animal.capitalize()}.', voice, args.speed)
            soundfile.write(folder / f'{animal}.wav', samples, rate)
            audition += [samples, np.zeros(int(rate * GAP_SECONDS), dtype=samples.dtype)]
        for phrase in PHRASES:
            samples, rate = speak(kokoro, phrase, voice, args.speed)
            audition += [samples, np.zeros(int(rate * GAP_SECONDS), dtype=samples.dtype)]
        soundfile.write(out / f'{voice}-audition.wav', np.concatenate(audition), rate)
        print(f'{voice}: wrote {len(ANIMALS)} names and an audition file to {folder}')


if __name__ == '__main__':
    main()
