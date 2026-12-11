#!/usr/bin/env python3
"""Image helpers for blog posts. Everything lands next to the post it belongs to.

  thumbnail <image> <post-dir> [--focus X,Y]
      Crop to 16:9 around the focus point (0-1, default centre), resize to
      1600x900, and save <post-dir>/thumbnail.jpg (under ~400 KB). Removes any
      other thumbnail.* in the folder.

  title-card <post-dir> [--title T] [--category C] [--kicker K]
      Render the branded fallback thumbnail (docs/brand-guidelines.md, "Blog
      thumbnails") with headless Chrome and save <post-dir>/thumbnail.jpg.
      Title comes from the post's frontmatter unless --title is given.

  figure <image> <post-dir> [--name NAME] [--max-width 1600] [--force]
      Copy an image next to the post with a kebab-case name, scaled down to
      --max-width, and print the MDX import and <Figure> to paste.

  avatar <image> <author-slug>
      Square-crop a headshot to 400x400 and save public/authors/<slug>.jpg.

  social-card <name> --title T [--category C] [--kicker K]
      The same card at the social size (1200x630), saved to public/og/<name>.jpg
      as the og:image fallback for pages without their own image. C is a slug.

Needs Pillow (`python3 -m pip install pillow`). title-card and social-card also
need Google Chrome or Chromium (set CHROME=/path/to/chrome if it isn't found).
"""

from __future__ import annotations

import argparse
import html
import io
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
THUMB = (1600, 900)
THUMB_MAX_KB = 400
THUMB_NAME = re.compile(r"^thumbnail\.(png|jpe?g|webp|avif)$", re.I)
NAVY_800 = (0x1B, 0x31, 0x39)
CATEGORY_WORDS = {"mlflow": "MLflow", "ai": "AI"}


def show(path: Path) -> str:
    """A path relative to the repo when it is inside it, else absolute."""
    try:
        return str(path.resolve().relative_to(ROOT))
    except ValueError:
        return str(path)


def fail(message: str) -> None:
    print(f"error: {message}", file=sys.stderr)
    sys.exit(1)


def open_rgb(src: Path) -> Image.Image:
    if not src.is_file():
        fail(f"{src} is not a file")
    img = Image.open(src)
    img.load()  # read it all now: the output may overwrite the source
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        canvas = Image.new("RGB", img.size, NAVY_800)
        canvas.paste(img, mask=img.split()[-1])
        return canvas
    return img.convert("RGB")


def jpeg_bytes(img: Image.Image, max_kb: int | None = None, quality: int = 85) -> bytes:
    for q in (quality, 78, 70, 62):
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
        if max_kb is None or buf.tell() <= max_kb * 1024:
            break
    return buf.getvalue()


def write_thumbnail(post_dir: Path, img: Image.Image) -> Path:
    if img.size != THUMB:
        img = img.resize(THUMB, Image.LANCZOS)
    data = jpeg_bytes(img, THUMB_MAX_KB, quality=84)
    out = post_dir / "thumbnail.jpg"
    tmp = post_dir / ".thumbnail.tmp.jpg"
    tmp.write_bytes(data)
    os.replace(tmp, out)
    for other in post_dir.iterdir():
        if other != out and THUMB_NAME.match(other.name):
            other.unlink()
            print(f"removed {show(other)}")
    print(f"wrote {show(out)} ({THUMB[0]}x{THUMB[1]}, {len(data) // 1024} KB)")
    return out


def post_dir_arg(value: str) -> Path:
    p = Path(value).resolve()
    if not (p / "index.mdx").is_file():
        alt = (ROOT / "src/content/posts" / value).resolve()
        if (alt / "index.mdx").is_file():
            return alt
        fail(f"{value} is not a post folder (no index.mdx)")
    return p


# ------------------------------------------------------------------ thumbnail


