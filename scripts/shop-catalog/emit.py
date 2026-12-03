import json
c=json.load(open('catalog.json'))
J=lambda o: json.dumps(o,ensure_ascii=False,separators=(',',':'))
out=['''/**
 * Shop listings added in bulk (December 2026). Stored compactly — one row per
 * listing plus one record per underlying artwork — and expanded into full
 * Artwork records at load. Prices, sizes, materials and feature bullets are
 * copied from each live listing; see AGENTS.md for the rules they follow.
 */
import type { Artwork } from "./artworks";

/** [title, subject, place, region, medium, collections, series] */
type Work = [string, string, string, string, string, string[], string];
/** [shop id, shop path slug, work key, edition label, edition slug, format, material, from price, opening price, sizes, features] */
type Row = [number, string, string, string, string, number, number, string, string, string[], number];
''']
out.append('const FORMATS: string[] = '+J(c['formats'])+';\n')
out.append('const MATERIALS: string[] = '+J(c['mats'])+';\n')
out.append('const FEATURES: string[][] = [\n'+',\n'.join('  '+J(f) for f in c['feats'])+',\n];\n')
out.append('const WORKS: Record<string, Work> = {\n'+',\n'.join(f'  {J(k)}: {J(v)}' for k,v in c['works'].items())+',\n};\n')
out.append('const ROWS: Row[] = [\n'+',\n'.join('  '+J(r) for r in c['rows'])+',\n];\n')
open('data.ts.part','w').write('\n'.join(out))
print(len('\n'.join(out)))
