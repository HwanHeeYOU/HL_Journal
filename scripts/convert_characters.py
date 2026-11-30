"""
One-off: MP4 character clips -> transparent, looping Animated WebP.

    .venv-tools\\Scripts\\python.exe scripts\\convert_characters.py

Pipeline per clip:
  1. sample frames at TARGET_FPS for up to MAX_SECONDS
  2. remove the studio background with rembg (one shared session)
  3. crop every frame to the SAME square (union of the character's bounds),
     so the character doesn't jitter between frames
  4. resize to SIZE x SIZE and save as an infinitely looping animated WebP
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "public" / "characters"
OUT_DIR = ROOT / "public" / "characters"

# source clip -> output name (matches the app's mood ids, lowercased)
CLIPS = {
    "anxious.mp4": "anxious",
    "overwhelmed.mp4": "overwhelmed",
    "calm.mp4": "calm",
    "sad.mp4": "sad",
    "happy.mp4": "energetic",  # the "Energetic" mood card
    "hopeful.mp4": "hopeful",
}

TARGET_FPS = 12
MAX_SECONDS = 3.0
SIZE = 300
PRE_RESIZE = 640      # downscale before rembg: faster, no visible loss at 300px
PADDING = 0.08        # breathing room around the character's bounding box
ALPHA_FLOOR = 12      # drop near-invisible halo pixels left by the matte
WEBP_QUALITY = 80


def sample_frames(path: Path) -> tuple[list[np.ndarray], float]:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError(f"cannot open {path.name}")
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    step = max(src_fps / TARGET_FPS, 1.0)
    wanted = min(int(MAX_SECONDS * TARGET_FPS), int(total / step))

    frames, next_pick, idx = [], 0.0, 0
    while len(frames) < wanted:
        ok, frame = cap.read()
        if not ok:
            break
        if idx >= next_pick:
            h, w = frame.shape[:2]
            scale = PRE_RESIZE / max(h, w)
            if scale < 1:
                frame = cv2.resize(frame, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
            frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            next_pick += step
        idx += 1
    cap.release()
    return frames, src_fps


def cut_out(frames: list[np.ndarray], session) -> list[Image.Image]:
    out = []
    for f in frames:
        rgba = remove(Image.fromarray(f), session=session)  # RGBA
        arr = np.array(rgba)
        arr[..., 3] = np.where(arr[..., 3] < ALPHA_FLOOR, 0, arr[..., 3])
        out.append(Image.fromarray(arr, "RGBA"))
    return out


def shared_square_crop(images: list[Image.Image]) -> tuple[int, int, int, int]:
    """One crop box for the whole clip, covering the character in every frame."""
    w, h = images[0].size
    x0, y0, x1, y1 = w, h, 0, 0
    for im in images:
        box = im.getchannel("A").getbbox()
        if box:
            x0, y0 = min(x0, box[0]), min(y0, box[1])
            x1, y1 = max(x1, box[2]), max(y1, box[3])
    if x1 <= x0 or y1 <= y0:
        return 0, 0, w, h

    side = int(max(x1 - x0, y1 - y0) * (1 + 2 * PADDING))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    left, top = int(cx - side / 2), int(cy - side / 2)
    return left, top, left + side, top + side  # may extend past edges -> transparent fill


def to_square(im: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    left, top, right, bottom = box
    canvas = Image.new("RGBA", (right - left, bottom - top), (0, 0, 0, 0))
    canvas.paste(im, (-left, -top), im)
    return canvas.resize((SIZE, SIZE), Image.LANCZOS)


def main() -> int:
    session = new_session("u2net")  # downloads the model on first run (~170 MB)
    failures = 0

    for src_name, out_name in CLIPS.items():
        src = SRC_DIR / src_name
        if not src.exists():
            print(f"[skip] {src_name} not found")
            failures += 1
            continue

        t = time.time()
        frames, src_fps = sample_frames(src)
        if not frames:
            print(f"[fail] {src_name}: no frames")
            failures += 1
            continue

        cut = cut_out(frames, session)
        box = shared_square_crop(cut)
        squares = [to_square(im, box) for im in cut]

        out = OUT_DIR / f"{out_name}.webp"
        squares[0].save(
            out,
            format="WEBP",
            save_all=True,
            append_images=squares[1:],
            duration=round(1000 / TARGET_FPS),
            loop=0,
            quality=WEBP_QUALITY,
            method=6,
            lossless=False,
            background=(0, 0, 0, 0),
        )

        # verify: transparent corners + frame count
        check = Image.open(out)
        corner_alpha = check.convert("RGBA").getpixel((0, 0))[3]
        print(
            f"[ok]   {src_name} -> {out.name}: {len(squares)} frames @ {TARGET_FPS}fps "
            f"(src {src_fps:.0f}fps), {getattr(check, 'n_frames', 1)} in file, "
            f"corner alpha={corner_alpha}, {out.stat().st_size / 1024:.0f} KB, {time.time() - t:.1f}s"
        )

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
