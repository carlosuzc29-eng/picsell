#!/usr/bin/env python3
"""Genera assets/data/media-manifest.json a partir de assets/media/<cliente>/.

Cada imagen o video de la carpeta aparece en la página de ese cliente:
  - reel.mp4 + reel_opt.mp4   -> se usa la versión optimizada
  - reel_poster.jpg           -> miniatura del video, no una pieza aparte
El orden es alfabético, con los videos primero.
"""
from __future__ import annotations

import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'assets' / 'media'
OUTPUT = ROOT / 'assets' / 'data' / 'media-manifest.json'
VIDEOS = {'.mp4', '.webm'}
IMAGES = {'.jpg', '.jpeg', '.png', '.webp'}


def jpeg_size(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()
    pos = 2
    while pos + 9 < len(data) and data[pos] == 0xFF:
        marker, length = data[pos + 1], struct.unpack('>H', data[pos + 2:pos + 4])[0]
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack('>HH', data[pos + 5:pos + 9])
            return width, height
        pos += 2 + length
    return None


def image_size(path: Path) -> tuple[int, int] | None:
    head = path.open('rb').read(32)
    if head.startswith(b'\x89PNG'):
        return struct.unpack('>II', head[16:24])
    if head.startswith(b'\xff\xd8'):
        return jpeg_size(path)
    return None


def ratio(path: Path | None, fallback: str) -> str:
    size = image_size(path) if path else None
    return f'{size[0]}:{size[1]}' if size else fallback


def build() -> dict[str, list[dict]]:
    names = {c['slug']: c['name'] for c in json.loads(
        (ROOT / 'assets/data/default-content.json').read_text(encoding='utf-8'))['clients']}
    manifest: dict[str, list[dict]] = {}
    for folder in sorted(p for p in MEDIA.iterdir() if p.is_dir()):
        name = names.get(folder.name)
        if not name:
            print(f'AVISO: assets/media/{folder.name}/ no coincide con ningún cliente.', file=sys.stderr)
            continue
        files = sorted(p for p in folder.iterdir() if p.suffix.lower() in VIDEOS | IMAGES)
        stems = {p.stem: p for p in files}
        url = lambda p: p.relative_to(ROOT).as_posix()
        videos, images = [], []
        for path in files:
            if path.suffix.lower() in VIDEOS:
                if f'{path.stem}_opt' in stems:
                    continue
                base = re.sub(r'_opt$', '', path.stem)
                poster = stems.get(f'{base}_poster')
                videos.append({'videoUrl': url(path), 'posterUrl': url(poster) if poster else '',
                               'aspectRatio': ratio(poster, '9:16'), 'title': f'Video para {name} {len(videos) + 1}'})
            elif not path.stem.endswith('_poster'):
                images.append({'imageUrl': url(path), 'aspectRatio': ratio(path, '4:5'),
                               'title': f'Diseño para {name} {len(images) + 1}'})
        manifest[folder.name] = videos + images
    return manifest


def render() -> str:
    return json.dumps(build(), ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    OUTPUT.write_text(render(), encoding='utf-8')
    for slug, items in json.loads(OUTPUT.read_text(encoding='utf-8')).items():
        print(f'{slug}: {len(items)} piezas')
