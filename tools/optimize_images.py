#!/usr/bin/env python3
"""Make the published WebP images (and their -768 copies) from the PNG sources in _assets-src/.

Sources live in _assets-src/img/<path>.png (not published: Jekyll skips folders starting with _).
Outputs go to assets/img/<path>.webp (max 1536 px wide) and assets/img/<path>-768.webp.
Idempotent: skips outputs newer than their source. Requires Pillow with WebP.
Share images for posts (assets/img/social/*.jpg, 1200x630) are cut from the same sources.
"""
import glob
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_assets-src", "img")
OUT = os.path.join(ROOT, "assets", "img")
QUALITY = 80
PUBLISHED = ("redesign/*.png", "blog/*.png")  # blog/blog-1: full-size WebP only, already made


def save(im, dst, width):
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=QUALITY, method=6)


def main():
    for pattern in PUBLISHED:
        for src in sorted(glob.glob(os.path.join(SRC, pattern))):
            base = os.path.join(OUT, os.path.relpath(os.path.splitext(src)[0], SRC))
            for dst, width in ((base + ".webp", 1536), (base + "-768.webp", 768)):
                if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
                    continue
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                save(Image.open(src).convert("RGB"), dst, width)
                print(os.path.relpath(dst, ROOT), os.path.getsize(dst) // 1024, "KB")


if __name__ == "__main__":
    main()
