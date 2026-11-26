"""NOT IN USE. Animal sounds were removed from the app and are planned for later.

This was the pipeline for real recordings. It writes <animal>.mp3 as name plus call, and would
overwrite the name-only clips from scripts/build-friend-names.py, so it must be adapted before
it is used again.

Build public/audio/<animal>.mp3 from openly licensed recordings.

Each clip is a voice saying the animal's name (from Kokoro, see
generate-voice-kokoro.py), a short pause, then a real recording of the animal,
trimmed to the app's three-second budget.

Usage: python scripts/build-animal-audio.py <folder-with-downloaded-sources>

Sources and licences are listed in scripts/animal-audio-sources.json. Authors
and file pages are read from Wikimedia Commons by the caregiver credits; this
script only needs the audio files, named as on Commons (spaces or underscores).
Requires ffmpeg and ffprobe on PATH. Listen to every result before release.
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCES = json.loads((ROOT / 'scripts' / 'animal-audio-sources.json').read_text(encoding='utf-8'))
OUTPUT = ROOT / 'public' / 'audio'
BUDGET = 3.0  # seconds; enforced by the browser tests
GAP = 0.22
RATE = 32000
# Trim leading/trailing room tone, then bring every source to the same loudness.
CLEAN = (
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,'
    'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,'
    'loudnorm=I=-19:TP=-2:LRA=11'
)


def find(folder: pathlib.Path, name: str) -> pathlib.Path:
    for candidate in (name, name.replace(' ', '_')):
        path = folder / candidate
        if path.is_file():
            return path
    plain = name.replace(' ', '_').replace(',', '').replace('(', '').replace(')', '')
    path = folder / plain
    if path.is_file():
        return path
    raise FileNotFoundError(f'Missing source recording: {name}')


def duration(path: pathlib.Path) -> float:
    result = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(result.stdout.strip())


def clean(source: pathlib.Path, target: pathlib.Path) -> None:
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(source), '-af', CLEAN,
         '-ar', str(RATE), '-ac', '1', str(target)],
        check=True,
    )


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    folder = pathlib.Path(sys.argv[1])
    scratch = folder / '.build'
    scratch.mkdir(exist_ok=True)
    for animal, voice_name in SOURCES['voice']['files'].items():
        voice = scratch / f'{animal}-voice.wav'
        call = scratch / f'{animal}-call.wav'
        clean(find(folder, voice_name), voice)
        clean(find(folder, SOURCES['calls'][animal]['file']), call)
        room = BUDGET - duration(voice) - GAP - 0.05
        if room < 0.6:
            raise ValueError(f'{animal}: the spoken name leaves too little time for the call')
        keep = min(room, duration(call))
        fade = min(0.25, keep / 3)
        mix = (
            f'[1:a]atrim=0:{keep:.3f},afade=t=out:st={keep - fade:.3f}:d={fade:.3f}[call];'
            f'[0:a]apad=pad_dur={GAP}[voice];[voice][call]concat=n=2:v=0:a=1[out]'
        )
        target = OUTPUT / f'{animal}.mp3'
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(voice), '-i', str(call),
             '-filter_complex', mix, '-map', '[out]', '-codec:a', 'libmp3lame', '-b:a', '72k',
             str(target)],
            check=True,
        )
        length = duration(target)
        if length > BUDGET:
            raise ValueError(f'{animal}: {length:.2f}s exceeds the {BUDGET}s budget')
        print(f'{animal}: {length:.2f}s -> {target.relative_to(ROOT)}')
        # The call alone, for Find the animal: the real recording, same trim and fade.
        call_target = OUTPUT / f'{animal}-call.mp3'
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(call),
             '-af', f'atrim=0:{keep:.3f},afade=t=out:st={keep - fade:.3f}:d={fade:.3f}',
             '-codec:a', 'libmp3lame', '-b:a', '72k', str(call_target)],
            check=True,
        )
        print(f'{animal}: call only -> {call_target.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