def cmd_thumbnail(args: argparse.Namespace) -> None:
    post_dir = post_dir_arg(args.post_dir)
    img = open_rgb(Path(args.image))
    fx, fy = (float(v) for v in args.focus.split(","))
    w, h = img.size
    target = THUMB[0] / THUMB[1]
    if w / h > target:  # too wide: crop the sides
        cw, ch = round(h * target), h
    else:  # too tall: crop top and bottom
        cw, ch = w, round(w / target)
    left = min(max(round(fx * w - cw / 2), 0), w - cw)
    top = min(max(round(fy * h - ch / 2), 0), h - ch)
    img = img.crop((left, top, left + cw, top + ch))
    if cw < THUMB[0] * 0.8:
        print(f"warning: the cropped image is only {cw}px wide, so it is enlarged {THUMB[0] / cw:.1f}x and will look soft")
    write_thumbnail(post_dir, img)


# ------------------------------------------------------------------ title card

CARD_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body {{ margin: 0; width: 1600px; height: 900px; overflow: hidden; }}
  body {{
    position: relative; color: #EDF2F8;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    background: linear-gradient(160deg, #1B3139 0%, #12232A 58%, #0F2A36 100%);
  }}
  canvas {{ position: absolute; inset: 0; }}
  .glow {{ position: absolute; right: -240px; top: -300px; width: 980px; height: 980px;
    background: radial-gradient(closest-side, rgba(66,186,145,.28), rgba(66,153,224,.12) 55%, transparent); }}
  .bar {{ position: absolute; left: 0; right: 0; top: 0; height: 10px;
    background: linear-gradient(90deg, #00A972, #4299E0, #8ACAFF); }}
  .logo {{ position: absolute; right: 130px; top: 70px; height: 58px; }}
  .content {{ position: absolute; left: 130px; right: 130px; top: 150px; height: 470px;
    display: flex; flex-direction: column; justify-content: center; gap: 30px; }}
  .chip {{ align-self: flex-start; padding: 12px 18px; border: 2px solid rgba(255,204,102,.55); border-radius: 6px;
    font: 600 22px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .12em;
    text-transform: uppercase; color: #FFCC66; }}
  h1 {{ margin: 0; font-size: {size}px; font-weight: 700; line-height: 1.05; letter-spacing: -0.02em; text-wrap: balance; }}
  .kicker {{ font-size: 34px; line-height: 1.3; color: #9ED6C4; text-wrap: balance; }}
</style></head><body>
  <div class="glow"></div>
  <canvas id="px" width="1600" height="900"></canvas>
  <div class="bar"></div>
  <img class="logo" src="{logo}" alt="">
  <div class="content">
    <div class="chip">{category}</div>
    <h1>{title}</h1>
    {kicker}
  </div>
<script>
  // Pixel art in the homepage hero's palette, seeded by the title so a card is reproducible.
  let seed = {seed};
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ctx = document.getElementById("px").getContext("2d");
  const P = 10;
  const px = (x, y, c, w = 1, h = 1) => {{ ctx.fillStyle = c; ctx.fillRect(x * P, y * P, w * P, h * P); }};
  // Stars
  for (let i = 0; i < 70; i++) px(Math.floor(rand() * 160), Math.floor(rand() * 62), rand() > .8 ? "rgba(186,225,252,.55)" : "rgba(196,204,214,.22)");
  // Lake: rows of water with drifting highlights
  const water = ["#0E2E3D", "#04355D", "#0E538B"];
  for (let y = 66; y < 90; y++) {{
    const depth = (y - 66) / 8;
    const band = Math.min(2, Math.floor(depth));
    px(0, y, water[band], 160, 1);
    for (let x = 0; x < 160; x++) {{
      // Dither the last two rows of each band into the next one.
      if (band < 2 && depth - band > 0.7 && rand() < (depth - band - 0.6) * 1.6) px(x, y, water[band + 1]);
      const r = rand();
      if (r > .93) px(x, y, "#2272B4", Math.ceil(rand() * 4), 1);
      else if (r > .905) px(x, y, "#8ACAFF", Math.ceil(rand() * 3), 1);
    }}
  }}
  // Shore and a small lakehouse at the right
  px(118, 64, "#095A35", 30, 2); px(114, 66, "#074C2C", 38, 1); px(122, 63, "#00875C", 22, 1);
  px(128, 57, "#12232A", 12, 6);                          // walls
  for (let i = 0; i < 4; i++) px(126 + i, 56 - i, "#1B5162", 16 - 2 * i, 1);  // roof
  px(131, 59, "#FFCC66", 2, 2); px(136, 59, "#FFCC66", 2, 2);   // lit windows
  px(142, 61, "#7D5319", 8, 1); px(149, 61, "#7D5319", 1, 3);   // dock
  for (let x = 118; x < 150; x++) if (rand() > .6) px(x, 67, "rgba(255,204,102,.35)", 1, 1);  // reflection
</script>
</body></html>
"""


def find_chrome() -> str:
    candidates = [
        os.environ.get("CHROME", ""),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        shutil.which("google-chrome") or "",
        shutil.which("google-chrome-stable") or "",
        shutil.which("chromium") or "",
        shutil.which("chromium-browser") or "",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    fail("Chrome or Chromium not found; set CHROME=/path/to/chrome")
    return ""


def frontmatter_value(index: Path, key: str) -> str | None:
    text = index.read_text(encoding="utf-8")
    block = re.match(r"^---\n(.*?)\n---", text, re.S)
    if not block:
        return None
    m = re.search(rf"^{key}:\s*(.+)$", block.group(1), re.M)
    if not m:
        return None
    value = m.group(1).strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1].replace('\\"', '"')
    return value


def format_category(slug: str) -> str:
    return " ".join(CATEGORY_WORDS.get(w, w[:1].upper() + w[1:]) for w in slug.split("-"))


def title_size(title: str) -> int:
    n = len(title)
    return 96 if n <= 32 else 84 if n <= 56 else 72 if n <= 84 else 60


def render_card(title: str, category: str, kicker: str | None) -> Image.Image:
    kicker_html = f'<div class="kicker">{html.escape(kicker)}</div>' if kicker else ""
    page = CARD_HTML.format(
        size=title_size(title),
        logo=(ROOT / "src/assets/bundled/olai-logo-white.png").as_uri(),
        category=html.escape(format_category(category)),
        title=html.escape(title),
        kicker=kicker_html,
        seed=sum(ord(c) * (i + 1) for i, c in enumerate(title)) % 2**31,
    )
    with tempfile.TemporaryDirectory() as tmp:
        page_path = Path(tmp) / "card.html"
        shot = Path(tmp) / "card.png"
        page_path.write_text(page, encoding="utf-8")
        subprocess.run(
            [
                find_chrome(), "--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--allow-file-access-from-files", "--virtual-time-budget=3000",
                f"--window-size={THUMB[0]},{THUMB[1]}", f"--screenshot={shot}", page_path.as_uri(),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        return open_rgb(shot).crop((0, 0, THUMB[0], THUMB[1]))


def cmd_title_card(args: argparse.Namespace) -> None:
    post_dir = post_dir_arg(args.post_dir)
    title = args.title or frontmatter_value(post_dir / "index.mdx", "title")
    if not title:
        fail("no title in the frontmatter; pass --title")
    category = args.category or post_dir.parent.name
    write_thumbnail(post_dir, render_card(title, category, args.kicker))


# ------------------------------------------------------------------ social card

SOCIAL = (1200, 630)
SOCIAL_MAX_KB = 300


def cmd_social_card(args: argparse.Namespace) -> None:
    name = kebab(args.name)
    img = render_card(args.title, args.category, args.kicker)
    # The 1600x900 card keeps its top bar and lake at the same place once the
    # bottom 60px are cropped, so the 1200x630 output is the same design.
    img = img.crop((0, 0, THUMB[0], THUMB[0] * SOCIAL[1] // SOCIAL[0])).resize(SOCIAL, Image.LANCZOS)
    out = ROOT / "public/og" / f"{name}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(jpeg_bytes(img, SOCIAL_MAX_KB, quality=85))
    print(f"wrote {show(out)} ({SOCIAL[0]}x{SOCIAL[1]}, {out.stat().st_size // 1024} KB)")


# ------------------------------------------------------------------ figure


def kebab(name: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", name).strip("-").lower()
    return re.sub(r"-{2,}", "-", s) or "figure"


def camel(name: str) -> str:
    parts = kebab(name).split("-")
    ident = parts[0] + "".join(p.capitalize() for p in parts[1:])
    return ident if ident[:1].isalpha() else f"fig{ident.capitalize()}"


def cmd_figure(args: argparse.Namespace) -> None:
    post_dir = post_dir_arg(args.post_dir)
    src = Path(args.image)
    if not src.is_file():
        fail(f"{src} is not a file")
    ext = src.suffix.lower().lstrip(".")
    ext = "jpg" if ext == "jpeg" else ext
    name = kebab(args.name or src.stem)
    out = post_dir / f"{name}.{ext}"
    if out.exists() and not args.force and out.resolve() != src.resolve():
        fail(f"{show(out)} exists; pass --force to replace it or --name to pick another")

    if ext in ("svg", "gif"):  # vector, or possibly animated: copy as is
        if out.resolve() != src.resolve():
            shutil.copyfile(src, out)
    elif ext in ("png", "jpg", "webp"):
        img = Image.open(src)
        img.load()
        img = ImageOps.exif_transpose(img)
        if img.width > args.max_width:
            img = img.resize((args.max_width, round(img.height * args.max_width / img.width)), Image.LANCZOS)
        if ext == "png":
            img.save(out, "PNG", optimize=True)
        elif ext == "webp":
            img.save(out, "WEBP", quality=85, method=6)
        else:
            out.write_bytes(jpeg_bytes(img.convert("RGB")))
    else:
        fail(f"unsupported image type .{ext}; use PNG, JPEG, WebP, GIF, or SVG")

    kb = out.stat().st_size // 1024
    ident = camel(name)
    print(f"wrote {show(out)} ({kb} KB)")
    if kb > 1024:
        print("warning: over 1 MB; consider a smaller --max-width or JPEG for photos")
    print("\nAdd the import with the others at the top of index.mdx:")
    print(f'import {ident} from "./{out.name}";')
    print("\nand the figure where it belongs in the text (caption is optional):")
    print(f'<Figure src={{{ident}}} alt="TODO: describe what the image shows" caption="" />')
    print("\nfinalize-blog-post fails until the TODO alt text is replaced.")


# ------------------------------------------------------------------ avatar


def cmd_avatar(args: argparse.Namespace) -> None:
    slug = kebab(args.slug)
    img = open_rgb(Path(args.image))
    side = min(img.size)
    left, top = (img.width - side) // 2, (img.height - side) // 2
    img = img.crop((left, top, left + side, top + side)).resize((400, 400), Image.LANCZOS)
    out = ROOT / "public/authors" / f"{slug}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(jpeg_bytes(img, 80))
    print(f"wrote {show(out)} (400x400, {out.stat().st_size // 1024} KB)")
    print(f"set avatar: /authors/{slug}.jpg in src/content/authors/{slug}.mdx")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("thumbnail", help="normalize an image to the 1600x900 JPEG thumbnail")
    p.add_argument("image")
    p.add_argument("post_dir")
    p.add_argument("--focus", default="0.5,0.5", help="crop centre as X,Y between 0 and 1 (default 0.5,0.5)")
    p.set_defaults(run=cmd_thumbnail)

    p = sub.add_parser("title-card", help="render the branded fallback thumbnail")
    p.add_argument("post_dir")
    p.add_argument("--title")
    p.add_argument("--category", help="category slug (default: the post's folder)")
    p.add_argument("--kicker", help="optional line under the title, e.g. a series name")
    p.set_defaults(run=cmd_title_card)

    p = sub.add_parser("social-card", help="render a 1200x630 og:image fallback to public/og/")
    p.add_argument("name", help="file name without extension, e.g. learn")
    p.add_argument("--title", required=True)
    p.add_argument("--category", default="open-lakehouse", help="category slug shown in the chip")
    p.add_argument("--kicker", help="optional line under the title")
    p.set_defaults(run=cmd_social_card)

    p = sub.add_parser("figure", help="add an image next to the post and print the MDX")
    p.add_argument("image")
    p.add_argument("post_dir")
    p.add_argument("--name", help="file name without extension (default: from the source)")
    p.add_argument("--max-width", type=int, default=1600)
    p.add_argument("--force", action="store_true")
    p.set_defaults(run=cmd_figure)

    p = sub.add_parser("avatar", help="make a 400x400 author headshot")
    p.add_argument("image")
    p.add_argument("slug")
    p.set_defaults(run=cmd_avatar)

    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
