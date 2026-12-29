#!/usr/bin/env python3
"""Prepara las piezas que rotan en el espacio principal de cada cliente.

Lee assets/media/<cliente>/ y genera en assets/showcase/<cliente>/:
  - video-NN.mp4 + video-NN.jpg  -> clip ligero de cada reel, con su audio (hasta 5)
  - pieza-NN.jpg                 -> diseños y fotogramas recortados a 4:5
y el índice assets/data/showcase.json, que leen la portada y la página del cliente.

Uso:  python3 scripts/build_showcase.py [cliente ...]    (sin argumentos: todos)
      python3 scripts/build_showcase.py --solo-videos [cliente ...]   rehace clips, no toca piezas ni índice
Requiere Pillow y ffmpeg (el del sistema o `pip install imageio-ffmpeg`).
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'assets/media'
OUT = ROOT / 'assets/showcase'
INDEX = ROOT / 'assets/data/showcase.json'
SECONDS = 10
MAX_VIDEOS = 5
MIN_PIECES = 7

# Segundo en que empieza el mejor momento de cada reel. Si falta, se usa el 1.
START = {
    'burger-house': {1: 0.5},
    'moffyns': {1: 1, 2: 7.5, 3: 4, 4: 0.5},
    'milkarf': {1: 2, 2: 9, 3: 16},
    'impreco': {1: 0, 2: 9, 3: 0.5, 4: 11},
    'la-guajira-food': {1: 14, 2: 0.3, 3: 14, 4: 4, 5: 6.5},
    'paolafisiofit': {1: 2, 2: 7, 3: 11, 4: 2},
    'will-auto-service': {1: 18, 2: 4, 3: 14, 4: 16},
}

# Reels que se quedan solo en la galería: horizontales o con menores a la vista.
EXCLUDE = {'bh-reel-05_opt.mp4', 'moffyns-reel-04_opt.mp4'}


def ffmpeg() -> str:
    found = shutil.which('ffmpeg')
    if found:
        return found
    try:
        import imageio_ffmpeg
    except ImportError:
        sys.exit('Falta ffmpeg: instálalo o ejecuta "pip install imageio-ffmpeg".')
    return imageio_ffmpeg.get_ffmpeg_exe()


FF = ffmpeg()


def run(*args: object) -> None:
    subprocess.run([FF, '-y', '-v', 'error', *map(str, args)], check=True)


def crop(source: Path, target: Path) -> None:
    """Recorte 4:5; en los verticales se queda la zona central, algo hacia arriba."""
    image = Image.open(source).convert('RGB')
    width, height = image.size
    if height >= width * 1.25:
        new = int(width * 1.25)
        top = int((height - new) * 0.45)
        image = image.crop((0, top, width, top + new))
    else:
        new = int(height / 1.25)
        left = (width - new) // 2
        image = image.crop((left, 0, left + new, height))
    image.resize((640, 800), Image.LANCZOS).save(target, quality=82, optimize=True, progressive=True)


def make_clip(reel: Path, clip: Path, start: float) -> None:
    """30 fps como el original (a otra cadencia el movimiento tiembla) y un punto de entrada por segundo."""
    run('-ss', start, '-t', SECONDS, '-i', reel, '-map', '0:v:0', '-map', '0:a:0?',
        '-vf', "scale='min(600,iw)':-2,fps=30", '-c:v', 'libx264', '-preset', 'medium', '-crf', '29',
        '-maxrate', '900k', '-bufsize', '1800k', '-g', '30', '-pix_fmt', 'yuv420p',
        '-af', 'afade=t=in:d=0.3', '-c:a', 'aac', '-b:a', '80k', '-ac', '2', '-ar', '44100',
        '-movflags', '+faststart', clip)
    run('-i', clip, '-frames:v', '1', '-q:v', '4', clip.with_suffix('.jpg'))


def reels_of(slug: str) -> list[Path]:
    return [p for p in sorted((MEDIA / slug).glob('*_opt.mp4')) if p.name not in EXCLUDE][:MAX_VIDEOS]


def only_videos(slug: str) -> None:
    for number, reel in enumerate(reels_of(slug), 1):
        make_clip(reel, OUT / slug / f'video-{number:02d}.mp4', START.get(slug, {}).get(number, 1))


def build(slug: str, name: str) -> dict:
    source, target = MEDIA / slug, OUT / slug
    target.mkdir(parents=True, exist_ok=True)
    for old in target.iterdir():
        if re.fullmatch(r'(video|pieza)-\d\d\.(mp4|jpg)', old.name):
            old.unlink()

    reels = reels_of(slug)
    videos, frames = [], []
    for number, reel in enumerate(reels, 1):
        clip = target / f'video-{number:02d}.mp4'
        start = START.get(slug, {}).get(number, 1)
        make_clip(reel, clip, start)
        videos.append({'src': clip, 'poster': clip.with_suffix('.jpg'), 'alt': f'Reel para {name}'})
        poster = reel.with_name(reel.name.replace('_opt.mp4', '_poster.jpg'))
        if poster.exists():
            frames.append((poster, number - 1))

    designs = [(p, None) for p in sorted(source.iterdir())
               if p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'} and not p.stem.endswith('_poster')]
    # Diseños y fotogramas alternados, para que dos parecidos no caigan juntos.
    mixed = []
    while designs or frames:
        for group in (designs, frames):
            if group:
                mixed.append(group.pop(0))
    pieces = []
    for number, (path, video) in enumerate(mixed, 1):
        image = target / f'pieza-{number:02d}.jpg'
        crop(path, image)
        pieces.append((image, video))
    # Con pocas piezas se añade otro momento de cada reel.
    for index, item in enumerate(videos):
        if len(pieces) >= MIN_PIECES:
            break
        image = target / f'pieza-{len(pieces) + 1:02d}.jpg'
        run('-ss', 5, '-i', item['src'], '-frames:v', '1', '-q:v', '3', image)
        crop(image, image)
        pieces.append((image, index))

    rel = lambda p: p.relative_to(ROOT).as_posix()
    return {
        'videos': [{**v, 'src': rel(v['src']), 'poster': rel(v['poster'])} for v in videos],
        # "video" evita enseñar a la vez un reel y su propio fotograma.
        'pieces': [{'src': rel(p), 'alt': f'Pieza para {name}', **({} if v is None else {'video': v})} for p, v in pieces],
    }


def main() -> None:
    clients = {c['slug']: c['name'] for c in json.loads(
        (ROOT / 'assets/data/default-content.json').read_text(encoding='utf-8'))['clients']}
    videos_only = '--solo-videos' in sys.argv
    wanted = [a for a in sys.argv[1:] if a != '--solo-videos'] or [s for s in clients if (MEDIA / s).is_dir()]
    unknown = [s for s in wanted if s not in clients]
    if unknown:
        sys.exit(f'Cliente desconocido: {", ".join(unknown)}')
    if videos_only:
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(only_videos, wanted))
        return
    index = json.loads(INDEX.read_text(encoding='utf-8')) if INDEX.exists() else {}
    with ThreadPoolExecutor(4) as pool:
        index.update(zip(wanted, pool.map(lambda s: build(s, clients[s]), wanted)))
    ordered = {s: index[s] for s in clients if s in index}
    INDEX.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    for slug, data in ordered.items():
        print(f"{slug}: {len(data['videos'])} videos, {len(data['pieces'])} piezas")


if __name__ == '__main__':
    main()
