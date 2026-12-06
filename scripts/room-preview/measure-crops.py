"""Measures where the product sits inside each square shop photo.

Shop photos show the print on a white square. "View in a Room" needs just the
print, so this records its bounding box and the frame thickness, in thousandths
of the photo's side: slug -> [x, y, width, height, frame].
Run: python3 scripts/room-preview/measure-crops.py
"""
import json, glob, os
import numpy as np
from PIL import Image

out = {}
for path in sorted(glob.glob("public/images/printify/*.jpg")):
    slug = os.path.basename(path)[:-4]
    img = np.asarray(Image.open(path).convert("RGB").resize((500, 500), Image.LANCZOS)).astype(int)
    ink = img.min(axis=2) < 247
    rows = np.where(ink.mean(axis=1) > 0.04)[0]
    cols = np.where(ink.mean(axis=0) > 0.04)[0]
    if len(rows) == 0 or len(cols) == 0:
        continue
    y0, y1, x0, x1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
    # Frame thickness: walk in from the left edge at mid-height while the colour stays the same.
    mid = (y0 + y1) // 2
    band = img[mid - 3:mid + 4].mean(axis=0)
    edge = band[min(x0 + 2, 496):min(x0 + 5, 499)].mean(axis=0)
    t = 0
    for x in range(x0 + 4, (x0 + x1) // 2):
        if np.abs(band[x] - edge).max() > 9:
            t = x - x0
            break
    if t > (x1 - x0) * 0.12:
        t = 0
    out[slug] = [int(v * 2) for v in (x0, y0, x1 - x0, y1 - y0, t)]

with open("src/data/room-crops.json", "w") as f:
    json.dump(out, f, separators=(",", ":"))
print(len(out), "photos measured")
