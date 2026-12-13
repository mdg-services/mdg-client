#!/usr/bin/env python3
"""
Make the light copies of every picture in src/assets/art. Run after adding or changing a picture:

    python3 scripts/encode-art.py

For each .webp it writes an .avif beside it (AVIF quality 60: about half the bytes of the WebP
with no visible difference at phone sizes; checked side by side on 14 Dec 2026). The app shows
the AVIF to phones that can draw it and the WebP to the rest (lib/art).

The large illustrations (mobile/) also get a 200 px copy in mobile/small/, for the places that
show them small (an avatar, a tile corner): a 44 px avatar was downloading a 360 px picture.

Needs Pillow 11.3 or newer (AVIF built in).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'art'
AVIF_QUALITY = 60
SMALL_SIDE = 200


def avif(src: Path) -> None:
    out = src.with_suffix('.avif')
    if out.exists() and out.stat().st_mtime >= src.stat().st_mtime:
        return
    with Image.open(src) as im:
        im.save(out, 'AVIF', quality=AVIF_QUALITY, speed=4)


def small_copy(src: Path) -> Path:
    out = src.parent / 'small' / src.name
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime:
        out.parent.mkdir(exist_ok=True)
        with Image.open(src) as im:
            im = im.copy()
            im.thumbnail((SMALL_SIDE, SMALL_SIDE), Image.LANCZOS)
            im.save(out, 'WEBP', quality=82, method=6)
    return out


def main() -> None:
    for src in sorted((ROOT / 'mobile').glob('*.webp')):
        small_copy(src)
    count = 0
    for src in sorted(ROOT.rglob('*.webp')):
        avif(src)
        count += 1
    webp = sum(p.stat().st_size for p in ROOT.rglob('*.webp'))
    light = sum(p.stat().st_size for p in ROOT.rglob('*.avif'))
    print(f'{count} pictures: WebP {webp // 1024} KB, AVIF {light // 1024} KB')


if __name__ == '__main__':
    main()
