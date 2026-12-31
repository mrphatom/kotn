#!/usr/bin/env python3
"""Compare an original SiteCraft screenshot against a rebuild screenshot, output quadrant drift + diff heatmap."""
import json
import sys
from PIL import Image, ImageChops


def main() -> None:
    if len(sys.argv) < 3:
        print("Usage: diff_screenshots.py <original.png> <rebuild.png> [diff_out.png]", file=sys.stderr)
        sys.exit(1)

    orig_path, rebuild_path = sys.argv[1], sys.argv[2]
    diff_out = sys.argv[3] if len(sys.argv) > 3 else None

    a = Image.open(orig_path).convert("RGB")
    b = Image.open(rebuild_path).convert("RGB")
    if b.size != a.size:
        b = b.resize(a.size, Image.Resampling.LANCZOS)

    w, h = a.size
    diff = ImageChops.difference(a, b)
    pixels = list(diff.getdata())
    total = len(pixels)
    sum_delta = 0.0
    changed_gt_15 = 0
    quads = {"topLeft": 0, "topRight": 0, "bottomLeft": 0, "bottomRight": 0}
    quad_total = max(1, total // 4)

    heat = Image.new("RGB", a.size)
    heat_px = []
    half_w, half_h = w // 2, h // 2

    for idx, (r, g, bl) in enumerate(pixels):
        mag = (r + g + bl) / 3.0
        sum_delta += mag
        if mag > 15:
            changed_gt_15 += 1
            x, y = idx % w, idx // w
            q_key = ("top" if y < half_h else "bottom") + ("Left" if x < half_w else "Right")
            quads[q_key] += 1
            intensity = min(255, int(mag * 2.5))
            heat_px.append((intensity, 30, 80))
        else:
            heat_px.append((18, 22, 18))

    if diff_out:
        heat.putdata(heat_px)
        heat.save(diff_out)

    mean_delta = round(sum_delta / max(total, 1), 2)
    changed_pct = round((changed_gt_15 / max(total, 1)) * 100.0, 2)
    similarity_pct = round(max(0.0, 100.0 - (mean_delta / 255.0) * 100.0), 2)
    quad_pct = {k: round((v / quad_total) * 100.0, 2) for k, v in quads.items()}

    print(
        json.dumps(
            {
                "original": orig_path,
                "rebuild": rebuild_path,
                "dimensions": f"{w}x{h}",
                "meanPixelDelta": mean_delta,
                "changedPixelsPct": changed_pct,
                "visualSimilarityPct": similarity_pct,
                "changedByQuadrantPct": quad_pct,
                "diffHeatmap": diff_out,
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
