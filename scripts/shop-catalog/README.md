# Shop catalogue sync

Rebuilds `src/data/artworks-shop-catalog.ts` and its pictures from the live shop.
Run from a scratch folder (the scripts read and write relative paths):

1. Put every `/product/<id>/<slug>` path from the shop sitemap in `all_paths.txt`, then `python3 fetch.py` (saves each listing as `html/<id>.json`).
2. Add new listings to `works.py` (one record per artwork, listing ids at the end) and save each default mockup as `img/<id>.jpg`.
3. `python3 gen.py && python3 emit.py && cat data.ts.part logic.ts.part > src/data/artworks-shop-catalog.ts`, then re-add the `catalogImageSlugs` export.
4. `python3 images.py` writes the 480/800/1200 picture files.

Rules applied: one page per distinct listing title (newest in-stock copy), listings sold out in every size are skipped, "From" price is the lowest in-stock variant, the opening price is the default variant.
