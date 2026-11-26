"""Make the spoken-name clips for every animal.

Each clip is just the animal's name (no animal sound: those are planned for later) in the Kokoro voice af_bella (Apache 2.0
weights), trimmed, scaled to a calm even peak, and saved as a small mono MP3
at public/audio/<id>.mp3. The names are read from src/domain/friends.ts so
the list lives in one place. The app never loads the model.

Run with the project-local Kokoro environment (see generate-voice-kokoro.py):

    artifacts/tooling/kokoro/venv/Scripts/python scripts/build-friend-names.py

Requires ffmpeg on PATH. Listen to the results before release.
"""
import pathlib
import re
import subprocess
import sys

import numpy as np
import soundfile
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODELS = ROOT / 'artifacts' / 'tooling' / 'kokoro' / 'models'
SCRATCH = ROOT / 'artifacts' / 'friend-names'
OUTPUT = ROOT / 'public' / 'audio'
VOICE = 'af_bella'
SPEED = 0.9
PEAK = 0.5
TAIL_SECONDS = 0.08
BUDGET_SECONDS = 3.0


# The first six animals (src/domain/rules.ts); the rest are listed in friends.ts.
FIRST_SIX = [('cow', 'Cow'), ('sheep', 'Sheep'), ('pig', 'Pig'), ('horse', 'Horse'), ('duck', 'Duck'), ('dog', 'Dog')]


def read_names() -> list[tuple[str, str]]:
    text = (ROOT / 'src' / 'domain' / 'friends.ts').read_text(encoding='utf-8')
    return FIRST_SIX + re.findall(r"\{ id: '([a-z-]+)', name: '([^']+)' \}", text)


def trim(samples: np.ndarray, rate: int) -> np.ndarray:
    loud = np.flatnonzero(np.abs(samples) > 0.01)
    if loud.size == 0:
        return samples
    start = max(0, loud[0] - int(rate * 0.02))
    end = min(len(samples), loud[-1] + int(rate * 0.05))
    return samples[start:end]


def main() -> None:
    names = read_names()
    if not names:
        sys.exit('No names found in src/domain/friends.ts')
    model = MODELS / 'kokoro-v1.0.onnx'
    voices = MODELS / 'voices-v1.0.bin'
    for path in (model, voices):
        if not path.is_file():
            sys.exit(f'Missing {path}. See generate-voice-kokoro.py for setup.')
    kokoro = Kokoro(str(model), str(voices))
    SCRATCH.mkdir(parents=True, exist_ok=True)
    for animal_id, name in names:
        # A full stop gives the single word a natural, finished fall.
        samples, rate = kokoro.create(f'{name}.', voice=VOICE, speed=SPEED, lang='en-us')
        samples = trim(samples, rate)
        peak = float(np.max(np.abs(samples)))
        if peak:
            samples = samples * (PEAK / peak)
        samples = np.concatenate([samples, np.zeros(int(rate * TAIL_SECONDS), dtype=samples.dtype)])
        if len(samples) / rate > BUDGET_SECONDS:
            sys.exit(f'{animal_id}: longer than {BUDGET_SECONDS} seconds')
        wav = SCRATCH / f'{animal_id}.wav'
        soundfile.write(wav, samples, rate)
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-ac', '1',
             '-codec:a', 'libmp3lame', '-b:a', '64k', str(OUTPUT / f'{animal_id}.mp3')],
            check=True,
        )
        print(f'{animal_id}: {len(samples) / rate:.2f}s')


if __name__ == '__main__':
    main()
