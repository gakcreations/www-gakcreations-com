import json,os
from PIL import Image
c=json.load(open('catalog.json'))
pub='/dev-server/public/images'
entries=[]
for r in c['rows']:
    slug=f"{r[2]}-{r[4]}"; im=Image.open(f'img/{r[0]}.jpg').convert('RGB')
    assert im.size==(1200,1200)
    im.save(f'{pub}/printify/{slug}.jpg','JPEG',quality=80,optimize=True,progressive=True)
    im.save(f'{pub}/optimized/printify-{slug}-1200.webp','WEBP',quality=76,method=6)
    vs=[]
    for w,q in [(480,76),(800,78)]:
        x=im.resize((w,w),Image.LANCZOS)
        x.save(f'{pub}/optimized/printify-{slug}-{w}.jpg','JPEG',quality=q,optimize=True,progressive=True)
        x.save(f'{pub}/optimized/printify-{slug}-{w}.webp','WEBP',quality=q-4,method=6)
        vs.append(f'    {{ "w": {w}, "webp": "/images/optimized/printify-{slug}-{w}.webp", "jpg": "/images/optimized/printify-{slug}-{w}.jpg" }}')
    vs.append(f'    {{ "w": 1200, "webp": "/images/optimized/printify-{slug}-1200.webp", "jpg": "/images/printify/{slug}.jpg" }}')
    entries.append(f'  "/images/printify/{slug}.jpg": {{\n  "width": 1200,\n  "height": 1200,\n  "variants": [\n'+',\n'.join(vs)+'\n  ]\n}')
open('manifest.part','w').write(',\n'.join(entries))
print(len(entries))
