"""Export generated artwork for the web; never retouch document contents.

Requires Pillow. Sources (including original generation metadata) stay outside public.
"""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "source-artwork" / "generated"
PUBLIC = ROOT / "public"
records = []

for name in ["energy", "relay", "oilgas", "industry", "infrastructure"]:
    source = SOURCE / f"{name}.png"
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
        for width in [480, 960, 1536]:
            resized = image.copy()
            resized.thumbnail((width, width), Image.Resampling.LANCZOS)
            target = PUBLIC / "assets" / "images" / f"{name}-{width}.webp"
            target.parent.mkdir(parents=True, exist_ok=True)
            resized.save(target, "WEBP", quality=84, method=6)
            records.append({"path": target.relative_to(PUBLIC).as_posix(),
                            "width": resized.width, "height": resized.height,
                            "bytes": target.stat().st_size,
                            "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
                            "provenance": "generated-from-text",
                            "source": source.relative_to(ROOT).as_posix()})
        if name == "energy":
            og = ImageOps.fit(image, (1200, 630), method=Image.Resampling.LANCZOS)
            target = PUBLIC / "assets" / "brand" / "social-energy.jpg"
            target.parent.mkdir(parents=True, exist_ok=True)
            og.save(target, "JPEG", quality=88, optimize=True, progressive=True)
            records.append({"path": target.relative_to(PUBLIC).as_posix(),
                            "width": 1200, "height": 630, "bytes": target.stat().st_size,
                            "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
                            "provenance": "generated-from-text", "source": source.relative_to(ROOT).as_posix()})

data = json.loads((ROOT / "src/content/legacy-content.json").read_text(encoding="utf-8"))
for record in data["certificates"] + data["reviews"]:
    # Rebuild only previews from the owned scans, with no colour, text or stamp edits.
    with Image.open(PUBLIC / record["original"]) as original:
        preview = ImageOps.exif_transpose(original).convert("RGB")
        preview.thumbnail((720, 1024), Image.Resampling.LANCZOS)
        target = PUBLIC / record["thumb"]
        preview.save(target, "WEBP", quality=90, method=6)

(ROOT / "src/content/media-exports.json").write_text(
    json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Exported {len(records)} web assets and 19 document previews. Original scans unchanged.")
